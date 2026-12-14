/* Cookinary – Sprache: Vorlesen (Sprachausgabe) und Sprechen mit der KI (Spracherkennung) */
(function () {
  const { $, $$, ic, store, toast } = window.CK;
  const synth = window.speechSynthesis;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const canSynth = !!(synth && window.SpeechSynthesisUtterance);
  const canNat = typeof WebAssembly === 'object' && 'caches' in window && !!window.Worker && !!(window.AudioContext || window.webkitAudioContext);
  const canSpeak = canSynth || canNat;
  const D = (k, m) => { if (window.CKDIAG) CKDIAG.log(k, m); };
  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const OS = isIOS ? 'ios' : /Android/i.test(navigator.userAgent) ? 'android' : 'other';
  const SAMSUNG = /SamsungBrowser/i.test(navigator.userAgent);
  // Hinweise passend zum Gerät
  const HELP = {
    voices: OS === 'ios' ? 'Mehr Stimmen: iPhone-Einstellungen → Bedienungshilfen → Gesprochene Inhalte → Stimmen → Deutsch.'
      : OS === 'android' ? 'Mehr Stimmen: Android-Einstellungen → Allgemeine Verwaltung → Text-zu-Sprache (bei Google: „Sprachdaten installieren“).'
        : 'Mehr Stimmen bekommst du in den Sprach-Einstellungen deines Geräts.',
    mic: OS === 'ios' ? 'Mikrofon erlauben: iPhone-Einstellungen → Datenschutz & Sicherheit → Mikrofon bzw. Einstellungen → Safari → Mikrofon → „Erlauben“.'
      : OS === 'android' ? (SAMSUNG ? 'Mikrofon erlauben: Menü ☰ → Einstellungen → Websites und Downloads → Website-Berechtigungen → Mikrofon.' : 'Mikrofon erlauben: auf das Schloss bzw. ⓘ neben der Adresse tippen → Berechtigungen → Mikrofon.')
        : 'Bitte erlaube den Mikrofon-Zugriff für diese Seite.',
    wifi: OS === 'android' ? 'Am besten im WLAN – dort lädt Cookinary sie auch von selbst.' : 'Am besten im WLAN laden.'
  };
  // Handy-Stimme funktioniert nicht (z. B. iPhone-App vom Home-Bildschirm): merken und nicht mehr darauf ausweichen
  const synthBad = () => !canSynth || store.get('synthbad', false) || (isIOS && standalone && store.get('synthbad', null) !== false);
  // iPhone: nach dem Mikrofon den Ton wieder auf den Lautsprecher legen
  function sess(t) { try { if (navigator.audioSession && navigator.audioSession.type !== t) navigator.audioSession.type = t; } catch (e) { } }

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
  function chunks(t, max, firstShort) {
    const parts = t.match(/[^.!?;:]+[.!?;:]*\s*/g) || [t], out = [];
    let cur = '';
    parts.forEach(p => { if (cur && ((cur + p).length > (max || 220) || (firstShort && !out.length))) { out.push(cur); cur = p; } else cur += p; });
    if (cur.trim()) out.push(cur);
    return out.map(s => s.trim()).filter(s => /[\p{L}\d]/u.test(s));
  }

  /* ---------- Sprachausgabe ---------- */
  let voice = null, run = 0, speaking = null;
  function pickVoice() {
    if (!canSynth) return;
    const vs = synth.getVoices().filter(v => /^de/i.test(v.lang));
    const pref = store.get('voicename', '');
    voice = vs.find(v => v.name === pref) || vs.find(v => /de[-_]AT/i.test(v.lang)) || vs.find(v => /google/i.test(v.name)) || vs.find(v => v.localService) || vs[0] || null;
  }
  if (canSynth) { pickVoice(); synth.addEventListener && synth.addEventListener('voiceschanged', pickVoice); }

  /* ---------- Natürliche Stimme: Piper „Thorsten“, läuft komplett auf dem Gerät ---------- */
  const VC = 'cookinary-voice';
  const HF = 'https://huggingface.co/rhasspy/piper-voices/resolve/main/de/de_DE/thorsten/medium/de_DE-thorsten-medium.onnx';
  const PH = 'https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize';
  const OR = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.18.0/dist/';
  const NFILES = { cfg: HF + '.json', ort: OR + 'ort.wasm.min.js', phJs: PH + '.js', phWasm: PH + '.wasm', ortWasm: OR + 'ort-wasm-simd.wasm', phData: PH + '.data', model: HF };
  const NSIZE = { cfg: 7e3, ort: 143e3, phJs: 121e3, phWasm: 635e3, ortWasm: 10.6e6, phData: 18.1e6, model: 63.2e6 };
  const NTOTAL = Object.values(NSIZE).reduce((a, b) => a + b, 0);
  const nat = { have: null, dl: null, pct: 0, err: '', worker: null, ready: null, ctx: null, src: null, n: 0, cbs: {}, broken: false };
  const natOn = () => !!nat.have && (!nat.broken || synthBad()) && (store.get('voicenat', true) || synthBad());
  async function natHave() {
    if (!canNat) return (nat.have = false);
    try { const c = await caches.open(VC); nat.have = (await Promise.all(Object.values(NFILES).map(u => c.match(u)))).every(Boolean); } catch (e) { nat.have = false; }
    return nat.have;
  }
  async function natDownload(quiet) {
    if (nat.dl) return nat.dl;
    nat.err = ''; nat.pct = 0;
    nat.dl = (async () => {
      try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { }
      const c = await caches.open(VC), got = {};
      let shown = -1;
      const prog = () => { nat.pct = Math.min(99, Math.floor(Object.values(got).reduce((a, b) => a + b, 0) / NTOTAL * 100)); if (nat.pct !== shown) { shown = nat.pct; natUi(); } };
      for (const [k, u] of Object.entries(NFILES)) {
        if (await c.match(u)) { got[k] = NSIZE[k]; prog(); continue; }
        const r = await fetch(u);
        if (!r.ok) throw new Error('Laden fehlgeschlagen (Fehler ' + r.status + ')');
        const rd = r.body.getReader(), parts = [];
        let n = 0;
        for (; ;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; got[k] = Math.min(n, NSIZE[k]); prog(); }
        await c.put(u, new Response(new Blob(parts), { headers: { 'Content-Type': r.headers.get('Content-Type') || 'application/octet-stream' } }));
        got[k] = NSIZE[k]; prog();
      }
      nat.have = true; nat.broken = false; nat.pct = 100; store.set('voicenat', true);
      if (!quiet || !$('#natbox')) toast('Die natürliche Stimme ist bereit', 'check');
      return true;
    })().catch(e => { nat.err = /fetch|network/i.test(e.message) ? 'Keine Verbindung – bitte später nochmal probieren.' : e.message; if (!quiet) toast('Stimme: ' + nat.err, 'info'); return false; })
      .finally(() => { nat.dl = null; natUi(); });
    natUi();
    return nat.dl;
  }
  async function natDelete() {
    natStop(); if (nat.worker) { try { nat.worker.terminate(); } catch (e) { } }
    nat.worker = null; nat.ready = null; nat.have = false;
    store.set('voicenatauto', false);
    try { await caches.delete(VC); } catch (e) { }
    natUi(); toast('Die natürliche Stimme wurde vom Gerät gelöscht', 'trash');
  }
  function natCall(m, ms) {
    return new Promise((res, rej) => {
      const id = ++nat.n, w = nat.worker;
      const t = setTimeout(() => { delete nat.cbs[id]; D('FEHLER', 'Thorsten ' + m.type + ' zu langsam (' + (ms || 20000) / 1000 + ' s)'); natKill(); rej(new Error('zu langsam')); }, ms || 20000);
      nat.cbs[id] = d => { clearTimeout(t); d.ok ? res(d) : rej(new Error(d.err)); };
      try { w.postMessage(Object.assign({ id }, m)); } catch (e) { clearTimeout(t); delete nat.cbs[id]; rej(e); }
    });
  }
  function natKill() { const w = nat.worker; nat.worker = null; nat.ready = null; if (w) { try { w.terminate(); } catch (e) { } } }
  // Stimme starten (Modell aus dem Speicher laden). Läuft im Hintergrund, damit die Seite flüssig bleibt.
  function natStart() {
    if (nat.ready) return nat.ready;
    const v = (($('script[src*="voice.js"]') || {}).src || '').split('?')[1] || '';
    nat.worker = new Worker('js/piper-worker.js?' + v);
    nat.worker.onmessage = e => { const cb = nat.cbs[e.data.id]; delete nat.cbs[e.data.id]; if (cb) cb(e.data); };
    nat.worker.onerror = ev => { D('FEHLER', 'Thorsten abgestürzt ' + (ev && ev.message || '')); const cbs = nat.cbs; nat.cbs = {}; Object.values(cbs).forEach(cb => cb({ ok: false, err: 'Die Stimme konnte nicht starten' })); };
    const t0 = Date.now(); D('stimme', 'Thorsten startet');
    nat.ready = natCall({ type: 'init', files: NFILES }, 60000).then(d => { D('stimme', 'Thorsten bereit nach ' + (Date.now() - t0) + ' ms'); return d; }).catch(e => { D('FEHLER', 'Thorsten Start: ' + e.message); natKill(); throw e; });
    return nat.ready;
  }
  function natSay(list, my) {
    sess('playback');
    if (!nat.ctx || nat.ctx.state === 'closed') { const C = window.AudioContext || window.webkitAudioContext; nat.ctx = new C(); }
    if (nat.ctx.state !== 'running') { D('ton', 'Tonausgabe war ' + nat.ctx.state); const p = nat.ctx.resume(); if (p && p.catch) p.catch(() => null); }
    const rate = store.get('voicerate', 1);
    const gen = i => natStart().then(() => natCall({ type: 'speak', text: list[i], rate }, 8000 + list[i].length * 120));
    return new Promise(res0 => {
      const res = v => { if (nat.end === res) nat.end = null; res0(v); }; nat.end = res;
      let pending = gen(0);
      const play = i => {
        if (my !== run) return res(false);
        if (i >= list.length) { speaking = null; mark(); return res(true); }
        pending.then(d => {
          if (my !== run) return res(false);
          if (i + 1 < list.length) pending = gen(i + 1); // nächsten Satz schon berechnen, während dieser läuft
          if (!d.pcm || !d.pcm.length) return play(i + 1);
          if (nat.ctx.state !== 'running') {
            return ctxReady().then(() => playBuf(d, i));
          }
          playBuf(d, i);
        }).catch(e => fail(e, i));
      };
      const playBuf = (d, i) => {
          if (my !== run) return res(false);
          const buf = nat.ctx.createBuffer(1, d.pcm.length, d.sr); buf.copyToChannel(d.pcm, 0);
          const s = nat.ctx.createBufferSource(); s.buffer = buf; s.connect(nat.ctx.destination);
          let doneOnce = false;
          const fin = () => { if (doneOnce) return; doneOnce = true; clearTimeout(wd); if (nat.src === s) nat.src = null; play(i + 1); };
          const wd = setTimeout(() => { if (nat.ctx.state !== 'running') { nat.broken = true; D('FEHLER', 'Wiedergabe blockiert (' + nat.ctx.state + ')'); toast('Die Wiedergabe wurde blockiert – ich nehme die Handy-Stimme', 'info'); } else D('ton', 'Wiedergabe-Ende nicht gemeldet'); try { s.onended = null; s.stop(); } catch (e) { } if (my === run && nat.broken && !synthBad()) { doneOnce = true; nat.src = null; synthSay(chunks(list.slice(i).join(' ')), my).then(res); } else fin(); }, buf.duration * 1000 / (s.playbackRate.value || 1) + 4000);
          s.onended = fin;
          nat.src = s; s.start();
      };
      const fail = (e, i) => {
          if (my !== run) return res(false);
          nat.broken = true; D('FEHLER', 'Thorsten: ' + e.message + ' → Handy-Stimme');
          if (synthBad()) { nat.broken = false; speaking = null; mark(); toast('Thorsten hatte einen Hänger (' + e.message + ') – bitte nochmal tippen', 'info'); return res(false); }
          toast('Die natürliche Stimme hat nicht geklappt (' + e.message + '). Ich nehme die Handy-Stimme.', 'info');
          synthSay(chunks(list.slice(i).join(' ')), my).then(res);
      };
      play(0);
    });
  }
  // Tonausgabe wecken; klappt das nicht, eine neue anlegen (iPhone nach dem Mikrofon)
  async function ctxReady() {
    sess('playback');
    try { await Promise.race([nat.ctx.resume(), new Promise(r => setTimeout(r, 1200))]); } catch (e) { }
    if (nat.ctx.state !== 'running') {
      D('ton', 'Tonausgabe neu angelegt (' + nat.ctx.state + ')');
      try { nat.ctx.close(); } catch (e) { }
      const C = window.AudioContext || window.webkitAudioContext; nat.ctx = new C();
      try { await Promise.race([nat.ctx.resume(), new Promise(r => setTimeout(r, 1200))]); } catch (e) { }
    }
  }
  async function natTest() {
    const t0 = Date.now(), was = !!nat.ready; await natStart();
    const t1 = Date.now(), d = await natCall({ type: 'speak', text: 'Zwiebel in Würfel schneiden und in zwei Esslöffeln Öl glasig anschwitzen.', rate: 1 }, 30000);
    return { init: was ? 0 : t1 - t0, speak: Date.now() - t1, audio: d.pcm.length / d.sr };
  }
  function natStop() { const f = nat.end; nat.end = null; if (f) f(false); if (nat.src) { const s = nat.src; nat.src = null; s.onended = null; try { s.stop(); } catch (e) { } } }
  // Vorwärmen, wenn eine Seite mit Vorlesen geöffnet wird
  function natWarm() { if (natOn() && /^#\/koch\//.test(location.hash) && (store.get('cookread', false) || (window.CKCOOKAI && CKCOOKAI.active()))) natStart().catch(() => null); }
  natHave().then(have => {
    natWarm();
    // Im WLAN einmalig von selbst laden
    const cn = navigator.connection;
    if (!have && canNat && store.get('voicenatauto', true) && cn && /wifi|ethernet/.test(cn.type || '') && !cn.saveData)
      setTimeout(() => { if (!nat.have && !nat.dl) { toast('Die natürliche Vorlese-Stimme wird im WLAN geladen …', 'download'); natDownload(true); } }, 8000);
  });
  window.addEventListener('hashchange', () => setTimeout(natWarm, 300));

  // Liest Text vor. Gibt ein Promise zurück, das nach dem Vorlesen (oder Abbrechen) erfüllt ist.
  function say(text, opt) {
    opt = opt || {};
    if (!canSpeak) { toast('Dein Browser kann leider nicht vorlesen', 'info'); return Promise.resolve(false); }
    stop();
    const my = ++run, txt = clean(text), useNat = natOn() || (nat.have && synthBad());
    const list = useNat ? chunks(txt, 180, true) : chunks(txt);
    if (!list.length) return Promise.resolve(false);
    speaking = opt.tag || 'x'; mark();
    if (useNat) return natSay(list, my);
    if (synthBad()) {
      speaking = null; mark();
      if (canNat && !nat.dl) CK.ask('Zum Vorlesen braucht Cookinary auf diesem Gerät die natürliche Stimme „Thorsten“.\nEinmalig ca. 93 MB laden? ' + HELP.wifi, { ok: 'Jetzt laden', danger: false, dismiss: true }).then(ok => { if (ok) { store.set('voicenatauto', true); natDownload(false); } });
      else if (nat.dl) toast('Die Stimme lädt noch (' + nat.pct + ' %) …', 'download');
      return Promise.resolve(false);
    }
    if (canNat && !nat.have && !store.get('voicehint', false)) { store.set('voicehint', true); setTimeout(() => toast('Tipp: Unter Mehr → Vorlesen gibt es eine viel natürlichere Stimme – gratis', 'sparkles'), 1500); }
    return synthSay(list, my);
  }
  function synthSay(list, my) {
    return new Promise(res => {
      let i = 0;
      const next = () => {
        if (my !== run) return res(false);
        if (i >= list.length) { speaking = null; mark(); return res(true); }
        const u = new SpeechSynthesisUtterance(list[i++]);
        u.lang = voice ? voice.lang : 'de-DE'; if (voice) u.voice = voice;
        u.rate = store.get('voicerate', 1); u.pitch = store.get('voicepitch', 1);
        let fired = false, began = false;
        u.onstart = () => { began = true; if (store.get('synthbad', null) !== false) store.set('synthbad', false); };
        const go = () => { if (fired) return; fired = true; clearTimeout(wd); next(); };
        const wd = setTimeout(() => { D('ton', 'Handy-Stimme meldet kein Ende'); if (!began && !synth.speaking) { store.set('synthbad', true); D('FEHLER', 'Handy-Stimme spricht nicht – ab jetzt Thorsten'); if (nat.have) { fired = true; store.set('voicenat', true); nat.broken = false; return natSay(chunks(list.slice(i - 1).join(' '), 180, true), my).then(res); } } if (!synth.speaking) go(); else setTimeout(go, 4000); }, 3000 + u.text.length * 110 / (u.rate || 1));
        u.onerror = e => { D('FEHLER', 'Handy-Stimme: ' + (e && e.error)); go(); };
        u.onend = go;
        synth.speak(u);
      };
      next();
    });
  }
  function stop() { run++; speaking = null; natStop(); if (canSynth) synth.cancel(); mark(); }
  // Knöpfe, die gerade vorlesen, hervorheben
  function mark() { $$('[data-v="read"],[data-v="say"],[data-v="cookread"],[data-v="vtest"]').forEach(b => b.classList.toggle('on', !!speaking && b.dataset.tag === speaking)); }

  /* ---------- Einstellungen: Stimme und Tempo ---------- */
  const nf = v => String(Math.round(v * 100) / 100).replace('.', ',');
  function voiceList() {
    const all = canSynth ? synth.getVoices() : [], de = all.filter(v => /^de/i.test(v.lang));
    return (de.length ? de : all).slice().sort((a, b) => a.lang.localeCompare(b.lang) || a.name.localeCompare(b.name));
  }
  function langName(l) { return /AT/i.test(l) ? 'Österreich' : /CH/i.test(l) ? 'Schweiz' : /DE/i.test(l) ? 'Deutschland' : l; }
  function setHtml() {
    const vs = voiceList(), cur = voice ? voice.name : '', rate = store.get('voicerate', 1), pitch = store.get('voicepitch', 1);
    return '<div class="modal small vset"><div class="mhead"><div><span class="eyebrow">Vorlesen</span><h2>Stimme und Tempo</h2></div><button class="iconbtn flat" data-act="close" aria-label="Schließen">' + ic('x') + '</button></div>' +
      natHtml() +
      '<label class="f"><span class="vlab">Tempo <b id="vsratev">' + nf(rate) + '×</b></span><input type="range" id="vsrate" min="0.5" max="1.5" step="0.05" value="' + rate + '"><span class="vscale"><small>langsam</small><small>normal</small><small>schnell</small></span></label>' +
      '<div class="synthopts" id="synthopts"' + (natOn() ? ' hidden' : '') + '>' + (canNat ? '<span class="tp-l">Handy-Stimme</span>' : '') +
      '<label class="f">Stimme' + (vs.length ? '<select id="vsname">' + vs.map(v => '<option value="' + CK.esc(v.name) + '"' + (v.name === cur ? ' selected' : '') + '>' + CK.esc(v.name.replace(/^(Microsoft|Google)\s+/, '').replace(/\s*-\s*German.*$/i, '')) + ' · ' + langName(v.lang) + (v.localService ? '' : ' (online)') + '</option>').join('') + '</select>'
        : '<small class="sidenote">Auf diesem Gerät wurden keine Stimmen gefunden. Am Handy unter Einstellungen → Allgemeine Verwaltung → Text-zu-Sprache eine deutsche Stimme installieren.</small>') + '</label>' +
      '<label class="f"><span class="vlab">Tonhöhe <b id="vspitchv">' + nf(pitch) + '</b></span><input type="range" id="vspitch" min="0.5" max="1.5" step="0.05" value="' + pitch + '"><span class="vscale"><small>tiefer</small><small>normal</small><small>höher</small></span></label></div>' +
      '<div class="btns"><button class="btn main" data-v="vtest" data-tag="vtest">' + ic('play') + 'Probe hören</button><button class="btn" data-v="vreset">Zurücksetzen</button></div>' +
      '<p class="sidenote">Gilt nur für dieses Gerät, weil jedes Handy andere Stimmen hat. ' + HELP.voices + '</p>' +
      '<button class="linkbtn" data-dg="open">' + ic('info') + 'Probleme? Diagnose öffnen</button></div>';
  }
  function natHtml() {
    if (!canNat) return '';
    let s = '<div class="natbox" id="natbox"><div class="nathead"><span class="mic">' + ic('sparkles') + '</span><div><b>Natürliche Stimme „Thorsten“</b><small>Klingt viel menschlicher. Läuft direkt auf dem Gerät – gratis und auch offline.</small></div></div>';
    if (nat.dl) s += '<div class="natbar"><i style="width:' + nat.pct + '%"></i></div><small class="sidenote">Wird geladen … ' + nat.pct + ' % von ca. 93 MB. Du kannst Cookinary dabei normal weiterbenutzen.</small>';
    else if (nat.have) s += '<div class="seg" role="group" aria-label="Stimme wählen"><button data-v="natuse" data-on="1" class="' + (natOn() ? 'on' : '') + '">Natürlich</button><button data-v="natuse" data-on="0" class="' + (natOn() ? '' : 'on') + '"' + (synthBad() ? ' disabled' : '') + '>Handy-Stimme</button></div>' + (synthBad() && canSynth ? '<small class="sidenote">Die Handy-Stimme funktioniert auf diesem Gerät in der App leider nicht – Thorsten übernimmt.</small>' : '') +
      '<button class="linkbtn" data-v="natdel">' + ic('trash') + 'Vom Gerät löschen (93 MB)</button>';
    else s += (nat.err ? '<p class="sidenote">⚠️ ' + CK.esc(nat.err) + '</p>' : '') + '<button class="btn main small" data-v="natdl">' + ic('download') + 'Jetzt laden · ca. 93 MB, einmalig</button><small class="sidenote">' + HELP.wifi + '</small>';
    return s + '</div>';
  }
  function natUi() {
    const b = $('#natbox'); if (b) b.outerHTML = natHtml();
    const o = $('#synthopts'); if (o) o.hidden = natOn();
  }
  function openSettings() {
    if (!canSpeak) { toast('Dein Browser kann leider nicht vorlesen', 'info'); return; }
    stop(); CK.openOverlay(setHtml());
    if (nat.have == null) natHave().then(natUi);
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
    if (!store.get('cookread', false) || (window.CKCOOKAI && CKCOOKAI.active())) return;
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
    r.lang = 'de-DE'; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
    let final = '', base = input.value.trim();
    r.onresult = e => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) { if (e.results[i].isFinal) final += e.results[i][0].transcript; else interim += e.results[i][0].transcript; }
      input.value = (base ? base + ' ' : '') + (final + interim).trim();
    };
    r.onerror = e => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') toast(HELP.mic, 'info');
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
    else if (v === 'natdl') { e.preventDefault(); store.set('voicenatauto', true); natDownload(true).then(ok => { if (ok && $('#natbox')) say(SAMPLE, { tag: 'vtest' }); }); }
    else if (v === 'natuse') { e.preventDefault(); store.set('voicenat', b.dataset.on === '1'); nat.broken = false; natUi(); say(SAMPLE, { tag: 'vtest' }); }
    else if (v === 'natdel') { e.preventDefault(); natDelete(); }
    else if (v === 'vtest') { e.preventDefault(); if (speaking === 'vtest') stop(); else say(SAMPLE, { tag: 'vtest' }); }
    else if (v === 'vreset') { e.preventDefault(); store.set('voicename', ''); store.set('voicerate', 1); store.set('voicepitch', 1); pickVoice(); CK.openOverlay(setHtml()); say(SAMPLE, { tag: 'vtest' }); }
    else if (v === 'autoread') { e.preventDefault(); const on = !store.get('voicechat', false); store.set('voicechat', on); markChat(); if (!on) stop(); toast(on ? 'Antworten werden vorgelesen' : 'Vorlesen aus', 'info'); }
  });
  // Seitenwechsel: Vorlesen und Zuhören beenden
  window.addEventListener('hashchange', () => { stopListen(); stop(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { stopListen(); } });

  window.CKVOICE = { OS, HELP, standalone, sess, synthBad, natTest, natWarm, cookText, natState: () => ({ have: nat.have, on: natOn(), dl: !!nat.dl, pct: nat.pct, err: nat.err }), natDownload, openSettings, say, stop, clean, canSpeak, canListen: !!SR, cookBtn, cookStep, chatBtns, chatHead, markChat,
    readBtn: () => canSpeak ? '<span class="vgroup"><button class="btn small voicebtn" data-v="read" data-tag="recipe">' + ic('volume') + '<span>Vorlesen</span></button><button class="iconbtn flat" data-v="vset" aria-label="Stimme und Tempo" title="Stimme und Tempo">' + ic('settings') + '</button></span>' : '',
    setRow: () => canSpeak ? '<a href="#" class="mrow" data-v="vset"><span class="mic">' + ic('volume') + '</span><span><b>Vorlesen</b><small>Stimme und Tempo einstellen</small></span></a>' : '' };
})();
