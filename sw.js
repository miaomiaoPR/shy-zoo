'use strict';
// 讓遊戲裝到手機後可以離線玩：只快取自己的檔案，不連任何外部網站
const CACHE = 'shyzoo-v4';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png',
  'img/badger.webp', 'img/beaver.webp', 'img/buffalo.webp', 'img/crab.webp', 'img/crocodile.webp', 'img/deer.webp', 'img/dolphin.webp', 'img/duck.webp', 'img/eagle.webp', 'img/elephant.webp', 'img/fish.webp', 'img/flamingo.webp', 'img/giraffe.webp', 'img/gorilla.webp', 'img/hedgehog.webp', 'img/hippo.webp', 'img/jellyfish.webp', 'img/leopard.webp', 'img/lobster.webp', 'img/monkey.webp', 'img/octopus.webp', 'img/otter.webp', 'img/owl.webp', 'img/puffer.webp', 'img/rabbit.webp', 'img/rhino.webp', 'img/shark.webp', 'img/skunk.webp', 'img/snail.webp', 'img/squid.webp', 'img/squirrel.webp', 'img/tropical.webp', 'img/turtle.webp', 'img/whale.webp'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  // 先用網路拿最新版，沒網路時用快取
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return r;
    }).catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r || caches.match('index.html')))
  );
});
