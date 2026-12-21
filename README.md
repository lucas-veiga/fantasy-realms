# Fantasy Realms: App of Scoring — Fork

Fork of the [upstream Fantasy Realms scoring app](https://github.com/fantasy-realms/fantasy-realms.github.io). 
Playable at **https://lucasveiga.dev/fantasy-realms/**.

## Bench feature

Cards beyond the active-hand limit sit in a **Bench** section, each showing how many points they would add if swapped in.

- Enabled/disabled state is persisted in the URL (`!` prefix for benched cards).
- Section labels ("Active Hand", "Bench") are fully translated across all 11 supported languages.

## Offline and updates

`service-worker.js` serves every file **network first**: online, the app always gets what is deployed; offline, the last copy it saw. A deploy shows up on the next load, with no cache version to bump. Bump `VERSION` only when the `URLS` list changes.

If a broken service worker ever ships, replace `service-worker.js` with one that clears the caches and unregisters itself:

```js
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const key of await caches.keys()) await caches.delete(key);
  await self.registration.unregister();
  for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url);
})()));
```
