/* Keeps the app's own files on the device, so that it opens without internet. FILES is filled in by the build: address → fingerprint of its content. */
const FILES = {"assets/Vazirmatn_wght_-BeciDpKm.woff2":"4e3fa217d38fdafc","assets/index-Dmk9uTqU.css":"baae7559abc266d8","assets/index-GX42svNd.js":"146e585fc460d8d1","assets/lalezar-arabic-400-normal-jqFRSqPh.woff2":"acf9e43eaac51bd8","assets/lalezar-latin-400-normal-CF21JJdm.woff2":"d45c0a24ba9923b8","assets/memfs2opfs-CNT7Or11.js":"5c8d3b35f58c1c08","assets/nodefs-B1_KLgwM.js":"b6998ad3c0a8f3f9","assets/opfs-ahp-D-rewuM0.js":"de16830f7d2e1dcd","assets/server-1-nXtXep.js":"60e6d38a1a501a3c","assets/vite-browser-external-CopCUkcV.js":"a71a47c0b470a3c3","icon-180.png":"3c81eb0e911f144d","icon-192.png":"447ba2c853007a13","icon-512.png":"85e80678b0b1a34d","icon-maskable.png":"4ff3589223bf0221","icon.svg":"f9138dc5311b95c4","index.html":"80a4ea3024f360d2","manifest.webmanifest":"4485de90abe48947","pglite/initdb.wasm.bin":"0d793c2f428d41cc","pglite/pglite.data.bin":"b7ac27ef62cf02ac","pglite/pglite.wasm.bin":"2960b6e1daa76e0a"};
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
