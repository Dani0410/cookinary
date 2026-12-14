/* Cookinary – Zusammen kochen: mehrere Rezepte zu einem gemeinsamen Ablauf, damit alles gleichzeitig fertig ist */
(function () {
  const { $, $$, esc, ic, store, toast, allRecipes, getR, fmtQ } = window.CK;
  const COLS = ['#10b981', '#3b82f6', '#f59e0b', '#ec4899'];
  const sel = { ids: [], n: 2, plan: null, busy: false, q: '' };

  const plain = t => String(t || '').replace(/\{\{([^}]*)\}\}/g, '$1');
  const short = t => { const s = String(t || '').replace(/\s*\(.*?\)\s*/g, ' ').trim(); return s.length > 22 ? s.split(/\s+/).slice(0, 2).join(' ') : s; };
  const stepMin = s => Math.max(1, Math.round(+s.min || 0)) || 0;
  const dur = s => stepMin(s) || 4; // Schritte ohne Zeitangabe: ca. 4 Minuten Arbeit

  // Ohne KI: rückwärts rechnen – das längste Rezept beginnt zuerst, alle enden gleichzeitig
  function simplePlan(rs) {
    const tot = rs.map(r => r.steps.reduce((a, s) => a + dur(s), 0)), max = Math.max(...tot);
    const out = [];
    rs.forEach((r, ri) => { let at = max - tot[ri]; r.steps.forEach((s, si) => { out.push({ r: ri, s: si, at }); at += dur(s); }); });
    out.sort((a, b) => a.at - b.at || a.r - b.r || a.s - b.s);
    return { total: max, steps: out, ai: false };
  }

  async function aiPlan(rs) {
    const desc = rs.map((r, ri) => 'Rezept ' + ri + ': ' + r.title + '\n' + r.steps.map((s, si) => '  Schritt ' + si + ': ' + s.t + ' – ' + plain(s.d) + (s.min ? ' [' + s.min + ' Min]' : '')).join('\n')).join('\n\n');
    const j = await CKAI.json('Du bist ein erfahrener Koch und planst, wie man mehrere Rezepte gleichzeitig kocht, sodass alles zur selben Zeit fertig und warm ist. ' +
      'Nutze Wartezeiten (Köcheln, Backen, Gehen, Ziehen) für Arbeitsschritte der anderen Rezepte. Ein Mensch kann nicht zwei aktive Arbeiten gleichzeitig machen. ' +
      'Verwende ALLE Schritte jedes Rezepts genau einmal und in ihrer Reihenfolge innerhalb des Rezepts. ' +
      'Antworte nur als JSON: {"total": Gesamtminuten, "steps": [{"r": Rezeptnummer, "s": Schrittnummer, "at": Startminute ab Beginn, "note": "kurzer Hinweis zum Zusammenspiel, z. B. Währenddessen köchelt die Sauce, oder leer"}]}',
      desc, { max: 3000 });
    const got = Array.isArray(j && j.steps) ? j.steps : [];
    const seen = new Set(), steps = [];
    got.forEach(x => { const r = +x.r, s = +x.s; if (rs[r] && rs[r].steps[s] && !seen.has(r + '-' + s)) { seen.add(r + '-' + s); steps.push({ r, s, at: Math.max(0, Math.round(+x.at || 0)), note: String(x.note || '').trim() }); } });
    // Reihenfolge innerhalb jedes Rezepts sicherstellen und Fehlendes ergänzen
    rs.forEach((r, ri) => r.steps.forEach((s, si) => { if (!seen.has(ri + '-' + si)) { const prev = steps.filter(x => x.r === ri && x.s < si).pop(); steps.push({ r: ri, s: si, at: prev ? prev.at + dur(r.steps[prev.s]) : 0, note: '' }); } }));
    steps.sort((a, b) => a.at - b.at || a.r - b.r || a.s - b.s);
    rs.forEach((r, ri) => { const mine = steps.filter(x => x.r === ri); const order = mine.map(x => x.s).slice().sort((a, b) => a - b); mine.forEach((x, k) => { x.s = order[k]; }); });
    if (steps.length < 2) throw new Error('Kein brauchbarer Ablauf');
    return { total: Math.max(+j.total || 0, ...steps.map(x => x.at + dur(rs[x.r].steps[x.s]))), steps, ai: true };
  }

  // Den Ablauf als „Rezept“ speichern – so funktionieren Kochmodus, Vorlesen und KI-Koch wie gewohnt
  function buildMix(rs, plan) {
    const n = sel.n;
    const groups = [];
    rs.forEach((r, ri) => {
      const f = n / (r.serves || n);
      r.groups.forEach(g => groups.push({ name: (r.emoji || '') + ' ' + short(r.title) + (r.groups.length > 1 ? ' – ' + g.name : ''), items: g.items.map(it => Object.assign({}, it, { q: it.q == null ? null : Math.round(it.q * f * 100) / 100 })) }));
    });
    const fmtAt = m => m < 60 ? 'Minute ' + m : Math.floor(m / 60) + ' Std ' + (m % 60 ? m % 60 + ' Min' : '');
    const steps = plan.steps.map(x => {
      const r = rs[x.r], s = r.steps[x.s];
      return { t: (r.emoji || '•') + ' ' + short(r.title) + ': ' + s.t, d: (x.note ? x.note.replace(/[.\s]*$/, '. ') : '') + s.d, min: s.min || undefined, at: x.at, r: x.r };
    });
    const mix = {
      id: 'mix', title: rs.map(r => short(r.title)).join(' + '), emoji: '🍽️', kind: 'Menü', serves: n, time: plan.total,
      desc: 'Zusammen gekocht: ' + rs.map(r => r.title).join(', ') + '. Alles ist nach etwa ' + plan.total + ' Minuten gleichzeitig fertig.',
      groups, steps, tips: [], swaps: [], techs: [], parts: rs.map(r => r.id), ai: plan.ai, created: Date.now(), fmt: steps.map(s => fmtAt(s.at))
    };
    store.set('mixplan', mix);
    return mix;
  }

  /* ---------- Seite ---------- */
  function page(app, q) {
    if (q && q.ids && q.ids !== sel.from) { sel.from = q.ids; sel.ids = String(q.ids).split(',').filter(id => getR(id) && id !== 'mix').slice(0, 4); sel.plan = null; }
    if (!q || !q.ids) sel.from = '';
    const all = allRecipes().filter(r => r.steps && r.steps.length);
    const mix = store.get('mixplan', null);
    const chosen = sel.ids.map(getR).filter(Boolean);
    const term = sel.q.toLowerCase();
    let s = '<span class="eyebrow">Kochen</span><h1>Zusammen kochen</h1><p class="lead">Wähle 2 bis 4 Gerichte, z. B. Hauptspeise und Beilagen. Cookinary plant den Ablauf so, dass alles gleichzeitig fertig ist – und der KI-Koch führt dich durch.</p>';
    if (mix && !sel.ids.length) s += '<div class="lpanel mixlast"><span>' + ic('clock') + 'Zuletzt geplant: <b>' + esc(mix.title) + '</b></span><div class="btns"><a class="btn main small" href="#/koch/mix">' + ic('play') + 'Weiterkochen</a><button class="btn small" data-px="redo">Neu planen</button></div></div>';
    s += '<div class="mixsel">' + (chosen.length ? chosen.map((r, i) => '<span class="mixchip" style="--c:' + COLS[i] + '">' + esc(r.emoji || '') + ' ' + esc(r.title) + '<button data-px="rm" data-id="' + esc(r.id) + '" aria-label="Entfernen">×</button></span>').join('') : '<span class="sidenote">Noch nichts ausgewählt.</span>') + '</div>';
    s += '<div class="mixrow"><label class="mixn">Portionen <button data-px="n" data-d="-1" aria-label="Weniger">−</button><b>' + sel.n + '</b><button data-px="n" data-d="1" aria-label="Mehr">+</button></label>' +
      '<button class="btn main" data-px="plan"' + (chosen.length < 2 || sel.busy ? ' disabled' : '') + '>' + ic('sparkles') + (sel.busy ? 'Plane …' : 'Ablauf planen') + '</button></div>';
    if (sel.plan) s += timeline(chosen, sel.plan);
    s += '<div class="sec"><h2>Gerichte auswählen</h2></div><input class="mixsearch" id="mixq" placeholder="Rezept suchen …" value="' + esc(sel.q) + '" autocomplete="off">' +
      '<div class="mixlist">' + all.filter(r => !term || r.title.toLowerCase().includes(term)).map(r => {
        const on = sel.ids.includes(r.id), tot = r.steps.reduce((a, x) => a + (+x.min || 0), 0);
        return '<button class="mixitem' + (on ? ' on' : '') + '" data-px="tog" data-id="' + esc(r.id) + '"' + (!on && sel.ids.length >= 4 ? ' disabled' : '') + '><span class="mixemo">' + esc(r.emoji || '🍽️') + '</span><span><b>' + esc(r.title) + '</b><small>' + esc(r.kind || '') + (r.time ? ' · ' + r.time + ' Min' : tot ? ' · ca. ' + tot + ' Min' : '') + '</small></span><i>' + (on ? ic('check') : ic('plus')) + '</i></button>';
      }).join('') + '</div>';
    app.innerHTML = s;
  }
  function timeline(rs, plan) {
    return '<div class="lpanel mixplan"><div class="mixhead"><div><span class="tp-l">' + (plan.ai ? 'Von der KI geplant' : 'Einfach geplant') + '</span><h3>Alles fertig nach ca. ' + plan.total + ' Min</h3></div><a class="btn main" href="#/koch/mix" data-px="go">' + ic('play') + 'Kochen starten</a></div>' +
      '<div class="mixlegend">' + rs.map((r, i) => '<span style="--c:' + COLS[i] + '"><i></i>' + esc(r.title) + '</span>').join('') + '</div>' +
      '<ol class="mixtl">' + plan.steps.map(x => { const st = rs[x.r].steps[x.s]; return '<li style="--c:' + COLS[x.r] + '"><span class="mixat">' + x.at + '′</span><div><b>' + esc(st.t) + '</b>' + (x.note ? '<small>' + esc(x.note) + '</small>' : '') + '</div>' + (st.min ? '<em>' + st.min + ' Min</em>' : '') + '</li>'; }).join('') + '</ol>' +
      (plan.ai ? '' : '<p class="sidenote">Tipp: Mit KI-Schlüssel nutzt Cookinary auch Wartezeiten geschickt aus.</p>') + '</div>';
  }
  async function makePlan() {
    const rs = sel.ids.map(getR).filter(Boolean);
    if (rs.length < 2) return;
    if (window.CKAI && CKAI.ready()) {
      sel.busy = true; CK.refresh();
      try { sel.plan = await aiPlan(rs); }
      catch (e) { toast('KI-Planung ging nicht (' + e.message + ') – einfach geplant', 'info'); sel.plan = simplePlan(rs); }
      sel.busy = false;
    } else sel.plan = simplePlan(rs);
    buildMix(rs, sel.plan);
    CK.refresh();
    setTimeout(() => { const p = $('.mixplan'); if (p) p.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80);
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-px]'); if (!b) return;
    const a = b.dataset.px;
    if (a === 'go') { sel.ids = []; sel.plan = null; store.set('portions', Object.assign(store.get('portions', {}), { mix: sel.n })); return; }
    e.preventDefault();
    if (a === 'tog') { const id = b.dataset.id; sel.ids = sel.ids.includes(id) ? sel.ids.filter(x => x !== id) : sel.ids.concat(id).slice(0, 4); sel.plan = null; CK.refresh(); }
    else if (a === 'rm') { sel.ids = sel.ids.filter(x => x !== b.dataset.id); sel.plan = null; CK.refresh(); }
    else if (a === 'n') { sel.n = Math.max(1, Math.min(20, sel.n + +b.dataset.d)); if (sel.plan) buildMix(sel.ids.map(getR).filter(Boolean), sel.plan); CK.refresh(); }
    else if (a === 'plan') makePlan();
    else if (a === 'redo') { const m = store.get('mixplan', null); sel.ids = m && m.parts ? m.parts.filter(getR) : []; sel.plan = null; CK.refresh(); }
  });
  document.addEventListener('input', e => {
    if (e.target.id !== 'mixq') return;
    sel.q = e.target.value; const pos = e.target.selectionStart;
    CK.refresh(); const i = $('#mixq'); if (i) { i.focus(); i.setSelectionRange(pos, pos); }
  });

  window.pageParallel = page;
})();
