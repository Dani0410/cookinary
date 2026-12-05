/* Cookinary – Bereich „Teig“
   Rechner (Biga / Poolish / direkt), Zeitplaner, Methoden-Wissen und Versuchs-Notizen mit Fotos.
   Versuche werden unter „teig“ gespeichert und mitsynchronisiert, Fotos über photos.js. */
(function () {
  'use strict';
  const { $, $$, esc, store, ic, toast, iso, openOverlay, closeOverlay, addToShop, planAdd, getR } = window.CK;
  const nf = (v, d) => Number(v).toLocaleString('de-AT', { maximumFractionDigits: d || 0, minimumFractionDigits: 0 });
  const num = (v, d) => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : d; };
  const TABS = [['rechner', 'scale', 'Rechner'], ['zeitplan', 'clock', 'Zeitplan'], ['methoden', 'learn', 'Methoden'], ['versuche', 'camera', 'Versuche']];
  const METHODS = {
    biga: { name: 'Biga', pf: 100, ph: 46, pre: 'Biga (Tag 1)', main: 'Hauptteig (Tag 3)' },
    poolish: { name: 'Poolish', pf: 30, ph: 100, pre: 'Poolish (Vortag)', main: 'Hauptteig' },
    direkt: { name: 'Direkt', pf: 0, ph: 0, pre: '', main: 'Teig' }
  };
  const DEF = { mode: 'mehl', flour: 1000, n: 6, w: 270, hyd: 63, salt: 2.5, yeast: 0.1, ytype: 'trocken', method: 'biga', pf: 100, ph: 46 };
  let appEl = null, tab = store.get('teigtab', 'rechner');
  const calcCfg = () => Object.assign({}, DEF, store.get('teigcalc', {}));
  const teig = () => { const t = store.get('teig', null) || {}; return { notes: Array.isArray(t.notes) ? t.notes : [], del: t.del || {} }; };

  /* ---------- Rechnen ---------- */
  function calc(c) {
    const hyd = c.hyd / 100, salt = c.salt / 100, yeast = c.yeast / 100;
    const f = 1 + hyd + salt + yeast;
    const flour = c.mode === 'ballen' ? (c.n * c.w) / f : c.flour;
    const total = flour * f;
    const m = METHODS[c.method] || METHODS.biga;
    const pf = c.method === 'direkt' ? 0 : Math.min(100, Math.max(0, c.pf)) / 100, ph = c.ph / 100;
    const preFlour = flour * pf, preWater = preFlour * ph, water = flour * hyd;
    return {
      m, flour, total, water, salt: flour * salt, yeast: flour * yeast,
      preFlour, preWater, mainFlour: flour - preFlour, mainWater: water - preWater,
      balls: c.mode === 'ballen' ? c.n : Math.floor(total / c.w), rest: c.mode === 'ballen' ? 0 : total - Math.floor(total / c.w) * c.w
    };
  }
  const g = v => nf(Math.round(v)) + ' g';
  const gy = v => (v < 10 ? nf(Math.round(v * 10) / 10, 1) : nf(Math.round(v))) + ' g';
  const yName = c => c.ytype === 'frisch' ? 'Frischhefe' : 'Trockenhefe';

  function resultHtml(c) {
    const r = calc(c);
    const row = (n, v, note) => '<div class="trow"><span>' + n + (note ? '<small>' + note + '</small>' : '') + '</span><b>' + v + '</b></div>';
    let s = '<div class="tsum"><div><b class="grad-text">' + r.balls + '</b><small>Ballen à ' + nf(c.w) + ' g</small></div><div><b>' + g(r.total) + '</b><small>Teig gesamt' + (r.rest >= 1 ? ' · ' + g(r.rest) + ' Rest' : '') + '</small></div><div><b>' + g(r.flour) + '</b><small>Mehl</small></div></div>';
    if (c.method !== 'direkt') {
      s += '<div class="tgroup"><h4>' + esc(r.m.pre) + '</h4>' + row('Mehl', g(r.preFlour), nf(c.pf) + ' % der Mehlmenge') +
        row('Wasser', g(r.preWater), (c.method === 'biga' ? 'kalt · ' : '') + nf(c.ph) + ' % Hydratation') + row(yName(c), gy(r.yeast), 'die ganze Hefe') + '</div>';
    }
    s += '<div class="tgroup"><h4>' + esc(r.m.main) + '</h4>' + (r.mainFlour >= 0.5 ? row(c.method === 'direkt' ? 'Mehl' : 'Restmehl', g(r.mainFlour)) : '') +
      row(c.method === 'direkt' ? 'Wasser' : 'Restwasser', g(r.mainWater), c.method === 'biga' ? 'eiskalt' : '') +
      (c.method === 'direkt' ? row(yName(c), gy(r.yeast)) : '') + row('Salz', g(r.salt), nf(c.salt, 1) + ' %') + '</div>';
    if (r.mainWater < 0) s += '<p class="syncerr">' + ic('info') + 'Im Vorteig ist schon mehr Wasser als im ganzen Teig. Vorteig-Anteil oder -Hydratation verringern.</p>';
    return s;
  }
  function field(k, label, val, step, unit) {
    return '<label class="f">' + label + '<span class="tin"><input type="number" inputmode="decimal" data-tc="' + k + '" value="' + esc(val) + '" step="' + step + '" min="0">' + (unit ? '<em>' + unit + '</em>' : '') + '</span></label>';
  }
  function seg(k, opts, v) {
    return '<div class="seg small">' + opts.map(([val, l]) => '<button type="button" data-tg="set" data-k="' + k + '" data-v="' + val + '" class="' + (v === val ? 'on' : '') + '">' + l + '</button>').join('') + '</div>';
  }
  function pageRechner() {
    const c = calcCfg();
    return '<div class="tcalc"><div class="lpanel">' +
      '<span class="tp-l">Rechnen nach</span>' + seg('mode', [['mehl', 'Mehlmenge'], ['ballen', 'Teigballen']], c.mode) +
      '<div class="fgrid tf">' + (c.mode === 'mehl' ? field('flour', 'Mehl', c.flour, 50, 'g') : field('n', 'Anzahl Ballen', c.n, 1, 'Stk')) + field('w', 'Ballengewicht', c.w, 5, 'g') +
      field('hyd', 'Hydratation', c.hyd, 0.5, '%') + field('salt', 'Salz', c.salt, 0.1, '%') + '</div>' +
      '<span class="tp-l">Hefe</span>' + seg('ytype', [['trocken', 'Trockenhefe'], ['frisch', 'Frischhefe']], c.ytype) +
      '<div class="fgrid tf">' + field('yeast', 'Hefe (vom Mehl)', c.yeast, 0.01, '%') + '</div>' +
      '<span class="tp-l">Methode</span>' + seg('method', [['biga', 'Biga'], ['poolish', 'Poolish'], ['direkt', 'Direkt']], c.method) +
      (c.method !== 'direkt' ? '<div class="fgrid tf">' + field('pf', 'Mehl im Vorteig', c.pf, 5, '%') + field('ph', 'Vorteig-Hydratation', c.ph, 1, '%') + '</div>' : '<p class="sidenote">Tipp: Mehl und Wasser vorab 30 Min. ruhen lassen (Autolyse), dann Hefe und Salz dazu.</p>') +
      '<button class="btn small tlink" data-tg="reset">Auf mein Rezept zurücksetzen</button></div>' +
      '<div class="lpanel tres"><h3>' + ic('scale') + 'Deine Mengen</h3><div id="tresult">' + resultHtml(c) + '</div>' +
      '<div class="btns"><button class="btn main" data-tg="shop">' + ic('cart') + 'Auf die Einkaufsliste</button><button class="btn" data-tg="save-calc">' + ic('camera') + 'Als Versuch notieren</button></div>' +
      (getR('pizza-biga') ? '<a class="term tlink" href="#/r/pizza-biga">Zum Rezept „Neapolitanische Pizza – 100 % Biga“ →</a>' : '') + '</div></div>';
  }

  /* ---------- Zeitplan ---------- */
  const STEPS = [
    { h: -67.5, t: 'Biga ansetzen', d: 'Hefe im kalten Wasser lösen, mit dem Mehl nur grob zu Streuseln mischen.' },
    { h: -65.5, t: 'Biga in den Kühlschrank', d: 'Nach 2 Std. bei Raumtemperatur ab zu konstant 3 °C.' },
    { h: -22, t: 'Hauptteig machen', d: 'Biga zupfen, eiskaltes Restwasser, dann Salz – glatt kneten. 20 Min. ruhen, 1–2× falten.' },
    { h: -21, t: 'Ballen formen & kalt stellen', d: 'Ballen schleifen, in die Teigbox, zurück zu 3 °C.' },
    { h: -2, t: 'Teigbox aus dem Kühlschrank', d: '2–2,5 Std. geschlossen bei Raumtemperatur akklimatisieren lassen.' },
    { h: 0, t: 'Backen', d: 'Garprobe machen, auf Semola ausziehen, bei 450–475 °C backen.' }
  ];
  function defaultBake() {
    const d = new Date(); d.setHours(14, 0, 0, 0);
    do { d.setDate(d.getDate() + 1); } while (d.getDay() !== 5 || d - Date.now() < 68 * 3600e3);
    return d;
  }
  const toLocalInput = d => iso(d) + 'T' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  function bakeDate() {
    const v = store.get('teigbake', '');
    const d = v ? new Date(v) : null;
    return d && !isNaN(d) ? d : defaultBake();
  }
  const WDS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  const hm = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  function schedule() { const b = bakeDate(); return STEPS.map(s => Object.assign({}, s, { at: new Date(b.getTime() + s.h * 3600e3) })); }
  function pageZeitplan() {
    const b = bakeDate(), list = schedule(), now = Date.now();
    const next = list.find(s => s.at > now);
    const late = list[0].at < now && b > now;
    return '<div class="tplan"><div class="lpanel"><label class="f">Wann willst du backen?<input type="datetime-local" id="tbake" value="' + toLocalInput(b) + '"></label>' +
      '<p class="sidenote">Gerechnet nach deinem Rezept: 100 % Biga, rund 68 Stunden kalt geführt bei 3 °C.</p>' +
      (late ? '<p class="syncerr">' + ic('info') + 'Für diesen Termin hättest du den Biga schon ansetzen müssen. Wähle einen späteren Backtermin.</p>' : '') +
      '<div class="btns"><button class="btn main" data-tg="plan">' + ic('calendar') + 'In den Wochenplaner eintragen</button></div></div>' +
      '<ol class="ttl">' + list.map(s => '<li class="' + (s.at < now ? 'past' : s === next ? 'next' : '') + '"><span class="ttime"><b>' + WDS[s.at.getDay()] + ' ' + hm(s.at) + '</b><small>' + s.at.getDate() + '.' + (s.at.getMonth() + 1) + '.</small></span>' +
        '<span class="tdot"></span><span class="ttext"><b>' + esc(s.t) + (s === next ? ' <em>als Nächstes</em>' : '') + '</b><small>' + esc(s.d) + '</small></span></li>').join('') + '</ol></div>';
  }

  /* ---------- Methoden ---------- */
  function pageMethoden() {
    const card = (cls, badge, title, what, effect, insight) => '<article class="lpanel tmeth ' + cls + '">' + (badge ? '<span class="tbadge">' + badge + '</span>' : '') + '<h3>' + title + '</h3>' +
      '<div class="tp-box"><small>Was es ist</small><p>' + what + '</p></div><div class="tp-box"><small>Wirkung im Versuch</small><p>' + effect + '</p></div><div class="tp-box"><small>Erkenntnis</small><p>' + insight + '</p></div></article>';
    return '<div class="tmeths">' +
      card('fav', ic('star') + 'Dein Favorit', '100 % Biga', 'Fester Vorteig: das ganze Mehl mit 46 % Wasser und der Hefe nur grob zu Streuseln gemischt – nicht kneten. Reift kalt bei 3 °C.',
        'Mehr Struktur, tieferes Gäraroma, stärkster Ofentrieb und sehr bekömmlich.', 'Bester Ablauf: Die Ballen werden am Vortag geformt, am Backtag holst du nur noch die Box aus dem Kühlschrank.') +
      card('', '', 'Poolish', 'Flüssiger Vorteig 1:1 (Mehl und Wasser gleich viel, 100 % Hydratation) mit wenig Hefe, reift 12–24 Stunden.',
        'Sehr dehnbar, knusprige Kruste, mild-süßliches Aroma.', 'Verworfen: Im Hauptteig muss noch viel frisches Mehl eingeknetet werden und der Teig ist weicher und klebriger.') +
      card('', '', 'Autolyse', 'Mehl und Wasser ohne Hefe und Salz grob mischen und ruhen lassen – 30 Minuten bis mehrere Stunden.',
        'Mehl nimmt das Wasser ganz auf, Gluten bildet sich ohne langes Kneten, der Teig reißt beim Ausziehen nicht.', 'Gute Basis für geschmeidigen Teig – fürs volle Aroma braucht es zusätzlich einen Vorteig.') +
      '</div><div class="tmeths two">' +
      '<article class="lpanel"><h3>' + ic('snow') + 'Lagern & Einfrieren</h3><ol class="fixlist">' +
      '<li><span><b>Kühlschrankgare:</b> geschlossene Teigboxen statt Frischhaltefolie – die Ballen können sich flach und rund ausbreiten.</span></li>' +
      '<li><span><b>Einfrieren:</b> geformte Ballen 15–20 Min. anspringen lassen, rundherum dünn mit Öl bestreichen.</span></li>' +
      '<li><span>Locker, aber luftdicht in Folie wickeln und sofort einfrieren. Durch das Öl geht die Folie später rückstandslos ab.</span></li></ol></article>' +
      '<article class="lpanel"><h3>' + ic('drop') + 'Gut zu wissen</h3><dl class="tgloss">' +
      '<dt>Hydratation</dt><dd>Wasser im Verhältnis zum Mehl. 63 % = 630 g Wasser auf 1 kg Mehl.</dd>' +
      '<dt>Kaltstarre</dt><dd>Bei 3 °C gehen die Ballen kaum auf – das Volumen kommt erst bei Raumtemperatur.</dd>' +
      '<dt>Garprobe</dt><dd>Fingerdruck hinterlässt eine Delle, die langsam zurückfedert → startklar.</dd>' +
      '<dt>Stretch & Fold</dt><dd>Teig dehnen und über sich falten – baut Spannung auf, ohne zu kneten.</dd></dl>' +
      (getR('pizzasauce-roh') ? '<a class="term tlink" href="#/r/pizzasauce-roh">' + ic('book') + 'Rezept: Pizzasauce (roh) →</a>' : '') + '</article></div>';
  }

  /* ---------- Versuche ---------- */
  const fmtDate = d => { const x = new Date(d + 'T12:00'); return isNaN(x) ? '' : x.toLocaleDateString('de-AT', { day: 'numeric', month: 'short', year: 'numeric' }); };
  const stars = n => '<span class="tstars" aria-label="' + (n || 0) + ' von 5">' + [1, 2, 3, 4, 5].map(i => '<i class="' + (i <= (n || 0) ? 'on' : '') + '">' + ic('star') + '</i>').join('') + '</span>';
  function chips(n) {
    const c = [];
    if (n.method) c.push(esc(n.method));
    if (n.hyd) c.push(nf(n.hyd, 1) + ' % Hydr.');
    if (n.ball) c.push(nf(n.ball) + ' g Ballen');
    if (n.hours) c.push(nf(n.hours) + ' Std.');
    if (n.temp) c.push(nf(n.temp) + ' °C');
    if (n.flour) c.push(esc(n.flour));
    return c.length ? '<div class="tchips">' + c.map(x => '<span>' + x + '</span>').join('') + '</div>' : '';
  }
  const ph = (id, cls) => '<span class="phslot ' + (cls || '') + '"><img data-photo="' + esc(id) + '" alt=""></span>';
  function pageVersuche() {
    const notes = teig().notes.slice().sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.created || 0) - (a.created || 0));
    const pend = window.CKPHOTO && window.CKSYNC && CKSYNC.configured() ? CKPHOTO.pending() : 0;
    return '<div class="tvhead"><p class="seclead">Halte fest, was du ausprobiert hast – mit Werten, Bewertung und Fotos.</p><button class="btn main" data-tg="new">' + ic('plus') + 'Neuer Versuch</button></div>' +
      (pend ? '<p class="sidenote">' + ic('cloud') + ' ' + pend + (pend === 1 ? ' Foto wartet' : ' Fotos warten') + ' aufs Hochladen.</p>' : '') +
      (notes.length ? '<div class="tvgrid">' + notes.map(n => '<button class="tvcard" data-tg="open" data-id="' + esc(n.id) + '">' +
        (n.photos && n.photos.length ? '<span class="tvph">' + ph(n.photos[0]) + (n.photos.length > 1 ? '<em>+' + (n.photos.length - 1) + '</em>' : '') + '</span>' : '<span class="tvph none">' + ic('pizza') + '</span>') +
        '<span class="tvbody"><small>' + fmtDate(n.date) + '</small><b>' + esc(n.title || 'Versuch') + '</b>' + stars(n.rating) + chips(n) + (n.text ? '<p>' + esc(n.text.slice(0, 140)) + (n.text.length > 140 ? ' …' : '') + '</p>' : '') + '</span></button>').join('') + '</div>'
        : '<div class="empty">Noch keine Versuche notiert. Leg los mit <b>Neuer Versuch</b> – oder im Rechner auf <b>Als Versuch notieren</b> tippen.</div>');
  }
  function openNote(id) {
    const n = teig().notes.find(x => x.id === id); if (!n) return;
    openOverlay('<div class="modal tmodal"><div class="mhead"><div><span class="eyebrow">' + fmtDate(n.date) + '</span><h2>' + esc(n.title || 'Versuch') + '</h2></div><button class="iconbtn flat" data-act="close" aria-label="Schließen">' + ic('x') + '</button></div>' +
      '<div class="tmscroll">' + stars(n.rating) + chips(n) +
      (n.photos && n.photos.length ? '<div class="tphotos">' + n.photos.map(p => '<button class="tpbtn" data-tg="zoom" data-id="' + esc(p) + '">' + ph(p) + '</button>').join('') + '</div>' : '') +
      (n.text ? '<div class="tp-box"><small>Notizen</small><p class="tnote">' + esc(n.text) + '</p></div>' : '') +
      '<div class="btns"><button class="btn main" data-tg="edit" data-id="' + esc(n.id) + '">' + ic('edit') + 'Bearbeiten</button><button class="btn" data-tg="del" data-id="' + esc(n.id) + '">' + ic('trash') + 'Löschen</button></div></div></div>');
    CKPHOTO.hydrate($('#overlay'));
  }

  // Formular: neue Fotos erst beim Speichern hochladen, bei Abbruch wieder wegwerfen
  let form = null; // { id, photos: [], added: [], removed: [] }
  function openForm(id, preset) {
    const old = id ? teig().notes.find(x => x.id === id) : null;
    const n = Object.assign({ date: iso(new Date()), title: '', method: 'Biga', flour: 'Caputo Cuoco', hyd: 63, ball: 270, hours: 68, temp: '', rating: 0, text: '', photos: [] }, old || {}, preset || {});
    form = { id: old ? old.id : null, photos: (n.photos || []).slice(), added: [], removed: [], rating: n.rating || 0 };
    const sel = ['Biga', 'Poolish', 'Direkt', 'Autolyse', 'Sonstiges'];
    openOverlay('<div class="modal tmodal"><div class="mhead"><div><span class="eyebrow">Teig-Versuch</span><h2>' + (old ? 'Versuch bearbeiten' : 'Neuer Versuch') + '</h2></div><button class="iconbtn flat" data-tg="cancel" aria-label="Schließen">' + ic('x') + '</button></div>' +
      '<form id="teigform" class="tmscroll"><div class="fgrid">' +
      '<label class="f wide2">Titel<input name="title" value="' + esc(n.title) + '" placeholder="z. B. Biga mit 65 %" autocomplete="off"></label>' +
      '<label class="f">Datum<input type="date" name="date" value="' + esc(n.date) + '"></label>' +
      '<label class="f">Methode<select name="method">' + sel.map(m => '<option' + (m === n.method ? ' selected' : '') + '>' + m + '</option>').join('') + '</select></label>' +
      '<label class="f wide2">Mehl<input name="flour" value="' + esc(n.flour) + '" autocomplete="off"></label>' +
      '<label class="f">Hydratation %<input type="number" inputmode="decimal" step="0.5" name="hyd" value="' + esc(n.hyd) + '"></label>' +
      '<label class="f">Ballen g<input type="number" inputmode="numeric" step="5" name="ball" value="' + esc(n.ball) + '"></label>' +
      '<label class="f">Gehzeit Std.<input type="number" inputmode="decimal" step="1" name="hours" value="' + esc(n.hours) + '"></label>' +
      '<label class="f">Ofen °C<input type="number" inputmode="numeric" step="5" name="temp" value="' + esc(n.temp) + '"></label>' +
      '<div class="f wide2">Bewertung<div class="tstars pick" id="trate">' + [1, 2, 3, 4, 5].map(i => '<button type="button" data-tg="rate" data-v="' + i + '" class="' + (i <= form.rating ? 'on' : '') + '" aria-label="' + i + ' Sterne">' + ic('star') + '</button>').join('') + '</div></div>' +
      '<label class="f wide4">Notizen<textarea name="text" rows="5" placeholder="Wie war der Teig? Was würdest du nächstes Mal ändern?">' + esc(n.text) + '</textarea></label></div>' +
      '<div class="f">Fotos<div class="tphotos edit" id="tphotos"></div></div>' +
      '<div class="btns"><button class="btn main" type="submit">' + ic('check') + 'Speichern</button><button class="btn" type="button" data-tg="cancel">Abbrechen</button></div></form></div>');
    paintFormPhotos();
  }
  function paintFormPhotos() {
    const box = $('#tphotos'); if (!box) return;
    box.innerHTML = form.photos.map(p => '<span class="tpedit">' + ph(p) + '<button type="button" class="x" data-tg="rmphoto" data-id="' + esc(p) + '" aria-label="Foto entfernen">×</button></span>').join('') +
      '<label class="tpadd">' + ic('camera') + '<span>Foto hinzufügen</span><input type="file" accept="image/*" multiple id="tfile" hidden></label>';
    CKPHOTO.hydrate(box);
  }
  function closeForm(saved) {
    if (form && !saved && form.added.length) CKPHOTO.remove(form.added, { localOnly: true });
    form = null; closeOverlay();
  }
  function saveForm(el) {
    const f = new FormData(el), t = teig(), now = Date.now();
    const n = {
      id: form.id || 'v' + now.toString(36) + Math.random().toString(36).slice(2, 5),
      title: String(f.get('title') || '').trim().slice(0, 80), date: String(f.get('date') || iso(new Date())),
      method: String(f.get('method') || ''), flour: String(f.get('flour') || '').trim().slice(0, 60),
      hyd: num(f.get('hyd'), ''), ball: num(f.get('ball'), ''), hours: num(f.get('hours'), ''), temp: num(f.get('temp'), ''),
      rating: form.rating, text: String(f.get('text') || '').trim().slice(0, 4000), photos: form.photos.slice(), updated: now
    };
    const i = t.notes.findIndex(x => x.id === n.id);
    if (i >= 0) { n.created = t.notes[i].created; t.notes[i] = n; } else { n.created = now; t.notes.push(n); }
    store.set('teig', t);
    CKPHOTO.commit(form.added.filter(p => form.photos.includes(p)));
    const drop = form.added.filter(p => !form.photos.includes(p));
    if (drop.length) CKPHOTO.remove(drop, { localOnly: true });
    if (form.removed.length) CKPHOTO.remove(form.removed);
    form = null; closeOverlay(); tab = 'versuche'; store.set('teigtab', tab); CK.refresh(); toast('Versuch gespeichert');
  }

  /* ---------- Seite ---------- */
  function render() {
    if (!appEl) return;
    const body = { rechner: pageRechner, zeitplan: pageZeitplan, methoden: pageMethoden, versuche: pageVersuche }[tab] || pageRechner;
    appEl.innerHTML = '<span class="eyebrow">Pizza & Teig</span><h1>Teig</h1><p class="lead">Dein neapolitanischer Pizzateig: Mengen rechnen, Zeitplan für den Backtag, deine Methoden und alle Versuche mit Fotos.</p>' +
      '<div class="ttabs" role="tablist">' + TABS.map(([k, i, l]) => '<button role="tab" data-tg="tab" data-v="' + k + '" class="' + (tab === k ? 'on' : '') + '">' + ic(i) + '<span>' + l + '</span></button>').join('') + '</div>' +
      '<div class="tbody">' + body() + '</div>';
    if (window.CKPHOTO) CKPHOTO.hydrate(appEl);
  }
  window.pageTeig = function (app, q) {
    appEl = app;
    if (q && q.t && TABS.some(t => t[0] === q.t)) tab = q.t;
    render();
  };
  const onTeig = () => /^#\/teig/.test(location.hash);

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-tg]'); if (!el) return;
    const a = el.dataset.tg, id = el.dataset.id;
    if (a === 'tab') { tab = el.dataset.v; store.set('teigtab', tab); render(); }
    else if (a === 'set') {
      const c = calcCfg(), k = el.dataset.k, v = el.dataset.v;
      if (k === 'ytype' && c.ytype !== v) c.yeast = Math.round((v === 'frisch' ? c.yeast * 3 : c.yeast / 3) * 1000) / 1000;
      if (k === 'method' && c.method !== v) { c.pf = METHODS[v].pf; c.ph = METHODS[v].ph; }
      if (k === 'mode' && c.mode !== v) { const r = calc(c); if (v === 'ballen') c.n = Math.max(1, r.balls); else c.flour = Math.round(r.flour / 10) * 10; }
      c[k] = v; store.set('teigcalc', c); render();
    }
    else if (a === 'reset') { store.set('teigcalc', {}); render(); toast('Zurückgesetzt'); }
    else if (a === 'shop') {
      const c = calcCfg(), r = calc(c);
      addToShop([{ n: 'Caputo Cuoco Mehl', q: Math.round(r.flour), u: 'g', cat: 'brot' }, { n: yName(c), q: Math.round(r.yeast * 10) / 10, u: 'g', cat: 'brot' }, { n: 'Semola (Hartweizengrieß)', q: null, u: '', cat: 'brot' }], 'Pizzateig');
      toast('Mehl, Hefe & Semola auf der Einkaufsliste', 'cart');
    }
    else if (a === 'save-calc') {
      const c = calcCfg();
      openForm(null, { method: METHODS[c.method].name, hyd: c.hyd, ball: c.w, hours: c.method === 'biga' ? 68 : '', text: 'Rechner: ' + Math.round(calc(c).flour) + ' g Mehl, ' + nf(c.salt, 1) + ' % Salz, ' + nf(c.yeast, 2) + ' % ' + yName(c) + (c.method !== 'direkt' ? ', ' + nf(c.pf) + ' % Mehl im Vorteig mit ' + nf(c.ph) + ' % Wasser' : '') + '.\n' });
    }
    else if (a === 'plan') {
      const list = schedule().filter(s => s.at > Date.now());
      if (!list.length) return toast('Der Termin liegt in der Vergangenheit', 'info');
      list.forEach(s => planAdd(iso(s.at), { k: 'n', t: '🍕 ' + hm(s.at) + ' ' + s.t, done: false }));
      toast(list.length + ' Schritte im Wochenplaner', 'calendar');
    }
    else if (a === 'new') openForm(null);
    else if (a === 'open') openNote(id);
    else if (a === 'edit') openForm(id);
    else if (a === 'del') {
      if (!confirm('Diesen Versuch mit allen Fotos löschen?')) return;
      const t = teig(), n = t.notes.find(x => x.id === id);
      t.notes = t.notes.filter(x => x.id !== id); t.del[id] = Date.now(); store.set('teig', t);
      if (n && n.photos && n.photos.length) CKPHOTO.remove(n.photos);
      closeOverlay(); CK.refresh(); toast('Gelöscht');
    }
    else if (a === 'zoom') {
      e.preventDefault();
      CKPHOTO.url(id).then(u => { if (!u) return; const o = document.createElement('div'); o.className = 'tzoom'; o.innerHTML = '<img src="' + u + '" alt="">'; o.addEventListener('click', () => o.remove()); document.body.appendChild(o); });
    }
    else if (a === 'cancel') { e.preventDefault(); closeForm(false); }
    else if (a === 'rate' && form) { form.rating = form.rating === +el.dataset.v ? 0 : +el.dataset.v; $$('#trate button').forEach((b, i) => b.classList.toggle('on', i < form.rating)); }
    else if (a === 'rmphoto' && form) {
      form.photos = form.photos.filter(p => p !== id);
      if (!form.added.includes(id)) form.removed.push(id);
      paintFormPhotos();
    }
  });
  // Klick auf den Hintergrund schließt das Formular sauber (ohne verwaiste Fotos)
  document.addEventListener('click', e => { if (form && e.target.classList && e.target.classList.contains('backdrop')) { e.stopPropagation(); closeForm(false); } }, true);
  document.addEventListener('input', e => {
    const k = e.target.dataset && e.target.dataset.tc; if (!k || !onTeig()) return;
    const c = calcCfg(), v = num(e.target.value, null); if (v == null || v < 0) return;
    c[k] = v; store.set('teigcalc', c);
    const box = $('#tresult'); if (box) box.innerHTML = resultHtml(c);
  });
  document.addEventListener('change', async e => {
    if (e.target.id === 'tbake') { store.set('teigbake', e.target.value); render(); return; }
    if (e.target.id !== 'tfile' || !form) return;
    const files = Array.from(e.target.files || []).slice(0, 12);
    if (!files.length) return;
    toast(files.length === 1 ? 'Foto wird verkleinert …' : files.length + ' Fotos werden verkleinert …', 'camera');
    for (const file of files) {
      try { const id = await CKPHOTO.add(file); if (!form) { CKPHOTO.remove(id, { localOnly: true }); return; } form.added.push(id); form.photos.push(id); }
      catch (err) { toast(err.message || 'Foto konnte nicht gelesen werden', 'info'); }
    }
    paintFormPhotos();
  });
  document.addEventListener('submit', e => { if (e.target.id !== 'teigform') return; e.preventDefault(); e.stopImmediatePropagation(); saveForm(e.target); }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { const z = $('.tzoom'); if (z) z.remove(); } });
})();
