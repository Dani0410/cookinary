/* Cookinary – Synchronisierung über ein privates GitHub-Repository
   Deine Daten (Rezepte, Planer, Einkaufsliste, Favoriten …) werden als eine Datei
   „cookinary-daten.json“ in DEINEM privaten Repository gespeichert. Jedes Gerät lädt sie
   beim Öffnen und speichert Änderungen nach ein paar Sekunden zurück.
   Der GitHub-Zugangsschlüssel (Token) bleibt nur im Browser des Geräts. */
(function () {
  'use strict';
  const { $, esc, store, ic, toast } = window.CK;

  const FILE = 'cookinary-daten.json';
  const API = 'https://api.github.com';
  // Diese Daten werden synchronisiert (alles andere bleibt pro Gerät)
  const SYNC_KEYS = ['user', 'hidden', 'favs', 'shop', 'plan', 'portions', 'seeded', 'deleted', 'teig', 'vorrat', 'rnotes', 'cooklog', 'nutri', 'nutridb'];
  const isSynced = k => SYNC_KEYS.includes(k) || /^off_/.test(k);

  // Eigene Einstellungen direkt im localStorage (lösen selbst keinen Sync aus)
  const raw = {
    get(k, d) { try { const v = localStorage.getItem('ck_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('ck_' + k, JSON.stringify(v)); } catch (e) { } }
  };
  const cfg = () => raw.get('ghcfg', { owner: '', repo: 'cookinary-daten' });
  const token = () => raw.get('key_github', '');
  const meta = () => raw.get('syncmeta', { sha: null, remoteUpdated: 0, localUpdated: 0, dirty: false, lastSync: 0, error: '' });
  const setMeta = patch => raw.set('syncmeta', Object.assign(meta(), patch));
  const configured = () => !!(cfg().owner && cfg().repo && token());

  /* ---------- Änderungen mitbekommen ---------- */
  const origSet = store.set.bind(store);
  let applying = false, pushTimer = null;
  store.set = function (k, v) {
    if (k === 'user' && !applying) stampRecipes(store.get('user', []), v);
    origSet(k, v);
    if (!applying && isSynced(k)) {
      setMeta({ dirty: true, localUpdated: Date.now() });
      if (configured()) { clearTimeout(pushTimer); pushTimer = setTimeout(() => sync(), 1500); }
      paintDots();
    }
  };
  // Geänderte Rezepte bekommen einen Zeitstempel, gelöschte landen in einer Liste.
  // So gehen beim Zusammenführen keine Änderungen verloren.
  function stampRecipes(prev, next) {
    const now = Date.now(), before = {};
    (prev || []).forEach(r => { before[r.id] = JSON.stringify(Object.assign({}, r, { updated: 0 })); });
    (next || []).forEach(r => { if (before[r.id] !== JSON.stringify(Object.assign({}, r, { updated: 0 }))) r.updated = now; });
    const ids = new Set((next || []).map(r => r.id));
    const gone = (prev || []).filter(r => !ids.has(r.id));
    if (gone.length) {
      const del = store.get('deleted', {});
      gone.forEach(r => { del[r.id] = now; });
      setTimeout(() => store.set('deleted', del), 0);
    }
  }

  /* ---------- GitHub ---------- */
  async function gh(path, opts) {
    let res;
    try {
      res = await fetch(API + path, Object.assign({ cache: 'no-store' }, opts, {
        headers: Object.assign({ Authorization: 'Bearer ' + token(), Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, (opts && opts.headers) || {})
      }));
    } catch (e) { const err = new Error('Keine Verbindung zu GitHub. Bist du online?'); err.offline = true; throw err; }
    const j = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(res.status === 401 ? 'Der GitHub-Token ist ungültig oder abgelaufen.'
        : res.status === 404 ? 'Repository oder Datei nicht gefunden – oder der Token hat keinen Zugriff darauf.'
          : res.status === 403 ? 'Kein Schreibrecht. Beim Token „Contents: Read and write“ einstellen.'
            : (j.message || 'GitHub-Fehler ' + res.status));
      err.status = res.status; throw err;
    }
    return j;
  }
  const b64enc = s => { const b = new TextEncoder().encode(s); let out = ''; for (let i = 0; i < b.length; i += 0x8000) out += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(out); };
  const b64dec = s => new TextDecoder().decode(Uint8Array.from(atob(String(s).replace(/\s/g, '')), c => c.charCodeAt(0)));
  const filePath = () => '/repos/' + encodeURIComponent(cfg().owner) + '/' + encodeURIComponent(cfg().repo) + '/contents/' + FILE;

  /* ---------- Fotos: eigene Dateien im Ordner fotos/ ---------- */
  const fotoPath = name => '/repos/' + encodeURIComponent(cfg().owner) + '/' + encodeURIComponent(cfg().repo) + '/contents/fotos/' + encodeURIComponent(name);
  const blobB64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });
  const photoApi = {
    async put(name, blob) {
      try { await gh(fotoPath(name), { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: 'Foto ' + name, content: await blobB64(blob) }) }); }
      catch (e) { if (e.status !== 422) throw e; } // 422 = gibt es schon
    },
    async get(name) {
      let res;
      try { res = await fetch(API + fotoPath(name), { cache: 'no-store', headers: { Authorization: 'Bearer ' + token(), Accept: 'application/vnd.github.raw+json', 'X-GitHub-Api-Version': '2022-11-28' } }); }
      catch (e) { const err = new Error('offline'); err.offline = true; throw err; }
      if (!res.ok) { const err = new Error('Foto nicht gefunden'); err.status = res.status; throw err; }
      return res.blob();
    },
    async del(name) {
      try { const j = await gh(fotoPath(name)); await gh(fotoPath(name), { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: 'Foto gelöscht ' + name, sha: j.sha }) }); }
      catch (e) { if (e.status !== 404) throw e; }
    }
  };

  async function readRemote() {
    try {
      const j = await gh(filePath());
      return { sha: j.sha, doc: JSON.parse(b64dec(j.content)) };
    } catch (e) {
      if (e.status === 404) { await gh('/repos/' + encodeURIComponent(cfg().owner) + '/' + encodeURIComponent(cfg().repo)); return null; } // Repo da, Datei noch nicht
      throw e;
    }
  }
  function localData() {
    const data = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('ck_') && (isSynced(k.slice(3)) || (k === 'ck_key_gemini' && raw.get('aisync', false)))) data[k.slice(3)] = localStorage.getItem(k);
    }
    return data;
  }
  async function writeRemote(data, sha) {
    const doc = { app: 'cookinary', v: 1, updated: Date.now(), data };
    const j = await gh(filePath(), { method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.assign({ message: 'Cookinary-Sync ' + new Date().toISOString().slice(0, 16).replace('T', ' '), content: b64enc(JSON.stringify(doc, null, 1)) }, sha ? { sha } : {})) });
    return { sha: j.content.sha, updated: doc.updated };
  }

  /* ---------- Zusammenführen ---------- */
  const parse = (s, d) => { try { return s == null ? d : JSON.parse(s); } catch (e) { return d; } };
  function merge(local, remote, firstConnect, preferLocal) {
    const out = {};
    const del = Object.assign({}, parse(remote.deleted, {}));
    Object.entries(parse(local.deleted, {})).forEach(([id, t]) => { if (!del[id] || del[id] < t) del[id] = t; });
    const cutoff = Date.now() - 1000 * 60 * 60 * 24 * 120; // alte Löschvermerke nach 4 Monaten vergessen
    Object.keys(del).forEach(id => { if (del[id] < cutoff) delete del[id]; });
    // Rezepte: pro Rezept die neuere Fassung
    const seedIds = typeof SEED_RECIPES !== 'undefined' ? SEED_RECIPES.map(r => r.id) : [];
    const byId = {};
    parse(remote.user, []).forEach(r => { byId[r.id] = r; });
    parse(local.user, []).forEach(r => {
      const o = byId[r.id];
      if (!o) { if (!(firstConnect && seedIds.includes(r.id))) byId[r.id] = r; } // Start-Rezepte, die es drüben nicht mehr gibt, nicht zurückholen
      else if ((r.updated || 0) > (o.updated || 0)) byId[r.id] = r;
    });
    const recipes = Object.values(byId).filter(r => !(del[r.id] && del[r.id] >= (r.updated || 0)));
    recipes.sort((a, b) => (a.created || 0) - (b.created || 0));
    out.user = JSON.stringify(recipes);
    out.deleted = JSON.stringify(del);
    // Alles andere (Planer, Einkauf, Favoriten …): der neuere Stand gewinnt
    const keys = new Set(Object.keys(local).concat(Object.keys(remote)));
    keys.forEach(k => {
      if (k === 'user' || k === 'deleted') return;
      if (k === 'teig') { const t = mergeTeig(parse(local.teig, null), parse(remote.teig, null)); if (t) out.teig = JSON.stringify(t); return; }
      const v = preferLocal ? (k in local ? local[k] : remote[k]) : (k in remote ? remote[k] : local[k]);
      if (v != null) out[k] = v;
    });
    return out;
  }
  // Teig-Versuche: wie Rezepte pro Eintrag zusammenführen, Löschungen merken
  function mergeTeig(l, r) {
    if (!l || !r) return l || r;
    const mdel = (a, b) => { const o = Object.assign({}, a || {}); Object.entries(b || {}).forEach(([id, t]) => { if (!o[id] || o[id] < t) o[id] = t; }); return o; };
    const mlist = (la, ra, del) => {
      const byId = {};
      (ra || []).forEach(n => { byId[n.id] = n; });
      (la || []).forEach(n => { const o = byId[n.id]; if (!o || (n.updated || 0) > (o.updated || 0)) byId[n.id] = n; });
      return Object.values(byId).filter(n => !(del[n.id] && del[n.id] >= (n.updated || 0))).sort((a, b) => (a.created || 0) - (b.created || 0) || String(a.id).localeCompare(String(b.id)));
    };
    const del = mdel(r.del, l.del), ddel = mdel(r.ddel, l.ddel);
    return { v: Math.max(l.v || 0, r.v || 0), notes: mlist(l.notes, r.notes, del), del, doughs: mlist(l.doughs, r.doughs, ddel), ddel };
  }
  function applyLocal(data, notify) {
    applying = true;
    try {
      // off_-Einträge, die es nicht mehr gibt, entfernen
      for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (k && /^ck_off_/.test(k) && !(k.slice(3) in data)) localStorage.removeItem(k); }
      Object.entries(data).forEach(([k, v]) => { if (isSynced(k) && typeof v === 'string') localStorage.setItem('ck_' + k, v); });
      // KI-Schlüssel aus dem privaten Repo übernehmen (nur wenn ein Gerät ihn dort abgelegt hat)
      if (typeof data.key_gemini === 'string' && data.key_gemini.length > 4) { localStorage.setItem('ck_key_gemini', data.key_gemini); raw.set('aisync', true); }
    } finally { applying = false; }
    const a = document.activeElement, typing = a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName);
    const busy = typing || /^#\/neu/.test(location.hash) || document.getElementById('iedit') || document.querySelector('#teigform, #doughform, #stageform');
    if (busy) { CK.renderShell(); toast('Neue Daten vom anderen Gerät – nach dem Speichern aktualisiert', 'sync'); }
    else { CK.refresh(); if (notify) toast('Neu vom anderen Gerät übernommen', 'sync'); }
  }

  // Vergleich unabhängig von der Reihenfolge – sonst würden sich zwei Geräte endlos gegenseitig „aktualisieren“
  const stable = v => Array.isArray(v) ? '[' + v.map(stable).join(',') + ']'
    : v && typeof v === 'object' ? '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}' : JSON.stringify(v);
  function canon(d) {
    const norm = (k, v) => {
      const o = parse(v, v);
      if (k === 'user' && Array.isArray(o)) return o.map(stable).sort();
      return stable(o);
    };
    return JSON.stringify(Object.keys(d).sort().map(k => [k, norm(k, d[k])]));
  }

  /* ---------- Ablauf ---------- */
  let running = null;
  function sync(opts) {
    if (!configured()) return Promise.resolve(false);
    if (running) return running.then(() => sync(opts));
    running = doSync(opts || {}).then(async ok => {
      if (ok && window.CKPHOTO) { try { await CKPHOTO.flush(photoApi); } catch (e) { } }
      return ok;
    }).finally(() => { running = null; paintDots(); if (window.pageSync && location.hash === '#/sync') renderPage(); });
    return running;
  }
  async function doSync(opts) {
    paintDots('busy');
    try {
      for (let attempt = 0; attempt < 3; attempt++) {
        const m = meta(), remote = await readRemote(), local = localData();
        const firstConnect = !m.sha && !m.lastSync;
        let result = local;
        if (remote) {
          const remoteChanged = remote.sha !== m.sha;
          if (remoteChanged) {
            const preferLocal = m.dirty && m.localUpdated > (remote.doc.updated || 0) && !firstConnect;
            result = merge(local, remote.doc.data || {}, firstConnect, preferLocal);
            const changed = canon(result) !== canon(local);
            applyLocal(result, changed && m.lastSync && !firstConnect);
          } else if (!m.dirty) {
            setMeta({ lastSync: Date.now(), error: '' });
            return true;
          }
          const same = canon(result) === canon(remote.doc.data || {});
          if (same) { setMeta({ sha: remote.sha, remoteUpdated: remote.doc.updated || 0, dirty: false, lastSync: Date.now(), error: '' }); return true; }
        }
        try {
          const w = await writeRemote(result, remote && remote.sha);
          setMeta({ sha: w.sha, remoteUpdated: w.updated, dirty: false, lastSync: Date.now(), error: '' });
          return true;
        } catch (e) {
          if (e.status === 409 || e.status === 422) continue; // inzwischen von einem anderen Gerät geändert → nochmal
          throw e;
        }
      }
      throw new Error('Konnte nicht speichern, bitte nochmal versuchen.');
    } catch (e) {
      setMeta({ error: e.message || String(e) });
      if (opts.loud) toast(e.message || 'Sync fehlgeschlagen', 'info');
      return false;
    }
  }

  /* ---------- Status-Punkt ---------- */
  function state() {
    if (!configured()) return 'off';
    const m = meta();
    if (m.error) return 'err';
    return m.dirty ? 'wait' : 'ok';
  }
  function paintDots(s) { document.querySelectorAll('.syncdot').forEach(d => { d.className = 'syncdot ' + (s || state()); }); }

  /* ---------- Seite „Synchronisieren“ ---------- */
  let appEl = null;
  const ago = t => { if (!t) return 'noch nie'; const s = Math.round((Date.now() - t) / 1000); return s < 60 ? 'gerade eben' : s < 3600 ? 'vor ' + Math.round(s / 60) + ' Min.' : new Date(t).toLocaleString('de-AT', { dateStyle: 'short', timeStyle: 'short' }); };
  function renderPage() {
    if (!appEl) return;
    const c = cfg(), m = meta(), on = configured(), st = state();
    const label = { off: 'Nicht verbunden', ok: 'Synchron', wait: 'Änderungen warten aufs Speichern', err: 'Fehler', busy: 'Synchronisiere …' }[st];
    appEl.innerHTML = '<span class="eyebrow">Alle Geräte</span><h1>Synchronisieren</h1><p class="lead">Deine Rezepte, der Wochenplaner, die Einkaufsliste und Favoriten – gleich am PC und am Handy. Gespeichert wird in deinem eigenen, privaten GitHub-Repository.</p>' +
      '<div class="syncgrid"><div class="lpanel">' +
      '<div class="syncstate ' + st + '"><span class="syncbig">' + ic(on ? 'sync' : 'cloud') + '</span><div><b>' + label + '</b><small>' + (on ? 'Repository: ' + esc(c.owner + '/' + c.repo) + ' · zuletzt ' + ago(m.lastSync) : 'Trag unten deine Daten ein.') + '</small>' + (m.error && on ? '<p class="syncerr">' + ic('info') + esc(m.error) + '</p>' : '') + '</div></div>' +
      (on ? '<div class="btns"><button class="btn main" data-sync="now">' + ic('sync') + 'Jetzt synchronisieren</button><button class="btn" data-sync="off">Trennen</button>' + (window.PasswordCredential ? '<button class="btn" data-sync="savepw">' + ic('key') + 'Token im Passwort-Manager speichern</button>' : '') + '</div>' : '') +
      '<form class="rform syncform" id="syncform"><div class="fgrid">' +
      '<label class="f wide2">GitHub-Benutzername<input name="owner" autocomplete="username" autocapitalize="off" spellcheck="false" value="' + esc(c.owner) + '" placeholder="z. B. dani-kocht"></label>' +
      '<label class="f wide2">Daten-Repository (privat)<input name="repo" autocomplete="off" autocapitalize="off" spellcheck="false" value="' + esc(c.repo || 'cookinary-daten') + '"></label>' +
      '<label class="f wide4">Zugangsschlüssel (Token)<input name="token" type="password" autocomplete="current-password" placeholder="' + (token() ? '•••••••• gespeichert' : 'github_pat_…') + '"></label></div>' +
      '<div class="btns"><button class="btn main" type="submit">' + ic('check') + (on ? 'Speichern & testen' : 'Verbinden') + '</button></div></form>' +
      '<p class="sidenote">Der Token bleibt in diesem Browser gespeichert. Wenn dein Browser anbietet, ihn als Passwort zu speichern, sag Ja – dann füllt er ihn auf deinen anderen Geräten automatisch ein. Bei „Sichern“ wird er nicht mitgespeichert.</p></div>' +
      '<div class="lpanel synchelp"><h3>' + ic('info') + 'Einmalig einrichten</h3><ol class="fixlist">' +
      '<li><span><b>Privates Repository anlegen:</b> auf <a class="term" href="https://github.com/new" target="_blank" rel="noopener">github.com/new</a> den Namen <code>cookinary-daten</code> eintragen, <b>Private</b> wählen, „Create repository“.</span></li>' +
      '<li><span><b>Token erstellen:</b> auf <a class="term" href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">github.com/settings/personal-access-tokens/new</a> einen Namen wie „Cookinary“ vergeben und die längste Laufzeit wählen. Bei „Repository access“ <b>Only select repositories</b> → <code>cookinary-daten</code>. Bei „Permissions“ → „Repository permissions“ <b>Contents: Read and write</b>. Dann „Generate token“ und den Token kopieren.</span></li>' +
      '<li><span><b>Hier eintragen:</b> Benutzername, Repository und Token – auf dem PC und auf dem Handy. Fertig.</span></li></ol>' +
      '<p class="sidenote">Der Token darf nur dieses eine Repository lesen und schreiben, sonst nichts. Läuft er ab, erstellst du einfach einen neuen.</p>' +
      '<details class="synchelp"><summary>' + ic('info') + 'Ein weiteres Gerät verbinden (z. B. dein Handy)</summary><ol>' +
      '<li>Öffne Cookinary am Handy und tippe unten auf <b>Mehr → Synchronisieren</b>.</li>' +
      '<li>Trag denselben GitHub-Namen und dasselbe Repository ein' + (on ? ' (<b>' + esc(c.owner) + '</b> / <b>' + esc(c.repo) + '</b>)' : '') + '.</li>' +
      '<li>Token einfügen: Hast du ihn im Passwort-Manager gespeichert (Google, iCloud-Schlüsselbund, Bitwarden …), schlägt das Handy ihn beim Tippen ins Feld vor. Sonst einen neuen Token auf github.com erstellen – mehrere Tokens für dasselbe Repo sind kein Problem.</li>' +
      '<li><b>Verbinden</b> tippen. Ab dann synchronisiert das Handy automatisch – beim Öffnen, nach jeder Änderung und alle 30 Sekunden.</li>' +
      '<li>Tipp: Im Browser-Menü <b>„Zum Startbildschirm“</b> wählen – dann startet Cookinary wie eine App und funktioniert auch offline.</li></ol></details></div></div>';
    if (!on) fillSaved();
  }
  // Im Passwort-Manager gespeicherten Token automatisch einfüllen (Chrome, Edge, Android)
  async function fillSaved() {
    if (!window.PasswordCredential || !navigator.credentials) return;
    try {
      const cr = await navigator.credentials.get({ password: true, mediation: 'optional' });
      const f = document.getElementById('syncform');
      if (!cr || !cr.password || !f) return;
      if (cr.id) f.owner.value = cr.id;
      f.token.value = cr.password;
      toast('Gespeicherten Token eingefüllt – jetzt auf „Verbinden“ tippen', 'key');
    } catch (e) { }
  }
  // Nach erfolgreichem Verbinden dem Browser anbieten, den Token zu speichern
  function offerSave(owner, tok) {
    if (!tok || !window.PasswordCredential || !navigator.credentials) return;
    try { navigator.credentials.store(new PasswordCredential({ id: owner, password: tok, name: 'Cookinary – GitHub-Token' })).catch(() => { }); } catch (e) { }
  }
  window.pageSync = function (app) { appEl = app; renderPage(); };
  document.addEventListener('submit', async e => {
    if (e.target.id !== 'syncform') return;
    e.preventDefault(); e.stopImmediatePropagation();
    const f = new FormData(e.target);
    const owner = String(f.get('owner') || '').trim().replace(/^@/, ''), repo = String(f.get('repo') || '').trim(), tok = String(f.get('token') || '').trim();
    if (!owner || !repo) { toast('Bitte Benutzername und Repository eintragen', 'info'); return; }
    if (!tok && !token()) { toast('Bitte den Token einfügen', 'key'); return; }
    const old = cfg();
    raw.set('ghcfg', { owner, repo });
    if (tok) raw.set('key_github', tok);
    if (old.owner !== owner || old.repo !== repo) setMeta({ sha: null, remoteUpdated: 0, lastSync: 0, error: '' });
    try {
      const info = await gh('/repos/' + encodeURIComponent(owner) + '/' + encodeURIComponent(repo));
      if (!info.private) toast('Achtung: Dieses Repository ist öffentlich! Besser auf „Private“ stellen.', 'info');
    } catch (err) { setMeta({ error: err.message }); renderPage(); toast(err.message, 'info'); return; }
    const ok = await sync({ loud: true });
    if (ok) { toast('Verbunden – deine Daten sind jetzt synchron', 'check'); offerSave(owner, tok); }
  }, true);
  document.addEventListener('click', async e => {
    const el = e.target.closest('[data-sync]'); if (!el) return;
    if (el.dataset.sync === 'savepw') offerSave(cfg().owner, token());
    if (el.dataset.sync === 'now') sync({ loud: true }).then(ok => ok && toast('Synchronisiert', 'check'));
    if (el.dataset.sync === 'off' && await CK.ask('Synchronisierung auf diesem Gerät beenden? Deine Daten bleiben hier und auf GitHub erhalten.', { ok: 'Trennen' })) {
      localStorage.removeItem('ck_key_github'); raw.set('syncmeta', { sha: null, remoteUpdated: 0, localUpdated: 0, dirty: false, lastSync: 0, error: '' });
      paintDots(); renderPage(); toast('Getrennt');
    }
  });

  /* ---------- Wann synchronisiert wird ---------- */
  const info = () => { if (!configured()) return ''; const m = meta(), st = state(); return st === 'err' ? 'Fehler: ' + (m.error || 'unbekannt') : st === 'wait' ? 'Speichert gleich …' : 'Automatisch · zuletzt ' + ago(m.lastSync); };
  window.CKSYNC = { state, sync, configured, info, photo: { get: n => configured() ? photoApi.get(n) : Promise.reject(new Error('nicht verbunden')) }, touch() { setMeta({ dirty: true, localUpdated: Date.now() }); sync(); } };
  setTimeout(() => sync(), 800);                                                  // beim Öffnen
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); }); // zurück in die App
  window.addEventListener('online', () => sync());                               // wieder online
  setInterval(() => { if (!document.hidden && navigator.onLine !== false) sync(); }, 30000); // alle 30 Sekunden, solange offen
  // Beim Wegwechseln (Handy: App-Wechsel, Bildschirm aus) Änderungen sofort hochladen
  const flush = () => { if (meta().dirty && configured()) { clearTimeout(pushTimer); sync(); } };
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  window.addEventListener('pagehide', flush);
})();
