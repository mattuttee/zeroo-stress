/* Zeroo Stress · service worker
   Guarda la app para que abra sin señal. Las tareas no pasan por acá:
   de eso se encarga la caché de Firestore (o el teléfono, sin cuenta). */
// El mismo archivo sirve para los dos canales: la de prueba (…/prueba/) usa su propia caché
const CANAL = self.location.pathname.includes('/prueba/') ? 'prueba-' : '';
const CACHE = 'zs-' + CANAL + 'v8';
const BASICO = ['./', './index.html', './manifest.webmanifest', './icono-ojos.svg', './icono-ojos-192.png', './icono-ojos-512.png', './icono-ojos-maskable.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASICO)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // Solo se borran las versiones viejas de este canal (comparten lugar con el otro)
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('zs-' + CANAL + 'v') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

function guardar(r, resp) {
  if (resp && (resp.ok || resp.type === 'opaque')) {
    const copia = resp.clone();
    caches.open(CACHE).then(c => c.put(r, copia)).catch(() => {});
  }
  return resp;
}

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);

  // El código de Firebase y las letras: la URL trae la versión, no cambian.
  // Primero la caché, así la app abre aunque no haya señal.
  if ((u.hostname === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/')) ||
      u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.match(r).then(x => x || fetch(r).then(resp => guardar(r, resp))));
    return;
  }
  // Todo lo demás de afuera (la base de datos, el ingreso, ntfy) va directo a la red.
  if (u.origin !== location.origin) return;
  // Las APK se bajan directo (no se guardan acá), y la de todos no se mete con la de prueba
  if (u.pathname.endsWith('.apk')) return;
  if (!CANAL && u.pathname.includes('/prueba/')) return;

  // La app misma: primero la red (para recibir arreglos), sin señal la caché.
  e.respondWith(
    fetch(r).then(resp => guardar(r, resp))
      .catch(() => caches.match(r).then(x => x || (r.mode === 'navigate' ? caches.match('./index.html') : undefined))
        .then(x => x || new Response('', { status: 504 })))
  );
});
