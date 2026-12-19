
/* =========================================
   KELEBEK STORE — SERVICE WORKER
   ACTUALIZACIÓN AUTOMÁTICA
   ========================================= */

const CACHE_NAME = "kelebek-store-cache-v2";
const CACHE_PREFIX = "kelebek-store-";

/* Archivos principales de la tienda */
const APP_FILES = [
  "./",
  "./index.html",
  "./manifest.json",

  "./css/styles.css",
  "./css/components.css",
  "./css/navidad.css",

  "./js/config.js",
  "./js/store.js",
  "./js/domicilio.js",
  "./js/navidad.js",
  "./js/install.js",

  "./icons/logo.png"
];

/* =========================================
   INSTALACIÓN
   ========================================= */

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_FILES))
      .then(() => self.skipWaiting())
  );
});

/* =========================================
   ACTIVACIÓN
   ========================================= */

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys =>
        Promise.all(
          keys
            .filter(key =>
              key.startsWith(CACHE_PREFIX) &&
              key !== CACHE_NAME
            )
            .map(key => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

/* =========================================
   ACTUALIZACIÓN AUTOMÁTICA
   ========================================= */

self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // No intervenir en Supabase ni servicios externos.
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(request)
      .then(response => {
        if (response && response.ok) {
          const copy = response.clone();

          caches.open(CACHE_NAME)
            .then(cache => cache.put(request, copy))
            .catch(() => {});
        }

        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request);

        if (cached) return cached;

        // Respaldo para abrir la tienda sin conexión.
        if (request.mode === "navigate") {
          const fallback = await caches.match("./index.html");
          if (fallback) return fallback;
        }

        return Response.error();
      })
  );
});
