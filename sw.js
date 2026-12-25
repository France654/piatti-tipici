// Tiene l'app disponibile anche senza rete. A ogni aggiornamento cambia il numero di versione.
const V = 'piatti-2', FILE = ['./', 'index.html', 'app.js', 'mappa.js', 'archivio.js', 'mappa.json', 'piatti.json', 'regioni.json', 'manifest.webmanifest', 'icona-180.png', 'icona-192.png', 'icona-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILE.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
// cancella solo le proprie copie vecchie: sullo stesso indirizzo vivono anche altre app
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('piatti-') && n !== V).map(n => caches.delete(n)))).then(() => self.clients.claim())));
const rete = async r => { const x = await fetch(r, { cache: 'no-cache' }); if (x.ok) (await caches.open(V)).put(r, x.clone()); return x; };
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin) return;
  const copia = async () => (await caches.open(V)).match(r, { ignoreSearch: true });
  // pagina e codice: prima la rete, così gli aggiornamenti arrivano subito; mappa, piatti e icone: prima la copia
  e.respondWith(r.mode === 'navigate' || /\.js$/.test(u.pathname)
    ? Promise.race([rete(r), new Promise((_, no) => setTimeout(no, 3500))]).catch(async () => await copia() || fetch(r))
    : copia().then(c => c || rete(r)));
});
