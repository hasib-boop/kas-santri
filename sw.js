/* Service worker Keuangan Santri UNU.
   Hanya menyimpan "kerangka" aplikasi (HTML, ikon, pustaka) agar cepat dibuka.
   Data (Supabase) TIDAK pernah disimpan di sini, selalu langsung dari server. */
const VERSI = "kas-v7";
const LIB = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.58.0/dist/umd/supabase.min.js";
const KERANGKA = ["/", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png", "/supabase.min.js", LIB];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(VERSI).then((c) => Promise.all(KERANGKA.map((u) => c.add(u).catch(() => {})))).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSI).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const u = new URL(req.url);

  // Data & login: selalu langsung ke server, jangan disimpan.
  if (u.hostname.endsWith("supabase.co") || u.hostname.endsWith("supabase.in")) return;

  // Halaman utama: buka cepat. Ambil versi terbaru kalau server menjawab dalam 2,5 detik,
  // kalau lambat atau offline pakai simpanan lalu perbarui di belakang layar.
  if (req.mode === "navigate") {
    e.respondWith((async () => {
      const c = await caches.open(VERSI);
      const ada = await c.match("/");
      const net = fetch(req).then((r) => { if (r && r.ok) c.put("/", r.clone()); return r; });
      if (!ada) return net.catch(() => new Response("Tidak ada koneksi internet.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } }));
      e.waitUntil(net.catch(() => {}));
      return Promise.race([net, new Promise((_, no) => setTimeout(no, 2500))]).catch(() => ada);
    })());
    return;
  }

  // Ikon, manifest, dan pustaka supabase-js: pakai simpanan, perbarui di belakang layar.
  const bolehSimpan = u.origin === location.origin || u.hostname === "cdn.jsdelivr.net" || u.hostname === "unpkg.com";
  if (!bolehSimpan) return;
  e.respondWith(
    caches.open(VERSI).then((c) =>
      c.match(req).then((ada) => {
        if (!ada && req.url === LIB) c.add(LIB).catch(() => {});
        const ambil = fetch(req).then((r) => { if (r && r.ok) c.put(req, r.clone()); return r; }).catch(() => ada || Response.error());
        return ada || ambil;
      })
    )
  );
});
