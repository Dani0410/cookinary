/* Cookinary – Diagnose: Protokoll und Selbsttest für Vorlesen, Mikrofon und KI-Koch.
   Bleibt nur auf diesem Gerät (wird nicht synchronisiert). */
(function () {
  const KEY = 'ck_diaglog';
  let log = [];
  try { log = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { log = []; }
  let saveT = null;
  function add(kind, msg) {
    const d = new Date();
    log.push([d.toTimeString().slice(0, 8), kind, String(msg).slice(0, 160)]);
    if (log.length > 80) log = log.slice(-80);
    clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(log)); } catch (e) { } }, 300);
  }
  window.addEventListener('error', e => add('FEHLER', (e.message || 'Skriptfehler') + (e.filename ? ' @' + e.filename.split('/').pop().split('?')[0] + ':' + e.lineno : '')));
  window.addEventListener('unhandledrejection', e => add('FEHLER', 'Promise: ' + (e.reason && e.reason.message || e.reason)));
  add('start', 'Seite geladen ' + ((document.querySelector('script[src*="app.js"]') || {}).src || '').split('v=')[1]);

  const W = ms => new Promise(r => setTimeout(r, ms));
  const withTime = (p, ms) => Promise.race([p, W(ms).then(() => { throw new Error('Zeitüberschreitung nach ' + ms / 1000 + ' s'); })]);

  function info() {
    const n = navigator, SR = window.SpeechRecognition || window.webkitSpeechRecognition, V = window.CKVOICE;
    const ua = n.userAgent, ios = /OS (\d+[_\d]*) like Mac/.exec(ua), br = ios ? 'iPhone iOS ' + ios[1].replace(/_/g, '.') :  /SamsungBrowser\/([\d.]+)/.exec(ua) ? 'Samsung Internet ' + /SamsungBrowser\/([\d.]+)/.exec(ua)[1] : /Chrome\/([\d.]+)/.exec(ua) ? 'Chrome ' + /Chrome\/([\d]+)/.exec(ua)[1] : ua.slice(0, 60);
    const andr = /Android ([\d.]+)/.exec(ua);
    return [
      ['Browser', br + (andr ? ' · Android ' + andr[1] : '') + (matchMedia('(display-mode: standalone)').matches ? ' · als App' : '')],
      ['Gerät', (n.hardwareConcurrency || '?') + ' Kerne · ' + (n.deviceMemory ? n.deviceMemory + ' GB RAM' : 'RAM unbekannt')],
      ['Netz', n.onLine ? ((n.connection && (n.connection.type || n.connection.effectiveType)) || 'online') : 'offline'],
      ['Audio-Steuerung', navigator.audioSession ? 'vorhanden (' + navigator.audioSession.type + ')' : 'nicht nötig'],
      ['Spracherkennung', SR ? 'vorhanden' : 'fehlt (Tastatur-Mikrofon nutzen)'],
      ['Handy-Stimmen', window.speechSynthesis ? speechSynthesis.getVoices().filter(v => /^de/i.test(v.lang)).length + ' deutsche' : 'keine'],
      ['Thorsten', V && V.natState ? (s => s.have ? (s.on ? 'geladen, aktiv' : 'geladen, aus') : s.dl ? 'lädt ' + s.pct + ' %' : 'nicht geladen')(V.natState()) : '?'],
      ['KI-Schlüssel', window.CKAI && CKAI.ready() ? 'vorhanden' : 'fehlt']
    ];
  }

  // Selbsttest: prüft Schritt für Schritt, was auf diesem Gerät funktioniert
  async function selftest(out) {
    const row = (n, ok, t) => { out(n, ok, t); add('test', n + ': ' + (ok ? 'ok ' : 'FEHLER ') + t); };
    const V = window.CKVOICE;
    // 1. Ton
    try {
      if (window.CKVOICE && CKVOICE.sess) CKVOICE.sess('playback');
      const C = window.AudioContext || window.webkitAudioContext, c = new C();
      await withTime(c.resume(), 3000);
      row('Tonausgabe', c.state === 'running', c.state === 'running' ? 'läuft' : 'Status ' + c.state);
      c.close();
    } catch (e) { row('Tonausgabe', false, e.message); }
    // 2. Handy-Stimme
    if (window.speechSynthesis) {
      try {
        const t0 = performance.now();
        await withTime(new Promise((res, rej) => { const u = new SpeechSynthesisUtterance('Test.'); u.lang = 'de-DE'; u.onend = res; u.onerror = e => rej(new Error(e.error || 'Fehler')); speechSynthesis.cancel(); speechSynthesis.speak(u); }), 8000);
        row('Handy-Stimme', true, Math.round(performance.now() - t0) + ' ms'); CK.store.set('synthbad', false);
      } catch (e) { row('Handy-Stimme', false, e.message + (window.CKVOICE && CKVOICE.natState().have ? ' – Thorsten übernimmt' : '')); CK.store.set('synthbad', true); }
    } else row('Handy-Stimme', false, 'nicht vorhanden');
    // 3. Thorsten
    const s = V && V.natState ? V.natState() : null;
    if (s && s.have) {
      try {
        const r = await withTime(V.natTest(), 90000);
        row('Thorsten starten', true, r.init + ' ms');
        row('Thorsten Satz rechnen', r.speak < r.audio * 1000 * 1.5, r.speak + ' ms für ' + r.audio.toFixed(1) + ' s Sprache' + (r.speak > r.audio * 1000 ? ' – langsamer als Echtzeit' : ''));
      } catch (e) { row('Thorsten', false, e.message); }
    } else row('Thorsten', false, 'nicht geladen');
    // 4. Mikrofon / Spracherkennung (nur kurz, ohne Sprechen)
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) {
      try {
        const r = new SR(); r.lang = 'de-DE';
        const res = await withTime(new Promise(res => { let err = ''; r.onerror = e => { err = e.error; }; r.onstart = () => setTimeout(() => { try { r.stop(); } catch (x) { } }, 2500); r.onend = () => res(err); r.start(); }), 10000);
        row('Spracherkennung', !res || res === 'no-speech' || res === 'aborted', res && res !== 'no-speech' && res !== 'aborted' ? 'Fehler: ' + res : 'startet');
      } catch (e) { row('Spracherkennung', false, e.message); }
    } else row('Spracherkennung', false, 'fehlt – im KI-Koch tippen oder Tastatur-Mikrofon nutzen');
    // 5. KI
    if (window.CKAI && CKAI.ready()) {
      try { const t0 = performance.now(); await withTime(CKAI.json('Antworte nur als JSON {"ok":true}', 'Test'), 25000); row('KI (Gemini)', true, Math.round(performance.now() - t0) + ' ms'); }
      catch (e) { row('KI (Gemini)', false, e.message); }
    } else row('KI (Gemini)', false, 'kein Schlüssel gespeichert');
  }

  function html() {
    return '<div class="modal small vset diag"><div class="mhead"><div><span class="eyebrow">Hilfe bei Problemen</span><h2>Diagnose</h2></div><button class="iconbtn flat" data-act="close" aria-label="Schließen">' + CK.ic('x') + '</button></div>' +
      '<p class="sidenote">Wenn etwas hakt: „Test starten“ tippen, kurz warten und dann einen Screenshot schicken.</p>' +
      '<div class="dgrid">' + info().map(([k, v]) => '<span>' + k + '</span><b>' + CK.esc(v) + '</b>').join('') + '</div>' +
      '<div class="btns"><button class="btn main" data-dg="test">' + CK.ic('play') + 'Test starten</button><button class="btn" data-dg="copy">Kopieren</button></div>' +
      '<div class="dtest" id="dtest"></div>' +
      '<details class="dlog"><summary>Protokoll (' + log.length + ')</summary><div>' + log.slice().reverse().map(l => '<p class="' + (/FEHLER|zu langsam|blockiert/.test(l[1] + l[2]) ? 'bad' : '') + '"><small>' + l[0] + '</small> <b>' + CK.esc(l[1]) + '</b> ' + CK.esc(l[2]) + '</p>').join('') + '</div></details>' +
      '<button class="linkbtn" data-dg="clear">' + CK.ic('trash') + 'Protokoll leeren</button></div>';
  }
  function open() { CK.openOverlay(html()); }
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-dg]'); if (!b) return;
    e.preventDefault();
    if (b.dataset.dg === 'open') open();
    else if (b.dataset.dg === 'test') {
      if (b.disabled) return; b.disabled = true;
      const box = document.getElementById('dtest'); box.innerHTML = '<p class="sidenote">Test läuft … (bis zu 1 Minute)</p>';
      const out = (n, ok, t) => { box.insertAdjacentHTML('beforeend', '<p class="' + (ok ? 'ok' : 'bad') + '">' + (ok ? '✓' : '✗') + ' <b>' + CK.esc(n) + '</b> ' + CK.esc(t) + '</p>'); };
      await selftest(out);
      box.insertAdjacentHTML('beforeend', '<p class="sidenote">Fertig.</p>'); b.disabled = false;
    }
    else if (b.dataset.dg === 'copy') {
      const txt = info().map(r => r.join(': ')).join('\n') + '\n\n' + Array.from(document.querySelectorAll('#dtest p')).map(p => p.textContent).join('\n') + '\n\n' + log.slice(-40).map(l => l.join(' ')).join('\n');
      try { await navigator.clipboard.writeText(txt); CK.toast('Kopiert – einfach im Chat einfügen', 'check'); } catch (x) { CK.toast('Kopieren ging nicht – bitte Screenshot machen', 'info'); }
    }
    else if (b.dataset.dg === 'clear') { log = []; localStorage.removeItem(KEY); open(); }
  });

  /* ---------- Als App installieren (iPhone und Android) ---------- */
  let bip = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); bip = e; });
  window.addEventListener('appinstalled', () => { bip = null; add('start', 'als App installiert'); CK.toast('Cookinary ist jetzt auf deinem Startbildschirm', 'check'); });
  const isApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  function installHtml() {
    const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const sam = /SamsungBrowser/.test(ua), fx = /Firefox|FxiOS/.test(ua), crios = /CriOS/.test(ua);
    const steps = ios ? (crios || fx ? ['In Safari öffnen ist am zuverlässigsten – oder:', 'Auf das Teilen-Symbol (Quadrat mit Pfeil) tippen.', '„Zum Home-Bildschirm“ wählen.', '„Hinzufügen“ tippen.']
      : ['Unten (oder oben) auf das Teilen-Symbol tippen – das Quadrat mit dem Pfeil nach oben.', 'Nach unten scrollen und „Zum Home-Bildschirm“ wählen.', 'Oben rechts „Hinzufügen“ tippen.'])
      : sam ? ['Unten rechts auf das Menü ☰ tippen.', '„Seite hinzufügen zu“ → „Startbildschirm“ wählen.', 'Fehlt „Startbildschirm“: lange auf den Startbildschirm drücken → Einstellungen → „Startbildschirmlayout sperren“ ausschalten.']
        : ['Oben rechts auf die drei Punkte ⋮ tippen.', '„App installieren“ oder „Zum Startbildschirm hinzufügen“ wählen.', 'Mit „Installieren“ bestätigen.'];
    return '<div class="modal small"><div class="mhead"><div><span class="eyebrow">' + (ios ? 'iPhone' : 'Android') + '</span><h2>Als App installieren</h2></div><button class="iconbtn flat" data-act="close" aria-label="Schließen">' + CK.ic('x') + '</button></div>' +
      (bip ? '<button class="btn main" data-dg="install">' + CK.ic('download') + 'Jetzt installieren</button><p class="sidenote">Oder von Hand:</p>' : '') +
      '<ol class="fixlist">' + steps.map(s => '<li>' + CK.esc(s) + '</li>').join('') + '</ol>' +
      '<p class="sidenote">Danach startet Cookinary wie eine App, ohne Adressleiste und auch offline. Deine Rezepte bleiben in dem Browser, mit dem du installierst – sonst einmal unter Mehr → Synchronisieren verbinden.</p></div>';
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-dg="installhelp"],[data-dg="install"]'); if (!b) return;
    e.preventDefault();
    if (b.dataset.dg === 'installhelp') CK.openOverlay(installHtml());
    else if (bip) { bip.prompt(); const r = await bip.userChoice.catch(() => null); bip = null; if (r && r.outcome === 'accepted') CK.closeOverlay(); }
  });
  const installRow = () => isApp() ? '' : '<a href="#" class="mrow" data-dg="installhelp"><span class="mic">' + CK.ic('download') + '</span><span><b>Als App installieren</b><small>Auf den Startbildschirm – iPhone und Android</small></span></a>';

  window.CKDIAG = { log: add, open, installRow };
})();
