// Jalankan: node tests/lanjut.test.js (dari folder lanjut)
const fs=require("fs"),assert=require("assert");
const src=fs.readFileSync(__dirname+"/../index.html","utf8").split("/*LANJUT-START*/")[1].split("/*LANJUT-END*/")[0];
const rp=n=>"Rp"+Number(n).toLocaleString("id-ID"),blf=b=>["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"][+b.slice(5,7)-1]+" "+b.slice(0,4);
const S={kb:{},st:{jatuh_tempo_hari:1},bukti:[{status:"menunggu"}],roster:[]};
const tunggak=r=>r.nama==="Lunas"?[]:["2026-11-01"],bln0=()=>"2026-12",hari=()=>"2026-12-07",tglF=s=>s,esc=s=>s,skripUrl=()=>"x",info=()=>{},kirimPesan=()=>{};
const globalThis_localStorage={getItem:()=>null,setItem(){}};global.localStorage=globalThis_localStorage;
const M=new Function("S","rp","blf","tunggak","bln0","hari","tglF","esc","skripUrl","info","kirimPesan",src+";return{IURAN_BAWAAN,nom,klasterKeluar,cekTagih}")(S,rp,blf,tunggak,bln0,hari,tglF,esc,skripUrl,info,kirimPesan);
// tarif
[[2021,0],[2022,150000],[2024,150000],[2025,200000],[2026,200000],[2027,0],[NaN,0]].forEach(([a,v])=>assert.strictEqual(M.IURAN_BAWAAN(a),v,"angkatan "+a));
assert.strictEqual(M.nom("25000.5"),25001);assert.strictEqual(M.nom("-1"),0);
// klaster per bulan: terbaru terbuka, lainnya dilipat; total per bulan benar
const L=[{tanggal:"2026-12-03",jumlah:100000,uraian:"A"},{tanggal:"2026-12-01",jumlah:50000,uraian:"B"},{tanggal:"2026-11-20",jumlah:70000,uraian:"C"},{tanggal:"2026-10-02",jumlah:30000,uraian:"D"}];
let h=M.klasterKeluar(L,"b",x=>`<i>${x.uraian}</i>`);
assert.ok(h.indexOf("Desember 2026")<h.indexOf("November 2026")&&h.indexOf("November 2026")<h.indexOf("Oktober 2026"),"urutan bulan");
assert.ok(h.includes("−Rp150.000")&&h.includes("2 transaksi"));
assert.ok(h.includes("<i>A</i>")&&h.includes("<i>B</i>")&&!h.includes("<i>C</i>")&&!h.includes("<i>D</i>"),"hanya bulan terbaru terbuka");
S.kb["b2026-11"]=true;h=M.klasterKeluar(L,"b",x=>`<i>${x.uraian}</i>`);assert.ok(h.includes("<i>C</i>"),"buka bulan lain");
assert.strictEqual(M.klasterKeluar([],"b",x=>""),"");
// pemeriksaan tagihan
S.roster=[{role:"santri",aktif:true,nama:"Ani",angkatan:2024,email:"a@x"},{role:"santri",aktif:true,nama:"Budi",angkatan:null,email:"b@x"},{role:"santri",aktif:true,nama:"Lunas",angkatan:2023,email:"c@x"}];
let c=M.cekTagih();assert.ok(c.masalah.some(m=>/Angkatan belum diisi/.test(m)&&/Budi/.test(m)));assert.strictEqual(c.siapOtomatis,false);assert.strictEqual(c.rs.length,2);
S.roster[1].angkatan=2025;c=M.cekTagih();assert.strictEqual(c.masalah.length,0);assert.strictEqual(c.siapOtomatis,true);assert.ok(c.peringatan.some(p=>/menunggu verifikasi/.test(p)));
S.roster=[S.roster[2]];c=M.cekTagih();assert.ok(c.masalah.some(m=>/Tidak ada santri/.test(m)));
console.log("Lanjutan: semua tes lulus");
