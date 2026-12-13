const CACHE = "hayu-v1";
const ASSETS = ["/", "/index.html", "/assets/css/app.css", "/assets/js/logic.js", "/assets/js/data.js", "/assets/js/house3d.js", "/assets/js/notify.js", "/assets/js/app.js", "/public/brand/logo.svg", "/manifest.webmanifest"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (url.pathname.startsWith("/api/")) return;
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
    const copy = res.clone();
    caches.open(CACHE).then(c => c.put(e.request, copy));
    return res;
  }).catch(() => caches.match("/index.html"))));
});
self.addEventListener("push", e => {
  let data = { title: "HAYU 🐱", body: "Promemoria casa e gatti.", url: "/" };
  try { data = Object.assign(data, e.data.json()); } catch (err) {}
  e.waitUntil(self.registration.showNotification(data.title, { body: data.body, icon: "/public/brand/logo.svg", badge: "/public/brand/logo.svg", data: { url: data.url || "/" }, vibrate: [80, 40, 80] }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: "window" }).then(list => {
    const url = (e.notification.data && e.notification.data.url) || "/";
    for (const c of list) if ("focus" in c) { c.navigate(url); return c.focus(); }
    return clients.openWindow(url);
  }));
});
