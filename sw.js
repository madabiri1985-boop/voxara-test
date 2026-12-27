/* Keeps the app's own files on the device, so that it opens without internet. FILES is filled in by the build: address → fingerprint of its content. */
const FILES = {"assets/Vazirmatn_wght_-BeciDpKm.woff2":"4e3fa217d38fdafc","assets/index-BEkRZeeb.css":"ac565b38999fa255","assets/index-DmAvfJnC.js":"0277d812ee498994","assets/lalezar-arabic-400-normal-jqFRSqPh.woff2":"acf9e43eaac51bd8","assets/lalezar-latin-400-normal-CF21JJdm.woff2":"d45c0a24ba9923b8","assets/memfs2opfs-DO5fhJfa.js":"b5e043dd68090c72","assets/nodefs-CnxIagnh.js":"24ac2552db1ebcff","assets/opfs-ahp-DwkbvRZh.js":"44653619631dde51","assets/server-fnuh-K-I.js":"4b75cb8aa0b164bf","assets/vite-browser-external-D6YeSTAM.js":"ad3381f45932fa82","icon-180.png":"0ef170f46f9b97c6","icon-192.png":"626b507c452a1236","icon-512.png":"7faa1e7cad716b88","icon-maskable.png":"8555c6348faef4cb","icon.svg":"eeecb9f56186e104","index.html":"a163fcaab7096fb0","manifest.webmanifest":"585cfea732952dd8","pglite/initdb.wasm.bin":"0d793c2f428d41cc","pglite/pglite.data.bin":"b7ac27ef62cf02ac","pglite/pglite.wasm.bin":"2960b6e1daa76e0a"};
const STORE = 'voxara-files', PREFIX = new URL(self.registration.scope).pathname;
const keyOf = path => `${new URL(path, self.registration.scope)}?v=${FILES[path]}`;

self.addEventListener('install', event => event.waitUntil((async () => {
  const store = await caches.open(STORE);
  for (const path of Object.keys(FILES)) {
    // Files that did not change since the last version are not downloaded again.
    if (await store.match(keyOf(path))) continue;
    const res = await fetch(new URL(path, self.registration.scope), { cache: 'no-cache' });
    if (!res.ok) throw new Error(`${path}: ${res.status}`);
    // Halfway through a release the server may still give an older file. Then this version is not used; the browser tries again later.
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', await res.clone().arrayBuffer()));
    if ([...hash.slice(0, 8)].map(b => b.toString(16).padStart(2, '0')).join('') !== FILES[path]) throw new Error(`${path}: other version`);
    await store.put(keyOf(path), res);
  }
})()));

self.addEventListener('activate', event => event.waitUntil((async () => {
  const store = await caches.open(STORE), keep = new Set(Object.keys(FILES).map(keyOf));
  for (const r of await store.keys()) if (!keep.has(r.url)) await store.delete(r);
  await self.clients.claim();
})()));

self.addEventListener('message', event => { if (event.data === 'use-now') self.skipWaiting(); });

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(PREFIX)) return;
  let path = url.pathname.slice(PREFIX.length);
  // Data and buyers' invoice pages always come from the server.
  if (path.startsWith('api/') || path.startsWith('i/')) return;
  if (event.request.mode === 'navigate') path = 'index.html';
  if (!Object.hasOwn(FILES, path)) return;
  event.respondWith(caches.open(STORE).then(s => s.match(keyOf(path))).then(hit => hit ?? fetch(event.request)));
});
