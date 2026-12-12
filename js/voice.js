/* Cookinary – Sprache: Vorlesen (Sprachausgabe) und Sprechen mit der KI (Spracherkennung) */
(function () {
  const { $, $$, ic, store, toast } = window.CK;
  const synth = window.speechSynthesis;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const canSpeak = !!(synth && window.SpeechSynthesisUtterance);

  /* ---------- Text für die Sprachausgabe aufbereiten ---------- */
  const UNITS = [[/(\d)\s*kg\b/g, '$1 Kilogramm'], [/(\d)\s*g\b/g, '$1 Gramm'], [/(\d)\s*ml\b/g, '$1 Milliliter'], [/(\d)\s*l\b/g, '$1 Liter'],
    [/\bEL\b/g, 'Esslöffel'], [/\bTL\b/g, 'Teelöffel'], [/\bStk\.?/g, 'Stück'], [/\bMin\.?(?=\s|$|[,;)])/g, 'Minuten'], [/\bStd\.?(?=\s|$|[,;)])/g, 'Stunden'],
    [/°\s?C\b/g, ' Grad'], [/(\d)\s*%/g, '$1 Prozent'], [/(\d)\s*[–-]\s*(\d)/g, '$1 bis $2'], [/\bca\./g, 'circa'], [/\bz\.\s?B\./g, 'zum Beispiel'],
    [/\bggf\./g, 'gegebenenfalls'], [/\bPort\./g, 'Portionen'], [/≈/g, 'etwa'], [/\s&\s/g, ' und '], [/×/g, 'mal'], [/½/g, 'einhalb'], [/¼/g, 'ein Viertel'], [/¾/g, 'drei Viertel']];
  function clean(t) {
    t = String(t || '').replace(/```[\s\S]*?```/g, ' ').replace(/\{\{([^}]*)\}\}/g, '$1').replace(/[*_#>`|]/g, ' ')
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/https?:\/\/\S+/g, ' ').replace(/\p{Extended_Pictographic}|️/gu, ' ');
    UNITS.forEach(([a, b]) => { t = t.replace(a, b); });
    return t.replace(/\s*\n+\s*/g, '. ').replace(/\.\s*\./g, '.').replace(/\s{2,}/g, ' ').trim();
  }
  // In kurze Stücke teilen: lange Texte brechen in manchen Browsern sonst ab
  function chunks(t) {
    const parts = t.match(/[^.!?;:]+[.!?;:]*\s*/g) || [t], out = [];
    let cur = '';
    parts.forEach(p => { if ((cur + p).length > 220 && cur) { out.push(cur); cur = p; } else cur += p; });
    if (cur.trim()) out.push(cur);
    return out.map(s => s.trim()).filter(s => /[\p{L}\d]/u.test(s));
  }

  /* ---------- Sprachausgabe ---------- */
  let voice = null, run = 0, speaking = null;
  function pickVoice() {
    if (!canSpeak) return;
    const vs = synth.getVoices().filter(v => /^de/i.test(v.lang));
    const pref = store.get('voicename', '');
    voice = vs.find(v => v.name === pref) || vs.find(v => /de[-_]AT/i.test(v.lang)) || vs.find(v => /google/i.test(v.name)) || vs.find(v => v.localService) || vs[0] || null;
  }
  if (canSpeak) { pickVoice(); synth.addEventListener && synth.addEventListener('voiceschanged', pickVoice); }

  // Liest Text vor. Gibt ein Promise zurück, das nach dem Vorlesen (oder Abbrechen) erfüllt ist.
  function say(text, opt) {
    opt = opt || {};
    if (!canSpeak) { toast('Dein Browser kann leider nicht vorlesen', 'info'); return Promise.resolve(false); }
    stop();
    const my = ++run, list = chunks(clean(text));
    if (!list.length) return Promise.resolve(false);
    speaking = opt.tag || 'x'; mark();
    return new Promise(res => {
      let i = 0;
      const next = () => {
        if (my !== run) return res(false);
        if (i >= list.length) { speaking = null; mark(); return res(true); }
        const u = new SpeechSynthesisUtterance(list[i++]);
        u.lang = voice ? voice.lang : 'de-DE'; if (voice) u.voice = voice;
        u.rate = store.get('voicerate', 1); u.pitch = store.get('voicepitch', 1);
        u.onend = next; u.onerror = next;
        synth.speak(u);
      };
      next();
    });
  }
  function stop() { run++; speaking = null; if (canSpeak) synth.cancel(); mark(); }
  // Knöpfe, die gerade vorlesen, hervorheben
  function mark() { $$('[data-v="read"],[data-v="say"],[data-v="cookread"],[data-v="vtest"]').forEach(b => b.classList.toggle('on', !!speaking && b.dataset.tag === speaking)); }

  /* ---------- Einstellungen: Stimme und Tempo ---------- */
  const nf = v => String(Math.round(v * 100) / 100).replace('.', ',');
  function voiceList() {
    const all = canSpeak ? synth.getVoices() : [], de = all.filter(v => /^de/i.test(v.lang));
    return (de.length ? de : all).slice().sort((a, b) => a.lang.localeCompare(b.lang) || a.name.localeCompare(b.name));
  }
  function langName(l) { return /AT/i.test(l) ? 'Österreich' : /CH/i.test(l) ? 'Schweiz' : /DE/i.test(l) ? 'Deutschland' : l; }
  function setHtml() {
    const vs = voiceList(), cur = voice ? voice.name : '', rate = store.get('voicerate', 1), pitch = store.get('voicepitch', 1);
    return '<div class="modal small vset"><div class="mhead"><div><span class="eyebrow">Vorlesen</span><h2>Stimme und Tempo</h2></div><button class="iconbtn flat" data-act="close" aria-label="Schließen">' + ic('x') + '</button></div>' +
      '<label class="f">Stimme' + (vs.length ? '<select id="vsname">' + vs.map(v => '<option value="' + CK.esc(v.name) + '"' + (v.name === cur ? ' selected' : '') + '>' + CK.esc(v.name.replace(/^(Microsoft|Google)\s+/, '').replace(/\s*-\s*German.*$/i, '')) + ' · ' + langName(v.lang) + (v.localService ? '' : ' (online)') + '</option>').join('') + '</select>'
        : '<small class="sidenote">Auf diesem Gerät wurden keine Stimmen gefunden. Am Handy unter Einstellungen → Allgemeine Verwaltung → Text-zu-Sprache eine deutsche Stimme installieren.</small>') + '</label>' +
      '<label class="f"><span class="vlab">Tempo <b id="vsratev">' + nf(rate) + '×</b></span><input type="range" id="vsrate" min="0.5" max="1.5" step="0.05" value="' + rate + '"><span class="vscale"><small>langsam</small><small>normal</small><small>schnell</small></span></label>' +
      '<label class="f"><span class="vlab">Tonhöhe <b id="vspitchv">' + nf(pitch) + '</b></span><input type="range" id="vspitch" min="0.5" max="1.5" step="0.05" value="' + pitch + '"><span class="vscale"><small>tiefer</small><small>normal</small><small>höher</small></span></label>' +
      '<div class="btns"><button class="btn main" data-v="vtest" data-tag="vtest">' + ic('play') + 'Probe hören</button><button class="btn" data-v="vreset">Zurücksetzen</button></div>' +
      '<p class="sidenote">Gilt nur für dieses Gerät, weil jedes Handy andere Stimmen hat. Mehr Stimmen bekommst du in den Android-Einstellungen unter „Text-zu-Sprache“.</p></div>';
  }
  function openSettings() {
    if (!canSpeak) { toast('Dein Browser kann leider nicht vorlesen', 'info'); return; }
    stop(); CK.openOverlay(setHtml());
    if (!voiceList().length) setTimeout(() => { if ($('.vset') && voiceList().length) { pickVoice(); CK.openOverlay(setHtml()); } }, 700);
  }
  const SAMPLE = 'Hallo! So klinge ich beim Vorlesen. Zwiebel in Würfel schneiden und in 2 Esslöffeln Öl 3 bis 4 Minuten glasig anschwitzen.';
  document.addEventListener('input', e => {
    if (e.target.id === 'vsrate') { store.set('voicerate', +e.target.value); $('#vsratev').textContent = nf(+e.target.value) + '×'; }
    if (e.target.id === 'vspitch') { store.set('voicepitch', +e.target.value); $('#vspitchv').textContent = nf(+e.target.value); }
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'vsname') { store.set('voicename', e.target.value); pickVoice(); say(SAMPLE, { tag: 'vtest' }); }
    if (e.target.id === 'vsrate' || e.target.id === 'vspitch') say(SAMPLE, { tag: 'vtest' });
  });

  /* ---------- Rezept vorlesen ---------- */
  function recipeText() {
    const title = ($('.banner-text h1') || {}).innerText || '';
    const ings = $$('.ings .ing').map(el => {
      const n = el.querySelector('span') ? el.querySelector('span').childNodes[0].textContent : '', q = (el.querySelector('.q') || {}).innerText || '';
      return (q.trim() ? q.trim() + ' ' : '') + n.trim();
    });
    const steps = $$('.steps .stepitem').map((el, i) => 'Schritt ' + (i + 1) + ': ' + ((el.querySelector('h3') || {}).innerText || '') + '. ' + ((el.querySelector('p') || {}).innerText || ''));
    return title + '. Zutaten: ' + ings.join(', ') + '. Zubereitung. ' + steps.join(' ');
  }

  /* ---------- Kochmodus ---------- */
  function cookText() {
    const step = $('.cookstep'); if (!step) return '';
    const now = $$('.cooknow div').map(d => { const s = d.querySelectorAll('span,b'); return (s[1] ? s[1].innerText + ' ' : '') + (s[0] ? s[0].innerText : ''); });
    const next = $('.cooknext');
    return (step.querySelector('.eyebrow') || {}).textContent + '. ' + (step.querySelector('h1') || {}).innerText + '. ' + (step.querySelector('.cooktext') || {}).innerText +
      (now.length ? '. Du brauchst: ' + now.join(', ') + '.' : '') + ($('[data-act="timer"]', step) ? ' Einen Timer kannst du unten starten.' : '');
  }
  function cookBtn() {
    if (!canSpeak) return '';
    const on = store.get('cookread', false);
    return '<button class="btn small voicebtn' + (on ? ' auto' : '') + '" data-v="cookread" data-tag="cook" title="Schritte automatisch vorlesen" aria-pressed="' + on + '">' + ic('volume') + '<span>' + (on ? 'Vorlesen an' : 'Vorlesen') + '</span></button>';
  }
  // nach jedem Schritt-Wechsel aus app.js aufgerufen
  function cookStep(done) {
    if (!store.get('cookread', false)) return;
    if (done) { say('Fertig! Guten Appetit!', { tag: 'cook' }); return; }
    setTimeout(() => { if ($('.cookstep')) say(cookText(), { tag: 'cook' }); }, 250);
  }

  /* ---------- Spracheingabe ---------- */
  let rec = null, talk = null; // talk = { form, input, log, count } solange ein Gespräch läuft
  function listening(on, input) {
    $$('[data-v="mic"]').forEach(b => { const me = b.dataset.f === (input && input.id); b.classList.toggle('on', on && me); b.setAttribute('aria-label', on && me ? 'Zuhören beenden' : 'Sprechen'); });
    if (input) input.placeholder = on ? 'Ich höre zu … sprich jetzt' : (input.dataset.ph || input.placeholder);
  }
  function listen(input) {
    if (!SR) {
      toast('Tipp: Tippe ins Textfeld und nutze das Mikrofon auf deiner Tastatur. Die Antwort wird dann vorgelesen.', 'info');
      store.set('voicechat', true); input.focus(); markChat(); return;
    }
    stop();
    if (!input.dataset.ph) input.dataset.ph = input.placeholder;
    const r = new SR();
    r.lang = 'de-AT'; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
    let final = '', base = input.value.trim();
    r.onresult = e => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) { if (e.results[i].isFinal) final += e.results[i][0].transcript; else interim += e.results[i][0].transcript; }
      input.value = (base ? base + ' ' : '') + (final + interim).trim();
    };
    r.onerror = e => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') toast('Bitte erlaube den Mikrofon-Zugriff für diese Seite', 'info');
      else if (e.error === 'network') toast('Spracherkennung braucht Internet', 'info');
      else if (e.error !== 'no-speech' && e.error !== 'aborted') toast('Spracherkennung: ' + e.error, 'info');
      if (e.error === 'no-speech' && talk) { talk = null; toast('Gespräch beendet', 'info'); }
    };
    r.onend = () => {
      rec = null; listening(false, input);
      const text = input.value.trim();
      if (final.trim() && text) {
        const form = input.closest('form'), log = form && form.parentElement.querySelector('.chatlog');
        talk = { input, log, count: log ? log.querySelectorAll('.msg.ai').length : 0 };
        if (form) form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
      }
    };
    rec = r; listening(true, input);
    try { r.start(); } catch (e) { rec = null; listening(false, input); }
  }
  function stopListen() { if (rec) { try { rec.abort(); } catch (e) { } rec = null; } talk = null; $$('[data-v="mic"]').forEach(b => b.classList.remove('on')); }

  // Neue KI-Antwort erkennen: vorlesen, und im Gespräch danach wieder zuhören
  function aiText(msg) {
    const b = msg.querySelector('.ai-body'); if (!b) return '';
    const c = b.cloneNode(true); c.querySelectorAll('.rprev,.rcprop,.rcres,button,.sayb').forEach(x => x.remove());
    let t = c.innerText;
    if (msg.querySelector('.rprev')) t += '. Das Rezept kannst du mit dem Knopf ins Kochbuch speichern.';
    if (msg.querySelector('.rcprop')) t += '. Den Vorschlag kannst du unten übernehmen.';
    return t;
  }
  function checkAnswer() {
    const auto = store.get('voicechat', false);
    $$('.chatlog').forEach(log => {
      const msgs = log.querySelectorAll('.msg.ai');
      // Vorlese-Knopf an jede Antwort
      msgs.forEach((m, i) => { const b = m.querySelector('.ai-body'); if (b && !b.classList.contains('typing') && !m.querySelector('.sayb') && canSpeak) b.insertAdjacentHTML('beforeend', '<button class="sayb" data-v="say" data-tag="m' + i + log.id + '" aria-label="Vorlesen" title="Vorlesen">' + ic('volume') + '</button>'); });
      const typing = log.querySelector('.typing');
      const n = Array.from(msgs).filter(m => !m.querySelector('.typing')).length;
      const prev = +(log.dataset.vn || -1); log.dataset.vn = n;
      if (typing || prev < 0 || n <= prev) return;
      const last = Array.from(msgs).filter(m => !m.querySelector('.typing')).pop();
      const inTalk = talk && talk.log === log;
      if (!inTalk && !auto) return;
      const tag = last.querySelector('.sayb') ? last.querySelector('.sayb').dataset.tag : 'ai';
      const t = last.classList.contains('err') ? 'Das hat leider nicht geklappt. ' + last.innerText : aiText(last);
      const input = inTalk ? talk.input : null;
      say(t, { tag }).then(ok => { if (ok && input && document.body.contains(input) && talk) listen(input); });
    });
  }
  new MutationObserver(() => { clearTimeout(checkAnswer.t); checkAnswer.t = setTimeout(checkAnswer, 60); }).observe(document.body, { childList: true, subtree: true });

  // Mikrofon- und Vorlese-Knöpfe in die Chat-Eingaben setzen
  function markChat() { const on = store.get('voicechat', false); $$('[data-v="autoread"]').forEach(b => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.title = on ? 'Antworten werden vorgelesen' : 'Antworten vorlesen'; }); }
  function chatBtns(inputId) {
    return '<button type="button" class="btn micbtn" data-v="mic" data-f="' + inputId + '" aria-label="Sprechen" title="Sprechen – die Antwort wird vorgelesen">' + ic('mic') + '</button>';
  }
  function chatHead() {
    return canSpeak ? '<button type="button" class="voicetog" data-v="autoread" aria-pressed="false">' + ic('volume') + '<span>Antworten vorlesen</span></button>' : '';
  }

  /* ---------- Klicks ---------- */
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-v]'); if (!b) return;
    const v = b.dataset.v;
    if (v === 'read') { e.preventDefault(); if (speaking === 'recipe') stop(); else say(recipeText(), { tag: 'recipe' }); }
    else if (v === 'say') { e.preventDefault(); const m = b.closest('.msg'); if (speaking === b.dataset.tag) stop(); else say(aiText(m), { tag: b.dataset.tag }); }
    else if (v === 'cookread') {
      e.preventDefault();
      const on = !store.get('cookread', false); store.set('cookread', on);
      b.classList.toggle('auto', on); b.setAttribute('aria-pressed', on); b.querySelector('span').textContent = on ? 'Vorlesen an' : 'Vorlesen';
      if (on) say(cookText(), { tag: 'cook' }); else stop();
    }
    else if (v === 'mic') { e.preventDefault(); const inp = document.getElementById(b.dataset.f); if (!inp) return; if (rec || talk) { stopListen(); stop(); listening(false, inp); } else listen(inp); }
    else if (v === 'vset') { e.preventDefault(); openSettings(); }
    else if (v === 'vtest') { e.preventDefault(); if (speaking === 'vtest') stop(); else say(SAMPLE, { tag: 'vtest' }); }
    else if (v === 'vreset') { e.preventDefault(); store.set('voicename', ''); store.set('voicerate', 1); store.set('voicepitch', 1); pickVoice(); CK.openOverlay(setHtml()); say(SAMPLE, { tag: 'vtest' }); }
    else if (v === 'autoread') { e.preventDefault(); const on = !store.get('voicechat', false); store.set('voicechat', on); markChat(); if (!on) stop(); toast(on ? 'Antworten werden vorgelesen' : 'Vorlesen aus', 'info'); }
  });
  // Seitenwechsel: Vorlesen und Zuhören beenden
  window.addEventListener('hashchange', () => { stopListen(); stop(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { stopListen(); } });

  window.CKVOICE = { openSettings, say, stop, clean, canSpeak, canListen: !!SR, cookBtn, cookStep, chatBtns, chatHead, markChat,
    readBtn: () => canSpeak ? '<span class="vgroup"><button class="btn small voicebtn" data-v="read" data-tag="recipe">' + ic('volume') + '<span>Vorlesen</span></button><button class="iconbtn flat" data-v="vset" aria-label="Stimme und Tempo" title="Stimme und Tempo">' + ic('settings') + '</button></span>' : '',
    setRow: () => canSpeak ? '<a href="#" class="mrow" data-v="vset"><span class="mic">' + ic('volume') + '</span><span><b>Vorlesen</b><small>Stimme und Tempo einstellen</small></span></a>' : '' };
})();
