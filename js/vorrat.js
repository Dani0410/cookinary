/* Cookinary – „Was koche ich?“
   Du hakst an, was du zuhause hast; die Seite zeigt, welche Rezepte sofort gehen
   und bei welchen nur ein, zwei Zutaten fehlen.
   Gespeichert unter „vorrat“ (wird synchronisiert): { have: [Schlüssel], basics: true } */
(function () {
  'use strict';
  const { $, $$, esc, store, ic, mini, ingKey, ingParts, allRecipes, toast, addToShop, fmtTime } = window.CK;
  // Wasser hat man immer, „Belag nach Wunsch“ zählt nicht
  const ALWAYS = k => /wasser$/.test(k) && !/(kokos|rosen|orangenblüten)wasser/.test(k) || /nach wunsch|nach belieben/.test(k);
  const BASICS = ['salz', 'pfeffer', 'öl', 'olivenöl', 'zucker'];
  const CATS = { gemuese: 'Obst & Gemüse', fleisch: 'Fleisch & Fisch', milch: 'Milch & Eier', vorrat: 'Vorrat', gewuerz: 'Gewürze', brot: 'Brot & Backen', sonst: 'Sonstiges' };
  let q = '';
  // KI-Antworten „Geht's ohne?“ – nur für diese Sitzung, Schlüssel: Rezept-ID + fehlende Zutaten
  const ai = {};
  const aiKey = x => x.r.id + '|' + x.missing.map(m => m.k).sort().join(',');
  const RAT = { weglassen: ['Weglassen', 'ok'], ersetzen: ['Ersetzen', 'swap'], noetig: ['Wichtig', 'no'] };
  function aiBlock(x) {
    const a = ai[aiKey(x)];
    if (!a) return window.CKAI && CKAI.ready() ? '<button class="btn small vaibtn" data-vr="ai" data-id="' + esc(x.r.id) + '">' + ic('sparkles') + 'KI: Geht\'s ohne?</button>' : '';
    if (a.busy) return '<div class="vai"><p class="vai-wait">' + ic('sparkles') + 'Gemini überlegt …</p></div>';
    if (a.err) return '<div class="vai"><p class="swaperr">' + ic('info') + esc(a.err) + '</p><button class="btn small" data-vr="ai" data-id="' + esc(x.r.id) + '">Nochmal versuchen</button></div>';
    return '<div class="vai ' + (a.ok ? 'good' : 'bad') + '"><div class="vai-head">' + ic('sparkles') + '<b>' + esc(a.fazit) + '</b></div>' +
      a.items.map(i => { const R = RAT[i.rat] || RAT.ersetzen; return '<div class="vai-it"><span class="vai-tag ' + R[1] + '">' + R[0] + '</span><div><b>' + esc(i.n) + '</b>' +
        (i.ersatz ? ' → ' + esc(i.ersatz) + (i.daheim ? ' <em class="vai-home">hast du</em>' : '') : '') + (i.tipp ? '<small>' + esc(i.tipp) + '</small>' : '') + '</div></div>'; }).join('') +
      '<button class="vai-x" data-vr="aiclear" data-id="' + esc(x.r.id) + '" aria-label="KI-Antwort ausblenden">×</button></div>';
  }
  async function askAI(x, v, cat) {
    const k = aiKey(x), r = x.r;
    ai[k] = { busy: true }; render();
    const have = v.have.map(h => nameOf(cat, v, h)).concat(v.basics ? ['Salz', 'Pfeffer', 'Öl', 'Zucker'] : []);
    try {
      const res = await CKAI.json('Du bist ein erfahrener Koch und hilfst beim Kochen mit dem, was zuhause ist. Antworte auf Deutsch (Österreich) und NUR mit JSON: ' +
        '{"ok": true/false (lässt sich das Gericht ohne Einkaufen gut kochen?), "fazit": "ein kurzer Satz, höchstens 14 Wörter", ' +
        '"items": [{"n": "fehlende Zutat", "rat": "weglassen" | "ersetzen" | "noetig", "ersatz": "Ersatz oder leer", "daheim": true/false (ist der Ersatz im Vorrat?), "tipp": "kurz, höchstens 16 Wörter, ggf. mit Menge"}]}. ' +
        'Für jede fehlende Zutat genau ein Eintrag. Bevorzuge Ersatz aus dem Vorrat. „noetig“ nur, wenn das Gericht ohne die Zutat wirklich nicht funktioniert. Ehrlich bleiben, nichts schönreden.',
        'Rezept: ' + r.title + ' (' + r.kind + ', ' + r.serves + ' Portionen)\nZutaten: ' + r.groups.flatMap(g => g.items.map(i => [i.q, i.u, i.n].filter(y => y != null && y !== '').join(' '))).join(', ') +
        '\nKurz zur Zubereitung: ' + r.steps.map(st => st.t).join(' → ') +
        '\nEs fehlt: ' + x.missing.map(m => m.n).join(', ') + '\nIm Vorrat: ' + (have.join(', ') || 'nichts angegeben'));
      const items = (res && Array.isArray(res.items) ? res.items : []).filter(i => i && i.n).map(i => ({ n: String(i.n), rat: RAT[i.rat] ? i.rat : 'ersetzen', ersatz: i.ersatz ? String(i.ersatz) : '', daheim: !!i.daheim, tipp: i.tipp ? String(i.tipp) : '' }));
      if (!items.length) throw new Error('Keine brauchbare Antwort erhalten.');
      ai[k] = { ok: !!res.ok, fazit: String(res.fazit || (res.ok ? 'Geht auch ohne.' : 'Besser einkaufen.')), items };
    } catch (e) { ai[k] = { err: e.message || String(e) }; }
    if ($('#vresults')) render();
  }


  // Anzeigename ohne „frisch“, „getrocknet“ …
  const clean = n => n.replace(/(^|\s)(frische?[sn]?|getrocknete?[sn]?|gemahlene?[sn]?|ganze?|gehackte?|trockene[rn]?|heißes|kaltes|lauwarmes|zimmerwarme?)(?=\s|$)/gi, ' ').replace(/\s+/g, ' ').trim().replace(/^./, c => c.toUpperCase());
  const get = () => Object.assign({ have: [], basics: true, names: {}, exp: {} }, store.get('vorrat', {}));
  // Ablaufdaten: Tage bis zum Datum (0 = heute, negativ = abgelaufen)
  const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const daysTo = iso => Math.round((new Date(iso + 'T00:00:00') - today0()) / 864e5);
  const isoIn = n => { const d = today0(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const dLabel = n => n < 0 ? 'abgelaufen' : n === 0 ? 'heute' : n === 1 ? 'morgen' : n < 7 ? 'in ' + n + ' Tagen' : n < 14 ? 'in 1 Woche' : 'in ' + Math.round(n / 7) + ' Wochen';
  const dCls = n => n <= 1 ? 'red' : n <= 3 ? 'amber' : 'ok';
  function soonList(v, days) { return v.have.filter(k => v.exp && v.exp[k] && daysTo(v.exp[k]) <= days).sort((a, b) => v.exp[a].localeCompare(v.exp[b])); }
  const put = v => store.set('vorrat', v);

  // Alle Zutaten aus allen Rezepten, zusammengefasst nach Schlüssel
  function catalog() {
    const map = {};
    allRecipes().forEach(r => r.groups.forEach(g => g.items.forEach(it => ingParts(it.n).forEach(p => p.forEach(a => {
      if (ALWAYS(a.k)) return;
      const nm = a.k === 'koriander gemahlen' ? 'Koriander gemahlen' : clean(a.n) || a.n, e = map[a.k] || (map[a.k] = { k: a.k, n: nm, cat: it.cat, rs: new Set() });
      if (nm.length < e.n.length) e.n = nm;
      e.rs.add(r.id);
    })))));
    // Mehrzahl auf Einzahl legen („zwiebeln“ -> „zwiebel“, „karotten“ -> „karotte“)
    const alias = {};
    Object.keys(map).forEach(k => {
      // Weizenmehle zählen als „Mehl“ (Reis-/Roggenmehl usw. bleiben eigen)
      if (k !== 'mehl' && /weizenmehl|caputo|pizzamehl|tipo 00/.test(k)) { if (!map.mehl) map.mehl = { k: 'mehl', n: 'Mehl', cat: 'brot', rs: new Set() }; map.mehl.rs = new Set([...map.mehl.rs, ...map[k].rs]); alias[k] = 'mehl'; delete map[k]; return; }
      // Varianten auf die Grundzutat legen („paprikapulver edelsüß“ -> „paprikapulver“), gemahlener Koriander bleibt eigen
      const base = k === 'koriander gemahlen' ? null : Object.keys(map).find(x => x !== k && k.startsWith(x + ' '));
      const s = base || [k.replace(/n$/, ''), k.replace(/en$/, ''), k.replace(/s$/, '')].find(x => x !== k && map[x]);
      if (s) { map[s].rs = new Set([...map[s].rs, ...map[k].rs]); alias[k] = s; delete map[k]; }
    });
    return { map, canon: k => { let n = 0; while (alias[k] && n++ < 5) k = alias[k]; return k; } };
  }

  const nameOf = (cat, v, k) => (cat.map[k] && cat.map[k].n) || (v.names && v.names[k]) || k.replace(/^./, c => c.toUpperCase());
  // Freie Einträge („Feta, Zitronen“) in den Vorrat legen; gibt die Anzahl neuer Einträge zurück
  function addNames(names, cat, v) {
    let n = 0;
    names.forEach(x => ingParts(x).forEach(p => p.forEach(a => {
      const k = cat.canon(a.k); if (!k || ALWAYS(k)) return;
      if (!cat.map[k]) v.names[k] = clean(a.n) || a.n;
      if (!v.have.includes(k)) { v.have.push(k); n++; }
    })));
    return n;
  }
  function mine(cat, v) {
    if (!v.have.length) return '';
    const xs = v.have.map(k => ({ k, n: nameOf(cat, v, k) })).sort((a, b) => a.n.localeCompare(b.n, 'de'));
    const ex = v.exp || {};
    xs.sort((a, b) => (ex[a.k] ? 0 : 1) - (ex[b.k] ? 0 : 1) || (ex[a.k] || '').localeCompare(ex[b.k] || '') || a.n.localeCompare(b.n, 'de'));
    return '<div class="vmine"><h4>Mein Vorrat <em>' + xs.length + '</em><small>Tippe auf eine Zutat für ein Ablaufdatum, auf ×, wenn sie leer ist.</small></h4><div class="vchips">' +
      xs.map(x => { const d = ex[x.k] ? daysTo(ex[x.k]) : null; return '<span class="vchip on mine' + (d != null ? ' exp ' + dCls(d) : '') + '"><button class="vexpb" data-vr="exp" data-k="' + esc(x.k) + '" title="Ablaufdatum">' + esc(x.n) + (d != null ? '<i>' + ic('clock') + dLabel(d) + '</i>' : '') + '</button><button data-vr="toggle" data-k="' + esc(x.k) + '" aria-label="' + esc(x.n) + ' aus dem Vorrat nehmen" title="Nicht mehr da">×</button></span>'; }).join('') + '</div></div>';
  }

  function evaluate(cat, v) {
    const have = new Set(v.have);
    const ok = k => { k = cat.canon(k); return ALWAYS(k) || have.has(k) || (v.basics && BASICS.includes(k)); };
    return allRecipes().map(r => {
      const missing = [], seen = new Set(), keys = new Set();
      let total = 0;
      r.groups.forEach(g => g.items.forEach(it => ingParts(it.n).forEach(p => {
        if (p.every(a => ALWAYS(a.k))) return;
        const key = p.map(a => cat.canon(a.k)).join('|'); p.forEach(a => keys.add(cat.canon(a.k)));
        if (seen.has(key)) return; seen.add(key); total++;
        if (!p.some(a => ok(a.k))) missing.push({ n: p.map(a => clean(a.n) || a.n).join(' oder '), it, k: cat.canon(p[0].k) });
      })));
      return { r, missing, total, keys };
    }).filter(x => x.total).sort((a, b) => a.missing.length - b.missing.length || b.total - a.total || a.r.title.localeCompare(b.r.title, 'de'));
  }

  function resultRow(x) {
    const r = x.r;
    return '<div class="vres' + (x.missing.length ? '' : ' ready') + '">' +
      '<a class="vres-main" href="#/r/' + encodeURIComponent(r.id) + '">' + mini(r, 'big') + '<span><b>' + esc(r.title) + '</b><small>' + fmtTime(r.time) + ' · ' + esc(r.kind) + ' · ' + (x.total - x.missing.length) + ' von ' + x.total + ' Zutaten da</small></span></a>' +
      (x.missing.length ? '<div class="vmiss"><small>Es fehlt</small>' + x.missing.map(m => '<button class="vchip miss" data-vr="have" data-k="' + esc(m.k) + '" title="Hab ich doch">' + esc(m.n) + '</button>').join('') +
        '<span class="vbtns">' + (ai[aiKey(x)] ? '' : aiBlock(x)) + '<button class="btn small" data-vr="shop" data-id="' + esc(r.id) + '">' + ic('cart') + 'Auf die Einkaufsliste</button></span></div>' + (ai[aiKey(x)] ? aiBlock(x) : '')
        : '<a class="btn main small" href="#/koch/' + encodeURIComponent(r.id) + '">' + ic('play') + 'Kochen</a>') + '</div>';
  }

  function results(cat, v) {
    const all = evaluate(cat, v);
    const ready = all.filter(x => !x.missing.length), near = all.filter(x => x.missing.length && x.missing.length <= 2), far = all.filter(x => x.missing.length > 2);
    const soon = soonList(v, 3);
    let s = '';
    if (soon.length) {
      const use = all.filter(x => soon.some(k => x.keys.has(k))).sort((a, b) => a.missing.length - b.missing.length || soon.filter(k => b.keys.has(k)).length - soon.filter(k => a.keys.has(k)).length).slice(0, 3);
      s += '<div class="vsoon"><h3>' + ic('clock') + 'Bald verbrauchen</h3><div class="vchips">' + soon.map(k => { const d = daysTo(v.exp[k]); return '<span class="vchip exp ' + dCls(d) + '">' + esc(nameOf(cat, v, k)) + '<i>' + dLabel(d) + '</i></span>'; }).join('') + '</div>' +
        (use.length ? '<small>Damit kannst du das verwerten:</small>' + use.map(resultRow).join('') : '<small>Keins deiner Rezepte passt gerade – frag im Chat nach einer Idee.</small>') + '</div>';
    }
    s += '<div class="vsum"><div><b>' + ready.length + '</b><span>sofort kochbar</span></div><div><b>' + near.length + '</b><span>fehlt 1–2 Zutaten</span></div></div>';
    if (!v.have.length) s += '<div class="note" style="margin-top:14px">Hake unten an, was du zuhause hast – dann siehst du hier, was du daraus kochen kannst.</div>';
    if (ready.length) s += '<h3 class="vh">Sofort kochbar</h3>' + ready.map(resultRow).join('');
    if (near.length) s += '<h3 class="vh">Fehlt nur wenig</h3>' + (window.CKAI && !CKAI.ready() ? '<p class="sidenote vaihint">' + ic('sparkles') + 'Tipp: Mit einem Gemini-Schlüssel (unter <a class="term" href="#/erstellen">Rezepte erstellen</a>) prüft die KI, ob es auch ohne die fehlenden Zutaten geht oder was du stattdessen nehmen kannst.</p>' : '') + near.map(resultRow).join('');
    if (far.length && v.have.length) s += '<details class="vfar"><summary>' + far.length + ' weitere Rezepte, bei denen mehr fehlt</summary>' + far.map(resultRow).join('') + '</details>';
    return s;
  }

  function picker(cat, v) {
    const have = new Set(v.have), w = q.trim().toLowerCase();
    const list = Object.values(cat.map).filter(e => !(v.basics && BASICS.includes(e.k)) && (!w || e.n.toLowerCase().includes(w) || e.k.includes(w)));
    const exact = w && list.some(e => e.n.toLowerCase() === w || e.k === cat.canon(ingKey(w)));
    const addBtn = w && !exact ? '<button class="btn small vaddq" data-vr="addq">' + ic('plus') + '„' + esc(q.trim()) + '“ zum Vorrat hinzufügen</button>' : '';
    if (!list.length) return addBtn || '<p class="sidenote">Keine Zutat gefunden.</p>';
    return Object.keys(CATS).filter(c => list.some(e => (CATS[e.cat] ? e.cat : 'sonst') === c)).map(c => {
      const xs = list.filter(e => (CATS[e.cat] ? e.cat : 'sonst') === c).sort((a, b) => a.n.localeCompare(b.n, 'de'));
      return '<div class="vcat"><h4>' + esc(CATS[c]) + ' <em>' + xs.filter(e => have.has(e.k)).length + '/' + xs.length + '</em></h4><div class="vchips">' +
        xs.map(e => '<button class="vchip' + (have.has(e.k) ? ' on' : '') + '" data-vr="toggle" data-k="' + esc(e.k) + '" aria-pressed="' + have.has(e.k) + '" title="In ' + e.rs.size + ' Rezept' + (e.rs.size === 1 ? '' : 'en') + '">' + esc(e.n) + '</button>').join('') + '</div></div>';
    }).join('') + addBtn;
  }

  function render(keepFocus) {
    const cat = catalog(), v = get();
    $('#vresults').innerHTML = results(cat, v);
    $('#vpicker').innerHTML = picker(cat, v);
    $('#vmine').innerHTML = mine(cat, v);
    $('.vwrap').classList.toggle('vnone', !v.have.length);
    $('#vcount').textContent = v.have.length ? v.have.length + ' im Vorrat' : '';
  }

  function expDialog(k) {
    const v = get(), cat = catalog(), cur = v.exp && v.exp[k];
    CK.openOverlay('<div class="modal small"><div class="mhead"><div><span class="eyebrow">Ablaufdatum</span><h2>' + esc(nameOf(cat, v, k)) + '</h2></div><button class="iconbtn flat" data-act="close" aria-label="Schließen">' + ic('x') + '</button></div>' +
      '<p class="sidenote">Wann läuft es ab? Cookinary erinnert dich und schlägt passende Rezepte vor.</p>' +
      '<div class="vexpq">' + [[0, 'Heute'], [1, 'Morgen'], [3, 'In 3 Tagen'], [7, 'In 1 Woche'], [14, 'In 2 Wochen'], [30, 'In 1 Monat']].map(([d, l]) => '<button class="btn small" data-vr="expset" data-k="' + esc(k) + '" data-d="' + d + '">' + l + '</button>').join('') + '</div>' +
      '<div class="vexpp"><input type="date" id="vexpd" value="' + (cur || '') + '" min="' + isoIn(-30) + '"><button class="btn main small" data-vr="expset" data-k="' + esc(k) + '" data-d="pick">Übernehmen</button></div>' +
      (cur ? '<button class="linkbtn" data-vr="expset" data-k="' + esc(k) + '" data-d="none">Datum entfernen</button>' : '') + '</div>');
  }

  window.CKVORRAT = {
    list() { const v = get(), cat = catalog(); return v.have.map(k => nameOf(cat, v, k)); },
    // Für den Wochenvorschlag: wie viel fehlt je Rezept, nutzt es bald Ablaufendes?
    match() { const cat = catalog(), v = get(), soon = soonList(v, 5), o = {}; evaluate(cat, v).forEach(x => { o[x.r.id] = { missing: x.missing.length, soon: soon.some(k => x.keys.has(k)) }; }); return o; },
    // Für die Startseite: was bald abläuft
    soon(days) { const v = get(), cat = catalog(); return soonList(v, days == null ? 2 : days).map(k => ({ k, n: nameOf(cat, v, k), d: daysTo(v.exp[k]), label: dLabel(daysTo(v.exp[k])) })); },
    // Für die Einkaufsliste: hast du diese Zutat laut Vorrat schon?
    checker() {
      const cat = catalog(), v = get(), have = new Set(v.have);
      return n => { const ps = ingParts(n); return ps.length > 0 && ps.every(p => p.some(a => { const k = cat.canon(a.k); return have.has(k) || (v.basics && BASICS.includes(k)); })); };
    },
    always(n) { return ingParts(n).every(p => p.some(a => ALWAYS(a.k))); },
    // Beim Abhaken im Einkauf: gibt die neu gemerkten Schlüssel zurück
    add(names) { const cat = catalog(), v = get(), before = v.have.slice(); addNames(names, cat, v); put(v); return v.have.filter(k => !before.includes(k)); },
    remove(keys) { const v = get(); v.have = v.have.filter(k => !keys.includes(k)); keys.forEach(k => { if (v.exp) delete v.exp[k]; }); put(v); },
    // Nach dem Kochen: Zutaten des Rezepts, die im Vorrat stehen
    usedBox(r) {
      const cat = catalog(), v = get(), ks = [];
      r.groups.forEach(g => g.items.forEach(it => ingParts(it.n).forEach(p => p.forEach(a => { const k = cat.canon(a.k); if (v.have.includes(k) && !ks.includes(k)) ks.push(k); }))));
      if (!ks.length) return '';
      return '<div class="vused"><b>Ist etwas aufgebraucht?</b><small>Tippe an, was jetzt leer ist – es kommt aus deinem Vorrat.</small><div class="vchips">' +
        ks.map(k => '<button class="vchip" data-vr="used" data-k="' + esc(k) + '">' + esc(nameOf(cat, v, k)) + '</button>').join('') + '</div><button class="btn small" data-vr="useddone" disabled>' + ic('check') + 'Aus dem Vorrat nehmen</button></div>';
    }
  };

  window.pageVorrat = function (app) {
    const v = get();
    app.innerHTML = '<span class="eyebrow">Vorrat</span><h1>Was koche ich heute?</h1><p class="lead">Hake an, was du zuhause hast – Cookinary merkt es sich. Du siehst, welche deiner Rezepte sofort gehen und wo nur ein, zwei Dinge fehlen. Was du im Einkauf abhakst, kommt automatisch dazu.</p>' +
      '<div class="vwrap"><section class="vcol"><div id="vresults"></div></section>' +
      '<section class="vcol vpick"><div class="vpickhead"><h2>Was du da hast <small id="vcount"></small></h2>' +
      '<form id="vqform" autocomplete="off"><input id="vq" type="search" placeholder="Suchen oder hinzufügen …" value="' + esc(q) + '" enterkeyhint="done"></form>' +
      '<label class="vbasic"><input type="checkbox" id="vbasics"' + (v.basics ? ' checked' : '') + '><span>Salz, Pfeffer, Öl und Zucker hab ich immer</span></label>' +
      '<div class="btns"><button class="btn small" data-vr="fromshop" title="Abgehakte Einträge der Einkaufsliste übernehmen">' + ic('cart') + 'Vom Einkauf übernehmen</button><button class="btn small" data-vr="clear">Alles abwählen</button></div></div>' +
      '<div id="vmine"></div><div id="vpicker"></div></section></div>';
    render();
  };

  document.addEventListener('input', e => {
    if (e.target.id === 'vq') { q = e.target.value; $('#vpicker').innerHTML = picker(catalog(), get()); }
  });
  document.addEventListener('submit', e => {
    if (e.target.id !== 'vqform') return;
    e.preventDefault();
    const w = q.trim(); if (!w) return;
    const cat = catalog(), v = get(), hit = Object.values(cat.map).filter(x => x.n.toLowerCase().includes(w.toLowerCase()) || x.k.includes(w.toLowerCase()));
    // Genau ein Treffer im Katalog -> den nehmen, sonst als eigenen Eintrag speichern
    if (hit.length === 1) { if (!v.have.includes(hit[0].k)) v.have.push(hit[0].k); }
    else addNames([w], cat, v);
    put(v); q = ''; $('#vq').value = ''; render(); toast('Im Vorrat: ' + (hit.length === 1 ? hit[0].n : w), 'check');
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'vbasics') { const v = get(); v.basics = e.target.checked; put(v); render(); }
  });
  document.addEventListener('click', async e => {
    const el = e.target.closest('[data-vr]'); if (!el) return;
    const v = get(), act = el.dataset.vr;
    if (act === 'toggle' || act === 'have') {
      const k = el.dataset.k, i = v.have.indexOf(k);
      if (act === 'have' || i < 0) { if (i < 0) v.have.push(k); if (act === 'have') toast('Als vorhanden markiert', 'check'); }
      else { v.have.splice(i, 1); if (v.exp) delete v.exp[k]; }
      put(v); render();
    }
    if (act === 'exp') { expDialog(el.dataset.k); return; }
    if (act === 'expset') {
      const k = el.dataset.k, val = el.dataset.d === 'pick' ? ($('#vexpd') || {}).value : el.dataset.d === 'none' ? '' : isoIn(+el.dataset.d);
      if (el.dataset.d === 'pick' && !val) return;
      v.exp = v.exp || {}; if (val) v.exp[k] = val; else delete v.exp[k];
      put(v); CK.closeOverlay(); if ($('#vresults')) render(); else CK.refresh();
      if (val) toast(nameOf(catalog(), v, k) + ': läuft ' + dLabel(daysTo(val)) + ' ab', 'clock');
      return;
    }
    if (act === 'addq') { const f = $('#vqform'); if (f) f.requestSubmit(); return; }
    if (act === 'used') { el.classList.toggle('on'); const b = $('[data-vr="useddone"]'); if (b) b.disabled = !$$('.vused .vchip.on').length; return; }
    if (act === 'useddone') {
      const ks = $$('.vused .vchip.on').map(b => b.dataset.k); if (!ks.length) return;
      v.have = v.have.filter(k => !ks.includes(k)); ks.forEach(k => { if (v.exp) delete v.exp[k]; }); put(v);
      const box = $('.vused'); if (box) box.innerHTML = '<p class="vused-ok">' + ic('check') + ks.length + ' Zutat' + (ks.length === 1 ? '' : 'en') + ' aus dem Vorrat genommen.</p>';
      return;
    }
    if (act === 'clear') { if (!v.have.length) return; if (!(await CK.ask('Den ganzen Vorrat leeren?', { ok: 'Leeren' }))) return; v.have = []; v.names = {}; put(v); render(); }
    if (act === 'fromshop') {
      const cat = catalog(), done = store.get('shop', []).filter(x => x.done);
      let n = 0;
      n = addNames(done.map(x => x.n), cat, v);
      put(v); render();
      toast(n ? n + ' Zutat' + (n === 1 ? '' : 'en') + ' übernommen' : 'Keine passenden abgehakten Einträge auf der Einkaufsliste', n ? 'check' : 'info');
    }
    if (act === 'ai') {
      const cat = catalog(), x = evaluate(cat, v).find(y => y.r.id === el.dataset.id); if (!x || !x.missing.length) return;
      askAI(x, v, cat);
    }
    if (act === 'aiclear') { Object.keys(ai).forEach(k => { if (k.startsWith(el.dataset.id + '|')) delete ai[k]; }); render(); }
    if (act === 'shop') {
      const x = evaluate(catalog(), v).find(y => y.r.id === el.dataset.id); if (!x) return;
      addToShop(x.missing.map(m => ({ n: m.it.n.includes('&') ? m.n : m.it.n, q: m.it.n.includes('&') ? null : m.it.q, u: m.it.n.includes('&') ? '' : m.it.u, cat: m.it.cat })), x.r.title);
      toast(x.missing.length + ' Zutat' + (x.missing.length === 1 ? '' : 'en') + ' auf die Einkaufsliste', 'cart');
    }
  });
})();
