// Service worker: deixa a app abrir sem internet.
// HTML: tenta a rede primeiro (para apanhar atualizações) e usa a cópia guardada se estiver offline.
// Só trata pedidos GET do próprio site; Google Fonts e outros domínios passam sem ser tocados.
var CACHE = "calendario-v1";
var BASE = new URL("./", self.location).href;
var FILES = ["./", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/apple-touch-icon.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf("calendario-") === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET" || req.url.indexOf(BASE) !== 0) return;
  var isPage = req.mode === "navigate";
  if (isPage) {
    e.respondWith(fetch(req).then(function (res) {
      if (res && res.ok) { var cp = res.clone(); caches.open(CACHE).then(function (c) { c.put("./", cp); }); }
      return res;
    }).catch(function () {
      return caches.match("./").then(function (r) { return r || caches.match(req); });
    }));
    return;
  }
  e.respondWith(caches.match(req).then(function (hit) {
    var net = fetch(req).then(function (res) {
      if (res && res.ok) { var cp = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, cp); }); }
      return res;
    });
    return hit || net;
  }));
});
