/* Service worker Keuangan Santri UNU.
   Hanya menyimpan "kerangka" aplikasi (HTML, ikon, pustaka) agar cepat dibuka.
   Data (Supabase) TIDAK pernah disimpan di sini, selalu langsung dari server. */
const VERSI = "kas-v1";
const KERANGKA = ["/", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png"];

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

  // Halaman utama: ambil versi terbaru dulu, kalau offline pakai simpanan.
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((r) => {
          const salin = r.clone();
          caches.open(VERSI).then((c) => c.put("/", salin));
          return r;
        })
        .catch(() => caches.match("/").then((r) => r || new Response("Tidak ada koneksi internet.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } })))
    );
    return;
  }

  // Ikon, manifest, dan pustaka supabase-js: pakai simpanan, perbarui di belakang layar.
  const bolehSimpan = u.origin === location.origin || u.hostname === "cdn.jsdelivr.net";
  if (!bolehSimpan) return;
  e.respondWith(
    caches.open(VERSI).then((c) =>
      c.match(req).then((ada) => {
        const ambil = fetch(req).then((r) => { if (r && r.ok) c.put(req, r.clone()); return r; }).catch(() => ada);
        return ada || ambil;
      })
    )
  );
});
