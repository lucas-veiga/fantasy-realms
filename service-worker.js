var APP_PREFIX = 'fantasy-realms-';
// Bump VERSION when the URLS list changes. Updates to the files themselves no
// longer depend on it: they are fetched from the network first (see below).
var VERSION = '1.0.60-fork.2';
var CACHE_NAME = APP_PREFIX + VERSION;
var URLS = [
  '/',
  'index.html',
  'manifest.json',
  'favicon.ico',
  'img/fantasy-realms.jpg',
  'img/background.jpg',
  'img/cursed-hoard.png',
  'img/wizkids.png',
  'img/globe.png',
  'css/style.css',
  'css/bootstrap.min.css',
  'service-worker.js',
  'js/app.js',
  'js/deck.js',
  'js/discard.js',
  'js/hand.js',
  'js/bootstrap.bundle.min.js',
  'js/handlebars.min-v4.7.7.js',
  'js/jquery.i18n.properties.min.js',
  'js/jquery-3.6.0.min.js',
  'i18n/Messages.properties',
  'i18n/Messages_en.properties',
  'i18n/Messages_cz.properties',
  'i18n/Messages_de.properties',
  'i18n/Messages_es.properties',
  'i18n/Messages_fr.properties',
  'i18n/Messages_it.properties',
  'i18n/Messages_pl.properties',
  'i18n/Messages_pt.properties',
  'i18n/Messages_ua.properties',
  'i18n/Messages_kr.properties',
  'i18n/Messages_ru.properties',
  'i18n/Messages_zh.properties',
  'i18n/Messages_zh_TW.properties',
  'sound/clear.mp3',
  'sound/click.mp3',
  'sound/magic.mp3',
  'sound/swoosh.mp3',
  'browserconfig.xml',
  'icons/android-icon-144x144.png',
  'icons/android-icon-192x192.png',
  'icons/android-icon-36x36.png',
  'icons/android-icon-48x48.png',
  'icons/android-icon-72x72.png',
  'icons/android-icon-96x96.png',
  'icons/apple-icon-114x114.png',
  'icons/apple-icon-120x120.png',
  'icons/apple-icon-144x144.png',
  'icons/apple-icon-152x152.png',
  'icons/apple-icon-180x180.png',
  'icons/apple-icon-57x57.png',
  'icons/apple-icon-60x60.png',
  'icons/apple-icon-72x72.png',
  'icons/apple-icon-76x76.png',
  'icons/apple-icon-precomposed.png',
  'icons/apple-icon.png',
  'icons/favicon-16x16.png',
  'icons/favicon-32x32.png',
  'icons/favicon-96x96.png',
  'icons/ms-icon-144x144.png',
  'icons/ms-icon-150x150.png',
  'icons/ms-icon-310x310.png',
  'icons/ms-icon-70x70.png'
];

// Network first, cache as fallback: online, the app always gets the deployed
// files; offline, the last copy seen. Each successful response refreshes the
// cache, so the offline copy follows the site without a VERSION bump.
// cache: 'no-cache' makes the browser revalidate with the server (a cheap 304)
// instead of trusting its HTTP cache, which the CDN tells to keep files for hours.
var NETWORK_TIMEOUT_MS = 4000;

self.addEventListener('fetch', function (e) {
  var request = e.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  e.respondWith(networkFirst(request, e));
});

function networkFirst(request, event) {
  var isPage = request.mode === 'navigate';
  var network = fetch(request, { cache: 'no-cache' }).then(function (response) {
    if (!response.ok || response.type !== 'basic') return response;
    var copy = response.clone();
    event.waitUntil(caches.open(CACHE_NAME).then(function (cache) { return cache.put(request, copy); }));
    return revalidateLater(response);
  });
  var timeout = new Promise(function (resolve) { setTimeout(resolve, NETWORK_TIMEOUT_MS); });
  return Promise.race([network.catch(function () {}), timeout]).then(function (response) {
    if (response) return response;
    // Network failed or is slow: use the cached copy, else keep waiting on the network.
    return caches.match(request, { ignoreSearch: isPage }).then(function (cached) {
      return cached || (isPage && caches.match('index.html')) || network;
    });
  });
}

// The page keeps the response headers, and the CDN's "max-age" would let the
// browser reuse its in-memory copy on the next load without asking the service
// worker again. Hand the page a copy marked no-cache instead.
function revalidateLater(response) {
  var headers = new Headers(response.headers);
  headers.set('Cache-Control', 'no-cache');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers: headers });
}

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      // cache: 'reload' skips the browser's HTTP cache, so a new version never
      // stores files left over from the previous one.
      return cache.addAll(URLS.map(function (url) { return new Request(url, { cache: 'reload' }); }));
    }).then(function () {
      // Safe to take over at once: pages are served from the network first, so
      // nothing old is pinned in place.
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (key) {
        return key.indexOf(APP_PREFIX) === 0 && key !== CACHE_NAME;
      }).map(function (key) { return caches.delete(key); }));
    }).then(function () { return self.clients.claim(); })
  );
});
