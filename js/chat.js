/* Cookinary – „Rezepte erstellen“: Chat mit Gemini oder Claude
   Der API-Schlüssel wird nur in diesem Browser gespeichert (localStorage) und direkt
   an Google bzw. Anthropic geschickt – an niemanden sonst. */
(function () {
  'use strict';
  const { $, $$, esc, store, ic, allRecipes, getR, saveUserRecipe, normalizeRecipe, toast, fmtQ, fmtTime, openOverlay } = window.CK;

  const PROVIDERS = {
    gemini: { name: 'Gemini', models: ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-4-hydrogen', 'gemini-flash-latest'], def: 'gemini-3.5-flash-lite',
      keyUrl: 'https://aistudio.google.com/apikey', keyHost: 'Google AI Studio',
      note: 'Gemini hat eine kostenlose Stufe mit Begrenzungen. In der kostenlosen Stufe darf Google deine Eingaben zur Verbesserung seiner Produkte verwenden.' },
    claude: { name: 'Claude', models: ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5'], def: 'claude-opus-5-5',
      keyUrl: 'https://console.anthropic.com/settings/keys', keyHost: 'Claude Console',
      note: 'Die Claude-API wird getrennt von deinem Claude-Abo über Guthaben in der Claude Console abgerechnet. Opus ist am stärksten, Sonnet günstiger, Haiku am günstigsten.' }
  };
  // Vorerst nur Gemini. Für Claude später ENABLED um 'claude' ergänzen.
  const ENABLED = ['gemini'];
  const cfg = () => {
    const c = Object.assign({ provider: 'gemini', model: { gemini: PROVIDERS.gemini.def, claude: PROVIDERS.claude.def } }, store.get('ai', {}));
    if (!ENABLED.includes(c.provider)) c.provider = ENABLED[0];
    // Alte, von Google abgeschaltete Modelle automatisch ersetzen
    if (!c.model.gemini || /^gemini-2\.5/.test(c.model.gemini)) c.model.gemini = PROVIDERS.gemini.def;
    return c;
  };
  const getKey = p => store.get('key_' + p, '');
  let busy = false, ctxId = '';

  const SCHEMA = '{"title":"","kind":"Hauptgericht","emoji":"🍝","desc":"","time":30,"serves":2,"level":"Leicht","heat":0,"tags":[""],"techs":[""],' +
    '"groups":[{"name":"Zutaten","items":[{"q":200,"u":"g","n":"Mehl","note":"","cat":"brot"}]}],"steps":[{"t":"Kurzer Titel","d":"Was zu tun ist","min":0}],"tips":[{"h":"","p":""}],"swaps":[{"h":"","p":""}]}';
  const RULES = () => 'Regeln für den JSON-Block: kind ist eines von ' + KINDS.join(', ') + '. level ist Leicht, Mittel oder Anspruchsvoll. heat ist die Schärfe von 0 bis 4. ' +
    'q ist eine Zahl oder null (bei „nach Geschmack“). cat ist eines von ' + Object.keys(SHOP_CATS).join(', ') + '. min ist die Minutenzahl für einen Timer oder 0. ' +
    'techs enthält nur passende Werte aus: ' + TECHS.map(t => t.id).join(', ') + '. Im Schritttext darfst du diese Techniken mit {{id}} markieren, z. B. {{anbraten}}. ' +
    'Schreibe die ganze Zubereitung in die Schritte, nicht in die Erklärung davor.\n' +
    'Der JSON-Block muss gültiges JSON sein: Dezimalzahlen immer mit Punkt (z. B. 0.5, nie 0,5), gerade Anführungszeichen, keine Kommentare, kein Komma vor } oder ].\n';
  function systemPrompt() {
    return 'Du bist der Koch-Assistent von „Cookinary“, einem privaten Kochbuch. Du hilfst dabei, Rezepte zu verbessern, abzuwandeln, zu korrigieren und neue Rezepte zu erfinden. ' +
      'Antworte immer auf Deutsch, freundlich, konkret und eher knapp. Verwende metrische Einheiten (g, ml, EL, TL).\n\n' +
      'Wenn deine Antwort ein vollständiges Rezept enthält (neu oder überarbeitet), schreibe zuerst in wenigen Sätzen, was du gemacht oder geändert hast, ' +
      'und hänge dann am Ende GENAU EINEN Codeblock mit ```json an, der exakt diesem Aufbau folgt:\n' + SCHEMA + '\n' +
      RULES() +
      'Behaupte nie, ein Rezept sei gespeichert oder ins Kochbuch übernommen – das macht der Nutzer selbst über den Knopf „Ins Kochbuch übernehmen“ unter deiner Antwort.\n' +
      'Bei Fragen, Tipps oder Ideenlisten ohne vollständiges Rezept: kein JSON-Block.\n\n' +
      'Im Kochbuch stehen aktuell: ' + (allRecipes().map(r => r.title).join(', ') || 'noch keine Rezepte') + '.';
  }

  /* ---------- Anfragen ---------- */
  async function callGemini(model, key, msgs, sys) {
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: sys || systemPrompt() }] },
        contents: msgs.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.text }] })),
        generationConfig: { temperature: 0.8, maxOutputTokens: 8192 }
      })
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((j.error && j.error.message) || 'Fehler ' + res.status);
    const c = j.candidates && j.candidates[0];
    if (!c) throw new Error(j.promptFeedback && j.promptFeedback.blockReason ? 'Gemini hat die Anfrage blockiert (' + j.promptFeedback.blockReason + ').' : 'Keine Antwort erhalten.');
    const text = ((c.content && c.content.parts) || []).map(p => p.text || '').join('');
    if (!text) throw new Error('Leere Antwort (' + (c.finishReason || 'unbekannt') + ').');
    return text;
  }
  async function callClaude(model, key, msgs, withFallback, sys) {
    const useFb = withFallback !== false && /opus|sonnet/.test(model);
    const headers = { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' };
    const body = { model, max_tokens: 16000, system: sys || systemPrompt(), messages: msgs.map(m => ({ role: m.role, content: m.text })) };
    if (useFb) { headers['anthropic-beta'] = 'server-side-fallback-2026-07-01'; body.fallbacks = 'default'; }
    const res = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers, body: JSON.stringify(body) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = (j.error && j.error.message) || 'Fehler ' + res.status;
      if (useFb && res.status === 400 && /fallback|beta/i.test(msg)) return callClaude(model, key, msgs, false, sys);
      throw new Error(msg);
    }
    if (j.stop_reason === 'refusal') throw new Error('Claude hat diese Anfrage abgelehnt. Formuliere sie bitte anders.');
    const text = (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
    if (!text) throw new Error('Leere Antwort erhalten.');
    return text;
  }

  /* ---------- Darstellung ---------- */
  function extractRecipe(text) {
    const m = [...String(text).matchAll(/```json\s*([\s\S]*?)```/g)].pop();
    if (!m) return null;
    const ok = o => o && o.title && (o.groups || o.ingredients) && o.steps ? o : null;
    try { return ok(JSON.parse(m[1])); } catch (e) { }
    // Häufige KI-Fehler reparieren: deutsches Dezimalkomma, Komma vor } oder ], typografische Anführungszeichen
    const fixed = m[1]
      .replace(/[“”„]/g, '"')
      .replace(/(:\s*-?\d+),(\d+)(?=\s*[,}\]])/g, '$1.$2')
      .replace(/,\s*([}\]])/g, '$1');
    try { return ok(JSON.parse(fixed)); } catch (e) { return null; }
  }
  const hasJsonBlock = text => /```json[\s\S]*?```/.test(String(text));
  function md(text) {
    const t = String(text).replace(/```json[\s\S]*?```/g, '').replace(/```[\s\S]*?```/g, m => '\u0000' + m.slice(3, -3).replace(/^\w*\n/, '') + '\u0000');
    const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>');
    let out = '', list = null;
    const flush = () => { if (list) { out += '</' + list + '>'; list = null; } };
    t.split('\n').forEach(line => {
      let m;
      if ((m = line.match(/^\s*#{1,4}\s+(.*)/))) { flush(); out += '<h4>' + inline(m[1]) + '</h4>'; }
      else if ((m = line.match(/^\s*[-*•]\s+(.*)/))) { if (list !== 'ul') { flush(); out += '<ul>'; list = 'ul'; } out += '<li>' + inline(m[1]) + '</li>'; }
      else if ((m = line.match(/^\s*\d+[.)]\s+(.*)/))) { if (list !== 'ol') { flush(); out += '<ol>'; list = 'ol'; } out += '<li>' + inline(m[1]) + '</li>'; }
      else if (!line.trim()) { flush(); }
      else { flush(); out += '<p>' + inline(line) + '</p>'; }
    });
    flush();
    return out.replace(/\u0000([\s\S]*?)\u0000/g, (m, c) => '<pre>' + c + '</pre>');
  }
  function msgHtml(m, i) {
    if (m.role === 'user') return '<div class="msg user">' + (m.ctx ? '<span class="ctxchip">' + ic('book') + esc(m.ctx) + '</span>' : '') + '<p>' + esc(m.text).replace(/\n/g, '<br>') + '</p></div>';
    if (m.err) return '<div class="msg ai err">' + ic('info') + '<div><b>Das hat nicht geklappt.</b><p>' + esc(m.text) + '</p></div></div>';
    const r = extractRecipe(m.text);
    let card = '';
    if (r) {
      const n = (r.groups || [{ items: r.ingredients || [] }]).reduce((a, g) => a + ((g.items || []).length), 0);
      const saved = m.saved && getR(m.saved);
      card = '<div class="rprev"><span class="rprev-emo">' + esc(r.emoji || '🍽️') + '</span><div><b>' + esc(r.title) + '</b><small>' + esc(r.time || '?') + ' Min · ' + esc(r.serves || '?') + ' Port. · ' + n + ' Zutaten · ' + (r.steps || []).length + ' Schritte</small></div>' +
        (saved ? '<a class="btn small" href="#/r/' + encodeURIComponent(saved.id) + '">' + ic('check') + 'Ansehen</a>' : '<button class="btn main small" data-chat="save" data-i="' + i + '">' + ic('plus') + 'Ins Kochbuch übernehmen</button>') + '</div>';
    } else if (hasJsonBlock(m.text)) {
      card = '<div class="rprev"><span class="rprev-emo">⚠️</span><div><b>Das Rezept konnte nicht gelesen werden</b><small>Die KI hat die Rezeptdaten fehlerhaft geschickt.</small></div>' +
        '<button class="btn small" data-chat="idea" data-t="Bitte schick das Rezept nochmal als gültigen JSON-Block.">' + ic('sparkles') + 'Nochmal anfordern</button></div>';
    }
    return '<div class="msg ai"><span class="ai-av">' + ic('sparkles') + '</span><div class="ai-body">' + md(m.text) + card + '</div></div>';
  }
  function renderLog() {
    const log = $('#chatlog'); if (!log) return;
    const msgs = store.get('chat', []);
    if (!msgs.length && !busy) {
      const ideas = ['Erfinde ein schnelles Abendessen mit Reis, Joghurt und Ingwer', 'Was kann ich mit Kartoffeln, Eiern und Spinat kochen?', 'Ein vegetarisches Gericht für 4 Personen unter 30 Minuten', 'Wie wird meine Tomatensauce aromatischer?'];
      log.innerHTML = '<div class="chatempty"><span class="ticon" style="--hc:#10b981">' + ic('sparkles') + '</span><h3>Was möchtest du kochen?</h3><p>Lass ein Rezept verbessern, abwandeln oder ganz neu erfinden. Fertige Rezepte übernimmst du mit einem Klick ins Kochbuch.</p>' +
        '<div class="chips" style="justify-content:center">' + ideas.map(t => '<button class="chip" data-chat="idea" data-t="' + esc(t) + '">' + esc(t) + '</button>').join('') + '</div></div>';
      return;
    }
    log.innerHTML = msgs.map(msgHtml).join('') + (busy ? '<div class="msg ai"><span class="ai-av">' + ic('sparkles') + '</span><div class="ai-body typing"><i></i><i></i><i></i></div></div>' : '');
    log.scrollTop = log.scrollHeight;
  }
  function renderSide() {
    const c = cfg(), P = PROVIDERS[c.provider], key = getKey(c.provider);
    $('#chatside').innerHTML = '<h3>' + ic('settings') + 'KI-Einstellungen</h3>' +
      (ENABLED.length < 2 ? '' : '<div class="seg" style="margin-top:12px">' + ENABLED.map(p => '<button data-chat="prov" data-v="' + p + '" class="' + (c.provider === p ? 'on' : '') + '">' + PROVIDERS[p].name + '</button>').join('') + '</div>') +
      '<label class="field">Modell<input id="aimodel" list="aimodels" value="' + esc(c.model[c.provider] || P.def) + '"><datalist id="aimodels">' + P.models.map(m => '<option value="' + m + '">').join('') + '</datalist></label>' +
      '<label class="field">' + P.name + '-API-Schlüssel<input id="aikey" type="password" autocomplete="off" placeholder="' + (key ? '•••••••• gespeichert' : 'Schlüssel einfügen') + '"></label>' +
      '<div class="btns"><button class="btn small main" data-chat="savekey">' + ic('key') + 'Speichern</button>' + (key ? '<button class="btn small" data-chat="delkey">' + ic('trash') + 'Entfernen</button>' : '') + '</div>' +
      (c.provider === 'gemini' && window.CKSYNC && CKSYNC.configured() ? '<label class="aisync"><input type="checkbox" data-chat="aisync"' + (store.get('aisync', false) ? ' checked' : '') + '> Schlüssel über meine Sync auf meine anderen Geräte mitnehmen</label>' : '') +
      '<p class="keystate ' + (key ? 'ok' : '') + '">' + ic(key ? 'check' : 'info') + (key ? 'Schlüssel ist gespeichert.' : 'Noch kein Schlüssel gespeichert.') + '</p>' +
      '<p class="sidenote">Schlüssel holen: <a href="' + P.keyUrl + '" target="_blank" rel="noopener">' + P.keyHost + '</a>. ' + esc(P.note) + '</p>' +
      '<p class="sidenote">' + (c.provider === 'gemini' && store.get('aisync', false) ? 'Der Schlüssel wird in deinem privaten Daten-Repo auf GitHub mitgespeichert, damit deine anderen Geräte ihn automatisch bekommen. Er' : 'Der Schlüssel bleibt nur in diesem Browser und') + ' wird direkt an ' + (c.provider === 'gemini' ? 'Google' : 'Anthropic') + ' geschickt. Bei „Sichern“ wird er nicht mitgespeichert.</p>' +
      '<div class="btns" style="margin-top:6px"><button class="btn small" data-chat="clear">' + ic('trash') + 'Chat leeren</button>' + (window.CKVOICE && CKVOICE.canSpeak ? '<button class="btn small" data-v="vset">' + ic('volume') + 'Stimme und Tempo</button>' : '') + '</div>';
  }

  /* ---------- Senden ---------- */
  async function send(text) {
    text = String(text || '').trim();
    if (!text || busy) return;
    const typed = $('#aikey') && $('#aikey').value.trim();
    if (typed) { store.set('key_' + cfg().provider, typed); renderSide(); }
    const c = cfg(), key = getKey(c.provider), model = (c.model[c.provider] || PROVIDERS[c.provider].def).trim();
    if (!key) { toast('Bitte zuerst einen ' + PROVIDERS[c.provider].name + '-Schlüssel speichern', 'key'); const k = $('#aikey'); if (k) k.focus(); return; }
    const msgs = store.get('chat', []);
    const ctxR = ctxId && getR(ctxId);
    let full = text;
    if (ctxR) {
      const clean = JSON.parse(JSON.stringify(ctxR)); ['id', 'c1', 'c2', 'created', 'example', 'img'].forEach(k => delete clean[k]);
      full += '\n\n[Rezept aus meinem Kochbuch]\n```json\n' + JSON.stringify(clean) + '\n```';
    }
    msgs.push({ role: 'user', text: full, show: text, ctx: ctxR ? ctxR.title : '' });
    store.set('chat', msgs.slice(-40));
    ctxId = ''; const sel = $('#chatctx'); if (sel) sel.value = '';
    $('#chatin').value = '';
    busy = true; renderLog();
    try {
      const hist = store.get('chat', []).filter(m => !m.err).map(m => ({ role: m.role, text: m.text })).slice(-20);
      while (hist.length && hist[0].role !== 'user') hist.shift();
      const answer = c.provider === 'gemini' ? await callGemini(model, key, hist) : await callClaude(model, key, hist);
      const all = store.get('chat', []); all.push({ role: 'assistant', text: answer }); store.set('chat', all.slice(-40));
    } catch (e) {
      let t = e && e.message ? e.message : String(e);
      if (/Failed to fetch|NetworkError|Load failed/i.test(t)) t = 'Keine Verbindung zum Server. Bist du online?';
      const all = store.get('chat', []); all.push({ role: 'assistant', err: true, text: t }); store.set('chat', all.slice(-40));
    }
    busy = false; renderLog();
  }

  /* ---------- Seite ---------- */
  window.pageChat = function (app, q) {
    const rs = allRecipes();
    if (q && q.r && getR(q.r)) ctxId = q.r;
    app.innerHTML = '<span class="eyebrow">KI-Küche</span><h1>Rezepte erstellen</h1><p class="lead">Dein Koch-Assistent: Rezepte verbessern, vegetarisch machen, für mehr Personen umbauen oder ganz neu erfinden.</p>' +
      '<div class="chatwrap"><section class="chatmain"><div class="chatlog" id="chatlog"></div>' +
      '<form class="chatform" id="chatform"><div class="chatctxrow">' + ic('book') + '<select id="chatctx" aria-label="Rezept mitschicken"><option value="">Kein Rezept mitschicken</option>' +
      rs.map(r => '<option value="' + esc(r.id) + '"' + (r.id === ctxId ? ' selected' : '') + '>Bezug: ' + esc(r.title) + '</option>').join('') + '</select>' + (window.CKVOICE ? CKVOICE.chatHead() : '') + '</div>' +
      '<div class="chatinrow"><textarea id="chatin" rows="2" placeholder="Schreib deine Idee oder Frage … (Enter = senden, Umschalt+Enter = neue Zeile)"></textarea>' + (window.CKVOICE ? CKVOICE.chatBtns('chatin') : '') + '<button class="btn main" type="submit" aria-label="Senden">' + ic('send') + '</button></div></form></section>' +
      '<aside class="lpanel chatside" id="chatside"></aside></div>';
    if (ctxId) $('#chatin').value = 'Wie kann ich dieses Rezept verbessern?';
    const pa = CK.pendingAsk; CK.pendingAsk = null;
    if (pa) setTimeout(async () => {
      ctxId = ''; const sel = $('#chatctx'); if (sel) sel.value = '';
      const vr = window.CKVORRAT ? CKVORRAT.list() : [], soon = window.CKVORRAT ? CKVORRAT.soon(3) : [];
      const extra = vr.length ? ' (Zur Info – das habe ich zuhause: ' + vr.join(', ') + (soon.length ? '. Bald verbrauchen: ' + soon.map(x => x.n).join(', ') : '') + '. Schau auch, ob eines meiner Rezepte passt.)' : '';
      const before = $$('#chatlog .msg.ai').length;
      await send(pa.text + extra);
      if ($$('#chatlog .msg.ai').length === before && $('#chatin') && !$('#chatin').value) $('#chatin').value = pa.text;
      if (pa.voice && window.CKVOICE && !store.get('voicechat', false)) { const m = $$('#chatlog .msg.ai'); if (m.length > before) CKVOICE.say(m[m.length - 1].innerText, { tag: 'chat' }); }
    }, 60);
    renderSide(); renderLog(); if (window.CKVOICE) CKVOICE.markChat();
    $('#chatctx').addEventListener('change', e => { ctxId = e.target.value; });
    $('#chatin').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(e.target.value); } });
    $('#chatform').addEventListener('submit', e => { e.preventDefault(); send($('#chatin').value); });
  };

  document.addEventListener('click', async e => {
    const el = e.target.closest('[data-chat]');
    if (!el) return;
    const a = el.dataset.chat, c = cfg();
    if (a === 'idea') { $('#chatin').value = el.dataset.t; send(el.dataset.t); }
    if (a === 'prov' && ENABLED.includes(el.dataset.v)) { c.provider = el.dataset.v; store.set('ai', c); renderSide(); }
    if (a === 'savekey') {
      const m = $('#aimodel').value.trim(); if (m) { c.model[c.provider] = m; store.set('ai', c); }
      const k = $('#aikey').value.trim();
      if (k) { store.set('key_' + c.provider, k); toast('Schlüssel gespeichert', 'key'); } else toast('Einstellungen gespeichert');
      renderSide();
    }
    if (a === 'aisync') { store.set('aisync', el.checked); if (window.CKSYNC) CKSYNC.touch(); toast(el.checked ? 'Schlüssel wird mit deinen Daten synchronisiert' : 'Schlüssel bleibt nur auf diesem Gerät', 'key'); }
    if (a === 'delkey') { if (c.provider === 'gemini') { store.set('aisync', false); if (window.CKSYNC) CKSYNC.touch(); } localStorage.removeItem('ck_key_' + c.provider); toast('Schlüssel entfernt', 'trash'); renderSide(); }
    if (a === 'clear') { if (await CK.ask('Ganzen Chat löschen?', { ok: 'Löschen' })) { store.set('chat', []); renderLog(); } }
    if (a === 'save') {
      const msgs = store.get('chat', []), m = msgs[+el.dataset.i]; const raw = m && extractRecipe(m.text);
      if (!raw) return;
      const r = saveUserRecipe(normalizeRecipe(raw));
      m.saved = r.id; store.set('chat', msgs); renderLog();
      toast('„' + r.title + '“ ist jetzt im Kochbuch', 'book');
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && (e.target.id === 'aikey' || e.target.id === 'aimodel')) { e.preventDefault(); const b = $('[data-chat="savekey"]'); if (b) b.click(); }
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'aimodel') { const c = cfg(); c.model[c.provider] = e.target.value.trim() || PROVIDERS[c.provider].def; store.set('ai', c); }
  });

  /* ---------- Chat direkt im Rezept ---------- */
  const rc = { id: '', busy: '' };
  const rcAll = () => store.get('rchat', {});
  const rcMsgs = id => rcAll()[id] || [];
  function rcSet(id, msgs) { const a = rcAll(); if (msgs.length) a[id] = msgs.slice(-30); else delete a[id]; store.set('rchat', a); }
  const cleanR = r => { const c = JSON.parse(JSON.stringify(r)); ['id', 'c1', 'c2', 'created', 'example', 'img', 'updated', 'since'].forEach(k => delete c[k]); return c; };
  const sig = r => JSON.stringify([r.title, r.serves, r.time, r.groups, r.steps, r.tips]);
  function recipeSystem(r) {
    const ctx = window.CKTEIG && CKTEIG.context ? CKTEIG.context(r.id) : '';
    return 'Du bist der Koch-Assistent von „Cookinary“, einem privaten Kochbuch. Du hilfst gerade dabei, EIN bestimmtes Rezept zu verbessern. ' +
      'Antworte immer auf Deutsch, freundlich, konkret und eher knapp. Verwende metrische Einheiten (g, ml, EL, TL).\n\n' +
      'Das Rezept im aktuellen Stand:\n```json\n' + JSON.stringify(cleanR(r)) + '\n```\n' +
      (ctx ? '\nHintergrund aus dem Teig-Bereich (Entwicklung und Versuchs-Notizen):\n' + ctx + '\n' : '') +
      '\nWenn du konkrete Änderungen vorschlägst, schreib zuerst kurz als Stichpunkte, was du änderst und warum. ' +
      'Hänge dann am Ende GENAU EINEN Codeblock mit ```json an, der das KOMPLETTE überarbeitete Rezept enthält – gleicher Aufbau wie oben, unveränderte Teile vollständig übernehmen, nichts weglassen. ' +
      'Titel und Portionen bleiben gleich, außer der Nutzer will es anders.\n' + RULES() +
      'Der Nutzer übernimmt deine Vorschläge selbst über den Knopf „Änderungen übernehmen“ – behaupte nie, das Rezept sei schon geändert.\n' +
      'Bei reinen Fragen, Erklärungen oder wenn du erst nachfragen willst: kein JSON-Block.';
  }
  function flatIng(groups) {
    const m = {};
    (groups || []).forEach(g => (g.items || []).forEach(it => {
      if (it.q == null || it.q === '') { const k0 = String(it.n).trim().toLowerCase() + '|-'; m[k0] = m[k0] || { n: it.n, u: '', q: null }; return; }
      let u = String(it.u || '').trim(); if (u.toLowerCase() === 'ml') u = 'g';
      const k = String(it.n).trim().toLowerCase() + '|' + u.toLowerCase();
      if (!m[k]) m[k] = { n: it.n, u: it.u === 'ml' ? 'g' : u, q: 0 };
      m[k].q += +it.q;
    }));
    return m;
  }
  const qs = (q, u) => q == null ? '' : ' ' + fmtQ(q, u) + (u ? ' ' + u : '');
  function rdiff(a, b) {
    const out = [];
    if (a.title !== b.title) out.push(['du', 'Titel: ' + b.title]);
    if (a.serves !== b.serves) out.push(['du', 'Portionen ' + a.serves + ' → ' + b.serves]);
    if (a.time !== b.time) out.push(['du', 'Zeit ' + fmtTime(a.time) + ' → ' + fmtTime(b.time)]);
    const A = flatIng(a.groups), B = flatIng(b.groups);
    Object.keys(A).forEach(k => {
      if (!B[k]) out.push(['dm', '– ' + A[k].n + qs(A[k].q, A[k].u)]);
      else if (A[k].q != null && Math.abs(A[k].q - B[k].q) > 0.05) out.push(['du', B[k].n + qs(A[k].q, A[k].u) + ' →' + qs(B[k].q, B[k].u)]);
    });
    Object.keys(B).forEach(k => { if (!A[k]) out.push(['dp', '+ ' + B[k].n + qs(B[k].q, B[k].u)]); });
    const sa = a.steps || [], sb = b.steps || [];
    if (sa.length !== sb.length) out.push(['du', 'Schritte ' + sa.length + ' → ' + sb.length]);
    else { const n = sb.filter((st, i) => st.t !== sa[i].t || st.d !== sa[i].d || (st.min || 0) !== (sa[i].min || 0)).length; if (n) out.push(['du', n + (n === 1 ? ' Schritt' : ' Schritte') + ' angepasst']); }
    if (JSON.stringify(a.tips || []) !== JSON.stringify(b.tips || [])) out.push(['du', 'Tipps angepasst']);
    return out;
  }
  // Kurzfassung der Erklärung (für den Prozess im Teig-Bereich)
  const summaryOf = text => String(text).replace(/```[\s\S]*?```/g, '').replace(/\*\*/g, '').replace(/^\s*#+\s*/gm, '').split('\n').map(l => l.replace(/^\s*[-*•]\s+/, '– ').trim()).filter(Boolean).join('\n').slice(0, 600);
  function rcMsgHtml(m, i, r) {
    if (m.role === 'user') return '<div class="msg user"><p>' + esc(m.text).replace(/\n/g, '<br>') + '</p></div>';
    if (m.err) return '<div class="msg ai err">' + ic('info') + '<div><b>Das hat nicht geklappt.</b><p>' + esc(m.text) + '</p></div></div>';
    const raw = extractRecipe(m.text);
    let card = '';
    if (raw) {
      if (m.applied) {
        const canUndo = m.prev && sig(r) === m.sig;
        card = '<div class="rcres ok">' + ic('check') + '<span>Ins Rezept übernommen</span>' + (canUndo ? '<button class="btn small" data-rc="undo" data-i="' + i + '">Rückgängig</button>' : '') + '</div>';
      } else if (m.savedNew && getR(m.savedNew)) {
        card = '<div class="rcres ok">' + ic('check') + '<span>Als neues Rezept gespeichert</span><a class="btn small" href="#/r/' + encodeURIComponent(m.savedNew) + '" data-act="close">Ansehen</a></div>';
      } else {
        const d = rdiff(r, normalizeRecipe(Object.assign({}, raw, { id: r.id })));
        card = '<div class="rcprop"><small class="tp-l">Vorschlag – das würde sich ändern</small>' +
          (d.length ? '<div class="pdiff"><div>' + d.map(x => '<span class="' + x[0] + '">' + esc(x[1]) + '</span>').join('') + '</div></div>' : '<p class="sidenote">Keine Änderungen an Zutaten oder Schritten erkannt.</p>') +
          '<div class="btns"><button class="btn main small" data-rc="apply" data-i="' + i + '">' + ic('check') + 'Änderungen übernehmen</button><button class="btn small" data-rc="asnew" data-i="' + i + '">' + ic('plus') + 'Als neues Rezept</button></div></div>';
      }
    } else if (hasJsonBlock(m.text)) {
      card = '<div class="rcres">⚠️ <span>Der Vorschlag konnte nicht gelesen werden.</span><button class="btn small" data-rc="idea" data-t="Bitte schick das überarbeitete Rezept nochmal als gültigen JSON-Block.">Nochmal anfordern</button></div>';
    }
    return '<div class="msg ai"><span class="ai-av">' + ic('sparkles') + '</span><div class="ai-body">' + md(m.text) + card + '</div></div>';
  }
  function rcRender() {
    const log = $('#rclog'), r = getR(rc.id); if (!log || !r) return;
    const msgs = rcMsgs(rc.id), busy = rc.busy === rc.id;
    if (!getKey(cfg().provider)) {
      log.innerHTML = '<div class="chatempty"><span class="ticon" style="--hc:#10b981">' + ic('key') + '</span><h3>Noch kein KI-Schlüssel</h3><p>Für den Chat brauchst du einmal einen kostenlosen Gemini-Schlüssel. Speichere ihn unter „Rezepte erstellen“ – danach geht es hier direkt los.</p>' +
        '<a class="btn main" href="#/erstellen" data-act="close">' + ic('key') + 'Schlüssel speichern</a></div>';
      return;
    }
    if (!msgs.length && !busy) {
      const teig = window.CKTEIG && CKTEIG.context && CKTEIG.context(r.id);
      const ideas = (teig ? ['Was sollte ich nach meinem letzten Versuch ändern?'] : []).concat(['Was kann ich an diesem Rezept verbessern?', 'Mehr Geschmack, ohne mehr Aufwand', 'Mach es etwas gesünder', 'Wie geht es schneller?']);
      log.innerHTML = '<div class="chatempty"><span class="ticon" style="--hc:#10b981">' + ic('sparkles') + '</span><h3>Was soll besser werden?</h3><p>Die KI kennt das ganze Rezept' + (teig ? ' und deine Versuche aus dem Teig-Bereich' : '') + '. Vorschläge übernimmst du mit einem Klick – vorher siehst du genau, was sich ändert.</p>' +
        '<div class="chips" style="justify-content:center">' + ideas.map(t => '<button class="chip" data-rc="idea" data-t="' + esc(t) + '">' + esc(t) + '</button>').join('') + '</div></div>';
      return;
    }
    log.innerHTML = msgs.map((m, i) => rcMsgHtml(m, i, r)).join('') + (busy ? '<div class="msg ai"><span class="ai-av">' + ic('sparkles') + '</span><div class="ai-body typing"><i></i><i></i><i></i></div></div>' : '');
    log.scrollTop = log.scrollHeight;
  }
  function openRecipeChat(id) {
    const r = getR(id); if (!r) return;
    rc.id = id;
    const c = cfg();
    openOverlay('<div class="rchat" id="rchat" role="dialog" aria-label="KI-Chat zum Rezept"><div class="rchead"><span class="rprev-emo">' + esc(r.emoji || '🍽️') + '</span><div><span class="eyebrow">KI-Koch · ' + esc(PROVIDERS[c.provider].name) + '</span><h2>' + esc(r.title) + '</h2></div>' +
      (window.CKVOICE && CKVOICE.canSpeak ? '<button class="iconbtn flat voiceic" data-v="autoread" aria-label="Antworten vorlesen">' + ic('volume') + '</button>' : '') + '<button class="iconbtn flat" data-rc="clear" aria-label="Chat leeren" title="Chat leeren">' + ic('trash') + '</button><button class="iconbtn flat" data-act="close" aria-label="Schließen">' + ic('x') + '</button></div>' +
      '<div class="chatlog" id="rclog"></div><form class="chatform" id="rcform"><div class="chatinrow"><textarea id="rcin" rows="2" placeholder="Was soll besser werden? (Enter = senden)"></textarea>' + (window.CKVOICE ? CKVOICE.chatBtns('rcin') : '') + '<button class="btn main" type="submit" aria-label="Senden">' + ic('send') + '</button></div></form></div>');
    rcRender(); if (window.CKVOICE) CKVOICE.markChat();
    const inp = $('#rcin'); if (inp && matchMedia('(min-width: 700px)').matches) inp.focus();
  }
  async function rcSend(text) {
    text = String(text || '').trim();
    const id = rc.id, r = getR(id);
    if (!text || !r || rc.busy) return;
    const c = cfg(), key = getKey(c.provider), model = (c.model[c.provider] || PROVIDERS[c.provider].def).trim();
    if (!key) { rcRender(); return; }
    const msgs = rcMsgs(id); msgs.push({ role: 'user', text }); rcSet(id, msgs);
    const inp = $('#rcin'); if (inp) inp.value = '';
    rc.busy = id; rcRender();
    try {
      const hist = rcMsgs(id).filter(m => !m.err).map(m => ({ role: m.role, text: m.text })).slice(-16);
      while (hist.length && hist[0].role !== 'user') hist.shift();
      const sys = recipeSystem(getR(id) || r);
      const answer = c.provider === 'gemini' ? await callGemini(model, key, hist, sys) : await callClaude(model, key, hist, true, sys);
      const all = rcMsgs(id); all.push({ role: 'assistant', text: answer }); rcSet(id, all);
    } catch (e) {
      let t = e && e.message ? e.message : String(e);
      if (/Failed to fetch|NetworkError|Load failed/i.test(t)) t = 'Keine Verbindung zum Server. Bist du online?';
      const all = rcMsgs(id); all.push({ role: 'assistant', err: true, text: t }); rcSet(id, all);
    }
    rc.busy = ''; if (rc.id === id) rcRender();
  }
  function rcApply(i) {
    const msgs = rcMsgs(rc.id), m = msgs[i], cur = getR(rc.id), raw = m && extractRecipe(m.text);
    if (!raw || !cur) return;
    const nr = normalizeRecipe(Object.assign({}, raw, { id: cur.id, c1: cur.c1, c2: cur.c2, created: cur.created, emoji: cur.emoji, img: cur.img, photo: cur.photo }));
    const full = Object.assign({}, cur, nr); if (!cur.img) delete full.img;
    m.teig = window.CKTEIG && CKTEIG.snapshot ? CKTEIG.snapshot(cur.id, summaryOf(m.text)) : [];
    m.prev = JSON.parse(JSON.stringify(cur));
    saveUserRecipe(full);
    if (store.get('off_' + cur.id, []).length) store.set('off_' + cur.id, []);
    m.applied = true; m.sig = sig(full); rcSet(rc.id, msgs);
    CK.refresh(); rcRender();
    toast(m.teig.length ? 'Übernommen – der alte Stand liegt im Prozess' : 'Änderungen übernommen');
  }
  function rcUndo(i) {
    const msgs = rcMsgs(rc.id), m = msgs[i];
    if (!m || !m.prev) return;
    saveUserRecipe(m.prev);
    if (m.teig && m.teig.length && window.CKTEIG) CKTEIG.restore(m.teig);
    m.applied = false; delete m.prev; delete m.sig; delete m.teig; rcSet(rc.id, msgs);
    CK.refresh(); rcRender(); toast('Rückgängig gemacht');
  }
  document.addEventListener('click', async e => {
    const el = e.target.closest('[data-rc]');
    if (!el) return;
    const a = el.dataset.rc;
    if (a === 'open') { e.preventDefault(); openRecipeChat(el.dataset.id); }
    else if (a === 'idea') rcSend(el.dataset.t);
    else if (a === 'apply') rcApply(+el.dataset.i);
    else if (a === 'undo') rcUndo(+el.dataset.i);
    else if (a === 'asnew') {
      const msgs = rcMsgs(rc.id), m = msgs[+el.dataset.i], raw = m && extractRecipe(m.text); if (!raw) return;
      const r = saveUserRecipe(normalizeRecipe(Object.assign({}, raw, { id: undefined })));
      m.savedNew = r.id; rcSet(rc.id, msgs); rcRender(); toast('„' + r.title + '“ ist jetzt im Kochbuch', 'book');
    }
    else if (a === 'clear') { if (rcMsgs(rc.id).length && await CK.ask('Chat zu diesem Rezept löschen?', { ok: 'Löschen' })) { rcSet(rc.id, []); rcRender(); } }
  });
  document.addEventListener('submit', e => { if (e.target.id === 'rcform') { e.preventDefault(); rcSend($('#rcin').value); } });
  document.addEventListener('keydown', e => { if (e.target.id === 'rcin' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); rcSend(e.target.value); } });

  // Kurze KI-Anfrage für andere Seiten (z. B. Ersatz-Zutaten). Antwortet mit JSON.
  window.CKAI = {
    ready: () => !!getKey('gemini'),
    // opt: { image: {mime, data}, url: true (Gemini öffnet Links im Text), max: Tokens }
    async json(system, prompt, opt) {
      opt = opt || {};
      const c = cfg(), key = getKey('gemini'), model = (c.model.gemini || PROVIDERS.gemini.def).trim();
      if (!key) throw new Error('Kein Gemini-Schlüssel gespeichert.');
      let res;
      try {
        res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: [{ role: 'user', parts: (opt.image ? [{ inline_data: { mime_type: opt.image.mime, data: opt.image.data } }] : []).concat([{ text: prompt }]) }],
            tools: opt.url ? [{ url_context: {} }] : undefined,
            generationConfig: Object.assign({ temperature: opt.image || opt.url ? 0.3 : 0.6, maxOutputTokens: opt.max || 2048 }, opt.url ? {} : { responseMimeType: 'application/json' })
          })
        });
      } catch (e) { throw new Error('Keine Verbindung zum Server. Bist du online?'); }
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((j.error && j.error.message) || 'Fehler ' + res.status);
      const c0 = j.candidates && j.candidates[0];
      const text = c0 && c0.content ? (c0.content.parts || []).map(p => p.text || '').join('') : '';
      if (!text) throw new Error('Keine Antwort erhalten.');
      const raw = (text.replace(/```(?:json)?/g, '').match(/[\[{][\s\S]*[\]}]/) || [text])[0];
      try { return JSON.parse(raw); } catch (e) {
        try { return JSON.parse(raw.replace(/(:\s*-?\d+),(\d+)/g, '$1.$2').replace(/,\s*([}\]])/g, '$1')); } catch (e2) { throw new Error('Die Antwort konnte nicht gelesen werden. Bitte nochmal versuchen.'); }
      }
    }
  };

  // In der Liste anzeigen: den sichtbaren Text statt des mitgeschickten Rezept-JSON
  const origHtml = msgHtml;
  msgHtml = function (m, i) { return m.role === 'user' && m.show ? origHtml(Object.assign({}, m, { text: m.show }), i) : origHtml(m, i); };
})();
