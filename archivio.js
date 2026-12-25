// Archivio sul telefono: stessa interfaccia che l'app usa su Claude, ma i dati restano in questo dispositivo (IndexedDB).
{
  const apri = new Promise((ok, no) => { const r = indexedDB.open('piatti-tipici', 1); r.onupgradeneeded = () => r.result.createObjectStore('provati'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const fai = async (modo, f) => { const d = await apri; return new Promise((ok, no) => { const t = d.transaction('provati', modo), r = f(t.objectStore('provati')); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); }); };
  const ascolta = new Set();
  const avvisa = async () => { const [k, v] = await Promise.all([fai('readonly', s => s.getAllKeys()), fai('readonly', s => s.getAll())]), docs = k.map((id, i) => ({ id, exists: true, data: () => v[i] })); ascolta.forEach(f => f({ docs, metadata: { fromCache: false } })); };
  const collection = () => ({
    doc: id => ({ async set(v) { await fai('readwrite', s => s.put(v, id)); await avvisa(); }, async delete() { await fai('readwrite', s => s.delete(id)); await avvisa(); } }),
    onSnapshot(f, no) { ascolta.add(f); avvisa().catch(e => no?.(e)); return () => ascolta.delete(f); }
  });
  // la foto viene ridotta e salvata insieme al piatto
  const upload = async b => { const im = await createImageBitmap(b), r = Math.min(1, 1200 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * r); c.height = Math.round(im.height * r); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return { id: c.toDataURL('image/jpeg', .8) }; };
  const parti = { db: { collection }, user: { id: async () => 'io' }, assets: { upload, delete: async () => { } } };
  window.claude = { use: async n => { if (n === 'db') try { await apri; } catch { return null; } return parti[n] || null; } };
  // copia di sicurezza: un file con foto, voti e recensioni
  window.copia = {
    async salva() {
      const [k, v] = await Promise.all([fai('readonly', s => s.getAllKeys()), fai('readonly', s => s.getAll())]), g = new Date(), nome = `piatti-tipici-${g.getFullYear()}-${String(g.getMonth() + 1).padStart(2, '0')}-${String(g.getDate()).padStart(2, '0')}.json`;
      const f = new File([JSON.stringify({ app: 'piatti-tipici', provati: k.map((id, i) => [id, v[i]]) })], nome, { type: 'application/json' });
      if (navigator.canShare?.({ files: [f] })) return navigator.share({ files: [f] });
      const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000);
    },
    // aggiunge i piatti del file; se un piatto c'è già, tiene la versione più recente
    async carica(file) {
      const j = JSON.parse(await file.text()); if (j.app !== 'piatti-tipici' || !Array.isArray(j.provati)) throw new Error('file');
      const [k, v] = await Promise.all([fai('readonly', s => s.getAllKeys()), fai('readonly', s => s.getAll())]), ora = new Map(k.map((id, i) => [id, v[i]])); let n = 0;
      await fai('readwrite', s => { for (const [id, x] of j.provati) { if (!/^[a-z0-9-]+$/.test(id) || !x || typeof x !== 'object') continue; if ((ora.get(id)?.up || 0) >= (x.up || 0)) continue; s.put({ s: Math.min(5, Math.max(0, +x.s || 0)), t: String(x.t || ''), l: String(x.l || ''), p: /^data:image\/jpeg;base64,/.test(x.p) ? x.p : '', at: +x.at || Date.now(), up: +x.up || Date.now() }, id); n++; } });
      await avvisa(); return n;
    }
  };
  navigator.storage?.persist?.().catch(() => { });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
}
