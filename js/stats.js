/* Cookinary – Koch-Rückblick (aus dem Koch-Tagebuch) und Wochenvorschlag (KI oder einfache Regeln) */
(function () {
  const { $, $$, esc, ic, store, toast, allRecipes, getR, mini, fmtTime, iso, monday, addDays, planAdd } = window.CK;
  const MON = ['Jän', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  const WDL = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
  const log = () => store.get('cooklog', []).filter(e => e && e.at && getR(e.r));

  /* ================= Koch-Rückblick ================= */
  let span = 'jahr';
  function pageStats(app) {
    const all = log().sort((a, b) => a.at - b.at), now = new Date();
    const from = span === 'monat' ? new Date(now.getFullYear(), now.getMonth(), 1) : span === 'jahr' ? new Date(now.getFullYear(), 0, 1) : new Date(0);
    const l = all.filter(e => e.at >= +from);
    const first = {}; all.forEach(e => { if (!(e.r in first)) first[e.r] = e.at; });
    const cnt = {}; l.forEach(e => { cnt[e.r] = (cnt[e.r] || 0) + 1; });
    const top = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).slice(0, 5);
    const neu = Object.keys(cnt).filter(id => first[id] >= +from);
    const stars = l.filter(e => e.s), avg = stars.length ? stars.reduce((a, e) => a + e.s, 0) / stars.length : 0;
    // Wochen-Serie: wie viele Wochen hintereinander (bis jetzt) wurde mindestens einmal gekocht
    const wk = new Set(all.map(e => iso(monday(new Date(e.at)))));
    let streak = 0, m = monday(now); if (!wk.has(iso(m))) m = addDays(m, -7);
    while (wk.has(iso(m))) { streak++; m = addDays(m, -7); }
    // Arten
    const kinds = {}; l.forEach(e => { const k = getR(e.r).kind || 'Sonstiges'; kinds[k] = (kinds[k] || 0) + 1; });
    const kmax = Math.max(1, ...Object.values(kinds));
    // Letzte 12 Monate
    const months = []; for (let i = 11; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); months.push({ y: d.getFullYear(), m: d.getMonth(), n: 0 }); }
    all.forEach(e => { const d = new Date(e.at), x = months.find(x => x.y === d.getFullYear() && x.m === d.getMonth()); if (x) x.n++; });
    const mmax = Math.max(1, ...months.map(x => x.n));
    // Wochentage
    const wdc = [0, 0, 0, 0, 0, 0, 0]; l.forEach(e => { wdc[(new Date(e.at).getDay() + 6) % 7]++; });
    const fav = wdc.indexOf(Math.max(...wdc));

    let s = '<span class="eyebrow">Koch-Tagebuch</span><h1>Dein Koch-Rückblick</h1><p class="lead">Was du gekocht hast, was dir am besten geschmeckt hat und was neu dazugekommen ist.</p>' +
      '<div class="seg small stseg">' + [['monat', 'Dieser Monat'], ['jahr', 'Dieses Jahr'], ['alles', 'Alles']].map(([v, t]) => '<button data-st="span" data-v="' + v + '" class="' + (span === v ? 'on' : '') + '">' + t + '</button>').join('') + '</div>';
    if (!all.length) {
      app.innerHTML = s + '<div class="note" style="margin-top:18px">Noch keine Einträge im Koch-Tagebuch. Nach dem Kochen kannst du im Kochmodus oder auf der Rezeptseite eintragen, wie es war – dann füllt sich dein Rückblick.</div>';
      return;
    }
    s += '<div class="stnums">' +
      '<div><b>' + l.length + '</b><span>× gekocht</span></div>' +
      '<div><b>' + Object.keys(cnt).length + '</b><span>verschiedene Gerichte</span></div>' +
      '<div><b>' + neu.length + '</b><span>zum ersten Mal</span></div>' +
      '<div><b>' + (avg ? avg.toFixed(1).replace('.', ',') + ' ★' : '–') + '</b><span>Ø Bewertung</span></div>' +
      '<div><b>' + streak + '</b><span>Wochen in Serie</span></div></div>';
    if (top.length) s += '<div class="sec"><h2>Am öftesten gekocht</h2></div><div class="sttop">' + top.map((id, i) => { const r = getR(id); return '<a class="sttopr" href="#/r/' + encodeURIComponent(id) + '"><span class="strank">' + (i + 1) + '</span>' + mini(r) + '<span><b>' + esc(r.title) + '</b><small>' + cnt[id] + '× gekocht</small></span></a>'; }).join('') + '</div>';
    s += '<div class="stcols"><div class="lpanel"><h3>Pro Monat</h3><div class="stbars">' + months.map(x => '<div title="' + x.n + '× gekocht"><i style="height:' + (x.n / mmax * 100) + '%"></i><em>' + (x.n || '') + '</em><small>' + MON[x.m] + '</small></div>').join('') + '</div></div>' +
      '<div class="lpanel"><h3>Was du kochst</h3>' + (Object.keys(kinds).length ? Object.keys(kinds).sort((a, b) => kinds[b] - kinds[a]).map(k => '<div class="stkind"><span>' + esc(k) + '</span><i><b style="width:' + (kinds[k] / kmax * 100) + '%"></b></i><em>' + kinds[k] + '</em></div>').join('') : '<p class="sidenote">In diesem Zeitraum noch nichts.</p>') +
      (l.length ? '<p class="sidenote" style="margin-top:12px">Dein Lieblings-Kochtag: <b>' + WDL[fav] + '</b></p>' : '') + '</div></div>';
    if (neu.length) s += '<div class="sec"><h2>Neu ausprobiert</h2></div><div class="row">' + neu.slice(0, 12).map((id, i) => CK.card(getR(id), i)).join('') + '</div>';
    const best = Object.keys(cnt).map(id => ({ id, s: Math.max(...l.filter(e => e.r === id).map(e => e.s || 0)) })).filter(x => x.s >= 4).sort((a, b) => b.s - a.s).slice(0, 8);
    if (best.length) s += '<div class="sec"><h2>Am besten bewertet</h2></div><div class="row">' + best.map((x, i) => CK.card(getR(x.id), i)).join('') + '</div>';
    app.innerHTML = s;
  }

  /* ================= Wochenvorschlag ================= */
  let wk = null; // { mon, days: [{ i, id, why }], ai }
  function candidates() {
    const rs = allRecipes().filter(r => r.steps && r.steps.length && !/Dessert|Getränk|Snack/.test(r.kind || '') && !/^teig-/.test(r.id));
    const l = store.get('cooklog', []), last = {}, cnt = {}, best = {};
    l.forEach(e => { last[e.r] = Math.max(last[e.r] || 0, e.at); cnt[e.r] = (cnt[e.r] || 0) + 1; best[e.r] = Math.max(best[e.r] || 0, e.s || 0); });
    const notes = store.get('rnotes', {}), favs = store.get('favs', []);
    return rs.map(r => ({ r, last: last[r.id] || 0, cnt: cnt[r.id] || 0, s: Math.max(best[r.id] || 0, (notes[r.id] || {}).s || 0), fav: favs.includes(r.id) }));
  }
  function simpleWeek(mon, n) {
    const cs = candidates(), soon = window.CKVORRAT ? CKVORRAT.soon(5).map(x => x.k) : [];
    const ev = window.CKVORRAT && CKVORRAT.match ? CKVORRAT.match() : {};
    const sc = c => (c.fav ? 3 : 0) + c.s + (ev[c.r.id] ? (ev[c.r.id].soon ? 4 : 0) + Math.max(0, 3 - ev[c.r.id].missing) : 0) + (c.last ? Math.min(4, (Date.now() - c.last) / 864e5 / 14) : 2) - ((c.r.time || 0) > 90 ? 2.5 : 0) + Math.random() * 2.5;
    const picks = [], kinds = {};
    cs.map(c => ({ c, v: sc(c) })).sort((a, b) => b.v - a.v).forEach(x => { if (picks.length < n && (kinds[x.c.r.kind] || 0) < 3) { picks.push(x.c); kinds[x.c.r.kind] = (kinds[x.c.r.kind] || 0) + 1; } });
    picks.sort((a, b) => (a.r.time || 0) - (b.r.time || 0));
    return { mon, ai: false, days: picks.map((c, i) => ({ i, id: c.r.id, why: c.fav ? 'Favorit' : c.s >= 4 ? 'Hat dir geschmeckt' : !c.last ? 'Mal was Neues' : 'Länger nicht gemacht' })) };
  }
  async function aiWeek(mon, n, wish) {
    const cs = candidates();
    const vr = window.CKVORRAT ? CKVORRAT.list() : [], soon = window.CKVORRAT ? CKVORRAT.soon(5) : [];
    const month = new Date().toLocaleDateString('de-AT', { month: 'long' });
    const list = cs.map(c => c.r.id + ' | ' + c.r.title + ' | ' + (c.r.kind || '') + ' | ' + (c.r.time || '?') + ' Min | ' + c.r.groups.flatMap(g => g.items.map(i => i.n)).slice(0, 12).join(', ') +
      (c.fav ? ' | Favorit' : '') + (c.s ? ' | ' + c.s + ' Sterne' : '') + (c.last ? ' | zuletzt vor ' + Math.round((Date.now() - c.last) / 864e5) + ' Tagen' : ' | noch nie gekocht')).join('\n');
    const j = await CKAI.json('Du planst eine abwechslungsreiche Abendessen-Woche aus den Rezepten eines Kochbuchs (Österreich). Regeln: nur Rezept-IDs aus der Liste; bevorzuge Favoriten und gut bewertete Gerichte, aber nicht zu oft dasselbe; nutze Zutaten aus dem Vorrat, vor allem bald ablaufende, zuerst; plane Resteverwertung (z. B. übrige Zutaten oder Beilagen am nächsten Tag weiterverwenden); unter der Woche eher schnelle Gerichte, am Wochenende darf es länger dauern; achte auf die Saison (' + month + '). ' +
      'Antworte nur als JSON: {"days": [{"day": 0-6 (0 = Montag), "id": "rezept-id", "why": "kurzer Grund, max. 8 Wörter"}], "tip": "ein Satz zur Woche, z. B. Resteverwertung"}',
      'Plane ' + n + ' Abende (Tage: ' + daysFor(n).map(i => WDL[i]).join(', ') + ').' + (wish ? '\nWunsch: ' + wish : '') +
      '\nVorrat: ' + (vr.join(', ') || 'unbekannt') + (soon.length ? '\nBald ablaufend: ' + soon.map(x => x.n + ' (' + x.label + ')').join(', ') : '') + '\n\nRezepte (ID | Titel | Art | Zeit | Zutaten | Infos):\n' + list, { max: 1200 });
    const ok = new Set(cs.map(c => c.r.id)), days = [];
    (Array.isArray(j && j.days) ? j.days : []).forEach(d => { const i = +d.day; if (ok.has(d.id) && i >= 0 && i < 7 && !days.some(x => x.i === i)) days.push({ i, id: d.id, why: String(d.why || '').slice(0, 80) }); });
    if (!days.length) throw new Error('Keine passenden Rezepte');
    return { mon, ai: true, days: days.sort((a, b) => a.i - b.i), tip: String(j.tip || '') };
  }
  const daysFor = n => n >= 7 ? [0, 1, 2, 3, 4, 5, 6] : n === 6 ? [0, 1, 2, 3, 4, 5] : n === 5 ? [0, 1, 2, 3, 4] : n === 4 ? [0, 1, 3, 5] : [0, 2, 4].slice(0, n);
  function wkHtml(busy) {
    const plan = store.get('plan', {}), w = wk || {};
    const head = '<div class="modal"><div class="mhead"><div><span class="eyebrow">Woche ab ' + new Date(w.mon).toLocaleDateString('de-AT', { day: 'numeric', month: 'long' }) + '</span><h2>Woche vorschlagen</h2></div><button class="iconbtn flat" data-act="close" aria-label="Schließen">' + ic('x') + '</button></div>';
    const n = store.get('wkn', 5);
    let s = head + '<div class="tmscroll"><p class="sidenote">Aus deinen Rezepten – mit Blick auf Vorrat, Ablaufdaten, Saison, Favoriten, Sterne und was du länger nicht hattest. Reste vom einen Tag werden am nächsten verwertet.</p>' +
      '<div class="wkopts"><label>Abende <select id="wkn">' + [3, 4, 5, 6, 7].map(x => '<option' + (x === n ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></label><input id="wkwish" placeholder="Wunsch, z. B. vegetarisch, wenig Zeit …" value="' + esc(w.wish || '') + '"><button class="btn main" data-wk="go"' + (busy ? ' disabled' : '') + '>' + ic('sparkles') + (busy ? 'Plane …' : w.days ? 'Neu vorschlagen' : 'Vorschlagen') + '</button></div>';
    if (w.days) {
      s += (w.tip ? '<p class="wktip">' + ic('bulb') + esc(w.tip) + '</p>' : '') + '<div class="wklist">' + w.days.map((d, k) => { const r = getR(d.id), day = iso(addDays(new Date(w.mon), d.i)), has = (plan[day] || []).length; return '<div class="wkrow"><span class="wkday">' + WDL[d.i].slice(0, 2) + '</span>' + mini(r) + '<span class="wkt"><b>' + esc(r.title) + '</b><small>' + esc(d.why || '') + ' · ' + fmtTime(r.time) + (has ? ' · <em>Tag hat schon was</em>' : '') + '</small></span><button class="iconbtn flat" data-wk="swap" data-k="' + k + '" aria-label="Anderes Gericht">' + ic('swap') + '</button><button class="iconbtn flat" data-wk="rm" data-k="' + k + '" aria-label="Entfernen">' + ic('x') + '</button></div>'; }).join('') + '</div>' +
        (w.ai ? '' : '<p class="sidenote">' + (window.CKAI && CKAI.ready() ? '' : 'Tipp: Mit KI-Schlüssel plant Cookinary auch Resteverwertung und Saison mit ein.') + '</p>') +
        '<div class="btns"><button class="btn main" data-wk="apply">' + ic('check') + 'In den Planer übernehmen</button><button class="btn" data-wk="applyshop">' + ic('cart') + 'Übernehmen + Einkaufsliste</button></div>';
    }
    return s + '</div></div>';
  }
  async function propose() {
    const n = +(($('#wkn') || {}).value || store.get('wkn', 5)); store.set('wkn', n);
    wk.wish = (($('#wkwish') || {}).value || '').trim();
    if (window.CKAI && CKAI.ready()) {
      CK.openOverlay(wkHtml(true));
      try { const r = await aiWeek(wk.mon, n, wk.wish); r.wish = wk.wish; wk = r; }
      catch (e) { toast('KI-Vorschlag ging nicht (' + e.message + ') – einfacher Vorschlag', 'info'); const r = simpleWeek(wk.mon, n); r.days.forEach((d, k) => { d.i = daysFor(n)[k]; }); r.wish = wk.wish; wk = r; }
    } else { const r = simpleWeek(wk.mon, n); r.days.forEach((d, k) => { d.i = daysFor(n)[k]; }); r.wish = wk.wish; wk = r; }
    CK.openOverlay(wkHtml(false));
  }
  document.addEventListener('click', async e => {
    const st = e.target.closest('[data-st]');
    if (st) { span = st.dataset.v; CK.refresh(); return; }
    const b = e.target.closest('[data-wk]'); if (!b) return;
    e.preventDefault();
    const a = b.dataset.wk;
    if (a === 'open') { wk = { mon: +new Date(b.dataset.w + 'T00:00:00') }; CK.openOverlay(wkHtml(false)); return; }
    if (!wk) return;
    if (a === 'go') propose();
    else if (a === 'rm') { wk.days.splice(+b.dataset.k, 1); CK.openOverlay(wkHtml(false)); }
    else if (a === 'swap') {
      const used = new Set(wk.days.map(d => d.id)), alt = simpleWeek(wk.mon, 40).days.find(d => !used.has(d.id));
      if (alt) { wk.days[+b.dataset.k].id = alt.id; wk.days[+b.dataset.k].why = alt.why; }
      CK.openOverlay(wkHtml(false));
    }
    else if (a === 'apply' || a === 'applyshop') {
      wk.days.forEach(d => planAdd(iso(addDays(new Date(wk.mon), d.i)), { k: 'r', id: d.id }));
      if (a === 'applyshop') {
        const items = []; wk.days.forEach(d => { const r = getR(d.id); r.groups.forEach(g => g.items.forEach(it => items.push(Object.assign({}, it)))); });
        const before = store.get('shop', []).length; CK.addToShop(items, 'Wochenplan');
        toast(wk.days.length + ' Gerichte geplant, Zutaten auf der Einkaufsliste', 'cart');
      } else toast(wk.days.length + ' Gerichte in den Planer übernommen', 'check');
      wk = null; CK.closeOverlay(); CK.refresh();
    }
  });
  document.addEventListener('change', e => { if (e.target.id === 'wkn') store.set('wkn', +e.target.value); });

  window.pageStats = pageStats;
})();
