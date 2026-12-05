/* Cookinary – Fotos (z. B. für die Teig-Versuche)
   Fotos werden verkleinert (max. 1600 px, JPEG) und im Browser (IndexedDB) gespeichert.
   Ist die Synchronisierung eingerichtet, landen sie zusätzlich als eigene Dateien im Ordner
   „fotos/“ deines privaten Repositorys – so sieht das andere Gerät sie auch. */
(function () {
  'use strict';
  const DB = 'cookinary', ST = 'photos';
  let dbp = null;
  function db() {
    if (!dbp) dbp = new Promise((res, rej) => {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(ST);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  function tx(mode, fn) {
    return db().then(d => new Promise((res, rej) => {
      const t = d.transaction(ST, mode), req = fn(t.objectStore(ST));
      t.oncomplete = () => res(req && req.result);
      t.onerror = () => rej(t.error);
    }));
  }
  const idbGet = id => tx('readonly', s => s.get(id));
  const idbPut = (id, b) => tx('readwrite', s => s.put(b, id));
  const idbDel = id => tx('readwrite', s => s.delete(id));

  // Warteschlange für GitHub (nur dieses Gerät)
  const Q = {
    get() { try { return JSON.parse(localStorage.getItem('ck_photoq') || '[]'); } catch (e) { return []; } },
    set(v) { localStorage.setItem('ck_photoq', JSON.stringify(v)); }
  };

  async function compress(file) {
    const MAX = 1600;
    let src;
    try { src = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
    catch (e) {
      src = await new Promise((res, rej) => { const img = new Image(); img.onload = () => res(img); img.onerror = () => rej(new Error('Bild konnte nicht gelesen werden')); img.src = URL.createObjectURL(file); });
    }
    const w0 = src.width || src.naturalWidth, h0 = src.height || src.naturalHeight;
    const k = Math.min(1, MAX / Math.max(w0, h0));
    const c = document.createElement('canvas');
    c.width = Math.round(w0 * k); c.height = Math.round(h0 * k);
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    return new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error('Bild konnte nicht verkleinert werden')), 'image/jpeg', 0.8));
  }

  const urls = {};
  // Foto speichern (noch ohne Upload – erst commit() schickt es los)
  async function add(file) {
    const blob = await compress(file);
    const id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) + '.jpg';
    await idbPut(id, blob);
    urls[id] = URL.createObjectURL(blob);
    return id;
  }
  // Gespeicherte Fotos zum Hochladen vormerken
  function commit(ids) {
    if (!ids || !ids.length) return;
    const q = Q.get();
    ids.forEach(id => { if (!q.some(x => x.id === id && x.op === 'up')) q.push({ op: 'up', id }); });
    Q.set(q); kick();
  }
  // Foto ganz löschen (hier und auf GitHub)
  function remove(ids, opts) {
    (Array.isArray(ids) ? ids : [ids]).forEach(id => {
      idbDel(id).catch(() => { });
      if (urls[id]) { URL.revokeObjectURL(urls[id]); delete urls[id]; }
      let q = Q.get();
      const pending = q.some(x => x.id === id && x.op === 'up');
      q = q.filter(x => x.id !== id);
      if (!pending && !(opts && opts.localOnly)) q.push({ op: 'del', id });
      Q.set(q);
    });
    kick();
  }
  function kick() { if (window.CKSYNC && CKSYNC.configured && CKSYNC.configured()) setTimeout(() => CKSYNC.sync(), 300); }

  async function url(id) {
    if (urls[id]) return urls[id];
    let b = await idbGet(id).catch(() => null);
    if (!b && window.CKSYNC && CKSYNC.photo) {
      try { b = await CKSYNC.photo.get(id); await idbPut(id, b).catch(() => { }); } catch (e) { b = null; }
    }
    if (!b) return null;
    return (urls[id] = URL.createObjectURL(b));
  }
  // Alle <img data-photo="…"> in einem Bereich mit Bildern füllen
  function hydrate(root) {
    (root || document).querySelectorAll('img[data-photo]:not([src])').forEach(async img => {
      const u = await url(img.dataset.photo);
      if (u) img.src = u; else { const box = img.closest('.phslot'); if (box) box.classList.add('missing'); }
    });
  }
  // Wird nach jedem Sync aufgerufen
  async function flush(api) {
    for (let guard = 0; guard < 50; guard++) {
      const q = Q.get(); if (!q.length) return;
      const it = q[0];
      try {
        if (it.op === 'up') { const b = await idbGet(it.id).catch(() => null); if (b) await api.put(it.id, b); }
        else await api.del(it.id);
      } catch (e) {
        if (e.offline || e.status === 401 || e.status === 403 || e.status === 409 || !e.status || e.status >= 500) return; // später nochmal
      }
      Q.set(Q.get().filter(x => !(x.id === it.id && x.op === it.op)));
    }
  }
  window.CKPHOTO = { add, commit, remove, url, hydrate, flush, pending: () => Q.get().filter(x => x.op === 'up').length };
})();
