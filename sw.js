/* Version stamped. Changing this string is what makes a phone drop the old copy: the install and
   activate steps below key their cache off it, and anything not matching is deleted on activate.
   Without the stamp an installed app keeps serving whatever it cached first, forever. */
const CACHE = "orbit-v0.7.14";
const FILES = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png", "./icon-capture-192.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* Network first, cache as the fallback. The other way round is why an installed app can sit on an
   old build for days: it would serve the cache and never look. This way a phone with signal always
   gets the current version, and a phone without one still opens. */
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;   // fonts and APIs are left alone
  e.respondWith(
    // no-cache asks the server every time (a quick "still the same?" when nothing changed), so a
    // copy the browser saved up to ten minutes ago can never stand in for a new build.
    fetch(e.request.url, { cache: "no-cache" })
      .then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request).then(r => r || caches.match("./index.html")))
  );
});
