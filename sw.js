const CACHE = 'warm-corner-v5';
const CORE = [
    './',
    './index.html',
    './style.css',
    './404.html',
    './manifest.webmanifest',
    './data/songs.json',
    './assets/icon-192.png',
    './assets/icon-512.png',
    './js/main.js',
    './js/navigation.js',
    './js/state.js',
    './js/utils.js',
    './js/data/config.js',
    './js/data/content.js',
    './js/lib/storage.js',
    './js/lib/ui.js',
    './js/features/home.js',
    './js/features/dailyNote.js',
    './js/features/reasons.js',
    './js/features/openWhen.js',
    './js/features/coupons.js',
    './js/features/mood.js',
    './js/features/reminder.js',
    './js/features/music.js',
    './js/features/kiss.js',
    './js/features/owner.js',
    './js/features/ambience.js',
    './js/features/itinerary.js',
    './js/features/hug.js',
    './js/games/flappy.js',
    './js/games/snake.js',
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE)
            .then((cache) => cache.addAll(CORE))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;
    const url = new URL(event.request.url);
    if (url.origin !== self.location.origin) return;
    if (url.search) {
        event.respondWith(fetch(event.request));
        return;
    }

    event.respondWith(
        caches.match(event.request).then((cached) => {
            if (cached) return cached;
            return fetch(event.request)
                .then((response) => {
                    const copy = response.clone();
                    caches.open(CACHE).then((cache) => cache.put(event.request, copy));
                    return response;
                })
                .catch(() => caches.match('./index.html'));
        })
    );
});
