/* Cookinary – App-Logik
   Seiten: Start, Rezepte, Rezept, Kochmodus, Einkauf, Planer, Grundlagen, Technik, Rezept-Formular.
   Der Chat „Rezepte erstellen“ steht in chat.js. Alles wird im Browser gespeichert (localStorage). */
(function () {
  'use strict';

  /* ---------- Hilfsfunktionen ---------- */
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem('ck_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('ck_' + k, JSON.stringify(v)); } catch (e) { toast('Speichern nicht möglich', 'info'); } }
  };
  const app = $('#app');
  let cleanups = [];
  const onLeave = fn => cleanups.push(fn);
  const PALETTE = [['#34d399', '#2563eb'], ['#22c55e', '#0ea5e9'], ['#10b981', '#1d4ed8'], ['#2dd4bf', '#3b82f6'], ['#4ade80', '#0284c7'], ['#06b6d4', '#6366f1'], ['#14b8a6', '#2563eb']];

  /* ---------- Rezepte ---------- */
  function allRecipes() {
    const hidden = store.get('hidden', []);
    return RECIPES.filter(r => !hidden.includes(r.id)).concat(store.get('user', []));
  }
  const getR = id => id === 'mix' ? store.get('mixplan', null) : allRecipes().find(r => r.id === id);
  const isUser = id => store.get('user', []).some(r => r.id === id);
  function slug(s) {
    return (String(s).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'rezept') + '-' + Math.random().toString(36).slice(2, 6);
  }
  const CAT_WORDS = {
    fleisch: ['hähnchen', 'huhn', 'rind', 'schwein', 'lamm', 'hack', 'speck', 'wurst', 'lachs', 'fisch', 'thunfisch', 'garnele', 'pute', 'schinken', 'steak', 'chorizo'],
    milch: ['milch', 'sahne', 'joghurt', 'butter', 'käse', 'feta', 'parmesan', 'mozzarella', 'quark', 'ei', 'eier', 'schmand', 'crème', 'creme', 'ricotta', 'mascarpone'],
    gewuerz: ['pulver', 'gemahlen', 'salz', 'pfeffer', 'kreuzkümmel', 'kurkuma', 'paprikapulver', 'zimt', 'chili', 'curry', 'oregano', 'thymian getrocknet', 'muskat', 'koriander gemahlen', 'garam', 'lorbeer', 'kardamom', 'nelke', 'gewürz', 'vanille'],
    brot: ['mehl', 'brot', 'hefe', 'backpulver', 'zucker', 'brötchen', 'toast', 'tortilla', 'teig', 'grieß', 'stärke'],
    vorrat: ['öl', 'essig', 'reis', 'nudel', 'pasta', 'spaghetti', 'linsen', 'bohnen', 'kichererbsen', 'dose', 'tomatenmark', 'passata', 'brühe', 'kokosmilch', 'sojasauce', 'senf', 'honig', 'tomaten stückig', 'stückige', 'nüsse', 'mandeln', 'wasser', 'couscous', 'bulgur', 'haferflocken'],
    gemuese: ['zwiebel', 'knoblauch', 'tomate', 'paprika', 'karotte', 'möhre', 'kartoffel', 'zucchini', 'aubergine', 'gurke', 'salat', 'spinat', 'petersilie', 'koriander', 'minze', 'dill', 'basilikum', 'zitrone', 'limette', 'ingwer', 'apfel', 'banane', 'pilz', 'champignon', 'lauch', 'brokkoli', 'blumenkohl', 'kräuter', 'frühlingszwiebel', 'avocado', 'beeren', 'sellerie', 'kohl', 'erbsen', 'mais']
  };
  function guessCat(name) {
    const n = ' ' + String(name).toLowerCase() + ' ';
    for (const cat of ['gewuerz', 'milch', 'fleisch', 'brot', 'vorrat', 'gemuese']) {
      if (CAT_WORDS[cat].some(w => n.includes(w))) return cat;
    }
    return 'sonst';
  }
  function normalizeRecipe(x) {
    const num = (v, d) => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : d; };
    const pal = PALETTE[Math.floor(Math.random() * PALETTE.length)];
    let groups = Array.isArray(x.groups) ? x.groups : [{ name: 'Zutaten', items: x.ingredients || [] }];
    groups = groups.map(g => ({
      name: String(g.name || 'Zutaten'),
      items: (Array.isArray(g.items) ? g.items : []).map(it => typeof it === 'string' ? parseIngLine(it) : {
        q: it.q === '' || it.q == null ? null : num(it.q, null), u: String(it.u || ''), n: String(it.n || it.name || ''),
        note: String(it.note || ''), cat: SHOP_CATS[it.cat] ? it.cat : guessCat(it.n || it.name || '')
      }).filter(it => it && it.n)
    })).filter(g => g.items.length);
    const steps = (Array.isArray(x.steps) ? x.steps : []).map((s, i) => typeof s === 'string' ? { t: 'Schritt ' + (i + 1), d: s } : {
      t: String(s.t || s.title || 'Schritt ' + (i + 1)), d: String(s.d || s.text || ''), min: num(s.min, 0) || undefined
    }).filter(s => s.d || s.t);
    return {
      id: x.id || slug(x.title), title: String(x.title || 'Neues Rezept').slice(0, 120),
      kind: KINDS.includes(x.kind) ? x.kind : 'Hauptgericht', emoji: String(x.emoji || '🍽️').slice(0, 4),
      c1: x.c1 || pal[0], c2: x.c2 || pal[1], desc: String(x.desc || ''),
      img: x.img && /^(img\/[\w.-]+\.(jpe?g|png|webp|gif)|https:\/\/\S+)$/i.test(String(x.img).trim()) ? String(x.img).trim() : undefined,
      photo: /^p[\w]+\.jpg$/.test(String(x.photo || '')) ? String(x.photo) : undefined,
      time: Math.max(0, Math.round(num(x.time, 30))), serves: Math.max(1, Math.round(num(x.serves, 2))),
      level: ['Leicht', 'Mittel', 'Anspruchsvoll'].includes(x.level) ? x.level : 'Leicht',
      heat: Math.min(4, Math.max(0, Math.round(num(x.heat, 0)))),
      tags: (Array.isArray(x.tags) ? x.tags : String(x.tags || '').split(',')).map(t => String(t).trim()).filter(Boolean).slice(0, 8),
      techs: (Array.isArray(x.techs) ? x.techs : []).filter(t => TECHS.some(T => T.id === t)),
      groups, steps,
      tips: (Array.isArray(x.tips) ? x.tips : []).map(t => typeof t === 'string' ? { h: 'Tipp', p: t } : { h: String(t.h || 'Tipp'), p: String(t.p || '') }).filter(t => t.p),
      swaps: (Array.isArray(x.swaps) ? x.swaps : []).map(t => ({ h: String(t.h || 'Variante'), p: String(t.p || '') })).filter(t => t.p),
      created: x.created || Date.now()
    };
  }
  function saveUserRecipe(r) {
    const list = store.get('user', []);
    const i = list.findIndex(x => x.id === r.id);
    if (i >= 0) list[i] = r; else list.push(r);
    store.set('user', list);
    renderShell();
    return r;
  }
  // Einmalig: Startrezepte (mit Fotos) zu eigenen Rezepten machen
  (function seedRecipes() {
    if (typeof SEED_RECIPES === 'undefined') return;
    const lvl = store.get('seeded', 0);
    const MAXV = Math.max(2, ...SEED_RECIPES.map(r => r.since || 0));
    if (lvl >= MAXV) return;
    const list = store.get('user', []), hidden = store.get('hidden', []), del = store.get('deleted', {}), base = Date.now() - SEED_RECIPES.length * 1000;
    SEED_RECIPES.forEach((r, i) => {
      if (lvl >= 2 && !(r.since > lvl)) return; // ältere Start-Rezepte sind schon da (oder wurden bewusst gelöscht)
      const have = list.find(x => x.id === r.id);
      if (have) { if (!have.img && r.img) have.img = r.img; return; }
      if (hidden.includes(r.id) || del[r.id]) return;
      const copy = Object.assign(JSON.parse(JSON.stringify(r)), { created: base + i * 1000 });
      if (r.since) copy.updated = 1; // ganz alt markieren: eine Löschung auf einem anderen Gerät gewinnt immer
      delete copy.since;
      list.push(copy);
    });
    list.forEach(r => { if (!r.img && /bolognese/i.test(r.title)) r.img = 'img/bolognese.jpg'; });
    store.set('user', list); store.set('seeded', MAXV);
  })();

  /* ---------- Mengen ---------- */
  function fmtQ(q, u) {
    if (q == null || q === '') return '';
    if ((u === 'g' || u === 'ml') && q >= 100) return String(Math.round(q / 5) * 5);
    if (q >= 10) return String(Math.round(q));
    const w = Math.floor(q), f = q - w;
    const fr = [[0, ''], [.25, '¼'], [1 / 3, '⅓'], [.5, '½'], [2 / 3, '⅔'], [.75, '¾'], [1, '']];
    for (const [v, s] of fr) {
      if (Math.abs(f - v) < .05) { const ww = v === 1 ? w + 1 : w; return (ww ? ww : '') + (s ? (ww ? ' ' : '') + s : '') || '0'; }
    }
    return (Math.round(q * 10) / 10).toString().replace('.', ',');
  }
  const UNIT_RE = '(kg|g|ml|l|EL|TL|Prisen?|Bund|Zehen?|Dosen?|Pck\\.?|Päckchen|Stück|Stk\\.?|Tassen?|Becher|Scheiben?|cm|Msp\\.?|Handvoll|Liter|Blätter|Zweige?)';
  function parseIngLine(line) {
    line = String(line).trim().replace(/^[-•*]\s*/, '');
    if (!line) return null;
    let note = '';
    const ci = line.indexOf(',');
    if (ci > 0) { note = line.slice(ci + 1).trim(); line = line.slice(0, ci).trim(); }
    const m = line.match(new RegExp('^(\\d+(?:[.,]\\d+)?(?:\\s*\\/\\s*\\d+)?|½|¼|¾|⅓|⅔)?\\s*(?:' + UNIT_RE + '\\.?\\s+)?(.+)$', 'i'));
    let q = null, u = '', n = line;
    if (m) {
      if (m[1]) {
        const fr = { '½': .5, '¼': .25, '¾': .75, '⅓': 1 / 3, '⅔': 2 / 3 };
        if (fr[m[1]]) q = fr[m[1]];
        else if (m[1].includes('/')) { const [a, b] = m[1].split('/').map(Number); q = a / b; }
        else q = parseFloat(m[1].replace(',', '.'));
      }
      u = m[2] || ''; n = m[3];
      if (!m[1] && m[2]) { u = ''; n = line; }
    }
    return { q, u, n: n.trim(), note, cat: guessCat(n) };
  }
  function ingLine(it) {
    const q = fmtQ(it.q, it.u);
    return (q ? q + ' ' : '') + (it.u ? it.u + ' ' : '') + it.n + (it.note ? ', ' + it.note : '');
  }

  /* ---------- Datum ---------- */
  const fmtTime = t => t < 90 ? t + ' Min' : t < 600 ? (Math.round(t / 30) / 2).toString().replace('.', ',') + ' Std' : Math.round(t / 60) + ' Std';
  const WD = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  const WDL = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const fromIso = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const wdi = d => (d.getDay() + 6) % 7;
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const monday = d => addDays(new Date(d.getFullYear(), d.getMonth(), d.getDate()), -wdi(d));
  const todayIso = () => iso(new Date());

  /* ---------- Bausteine ---------- */
  const favs = () => store.get('favs', []);
  const isFav = id => favs().includes(id);
  // Bild-Attribut: öffentliches img/… oder privates Foto (IndexedDB / privates Repo)
  function pic(r) { return r && r.img ? 'src="' + esc(r.img) + '"' : r && r.photo ? 'data-photo="' + esc(r.photo) + '"' : ''; }
  function ph(r, cls) {
    return '<div class="' + (cls || 'ph') + '" style="--c1:' + esc(r.c1) + ';--c2:' + esc(r.c2) + '">' + (pic(r) ? '<img ' + pic(r) + ' alt="" loading="lazy">' : '<span class="emo">' + esc(r.emoji || '🍽️') + '</span>') + '</div>';
  }
  // Kleines Rezeptbild: Foto, sonst Emoji auf Farbverlauf
  function mini(r, cls) {
    return pic(r) ? '<img class="mini-img ' + (cls || '') + '" ' + pic(r) + ' alt="" loading="lazy">'
      : '<span class="mini-emo ' + (cls || '') + '" style="--c1:' + esc(r.c1) + ';--c2:' + esc(r.c2) + '">' + esc(r.emoji) + '</span>';
  }
  function heatm(n, label) {
    let s = '<span class="heatm" title="Schärfe ' + n + ' von 4">';
    for (let i = 1; i <= 4; i++) s += '<i class="' + (i <= n ? 'on' : '') + '"></i>';
    return s + (label ? '<small>' + esc(label) + '</small>' : '') + '</span>';
  }
  // Zutatenname -> Vergleichsschlüssel („Zwiebeln, fein gehackt“ -> „zwiebel“)
  const ING_ALIAS = { eier: 'ei', 'schwarzer pfeffer': 'pfeffer', 'schluck wasser': 'wasser', knoblauchzehen: 'knoblauch', tomate: 'tomaten' };
  function ingKey(n) {
    let s = ' ' + String(n).toLowerCase().replace(/\(.*?\)/g, ' ').replace(/,.*$/, '') + ' ';
    const ground = /gemahlen/.test(s) && /koriander/.test(s);
    s = s.replace(/\s(frische?[sn]?|getrocknete?[sn]?|gemahlene?[sn]?|ganze?|gehackte?|trockene[rn]?|heißes|kaltes|lauwarmes|zimmerwarme?)(?=\s)/g, ' ').replace(/\s+/g, ' ').trim();
    if (ground) s = 'koriander gemahlen';
    return ING_ALIAS[s] || s;
  }
  // Teile einer Zutat: „Salz & Pfeffer“ = beides, „Reis oder Brot“ = eins davon
  const ingParts = n => String(n).split(/\s*&\s*/).map(p => p.split(/\s+oder\s+/i).map(x => ({ k: ingKey(x), n: x.replace(/\(.*?\)/g, '').replace(/,.*$/, '').trim() })).filter(a => a.k)).filter(p => p.length);
  const stars = id => (store.get('rnotes', {})[id] || {}).s || 0;
  function card(r, i, wide) {
    return '<a class="card reveal' + (wide ? ' wide' : '') + '" style="--i:' + (i || 0) + '" href="#/r/' + encodeURIComponent(r.id) + '">' + ph(r) +
      '<span class="pill">' + ic('clock') + fmtTime(r.time) + '</span>' + (stars(r.id) ? '<span class="pill pstar">★ ' + stars(r.id) + '</span>' : '') +
      '<button class="heart' + (isFav(r.id) ? ' on' : '') + '" data-act="fav" data-id="' + esc(r.id) + '" aria-label="Favorit">' + ic('heart') + '</button>' +
      '<div class="cap"><div class="kind">' + esc(r.kind) + (r.example ? ' · Beispiel' : '') + '</div><h3>' + esc(r.title) + '</h3>' + (wide ? '<p>' + esc(r.desc) + '</p>' : '') + '</div></a>';
  }
  function stepText(d) {
    return esc(d).replace(/\{\{([a-z0-9-]+)\}\}/g, (m, id) => {
      const t = TECHS.find(x => x.id === id);
      return t ? '<a class="term" href="#/technik/' + t.id + '">' + esc(t.name.toLowerCase()) + '</a>' : id;
    });
  }
  function toast(msg, icon) {
    const t = $('#toast');
    t.innerHTML = ic(icon || 'check') + '<span>' + esc(msg) + '</span>';
    t.hidden = false; t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
    clearTimeout(toast.h); toast.h = setTimeout(() => { t.hidden = true; }, 2600);
  }
  function emptyBox(text, btn) { return '<div class="empty">' + text + (btn ? '<div class="btns" style="justify-content:center;margin-top:14px">' + btn + '</div>' : '') + '</div>'; }

  /* ---------- Rahmen: Seitenleiste, Kopf, Leiste ---------- */
  const NAV = [
    { g: 'Kochen', items: [['', 'home', 'Start'], ['rezepte', 'book', 'Rezepte'], ['vorrat', 'pot', 'Was koche ich?'], ['erstellen', 'sparkles', 'Rezepte erstellen'], ['teig', 'pizza', 'Teig']] },
    { g: 'Planen', items: [['planer', 'calendar', 'Wochenplaner'], ['einkauf', 'cart', 'Einkaufsliste']] },
    { g: 'Lernen', items: [['grundlagen', 'learn', 'Grundlagen']] }
  ];
  const LOGO = '<svg class="logo" viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="14" fill="url(#ag)"/><g class="steam"><path d="M18 14c-2 2 2 3 0 6M25 12c-2 2 2 4 0 7" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="2.2" stroke-linecap="round"/></g><path d="M30 19c0-5 4-8 9-8 0 5-3 8-9 8z" fill="#fff" fill-opacity=".9"/><path d="M11 24h26v6a8 8 0 0 1-8 8H19a8 8 0 0 1-8-8z" fill="#fff"/><path d="M7 25h34" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>';
  // „Mehr“-Menü am Handy: alles, was nicht in die untere Leiste passt
  const MORE = [['vorrat', 'pot', 'Was koche ich?', 'Mit dem, was da ist'], ['teig', 'pizza', 'Teig', 'Rechner & Zeitplan'], ['erstellen', 'sparkles', 'Rezepte erstellen', 'Mit KI'], ['grundlagen', 'learn', 'Grundlagen', 'Techniken & Wissen'], ['zusammen', 'pan', 'Zusammen kochen', 'Mehrere Gerichte'], ['rueckblick', 'chart', 'Koch-Rückblick', 'Deine Küche in Zahlen']];
  function openMore() {
    const st = window.CKSYNC ? CKSYNC.state() : 'off', info = window.CKSYNC && CKSYNC.info ? CKSYNC.info() : '';
    openOverlay('<div class="modal msheet"><span class="mgrab"></span>' +
      '<div class="mgrid">' + MORE.map(([h, i, l, s]) => '<a href="#/' + h + '" class="mitem">' + '<span class="mic">' + ic(i) + '</span><b>' + l + '</b><small>' + s + '</small></a>').join('') + '</div>' +
      '<a href="#/sync" class="mrow"><span class="mic">' + ic('sync') + '</span><span><b>Synchronisieren</b><small>' + esc(info || 'Nicht verbunden – hier einrichten') + '</small></span><i class="syncdot ' + st + '"></i></a>' +
      '<a href="#/neu" class="mrow"><span class="mic">' + ic('plus') + '</span><span><b>Rezept hinzufügen</b><small>Selbst eintippen</small></span></a>' + (window.CKVOICE ? CKVOICE.setRow() : '') + (window.CKDIAG ? CKDIAG.installRow() : '') + (window.CKDIAG ? '<a href="#" class="mrow" data-dg="open"><span class="mic">' + ic('info') + '</span><span><b>Diagnose</b><small>Wenn etwas hakt: Test starten und Screenshot schicken</small></span></a>' : '') +
      '<div class="mtheme"><span>Darstellung</span>' + themeSeg() + '</div>' +
      '<div class="mfoot"><a href="#" data-act="export">' + ic('download') + 'Sichern</a><a href="#" data-act="import">' + ic('upload') + 'Laden</a><a href="#" data-act="importrec">' + ic('book') + 'Import</a></div></div>');
  }
  function themeSeg() {
    const t = store.get('theme', 'auto');
    return '<div class="seg" role="group" aria-label="Darstellung">' + [['auto', 'Auto'], ['light', 'Hell'], ['dark', 'Dunkel']].map(([v, l]) =>
      '<button data-act="theme" data-v="' + v + '" class="' + (t === v ? 'on' : '') + '">' + l + '</button>').join('') + '</div>';
  }
  function renderShell() {
    const route = curPath()[0] || '';
    const n = allRecipes().length;
    $('#side').innerHTML = '<div class="side-in"><a class="brand" href="#/">' + LOGO + 'Cookinary</a>' +
      '<button class="searchbtn" data-act="search">' + ic('search') + '<span>Suchen</span><kbd>Strg K</kbd></button>' +
      NAV.map(g => '<div class="navgroup">' + g.g + '</div><nav class="nav">' + g.items.map(([h, i, l]) =>
        '<a href="#/' + h + '" class="' + (route === h || (h === 'rezepte' && route === 'r') || (h === 'grundlagen' && route === 'technik') ? 'on' : '') + '">' + ic(i) + l + '</a>').join('') + '</nav>').join('') +
      '<div class="sidefoot"><a class="btn main small" href="#/neu">' + ic('plus') + 'Rezept hinzufügen</a>' + themeSeg() +
      '<a class="syncrow' + (route === 'sync' ? ' on' : '') + '" href="#/sync">' + ic('sync') + '<span>Synchronisieren</span><i class="syncdot ' + (window.CKSYNC ? CKSYNC.state() : '') + '"></i></a>' +
      '<div class="footrow"><span>' + n + ' Rezepte</span><span><a href="#" data-act="export" title="Alle Daten als Datei sichern">Sichern</a> · <a href="#" data-act="import" title="Gesicherte Datei laden">Laden</a> · <a href="#" data-act="importrec" title="Rezepte aus einer Datei zu deinen hinzufügen">Import</a></span></div></div></div>';
    $('#topbar').innerHTML = '<a class="brand" href="#/">' + LOGO + 'Cookinary</a><button class="searchbtn" data-act="search">' + ic('search') + '<span>Suchen …</span></button>' +
      '<a class="iconbtn syncbtn" href="#/sync" aria-label="Synchronisieren">' + ic('sync') + '<i class="syncdot ' + (window.CKSYNC ? CKSYNC.state() : '') + '"></i></a>';
    const tabs = [['', 'home', 'Start'], ['rezepte', 'book', 'Rezepte'], ['planer', 'calendar', 'Planer'], ['einkauf', 'cart', 'Einkauf']];
    const shopN = store.get('shop', []).filter(x => !x.done).length, inMore = MORE.some(m => m[0] === route) || ['technik', 'sync', 'neu', 'koch'].includes(route);
    // Zahl am App-Symbol: offene Dinge auf der Einkaufsliste
    try { if (navigator.setAppBadge && store.get('appbadge', true)) (shopN ? navigator.setAppBadge(shopN) : navigator.clearAppBadge()).catch(() => null); } catch (e) { }
    $('#tabbar').innerHTML = tabs.map(([h, i, l]) => '<a href="#/' + h + '" class="' + (route === h || (h === 'rezepte' && route === 'r') ? 'on' : '') + '">' + ic(i) + l +
      (h === 'einkauf' && shopN ? '<em class="tbadge">' + (shopN > 99 ? '99+' : shopN) + '</em>' : '') + '</a>').join('') +
      '<button class="' + (inMore ? 'on' : '') + '" data-act="more" aria-label="Mehr">' + ic('grid') + 'Mehr</button>';
  }
  function setTheme(v) {
    store.set('theme', v);
    if (v === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = v;
    renderShell();
  }

  /* ---------- Router ---------- */
  function curPath() {
    const h = location.hash.replace(/^#\/?/, '');
    return h.split('?')[0].split('/').map(decodeURIComponent);
  }
  function curQuery() {
    const q = location.hash.split('?')[1] || '';
    return Object.fromEntries(new URLSearchParams(q));
  }
  function route() {
    cleanups.forEach(f => { try { f(); } catch (e) { } }); cleanups = [];
    if (!route.keepOverlay) closeOverlay(); route.keepOverlay = false;
    document.body.classList.remove('cooking');
    const [p, a] = curPath();
    const q = curQuery();
    if (!((p === 'r' || p === 'koch') && a === pantry.id)) resetPantry(null);
    if (!(p === 'r' && a === ingEdit)) ingEdit = null;
    const pages = {
      '': pageStart, rezepte: pageList, r: () => pageRecipe(a), koch: () => pageCook(a), einkauf: pageShop,
      planer: pagePlan, grundlagen: pageLearn, technik: () => pageTech(a), neu: () => pageForm(a),
      erstellen: () => window.pageChat ? window.pageChat(app, q) : notFound(),
      sync: () => window.pageSync ? window.pageSync(app) : notFound(),
      teig: () => window.pageTeig ? window.pageTeig(app, q, a) : notFound(),
      vorrat: () => window.pageVorrat ? window.pageVorrat(app, q) : notFound(),
      zusammen: () => window.pageParallel ? window.pageParallel(app, q) : notFound(),
      rueckblick: () => window.pageStats ? window.pageStats(app, q) : notFound()
    };
    (pages[p] || notFound)(q);
    renderShell();
    app.classList.remove('enter'); void app.offsetWidth; app.classList.add('enter');
    if (!route.keepScroll) window.scrollTo(0, 0);
    route.keepScroll = false;
    reveal();
  }
  function rerender() { const y = window.scrollY; route.keepScroll = true; route.keepOverlay = !!$('#rchat'); route(); window.scrollTo(0, y); }
  function notFound() {
    app.innerHTML = '<span class="eyebrow">Hoppla</span><h1>Seite nicht gefunden</h1><p class="lead">Diese Seite gibt es nicht (mehr).</p><div class="btns" style="margin-top:18px"><a class="btn main" href="#/">Zur Startseite</a></div>';
  }
  let io;
  function reveal() {
    if (!('IntersectionObserver' in window)) { $$('.reveal').forEach(e => e.classList.add('in')); return; }
    if (io) io.disconnect();
    io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -30px 0px' });
    $$('.reveal').forEach(e => io.observe(e));
  }

  /* ---------- Start ---------- */
  // Bereiche der Startseite: Reihenfolge und Sichtbarkeit sind einstellbar
  const START_SEC = { ask: 'KI-Koch fragen', hero: 'Große Bilder oben', tiles: 'Schnellzugriff-Kacheln', week: 'Deine Woche', extra: 'Zuletzt gekocht, Saison', wissen: 'Kochwissen-Laufband', favs: 'Deine Favoriten', all: 'Alle Rezepte' };
  function startOrder() { const o = store.get('startorder', []).filter(k => START_SEC[k]); Object.keys(START_SEC).forEach(k => { if (!o.includes(k)) o.splice(Object.keys(START_SEC).indexOf(k), 0, k); }); return o; }
  function startEditHtml() {
    const o = startOrder(), hid = store.get('starthide', []);
    return '<div class="modal small"><div class="mhead"><div><span class="eyebrow">Startseite</span><h2>Anpassen</h2></div><button class="iconbtn flat" data-act="close" aria-label="Schließen">' + ic('x') + '</button></div>' +
      '<p class="sidenote">Was soll oben stehen, was brauchst du nicht?</p><div class="sord">' +
      o.map((k, i) => '<div class="sordrow' + (hid.includes(k) ? ' off' : '') + '"><label><input type="checkbox" data-act="starttog" data-k="' + k + '"' + (hid.includes(k) ? '' : ' checked') + '>' + START_SEC[k] + '</label><button class="iconbtn flat" data-act="startmv" data-k="' + k + '" data-d="-1" aria-label="Nach oben"' + (i ? '' : ' disabled') + '>' + ic('left') + '</button><button class="iconbtn flat" data-act="startmv" data-k="' + k + '" data-d="1" aria-label="Nach unten"' + (i < o.length - 1 ? '' : ' disabled') + '>' + ic('right') + '</button></div>').join('') +
      '</div><div class="btns"><button class="btn" data-act="startreset">Standard</button><button class="btn main" data-act="close">Fertig</button></div></div>';
  }
  function pageStart() {
    const h = new Date().getHours();
    const hello = h < 11 ? 'Guten Morgen' : h < 17 ? 'Hallo' : 'Guten Abend';
    const rs = allRecipes();
    const f = favs();
    const heroR = rs.slice().sort((a, b) => (f.includes(b.id) - f.includes(a.id)) || (b.created || 0) - (a.created || 0)).slice(0, 4);
    const shopOpen = store.get('shop', []).filter(x => !x.done).length;
    const mon = monday(new Date());
    const plan = store.get('plan', {});
    let s = '<h1 class="hello">' + hello + '! <span class="grad-text">Was kochen wir heute?</span></h1>';
    const part = {}; let cur = 'top';
    const cut = k => { part[cur] = (part[cur] || '') + s; s = ''; cur = k; };
    cut('top');
    const lastBk = Math.max(store.get('lastbackup', 0), store.get('bklater', 0) - 23 * 864e5), first = store.get('firstuse', 0) || (store.set('firstuse', Date.now()), Date.now());
    if (Date.now() - Math.max(lastBk, first) > 30 * 864e5) s += '<div class="bkbanner">' + ic('download') + '<span><b>Zeit für eine Sicherung</b><small>' + (store.get('lastbackup', 0) ? 'Die letzte ist über einen Monat her.' : 'Du hast noch nie eine Sicherungsdatei gespeichert.') + ' Zusätzlich zur Sync – falls einmal etwas schiefgeht.</small></span><button class="btn main small" data-act="bkdo">Jetzt sichern</button><button class="btn small" data-act="bklater">Später</button></div>';
    cut('hero');
    if (heroR.length) {
      s += '<section class="hero">' + heroR.map((r, i) => '<div class="slide' + (i ? '' : ' on') + '">' + (pic(r) ? '<img ' + pic(r) + ' alt="">' : '<div class="slide-bg" style="--c1:' + esc(r.c1) + ';--c2:' + esc(r.c2) + '"><span>' + esc(r.emoji) + '</span></div>') +
        '<div class="slide-text"><span class="eyebrow">' + esc(r.kind) + ' · ' + fmtTime(r.time) + '</span><h1>' + esc(r.title) + '</h1><p>' + esc(r.desc) + '</p>' +
        '<div class="btns"><a class="btn main" href="#/r/' + encodeURIComponent(r.id) + '">Rezept ansehen</a><a class="btn glass" href="#/koch/' + encodeURIComponent(r.id) + '">' + ic('play') + 'Kochen</a></div></div></div>').join('') +
        (heroR.length > 1 ? '<div class="dots">' + heroR.map((r, i) => '<button class="dot' + (i ? '' : ' on') + '" data-act="slide" data-i="' + i + '" aria-label="Bild ' + (i + 1) + '"></button>').join('') + '</div>' : '') + '</section>';
    }
    cut('tiles');
    const tiles = [
      ['rezepte', 'book', 'Rezepte', rs.length + ' im Kochbuch'], ['vorrat', 'pot', 'Was koche ich?', 'Rezepte aus deinem Vorrat'], ['erstellen', 'sparkles', 'Rezepte erstellen', 'Mit KI verbessern & erfinden'],
      ['planer', 'calendar', 'Wochenplaner', 'Was gibt es wann?'], ['einkauf', 'cart', 'Einkaufsliste', shopOpen ? shopOpen + ' offen' : 'Alles erledigt'],
      ['grundlagen', 'learn', 'Grundlagen', 'Techniken, Schnitte, Hitze'], ['neu', 'plus', 'Rezept hinzufügen', 'Eigenes Rezept eintragen'],
      ['teig', 'pizza', 'Teig', 'Rechner, Zeitplan, Versuche'], ['zusammen', 'pan', 'Zusammen kochen', 'Mehrere Gerichte, ein Ablauf'], ['rueckblick', 'chart', 'Koch-Rückblick', 'Deine Küche in Zahlen']];
    s += '<div class="tiles">' + tiles.map((t, i) => '<a class="tile reveal" style="--i:' + i + '" href="#/' + t[0] + '"><span class="ti">' + ic(t[1]) + '</span><span><b>' + t[2] + '</b><small>' + t[3] + '</small></span></a>').join('') + '</div>';
    if (rs.every(r => r.example)) {
      s += '<div class="note reveal" style="margin-top:22px">Hier stehen gerade nur <b>Beispielrezepte</b>. Füge über <a class="term" href="#/neu">Rezept hinzufügen</a> deine eigenen hinzu oder lass dir im <a class="term" href="#/erstellen">Chat</a> eins erstellen. Beispiele kannst du auf der Rezeptseite ausblenden.</div>';
    }
    cut('week');
    s += '<div class="sec"><div><h2>Deine Woche</h2></div><a href="#/planer">Zum Planer →</a></div><div class="wstrip">';
    for (let i = 0; i < 7; i++) {
      const d = addDays(mon, i), k = iso(d), items = plan[k] || [];
      const dishes = items.filter(x => x.k === 'r').map(x => getR(x.id)).filter(Boolean);
      const label = dishes[0] ? dishes[0].title : items[0] ? items[0].t : 'Nichts geplant';
      s += '<a class="wsd reveal' + (k === todayIso() ? ' today' : '') + (items.length ? ' has' : '') + '" style="--i:' + i + '" href="#/planer?d=' + k + '"><small>' + WD[i] + '</small><b>' + d.getDate() + '</b><span class="wsd-ph">' +
        (dishes.length ? dishes.slice(0, 2).map(r => mini(r)).join('') : ic('plus')) + '</span><em>' + esc(label) + '</em></a>';
    }
    s += '</div>';
    const mq = TECHS.map(t => '<a href="#/technik/' + t.id + '">' + ic(t.icon) + esc(t.name) + '</a>').concat(rs.map(r => '<a href="#/r/' + encodeURIComponent(r.id) + '"><span class="dotg"></span>' + esc(r.title) + '</a>')).join('');
    cut('extra');
    if (window.CKX) s += CKX.startBox();
    cut('wissen');
    s += '<div class="sec"><div><h2>Kochwissen</h2><p class="seclead">Techniken und Rezepte auf einen Klick.</p></div><a href="#/grundlagen">Grundlagen →</a></div><div class="marquee"><div>' + mq + mq + '</div></div>';
    cut('favs');
    if (f.length) s += '<div class="sec"><h2>Deine Favoriten</h2><a href="#/rezepte?f=fav">Alle →</a></div><div class="row">' + rs.filter(r => f.includes(r.id)).map((r, i) => card(r, i)).join('') + '</div>';
    cut('all');
    s += '<div class="sec"><h2>Alle Rezepte</h2><a href="#/rezepte">Zur Übersicht →</a></div><div class="row wide-row">' + rs.slice().reverse().map((r, i) => card(r, i, true)).join('') + '</div>';
    cut('');
    // Frag den KI-Koch + was bald abläuft
    const soon = window.CKVORRAT ? CKVORRAT.soon(2) : [];
    part.ask = '<form class="startask reveal" id="startask" autocomplete="off">' + ic('sparkles') + '<input id="startin" placeholder="Frag den KI-Koch: Was koche ich heute mit …?" enterkeyhint="send">' + (window.CKVOICE ? CKVOICE.chatBtns('startin') : '') + '<button class="btn main" type="submit" aria-label="Fragen">' + ic('send') + '</button></form>' +
      (soon.length ? '<a class="soonbar reveal" href="#/vorrat">' + ic('clock') + '<span><b>Bald verbrauchen:</b> ' + soon.slice(0, 4).map(x => esc(x.n) + ' <em>(' + x.label + ')</em>').join(', ') + (soon.length > 4 ? ' …' : '') + '</span><i>Rezepte →</i></a>' : '');
    const ord = startOrder(), hid = store.get('starthide', []);
    app.innerHTML = part.top + ord.filter(k => !hid.includes(k)).map(k => part[k] || '').join('') +
      '<div class="startedit"><button class="btn small" data-act="startedit">' + ic('edit') + 'Startseite anpassen</button></div>';
    if (heroR.length > 1) {
      let cur = 0;
      const go = i => { cur = i; $$('.slide').forEach((e, j) => e.classList.toggle('on', j === i)); $$('.dot').forEach((e, j) => e.classList.toggle('on', j === i)); };
      const t = setInterval(() => go((cur + 1) % heroR.length), 6000);
      onLeave(() => clearInterval(t));
      pageStart.go = i => { go(i); };
    }
  }

  /* ---------- Rezeptliste ---------- */
  let listState = { kind: 'Alle', q: '', sort: 'neu' };
  function pageList(q) {
    if (q.f === 'fav') listState.kind = 'Favoriten';
    const rs = allRecipes();
    const kinds = ['Alle', 'Favoriten'].concat(KINDS.filter(k => rs.some(r => r.kind === k)));
    const tags = [...new Set(rs.flatMap(r => r.tags || []))];
    let list = rs.filter(r => listState.kind === 'Alle' || (listState.kind === 'Favoriten' ? isFav(r.id) : r.kind === listState.kind || (r.tags || []).includes(listState.kind)));
    if (listState.q) {
      const w = listState.q.toLowerCase();
      list = list.filter(r => (r.title + ' ' + r.desc + ' ' + (r.tags || []).join(' ') + ' ' + r.groups.flatMap(g => g.items.map(i => i.n)).join(' ')).toLowerCase().includes(w));
    }
    list.sort(listState.sort === 'top' ? (a, b) => stars(b.id) - stars(a.id) || (b.created || 0) - (a.created || 0) : listState.sort === 'zeit' ? (a, b) => a.time - b.time : listState.sort === 'az' ? (a, b) => a.title.localeCompare(b.title, 'de') : (a, b) => (b.created || 0) - (a.created || 0));
    app.innerHTML = '<span class="eyebrow">Kochbuch</span><h1>Rezepte</h1><p class="lead">Alle deine Rezepte an einem Ort. Filtere nach Kategorie, suche nach Zutaten oder markiere Favoriten.</p>' +
      '<div class="addrow"><input id="lq" type="search" placeholder="Nach Rezept oder Zutat suchen …" value="' + esc(listState.q) + '"><button class="btn" data-x="aiimp" title="Rezept per Foto, Link oder Text mit KI übernehmen">' + ic('camera') + 'Foto / Link</button><button class="btn" data-act="importrec" title="Rezepte aus einer Datei hinzufügen">' + ic('upload') + 'Import</button><a class="btn main" href="#/neu">' + ic('plus') + 'Neu</a></div>' +
      '<div class="chips">' + kinds.concat(tags.filter(t => !kinds.includes(t))).map(k => '<button class="chip' + (listState.kind === k ? ' on' : '') + '" data-act="kind" data-v="' + esc(k) + '">' + esc(k) + '</button>').join('') + '</div>' +
      '<div class="listbar"><p class="count">' + list.length + ' ' + (list.length === 1 ? 'Rezept' : 'Rezepte') + '</p><div class="seg small">' + [['neu', 'Neueste'], ['top', 'Beste'], ['zeit', 'Schnellste'], ['az', 'A–Z']].map(([v, l]) => '<button data-act="sort" data-v="' + v + '" class="' + (listState.sort === v ? 'on' : '') + '">' + l + '</button>').join('') + '</div></div>' +
      (list.length ? '<div class="grid">' + list.map((r, i) => card(r, i)).join('') + '</div>' : emptyBox(listState.kind === 'Favoriten' ? 'Noch keine Favoriten. Tippe auf das Herz bei einem Rezept.' : 'Keine Rezepte gefunden.', '<a class="btn main" href="#/neu">' + ic('plus') + 'Rezept hinzufügen</a><a class="btn" href="#/erstellen">' + ic('sparkles') + 'Mit KI erstellen</a>'));
    const inp = $('#lq');
    inp.addEventListener('input', () => { listState.q = inp.value; clearTimeout(pageList.t); pageList.t = setTimeout(() => { rerender(); const i = $('#lq'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); });
  }

  /* ---------- Rezept ---------- */
  const portions = id => { const p = store.get('portions', {}); const r = getR(id); return p[id] || (r ? r.serves : 2); };
  function pageRecipe(id) {
    const r = getR(id);
    if (!r) return notFound();
    if (pantry.id !== id) resetPantry(id);
    const n = curPortions(id), f = n / r.serves;
    const off = store.get('off_' + id, []);
    let s = '<section class="banner" style="--c1:' + esc(r.c1) + ';--c2:' + esc(r.c2) + '"><div class="bimg' + (pic(r) ? ' has-img' : '') + '">' + (pic(r) ? '<img ' + pic(r) + ' alt="">' : '<span>' + esc(r.emoji) + '</span>') + '</div>' +
      '<a class="btn glass small back" href="#/rezepte">' + ic('left') + 'Rezepte</a>' +
      '<div class="banner-text"><span class="eyebrow">' + esc(r.kind) + (r.example ? ' · Beispielrezept' : '') + '</span><h1>' + esc(r.title) + '</h1><p>' + esc(r.desc) + '</p></div></section>';
    s += '<div class="actions"><span class="meta">' + ic('clock') + fmtTime(r.time) + '</span>' +
      '<span class="meta">' + ic('users') + '<button data-act="por" data-d="-1" aria-label="Weniger">−</button><span id="pn">' + fmtQ(n, '') + '</span> Port.<button data-act="por" data-d="1" aria-label="Mehr">+</button></span>' +
      '<span class="meta">' + ic('chef') + esc(r.level) + '</span><span class="meta">' + heatm(r.heat, ['mild', 'leicht scharf', 'scharf', 'sehr scharf', 'feurig'][r.heat] || '') + '</span>' +
      '<span class="spacer"></span>' +
      '<button class="btn' + (isFav(r.id) ? ' on' : '') + '" data-act="fav" data-id="' + esc(r.id) + '">' + ic('heart') + (isFav(r.id) ? 'Favorit' : 'Merken') + '</button>' +
      '<button class="btn" data-act="toshop" data-id="' + esc(r.id) + '">' + ic('cart') + 'Einkaufsliste</button>' +
      '<button class="btn" data-act="toplan" data-id="' + esc(r.id) + '">' + ic('calendar') + 'Planen</button>' +
      '<button class="btn" data-rc="open" data-id="' + esc(r.id) + '">' + ic('sparkles') + 'Mit KI verbessern</button>' +
      '<a class="btn main" href="#/koch/' + encodeURIComponent(r.id) + '">' + ic('play') + 'Kochmodus</a></div>';
    if (r.tags && r.tags.length) s += '<div class="tagrow">' + r.tags.map(t => '<span>' + esc(t) + '</span>').join('') + '</div>';
    s += ingEdit === id ? '<div class="cols"><div class="sticky">' + ingEditor(r) + '</div>' : ('<div class="cols"><div class="sticky"><div class="sechead"><h2>Zutaten</h2><div class="btns"><button class="btn small" data-act="iedit">' + ic('edit') + 'Bearbeiten</button><button class="btn small' + (pantry.open ? ' on' : '') + '" data-act="pantry">' + ic('check') + 'Hab ich …</button><button class="btn small" data-act="ingreset" data-id="' + esc(r.id) + '">Zurücksetzen</button></div></div>' +
      (pantry.open ? '<div class="pantry"><p id="pinfo"></p><div class="pantrybar"><div class="seg small"><button data-act="pmode" data-v="down" class="' + (pantry.mode === 'down' ? 'on' : '') + '">Abrunden</button><button data-act="pmode" data-v="exact" class="' + (pantry.mode === 'exact' ? 'on' : '') + '">Genau</button></div><button class="btn small" data-act="pclear">Leeren</button></div></div>' : '') +
      '<p class="qhint">' + ic('edit') + 'Tippe auf eine Menge, um sie zu ändern – alle anderen Zutaten werden mitgerechnet.</p>' +
      '<div class="ings' + (pantry.open ? ' pon' : '') + '">' +
      r.groups.map((g, gi) => '<div class="group"><h3>' + esc(g.name) + '</h3>' + g.items.map((it, ii) => {
        const k = gi + '-' + ii, h = pantry.have[k];
        return '<div class="ing' + (off.includes(k) ? ' off' : '') + '" data-act="ing" data-id="' + esc(r.id) + '" data-k="' + k + '"><span>' + esc(it.n) + (it.note ? '<small>' + esc(it.note) + '</small>' : '') + '</span><span class="q" data-q="' + (it.q == null ? '' : it.q) + '" data-u="' + esc(it.u) + '"' + (it.q == null ? '' : ' title="Tippen, um die Menge zu ändern"') + '>' + esc(fmtQ(it.q == null ? null : it.q * f, it.u)) + ' ' + esc(it.u) + '</span>' +
          (it.q != null && pantry.open ? '<span class="have"><input data-k="' + k + '" inputmode="decimal" autocomplete="off" placeholder="hab ich" aria-label="Wie viel ' + esc(it.n) + ' hast du?" value="' + esc(h ? h.raw : '') + '"><em>' + esc(it.u) + '</em><b class="hst"></b></span>' : '') + '</div>';
      }).join('') + '</div>').join('') + '</div></div>');
    s += '<div><div class="stephead"><h2>Zubereitung</h2>' + (window.CKVOICE ? CKVOICE.readBtn() : '') + '</div><div class="steps">' + r.steps.map((st, i) =>
      '<div class="stepitem reveal" style="--i:' + i + '"><span class="num">' + (i + 1) + '</span><div><h3>' + esc(st.t) + '</h3><p>' + stepText(st.d) + '</p>' +
      (st.min ? '<button class="btn small tbtn" style="margin-top:10px" data-act="timer" data-min="' + st.min + '" data-label="' + esc(r.title + ': ' + st.t) + '">' + ic('timer') + st.min + ' Min Timer</button>' : '') + '</div></div>').join('') + '</div>';
    if (r.tips && r.tips.length) s += '<div class="sec" style="margin-top:20px"><h2>Tipps</h2></div><div class="cards3">' + r.tips.map((t, i) => '<div class="box reveal" style="--i:' + i + '"><div class="day">' + ic('bulb') + 'Tipp</div><h3>' + esc(t.h) + '</h3><p class="swap">' + esc(t.p) + '</p></div>').join('') + '</div>';
    if (r.swaps && r.swaps.length) s += '<div class="sec"><h2>Varianten</h2></div><div class="cards3">' + r.swaps.map((t, i) => '<div class="box reveal" style="--i:' + i + '"><div class="day">' + ic('swap') + 'Variante</div><h3>' + esc(t.h) + '</h3><p class="swap">' + esc(t.p) + '</p></div>').join('') + '</div>';
    if (window.CKNUTRI) s += CKNUTRI.section(r);
    if (window.CKX) s += CKX.recipeBox(r);
    const rn = store.get('rnotes', {})[r.id] || {};
    s += '<div class="sec"><div><h2>Meine Notizen</h2><p class="seclead">Wie war es? Was machst du beim nächsten Mal anders? Wird automatisch gespeichert und synchronisiert.</p></div></div>' +
      '<div class="lpanel rnotes"><div class="rstars" role="group" aria-label="Bewertung">' + [1, 2, 3, 4, 5].map(v => '<button data-act="rstar" data-id="' + esc(r.id) + '" data-v="' + v + '" class="' + (v <= (rn.s || 0) ? 'on' : '') + '" aria-label="' + v + ' Sterne">★</button>').join('') + '</div>' +
      '<textarea id="rnote" data-id="' + esc(r.id) + '" rows="3" placeholder="z. B. Beim nächsten Mal weniger Salz, 5 Min. länger im Ofen …">' + esc(rn.t || '') + '</textarea>' +
      (rn.u ? '<small class="rnsaved">Zuletzt geändert am ' + new Date(rn.u).toLocaleDateString('de-AT') + '</small>' : '') + '</div>';
    const techs = (r.techs || []).map(t => TECHS.find(x => x.id === t)).filter(Boolean);
    if (techs.length) s += '<div class="sec"><div><h2>Verwendete Techniken</h2><p class="seclead">Tippe drauf, um sie zu lernen.</p></div></div><div class="techgrid">' + techs.map((t, i) => techCard(t, i)).join('') + '</div>';
    s += '<div class="btns" style="margin-top:40px">' + (isUser(r.id) ? '<a class="btn" href="#/neu/' + encodeURIComponent(r.id) + '">' + ic('edit') + 'Bearbeiten</a>' : '') +
      '<button class="btn" data-act="dup" data-id="' + esc(r.id) + '">' + ic('swap') + 'Als Kopie bearbeiten</button>' +
      (/^ds-/.test(r.id) ? '' : '<button class="btn" data-x="share" data-id="' + esc(r.id) + '">' + ic('send') + 'Als Bild teilen</button>') +
      (r.id === 'mix' ? '' : '<a class="btn" href="#/zusammen?ids=' + encodeURIComponent(r.id) + '">' + ic('pan') + 'Mit anderem Gericht zusammen kochen</a>') +
      '<button class="btn" data-act="del" data-id="' + esc(r.id) + '">' + ic('trash') + (r.example ? 'Beispiel ausblenden' : 'Löschen') + '</button></div></div></div>';
    app.innerHTML = s;
    if (pantry.open) updateIngs(r);
  }
  function setPortions(id, d) {
    const r = getR(id);
    if (pantry.id === id && pantry.n != null) {
      const c = pantry.n;
      pantry.n = Math.max(Math.min(1, c), Math.min(40, d > 0 ? Math.floor(c) + 1 : Math.ceil(c) - 1));
    } else {
      const c = portions(id), p = store.get('portions', {});
      p[id] = Math.max(Math.min(1, c), Math.min(40, d > 0 ? Math.floor(c) + 1 : Math.ceil(c) - 1)); store.set('portions', p);
    }
    updateIngs(r, true);
  }
  // Menge einer Zutat direkt ändern → alle anderen Zutaten werden mitgerechnet
  function setPortionsTo(r, n) {
    n = Math.min(100, Math.max(0.1, Math.round(n * 100) / 100));
    if (pantry.id === r.id && pantry.n != null) pantry.n = n;
    else { const p = store.get('portions', {}); p[r.id] = n; store.set('portions', p); }
  }
  function editQty(row, qel) {
    const r = getR(curPath()[1]); if (!r) return;
    const [gi, ii] = row.dataset.k.split('-').map(Number), it = r.groups[gi] && r.groups[gi].items[ii];
    if (!it || !it.q) return;
    const cur = it.q * curPortions(r.id) / r.serves;
    qel.innerHTML = '<input class="qedit" inputmode="decimal" autocomplete="off" aria-label="Neue Menge für ' + esc(it.n) + '" value="' + String(Math.round(cur * 100) / 100).replace('.', ',') + '"> ' + esc(it.u);
    const inp = qel.querySelector('input'); inp.focus(); inp.select();
    let done = false;
    const finish = ok => {
      if (done) return; done = true;
      let changed = false;
      if (ok && inp.value.trim()) {
        const h = parseHave(inp.value, it.u);
        if (h.bad || !(h.v > 0)) toast(h.bad || 'Bitte eine Menge größer als 0 eingeben', 'info');
        else if (Math.abs(h.v - cur) > cur * 0.001) { setPortionsTo(r, h.v / it.q * r.serves); changed = true; }
      }
      updateIngs(r, changed);
      if (changed) toast('Rezept umgerechnet auf ' + fmtQ(curPortions(r.id), '') + ' Portionen', 'users');
    };
    inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); finish(true); } if (ev.key === 'Escape') { ev.stopPropagation(); finish(false); } });
    inp.addEventListener('blur', () => finish(true));
  }

  /* ---------- Zutaten bearbeiten (wird im Rezept gespeichert) ---------- */
  let ingEdit = null, swapRow = null;
  const UNITS = ['g', 'kg', 'ml', 'l', 'EL', 'TL', 'Prise', 'Bund', 'Zehen', 'Dose', 'Stück', 'Scheiben', 'Handvoll', 'Zweige', 'Stangen', 'Becher', 'Päckchen'];
  const qStr = q => q == null ? '' : String(Math.round(q * 1000) / 1000).replace('.', ',');
  function ingRow(it) {
    it = it || { q: null, u: '', n: '', note: '', cat: '' };
    return '<div class="erow" data-cat="' + esc(it.cat || '') + '" data-orig="' + esc(it.n) + '">' +
      '<input class="eq" inputmode="decimal" autocomplete="off" value="' + qStr(it.q) + '" placeholder="Menge" aria-label="Menge">' +
      '<input class="eu" list="unitlist" autocomplete="off" value="' + esc(it.u) + '" placeholder="Einh." aria-label="Einheit">' +
      '<input class="en" autocomplete="off" value="' + esc(it.n) + '" placeholder="Zutat" aria-label="Zutat">' +
      '<input class="enote" autocomplete="off" value="' + esc(it.note || '') + '" placeholder="Notiz (optional)" aria-label="Notiz">' +
      '<span class="ebtns"><button type="button" class="iconbtn flat" data-act="eswap" title="Ersatz finden" aria-label="Ersatz finden">' + ic('swap') + '</button>' +
      '<button type="button" class="iconbtn flat" data-act="edel" title="Zutat entfernen" aria-label="Zutat entfernen">' + ic('trash') + '</button></span></div>';
  }
  const egroup = g => '<div class="egroup"><div class="eghead"><input class="egname" value="' + esc(g.name) + '" placeholder="Gruppe, z. B. Sauce" aria-label="Gruppenname">' +
    '<button type="button" class="iconbtn flat" data-act="edelgroup" title="Gruppe entfernen" aria-label="Gruppe entfernen">' + ic('trash') + '</button></div>' +
    g.items.map(ingRow).join('') + '<button type="button" class="btn small eadd" data-act="eadd">' + ic('plus') + 'Zutat</button></div>';
  function ingEditor(r) {
    return '<div class="sechead"><h2>Zutaten bearbeiten</h2></div>' +
      '<p class="qhint">' + ic('info') + '<span>Mengen für das Grundrezept (' + r.serves + ' Portionen). Mit ' + ic('swap') + ' findest du Ersatz.</span></p>' +
      '<div class="iedit" id="iedit">' + r.groups.map(egroup).join('') + '</div>' +
      '<datalist id="unitlist">' + UNITS.map(u => '<option value="' + u + '">').join('') + '</datalist>' +
      '<button type="button" class="btn small" data-act="eaddgroup">' + ic('plus') + 'Gruppe</button>' +
      '<p class="qhint" style="margin-top:12px">Die Zubereitungsschritte änderst du unten über „Bearbeiten“.</p>' +
      '<div class="btns" style="margin-top:6px"><button type="button" class="btn main" data-act="esave">' + ic('check') + 'Speichern</button><button type="button" class="btn" data-act="ecancel">Abbrechen</button></div>';
  }
  function saveIngEdit() {
    const r = getR(ingEdit); if (!r) return;
    let bad = null;
    const groups = $$('#iedit .egroup').map(g => ({
      name: $('.egname', g).value.trim() || 'Zutaten',
      items: $$('.erow', g).map(row => {
        const n = $('.en', row).value.trim(), qv = $('.eq', row).value.trim(), u = $('.eu', row).value.trim();
        if (!n) return null;
        let q = null;
        if (qv) { const h = parseHave(qv, ''); if (h.bad || !(h.v >= 0)) { bad = bad || $('.eq', row); return null; } q = h.v; }
        const cat = n === row.dataset.orig && SHOP_CATS[row.dataset.cat] ? row.dataset.cat : guessCat(n);
        return { q, u, n, note: $('.enote', row).value.trim(), cat };
      }).filter(Boolean)
    })).filter(g => g.items.length);
    if (bad) { bad.classList.add('bad'); bad.focus(); toast('Diese Menge ist keine Zahl', 'info'); return; }
    if (!groups.length) { toast('Mindestens eine Zutat eintragen', 'info'); return; }
    saveUserRecipe(normalizeRecipe({ ...r, groups }));
    store.set('off_' + r.id, []);
    ingEdit = null; rerender(); toast('Zutaten gespeichert');
  }
  function openSwap(row) {
    swapRow = row;
    const n = $('.en', row).value.trim(), q = $('.eq', row).value.trim(), u = $('.eu', row).value.trim();
    const low = n.toLowerCase();
    const hit = typeof SWAP_SUGGEST !== 'undefined' ? SWAP_SUGGEST.find(s => s.m.test(low)) : null;
    const lex = typeof INGREDIENTS !== 'undefined' ? INGREDIENTS.find(z => z.match.some(w => low.includes(w))) : null;
    const alts = hit ? hit.alts.filter(a => a.n.toLowerCase() !== low) : [];
    openOverlay('<div class="modal small swapmodal"><div class="mhead"><div><span class="eyebrow">Ersatz finden</span><h2>' + esc(n || 'Zutat') + '</h2></div><button class="iconbtn flat" data-act="close" aria-label="Schließen">' + ic('x') + '</button></div>' +
      (q ? '<p class="qhint">Jetzt: ' + esc((q + ' ' + u).trim()) + '. Die Menge wird beim Austauschen angepasst.</p>' : '') +
      '<span class="tp-l">Vorschläge</span>' + (alts.length ? '<div class="swaplist">' + alts.map(a => swapBtn(a)).join('') + '</div>' : '<p class="tp-text">Für diese Zutat habe ich keine festen Vorschläge. Frag Gemini oder tipp den Ersatz selbst ein.</p>') +
      (lex ? '<div class="tp-box"><small>Aus dem Zutaten-Lexikon</small><p>' + esc(lex.swap) + '</p></div>' : '') +
      '<span class="tp-l">Mit KI</span>' +
      (window.CKAI && CKAI.ready() ? '<div class="swapai"><input id="swapwhy" placeholder="Wunsch, z. B. vegan, nicht im Haus, weniger scharf" autocomplete="off"><button class="btn main small" data-act="swapai">' + ic('sparkles') + 'Gemini fragen</button></div><div id="swapres"></div>'
        : '<p class="tp-text">Für KI-Vorschläge zuerst unter <a class="term" href="#/erstellen" data-act="close">Rezepte erstellen</a> einen Gemini-Schlüssel speichern.</p>') + '</div>');
  }
  // Zeigt beim Vorschlag gleich die neue Menge, z. B. „→ 200 g“
  function swapBtn(a) {
    const row = swapRow, qv = row ? $('.eq', row).value.trim() : '', u0 = row ? $('.eu', row).value.trim() : '';
    const h = qv ? parseHave(qv, '') : null, f = a.f || 1;
    const amount = h && !h.bad ? '→ ' + fmtQ(h.v * f, a.u || u0) + ' ' + (a.u || u0) : (f !== 1 ? '× ' + qStr(f) : '');
    return '<button class="swapalt" data-act="swappick" data-n="' + esc(a.n) + '" data-f="' + f + '" data-u="' + esc(a.u || '') + '" data-note="' + esc(a.note || '') + '"><b>' + esc(a.n) + '</b>' +
      (amount ? '<em>' + esc(amount.trim()) + '</em>' : '') + (a.note || a.why ? '<small>' + esc(a.note || a.why) + '</small>' : '') + '</button>';
  }
  async function askSwapAI() {
    const row = swapRow, out = $('#swapres'); if (!row || !out) return;
    const r = getR(ingEdit), it = { n: $('.en', row).value.trim(), q: $('.eq', row).value.trim(), u: $('.eu', row).value.trim(), note: $('.enote', row).value.trim() };
    const why = ($('#swapwhy') || {}).value || '';
    out.innerHTML = '<p class="tp-text">' + ic('sparkles') + ' Gemini überlegt …</p>';
    const btn = $('[data-act="swapai"]'); if (btn) btn.disabled = true;
    try {
      const list = await CKAI.json('Du bist ein Koch-Assistent. Schlage passende Ersatzzutaten auf Deutsch vor. Antworte NUR mit einem JSON-Array aus 3 bis 5 Objekten: ' +
        '{"n": "Name der Ersatzzutat", "f": Mengenfaktor als Zahl (1 = gleiche Menge), "u": "neue Einheit oder leer, wenn sie gleich bleibt", "why": "kurzer Grund, höchstens 12 Wörter"}. Zahlen mit Dezimalpunkt. ' +
        'Originalmenge × f muss die neue Menge in der Einheit u ergeben. Passt die alte Einheit nicht (z. B. 4 Eier → Tofu in Gramm), gib u an und rechne f entsprechend (4 Eier → 200 g Tofu: f = 50, u = "g").',
        'Rezept: ' + (r ? r.title : '') + '\nAlle Zutaten: ' + (r ? r.groups.flatMap(g => g.items.map(x => x.n)).join(', ') : '') +
        '\nErsetze diese Zutat: ' + [it.q, it.u, it.n].filter(Boolean).join(' ') + (it.note ? ' (' + it.note + ')' : '') + (why.trim() ? '\nWunsch: ' + why.trim() : ''));
      const alts = (Array.isArray(list) ? list : (list && (list.alts || list.items || list.ersatz)) || []).filter(a => a && a.n).slice(0, 6)
        .map(a => ({ n: String(a.n), f: isFinite(+a.f) && +a.f > 0 ? +a.f : 1, u: a.u ? String(a.u) : '', why: a.why ? String(a.why) : '' }));
      if (!$('#swapres')) return;
      out.innerHTML = alts.length ? '<div class="swaplist">' + alts.map(swapBtn).join('') + '</div>' : '<p class="tp-text">Keine Vorschläge erhalten.</p>';
    } catch (e) {
      if ($('#swapres')) out.innerHTML = '<p class="tp-text swaperr">' + ic('info') + esc(e.message || String(e)) + '</p>';
    }
    if (btn) btn.disabled = false;
  }
  function pickSwap(el) {
    const row = swapRow; if (!row || !document.body.contains(row)) { closeOverlay(); return; }
    const old = $('.en', row).value.trim(), f = parseFloat(el.dataset.f) || 1;
    $('.en', row).value = el.dataset.n;
    const qv = $('.eq', row).value.trim();
    if (qv && f !== 1) { const h = parseHave(qv, ''); if (!h.bad) $('.eq', row).value = qStr(Math.round(h.v * f * 100) / 100); }
    if (el.dataset.u) $('.eu', row).value = el.dataset.u;
    $('.enote', row).value = el.dataset.note || (old ? 'statt ' + old : '');
    closeOverlay();
    row.classList.remove('flash'); void row.offsetWidth; row.classList.add('flash');
    toast('Ausgetauscht – zum Übernehmen „Speichern“ tippen', 'swap');
  }

  /* ---------- Vorrat („Hab ich“) – wird nicht gespeichert ---------- */
  let pantry = { id: null, open: false, have: {}, mode: 'down', n: null };
  const resetPantry = id => { pantry = { id, open: false, have: {}, mode: pantry.mode, n: null }; };
  const curPortions = id => pantry.id === id && pantry.n != null ? pantry.n : portions(id);
  const UNIT_BASE = { g: ['g', 1], kg: ['g', 1000], ml: ['ml', 1], l: ['ml', 1000], liter: ['ml', 1000] };
  function parseHave(str, u) {
    const fr = { '½': .5, '¼': .25, '¾': .75, '⅓': 1 / 3, '⅔': 2 / 3 };
    const m = String(str).trim().replace(/(\d),(\d)/, '$1.$2').match(/^(\d+\/\d+|\d*\.?\d+|[½¼¾⅓⅔])\s*([a-zäöüß.]*)$/i);
    if (!m) return { bad: 'Zahl nicht erkannt' };
    let v = fr[m[1]] || (m[1].includes('/') ? m[1].split('/').reduce((a, b) => a / b) : parseFloat(m[1]));
    const tu = m[2].replace(/\.$/, '').toLowerCase(), ru = String(u || '').toLowerCase();
    if (tu && ru && tu !== ru && !tu.startsWith(ru) && !ru.startsWith(tu)) {
      const a = UNIT_BASE[tu], b = UNIT_BASE[ru];
      if (!a || !b || a[0] !== b[0]) return { bad: 'Einheit passt nicht (' + u + ')' };
      v = v * a[1] / b[1];
    }
    return { v };
  }
  function pantryCalc(r) {
    let lim = null, max = Infinity;
    r.groups.forEach((g, gi) => g.items.forEach((it, ii) => {
      const k = gi + '-' + ii, h = pantry.have[k];
      if (!h || h.bad || !it.q) return;
      const n = h.v / it.q * r.serves;
      if (n < max) { max = n; lim = k; }
    }));
    if (!lim) return null;
    let n = pantry.mode === 'down' ? Math.floor(max * 2 + 1e-9) / 2 : max;
    if (n <= 0 && max > 0) n = max; // weniger als eine halbe Portion: genau rechnen
    return { max, n, lim };
  }
  function pantryRecalc(r) {
    const c = pantryCalc(r);
    pantry.n = c && c.max > 0 ? c.n : null;
    return c;
  }
  function updateIngs(r, bump) {
    const n = curPortions(r.id), f = n / r.serves, calc = pantry.id === r.id ? pantryCalc(r) : null;
    const pn = $('#pn'); if (pn) pn.textContent = fmtQ(n, '');
    $$('.ing[data-k]').forEach(row => {
      const k = row.dataset.k, [gi, ii] = k.split('-').map(Number), it = r.groups[gi] && r.groups[gi].items[ii];
      if (!it) return;
      const q = row.querySelector('.q');
      if (it.q != null && q) { q.textContent = fmtQ(it.q * f, it.u) + ' ' + it.u; if (bump) { q.classList.remove('bump'); void q.offsetWidth; q.classList.add('bump'); } }
      const st = row.querySelector('.hst'), h = pantry.have[k], inp = row.querySelector('.have input');
      if (inp) inp.classList.toggle('bad', !!(h && h.bad));
      if (!st) return;
      let t = '', cls = '';
      if (h && h.bad) { t = h.bad; cls = 'miss'; }
      else if (h && it.q) {
        const need = it.q * f, diff = h.v - need, tol = need * 0.01;
        if (diff < -tol) { t = 'fehlt ' + fmtQ(-diff, it.u) + ' ' + it.u; cls = 'miss'; }
        else if (diff <= tol) { t = 'reicht genau'; cls = 'ok'; }
        else { t = 'reicht · Rest ' + fmtQ(diff, it.u) + ' ' + it.u; cls = 'ok'; }
        if (calc && k === calc.lim && cls === 'ok') { t += ' · am knappsten'; cls = 'lim'; }
      }
      st.textContent = t; st.className = 'hst ' + cls;
    });
    const info = $('#pinfo');
    if (info) {
      if (!calc) info.innerHTML = 'Trag bei den Zutaten ein, wie viel du davon da hast, z. B. <b>300</b>, <b>0,3 kg</b> oder <b>2</b>.';
      else if (calc.max <= 0) info.innerHTML = 'Von <b>' + esc(limName(r, calc.lim)) + '</b> hast du nichts – so klappt das Rezept leider nicht.';
      else info.innerHTML = 'Dein Vorrat reicht für <b>' + fmtQ(calc.max, '') + ' Portionen</b>' +
        (pantry.mode === 'down' && Math.abs(calc.n - calc.max) > .01 ? ', abgerundet auf <b>' + fmtQ(calc.n, '') + '</b>' : '') +
        '. Am knappsten: <b>' + esc(limName(r, calc.lim)) + '</b>.' + (Math.abs(n - calc.n) > .01 ? ' Du hast die Portionen von Hand auf ' + fmtQ(n, '') + ' geändert.' : '');
    }
  }
  const limName = (r, k) => { const [gi, ii] = k.split('-').map(Number); return r.groups[gi].items[ii].n; };
  document.addEventListener('input', e => {
    if (e.target.id === 'rnote') {
      const t = e.target, id = t.dataset.id; clearTimeout(t._t);
      t._t = setTimeout(() => { const all = store.get('rnotes', {}), x = all[id] || {}; x.t = t.value.slice(0, 4000); x.u = Date.now(); if (!x.t && !x.s) delete all[id]; else all[id] = x; store.set('rnotes', all); }, 500);
      return;
    }
    const inp = e.target.closest && e.target.closest('.have input');
    if (!inp) return;
    const r = getR(curPath()[1]); if (!r || pantry.id !== r.id) return;
    const k = inp.dataset.k, [gi, ii] = k.split('-').map(Number), it = r.groups[gi].items[ii];
    const v = inp.value.trim();
    if (v) pantry.have[k] = Object.assign(parseHave(v, it.u), { raw: inp.value }); else delete pantry.have[k];
    pantryRecalc(r); updateIngs(r);
  });
  function techCard(t, i) {
    return '<a class="tcard reveal" style="--i:' + i + ';--hc:' + t.hc + ';--spd:' + t.spd + '" href="#/technik/' + t.id + '"><span class="tno">' + pad(TECHS.indexOf(t) + 1) + '</span><span class="ticon">' + ic(t.icon) + '</span><b>' + esc(t.name) + '</b>' + heatm(t.heat) + '</a>';
  }

  /* ---------- Kochmodus ---------- */
  let cook = { id: null, i: 0 }, wake = null;
  // Display anlassen, solange gekocht wird
  async function wakeOn() {
    try { if ('wakeLock' in navigator && !wake && document.visibilityState === 'visible') { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; const w = $('#wakeind'); if (w) w.classList.remove('on'); }); } } catch (e) { wake = null; }
    const w = $('#wakeind'); if (w) w.classList.toggle('on', !!wake);
  }
  function wakeOff() { if (wake) { try { wake.release(); } catch (e) { } wake = null; } }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && document.body.classList.contains('cooking')) wakeOn(); });
  // Minuten aus dem Text holen, wenn der Schritt keine Timer-Zeit hat („10–12 Minuten“ -> 10)
  function stepMin(st) {
    if (st.min) return st.min;
    const m = String(st.d).match(/(\d+(?:[,.]\d+)?)\s*(?:[–-]\s*\d+(?:[,.]\d+)?\s*)?(Min\.?|Minuten)\b/i);
    if (m) return Math.round(parseFloat(m[1].replace(',', '.')));
    const h = String(st.d).match(/(\d+(?:[,.]\d+)?)\s*(?:[–-]\s*\d+(?:[,.]\d+)?\s*)?(Std\.?|Stunden?)\b/i);
    return h ? Math.round(parseFloat(h[1].replace(',', '.')) * 60) : 0;
  }
  // Welche Zutaten kommen in diesem Schritt vor?
  function stepIngs(r, st) {
    // Technik-Links {{id}} zählen als ihr Name mit; Wörter auf den Stamm kürzen („Eier“ = „Ei“, „Zwiebeln“ = „Zwiebel“)
    const raw = (st.t + ' ' + st.d).toLowerCase().replace(/\{\{([a-z0-9-]+)\}\}/g, (m, id) => { const t = TECHS.find(x => x.id === id); return t ? ' ' + t.name.toLowerCase() + ' ' : ' '; });
    const stem = w => w.length > 3 ? w.replace(/(en|er|n|e|s)$/, '') : w;
    const words = (raw.match(/[a-zäöüß]+/g) || []).map(stem);
    // Eigenschaftswörter zählen nicht („rote“ Paprika, „stückige“ Tomaten)
    const ADJ = /^(rot|grün|gelb|weiß|braun|schwarz|sau|saur|edelsüß|glatt|fein|grob|groß|klein|mittel|zum|mit|ohne|nach|und|wunsch|haut|knoch|ganz|frisch)$|(ig|isch|ert|ält|iert|ieb)$/;
    // Oberbegriffe, die im Text oft für die genaue Zutat stehen („Öl“ für Olivenöl, „Mehl“ für Caputo-Mehl)
    const GEN = ['öl', 'mehl', 'essig', 'zuck', 'brüh', 'sahn', 'milch', 'käs', 'tomat', 'zwiebel', 'pfeff', 'salz', 'hef', 'bohn', 'reis', 'nudel', 'fleisch', 'hack', 'joghurt', 'kräut', 'chili'];
    const hitOf = it => ingParts(it.n).some(p => p.some(a => {
      const kw = a.k.split(/[\s-]+/).map(stem).filter(w => w.length >= 2 && !ADJ.test(w));
      if (kw.some(w => words.includes(w))) return true;
      // „Öl“ im Text -> „Olivenöl“, „Mehl“ -> „Weizenmehl“
      return kw.some(x => words.some(t => GEN.includes(t) && x.length > t.length && x.endsWith(t)));
    }));
    // Steht dieselbe Zutat in mehreren Gruppen (Mehl in Poolish und Hauptteig), zählt die Gruppe, die der Schritt nennt
    const named = r.groups.map((g, gi) => r.groups.length > 1 && (g.name.toLowerCase().match(/[a-zäöüß]+/g) || []).map(stem).some(w => w.length >= 4 && words.includes(w)) ? gi : -1).filter(gi => gi >= 0);
    const hits = [];
    r.groups.forEach((g, gi) => g.items.forEach((it, ii) => { if (hitOf(it)) hits.push({ gi, ii, k: ingKey(it.n).split(' ').map(stem).join(' ') }); }));
    const namedKeys = new Set(hits.filter(h => named.includes(h.gi)).map(h => h.k));
    const seen = new Set();
    return hits.filter(h => named.includes(h.gi) || !namedKeys.has(h.k)).filter(h => !seen.has(h.k) && seen.add(h.k)).map(h => h.gi + '-' + h.ii);
  }
  function pageCook(id) {
    const r = getR(id);
    if (!r) return notFound();
    document.body.classList.add('cooking');
    wakeOn(); onLeave(wakeOff);
    if (cook.id !== id) cook = { id, i: 0, dir: 1 };
    const n = r.steps.length, np = curPortions(id), f = np / r.serves;
    if (cook.i >= n) {
      const cols = ['#10b981', '#3b82f6', '#38bdf8', '#34d399', '#6366f1', '#22c55e', '#06b6d4', '#a7f3d0'];
      app.innerHTML = '<div class="donewrap"><div><div class="check"><svg viewBox="0 0 132 132"><circle cx="66" cy="66" r="60"/><path d="M42 68l16 16 32-34"/></svg>' +
        cols.map((c, i) => '<i style="--c:' + c + ';--r:' + (i * 45) + 'deg"></i>').join('') + '</div><h1>Guten Appetit!</h1><p class="lead" style="margin:0 auto 22px">' + esc(r.title) + ' ist fertig.</p>' + (window.CKVORRAT ? CKVORRAT.usedBox(r) : '') + (window.CKX ? CKX.cookDoneBox(r) : '') +
        '<div class="btns" style="justify-content:center"><a class="btn main" href="#/r/' + encodeURIComponent(r.id) + '">Zurück zum Rezept</a><button class="btn" data-act="cookgo" data-i="0">Noch einmal</button></div></div></div>';
      cook.i = n; if (window.CKVOICE) CKVOICE.cookStep(true); return;
    }
    const st = r.steps[cook.i], min = stepMin(st), now = stepIngs(r, st), next = r.steps[cook.i + 1];
    const qty = it => esc(fmtQ(it.q == null ? null : it.q * f, it.u)) + ' ' + esc(it.u);
    const nowList = now.map(k => { const [gi, ii] = k.split('-').map(Number); return r.groups[gi].items[ii]; });
    app.innerHTML = '<div class="cookhead"><a class="btn small" href="' + (r.id === 'mix' ? '#/zusammen' : '#/r/' + encodeURIComponent(r.id)) + '">' + ic('x') + 'Beenden</a><b>' + esc(r.title) + '</b>' +
      (window.CKCOOKAI ? CKCOOKAI.btn() : '') + (window.CKVOICE ? CKVOICE.cookBtn() : '') + '<span class="wakeind' + (wake ? ' on' : '') + '" id="wakeind" title="Das Display bleibt an, solange der Kochmodus offen ist">' + ic('sun') + '<span>Display bleibt an</span></span></div>' +
      '<div class="cookprog"><i style="--from:' + (cook.i / n * 100) + '%;--to:' + ((cook.i + 1) / n * 100) + '%"></i></div>' +
      '<div class="cookdots" role="tablist" aria-label="Schritte">' + r.steps.map((x, i) => '<button class="' + (i === cook.i ? 'on' : i < cook.i ? 'past' : '') + '" data-act="cookgo" data-i="' + i + '" title="' + esc(x.t) + '" aria-label="Schritt ' + (i + 1) + '">' + (i + 1) + '</button>').join('') + '</div>' +
      '<div class="cookcols"><div class="cookstep" style="--dir:' + cook.dir + '"><span class="eyebrow">Schritt ' + (cook.i + 1) + ' von ' + n + (r.id === 'mix' && st.at != null ? ' · ab Minute ' + st.at : '') + '</span><h1>' + esc(st.t) + '</h1><p class="cooktext">' + stepText(st.d) + '</p>' +
      (nowList.length ? '<div class="cooknow"><small>Für diesen Schritt</small>' + nowList.map(it => '<div><span>' + esc(it.n) + '</span><b>' + qty(it) + '</b></div>').join('') + '</div>' : '') +
      (min ? '<button class="btn main" style="margin-top:20px" data-act="timer" data-min="' + min + '" data-label="' + esc(st.t) + '">' + ic('timer') + (min >= 90 ? fmtTime(min) : min + ' Min') + ' Timer starten</button>' : '') +
      (next ? '<p class="cooknext"><small>Danach</small>' + esc(next.t) + '</p>' : '') + '</div>' +
      '<details class="cookings" open><summary><h3>Alle Zutaten für ' + fmtQ(np, '') + ' Port.' + (pantry.id === id && pantry.n != null ? ' <small class="pnote">nach deinem Vorrat</small>' : '') + '</h3></summary>' + r.groups.map((g, gi) => '<div class="group"><h3>' + esc(g.name) + '</h3>' +
        g.items.map((it, ii) => '<div class="ing' + (now.includes(gi + '-' + ii) ? ' now' : '') + '"><span>' + esc(it.n) + '</span><span class="q">' + qty(it) + '</span></div>').join('') + '</div>').join('') + '</details></div>' +
      '<div class="cookbar"><button class="btn" data-act="cookgo" data-i="' + (cook.i - 1) + '"' + (cook.i ? '' : ' disabled') + '>' + ic('left') + 'Zurück</button><span>' + (cook.i + 1) + ' / ' + n + '<small>Wischen geht auch</small></span>' +
      '<button class="btn main" data-act="cookgo" data-i="' + (cook.i + 1) + '">' + (cook.i === n - 1 ? 'Fertig' : 'Weiter') + ic(cook.i === n - 1 ? 'check' : 'right') + '</button></div>';
    if (window.matchMedia('(max-width: 900px)').matches) { const d = $('.cookings'); if (d) d.open = false; }
    if (window.CKVOICE) CKVOICE.cookStep();
  }
  function cookGo(i) {
    const r = getR(cook.id); if (!r) return;
    i = Math.max(0, Math.min(r.steps.length, i));
    if (i === cook.i) return;
    const open = $('.cookings') ? $('.cookings').open : null;
    cook.dir = i >= cook.i ? 1 : -1; cook.i = i;
    pageCook(cook.id); window.scrollTo(0, 0);
    if (open != null && $('.cookings')) $('.cookings').open = open;
  }
  // Wischen im Kochmodus: links = weiter, rechts = zurück
  let swipe = null;
  document.addEventListener('touchstart', e => { if (!document.body.classList.contains('cooking') || e.touches.length !== 1 || e.target.closest('input,textarea,.timers')) { swipe = null; return; } swipe = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() }; }, { passive: true });
  document.addEventListener('touchend', e => {
    if (!swipe || !document.body.classList.contains('cooking')) return;
    const t = e.changedTouches[0], dx = t.clientX - swipe.x, dy = t.clientY - swipe.y, dt = Date.now() - swipe.t; swipe = null;
    if (Math.abs(dx) > 70 && Math.abs(dy) < Math.abs(dx) * .6 && dt < 800) cookGo(cook.i + (dx < 0 ? 1 : -1));
  }, { passive: true });

  /* ---------- Timer ---------- */
  let timers = [], tick = null;
  function startTimer(label, min) {
    timers.push({ id: Date.now() + Math.random(), label, total: min * 60, end: Date.now() + min * 60000, done: false });
    toast('Timer gestartet: ' + (min < 1 ? Math.round(min * 60) + ' Sek' : fmtTime(Math.round(min * 10) / 10)), 'timer');
    renderTimers();
    if (!tick) tick = setInterval(renderTimers, 1000);
  }
  function beep() {
    try {
      const C = window.AudioContext || window.webkitAudioContext; const c = new C();
      [0, .35, .7].forEach(t => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 880; o.connect(g); g.connect(c.destination); g.gain.setValueAtTime(.2, c.currentTime + t); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + t + .3); o.start(c.currentTime + t); o.stop(c.currentTime + t + .3); });
    } catch (e) { }
  }
  function renderTimers() {
    const now = Date.now();
    timers.forEach(t => {
      if (!t.done && now >= t.end) {
        t.done = true; beep(); toast('Timer fertig: ' + t.label, 'timer');
        // Ansage per Stimme – im KI-Koch-Gespräch über den KI-Koch, sonst direkt
        const msg = 'Achtung! Der Timer ' + (t.label ? 'für ' + t.label.replace(/^[^:]*:\s*/, '') + ' ' : '') + 'ist abgelaufen.';
        if (window.CKCOOKAI && CKCOOKAI.active()) CKCOOKAI.announce(msg);
        else if (window.CKVOICE && store.get('timervoice', true)) setTimeout(() => CKVOICE.say(msg, { tag: 'timer' }), 900);
      }
    });
    $('#timers').innerHTML = timers.map(t => {
      const left = Math.max(0, Math.round((t.end - now) / 1000));
      const off = 94.25 * (1 - left / t.total);
      return '<div class="tmr' + (t.done ? ' done' : '') + '"><svg viewBox="0 0 40 40"><circle class="tb" cx="20" cy="20" r="15"/><circle class="tp" cx="20" cy="20" r="15" stroke="' + (t.done ? '#fff' : 'url(#ag)') + '" style="stroke-dashoffset:' + off + '"/></svg>' +
        '<div><b>' + (t.done ? 'Fertig!' : Math.floor(left / 60) + ':' + pad(left % 60)) + '</b><small>' + esc(t.label) + '</small></div><button class="x" data-act="tmrx" data-id="' + t.id + '" aria-label="Timer entfernen">×</button></div>';
    }).join('');
    if (!timers.length && tick) { clearInterval(tick); tick = null; }
  }

  /* ---------- Einkaufsliste ---------- */
  // kg → g und l → ml, damit „1 kg“ und „500 g“ Mehl zusammengezählt werden
  const BASEU = { kg: ['g', 1000], l: ['ml', 1000], liter: ['ml', 1000], cl: ['ml', 10], dl: ['ml', 100] };
  function addToShop(items, from) {
    const list = store.get('shop', []);
    let added = 0;
    items.forEach(it => {
      if (window.CKVORRAT && CKVORRAT.always(it.n)) return; // Wasser, „nach Wunsch“
      let q = it.q, u = String(it.u || '');
      const b = BASEU[u.toLowerCase()]; if (b && q != null) { q *= b[1]; u = b[0]; }
      const key = (it.n + '|' + u).toLowerCase();
      const ex = list.find(x => !x.done && (x.n + '|' + x.u).toLowerCase() === key);
      if (ex) {
        if (ex.q != null && q != null) ex.q += q;
        if (from && !(ex.from || '').split(' · ').includes(from)) ex.from = ex.from ? ex.from + ' · ' + from : from;
      } else list.push({ id: Date.now() + Math.random(), n: it.n, q, u, cat: it.cat || guessCat(it.n), done: false, from: from || '' });
      added++;
    });
    store.set('shop', list);
    return added;
  }
  // Zutaten aller geplanten (nicht erledigten) Gerichte einer Woche
  function weekToShop(day) {
    const p = store.get('plan', {}), start = monday(fromIso(day)); let n = 0, dishes = 0;
    for (let i = 0; i < 7; i++) (p[iso(addDays(start, i))] || []).forEach(x => {
      const r = x.k === 'r' && !x.done && getR(x.id); if (!r) return;
      const f = portions(r.id) / r.serves; dishes++;
      n += addToShop(r.groups.flatMap(g => g.items.map(it => ({ ...it, q: it.q == null ? null : it.q * f }))), r.title);
    });
    toast(n ? n + ' Zutaten aus ' + dishes + (dishes === 1 ? ' Gericht' : ' Gerichten') + ' auf der Einkaufsliste' : 'Für diese Woche ist kein Gericht geplant', 'cart');
    return n;
  }
  let shopView = store.get('shopview', 'cat');
  // Bereiche in der Reihenfolge, wie man durch den Laden geht (einstellbar)
  const SHOP_DEF = ['gemuese', 'brot', 'fleisch', 'milch', 'vorrat', 'gewuerz', 'sonst'];
  function shopOrder() { const o = store.get('shoporder', SHOP_DEF).filter(c => SHOP_CATS[c]); Object.keys(SHOP_CATS).forEach(c => { if (!o.includes(c)) o.push(c); }); return o; }
  function shopText() {
    const list = store.get('shop', []).filter(x => !x.done);
    const line = x => '• ' + ((x.q != null ? fmtQ(x.q, x.u) + ' ' : '') + (x.u ? x.u + ' ' : '')).trim() + (x.q != null || x.u ? ' ' : '') + x.n;
    return 'Einkaufsliste' + nl2 + shopOrder().filter(c => list.some(x => x.cat === c)).map(c => SHOP_CATS[c].name + ':' + nl1 + list.filter(x => x.cat === c).map(line).join(nl1)).join(nl2) + (list.some(x => !SHOP_CATS[x.cat]) ? nl2 + list.filter(x => !SHOP_CATS[x.cat]).map(line).join(nl1) : '');
  }
  const nl1 = '\n', nl2 = '\n\n';
  function shopOrderHtml() {
    const o = shopOrder();
    return '<div class="modal small"><div class="mhead"><div><span class="eyebrow">Einkaufsliste</span><h2>Reihenfolge im Laden</h2></div><button class="iconbtn flat" data-act="close" aria-label="Schließen">' + ic('x') + '</button></div>' +
      '<p class="sidenote">So sortiert, wie du durch deinen Supermarkt gehst – dann musst du nie zurück.</p><div class="sord">' +
      o.map((c, i) => '<div class="sordrow"><span>' + ic(SHOP_CATS[c].icon) + SHOP_CATS[c].name + '</span><button class="iconbtn flat" data-act="sordmv" data-c="' + c + '" data-d="-1" aria-label="Nach oben"' + (i ? '' : ' disabled') + '>' + ic('left') + '</button><button class="iconbtn flat" data-act="sordmv" data-c="' + c + '" data-d="1" aria-label="Nach unten"' + (i < o.length - 1 ? '' : ' disabled') + '>' + ic('right') + '</button></div>').join('') +
      '</div><div class="btns"><button class="btn" data-act="sordreset">Standard</button><button class="btn main" data-act="close">Fertig</button></div></div>';
  }
  function pageShop() {
    const list = store.get('shop', []);
    const done = list.filter(x => x.done).length;
    let s = '<span class="eyebrow">Einkaufen</span><h1>Einkaufsliste</h1><p class="lead">Zutaten aus Rezepten landen hier automatisch, sortiert nach Bereichen im Laden. Gleiche Zutaten werden zusammengezählt.</p>' +
      '<form class="addrow" data-form="shopadd"><input id="shopin" placeholder="z. B. 500 g Mehl" autocomplete="off"><button class="btn main" type="submit">' + ic('plus') + 'Hinzufügen</button></form>';
    const weekBtn = '<button class="btn" data-act="shopweek">' + ic('calendar') + 'Wochenplan übernehmen</button>';
    if (!list.length) { app.innerHTML = s + emptyBox('Die Liste ist leer. Füge oben etwas hinzu, übernimm die Zutaten eines Rezepts oder deinen Wochenplan.', '<a class="btn" href="#/rezepte">Zu den Rezepten</a>' + weekBtn); return; }
    const has = window.CKVORRAT ? CKVORRAT.checker() : () => false;
    list.forEach(x => { x._inv = !x.done && has(x.n); });
    const inv = list.filter(x => x._inv).length;
    s += '<div class="listbar"><p class="count">' + done + ' von ' + list.length + ' erledigt</p><div class="btns"><div class="seg small"><button data-act="shopview" data-v="cat" class="' + (shopView === 'cat' ? 'on' : '') + '">Nach Bereich</button><button data-act="shopview" data-v="list" class="' + (shopView === 'list' ? 'on' : '') + '">Liste</button></div>' +
      '<button class="btn small" data-act="shopshare">' + ic('send') + 'Teilen</button><button class="btn small" data-act="shoporder">' + ic('list') + 'Reihenfolge</button><button class="btn small" data-act="shopweekb">' + ic('calendar') + 'Woche</button><button class="btn small" data-act="shopclean">Erledigte entfernen</button><button class="btn small" data-act="shopclear">Alles löschen</button></div></div>' +
      '<div class="bar" style="max-width:none"><i style="width:' + (done / list.length * 100) + '%"></i></div>' +
      (inv ? '<div class="shopinv">' + ic('check') + '<span><b>' + inv + (inv === 1 ? ' Zutat hast du' : ' Zutaten hast du') + ' laut Vorrat schon.</b> Sie sind unten markiert – prüf kurz, ob die Menge reicht.</span><button class="btn small" data-act="shopinv">Vorhandenes abhaken</button></div>' : '');
    const li = x => '<label class="li' + (x.done ? ' done' : '') + (x._inv ? ' inv' : '') + '"><input type="checkbox" data-act="shopchk" data-id="' + x.id + '"' + (x.done ? ' checked' : '') + '><span class="txt">' + esc(x.n) + (x._inv ? '<em class="invtag">im Vorrat</em>' : '') + (x.from ? '<small class="from">' + esc(x.from) + '</small>' : '') + '</span><span class="amt">' + esc(fmtQ(x.q, x.u)) + ' ' + esc(x.u) + '</span><button class="x" data-act="shopdel" data-id="' + x.id + '" aria-label="Entfernen">×</button></label>';
    if (shopView === 'cat') {
      s += '<div class="groc" style="margin-top:16px">' + shopOrder().filter(c => list.some(x => x.cat === c)).map(c => {
        const xs = list.filter(x => x.cat === c).sort((a, b) => a.done - b.done);
        return '<div class="list reveal"><div class="cat"><span>' + ic(SHOP_CATS[c].icon) + SHOP_CATS[c].name + '</span><em>' + xs.filter(x => !x.done).length + '</em></div>' + xs.map(li).join('') + '</div>';
      }).join('') + '</div>';
    } else s += '<div class="list" style="margin-top:16px">' + list.slice().sort((a, b) => a.done - b.done).map(li).join('') + '</div>';
    s += '<p class="sidenote shophint">Tipp: Am Handy einfach nach rechts wischen zum Abhaken.</p>';
    app.innerHTML = s;
  }

  // Einkaufsliste: nach rechts wischen = abhaken
  let sw = null;
  document.addEventListener('touchstart', e => { const li = e.target.closest('.li'); if (!li || e.touches.length !== 1 || e.target.closest('button,input:not([type=checkbox])')) { sw = null; return; } sw = { li, x: e.touches[0].clientX, y: e.touches[0].clientY, on: false }; }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (!sw) return;
    const dx = e.touches[0].clientX - sw.x, dy = e.touches[0].clientY - sw.y;
    if (!sw.on) { if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { sw = null; return; } if (dx > 12) sw.on = true; }
    if (sw.on) { const d = Math.max(0, Math.min(dx, 140)); sw.li.style.transform = 'translateX(' + d + 'px)'; sw.li.classList.toggle('swok', d > 80); }
  }, { passive: true });
  document.addEventListener('touchend', () => {
    if (!sw) return;
    const s0 = sw; sw = null;
    if (!s0.on) return;
    const ok = s0.li.classList.contains('swok');
    s0.li.style.transform = ''; s0.li.classList.remove('swok');
    if (ok) { const cb = s0.li.querySelector('input[type=checkbox]'); if (cb) { cb.click(); if (navigator.vibrate) navigator.vibrate(15); } }
  }, { passive: true });

  document.addEventListener('submit', e => {
    if (e.target.id !== 'startask') return;
    e.preventDefault();
    const t = $('#startin').value.trim(); if (!t) { $('#startin').focus(); return; }
    CK.pendingAsk = { text: t, voice: !e.submitter };
    location.hash = '#/erstellen';
  });

  /* ---------- Planer ---------- */
  let planView = store.get('planview', 'week'), planCur = new Date(), planSel = todayIso();
  function pagePlan(q) {
    if (q.d) { planSel = q.d; planCur = fromIso(q.d); }
    const plan = store.get('plan', {});
    const today = todayIso();
    let title, body;
    const pill = (x, k, i) => {
      if (x.k === 'r') { const r = getR(x.id); if (!r) return ''; return '<div class="cpill' + (x.done ? ' done' : '') + '" draggable="true" data-drag="' + k + '|' + i + '">' + mini(r) + '<span>' + esc(r.title) + '</span></div>'; }
      return '<div class="cpill' + (x.done ? ' done' : '') + '" draggable="true" data-drag="' + k + '|' + i + '"><span class="dotg"></span><span>' + esc(x.t) + '</span></div>';
    };
    if (planView === 'month') {
      const first = new Date(planCur.getFullYear(), planCur.getMonth(), 1);
      const start = monday(first);
      title = first.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
      body = '<div class="cal"><div class="calhead">' + WD.map(d => '<div class="chead">' + d + '</div>').join('') + '</div><div class="calgrid">';
      for (let i = 0; i < 42; i++) {
        const d = addDays(start, i), k = iso(d), items = plan[k] || [];
        body += '<div class="cell' + (d.getMonth() !== first.getMonth() ? ' out' : '') + (k === today ? ' today' : '') + (k === planSel ? ' sel' : '') + '" data-day="' + k + '" data-act="selday"><span class="dnum">' + d.getDate() + '</span>' +
          items.slice(0, 3).map((x, j) => pill(x, k, j)).join('') + (items.length > 3 ? '<span class="cmore">+' + (items.length - 3) + ' mehr</span>' : '') + '</div>';
      }
      body += '</div></div>';
    } else {
      const start = monday(planCur), end = addDays(start, 6);
      title = start.getDate() + '. ' + start.toLocaleDateString('de-DE', { month: 'short' }) + ' – ' + end.getDate() + '. ' + end.toLocaleDateString('de-DE', { month: 'short', year: 'numeric' });
      body = '<div class="weekcols">';
      for (let i = 0; i < 7; i++) {
        const d = addDays(start, i), k = iso(d), items = plan[k] || [];
        body += '<div class="wday' + (k === today ? ' today' : '') + (k === planSel ? ' sel' : '') + '" data-day="' + k + '" data-act="selday"><div class="whead"><small>' + WD[i] + '</small><b>' + d.getDate() + '</b></div>' +
          items.map((x, j) => {
            if (x.k === 'r') { const r = getR(x.id); if (!r) return ''; return '<a class="wcard' + (x.done ? ' done' : '') + '" draggable="true" data-drag="' + k + '|' + j + '" href="#/r/' + encodeURIComponent(r.id) + '" style="--c1:' + esc(r.c1) + ';--c2:' + esc(r.c2) + '">' + (pic(r) ? '<img ' + pic(r) + ' alt="" loading="lazy">' : '<em>' + esc(r.emoji) + '</em>') + '<span>' + esc(r.title) + '</span></a>'; }
            return '<div class="wnote' + (x.done ? ' done' : '') + '" draggable="true" data-drag="' + k + '|' + j + '">' + esc(x.t) + '</div>';
          }).join('') + '<button class="wadd" data-act="pick" data-day="' + k + '" aria-label="Gericht hinzufügen">' + ic('plus') + '</button></div>';
      }
      body += '</div>';
    }
    const sd = fromIso(planSel), sItems = plan[planSel] || [];
    const panel = '<aside class="daypanel"><span class="eyebrow">' + WDL[wdi(sd)] + (planSel === today ? ' · Heute' : '') + '</span><h2>' + sd.getDate() + '. ' + sd.toLocaleDateString('de-DE', { month: 'long' }) + '</h2>' +
      '<div class="dplist">' + (sItems.length ? sItems.map((x, i) => {
        const r = x.k === 'r' ? getR(x.id) : null;
        return '<div class="dpitem' + (x.done ? ' done' : '') + '"><input type="checkbox" data-act="plandone" data-day="' + planSel + '" data-i="' + i + '"' + (x.done ? ' checked' : '') + ' aria-label="Erledigt">' +
          (r ? '<a class="dpdish" href="#/r/' + encodeURIComponent(r.id) + '">' + mini(r, 'big') + '<span><b>' + esc(r.title) + '</b><small>' + fmtTime(r.time) + ' · ' + esc(r.kind) + '</small></span></a>' : '<span class="dpnote">' + esc(x.t || 'Rezept gelöscht') + '</span>') +
          '<button class="x" data-act="plandel" data-day="' + planSel + '" data-i="' + i + '" aria-label="Entfernen">×</button></div>';
      }).join('') : '<p class="dpempty">Für diesen Tag ist noch nichts geplant.</p>') + '</div>' +
      '<button class="btn main" data-act="pick" data-day="' + planSel + '">' + ic('plus') + 'Gericht wählen</button>' +
      '<form data-form="plannote"><input class="dpinput" id="pnote" placeholder="Notiz, z. B. Reste essen" autocomplete="off"></form>' +
      '<button class="btn small" data-act="weekshop">' + ic('cart') + 'Zutaten dieser Woche einkaufen</button></aside>';
    app.innerHTML = '<span class="eyebrow">Planen</span><h1>Wochenplaner</h1><p class="lead">Plane deine Gerichte. Ziehe sie per Maus auf einen anderen Tag, um sie zu verschieben.</p>' +
      '<div class="pbar"><div class="pnav"><button class="iconbtn flat" data-act="pnav" data-d="-1" aria-label="Zurück">' + ic('left') + '</button><button class="btn small" data-act="ptoday">Heute</button><button class="btn small main" data-wk="open" data-w="' + iso(monday(planCur)) + '">' + ic('sparkles') + 'Woche vorschlagen</button><button class="iconbtn flat" data-act="pnav" data-d="1" aria-label="Weiter">' + ic('right') + '</button><h2 class="ptitle">' + esc(title) + '</h2></div>' +
      '<div class="seg small"><button data-act="pview" data-v="week" class="' + (planView === 'week' ? 'on' : '') + '">Woche</button><button data-act="pview" data-v="month" class="' + (planView === 'month' ? 'on' : '') + '">Monat</button></div></div>' +
      '<div class="pwrap"><div>' + body + '</div>' + panel + '</div>';
  }
  function planAdd(day, item) {
    const plan = store.get('plan', {}); (plan[day] = plan[day] || []).push(item); store.set('plan', plan);
  }
  function openPicker(day) {
    const rs = allRecipes();
    const d = fromIso(day);
    openOverlay('<div class="modal"><div class="mhead"><div><span class="eyebrow">Für ' + WDL[wdi(d)] + ', ' + d.getDate() + '. ' + d.toLocaleDateString('de-DE', { month: 'long' }) + '</span><h2>Gericht wählen</h2></div><button class="iconbtn flat" data-act="close" aria-label="Schließen">' + ic('x') + '</button></div>' +
      '<div class="searchbox big">' + ic('search') + '<input id="pickq" placeholder="Rezept suchen …" autocomplete="off"></div><div class="pickgrid" id="pickres"></div></div>');
    const draw = () => {
      const w = $('#pickq').value.toLowerCase();
      const list = rs.filter(r => (r.title + ' ' + r.kind + ' ' + (r.tags || []).join(' ')).toLowerCase().includes(w));
      $('#pickres').innerHTML = list.length ? list.map(r => '<button class="pick" data-act="pickr" data-id="' + esc(r.id) + '" data-day="' + day + '">' + (pic(r) ? '<span class="pickph"><img ' + pic(r) + ' alt="" loading="lazy"></span>' : '<span class="pickph mini-emo big" style="--c1:' + esc(r.c1) + ';--c2:' + esc(r.c2) + '">' + esc(r.emoji) + '</span>') + '<span><b>' + esc(r.title) + '</b><small>' + fmtTime(r.time) + ' · ' + esc(r.kind) + '</small></span></button>').join('') : '<p class="dpempty">Kein Rezept gefunden.</p>';
    };
    $('#pickq').addEventListener('input', draw); draw(); $('#pickq').focus();
  }
  function openDayPick(id) {
    const r = getR(id), plan = store.get('plan', {});
    const days = Array.from({ length: 14 }, (_, i) => addDays(new Date(), i));
    openOverlay('<div class="modal small"><div class="mhead"><div><span class="eyebrow">Planen</span><h2>' + esc(r.title) + '</h2></div><button class="iconbtn flat" data-act="close" aria-label="Schließen">' + ic('x') + '</button></div>' +
      '<p class="seclead" style="margin:0">An welchem Tag willst du es kochen?</p><div class="daypick">' + days.map(d => {
        const k = iso(d), c = (plan[k] || []).length;
        return '<button data-act="pickr" data-id="' + esc(id) + '" data-day="' + k + '"><small>' + WD[wdi(d)] + '</small><b>' + d.getDate() + '</b>' + (c ? '<em>' + c + '</em>' : '') + '</button>';
      }).join('') + '</div></div>');
  }

  /* ---------- Grundlagen ---------- */
  let learn = { taste: 0, heat: 1, cut: 0, sfam: '' };
  function pageLearn() {
    const sections = [['kueche', 'Küchen-Basics'], ['geschmack', 'Geschmack'], ['gewuerze', 'Gewürze'], ['zutaten', 'Zutaten'], ['techniken', 'Techniken'], ['hitze', 'Hitze'], ['schneiden', 'Schneiden'], ['werkzeuge', 'Rechner & Tabellen']];
    let s = '<span class="eyebrow">Lernen</span><h1>Grundlagen</h1><p class="lead">Das Handwerk hinter jedem Rezept: Wie Geschmack funktioniert, welche Technik wofür gut ist und wie du richtig schneidest.</p>' +
      '<div class="chips jump">' + sections.map(([id, n]) => '<button class="chip" data-act="jump" data-v="' + id + '">' + n + '</button>').join('') + '</div>';
    // Küchen-Basics
    if (typeof KITCHEN_RULES !== 'undefined') s += '<section id="sec-kueche"><div class="sec"><div><h2>Küchen-Basics</h2><p class="seclead">Ein paar Grundregeln, die jedes Gericht besser machen.</p></div></div>' +
      '<div class="spbasics">' + KITCHEN_RULES.map((b, i) => '<div class="box reveal" style="--i:' + i + '"><div class="day">' + ic(b.icon) + esc(b.h) + '</div><p class="swap">' + esc(b.p) + '</p></div>').join('') + '</div>' +
      '<div class="sec sub"><div><h3>Grundausstattung</h3><p class="seclead">Mehr braucht es für fast alle Rezepte nicht – lieber wenige gute Teile als viele mittelmäßige.</p></div></div>' +
      '<div class="kitgrid">' + KITCHEN_KIT.map((k, i) => '<div class="lpanel reveal" style="--i:' + i + '"><h3>' + esc(k.h) + '</h3><ul class="kitlist">' + k.items.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>').join('') + '</div></section>';
    // Geschmacksrad
    const N = TASTES.length, R = 140, r0 = 62, cx = 150, cy = 150;
    const pt = (a, rad) => [cx + rad * Math.cos(a), cy + rad * Math.sin(a)];
    let wheel = '<svg class="wheel" viewBox="0 0 300 300" role="group" aria-label="Geschmacksrad">';
    TASTES.forEach((t, i) => {
      const a0 = (i / N) * Math.PI * 2 - Math.PI / 2 + .02, a1 = ((i + 1) / N) * Math.PI * 2 - Math.PI / 2 - .02, am = (a0 + a1) / 2;
      const [x0, y0] = pt(a0, R), [x1, y1] = pt(a1, R), [x2, y2] = pt(a1, r0), [x3, y3] = pt(a0, r0), [tx, ty] = pt(am, (R + r0) / 2);
      wheel += '<g class="seg-g' + (i === learn.taste ? ' on' : '') + '" data-act="taste" data-i="' + i + '" tabindex="0" role="button" aria-label="' + t.id + '"><path d="M' + x0 + ' ' + y0 + ' A' + R + ' ' + R + ' 0 0 1 ' + x1 + ' ' + y1 + ' L' + x2 + ' ' + y2 + ' A' + r0 + ' ' + r0 + ' 0 0 0 ' + x3 + ' ' + y3 + 'Z" fill="' + t.c + '"/><text x="' + tx + '" y="' + ty + '">' + t.id + '</text></g>';
    });
    wheel += '<circle class="wheel-c" cx="150" cy="150" r="56"/><text class="wheel-t" x="150" y="152" id="wt">' + TASTES[learn.taste].id + '</text><text class="wheel-s" x="150" y="174">Geschmack</text></svg>';
    s += '<section id="sec-geschmack"><div class="sec"><div><h2>Geschmack ausbalancieren</h2><p class="seclead">Tippe auf einen Bereich im Rad.</p></div></div><div class="lpanel reveal"><div class="wheelwrap">' + wheel + '<div id="tastebox">' + tasteBox() + '</div></div></div></section>';
    if (typeof SPICES !== 'undefined') s += spiceSection();
    // Zutaten-Lexikon
    if (typeof INGREDIENTS !== 'undefined') s += '<section id="sec-zutaten"><div class="sec"><div><h2>Zutaten-Lexikon</h2><p class="seclead">Geschmack, Lagerung und Tricks. Tippe auf eine Zutat.</p></div></div><div class="ingrid">' +
      INGREDIENTS.map((z, i) => { const n = ingRecipes(z).length; return '<button class="icard reveal" style="--i:' + i + '" data-act="zutat" data-v="' + z.id + '"><span class="iimg"><img src="' + esc(z.img) + '" alt="" loading="lazy"></span><span class="itext"><b>' + esc(z.name) + '</b><small>' + esc(z.short) + '</small>' + (n ? '<em>' + ic('book') + 'In ' + n + (n === 1 ? ' Rezept' : ' Rezepten') + '</em>' : '') + '</span></button>'; }).join('') + '</div></section>';
    // Techniken
    s += '<section id="sec-techniken"><div class="sec"><div><h2>Techniken</h2><p class="seclead">Die wichtigsten Garmethoden. Die Balken zeigen die Hitze.</p></div></div><div class="techgrid">' + TECHS.map((t, i) => techCard(t, i)).join('') + '</div></section>';
    // Hitze
    s += '<section id="sec-hitze"><div class="sec"><div><h2>Die richtige Hitze</h2><p class="seclead">Schieb den Regler und sieh, wofür jede Stufe gut ist.</p></div></div><div class="lpanel reveal heatpanel"><div class="gaugebox">' + gauge() + '<span id="gnum">Stufe ' + (learn.heat + 1) + ' von 4</span></div>' +
      '<div><input type="range" class="heatrange" id="heatr" min="0" max="3" step="1" value="' + learn.heat + '" aria-label="Hitzestufe"><div class="heatlabels">' + HEAT.map(h => '<span>' + h.n + '</span>').join('') + '</div><div id="heatbox">' + heatBox() + '</div></div></div></section>';
    // Schneiden
    s += '<section id="sec-schneiden"><div class="sec"><div><h2>Schneidetechniken</h2><p class="seclead">Gleich große Stücke garen gleich schnell.</p></div></div><div class="lpanel reveal"><div class="cuttabs">' + CUTS.map((c, i) => '<button class="cuttab' + (i === learn.cut ? ' on' : '') + '" data-act="cut" data-i="' + i + '">' + ic(c.icon) + '<span><b>' + esc(c.name) + '</b><small>' + esc(c.size) + '</small></span></button>').join('') + '</div><div id="cutbox">' + cutBox() + '</div>' +
      '<div class="note knife">' + ic('knife') + '<span><b>Krallengriff:</b> Fingerspitzen der Haltehand nach innen krümmen, die Klinge gleitet an den Fingerknöcheln entlang. So kommt das Messer nie an die Fingerkuppen.</span></div></div></section>';
    // Werkzeuge
    s += '<section id="sec-werkzeuge"><div class="sec"><div><h2>Rechner & Tabellen</h2></div></div><div class="tools">' +
      '<div class="lpanel reveal"><h3>' + ic('salt') + 'Salzrechner</h3><label class="field">Nudelwasser in Litern<input type="number" id="saltw" min="0" step="0.5" value="3"></label><div class="saltres"><b class="saltout grad-text" id="saltwo">30 g</b><small>Salz (10 g pro Liter)</small></div>' +
      '<label class="field">Fleisch zum Vorsalzen in Gramm<input type="number" id="saltm" min="0" step="50" value="500"></label><div class="saltres"><b class="saltout grad-text" id="saltmo">5 g</b><small>Salz (1 % vom Gewicht)</small></div></div>' +
      '<div class="lpanel reveal"><h3>' + ic('thermo') + 'Kerntemperaturen</h3><div class="temps">' + CORE_TEMPS.map(t => '<div class="temp"><span>' + esc(t.n) + '</span><span class="ttrack"><i style="width:' + (t.v / t.max * 100) + '%"></i></span><b>' + t.v + ' °C</b></div>').join('') + '</div></div>' +
      '<div class="lpanel reveal"><h3>' + ic('scale') + 'Umrechnen</h3><div class="conv">' + CONVERSIONS.map(c => '<div><b>' + esc(c.a) + '</b><span>' + esc(c.b) + '</span></div>').join('') + '</div></div></div></section>';
    app.innerHTML = s;
    const calc = () => {
      const w = parseFloat($('#saltw').value.replace(',', '.')) || 0, m = parseFloat($('#saltm').value.replace(',', '.')) || 0;
      $('#saltwo').textContent = fmtQ(w * 10) + ' g'; $('#saltmo').textContent = fmtQ(m / 100) + ' g';
    };
    $('#saltw').addEventListener('input', calc); $('#saltm').addEventListener('input', calc); calc();
    $('#heatr').addEventListener('input', e => { learn.heat = +e.target.value; $('#gaugewrap').outerHTML = gauge(); $('#gnum').textContent = 'Stufe ' + (learn.heat + 1) + ' von 4'; $('#heatbox').innerHTML = heatBox(); });
  }
  /* ---------- Gewürze ---------- */
  const spiceRecipes = sp => allRecipes().filter(r => r.groups.some(g => g.items.some(it => { const n = it.n.toLowerCase(); return sp.match.some(w => n.includes(w)) && !(sp.id === 'kuemmel' && n.includes('kreuzkümmel')) && !(sp.id === 'pfeffer' && /piment|szechuan|sichuan|cayenne|pfefferschote/.test(n)) && !(sp.id === 'paprika' && n.includes('geräuchert')); })));
  function spiceGrid() {
    const list = SPICES.filter(x => !learn.sfam || x.fam === learn.sfam);
    return list.map(x => { const f = SPICE_FAMS[x.fam]; return '<button class="spcard" style="--sc:' + f.c + '" data-act="spice" data-v="' + x.id + '"><b>' + esc(x.n) + '</b><small>' + esc(x.taste.split(/[.–]/)[0]) + '</small></button>'; }).join('');
  }
  function spiceSection() {
    let s = '<section id="sec-gewuerze"><div class="sec"><div><h2>Gewürze</h2><p class="seclead">Wie du Gewürze kaufst, röstest, dosierst und kombinierst.</p></div></div>';
    s += '<div class="spbasics">' + SPICE_BASICS.map((b, i) => '<div class="box reveal" style="--i:' + i + '"><div class="day">' + ic(b.icon) + esc(b.h) + '</div><p class="swap">' + esc(b.p) + '</p></div>').join('') + '</div>';
    s += '<div class="sec sub"><div><h3>Gewürz-Lexikon</h3><p class="seclead">' + SPICES.length + ' Gewürze nach Aroma. Tippe auf eins für Details.</p></div></div>' +
      '<div class="chips spfam"><button class="chip' + (!learn.sfam ? ' on' : '') + '" data-act="sfam" data-v="">Alle</button>' + Object.entries(SPICE_FAMS).map(([k, f]) => '<button class="chip' + (learn.sfam === k ? ' on' : '') + '" style="--sc:' + f.c + '" data-act="sfam" data-v="' + k + '"><i></i>' + esc(f.n) + '</button>').join('') + '</div>' +
      '<div class="spgrid" id="spgrid">' + spiceGrid() + '</div>';
    s += '<div class="sec sub"><div><h3>Gewürzmischungen zum Selbermachen</h3><p class="seclead">Frisch gemischt schmecken sie deutlich besser als fertig gekauft.</p></div></div><div class="spblends">' +
      BLENDS.map((b, i) => '<div class="lpanel reveal spblend" style="--i:' + i + ';--sc:' + b.c + '"><span class="eyebrow">' + esc(b.from) + '</span><h3>' + esc(b.n) + '</h3><p class="swap">' + esc(b.use) + '</p>' +
        '<details><summary>Mischung</summary><ul>' + b.mix.map(m => '<li>' + esc(m) + '</li>').join('') + '</ul><p class="sidenote">' + esc(b.how) + '</p></details></div>').join('') + '</div>';
    s += '<div class="sec sub"><div><h3>Typisch für …</h3><p class="seclead">Welche Gewürze eine Küche ausmachen.</p></div></div><div class="spcuis">' +
      CUISINES.map((c, i) => '<div class="box reveal" style="--i:' + i + '"><div class="day"><span class="spflag">' + c.e + '</span>' + esc(c.n) + '</div><div class="spchips">' + c.s.map(x => '<span>' + esc(x) + '</span>').join('') + '</div><p class="swap">' + esc(c.t) + '</p></div>').join('') + '</div>';
    s += '<p class="sidenote spsrc">Zusammengefasst aus frei zugänglichen Quellen: ' + SPICE_SOURCES.map(x => '<a href="' + esc(x.u) + '" target="_blank" rel="noopener">' + esc(x.n) + '</a>').join(', ') + '.</p></section>';
    return s;
  }
  function openSpice(id) {
    const x = SPICES.find(y => y.id === id); if (!x) return;
    const f = SPICE_FAMS[x.fam], rs = spiceRecipes(x);
    openOverlay('<div class="modal small spmodal" style="--sc:' + f.c + '"><div class="mhead"><div><span class="eyebrow">' + esc(f.n) + '</span><h2>' + esc(x.n) + '</h2></div><button class="iconbtn flat" data-act="close" aria-label="Schließen">' + ic('x') + '</button></div><div class="zbody">' +
      '<div class="tp-box"><small>Geschmack</small><p>' + esc(x.taste) + '</p></div>' +
      '<div class="tp-box"><small>Passt zu</small><p>' + esc(x.pairs) + '</p></div>' +
      '<div class="tp-box"><small>Gute Partner</small><p>' + esc(x.with) + '</p></div>' +
      '<div class="tp-box"><small>So verwendest du es</small><p>' + esc(x.how) + '</p></div>' +
      '<div class="tp-box"><small>Tipp</small><p>' + esc(x.tip) + '</p></div>' +
      '<span class="tp-l">In deinen Rezepten</span>' + (rs.length ? '<div class="minirow">' + rs.map(r => '<a href="#/r/' + encodeURIComponent(r.id) + '" data-act="close">' + mini(r) + esc(r.title) + '</a>').join('') + '</div>' : '<p class="tp-text">Noch in keinem Rezept.</p>') + '</div></div>');
  }
  const ingRecipes = z => allRecipes().filter(r => r.groups.some(g => g.items.some(it => { const n = it.n.toLowerCase(); return z.match.some(w => n.includes(w)) && !(z.id === 'rote-zwiebel' && n.includes('frühlingszwiebel')); })));
  function openZutat(id) {
    const z = INGREDIENTS.find(x => x.id === id); if (!z) return;
    const rs = ingRecipes(z);
    openOverlay('<div class="modal zmodal"><div class="zimg"><img src="' + esc(z.img) + '" alt=""><button class="iconbtn flat" data-act="close" aria-label="Schließen">' + ic('x') + '</button></div>' +
      '<div class="zbody"><span class="eyebrow">Zutaten-Lexikon</span><h2>' + esc(z.name) + '</h2><p class="tp-text">' + esc(z.short) + '</p>' +
      '<div class="tp-box"><small>Geschmack</small><p>' + esc(z.taste) + '</p></div>' +
      '<div class="tp-box"><small>Lagerung</small><p>' + esc(z.store) + '</p></div>' +
      '<span class="tp-l">Tipps</span><ol class="fixlist">' + z.tips.map(t => '<li>' + esc(t) + '</li>').join('') + '</ol>' +
      '<div class="tp-box"><small>Ersatz</small><p>' + esc(z.swap) + '</p></div>' +
      '<span class="tp-l">In deinen Rezepten</span>' + (rs.length ? '<div class="minirow">' + rs.map(r => '<a href="#/r/' + encodeURIComponent(r.id) + '" data-act="close">' + mini(r) + esc(r.title) + '</a>').join('') + '</div>' : '<p class="tp-text">Noch in keinem Rezept.</p>') + '</div></div>');
  }
  function tasteBox() {
    const t = TASTES[learn.taste];
    return '<div class="swapin"><h2 class="tp-name grad-text">' + esc(t.id) + '</h2><p class="tp-text">' + esc(t.text) + '</p><div class="tp-box"><small>Hilft bei</small><p>' + esc(t.helps) + '</p></div>' +
      (t.src ? '<span class="tp-l">Bringt ' + esc(t.id) + ' ins Essen</span><div class="spchips tpsrc">' + t.src.map(x => '<span>' + esc(x) + '</span>').join('') + '</div>' : '') +
      '<span class="tp-l">Zu viel davon? So rettest du es</span><ol class="fixlist">' + t.fix.map(f => '<li>' + esc(f) + '</li>').join('') + '</ol></div>';
  }
  function gauge() {
    const L = Math.PI * 88, frac = (learn.heat + 1) / 4, ang = -67.5 + learn.heat * 45;
    let ticks = '';
    for (let i = 1; i < 4; i++) { const a = Math.PI - (i / 4) * Math.PI; ticks += '<line class="gtick" x1="' + (110 + 78 * Math.cos(a)) + '" y1="' + (118 - 78 * Math.sin(a)) + '" x2="' + (110 + 98 * Math.cos(a)) + '" y2="' + (118 - 98 * Math.sin(a)) + '"/>'; }
    return '<svg class="gauge" id="gaugewrap" viewBox="0 0 220 136" aria-hidden="true"><path class="garc-bg" d="M22 118 A88 88 0 0 1 198 118"/><path class="garc" stroke="url(#hg)" d="M22 118 A88 88 0 0 1 198 118" style="stroke-dasharray:' + (L * frac) + ' 999"/>' + ticks +
      '<g class="needle" style="transform:rotate(' + ang + 'deg)"><path d="M110 118 L110 52"/></g><circle class="ghub" cx="110" cy="118" r="9"/></svg>';
  }
  function heatBox() {
    const h = HEAT[learn.heat];
    const techs = TECHS.filter(t => Math.max(1, t.heat) - 1 === learn.heat || t.heat === learn.heat + 1);
    return '<div class="swapin"><h2 class="tp-name" style="color:' + h.c + '">' + esc(h.n) + '</h2><p class="tp-text">' + esc(h.t) + '</p>' +
      (techs.length ? '<span class="tp-l">Passende Techniken</span><div class="minirow">' + techs.map(t => '<a href="#/technik/' + t.id + '"><span class="mini-emo" style="--c1:' + t.hc + ';--c2:' + t.hc + '">' + ic(t.icon) + '</span>' + esc(t.name) + '</a>').join('') + '</div>' : '') + '</div>';
  }
  function board(c) {
    let p = '';
    const g = (inner, i) => '<g class="pcg" style="--d:' + (i * 25) + 'ms">' + inner + '</g>';
    let k = 0;
    if (c.id === 'wuerfel') for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) p += g('<rect class="pc" x="' + (90 + x * 58) + '" y="' + (80 + y * 52) + '" width="38" height="38" rx="5"/>', k++);
    if (c.id === 'brunoise') for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) p += g('<rect class="pc" x="' + (90 + x * 22 + (y % 2) * 4) + '" y="' + (82 + y * 24) + '" width="13" height="13" rx="2"/>', k++ % 40);
    if (c.id === 'julienne') for (let i = 0; i < 16; i++) p += g('<rect class="pc" x="' + (95 + i * 22) + '" y="' + (84 + (i % 3) * 8) + '" width="8" height="170" rx="3" transform="rotate(' + ((i % 5) - 2) * 2 + ' ' + (99 + i * 22) + ' 170)"/>', i);
    if (c.id === 'ringe') for (let y = 0; y < 3; y++) for (let x = 0; x < 6; x++) p += g('<circle class="pc p2" cx="' + (120 + x * 62 + (y % 2) * 20) + '" cy="' + (110 + y * 66) + '" r="27"/><circle cx="' + (120 + x * 62 + (y % 2) * 20) + '" cy="' + (110 + y * 66) + '" r="17" fill="none" stroke="#f5d0e4" stroke-width="3"/><circle cx="' + (120 + x * 62 + (y % 2) * 20) + '" cy="' + (110 + y * 66) + '" r="8" fill="none" stroke="#f5d0e4" stroke-width="3"/>', k++);
    if (c.id === 'chiffonade') for (let i = 0; i < 18; i++) p += g('<path d="M' + (90 + i * 20) + ' ' + (90 + (i % 4) * 6) + ' q 14 70 -4 180" fill="none" stroke="#4d9a2a" stroke-width="7" stroke-linecap="round"/>', i);
    if (c.id === 'hacken') { let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < 70; i++) { const x = 120 + rnd() * 320, y = 90 + rnd() * 170, s = 5 + rnd() * 7; p += g('<path class="pc p3" d="M' + x + ' ' + y + ' l' + s + ' ' + (-s / 2) + ' l' + (s / 2) + ' ' + s + ' l' + (-s) + ' ' + (s / 2) + 'z"/>', i % 30); } }
    return '<svg class="board" viewBox="0 0 560 340" role="img" aria-label="' + esc(c.name) + ' auf dem Brett"><rect class="wood" x="10" y="10" width="540" height="320" rx="28"/>' +
      '<path class="grain" d="M40 60c80-12 160 12 240 0s180-10 240 4M40 290c90 10 170-10 250 0s160 8 230-6"/><circle class="hole" cx="510" cy="54" r="14"/>' + p +
      '<g class="ruler"><path d="M90 304h120M90 298v12M210 298v12"/><text x="150" y="296">' + esc(c.size) + '</text></g></svg>';
  }
  function cutBox() {
    const c = CUTS[learn.cut];
    return '<div class="cutpanel swapin"><div class="cutvis">' + board(c) + '</div><div><span class="eyebrow">' + esc(c.fr) + '</span><h2 class="tp-name">' + esc(c.name) + '</h2>' +
      '<div class="cutmeta"><span class="meta">' + ic('scale') + esc(c.size) + '</span><span class="meta">Aufwand<span class="speed">' + [1, 2, 3, 4].map(i => '<i class="' + (i <= c.speed ? 'on' : '') + '"></i>').join('') + '</span></span></div>' +
      '<p class="tp-text">' + esc(c.text) + '</p><div class="tp-box"><small>Gut für</small><p>' + esc(c.use) + '</p></div></div></div>';
  }

  /* ---------- Technik ---------- */
  function pageTech(id) {
    const t = TECHS.find(x => x.id === id);
    if (!t) return notFound();
    const i = TECHS.indexOf(t), prev = TECHS[(i + TECHS.length - 1) % TECHS.length], next = TECHS[(i + 1) % TECHS.length];
    const rs = allRecipes().filter(r => (r.techs || []).includes(t.id) || r.steps.some(s => s.d.includes('{{' + t.id + '}}')));
    app.innerHTML = '<a class="btn small" href="#/grundlagen">' + ic('left') + 'Grundlagen</a>' +
      '<section class="techhero" style="--hc:' + t.hc + ';--spd:' + t.spd + '"><div class="ticonbox"><span class="ticon xl">' + ic(t.icon) + '</span></div><div><span class="eyebrow">Technik ' + pad(i + 1) + '</span><h1>' + esc(t.name) + '</h1><p class="lead">' + esc(t.short) + '</p>' + heatm(t.heat, 'Hitze') + '</div></section>' +
      '<div class="techcols"><div><div class="sec"><h2>So geht’s</h2></div><p class="tp-text">' + esc(t.text) + '</p><ol class="fixlist">' + t.steps.map(s => '<li>' + esc(s) + '</li>').join('') + '</ol></div>' +
      '<div class="techside"><div class="box"><div class="day">' + ic('info') + 'Typische Fehler</div>' + t.mistakes.map(m => '<p>' + esc(m) + '</p>').join('') + '</div>' +
      '<div class="box"><div class="day">' + ic('book') + 'In deinen Rezepten</div>' + (rs.length ? '<div class="minirow">' + rs.map(r => '<a href="#/r/' + encodeURIComponent(r.id) + '">' + mini(r) + esc(r.title) + '</a>').join('') + '</div>' : '<p>Noch in keinem Rezept verwendet.</p>') + '</div></div></div>' +
      '<div class="btns" style="margin-top:40px;justify-content:space-between"><a class="btn" href="#/technik/' + prev.id + '">' + ic('left') + esc(prev.name) + '</a><a class="btn" href="#/technik/' + next.id + '">' + esc(next.name) + ic('right') + '</a></div>';
  }

  /* ---------- Rezept-Formular ---------- */
  function pageForm(id) {
    const r = id ? getR(id) : null;
    if (id && !r) return notFound();
    const v = r || { title: '', kind: 'Hauptgericht', emoji: '🍽️', desc: '', time: 30, serves: 2, level: 'Leicht', heat: 0, tags: [], groups: [], steps: [], tips: [], techs: [] };
    const ingText = v.groups.map(g => (v.groups.length > 1 || g.name !== 'Zutaten' ? g.name + ':\n' : '') + g.items.map(ingLine).join('\n')).join('\n\n');
    const stepText = v.steps.map(s => s.t + ': ' + s.d + (s.min ? ' (' + s.min + ' Min)' : '')).join('\n');
    const tipText = (v.tips || []).map(t => t.h + ': ' + t.p).join('\n');
    const opt = (list, cur) => list.map(x => '<option' + (x === cur ? ' selected' : '') + '>' + esc(x) + '</option>').join('');
    app.innerHTML = '<span class="eyebrow">' + (r ? 'Bearbeiten' : 'Neues Rezept') + '</span><h1>' + (r ? esc(r.title) : 'Rezept hinzufügen') + '</h1>' +
      '<p class="lead">Trag dein Rezept ein. Mengen erkennt Cookinary automatisch, wenn du sie an den Anfang der Zeile schreibst, z. B. „200 g Mehl“.</p>' +
      '<form class="rform" data-form="recipe" data-id="' + esc(r && isUser(r.id) ? r.id : '') + '">' +
      '<div class="fgrid"><label class="f wide2">Name<input name="title" required maxlength="120" value="' + esc(v.title) + '" placeholder="z. B. Omas Gulasch"></label>' +
      '<label class="f">Symbol (Emoji)<input name="emoji" maxlength="4" value="' + esc(v.emoji) + '"></label>' +
      '<label class="f">Kategorie<select name="kind">' + opt(KINDS, v.kind) + '</select></label>' +
      '<label class="f wide4">Kurzbeschreibung<input name="desc" maxlength="300" value="' + esc(v.desc) + '" placeholder="Ein Satz, der Lust auf das Gericht macht"></label>' +
      '<label class="f wide4">Foto <small>Optional. Bild in den Ordner „cookinary/img“ legen und hier den Namen eintragen, z. B. img/gulasch.jpg – oder einen https-Link.</small><input name="img" value="' + esc(v.img || '') + '" placeholder="img/meinfoto.jpg"></label>' +
      '<label class="f">Zeit (Minuten)<input name="time" type="number" min="0" value="' + v.time + '"></label>' +
      '<label class="f">Portionen<input name="serves" type="number" min="1" value="' + v.serves + '"></label>' +
      '<label class="f">Schwierigkeit<select name="level">' + opt(['Leicht', 'Mittel', 'Anspruchsvoll'], v.level) + '</select></label>' +
      '<label class="f">Schärfe (0–4)<input name="heat" type="number" min="0" max="4" value="' + v.heat + '"></label>' +
      '<label class="f wide4">Stichwörter (mit Komma getrennt)<input name="tags" value="' + esc((v.tags || []).join(', ')) + '" placeholder="Vegetarisch, Schnell, Meal Prep"></label></div>' +
      '<label class="f">Zutaten <small>Eine Zutat pro Zeile. Gruppen mit Doppelpunkt, z. B. „Sauce:“. Notizen nach einem Komma.</small><textarea name="ings" rows="10" placeholder="Teig:\n250 g Mehl\n1 Prise Salz\n\nFüllung:\n2 Zwiebeln, fein gewürfelt">' + esc(ingText) + '</textarea></label>' +
      '<label class="f">Zubereitung <small>Ein Schritt pro Zeile. Optional „Titel: Text“. Mit „(10 Min)“ bekommt der Schritt einen Timer.</small><textarea name="steps" rows="9" placeholder="Anbraten: Zwiebeln in Öl goldbraun braten (5 Min)\nKöcheln: Alles zusammen köcheln lassen (20 Min)">' + esc(stepText) + '</textarea></label>' +
      '<label class="f">Tipps <small>Optional, einer pro Zeile.</small><textarea name="tips" rows="3">' + esc(tipText) + '</textarea></label>' +
      '<div class="f"><span>Verwendete Techniken</span><div class="chips" style="margin-top:6px">' + TECHS.map(t => '<label class="chip chk"><input type="checkbox" name="techs" value="' + t.id + '"' + ((v.techs || []).includes(t.id) ? ' checked' : '') + '>' + esc(t.name) + '</label>').join('') + '</div></div>' +
      '<div class="btns" style="margin-top:10px"><button class="btn main" type="submit">' + ic('check') + 'Speichern</button><a class="btn" href="' + (r ? '#/r/' + encodeURIComponent(r.id) : '#/rezepte') + '">Abbrechen</a></div></form>';
  }
  function readForm(form) {
    const fd = new FormData(form);
    const groups = []; let cur = null;
    String(fd.get('ings') || '').split('\n').forEach(line => {
      const l = line.trim();
      if (!l) return;
      if (/:$/.test(l)) { cur = { name: l.slice(0, -1).trim(), items: [] }; groups.push(cur); return; }
      if (!cur) { cur = { name: 'Zutaten', items: [] }; groups.push(cur); }
      const it = parseIngLine(l); if (it) cur.items.push(it);
    });
    const steps = String(fd.get('steps') || '').split('\n').map(l => l.trim()).filter(Boolean).map((l, i) => {
      let min; l = l.replace(/\((\d+)\s*(?:Min\.?|Minuten)\)/i, (m, n) => { min = +n; return ''; }).trim();
      const ci = l.indexOf(':');
      return ci > 0 && ci < 40 ? { t: l.slice(0, ci).trim(), d: l.slice(ci + 1).trim(), min } : { t: 'Schritt ' + (i + 1), d: l, min };
    });
    const tips = String(fd.get('tips') || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => { const ci = l.indexOf(':'); return ci > 0 && ci < 40 ? { h: l.slice(0, ci), p: l.slice(ci + 1).trim() } : { h: 'Tipp', p: l }; });
    return { title: fd.get('title'), emoji: fd.get('emoji'), img: fd.get('img'), kind: fd.get('kind'), desc: fd.get('desc'), time: fd.get('time'), serves: fd.get('serves'), level: fd.get('level'), heat: fd.get('heat'), tags: fd.get('tags'), groups, steps, tips, techs: fd.getAll('techs') };
  }

  /* ---------- Suche ---------- */
  function openSearch() {
    openOverlay('<div class="modal"><div class="searchbox big">' + ic('search') + '<input id="palq" placeholder="Rezepte, Zutaten, Techniken, Seiten …" autocomplete="off"></div><div class="palres" id="palres"></div></div>');
    let sel = 0, items = [];
    const draw = () => {
      const w = $('#palq').value.trim().toLowerCase();
      const pages = NAV.flatMap(g => g.items).concat([['neu', 'plus', 'Rezept hinzufügen']]).filter(p => !w || p[2].toLowerCase().includes(w)).map(p => ({ g: 'Seiten', h: '#/' + p[0], t: p[2], s: '', i: p[1] }));
      const rs = allRecipes().filter(r => !w || (r.title + ' ' + r.kind + ' ' + (r.tags || []).join(' ') + ' ' + r.groups.flatMap(g => g.items.map(x => x.n)).join(' ')).toLowerCase().includes(w)).map(r => ({ g: 'Rezepte', h: '#/r/' + encodeURIComponent(r.id), t: r.title, s: fmtTime(r.time) + ' · ' + r.kind, r }));
      const ts = TECHS.filter(t => !w || (t.name + ' ' + t.short).toLowerCase().includes(w)).map(t => ({ g: 'Techniken', h: '#/technik/' + t.id, t: t.name, s: t.short, i: t.icon }));
      items = (w ? rs.concat(ts, pages) : pages.concat(rs.slice(0, 5)));
      sel = Math.min(sel, Math.max(0, items.length - 1));
      let last = '';
      $('#palres').innerHTML = items.length ? items.map((x, j) => (x.g !== last ? '<div class="pgroup">' + (last = x.g) + '</div>' : '') +
        '<a class="pres' + (j === sel ? ' sel' : '') + '" href="' + x.h + '" data-act="close">' + (x.r ? (pic(x.r) ? '<img ' + pic(x.r) + ' alt="" loading="lazy">' : '<span class="pico" style="--c1:' + esc(x.r.c1) + ';--c2:' + esc(x.r.c2) + '">' + esc(x.r.emoji) + '</span>') : '<span class="pico">' + ic(x.i) + '</span>') +
        '<span><b>' + esc(x.t) + '</b>' + (x.s ? '<small>' + esc(x.s) + '</small>' : '') + '</span></a>').join('') : '<p class="dpempty">Nichts gefunden.</p>';
    };
    const q = $('#palq');
    q.addEventListener('input', () => { sel = 0; draw(); });
    q.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % Math.max(1, items.length); draw(); const s = $('.pres.sel'); if (s) s.scrollIntoView({ block: 'nearest' }); }
      if (e.key === 'Enter' && items[sel]) { location.hash = items[sel].h; closeOverlay(); }
    });
    draw(); q.focus();
  }

  /* ---------- Fenster ---------- */
  function openOverlay(html) {
    const o = $('#overlay');
    o.innerHTML = '<div class="backdrop" data-act="close"></div>' + html; o.hidden = false;
  }
  // Eigene Bestätigungsfrage statt Browser-Dialog – funktioniert auch dort, wo Browser Dialoge blockieren
  function ask(msg, opt) {
    opt = opt || {};
    const danger = opt.danger != null ? opt.danger : /lösch|leeren|entfern|beenden|ersetzen|ausblenden/i.test(msg);
    return new Promise(res => {
      const prev = document.activeElement;
      const w = document.createElement('div');
      w.className = 'ckask'; w.setAttribute('role', 'alertdialog'); w.setAttribute('aria-modal', 'true');
      w.innerHTML = '<div class="ckask-bg"></div><div class="ckask-box"><p>' + esc(msg).replace(/\n/g, '<br>') + '</p><div class="btns">' +
        '<button type="button" class="btn" data-a="0">' + esc(opt.cancel || 'Abbrechen') + '</button>' +
        '<button type="button" class="btn main' + (danger ? ' danger' : '') + '" data-a="1">' + esc(opt.ok || 'OK') + '</button></div></div>';
      const done = v => { document.removeEventListener('keydown', key, true); w.remove(); if (prev && prev.focus) try { prev.focus(); } catch (e) { } res(v); };
      const key = ev => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); done(opt.dismiss ? null : false); } };
      w.addEventListener('click', ev => { ev.stopPropagation(); const b = ev.target.closest('[data-a]'); if (b) done(b.dataset.a === '1'); else if (ev.target.classList.contains('ckask-bg')) done(opt.dismiss ? null : false); });
      document.addEventListener('keydown', key, true);
      document.body.appendChild(w);
      w.querySelector('[data-a="1"]').focus();
    });
  }
  document.addEventListener('click', e => { const a = e.target.closest('.msheet a[href^="#/"]'); if (a && a.getAttribute('href') === location.hash) closeOverlay(); });
  function closeOverlay() { const o = $('#overlay'); o.hidden = true; o.innerHTML = ''; }

  /* ---------- Sichern / Laden ---------- */
  function exportData() {
    const data = {};
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('ck_') && !k.startsWith('ck_key')) data[k] = localStorage.getItem(k); }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'cookinary', v: 1, data }, null, 1)], { type: 'application/json' }));
    a.download = 'cookinary-sicherung-' + todayIso() + '.json'; a.click(); store.set('lastbackup', Date.now());
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('Sicherung heruntergeladen', 'download');
  }
  // Rezepte aus einer Datei hinzufügen (z. B. aus einem Kochbuch umgewandelt) – Bestehendes bleibt
  function importRecipes() {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/json,.json';
    inp.onchange = async () => {
      const f = inp.files[0]; if (!f) return;
      let raw, jd;
      try {
        const j = JSON.parse(await f.text());
        raw = ((Array.isArray(j) ? j : j && (j.recipes || (j.app === 'cookinary' && j.data && j.data.ck_user && JSON.parse(j.data.ck_user)))) || []).filter(x => x && x.title);
        jd = j && !Array.isArray(j) && Array.isArray(j.doughs) ? j.doughs.filter(d => d && d.id && d.name) : [];
        if (!raw.length && !jd.length) throw new Error();
      } catch (e) { return toast('In dieser Datei wurden keine Rezepte gefunden', 'info'); }
      // Teig-Ordner (z. B. aus einem Kochbuch) – landen privat in deinen Teig-Daten
      if (jd.length && window.CKTEIG) {
        const n = await CKTEIG.importDoughs(jd);
        if (!raw.length) { if (n) { location.hash = '#/teig'; rerender(); } return; }
      }
      const recs = raw.map(x => normalizeRecipe(Object.assign({}, x, { example: false, photo: undefined })));
      const user = store.get('user', []);
      const have = new Set(allRecipes().map(r => r.id).concat(user.map(r => r.id)));
      const fresh = recs.filter(r => !have.has(r.id)), dupes = recs.filter(r => have.has(r.id));
      const upd = dupes.filter(r => user.some(u => u.id === r.id));
      let doUpd = false;
      if (fresh.length) {
        if (!(await ask(fresh.length + ' Rezept' + (fresh.length === 1 ? '' : 'e') + ' hinzufügen?' + (dupes.length ? '\n' + dupes.length + ' gibt es schon.' : '') + '\nDeine bisherigen Rezepte bleiben erhalten.', { ok: 'Hinzufügen' }))) return;
        if (upd.length) doUpd = await ask(upd.length + ' Rezept' + (upd.length === 1 ? '' : 'e') + ' aus dieser Datei hast du schon. Mit der neuen Version überschreiben (Text und Foto)?', { ok: 'Überschreiben', cancel: 'Behalten', danger: false });
      } else if (upd.length) {
        doUpd = await ask('Alle ' + upd.length + ' Rezepte sind schon da. Mit der neuen Version aus der Datei überschreiben (Text und Foto)?', { ok: 'Überschreiben', danger: false });
        if (!doUpd) return;
      } else return toast('Alle ' + recs.length + ' Rezepte sind schon da', 'info');
      const take = fresh.concat(doUpd ? upd : []);
      const phData = r => { const x = raw[recs.indexOf(r)]; return x && /^data:image\//.test(String(x.photoData || '')) ? x.photoData : null; };
      const withPh = take.filter(phData).length;
      if (withPh) toast('Importiere ' + take.length + ' Rezepte und ' + withPh + ' Fotos …', 'info');
      const newIds = [], base = Date.now();
      for (let i = 0; i < take.length; i++) {
        const r = take[i], d = phData(r), prev = user.find(u => u.id === r.id);
        if (d && window.CKPHOTO) {
          try { const b = await (await fetch(d)).blob(); r.photo = await CKPHOTO.add(b); newIds.push(r.photo); } catch (e) { }
        }
        if (prev) {
          if (prev.photo && r.photo && prev.photo !== r.photo) CKPHOTO.remove(prev.photo);
          if (!r.photo && prev.photo) r.photo = prev.photo;
          r.c1 = prev.c1; r.c2 = prev.c2; r.created = prev.created || base + i; r.updated = base + i;
          user[user.indexOf(prev)] = r;
        } else { r.created = base + i; r.updated = base + i; user.push(r); }
      }
      store.set('user', user);
      if (window.CKPHOTO && newIds.length) CKPHOTO.commit(newIds);
      if (window.CKSYNC) CKSYNC.touch();
      const nUp = take.length - fresh.length;
      toast((fresh.length ? fresh.length + ' Rezepte hinzugefügt' : '') + (fresh.length && nUp ? ', ' : '') + (nUp ? nUp + ' aktualisiert' : '') + (newIds.length ? ' · ' + newIds.length + ' Fotos' : ''), 'check');
      location.hash = '#/rezepte'; rerender();
    };
    inp.click();
  }
  function importData() {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/json,.json';
    inp.onchange = () => {
      const f = inp.files[0]; if (!f) return;
      f.text().then(async t => {
        const j = JSON.parse(t);
        if (!j || j.app !== 'cookinary' || typeof j.data !== 'object') throw new Error();
        if (!(await ask('Aktuelle Daten durch die Sicherung ersetzen?', { ok: 'Ersetzen' }))) return;
        Object.entries(j.data).forEach(([k, v]) => { if (k.startsWith('ck_') && !k.startsWith('ck_key') && !['ck_syncmeta', 'ck_ghcfg'].includes(k) && typeof v === 'string') localStorage.setItem(k, v); });
        if (window.CKSYNC) CKSYNC.touch();
        toast('Sicherung geladen'); route();
      }).catch(() => toast('Das ist keine gültige Cookinary-Sicherung', 'info'));
    };
    inp.click();
  }

  /* ---------- Klicks ---------- */
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act, id = el.dataset.id;
    const A = {
      fav() {
        e.preventDefault(); e.stopPropagation();
        const f = favs(), on = !f.includes(id);
        store.set('favs', on ? f.concat(id) : f.filter(x => x !== id));
        if (el.classList.contains('heart')) { el.classList.toggle('on', on); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
        else rerender();
        toast(on ? 'Zu Favoriten hinzugefügt' : 'Aus Favoriten entfernt', 'heart');
      },
      theme() { setTheme(el.dataset.v); },
      cycletheme() { const o = ['auto', 'light', 'dark']; setTheme(o[(o.indexOf(store.get('theme', 'auto')) + 1) % 3]); },
      search() { openSearch(); },
      close() { if (el.tagName !== 'A') e.preventDefault(); closeOverlay(); },
      slide() { pageStart.go && pageStart.go(+el.dataset.i); },
      kind() { listState.kind = el.dataset.v; if (location.hash.includes('f=fav')) location.hash = '#/rezepte'; else rerender(); },
      sort() { listState.sort = el.dataset.v; rerender(); },
      por() { setPortions(curPath()[1], +el.dataset.d); },
      pantry() { const r = getR(curPath()[1]); if (!r) return; if (pantry.open) resetPantry(r.id); else pantry.open = true; rerender(); if (pantry.open) { const i = $('.have input'); if (i) i.focus({ preventScroll: true }); } },
      pmode() { const r = getR(curPath()[1]); pantry.mode = el.dataset.v; if (r) pantryRecalc(r); rerender(); },
      pclear() { const r = getR(curPath()[1]); pantry.have = {}; pantry.n = null; rerender(); },
      ing() {
        if (e.target.closest('.have') || e.target.closest('.qedit')) return;
        const qel = e.target.closest('.q');
        if (qel && qel.dataset.q !== '') return editQty(el, qel);
        const k = el.dataset.k, key = 'off_' + id, off = store.get(key, []); const on = !off.includes(k); store.set(key, on ? off.concat(k) : off.filter(x => x !== k)); el.classList.toggle('off', on); },
      ingreset() { store.set('off_' + id, []); $$('.ing.off').forEach(x => x.classList.remove('off')); },
      toshop() {
        const r = getR(id), f = curPortions(id) / r.serves, off = store.get('off_' + id, []);
        const items = r.groups.flatMap((g, gi) => g.items.filter((it, ii) => !off.includes(gi + '-' + ii)).map(it => ({ ...it, q: it.q == null ? null : it.q * f })));
        addToShop(items, r.title); toast(items.length + ' Zutaten auf der Einkaufsliste', 'cart');
      },
      toplan() { openDayPick(id); },
      pickr() { planAdd(el.dataset.day, { k: 'r', id, done: false }); closeOverlay(); const d = fromIso(el.dataset.day); toast('Geplant für ' + WDL[wdi(d)] + ', ' + d.getDate() + '.', 'calendar'); if (curPath()[0] === 'planer') { planSel = el.dataset.day; rerender(); } },
      async del() {
        const r = getR(id);
        if (!await ask(r.example ? 'Beispielrezept ausblenden?' : '„' + r.title + '“ wirklich löschen? Das kann nicht rückgängig gemacht werden.', { ok: r.example ? 'Ausblenden' : 'Löschen' })) return;
        if (r.example) store.set('hidden', store.get('hidden', []).concat(id)); else store.set('user', store.get('user', []).filter(x => x.id !== id));
        toast(r.example ? 'Beispiel ausgeblendet' : 'Rezept gelöscht', 'trash'); location.hash = '#/rezepte';
      },
      dup() { const r = getR(id); const c = normalizeRecipe({ ...JSON.parse(JSON.stringify(r)), id: undefined, example: false, created: Date.now(), title: r.title + ' (meine Version)' }); saveUserRecipe(c); location.hash = '#/neu/' + encodeURIComponent(c.id); },
      timer() { startTimer(el.dataset.label, +el.dataset.min); },
      tmrx() { timers = timers.filter(t => String(t.id) !== id); renderTimers(); },
      cookgo() { cookGo(+el.dataset.i); },
      shopchk() {
        const l = store.get('shop', []); const x = l.find(x => String(x.id) === id);
        if (x) {
          x.done = el.checked;
          // Abgehakt = gekauft -> in den Vorrat; wieder abgehakt -> wieder raus
          if (window.CKVORRAT) {
            if (el.checked) { const ks = CKVORRAT.add([x.n]); if (ks.length) { x.vr = ks; toast(x.n + ' ist jetzt im Vorrat', 'check'); } }
            else if (x.vr) { CKVORRAT.remove(x.vr); delete x.vr; }
          }
        }
        store.set('shop', l); setTimeout(rerender, 180);
      },
      shopdel() { e.preventDefault(); store.set('shop', store.get('shop', []).filter(x => String(x.id) !== id)); rerender(); },
      shopclean() { store.set('shop', store.get('shop', []).filter(x => !x.done)); rerender(); },
      async shopclear() { if (await ask('Ganze Einkaufsliste löschen?', { ok: 'Löschen' })) { store.set('shop', []); rerender(); } },
      shopview() { shopView = el.dataset.v; store.set('shopview', shopView); rerender(); },
      async shopshare() {
        const text = shopText();
        try { if (navigator.share) { await navigator.share({ title: 'Einkaufsliste', text }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
        try { await navigator.clipboard.writeText(text); toast('Liste kopiert – z. B. in WhatsApp einfügen', 'check'); } catch (e) { toast('Teilen ging leider nicht', 'info'); }
      },
      shoporder() { openOverlay(shopOrderHtml()); },
      startedit() { openOverlay(startEditHtml()); },
      starttog() { const h = store.get('starthide', []), k = el.dataset.k; store.set('starthide', el.checked ? h.filter(x => x !== k) : h.concat(k)); rerender(); openOverlay(startEditHtml()); },
      startmv() { const o = startOrder(), i = o.indexOf(el.dataset.k), j = i + +el.dataset.d; if (i < 0 || j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; store.set('startorder', o); rerender(); openOverlay(startEditHtml()); },
      startreset() { store.set('startorder', []); store.set('starthide', []); rerender(); openOverlay(startEditHtml()); },
      sordmv() { const o = shopOrder(), i = o.indexOf(el.dataset.c), j = i + +el.dataset.d; if (i < 0 || j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; store.set('shoporder', o); if (curPath()[0] === 'einkauf') rerender(); openOverlay(shopOrderHtml()); },
      sordreset() { store.set('shoporder', SHOP_DEF); if (curPath()[0] === 'einkauf') rerender(); openOverlay(shopOrderHtml()); },
      selday() { if (e.target.closest('a,button,.cpill,.wnote')) return; planSel = el.dataset.day; rerender(); },
      pick() { e.stopPropagation(); openPicker(el.dataset.day); },
      pnav() { const d = +el.dataset.d; planCur = planView === 'month' ? new Date(planCur.getFullYear(), planCur.getMonth() + d, 1) : addDays(planCur, d * 7); rerender(); },
      ptoday() { planCur = new Date(); planSel = todayIso(); rerender(); },
      pview() { planView = el.dataset.v; store.set('planview', planView); rerender(); },
      plandone() { const p = store.get('plan', {}); const x = (p[el.dataset.day] || [])[+el.dataset.i]; if (x) x.done = el.checked; store.set('plan', p); rerender(); },
      plandel() { const p = store.get('plan', {}); (p[el.dataset.day] || []).splice(+el.dataset.i, 1); if (!p[el.dataset.day].length) delete p[el.dataset.day]; store.set('plan', p); rerender(); },
      weekshop() { weekToShop(planSel); },
      more() { openMore(); },
      shopweek() { if (weekToShop(todayIso())) rerender(); },
      async shopweekb() {
        const nx = iso(addDays(monday(new Date()), 7));
        const w = await ask('Welche Woche übernehmen?', { ok: 'Nächste Woche', cancel: 'Diese Woche', danger: false, dismiss: true });
        if (w == null) return; if (weekToShop(w ? nx : todayIso())) rerender();
      },
      shopinv() {
        const l = store.get('shop', []), has = CKVORRAT.checker(); let n = 0;
        l.forEach(x => { if (!x.done && has(x.n)) { x.done = true; n++; } });
        store.set('shop', l); rerender(); toast(n + ' abgehakt', 'check');
      },
      rstar() { const id2 = el.dataset.id, v = +el.dataset.v, all = store.get('rnotes', {}), x = all[id2] || {}; x.s = x.s === v ? 0 : v; x.u = Date.now(); all[id2] = x; store.set('rnotes', all); $$('.rstars button').forEach((b, i) => b.classList.toggle('on', i < x.s)); },
      bkdo() { e.preventDefault(); exportData(); const b = $('.bkbanner'); if (b) b.remove(); },
      bklater() { store.set('bklater', Date.now()); const b = $('.bkbanner'); if (b) b.remove(); },
      zutat() { openZutat(el.dataset.v); },
      spice() { openSpice(el.dataset.v); },
      sfam() { learn.sfam = el.dataset.v; $('#spgrid').innerHTML = spiceGrid(); $$('.spfam .chip').forEach(c => c.classList.toggle('on', c.dataset.v === learn.sfam)); },
      iedit() { ingEdit = curPath()[1]; resetPantry(ingEdit); rerender(); },
      ecancel() { ingEdit = null; rerender(); },
      esave() { saveIngEdit(); },
      edel() { el.closest('.erow').remove(); },
      eadd() { el.insertAdjacentHTML('beforebegin', ingRow()); const r = el.previousElementSibling; $('.eq', r).focus(); },
      async edelgroup() { const g = el.closest('.egroup'); if ($$('.erow', g).length && !(await ask('Gruppe mit allen Zutaten entfernen?', { ok: 'Entfernen' }))) return; g.remove(); },
      eaddgroup() { $('#iedit').insertAdjacentHTML('beforeend', egroup({ name: '', items: [{ q: null, u: '', n: '', note: '' }] })); $('#iedit .egroup:last-child .egname').focus(); },
      eswap() { openSwap(el.closest('.erow')); },
      swappick() { pickSwap(el); },
      swapai() { askSwapAI(); },
      jump() { const s = $('#sec-' + el.dataset.v); if (s) s.scrollIntoView({ behavior: 'smooth' }); },
      taste() { learn.taste = +el.dataset.i; $$('.seg-g').forEach((g, i) => g.classList.toggle('on', i === learn.taste)); $('#wt').textContent = TASTES[learn.taste].id; $('#tastebox').innerHTML = tasteBox(); },
      cut() { learn.cut = +el.dataset.i; $$('.cuttab').forEach((b, i) => b.classList.toggle('on', i === learn.cut)); $('#cutbox').innerHTML = cutBox(); },
      export() { e.preventDefault(); exportData(); },
      import() { e.preventDefault(); importData(); },
      importrec() { e.preventDefault(); importRecipes(); }
    };
    if (A[act]) A[act]();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.matches && e.target.matches('.seg-g')) e.target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); }
    if (e.key === 'Enter' && e.target.id === 'swapwhy') { e.preventDefault(); askSwapAI(); }
    if (e.key === 'Escape' && !$('#overlay').hidden) closeOverlay();
    if (document.body.classList.contains('cooking') && !e.target.closest('input,textarea')) {
      if (e.key === 'ArrowRight') cookGo(cook.i + 1);
      if (e.key === 'ArrowLeft') cookGo(cook.i - 1);
    }
  });
  document.addEventListener('submit', e => {
    const f = e.target, k = f.dataset.form;
    if (!k) return;
    e.preventDefault();
    if (k === 'shopadd') { const v = $('#shopin').value.trim(); if (!v) return; const it = parseIngLine(v); addToShop([it]); rerender(); $('#shopin').focus(); }
    if (k === 'plannote') { const v = $('#pnote').value.trim(); if (!v) return; planAdd(planSel, { k: 'n', t: v, done: false }); rerender(); }
    if (k === 'recipe') {
      const data = readForm(f);
      if (!data.groups.length || !data.steps.length) { toast('Bitte mindestens eine Zutat und einen Schritt eintragen', 'info'); return; }
      const old = f.dataset.id ? getR(f.dataset.id) : null;
      const r = normalizeRecipe({ ...data, id: old ? old.id : undefined, c1: old && old.c1, c2: old && old.c2, created: old && old.created, swaps: old && old.swaps, photo: old && old.photo });
      saveUserRecipe(r); toast(data.img && String(data.img).trim() && !r.img ? 'Gespeichert – der Foto-Pfad wurde nicht erkannt (z. B. img/foto.jpg)' : 'Rezept gespeichert', data.img && !r.img ? 'info' : 'check'); location.hash = '#/r/' + encodeURIComponent(r.id);
    }
  });
  // Ziehen & Ablegen im Planer
  let dragFrom = null;
  document.addEventListener('dragstart', e => { const d = e.target.closest && e.target.closest('[data-drag]'); if (!d) return; dragFrom = d.dataset.drag; d.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', dragFrom); } catch (x) { } });
  document.addEventListener('dragend', () => { $$('.dragging,.over').forEach(x => x.classList.remove('dragging', 'over')); });
  document.addEventListener('dragover', e => { const c = e.target.closest && e.target.closest('[data-day]'); if (!c || !dragFrom) return; e.preventDefault(); $$('.over').forEach(x => x !== c && x.classList.remove('over')); c.classList.add('over'); });
  document.addEventListener('drop', e => {
    const c = e.target.closest && e.target.closest('[data-day]'); if (!c || !dragFrom) return;
    e.preventDefault();
    const [day, i] = dragFrom.split('|'); dragFrom = null;
    if (day === c.dataset.day) return rerender();
    const p = store.get('plan', {}); const item = (p[day] || []).splice(+i, 1)[0];
    if (!p[day].length) delete p[day];
    if (item) (p[c.dataset.day] = p[c.dataset.day] || []).push(item);
    store.set('plan', p); planSel = c.dataset.day; rerender();
  });

  window.addEventListener('hashchange', route);
  // Browser bitten, die Daten (Schlüssel, Fotos) nicht automatisch zu löschen
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { }
  // Private Fotos (data-photo) automatisch nachladen, egal wo sie gerendert werden
  {
    let hq = 0;
    const fill = () => { hq = 0; if (!window.CKPHOTO) return; $$('img[data-photo]:not([src]):not([data-pm])').forEach(img => { img.dataset.pm = '1'; CKPHOTO.url(img.dataset.photo).then(u => { if (u) img.src = u; }).catch(() => { }); }); };
    new MutationObserver(() => { if (!hq) hq = requestAnimationFrame(fill); }).observe(document.body, { childList: true, subtree: true });
    setTimeout(fill, 0);
  }
  // Offline-Speicher (sw.js): Cookinary öffnet auch ohne Internet
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => { });
  // Neue Version online? Dann einmal frisch laden (GitHub Pages hält index.html bis zu 10 Min. im Cache)
  {
    const mine = ((document.querySelector('script[src*="js/app.js"]') || {}).src || '').match(/[?&]v=(\w+)/);
    const busy = () => { const a = document.activeElement; return (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) || /^#\/(neu|bearbeiten|koch)/.test(location.hash) || !$('#overlay').hidden || !!document.querySelector('.ckask'); };
    const check = () => {
      if (!mine || !navigator.onLine) return;
      fetch(location.pathname, { cache: 'reload' }).then(r => r.text()).then(t => {
        const nv = (t.match(/js\/app\.js\?v=(\w+)/) || [])[1];
        if (!nv || nv === mine[1] || sessionStorage.getItem('ck_upd') === nv) return;
        if (busy()) return toast('Neue Cookinary-Version da – wird beim nächsten Öffnen geladen', 'sync');
        sessionStorage.setItem('ck_upd', nv); location.reload();
      }).catch(() => { });
    };
    setTimeout(check, 2000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
  }
  window.CK = { ask, pic, $, $$, esc, store, ic, mini, card, ingKey, ingParts, allRecipes, getR, saveUserRecipe, normalizeRecipe, toast, onLeave, ingLine, fmtQ, fmtTime, iso, openOverlay, closeOverlay, startTimer, planAdd, monday, addDays, todayIso, timers: () => timers.filter(t => !t.done).map(t => ({ label: t.label, left: Math.max(0, Math.round((t.end - Date.now()) / 1000)) })), addToShop, planAdd, refresh: () => rerender(), renderShell: () => renderShell() };
  document.addEventListener('DOMContentLoaded', route);
  if (document.readyState !== 'loading') setTimeout(route, 0);
})();
