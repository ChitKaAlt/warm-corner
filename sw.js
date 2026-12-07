// Kill switch for old service workers.
// The site no longer registers a worker; this file exists so browsers that
// already installed an older worker will fetch this, drop all caches, and
// unregister themselves on the next update check.

self.addEventListener('install', () => {
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil((async () => {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
        await self.registration.unregister();

        const clients = await self.clients.matchAll({ type: 'window' });
        clients.forEach((client) => {
            if (new URL(client.url).origin === self.location.origin) {
                client.navigate(client.url).catch(() => {});
            }
        });
    })());
});
