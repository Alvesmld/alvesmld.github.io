/* Guarda o jogo no aparelho: abre rápido e o treino funciona sem internet.
   Mudou algum arquivo de libs? Troque a VERSAO. Os outros sempre vêm da rede quando dá. */
const VERSAO = 'gdq-3';
const ARQUIVOS = ['./', 'index.html', 'manifest.webmanifest', 'icones/192.png', 'js/dados.js', 'js/som.js', 'js/rede.js', 'js/visao.js', 'js/cena.js', 'js/jogo.js',
  'libs/tf.min.js', 'libs/three.min.js', 'libs/qrcode.js', 'libs/movenet-1.js', 'libs/movenet-2.js', 'libs/bowlby-one.woff2', 'libs/rubik.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('gdq-') && k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const salvo = () => caches.match(e.request, { ignoreSearch: true });
  if (u.pathname.includes('/libs/')) { e.respondWith(salvo().then(r => r || fetch(e.request))); return; }
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(VERSAO).then(k => k.put(e.request, c)); } return r; }).catch(() => salvo().then(r => r || Response.error())));
});
