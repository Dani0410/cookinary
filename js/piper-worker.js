/* Cookinary – Natürliche Stimme (Piper, läuft komplett auf dem Gerät)
   Angelehnt an vits-web von diffusionstudio (MIT-Lizenz). Stimme „Thorsten“ von Thorsten Müller (CC0).
   Alle Dateien liegen nach dem einmaligen Laden im Speicher „cookinary-voice“. */
const VC = 'cookinary-voice';
let F = null, O = null, session = null, cfg = null, phWasm = null, phData = null;

async function cached(url) {
  const c = await caches.open(VC), hit = await c.match(url);
  if (hit) return hit;
  const r = await fetch(url);
  if (!r.ok) throw new Error('Laden fehlgeschlagen (' + r.status + ')');
  await c.put(url, r.clone());
  return r;
}
async function blobUrl(url, type) { const b = await (await cached(url)).blob(); return URL.createObjectURL(new Blob([b], { type })); }

async function init(files) {
  if (session) return;
  F = files;
  importScripts(await blobUrl(F.ort, 'text/javascript'));
  importScripts(await blobUrl(F.phJs, 'text/javascript'));
  O = self.ort;
  O.env.wasm.numThreads = 1;
  O.env.wasm.wasmPaths = { 'ort-wasm-simd.wasm': await blobUrl(F.ortWasm, 'application/wasm'), 'ort-wasm.wasm': await blobUrl(F.ortWasm, 'application/wasm') };
  cfg = await (await cached(F.cfg)).json();
  phWasm = await (await cached(F.phWasm)).arrayBuffer();
  phData = await (await cached(F.phData)).arrayBuffer();
  const model = await (await cached(F.model)).arrayBuffer();
  session = await O.InferenceSession.create(model, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
}

async function phonemes(text) {
  const out = [];
  const mod = await createPiperPhonemize({
    wasmBinary: phWasm.slice(0),
    getPreloadedPackage: () => phData.slice(0),
    print: line => { try { out.push(JSON.parse(line).phoneme_ids); } catch (e) { } },
    printErr: () => { },
    locateFile: u => u
  });
  mod.callMain(['-l', cfg.espeak.voice, '--input', JSON.stringify([{ text }]), '--espeak_data', '/espeak-ng-data']);
  return [].concat(...out);
}

async function speak(text, rate) {
  const ids = await phonemes(text);
  if (!ids.length) return new Float32Array(0);
  const inf = cfg.inference || {};
  const feeds = {
    input: new O.Tensor('int64', BigInt64Array.from(ids.map(BigInt)), [1, ids.length]),
    input_lengths: new O.Tensor('int64', BigInt64Array.from([BigInt(ids.length)]), [1]),
    scales: new O.Tensor('float32', Float32Array.from([inf.noise_scale ?? 0.667, (inf.length_scale ?? 1) / (rate || 1), inf.noise_w ?? 0.8]), [3])
  };
  if (cfg.speaker_id_map && Object.keys(cfg.speaker_id_map).length) feeds.sid = new O.Tensor('int64', BigInt64Array.from([0n]), [1]);
  const res = await session.run(feeds);
  return new Float32Array(res.output.data);
}

let queue = Promise.resolve();
self.onmessage = e => { queue = queue.then(() => handle(e.data)); };
async function handle(m) {
  try {
    if (m.type === 'init') { await init(m.files); self.postMessage({ id: m.id, ok: true, sr: cfg.audio.sample_rate }); }
    else if (m.type === 'speak') { const pcm = await speak(m.text, m.rate); self.postMessage({ id: m.id, ok: true, pcm, sr: cfg.audio.sample_rate }, [pcm.buffer]); }
  } catch (err) { self.postMessage({ id: m.id, ok: false, err: String(err && err.message || err) }); }
}
