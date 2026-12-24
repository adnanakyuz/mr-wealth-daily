// Çevrimdışı okuma: her dosya önce internetten istenir, gelen kopya cihaza kaydedilir;
// internet yoksa cihazdaki son kopya okunur. Sürüm değişince eski önbellek silinir
// (Türkçe gazeteden kalan "fo-v9" dahil).
const SURUM = "mwd-v7";
const ISKELET = ["./", "index.html", "uygulama.js", "acilis.js", "sema.js", "grafik.js", "harita.js", "harita-veri.js", "yazi/yazi.css", "yazi/playfair-latin.woff2", "yazi/inter-latin.woff2", "manifest.webmanifest", "coin.webp", "ikonlar/ikon-64.png", "ikonlar/ikon-192.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(SURUM).then((c) => c.addAll(ISKELET)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== SURUM).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

async function onceAg(req) {
  const c = await caches.open(SURUM);
  try {
    // no-cache: tarayıcının 10 dakikalık kopyasına güvenme, sunucuya "yeni sürüm var mı?" diye sor.
    const r = await fetch(req.mode === "navigate" ? req.url : req, { cache: "no-cache" });
    if (r.status === 200) c.put(req, r.clone()).catch(() => {});
    return r;
  } catch {
    return (await c.match(req, { ignoreSearch: true })) || Response.error();
  }
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  // Para videosu parça parça istenir (Range); ona dokunma, tarayıcı kendi halletsin.
  if (req.method !== "GET" || req.headers.has("range")) return;
  const u = new URL(req.url);
  // Sürüm bilgisi her zaman internetten gelir, saklanmaz.
  if (u.origin === location.origin && !u.pathname.endsWith("/surum.json")) e.respondWith(onceAg(req));
});
