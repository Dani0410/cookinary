/* Cookinary – KI-Koch im Kochmodus: per Sprache durchs Rezept, Fragen stellen, „weiter“ sagen */
(function () {
  const { $, $$, ic, esc, toast, getR } = window.CK;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const V = () => window.CKVOICE;
  const D = (k, m) => { if (window.CKDIAG) CKDIAG.log(k, m); };
  const st = { on: false, id: '', hist: [], log: [], rec: null, phase: '', quiet: 0, busy: false, my: 0 };

  /* ---------- Rezept-Zusammenhang ---------- */
  const plain = t => String(t || '').replace(/\{\{([^}]*)\}\}/g, '$1');
  function stepInfo() {
    const eb = ($('.cookstep .eyebrow') || {}).textContent || '';
    const m = eb.match(/(\d+)\D+(\d+)/);
    return m ? { i: +m[1] - 1, n: +m[2] } : { i: -1, n: 0 };
  }
  function context() {
    const r = getR(st.id); if (!r) return '';
    const ings = $$('.cookings .group').map(g => {
      const h = (g.querySelector('h3') || {}).textContent || '';
      return (h ? h + ': ' : '') + Array.from(g.querySelectorAll('.ing')).map(el => { const s = el.querySelectorAll('span'); return ((s[1] || {}).textContent || '').trim() + ' ' + ((s[0] || {}).textContent || '').trim(); }).join(', ');
    }).join('\n');
    const si = stepInfo();
    return 'Rezept: ' + r.title + '\nZutaten (für die eingestellten Portionen):\n' + ings + '\n\nSchritte:\n' +
      r.steps.map((s, i) => (i + 1) + '. ' + s.t + ': ' + plain(s.d) + (s.min ? ' (' + s.min + ' Min)' : '')).join('\n') +
      (CK.timers && CK.timers().length ? '\n\nLaufende Timer: ' + CK.timers().map(t => t.label + ' – noch ' + Math.floor(t.left / 60) + ' Min ' + (t.left % 60) + ' Sek').join('; ') : '') +
      '\n\nDer Nutzer ist gerade bei ' + (si.i < 0 ? 'fertig – alle Schritte erledigt' : 'Schritt ' + (si.i + 1) + ' von ' + si.n) + '.';
  }
  const SYS = 'Du bist ein freundlicher, geduldiger Koch-Assistent und führst per Sprache durch ein Rezept. Der Nutzer steht mit vollen Händen in der Küche und hört deine Antwort vorgelesen. ' +
    'Antworte auf Deutsch, kurz und gesprochen: höchstens 3 Sätze, kein Markdown, keine Aufzählungszeichen, keine Emojis, Mengen mit Einheit ausgeschrieben (z. B. 200 Gramm, 2 Esslöffel). ' +
    'Beziehe dich auf das Rezept und den aktuellen Schritt. Wenn der Nutzer sagt, was er gerade gemacht hat, sag ihm konkret, was er als Nächstes damit tut. Bei Fragen zu Ersatz, Technik oder Problemen hilf praktisch. ' +
    'Steuere den Kochmodus mit "action": "next" wenn er zum nächsten Schritt will (z. B. „weiter“, „passt, was jetzt“, „fertig damit“), "prev" für zurück, "repeat" wenn er den Schritt nochmal hören will, "goto" mit "step" (Nummer ab 1) für einen bestimmten Schritt, "timer" um einen Timer zu starten (mit "min": Minuten als Zahl und "label": wofür, z. B. "Nudeln"; ohne "min" startet der Timer des aktuellen Schritts), "stop" wenn er das Gespräch beenden will, sonst "none". ' +
    'Bei next, prev, goto und repeat liest die App den Schritt danach selbst vor – dann reicht in "say" eine ganz kurze Überleitung oder ein leerer Text. ' +
    'Nach laufenden Timern gefragt, sag die Restzeit. Antworte nur als JSON: {"say": "…", "action": "none", "step": 0, "min": 0, "label": ""}';

  /* ---------- Befehle ohne KI (schnell) ---------- */
  const CMD = [
    [/^(ok(ay)?|gut|passt|fertig|erledigt|ja)?[\s,.!]*(weiter|nächster schritt|nächster|next|und weiter|mach weiter|weiter geht'?s)[\s.!]*$/i, 'next'],
    [/^(zurück|einen schritt zurück|vorheriger schritt)[\s.!]*$/i, 'prev'],
    [/^(nochmal|noch mal|wiederholen|wiederhol das|was war nochmal|bitte nochmal)[\s.!?]*$/i, 'repeat'],
    [/^(timer|timer starten|starte den timer|stell den timer)[\s.!]*$/i, 'timer'],
    [/^(stopp?|stop|ende|beenden|tschüss|pause|danke,? das war'?s)[\s.!]*$/i, 'stop']
  ];
  const NUMW = { ein: 1, eine: 1, einen: 1, eins: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwölf: 12, fünfzehn: 15, zwanzig: 20, dreißig: 30, vierzig: 40, fünfzig: 50, halbe: 0.5, halben: 0.5, anderthalb: 1.5, eineinhalb: 1.5 };
  function parseTimer(t) {
    const m = t.toLowerCase().match(/(?:timer|wecker|stopp?uhr|erinner(?:e|ung)?)\D{0,20}?(\d+(?:[.,]\d+)?|[a-zäöüß]+)\s*(stunden?|std|minuten?|min|sekunden?|sek)\b(?:\s+(?:für|bei|wegen)\s+(?:die\s+|den\s+|das\s+|dem\s+)?(.+?))?[.!?]*$/i)
      || t.toLowerCase().match(/^(\d+(?:[.,]\d+)?|[a-zäöüß]+)\s*(stunden?|std|minuten?|min|sekunden?|sek)\s+timer\b(?:\s+(?:für|bei)\s+(?:die\s+|den\s+|das\s+)?(.+?))?[.!?]*$/i);
    if (!m) return null;
    const n = /^\d/.test(m[1]) ? parseFloat(m[1].replace(',', '.')) : NUMW[m[1]];
    if (!(n > 0)) return null;
    const min = /^st/.test(m[2]) ? n * 60 : /^se/.test(m[2]) ? n / 60 : n;
    return { min, label: m[3] ? m[3].trim().replace(/^\w/, c => c.toUpperCase()) : '' };
  }
  function startTimer(min, label) {
    const step = ($('.cookstep h1') || {}).textContent || '';
    CK.startTimer(label || step || 'Timer', min);
    const txt = min < 1 ? Math.round(min * 60) + ' Sekunden' : min >= 60 ? (Math.round(min / 6) / 10).toString().replace('.', ',') + ' Stunden' : String(Math.round(min * 10) / 10).replace('.', ',') + ' Minuten';
    return 'Timer läuft: ' + txt + (label ? ' für ' + label : '') + '.';
  }
  function local(t) { t = t.trim().toLowerCase(); for (const [re, a] of CMD) if (re.test(t)) return a; return ''; }

  /* ---------- Ablauf ---------- */
  function setPhase(p, txt) { st.phase = p; const s = $('#caistate'); if (s) { s.className = 'caistate ' + p; s.querySelector('span').textContent = txt; } $$('#caimic').forEach(b => b.classList.toggle('on', p === 'listen')); }
  function addLog(who, text) { st.log.push({ who, text }); st.log = st.log.slice(-6); renderLog(); }
  function renderLog() {
    const l = $('#cailog'); if (!l) return;
    l.innerHTML = st.log.length ? st.log.map(m => '<p class="' + m.who + '">' + esc(m.text) + '</p>').join('') : '<p class="hint">Sag zum Beispiel: „Ich hab die Zwiebeln geschnitten, was jetzt?“, „Timer 10 Minuten für die Nudeln“ oder einfach „weiter“.</p>';
    l.scrollTop = l.scrollHeight;
  }
  function speak(text) {
    if (!text || !V()) return Promise.resolve(true);
    setPhase('speak', 'Spricht …');
    return V().say(text, { tag: 'cookai' });
  }
  function readStep() { const t = V() && V().cookText(); return t ? speak(t) : Promise.resolve(true); }
  function go(action, step) {
    const si = stepInfo();
    if (action === 'next') { const b = $('.cookbar .btn.main'); if (b) b.click(); }
    else if (action === 'prev') { const b = $('.cookbar .btn:not(.main)'); if (b && !b.disabled) b.click(); }
    else if (action === 'goto' && step > 0) { const b = $('.cookdots [data-i="' + (step - 1) + '"]'); if (b) b.click(); }
    else if (action === 'timer') { const b = $('.cookstep [data-act="timer"]'); if (b) b.click(); else return 'notimer'; }
    return si;
  }
  async function after(action, sayText) {
    const my = st.my;
    if (sayText) { await speak(sayText); if (my !== st.my || !st.on) return; }
    if (action === 'stop') { end('Bis gleich! Sag Bescheid, wenn du mich wieder brauchst.'); return; }
    if (action === 'timer') { if (go('timer') === 'notimer' && !sayText) await speak('Für diesen Schritt gibt es keinen Timer.'); }
    else if (['next', 'prev', 'goto'].includes(action)) {
      go(action, arguments[2]);
      await new Promise(r => setTimeout(r, 350));
      if (!$('.cookstep')) { await speak('Fertig! Guten Appetit!'); end(); return; }
      await readStep();
    } else if (action === 'repeat') await readStep();
    if (my === st.my && st.on) listen();
  }
  async function handle(text) {
    text = String(text || '').trim(); if (!text || !st.on) return;
    st.my++; addLog('me', text);
    const tm = parseTimer(text);
    if (tm) { const s = startTimer(tm.min, tm.label); addLog('ai', s); await speak(s); if (st.on) listen(); return; }
    const a = local(text);
    if (a) return after(a, a === 'timer' ? '' : '');
    if (!window.CKAI || !CKAI.ready()) { await speak('Für Fragen brauche ich den Gemini-Schlüssel. Befehle wie weiter, zurück oder nochmal gehen aber auch so.'); if (st.on) listen(); return; }
    setPhase('think', 'Denkt nach …'); const tAi = Date.now();
    st.busy = true;
    const my = st.my;
    try {
      const hist = st.hist.slice(-8).map(h => (h.role === 'user' ? 'Nutzer: ' : 'Du: ') + h.text).join('\n');
      const j = await Promise.race([new Promise((_, rej) => setTimeout(() => rej(new Error('Die KI antwortet gerade nicht')), 25000)), CKAI.json(SYS, context() + '\n\n' + (hist ? 'Bisheriges Gespräch:\n' + hist + '\n\n' : '') + 'Nutzer sagt jetzt: ' + text, { max: 600 })]);
      st.busy = false; D('ki', 'Antwort nach ' + (Date.now() - tAi) + ' ms: ' + (j.action || '')); if (my !== st.my || !st.on) return;
      const say = String(j.say || '').trim(), act = String(j.action || 'none');
      st.hist.push({ role: 'user', text }, { role: 'ai', text: say || '(' + act + ')' });
      if (say) addLog('ai', say);
      if (act === 'timer' && +j.min > 0) { const s = startTimer(+j.min, String(j.label || '')); if (!say) addLog('ai', s); await speak(say || s); if (st.on) listen(); return; }
      after(act, say, +j.step || 0);
    } catch (e) {
      st.busy = false; if (my !== st.my || !st.on) return;
      D('FEHLER', 'KI: ' + e.message); addLog('ai', 'Fehler: ' + e.message);
      await speak('Das hat gerade nicht geklappt. Versuch es nochmal.'); if (st.on) listen();
    }
  }

  /* ---------- Zuhören ---------- */
  function listen() {
    if (!st.on) return;
    if (!SR) { setPhase('wait', 'Tippe oder sprich über die Tastatur'); const i = $('#caiin'); if (i) i.focus(); return; }
    stopRec();
    const r = new SR(); st.rec = r;
    r.lang = 'de-DE'; r.interimResults = true; r.continuous = false;
    if (V() && V().sess) V().sess('play-and-record');
    let final = '', heard = false;
    r.onresult = e => {
      heard = true; let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) { if (e.results[i].isFinal) final += e.results[i][0].transcript; else interim += e.results[i][0].transcript; }
      const i = $('#caiin'); if (i) i.value = (final + interim).trim();
    };
    r.onerror = e => {
      D(e.error === 'no-speech' ? 'mikro' : 'FEHLER', 'Spracherkennung: ' + e.error);
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { toast(V() ? V().HELP.mic : 'Bitte erlaube den Mikrofon-Zugriff', 'info'); st.quiet = 99; }
      else if (e.error === 'network') { toast('Spracherkennung braucht Internet', 'info'); st.quiet = 99; }
    };
    r.onend = () => {
      if (st.rec !== r) return;
      st.rec = null;
      const i = $('#caiin');
      D('mikro', final.trim() ? 'gehört: ' + final.trim() : 'nichts gehört');
      if (final.trim()) { st.quiet = 0; if (i) i.value = ''; handle(final); return; }
      if (!st.on) return;
      // Eine Weile still? Ein paar Mal weiter zuhören, dann warten, bis man aufs Mikrofon tippt
      if (!heard && ++st.quiet < 4) { listen(); return; }
      st.quiet = 0; setPhase('wait', 'Pausiert – tippe aufs Mikrofon');
    };
    setPhase('listen', 'Hört zu …');
    r.onstart = () => { clearTimeout(st.wd); st.wd = setTimeout(() => { if (st.rec === r) { try { r.stop(); } catch (e) { } setTimeout(() => { if (st.rec === r) { try { r.abort(); } catch (e) { } if (r.onend) r.onend(); } }, 1500); } }, 15000); };
    try { r.start(); } catch (e) { st.rec = null; setPhase('wait', 'Tippe aufs Mikrofon'); }
  }
  function stopRec() { clearTimeout(st.wd); const r = st.rec; st.rec = null; if (r) { try { r.abort(); } catch (e) { } } }

  /* ---------- Panel ---------- */
  function panel() {
    let p = $('#caipanel'); if (p) return p;
    document.body.insertAdjacentHTML('beforeend', '<div class="caipanel" id="caipanel" role="dialog" aria-label="KI-Koch">' +
      '<div class="caihead"><span class="caistate" id="caistate"><i></i><span>Bereit</span></span><b>KI-Koch</b><button class="iconbtn flat" data-cai="close" aria-label="KI-Koch beenden">' + ic('x') + '</button></div>' +
      '<div class="cailog" id="cailog"></div>' +
      '<form class="caiform" id="caiform"><input id="caiin" autocomplete="off" placeholder="Frage oder „weiter“"><button type="button" class="btn micbtn" id="caimic" data-cai="mic" aria-label="Sprechen">' + ic('mic') + '</button><button class="btn main" type="submit" aria-label="Senden">' + ic('send') + '</button></form></div>');
    renderLog();
    return $('#caipanel');
  }
  function start() {
    const m = location.hash.match(/^#\/koch\/([^/?]+)/); if (!m) return;
    st.on = true; st.id = decodeURIComponent(m[1]); st.my++; st.quiet = 0;
    if (st.hist.length && st.histId !== st.id) { st.hist = []; st.log = []; }
    st.histId = st.id; D('kikoch', 'gestartet');
    if (V()) setTimeout(() => V().natWarm(), 50);
    panel(); document.body.classList.add('caion'); markBtn();
    const first = !st.log.length;
    addLog('ai', first ? 'Hallo! Ich lese dir die Schritte vor und helfe dir. Sag „weiter“, wenn du so weit bist.' : 'Ich bin wieder da.');
    if (V()) V().stop();
    speak(first ? 'Hallo! Ich koche mit dir. Sag einfach weiter, wenn du so weit bist, oder frag mich etwas.' : 'Ich bin wieder da.')
      .then(() => st.on && $('.cookstep') ? readStep() : null).then(() => { if (st.on) listen(); });
  }
  function end(msg) {
    st.on = false; st.my++; stopRec();
    const done = () => { const p = $('#caipanel'); if (p) p.remove(); document.body.classList.remove('caion'); markBtn(); };
    if (msg) { addLog('ai', msg); speak(msg).then(done); } else { if (V()) V().stop(); done(); }
  }
  function markBtn() { $$('[data-cai="toggle"]').forEach(b => { b.classList.toggle('on', st.on); b.setAttribute('aria-pressed', st.on); }); }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-cai]'); if (!b) return;
    e.preventDefault();
    const a = b.dataset.cai;
    if (a === 'toggle') st.on ? end() : start();
    else if (a === 'close') end();
    else if (a === 'mic') { if (st.rec) { stopRec(); setPhase('wait', 'Pausiert – tippe aufs Mikrofon'); } else { if (V()) V().stop(); st.my++; st.quiet = 0; listen(); } }
  });
  document.addEventListener('submit', e => {
    if (e.target.id !== 'caiform') return;
    e.preventDefault();
    const i = $('#caiin'), t = i.value; i.value = ''; stopRec(); if (V()) V().stop(); handle(t);
  });
  // Kochmodus verlassen: KI-Koch beenden
  window.addEventListener('hashchange', () => { if (st.on && !/^#\/koch\//.test(location.hash)) end(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && st.rec) { stopRec(); setPhase('wait', 'Pausiert – tippe aufs Mikrofon'); } });

  async function announce(msg) {
    if (!st.on) return;
    st.my++; stopRec(); addLog('ai', msg);
    await speak(msg);
    if (st.on) listen();
  }
  window.CKCOOKAI = {
    announce,
    active: () => st.on,
    btn: () => '<button class="btn small caibtn' + (st.on ? ' on' : '') + '" data-cai="toggle" aria-pressed="' + st.on + '" title="Mit dem KI-Koch sprechen">' + ic('mic') + '<span>KI-Koch</span></button>'
  };
})();
