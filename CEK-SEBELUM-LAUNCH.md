# Cek keamanan sebelum launch

Bagian kode sudah diperiksa. Yang di bawah ini hanya bisa dipastikan dari sisi
Supabase, jadi harus kamu jalankan sendiri. Kerjakan berurutan, masing-masing
sekitar 1 menit.

## A. Uji dari akun SANTRI (paling penting)

Masuk ke aplikasi memakai akun **santri biasa**, buka DevTools (Ctrl+Shift+I di
komputer, tab Console), lalu tempel ini. Tidak ada data yang berubah.

```js
const me = S.me.email;
console.log('1. Santri bisa melihat data santri lain? (harus false)',
  (await sb.from('roster').select('email')).data.length > 1);
console.log('2. Santri bisa mengubah kolom role/aktif miliknya? (harus false)',
  (await sb.from('roster').update({ role: S.me.role, aktif: S.me.aktif }).eq('email', me).select()).data.length > 0);
console.log('3. Santri bisa melihat bukti bayar orang lain? (harus false)',
  (await sb.from('bukti').select('email')).data.some(x => x.email !== me));
console.log('4. Santri bisa melihat iuran orang lain? (harus false)',
  (await sb.from('iuran').select('email')).data.some(x => x.email !== me));
```

Semua harus `false`. Kalau ada yang `true`, **jangan launch dulu** dan kirim
hasilnya ke saya. Nomor 2 adalah yang paling berbahaya: kalau `true`, santri
bisa mengangkat dirinya sendiri menjadi Bendahara.

## B. Uji tanpa login

Buka aplikasi di jendela samaran (Incognito), jangan login, lalu di Console:

```js
console.log(await sb.rpc('email_dari_nim', { p_nim: '<ISI SATU NIM ASLI>' }));
```

Kalau yang keluar adalah alamat email, berarti siapa pun bisa mencari email
santri dari NIM. Risikonya sedang. Boleh diterima untuk awal, tetapi catat.

## C. Audit di Supabase (SQL Editor)

Jalankan satu per satu, lalu Export → Download CSV dan kirim ke saya.

```sql
-- 1. RLS aktif di semua tabel?
select tablename, rowsecurity from pg_tables where schemaname = 'public' order by 1;

-- 2. Semua aturan akses
select tablename, policyname, cmd, roles, qual, with_check
from pg_policies where schemaname in ('public','storage') order by tablename, cmd;

-- 3. Fungsi mana yang bisa dipanggil tanpa login
select p.proname, pg_get_function_identity_arguments(p.oid) as args,
       p.prosecdef as security_definer,
       has_function_privilege('anon', p.oid, 'execute') as anon_boleh
from pg_proc p where p.pronamespace = 'public'::regnamespace order by 1;
```

## D. Ganti kata rahasia pengingat

Kata rahasia lama sudah terlihat di percakapan, jadi anggap sudah bocor.

1. Buat kata baru (acak, 24 karakter atau lebih).
2. Ganti di Apps Script: Project Settings → Script properties → `KATA_RAHASIA`.
3. Ganti di sisi Supabase, di tempat fungsi `ambil_pengingat` dan
   `catat_pengingat` membandingkannya. Untuk melihat letaknya:
   ```sql
   select proname, pg_get_functiondef(oid) from pg_proc
   where pronamespace = 'public'::regnamespace
     and proname in ('ambil_pengingat','catat_pengingat');
   ```
4. Uji dengan menjalankan fungsi `uji` di Apps Script.

## E. Keamanan header (opsional tapi disarankan)

Taruh `vercel.json` di folder proyek (sejajar dengan `index.html`), lalu deploy.
Uji dulu di preview deployment Vercel sebelum ke domain utama. Kalau ada yang
rusak (misalnya foto tidak muncul), hapus file itu dan deploy ulang.

## F. Hal yang akan terjadi setelah launch

- **Supabase paket gratis berhenti otomatis** kalau seminggu hampir tanpa
  aktivitas. Saat libur semester ini bisa terjadi. Buka dashboard Supabase
  sesekali, atau pakai paket Pro.
- **Paket gratis tidak punya cadangan otomatis.** Unduh data berkala:
  Table Editor → tiap tabel → Export CSV (roster, bukti, iuran, pengeluaran,
  settings, pribadi), minimal sebulan sekali.
- **Realtime dibatasi 200 koneksi bersamaan** di paket gratis. Kalau lebih dari
  itu membuka aplikasi bersamaan, layar tidak lagi memperbarui sendiri (aplikasi
  tetap berfungsi).
