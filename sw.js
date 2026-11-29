// WASLA Service Worker — تخزين الملفات الثابتة للعمل الأساسي دون اتصال.
// لا يتم تخزين طلبات Supabase (بيانات حية وحساسة).
const CACHE = "wasla-v1";
const CORE = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./config.js",
  "./manifest.webmanifest",
  "./assets/wasla-logo.png",
  "./assets/background.png",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/icons/favicon-64.png",
];

self.addEventListener("install", (event) => {
  // نخزّن كل ملف على حدة: ملف مفقود (مثل الشعار قبل رفعه) لا يُفشل التخزين كله
  event.waitUntil(caches.open(CACHE).then((c) =>
    Promise.all(CORE.map((u) => c.add(u).catch(() => null)))));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // لا نخزّن أي طلبات لخادم Supabase أو لطرف ثالث
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match("./index.html")))
  );
});
