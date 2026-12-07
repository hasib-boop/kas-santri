/* Service worker Keuangan Santri UNU.
   Hanya menyimpan "kerangka" aplikasi (HTML, ikon, pustaka) agar cepat dibuka.
   Data (Supabase) TIDAK pernah disimpan di sini, selalu langsung dari server. */
const VERSI = "kas-v8";
const LIB = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.58.0/dist/umd/supabase.min.js";
const LOKAL = "/supabase.min.js?v=2.58.0"; // harus sama persis dengan alamat yang diminta index.html
const KERANGKA = ["/", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png", LOKAL, LIB];

// Berkas .js hanya disimpan kalau isinya benar-benar JavaScript. Mencegah halaman HTML
// (mis. jawaban 200 untuk berkas yang tidak ada) tersimpan sebagai pustaka dan merusak aplikasi.
const adalahJs = (u) => /\.js(\?|$)/.test(u);
const sah = (u, r) => !!r && r.ok && (!adalahJs(u) || /javascript|ecmascript/i.test(r.headers.get("content-type") || ""));

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(VERSI)
      .then((c) => Promise.all(KERANGKA.map((u) =>
        fetch(u, { cache: "reload" }).then((r) => { if (sah(u, r)) return c.put(u, r.clone()); }).catch(() => {})
      )))
      .then(() => self.skipWaiting())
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

  // Halaman utama: pakai versi terbaru kalau server menjawab dalam 2,5 detik dan hasilnya normal.
  // Kalau lambat, offline, atau server mengembalikan error, pakai simpanan lalu perbarui di belakang layar.
  if (req.mode === "navigate") {
    e.respondWith((async () => {
      const c = await caches.open(VERSI);
      const ada = await c.match("/");
      const net = fetch(req).then((r) => { if (r && r.ok) c.put("/", r.clone()); return r; });
      if (!ada) return net.catch(() => new Response("Tidak ada koneksi internet.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } }));
      e.waitUntil(net.catch(() => {}));
      const normal = net.then((r) => { if (!r.ok) throw new Error("respons tidak normal"); return r; });
      return Promise.race([normal, new Promise((_, no) => setTimeout(no, 2500))]).catch(() => ada);
    })());
    return;
  }

  // Ikon, manifest, dan pustaka supabase-js: pakai simpanan, perbarui di belakang layar.
  const bolehSimpan = u.origin === location.origin || u.hostname === "cdn.jsdelivr.net" || u.hostname === "unpkg.com";
  if (!bolehSimpan) return;
  e.respondWith(
    caches.open(VERSI).then((c) =>
      c.match(req).then((ada) => {
        const ambil = fetch(req).then((r) => { if (sah(req.url, r)) c.put(req, r.clone()); return r; }).catch(() => ada || Response.error());
        return ada || ambil;
      })
    )
  );
});
