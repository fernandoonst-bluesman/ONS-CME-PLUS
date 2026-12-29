/* Service worker - ONS CME Plus
   Para forçar a atualização em todos os aparelhos, mude o nome da VERSAO. */
const VERSAO = 'cme-v7-2026-12';
const NUCLEO = ['./', './index.html', './manifest.json', './icon-192x192.png', './icon-512x512.png', './icon-180x180.png', './icon-maskable-192x192.png', './icon-maskable-512x512.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(VERSAO).then(c => Promise.all(NUCLEO.map(u => c.add(u).catch(() => null)))));
});

self.addEventListener('activate', e => {
  /* só apaga caches antigos DESTE app (outros apps no mesmo endereço não são tocados) */
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k.startsWith('cme-') && k !== VERSAO).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (!u.protocol.startsWith('http')) return;

  /* Página: tenta a internet primeiro (versão nova); sem internet usa a cópia guardada */
  if (r.mode === 'navigate') {
    e.respondWith(
      fetch(r).then(res => {
        if (res.ok) { const cp = res.clone(); caches.open(VERSAO).then(c => c.put('./index.html', cp)); }
        return res;
      }).catch(() => caches.open(VERSAO).then(c => c.match('./index.html')))
    );
    return;
  }

  /* Demais arquivos (ícones, fontes): usa a cópia e completa pela internet */
  e.respondWith(
    caches.open(VERSAO).then(c => c.match(r).then(m => m || fetch(r).then(res => {
      if (res.ok || res.type === 'opaque') c.put(r, res.clone());
      return res;
    }).catch(() => Response.error())))
  );
});
