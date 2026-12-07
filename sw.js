const CACHE = 'warm-corner-v10';
const CORE = [
    './',
    './index.html',
    './style.css',
    './404.html',
    './manifest.webmanifest',
    './data/songs.json',
    './assets/icon-192.png',
    './assets/icon-512.png',
    './assets/room.svg',
    './js/main.js',
    './js/navigation.js',
    './js/state.js',
    './js/utils.js',
    './js/data/config.js',
    './js/data/content.js',
    './js/data/newspaper.js',
    './js/lib/storage.js',
    './js/lib/ui.js',
    './js/lib/songs.js',
    './js/features/home.js',
    './js/features/room.js',
    './js/features/dailyNote.js',
    './js/features/reasons.js',
    './js/features/openWhen.js',
    './js/features/coupons.js',
    './js/features/mood.js',
    './js/features/reminder.js',
    './js/features/music.js',
    './js/features/kiss.js',
    './js/features/newspaper.js',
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
    event.waitUntil((async () => {
        const keys = await caches.keys();
        const hadOldVersion = keys.some((key) => key.startsWith('warm-corner-') && key !== CACHE);

        await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)));
        await self.clients.claim();

        // If this replaces an old cache, refresh open tabs once so nobody keeps seeing stale files.
        if (hadOldVersion) {
            const clients = await self.clients.matchAll({ type: 'window' });
            clients.forEach((client) => {
                if (new URL(client.url).origin === self.location.origin) {
                    client.navigate(client.url).catch(() => {});
                }
            });
        }
    })());
});

self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;
    const url = new URL(event.request.url);
    if (url.origin !== self.location.origin) return;

    // Always hit the network for cache-busted requests (e.g. songs.json?t=...).
    if (url.search) {
        event.respondWith(fetch(event.request));
        return;
    }

    const destination = event.request.destination;

    // Images and fonts can be cache-first; they change rarely.
    if (destination === 'image' || destination === 'font') {
        event.respondWith(
            caches.match(event.request).then((cached) => {
                if (cached) return cached;
                return fetch(event.request).then((response) => {
                    const copy = response.clone();
                    caches.open(CACHE).then((cache) => cache.put(event.request, copy));
                    return response;
                });
            })
        );
        return;
    }

    // Everything else is network-first so content updates land immediately.
    event.respondWith(
        fetch(event.request)
            .then((response) => {
                const copy = response.clone();
                caches.open(CACHE).then((cache) => cache.put(event.request, copy));
                return response;
            })
            .catch(() => caches.match(event.request).then((cached) => cached || caches.match('./index.html')))
    );
});
