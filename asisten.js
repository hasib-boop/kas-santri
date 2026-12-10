// Vercel Serverless Function: /api/asisten
// Env wajib di Vercel: ANTHROPIC_API_KEY   (opsional: ANTHROPIC_MODEL)
const SB_URL = "https://iirssutilikqhpxchqmx.supabase.co";
const SB_KEY = "sb_publishable_WeIu3S-7KsTXabdw6DlnTw_45r1tm8a";
const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";
const pakai = new Map(); // pembatas laju sederhana per pengguna (per instance)

function bersih(x, k) {
  if (!x || typeof x !== "object") return null;            // [tambahan] abaikan item rusak
  const dompet = k.dompet || [], kat = k.kategori || [];
  if (!dompet.length) return null;                          // [tambahan] tanpa dompet tidak bisa mencatat
  const j = ["keluar", "masuk", "pindah"].includes(x.j) ? x.j : "keluar";
  const d = dompet.includes(x.d) ? x.d : dompet[0];
  const o = { j, n: Math.round(+x.n) || 0, d, t: /^\d{4}-\d{2}-\d{2}$/.test(x.t) ? x.t : k.hari, c: String(x.c || "").slice(0, 80) };
  if (j === "pindah") { o.ke = dompet.includes(x.ke) && x.ke !== d ? x.ke : dompet.find(w => w !== d) || d; o.k = "Pindah saldo"; o.c = ""; }
  else o.k = kat.includes(x.k) ? x.k : (j === "masuk" ? "Lainnya" : (kat.includes("Lainnya") ? "Lainnya" : (kat[kat.length - 1] || "Lainnya")));
  return o.n > 0 && o.n <= 10000000000 ? o : null;          // [tambahan] batas atas Rp 10 miliar
}

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "Gunakan POST" });
  try {
    if (!process.env.ANTHROPIC_API_KEY) return res.status(500).json({ error: "ANTHROPIC_API_KEY belum diatur di Vercel." });
    const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    const pesan = String(b.pesan || "").slice(0, 600).trim();
    if (!pesan || !b.token) return res.status(400).json({ error: "Data tidak lengkap." });

    const u = await fetch(SB_URL + "/auth/v1/user", { headers: { apikey: SB_KEY, Authorization: "Bearer " + b.token } });
    if (!u.ok) return res.status(401).json({ error: "Sesi tidak valid. Silakan masuk lagi." });
    const uid = (await u.json()).id;
    const now = Date.now(), arr = (pakai.get(uid) || []).filter(t => now - t < 60000);
    if (arr.length >= 15) return res.status(429).json({ error: "Terlalu cepat. Coba lagi sebentar." });
    arr.push(now); pakai.set(uid, arr);
    // [tambahan] bersihkan data pengguna lama agar Map tidak membesar terus
    if (pakai.size > 500) for (const [id, a] of pakai) if (!a.some(t => now - t < 60000)) pakai.delete(id);

    const k = b.konteks || {};
    // [tambahan] batasi ukuran konteks dari klien (hemat token)
    if (JSON.stringify(k).length > 8000) return res.status(413).json({ error: "Data terlalu besar." });

    const sistem = `Kamu adalah Asisten AI di aplikasi Keuangan Santri UNU Yogyakarta, membantu mahasiswa/santri mencatat dan memahami keuangan pribadinya. Jawab singkat, ramah, bahasa Indonesia santai-sopan.
Hari ini: ${k.hari}. Dompet: ${JSON.stringify(k.dompet)}. Kategori: ${JSON.stringify(k.kategori)}.
Data pengguna (ringkasan): ${JSON.stringify({ saldo: k.saldo, bulan_ini: k.bulanIni, anggaran: k.anggaran, transaksi_terakhir: k.terakhir })}
Balas HANYA JSON valid tanpa teks lain, bentuk: {"jawab":"teks untuk pengguna","tx":[{"j":"keluar|masuk|pindah","n":angka_rupiah,"k":"kategori dari daftar","d":"dompet dari daftar","ke":"dompet tujuan (hanya pindah)","t":"YYYY-MM-DD","c":"catatan singkat"}]}
Aturan: isi "tx" hanya bila pengguna jelas ingin mencatat transaksi (selesaikan "ribu/juta/rb/k"; "kemarin" = hari ini minus 1). Jika hanya bertanya atau minta saran, "tx" kosong dan jawab berdasarkan data. Jangan mengarang angka yang tidak ada di data. Saran harus praktis dan tidak menggurui. Jangan pernah menyarankan pinjaman berbunga atau investasi berisiko tinggi.`;

    const msgs = (Array.isArray(b.riwayat) ? b.riwayat : []).slice(-6)
      .map(m => ({ role: m.r === "ai" ? "assistant" : "user", content: String(m.t || "").slice(0, 600) }))
      .filter(m => m.content);
    msgs.push({ role: "user", content: pesan });

    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: MODEL, max_tokens: 700, system: sistem, messages: msgs }),
    });
    if (!r.ok) return res.status(502).json({ error: "Layanan AI sedang sibuk. Coba lagi." });
    const txt = ((await r.json()).content || []).map(c => c.text || "").join("").replace(/```json|```/g, "").trim();
    let o; try { o = JSON.parse(txt.slice(txt.indexOf("{"), txt.lastIndexOf("}") + 1)); } catch (e) { o = { jawab: txt, tx: [] }; }
    const tx = (Array.isArray(o.tx) ? o.tx : []).slice(0, 5).map(x => bersih(x, k)).filter(Boolean);
    return res.status(200).json({ jawab: String(o.jawab || "").slice(0, 1200), tx });
  } catch (e) {
    return res.status(500).json({ error: "Terjadi kesalahan di server." });
  }
};
