// Service worker: keeps a copy of the app so it also works without internet.
//
// Every file is answered at once from the saved copy, and in the background the
// newest version is downloaded for next time. So after an update, the change
// shows the second time the app is opened.
// Change VERSION whenever the code changes: the new version is then downloaded
// complete and replaces the old one in one go. Lesson files update on their own.
const VERSION = 'v15';
const CACHE = `checo-${VERSION}`;

const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/styles.css',
  'js/app.js',
  'js/answers.js',
  'js/cases.js',
  'js/comparison.js',
  'js/conditional.js',
  'js/data.js',
  'js/dom.js',
  'js/exercises.js',
  'js/future.js',
  'js/info.js',
  'js/pairs.js',
  'js/gaps.js',
  'js/past.js',
  'js/practice.js',
  'js/scene.js',
  'js/speech.js',
  'js/srs.js',
  'js/storage.js',
  'js/streak.js',
  'js/topics.js',
  'icons/apple-touch-icon.png',
  'icons/favicon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'data/index.json',
];

// On install: save the app and every lesson listed in data/index.json.
self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(FILES);
    const index = await (await cache.match('data/index.json')).json();
    await cache.addAll(index.lessons.map((lesson) => `data/${lesson.file}`));
    await self.skipWaiting();
  })());
});

// On activate: delete copies saved by older versions.
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith('checo-') && name !== CACHE) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // Opening the app, with or without index.html or ?something, shows the saved index.html.
    const scope = new URL(self.registration.scope).pathname;
    const { pathname } = new URL(request.url);
    const isApp = request.mode === 'navigate' && (pathname === scope || pathname === `${scope}index.html`);
    const key = isApp ? './' : request;
    const saved = await cache.match(key, { ignoreSearch: isApp });
    const fresh = fetch(request).then((response) => {
      if (response.ok) cache.put(key, response.clone());
      return response;
    });
    if (saved) {
      event.waitUntil(fresh.catch(() => {})); // offline: the saved copy is enough
      return saved;
    }
    return fresh;
  })());
});
