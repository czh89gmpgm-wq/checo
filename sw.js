// Service worker: keeps a copy of the app so it also works without internet.
//
// Every file is answered at once from the saved copy, and in the background the
// newest version is downloaded for next time. So after an update, the change
// shows the second time the app is opened.
// Change VERSION whenever the code changes: the new version is then downloaded
// complete and replaces the old one in one go. Lesson files update on their own.
const VERSION = 'v19';
const CACHE = `checo-${VERSION}`;

const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/styles.css',
  'js/app.js',
  'js/core/answers.js',
  'js/core/data.js',
  'js/core/dom.js',
  'js/core/search.js',
  'js/core/sounds.js',
  'js/core/speech.js',
  'js/core/srs.js',
  'js/core/storage.js',
  'js/core/streak.js',
  'js/core/text.js',
  'js/exercises/build-session.js',
  'js/exercises/listening.js',
  'js/exercises/order.js',
  'js/exercises/questions.js',
  'js/grammar/cases.js',
  'js/grammar/comparison.js',
  'js/grammar/conditional.js',
  'js/grammar/future.js',
  'js/grammar/gap-mistakes.js',
  'js/grammar/gap-sentences.js',
  'js/grammar/gaps.js',
  'js/grammar/pairs.js',
  'js/grammar/past.js',
  'js/grammar/topics.js',
  'js/practice/accents.js',
  'js/practice/question-screens.js',
  'js/practice/result.js',
  'js/practice/session.js',
  'js/practice/speaker.js',
  'js/screens/backup.js',
  'js/screens/dictionary.js',
  'js/screens/home.js',
  'js/screens/info.js',
  'js/screens/lesson.js',
  'js/screens/parts.js',
  'js/screens/practice.js',
  'js/screens/progress.js',
  'js/screens/scene.js',
  'js/screens/sound-settings.js',
  'js/screens/streak-card.js',
  'js/screens/topic.js',
  'js/screens/word-row.js',
  'js/state.js',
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
