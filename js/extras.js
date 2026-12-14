/* Cookinary – Extras
   · Rezept per Foto, Link oder Text mit KI übernehmen
   · Koch-Tagebuch („Gekocht“ mit Sternen, Notiz und Foto)
   · Saisonkalender Österreich
   · Nährwerte pro Portion (KI-Schätzung)
   · Rezept als Bild teilen
   Gespeichert (synchronisiert): cooklog, nutri */
(function () {
  'use strict';
  const { $, $$, esc, store, ic, toast, allRecipes, getR, normalizeRecipe, saveUserRecipe, openOverlay, closeOverlay, ingParts, iso, fmtTime, ingLine, pic } = window.CK;
  const DAY = 864e5;
  const isBook = r => /^ds-/.test(r.id); // Rezepte aus gekauften Büchern: nur privat

  /* ================= Saisonkalender (Österreich, heimische Ernte und Lager) ================= */
  // Monat 1–12 → Obst & Gemüse mit Saison; Schlüssel sind Wortstämme, die in Zutaten vorkommen
  const SEASON = {
    1: ['apfel', 'birne', 'kraut', 'kohl', 'kohlsprossen', 'grünkohl', 'karotte', 'rote rübe', 'rote bete', 'sellerie', 'pastinake', 'petersilienwurzel', 'lauch', 'porree', 'zwiebel', 'kartoffel', 'erdäpfel', 'kürbis', 'vogerlsalat', 'feldsalat', 'chicorée', 'schwarzwurzel', 'kren', 'meerrettich'],
    2: ['apfel', 'birne', 'kraut', 'kohl', 'kohlsprossen', 'grünkohl', 'karotte', 'rote rübe', 'rote bete', 'sellerie', 'pastinake', 'lauch', 'porree', 'zwiebel', 'kartoffel', 'erdäpfel', 'vogerlsalat', 'feldsalat', 'chicorée', 'schwarzwurzel', 'kren', 'meerrettich'],
    3: ['apfel', 'kraut', 'karotte', 'rote rübe', 'lauch', 'zwiebel', 'kartoffel', 'erdäpfel', 'bärlauch', 'spinat', 'vogerlsalat', 'feldsalat', 'radieschen', 'kren', 'sellerie'],
    4: ['bärlauch', 'spargel', 'spinat', 'rhabarber', 'radieschen', 'jungzwiebel', 'frühlingszwiebel', 'kohlrabi', 'salat', 'rucola', 'kresse', 'schnittlauch', 'kartoffel', 'erdäpfel'],
    5: ['spargel', 'rhabarber', 'erdbeere', 'spinat', 'radieschen', 'kohlrabi', 'jungzwiebel', 'frühlingszwiebel', 'salat', 'rucola', 'erbse', 'mangold', 'schnittlauch', 'kräuter'],
    6: ['spargel', 'erdbeere', 'kirsche', 'marille', 'aprikose', 'johannisbeere', 'ribisel', 'erbse', 'fisole', 'bohne', 'zucchini', 'gurke', 'kohlrabi', 'karotte', 'salat', 'mangold', 'kartoffel', 'erdäpfel', 'basilikum'],
    7: ['marille', 'aprikose', 'kirsche', 'himbeere', 'heidelbeere', 'ribisel', 'johannisbeere', 'stachelbeere', 'paradeiser', 'tomate', 'zucchini', 'gurke', 'paprika', 'melanzani', 'aubergine', 'fisole', 'bohne', 'mais', 'kohlrabi', 'karotte', 'salat', 'basilikum', 'kartoffel', 'erdäpfel'],
    8: ['zwetschke', 'pflaume', 'marille', 'aprikose', 'brombeere', 'himbeere', 'heidelbeere', 'pfirsich', 'birne', 'apfel', 'paradeiser', 'tomate', 'paprika', 'melanzani', 'aubergine', 'zucchini', 'gurke', 'mais', 'fisole', 'bohne', 'karfiol', 'blumenkohl', 'brokkoli', 'basilikum', 'kartoffel', 'erdäpfel'],
    9: ['zwetschke', 'pflaume', 'apfel', 'birne', 'traube', 'brombeere', 'holunder', 'kürbis', 'paradeiser', 'tomate', 'paprika', 'melanzani', 'aubergine', 'zucchini', 'mais', 'karfiol', 'blumenkohl', 'brokkoli', 'lauch', 'kraut', 'kohl', 'rote rübe', 'karotte', 'sellerie', 'pilz', 'schwammerl', 'eierschwammerl', 'steinpilz', 'kartoffel', 'erdäpfel'],
    10: ['apfel', 'birne', 'quitte', 'traube', 'kastanie', 'maroni', 'walnuss', 'kürbis', 'kraut', 'kohl', 'rotkraut', 'rotkohl', 'kohlsprossen', 'lauch', 'karotte', 'rote rübe', 'sellerie', 'pastinake', 'pilz', 'schwammerl', 'karfiol', 'brokkoli', 'kartoffel', 'erdäpfel', 'zwiebel'],
    11: ['apfel', 'birne', 'quitte', 'kastanie', 'maroni', 'walnuss', 'kürbis', 'kraut', 'kohl', 'rotkraut', 'rotkohl', 'kohlsprossen', 'grünkohl', 'lauch', 'karotte', 'rote rübe', 'sellerie', 'pastinake', 'petersilienwurzel', 'schwarzwurzel', 'vogerlsalat', 'feldsalat', 'chicorée', 'kartoffel', 'erdäpfel', 'zwiebel', 'kren'],
    12: ['apfel', 'birne', 'kastanie', 'maroni', 'walnuss', 'kürbis', 'kraut', 'kohl', 'rotkraut', 'rotkohl', 'kohlsprossen', 'grünkohl', 'lauch', 'karotte', 'rote rübe', 'rote bete', 'sellerie', 'pastinake', 'petersilienwurzel', 'schwarzwurzel', 'vogerlsalat', 'feldsalat', 'chicorée', 'kartoffel', 'erdäpfel', 'zwiebel', 'kren', 'meerrettich']
  };
  const BASIC_SEASON = ['zwiebel', 'kartoffel', 'erdäpfel', 'karotte', 'kräuter', 'salat', 'schnittlauch']; // zu häufig, zählt nur halb
  // Wörter, in denen ein Saison-Stamm nur zufällig steckt
  const NOT_SEASON = /knoblauch|bohnenkraut|maisstärke|maismehl|traubenzucker|apfelessig|apfelsaft|kokosnuss|muskatnuss|kohlensäure|pilzpulver|salatöl/g;
  const MONTHS = ['Jänner', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  // Anzeigename für einen Saison-Schlüssel
  const SNAME = { 'rote rübe': 'Rote Rüben', 'rote bete': 'Rote Rüben', kraut: 'Kraut', kohl: 'Kohl', erdäpfel: 'Erdäpfel', kartoffel: 'Erdäpfel', paradeiser: 'Paradeiser', tomate: 'Paradeiser', marille: 'Marillen', aprikose: 'Marillen', zwetschke: 'Zwetschken', pflaume: 'Zwetschken', melanzani: 'Melanzani', aubergine: 'Melanzani', fisole: 'Fisolen', bohne: 'Fisolen', karfiol: 'Karfiol', blumenkohl: 'Karfiol', kren: 'Kren', meerrettich: 'Kren', vogerlsalat: 'Vogerlsalat', feldsalat: 'Vogerlsalat', maroni: 'Maroni', kastanie: 'Maroni', ribisel: 'Ribisel', johannisbeere: 'Ribisel', schwammerl: 'Schwammerl', pilz: 'Schwammerl', porree: 'Lauch', frühlingszwiebel: 'Jungzwiebel', rotkohl: 'Rotkraut' };
  const sName = k => SNAME[k] || k.charAt(0).toUpperCase() + k.slice(1);
  function seasonNow(m) {
    const ks = SEASON[m || new Date().getMonth() + 1];
    const names = [...new Set(ks.map(sName))];
    return { ks, names };
  }
  function seasonMatch(r, ks) {
    const hit = new Set();
    r.groups.forEach(g => g.items.forEach(it => { const n = String(it.n).toLowerCase().replace(NOT_SEASON, ' '); ks.forEach(k => { if (n.includes(k)) hit.add(sName(k)); }); }));
    return [...hit];
  }
  function seasonRecipes(m) {
    const { ks } = seasonNow(m);
    return allRecipes().map(r => { const h = seasonMatch(r, ks); const score = h.reduce((s, n) => s + (BASIC_SEASON.some(b => sName(b) === n) ? 0.4 : 1), 0); return { r, h, score }; })
      .filter(x => x.score >= 1).sort((a, b) => b.score - a.score);
  }

  /* ================= Koch-Tagebuch ================= */
  const log = () => store.get('cooklog', []);
  const logOf = id => log().filter(x => x.r === id).sort((a, b) => b.at - a.at);
  function logAdd(e) { const l = log(); l.push(e); store.set('cooklog', l.slice(-1500)); }
  function openLogForm(id, entryId) {
    const r = getR(id); if (!r) return;
    const old = entryId ? log().find(x => x.id === entryId) : null;
    const f = { r: id, id: old ? old.id : 'c' + Date.now().toString(36), s: old ? old.s || 0 : 0, photo: old ? old.photo || '' : '', added: '' };
    openLogForm.cur = f;
    openOverlay('<div class="modal small"><div class="mhead"><div><span class="eyebrow">Koch-Tagebuch</span><h2>' + esc(r.title) + '</h2></div><button class="iconbtn flat" data-act="close" aria-label="Schließen">' + ic('x') + '</button></div>' +
      '<form id="logform" class="tmscroll"><label class="f">Wann?<input type="date" name="d" value="' + (old ? iso(new Date(old.at)) : iso(new Date())) + '"></label>' +
      '<span class="tp-l">Wie war es?</span><div class="rstars" id="logstars">' + [1, 2, 3, 4, 5].map(v => '<button type="button" data-x="lstar" data-v="' + v + '" class="' + (v <= f.s ? 'on' : '') + '">★</button>').join('') + '</div>' +
      '<label class="f">Notiz<textarea name="t" rows="3" placeholder="z. B. Für 4 gekocht, Gäste waren begeistert">' + esc(old ? old.t || '' : '') + '</textarea></label>' +
      '<div class="logph" id="logph">' + phPrev(f.photo) + '</div>' +
      '<label class="btn small"><input type="file" accept="image/*" id="logfile" hidden>' + ic('camera') + 'Foto vom Ergebnis</label>' +
      '<div class="btns"><button class="btn main" type="submit">' + ic('check') + 'Speichern</button>' + (old ? '<button class="btn danger" type="button" data-x="logdel">' + ic('trash') + 'Löschen</button>' : '') + '</div></form></div>');
    if (f.photo && window.CKPHOTO) CKPHOTO.hydrate($('#logph'));
  }
  const phPrev = p => p ? '<img data-photo="' + esc(p) + '" alt="">' : '';
  function saveLog(form) {
    const f = openLogForm.cur; if (!f) return;
    const fd = new FormData(form), d = String(fd.get('d') || ''), at = d ? new Date(d + 'T' + (d === iso(new Date()) ? new Date().toTimeString().slice(0, 5) : '19:00')).getTime() : Date.now();
    const e = { id: f.id, r: f.r, at: isFinite(at) ? at : Date.now(), s: f.s, t: String(fd.get('t') || '').trim().slice(0, 2000), photo: f.photo || undefined };
    const l = log(), i = l.findIndex(x => x.id === e.id);
    if (i >= 0) l[i] = e; else l.push(e);
    store.set('cooklog', l);
    if (f.added && window.CKPHOTO) CKPHOTO.commit([f.added]);
    // Sterne auch bei „Meine Notizen“ übernehmen, wenn dort noch keine stehen
    if (e.s) { const rn = store.get('rnotes', {}); const x = rn[e.r] || {}; if (!x.s) { x.s = e.s; x.u = Date.now(); rn[e.r] = x; store.set('rnotes', rn); } }
    openLogForm.cur = null; closeOverlay(); CK.refresh(); toast('Im Koch-Tagebuch eingetragen', 'check');
  }
  function logList(id) {
    const es = logOf(id);
    if (!es.length) return '';
    return '<div class="loglist">' + es.slice(0, 6).map(e => '<button class="logitem" data-x="logedit" data-id="' + esc(id) + '" data-e="' + esc(e.id) + '">' +
      (e.photo ? '<img data-photo="' + esc(e.photo) + '" alt="">' : '<span class="logdot">' + ic('check') + '</span>') +
      '<span><b>' + new Date(e.at).toLocaleDateString('de-AT', { day: 'numeric', month: 'short', year: 'numeric' }) + (e.s ? ' · <i class="lstars">' + '★'.repeat(e.s) + '</i>' : '') + '</b>' + (e.t ? '<small>' + esc(e.t) + '</small>' : '') + '</span></button>').join('') +
      (es.length > 6 ? '<p class="sidenote">… und ' + (es.length - 6) + ' weitere Male</p>' : '') + '</div>';
  }

  /* ================= Nährwerte (KI-Schätzung pro Portion) ================= */
  const sig = r => r.serves + '|' + r.groups.map(g => g.items.map(i => [i.q, i.u, i.n].join(' ')).join(';')).join('/');
  const hash = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return String(h >>> 0); };
  let nutriBusy = null;
  function nutriBox(r) {
    const n = store.get('nutri', {})[r.id], fresh = n && n.h === hash(sig(r));
    if (nutriBusy === r.id) return '<div class="nutri"><p class="vai-wait">' + ic('sparkles') + 'Gemini rechnet die Nährwerte …</p></div>';
    if (!n) return '<div class="nutri empty"><span>' + ic('bolt') + '<b>Nährwerte pro Portion</b></span>' + (window.CKAI && CKAI.ready() ? '<button class="btn small" data-x="nutri" data-id="' + esc(r.id) + '">' + ic('sparkles') + 'Mit KI schätzen</button>' : '<small>Braucht einen Gemini-Schlüssel (unter „Rezepte erstellen“).</small>') + '</div>';
    const cell = (v, u, l) => '<div><b>' + Math.round(v) + '<small>' + u + '</small></b><span>' + l + '</span></div>';
    return '<div class="nutri"><div class="nhead"><span>' + ic('bolt') + '<b>Nährwerte pro Portion</b><small>geschätzt' + (fresh ? '' : ' · Zutaten haben sich geändert') + '</small></span>' + (window.CKAI && CKAI.ready() ? '<button class="iconbtn flat" data-x="nutri" data-id="' + esc(r.id) + '" aria-label="Neu schätzen" title="Neu schätzen">' + ic('sync') + '</button>' : '') + '</div>' +
      '<div class="ngrid">' + cell(n.kcal, '', 'kcal') + cell(n.p, ' g', 'Eiweiß') + cell(n.c, ' g', 'Kohlenhydrate') + cell(n.f, ' g', 'Fett') + '</div>' + (n.note ? '<p class="sidenote">' + esc(n.note) + '</p>' : '') + '</div>';
  }
  async function nutriAsk(id) {
    const r = getR(id); if (!r || nutriBusy) return;
    nutriBusy = id; CK.refresh();
    try {
      const res = await CKAI.json('Du bist Ernährungsberater. Schätze die Nährwerte EINER Portion realistisch anhand üblicher Nährwerttabellen. Antworte NUR mit JSON: {"kcal": Zahl, "p": Gramm Eiweiß, "c": Gramm Kohlenhydrate, "f": Gramm Fett, "note": "ein kurzer Satz auf Deutsch, höchstens 14 Wörter, z. B. was am meisten ausmacht"}. Zutaten ohne Menge mit üblicher Menge annehmen.',
        'Rezept: ' + r.title + ' für ' + r.serves + ' Portionen\nZutaten: ' + r.groups.flatMap(g => g.items.map(i => [i.q, i.u, i.n, i.note ? '(' + i.note + ')' : ''].filter(x => x != null && x !== '').join(' '))).join(', '));
      const num = v => Math.max(0, Math.round(parseFloat(String(v).replace(',', '.')) || 0));
      if (!res || !(num(res.kcal) > 0)) throw new Error('Keine brauchbare Schätzung erhalten.');
      const all = store.get('nutri', {}); all[id] = { kcal: num(res.kcal), p: num(res.p), c: num(res.c), f: num(res.f), note: String(res.note || '').slice(0, 140), h: hash(sig(r)), at: Date.now() }; store.set('nutri', all);
    } catch (e) { toast(e.message || 'Hat nicht geklappt', 'info'); }
    nutriBusy = null; CK.refresh();
  }

  /* ================= Rezept als Bild teilen ================= */
  function loadImg(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
  function wrap(ctx, text, maxW) {
    const words = String(text).split(/\s+/), lines = []; let line = '';
    words.forEach(w => { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; });
    if (line) lines.push(line); return lines;
  }
  async function shareCard(id) {
    const r = getR(id); if (!r) return;
    if (isBook(r)) return toast('Rezepte aus gekauften Büchern bleiben privat – die kannst du nicht teilen', 'info');
    toast('Bild wird erstellt …', 'camera');
    const W = 1080, P = 64, imgH = 600, c = document.createElement('canvas'), ctx = c.getContext('2d');
    const F = (w, s) => w + ' ' + s + 'px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif';
    const plain = t => String(t || '').replace(/\{\{([^}]+)\}\}/g, (m, x) => x.split('|').pop()).replace(/\s+/g, ' ').trim();
    c.width = W; c.height = 7000;
    const dark = '#0b1416';
    ctx.fillStyle = dark; ctx.fillRect(0, 0, W, c.height);
    // Bild oder Farbverlauf
    let img = null;
    try { const src = r.img ? r.img : r.photo && window.CKPHOTO ? await CKPHOTO.url(r.photo) : null; if (src) img = await loadImg(src); } catch (e) { img = null; }
    if (img) { const sc = Math.max(W / img.width, imgH / img.height); ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, imgH); ctx.clip(); ctx.drawImage(img, (W - img.width * sc) / 2, (imgH - img.height * sc) / 2, img.width * sc, img.height * sc); ctx.restore(); }
    else { const g = ctx.createLinearGradient(0, 0, W, imgH); g.addColorStop(0, r.c1 || '#10b981'); g.addColorStop(1, r.c2 || '#3b82f6'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, imgH); ctx.font = '220px serif'; ctx.textAlign = 'center'; ctx.fillText(r.emoji || '🍽️', W / 2, imgH / 2 + 80); ctx.textAlign = 'left'; }
    const sh = ctx.createLinearGradient(0, imgH - 220, 0, imgH); sh.addColorStop(0, 'rgba(11,20,22,0)'); sh.addColorStop(1, dark); ctx.fillStyle = sh; ctx.fillRect(0, imgH - 220, W, 221);
    let y = imgH + 30;
    ctx.fillStyle = '#6ee7b7'; ctx.font = F(800, 26); ctx.fillText((r.kind + ' · ' + fmtTime(r.time) + ' · ' + r.serves + ' Portionen').toUpperCase(), P, y); y += 74;
    ctx.fillStyle = '#fff'; ctx.font = F(800, 60); wrap(ctx, r.title, W - P * 2).slice(0, 3).forEach(l => { ctx.fillText(l, P, y); y += 70; });
    if (r.desc) { ctx.fillStyle = '#94a3b8'; ctx.font = F(500, 29); wrap(ctx, plain(r.desc), W - P * 2).slice(0, 3).forEach(l => { ctx.fillText(l, P, y); y += 40; }); }
    y += 40;
    // Zutaten in zwei Spalten
    ctx.fillStyle = '#6ee7b7'; ctx.font = F(800, 28); ctx.fillText('ZUTATEN', P, y); y += 52;
    const colW = (W - P * 2 - 40) / 2; ctx.font = F(500, 30);
    const rows = [];
    r.groups.forEach(g => { if (r.groups.length > 1) rows.push({ h: g.name }); g.items.forEach(it => wrap(ctx, '• ' + plain(ingLine(it)), colW).forEach((l, i) => rows.push({ t: i ? '   ' + l : l }))); });
    const half = Math.ceil(rows.length / 2);
    rows.forEach((x, i) => {
      const cx = P + (i < half ? 0 : colW + 40), cy = y + (i < half ? i : i - half) * 44;
      if (x.h) { ctx.fillStyle = '#94a3b8'; ctx.font = F(800, 24); ctx.fillText(x.h.toUpperCase(), cx, cy); ctx.font = F(500, 30); }
      else { ctx.fillStyle = '#e2e8f0'; ctx.fillText(x.t, cx, cy); }
    });
    y += half * 44 + 40;
    ctx.fillStyle = '#6ee7b7'; ctx.font = F(800, 28); ctx.fillText('ZUBEREITUNG', P, y); y += 52;
    r.steps.forEach((st, i) => {
      ctx.fillStyle = '#fff'; ctx.font = F(800, 30); ctx.fillText((i + 1) + '. ' + plain(st.t), P, y); y += 42;
      ctx.fillStyle = '#cbd5e1'; ctx.font = F(500, 28); wrap(ctx, plain(st.d), W - P * 2).forEach(l => { if (y < 6800) ctx.fillText(l, P, y); y += 39; }); y += 18;
    });
    y += 30; ctx.fillStyle = '#64748b'; ctx.font = F(700, 24); ctx.fillText('Aus meinem Kochbuch · Cookinary', P, y); y += 50;
    // auf die tatsächliche Höhe zuschneiden
    const out = document.createElement('canvas'); out.width = W; out.height = Math.min(y, 7000);
    out.getContext('2d').drawImage(c, 0, 0);
    const blob = await new Promise(res => out.toBlob(res, 'image/jpeg', 0.9));
    const name = String(r.title).replace(/[^\wäöüÄÖÜß -]/g, '').trim().replace(/\s+/g, '-') + '.jpg';
    const file = new File([blob], name, { type: 'image/jpeg' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: r.title }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
    toast('Bild gespeichert – jetzt verschicken', 'download');
  }

  /* ================= Rezept per Foto, Link oder Text ================= */
  const imp = { mode: 'foto', busy: false, img: null, err: '' };
  const RSYS = 'Du überträgst Rezepte in ein Kochbuch. Antworte NUR mit JSON in genau diesem Format: ' +
    '{"title": "", "emoji": "ein passendes Emoji", "kind": "Hauptgericht|Frühstück|Suppe|Beilage|Salat|Snack|Dessert|Getränk", "desc": "1–2 Sätze", "serves": Zahl, "time": Minuten gesamt, "level": "Leicht|Mittel|Anspruchsvoll", "heat": 0-4, "tags": ["…"], ' +
    '"groups": [{"name": "z. B. Teig oder Zutaten", "items": [{"q": Zahl oder null, "u": "g|ml|EL|TL|Stk|Prise|…", "n": "Zutat", "note": "optional"}]}], ' +
    '"steps": [{"t": "kurzer Titel", "d": "Beschreibung", "min": Minuten oder 0}], "tips": [{"h": "", "p": ""}]}. ' +
    'Regeln: Deutsch (Österreich) mit österreichischen Begriffen. Mengen als Zahlen mit Punkt (0.5). Schritte klar und in eigenen Worten formulieren, nicht wörtlich abschreiben. ' +
    'Nichts erfinden, was nicht da ist – fehlt etwas Wichtiges (z. B. Portionen oder Zeit), sinnvoll schätzen. Ist kein Rezept erkennbar, antworte {"error": "kurzer Grund"}.';
  function impHtml() {
    const ready = window.CKAI && CKAI.ready();
    const tab = (k, i, l) => '<button type="button" data-x="impmode" data-v="' + k + '" class="' + (imp.mode === k ? 'on' : '') + '">' + ic(i) + l + '</button>';
    let body;
    if (!ready) body = '<div class="empty">Dafür braucht Cookinary deinen Gemini-Schlüssel.<div class="btns" style="justify-content:center;margin-top:14px"><a class="btn main" href="#/erstellen">' + ic('key') + 'Schlüssel eintragen</a></div></div>';
    else if (imp.busy) body = '<div class="impbusy"><span class="spin">' + ic('sparkles') + '</span><b>Gemini liest das Rezept …</b><small>Das dauert meist 5–20 Sekunden.</small></div>';
    else {
      body = imp.mode === 'foto'
        ? '<label class="impdrop">' + (imp.img ? '<img src="' + imp.img.url + '" alt="">' : ic('camera') + '<b>Foto aufnehmen oder auswählen</b><small>Kochbuchseite, Rezeptkarte, Packung oder Handschrift</small>') + '<input type="file" accept="image/*" id="impfile" hidden></label>'
        : imp.mode === 'link' ? '<label class="f">Link zum Rezept<input id="impurl" type="url" inputmode="url" placeholder="https://…" autocomplete="off"></label><p class="sidenote">Gemini öffnet die Seite und holt das Rezept heraus. Klappt das bei einer Seite nicht, kopier den Rezepttext und nimm „Text“.</p>'
          : '<label class="f">Rezepttext<textarea id="imptext" rows="9" placeholder="Rezept hier einfügen – auch unordentlich, z. B. aus einer Nachricht"></textarea></label>';
      body += (imp.err ? '<p class="syncerr">' + ic('info') + esc(imp.err) + '</p>' : '') + '<div class="btns"><button class="btn main" data-x="impgo">' + ic('sparkles') + 'Rezept erkennen</button></div>' +
        '<p class="sidenote">Danach öffnet sich der Editor – prüf kurz die Mengen, bevor du speicherst.</p>';
    }
    return '<div class="modal small impmodal"><div class="mhead"><div><span class="eyebrow">Mit KI übernehmen</span><h2>Rezept hinzufügen</h2></div><button class="iconbtn flat" data-act="close" aria-label="Schließen">' + ic('x') + '</button></div>' +
      (ready && !imp.busy ? '<div class="seg impseg">' + tab('foto', 'camera', 'Foto') + tab('link', 'send', 'Link') + tab('text', 'list', 'Text') + '</div>' : '') + '<div class="tmscroll">' + body + '</div></div>';
  }
  const impPaint = () => { const m = $('.impmodal'); if (m) m.outerHTML = impHtml(); };
  function openImport() { imp.busy = false; imp.err = ''; openOverlay(impHtml()); }
  async function shrink(file) {
    const url = URL.createObjectURL(file), img = await loadImg(url), s = Math.min(1, 1800 / Math.max(img.width, img.height));
    const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
    const data = c.toDataURL('image/jpeg', 0.85);
    return { url: data, mime: 'image/jpeg', b64: data.split(',')[1] };
  }
  async function impGo() {
    let prompt, opt = { max: 8192 };
    if (imp.mode === 'foto') { if (!imp.img) { imp.err = 'Bitte zuerst ein Foto auswählen.'; return impPaint(); } prompt = 'Übertrage das Rezept auf diesem Foto.'; opt.image = { mime: imp.img.mime, data: imp.img.b64 }; }
    else if (imp.mode === 'link') { const u = ($('#impurl') || {}).value || ''; if (!/^https?:\/\/\S+\.\S+/.test(u.trim())) { imp.err = 'Bitte einen vollständigen Link eingeben (mit https://).'; return impPaint(); } prompt = 'Übertrage das Rezept von dieser Seite: ' + u.trim(); opt.url = true; }
    else { const t = ($('#imptext') || {}).value || ''; if (t.trim().length < 30) { imp.err = 'Das ist zu wenig Text für ein Rezept.'; return impPaint(); } prompt = 'Übertrage dieses Rezept:\n\n' + t.trim().slice(0, 20000); }
    imp.busy = true; imp.err = ''; impPaint();
    try {
      const j = await CKAI.json(RSYS, prompt, opt);
      if (!j || j.error) throw new Error(j && j.error ? 'Kein Rezept erkannt: ' + j.error : 'Keine Antwort erhalten.');
      if (!j.title || !Array.isArray(j.groups) || !j.groups.length) throw new Error('Das Rezept war unvollständig. Bitte nochmal versuchen.');
      const r = normalizeRecipe(Object.assign({}, j, { tags: (Array.isArray(j.tags) ? j.tags : []).concat(imp.mode === 'link' ? ['Aus dem Netz'] : imp.mode === 'foto' ? ['Vom Foto'] : []) }));
      if (getR(r.id)) r.id = r.id + '-' + Date.now().toString(36).slice(-3);
      saveUserRecipe(r);
      imp.busy = false; imp.img = null; closeOverlay();
      toast('Rezept erkannt – bitte kurz prüfen und speichern', 'sparkles');
      location.hash = '#/neu/' + encodeURIComponent(r.id);
    } catch (e) { imp.busy = false; imp.err = e.message || 'Hat nicht geklappt.'; impPaint(); }
  }

  /* ================= Startseite & Rezeptseite ================= */
  function startBox() {
    let s = '';
    const l = log(), rs = allRecipes();
    // Zuletzt gekocht
    const seen = new Set(), recent = l.slice().sort((a, b) => b.at - a.at).filter(e => !seen.has(e.r) && seen.add(e.r) && getR(e.r)).slice(0, 8);
    if (recent.length) s += '<div class="sec"><div><h2>Zuletzt gekocht</h2><p class="seclead">Aus deinem Koch-Tagebuch.</p></div></div><div class="row">' + recent.map((e, i) => CK.card(getR(e.r), i)).join('') + '</div>';
    // Lange nicht mehr gemacht: gut bewertet oder öfter gekocht, aber seit 6+ Wochen nicht
    const notes = store.get('rnotes', {}), last = {}, cnt = {};
    l.forEach(e => { last[e.r] = Math.max(last[e.r] || 0, e.at); cnt[e.r] = (cnt[e.r] || 0) + 1; });
    const old = rs.filter(r => last[r.id] && Date.now() - last[r.id] > 42 * DAY && ((notes[r.id] || {}).s >= 4 || cnt[r.id] >= 2 || logOf(r.id).some(e => e.s >= 4)))
      .sort((a, b) => last[a.id] - last[b.id]).slice(0, 8);
    if (old.length) s += '<div class="sec"><div><h2>Lange nicht mehr gemacht</h2><p class="seclead">Hat dir geschmeckt – wäre mal wieder Zeit.</p></div></div><div class="row">' + old.map((r, i) => CK.card(r, i)).join('') + '</div>';
    // Saison
    const m = new Date().getMonth() + 1, sr = seasonRecipes(m).slice(0, 10), sn = seasonNow(m).names;
    s += '<div class="sec"><div><h2>Saison im ' + MONTHS[m - 1] + '</h2><p class="seclead">' + esc(sn.slice(0, 9).join(', ')) + ' …</p></div><a href="#" data-x="season">Kalender →</a></div>' +
      (sr.length ? '<div class="row">' + sr.map((x, i) => CK.card(x.r, i)).join('') + '</div>' : '<p class="sidenote">Gerade passt keines deiner Rezepte zur Saison.</p>');
    return s;
  }
  function openSeason(m) {
    m = m || new Date().getMonth() + 1;
    const sr = seasonRecipes(m), names = seasonNow(m).names;
    openOverlay('<div class="modal"><div class="mhead"><div><span class="eyebrow">Saisonkalender Österreich</span><h2>' + MONTHS[m - 1] + '</h2></div><button class="iconbtn flat" data-act="close" aria-label="Schließen">' + ic('x') + '</button></div>' +
      '<div class="seg smon">' + MONTHS.map((n, i) => '<button data-x="smonth" data-v="' + (i + 1) + '" class="' + (i + 1 === m ? 'on' : '') + '">' + n.slice(0, 3) + '</button>').join('') + '</div>' +
      '<div class="tmscroll"><div class="schips">' + names.map(n => '<span>' + esc(n) + '</span>').join('') + '</div>' +
      '<p class="sidenote">Heimische Ernte und Lagerware – was es gerade frisch aus Österreich gibt.</p>' +
      '<h3 class="smh">Passt aus deinem Kochbuch</h3>' + (sr.length ? '<div class="pickgrid">' + sr.slice(0, 24).map(x => '<a class="pick" href="#/r/' + encodeURIComponent(x.r.id) + '">' + (pic(x.r) ? '<span class="pickph"><img ' + pic(x.r) + ' alt="" loading="lazy"></span>' : '<span class="pickph mini-emo big" style="--c1:' + esc(x.r.c1) + ';--c2:' + esc(x.r.c2) + '">' + esc(x.r.emoji) + '</span>') + '<span><b>' + esc(x.r.title) + '</b><small>' + esc(x.h.join(', ')) + '</small></span></a>').join('') + '</div>' : '<p class="sidenote">Keines deiner Rezepte passt zu diesem Monat.</p>') + '</div></div>');
    if (window.CKPHOTO) CKPHOTO.hydrate($('#overlay'));
  }
  function recipeBox(r) {
    const m = new Date().getMonth() + 1, sh = seasonMatch(r, SEASON[m]).filter(n => !BASIC_SEASON.some(b => sName(b) === n));
    const es = logOf(r.id);
    return '<div class="sec"><div><h2>Koch-Tagebuch</h2><p class="seclead">' + (es.length ? es.length + '× gekocht, zuletzt am ' + new Date(es[0].at).toLocaleDateString('de-AT') + '.' : 'Noch nie eingetragen.') + '</p></div><button class="btn small" data-x="logadd" data-id="' + esc(r.id) + '">' + ic('check') + 'Heute gekocht</button></div>' +
      logList(r.id) + '<div class="xcols">' + (window.CKNUTRI ? '' : nutriBox(r)) + (sh.length ? '<div class="nutri season"><span>' + ic('leaf') + '<b>Gerade Saison</b></span><p>' + esc(sh.join(', ')) + '</p></div>' : '') + '</div>';
  }
  function cookDoneBox(r) {
    return '<div class="logdone"><b>Ins Koch-Tagebuch?</b><small>Mit Sternen, Notiz und Foto – dann erinnert dich Cookinary später daran.</small><button class="btn main small" data-x="logadd" data-id="' + esc(r.id) + '">' + ic('check') + 'Eintragen</button></div>';
  }

  /* ================= Ereignisse ================= */
  document.addEventListener('click', async e => {
    const el = e.target.closest('[data-x]'); if (!el) return;
    const a = el.dataset.x, id = el.dataset.id;
    if (a === 'aiimp') openImport();
    else if (a === 'impmode') { imp.mode = el.dataset.v; imp.err = ''; impPaint(); }
    else if (a === 'impgo') impGo();
    else if (a === 'season') { e.preventDefault(); openSeason(); }
    else if (a === 'smonth') openSeason(+el.dataset.v);
    else if (a === 'logadd') openLogForm(id);
    else if (a === 'logedit') openLogForm(id, el.dataset.e);
    else if (a === 'lstar' && openLogForm.cur) { const v = +el.dataset.v, f = openLogForm.cur; f.s = f.s === v ? 0 : v; $$('#logstars button').forEach((b, i) => b.classList.toggle('on', i < f.s)); }
    else if (a === 'logdel' && openLogForm.cur) {
      if (!(await CK.ask('Diesen Eintrag aus dem Koch-Tagebuch löschen?', { ok: 'Löschen' }))) return;
      const f = openLogForm.cur, old = log().find(x => x.id === f.id);
      store.set('cooklog', log().filter(x => x.id !== f.id));
      if (old && old.photo && window.CKPHOTO) CKPHOTO.remove([old.photo]);
      openLogForm.cur = null; closeOverlay(); CK.refresh(); toast('Gelöscht');
    }
    else if (a === 'nutri') nutriAsk(id);
    else if (a === 'share') shareCard(id);
  });
  document.addEventListener('change', async e => {
    if (e.target.id === 'impfile') {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      try { imp.img = await shrink(f); imp.err = ''; } catch (err) { imp.err = 'Das Foto konnte nicht gelesen werden.'; }
      impPaint();
    } else if (e.target.id === 'logfile' && openLogForm.cur) {
      const f = e.target.files && e.target.files[0]; if (!f || !window.CKPHOTO) return;
      try {
        const cur = openLogForm.cur;
        if (cur.added) CKPHOTO.remove(cur.added, { localOnly: true });
        const pid = await CKPHOTO.add(f); cur.photo = pid; cur.added = pid;
        const box = $('#logph'); if (box) { box.innerHTML = phPrev(pid); CKPHOTO.hydrate(box); }
      } catch (err) { toast(err.message || 'Foto konnte nicht gelesen werden', 'info'); }
    }
  });
  document.addEventListener('submit', e => { if (e.target.id === 'logform') { e.preventDefault(); saveLog(e.target); } });
  // Formular weggeklickt: nicht gespeichertes Foto wieder entfernen
  document.addEventListener('click', e => {
    if (openLogForm.cur && e.target.closest && e.target.closest('[data-act="close"]')) { const c = openLogForm.cur; if (c.added && window.CKPHOTO) CKPHOTO.remove(c.added, { localOnly: true }); openLogForm.cur = null; }
  }, true);

  window.CKX = { startBox, recipeBox, cookDoneBox, openImport, shareCard };
})();
