-- Jalankan di Supabase SQL Editor (sekali). Aman diulang.
-- 1) Tarif standar: 2022-2024 = Rp150.000, 2025-2026 = Rp200.000
insert into public.tarif_angkatan (angkatan, nominal) values
  (2022,150000),(2023,150000),(2024,150000),(2025,200000),(2026,200000)
on conflict (angkatan) do update set nominal = excluded.nominal;

-- 2) Nominal iuran per santri: tarif angkatan -> tarif standar -> iuran umum
create or replace function public.iuran_santri(p_email text)
returns integer language plpgsql stable security definer set search_path = public as $$
declare a int; n int;
begin
  select nullif(r.angkatan::text,'')::int into a from public.roster r where lower(r.email)=lower(p_email);
  select t.nominal into n from public.tarif_angkatan t where t.angkatan = a;
  if n is null then
    n := case when a between 2022 and 2024 then 150000 when a between 2025 and 2026 then 200000 end;
  end if;
  if n is null then select s.iuran into n from public.settings s where s.id = 1; end if;
  return coalesce(n,0);
end $$;
grant execute on function public.iuran_santri(text) to authenticated;

-- 3) Jumlah pada bukti baru selalu mengikuti tarif (nominal per bulan x jumlah bulan),
--    apa pun isi fungsi kirim_bukti. Bukti lama tidak diubah.
create or replace function public.bukti_set_jumlah() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.jumlah := public.iuran_santri(new.email) * coalesce(cardinality(new.bulan),0);
  return new;
end $$;
drop trigger if exists trg_bukti_jumlah on public.bukti;
create trigger trg_bukti_jumlah before insert on public.bukti
  for each row execute function public.bukti_set_jumlah();
