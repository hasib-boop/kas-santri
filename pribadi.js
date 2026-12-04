/* FITUR UANG PRIBADI untuk Kas Santri.
   Dimuat SETELAH script utama: tambahkan <script src="pribadi.js"></script> tepat sebelum </body> di index.html. */
(()=>{
const KEL=[["Makan & Minum","🍽"],["Transportasi","🚲"],["Tagihan & Pulsa","⚡"],["Sedekah & Zakat","🤲"],["Pendidikan","📚"],["Belanja","🛍"],["Kesehatan","💊"],["Hiburan","🎮"],["Lainnya","•"]];
const MAS=["Kiriman orang tua","Beasiswa","Gaji / Kerja","Lainnya"];
const BLNF=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
const ikon=(k,j)=>j==="masuk"?"💰":k==="Transfer"?"⇄":(KEL.find(x=>x[0]===k)||["","•"])[1];
const ikD={Tunai:"💵",Bank:"🏦","E-wallet":"📱"};
const sum=(a,f)=>a.reduce((s,x)=>s+(f(x)||0),0);
const bk=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0");
const bln0=()=>bk(new Date());
const geser=(b,n)=>{const [y,m]=b.split("-").map(Number);return bk(new Date(y,m-1+n,1))};
const bNama=b=>BLNF[+b.slice(5,7)-1]+" "+b.slice(0,4);
const tg=s=>+s.slice(8,10)+" "+BLN[+s.slice(5,7)-1]+" "+s.slice(0,4);
const hariIni=()=>new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
const tglPanjang=()=>new Date().toLocaleDateString("id-ID",{day:"numeric",month:"long",year:"numeric"});
const sapaan=()=>{const h=new Date().getHours();return h>=4&&h<11?"Selamat pagi":h>=11&&h<15?"Selamat siang":h>=15&&h<18?"Selamat sore":"Selamat malam"};

const P={on:false,tab:"beranda",bulan:bln0(),form:null,fd:null,filter:"semua",siap:false,err:null,d:{dompet:[],trx:[],ang:[],tgt:[]}};
try{P.on=localStorage.getItem("modeKas")==="pribadi"}catch(e){}
const dlm=b=>P.d.trx.filter(t=>t.tanggal.startsWith(b));
const nyata=t=>t.kategori!=="Transfer";
const masuk=b=>sum(dlm(b).filter(t=>t.jenis==="masuk"&&nyata(t)),t=>t.jumlah);
const keluar=b=>sum(dlm(b).filter(t=>t.jenis==="keluar"&&nyata(t)),t=>t.jumlah);
const pakai=(k,b)=>sum(dlm(b).filter(t=>t.jenis==="keluar"&&t.kategori===k),t=>t.jumlah);
const saldo=()=>{const s={};P.d.dompet.forEach(d=>{s[d.id]=+d.saldo_awal||0});P.d.trx.forEach(t=>{if(t.dompet_id in s)s[t.dompet_id]+=(t.jenis==="masuk"?1:-1)*t.jumlah});return s};
const dnama=(id,alt)=>(P.d.dompet.find(d=>d.id===id)||{}).nama||alt||"–";

/* ---------- Gaya tambahan (memakai warna tema yang sudah ada) ---------- */
const css=document.createElement("style");
css.textContent=`.pg{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.pc{background:var(--pn,#151c0e);border:1px solid var(--ln,#25311a);border-radius:18px;padding:12px 14px;display:flex;flex-direction:column;gap:4px;text-align:left;color:var(--tx,#f5f9ef);cursor:pointer;font:inherit}
.pc b{font-size:16px}
.ar{display:flex;gap:10px;overflow-x:auto;padding-bottom:6px}
.ac{flex:none;width:112px;background:var(--pn2,#1c2513);border-radius:18px;padding:12px 8px;text-align:center;display:flex;flex-direction:column;gap:6px;align-items:center}
.rg{width:58px;height:58px;border-radius:50%;background:conic-gradient(var(--c,#b6f034) calc(var(--p,0)*1%),rgba(128,128,128,.3) 0);display:flex;align-items:center;justify-content:center}
.rg span{width:44px;height:44px;border-radius:50%;background:var(--pn2,#1c2513);display:flex;align-items:center;justify-content:center;font-size:18px}
.bar{height:10px;border-radius:99px;background:rgba(128,128,128,.3)}.bar i{display:block;height:100%;border-radius:99px;background:var(--lime,#b6f034)}
.pl{background:none;border:0;color:var(--mu,#8f9e80);font-size:12px;font-weight:700;padding:2px 6px;cursor:pointer}
.tr{display:flex;gap:8px;align-items:flex-end;height:110px}.tc{flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;height:100%}
.tb{flex:1;display:flex;gap:3px;align-items:flex-end;width:100%}.tb i{flex:1;border-radius:6px 6px 0 0;min-height:2px}`;
document.head.appendChild(css);

/* ---------- Data ---------- */
async function muat(){
  const [a,b,c,d]=await Promise.all([
    sb.from("pribadi_dompet").select("*").order("dibuat_at"),
    sb.from("pribadi_transaksi").select("*").order("tanggal",{ascending:false}).limit(2000),
    sb.from("pribadi_anggaran").select("*"),
    sb.from("pribadi_target").select("*")]);
  P.err=a.error&&/relation|does not exist|schema cache|column/i.test(a.error.message)?"Tabel pribadi belum lengkap. Jalankan pribadi.sql di Supabase SQL Editor.":null;
  P.d={dompet:a.data||[],trx:b.data||[],ang:c.data||[],tgt:d.data||[]};P.siap=true;paint();
}
function langgan(){
  if(P.ch)return;let t;const r=()=>{clearTimeout(t);t=setTimeout(muat,300)};
  P.ch=sb.channel("pribadi");
  ["pribadi_dompet","pribadi_transaksi","pribadi_anggaran","pribadi_target"].forEach(tb=>P.ch.on("postgres_changes",{event:"*",schema:"public",table:tb},r));
  P.ch.subscribe();
}

/* ---------- Komponen ---------- */
function pHeader(judul,jumlah,badge,sub,aksi){
  const nm=(S.me.nama||"").split(" ")[0];
  return `<div class="top-lime"><div class="topbar"><div class="user-chip"><div class="avatar">${esc(inisial(S.me.nama))}</div>
<div class="user-meta"><span>${tglPanjang()}</span><b><span class="sapa" style="display:inline;font-size:inherit;color:inherit;font-weight:800">${sapaan()}</span>, ${esc(nm)}</b></div></div>
<div class="top-icons"><button class="ic-btn" data-a="pmode" title="Ganti mode" aria-label="Ganti ke mode pondok">⇄</button></div></div>
<div class="bal-card"><div class="bal-head"><span>${judul}</span><span>•••</span></div><div class="bal-amt">${jumlah}</div>
<div><span class="bal-badge">${badge}</span><span class="bal-sub">${sub}</span></div>${aksi?`<div class="qa-grid">${aksi}</div>`:""}</div></div>`;
}
function baris(t,aksi){
  const m=t.jenis==="masuk",tr=t.kategori==="Transfer";
  return `<div class="row"><div class="tx-left"><div class="tx-ic${m||tr?"":" out"}">${ikon(t.kategori,t.jenis)}</div><div style="min-width:0"><div class="tx-title">${esc(t.catatan||t.kategori)}</div><span class="m">${esc(t.kategori)} · ${esc(dnama(t.dompet_id,t.metode))} · ${tg(t.tanggal)}</span></div></div>
<div style="text-align:right;flex:none"><b style="color:${tr?"inherit":m?"var(--ok-t,#96f056)":"var(--bt,#ff8978)"}">${m?"+":"−"}${rp(t.jumlah)}</b>${aksi&&!tr?`<br><button class="pl" data-a="pedit" data-v="${t.id}">Edit</button><button class="pl" data-a="phapus" data-v="${t.id}">Hapus</button>`:""}</div></div>`;
}
const navBulan=()=>`<div class="k" style="display:flex;justify-content:space-between;align-items:center"><button class="ic-btn" data-a="pgeser" data-v="-1" aria-label="Bulan sebelumnya">‹</button><b>${bNama(P.bulan)}</b><button class="ic-btn" data-a="pgeser" data-v="1" aria-label="Bulan berikutnya">›</button></div>`;
const kosongDompet=()=>`<div class="k"><h2>Mulai dengan dompet pertama</h2><p class="m">Dompet adalah tempat uangmu: tunai, rekening, atau e-wallet.</p><div class="ch" style="margin-top:10px"><button data-a="pcepat" data-v="Tunai|Tunai">💵 Tunai</button><button data-a="pcepat" data-v="Rekening Bank|Bank">🏦 Bank</button><button data-a="pcepat" data-v="E-wallet|E-wallet">📱 E-wallet</button></div></div>`;

function fTrx(){
  const e=P.d.trx.find(x=>x.id===P.form.id)||{},j=P.form.jenis,kat=j==="masuk"?MAS:KEL.map(x=>x[0]);
  return `<div class="k"><h2>${P.form.id?"Edit":"Catat"} transaksi</h2>
<div class="ch"><button data-a="pjenis" data-v="keluar" class="${j==="keluar"?"on":""}">Pengeluaran</button><button data-a="pjenis" data-v="masuk" class="${j==="masuk"?"on":""}">Pemasukan</button></div>
<label>Jumlah (Rp)<input id="pj" type="number" inputmode="numeric" min="1" value="${e.jumlah||""}"></label>
<label>Kategori<select id="pk">${kat.map(k=>`<option ${e.kategori===k?"selected":""}>${esc(k)}</option>`).join("")}</select></label>
<label>Dompet<select id="pd">${P.d.dompet.map(d=>`<option value="${d.id}" ${e.dompet_id===d.id?"selected":""}>${esc(d.nama)}</option>`).join("")}</select></label>
<label>Tanggal<input id="pt" type="date" value="${e.tanggal||hariIni()}"></label>
<label>Catatan<input id="pc" value="${esc(e.catatan||"")}" placeholder="Contoh: Ayam geprek"></label>
<button class="b" data-a="psimpan">Simpan</button><button class="b g" data-a="ptutup">Batal</button></div>`;
}
function fPindah(){
  const o=P.d.dompet.map(d=>`<option value="${d.id}">${esc(d.nama)}</option>`).join("");
  return `<div class="k"><h2>Pindah saldo antar dompet</h2><label>Dari<select id="pa">${o}</select></label><label>Ke<select id="pb">${o}</select></label>
<label>Jumlah (Rp)<input id="pn" type="number" inputmode="numeric" min="1"></label><label>Tanggal<input id="pt" type="date" value="${hariIni()}"></label>
<button class="b" data-a="ppindah">Pindahkan</button><button class="b g" data-a="ptutup">Batal</button></div>`;
}

/* ---------- Tampilan tab ---------- */
function vBeranda(){
  const s=saldo(),b=bln0(),D=P.d.dompet,total=sum(D,d=>s[d.id]),mk=masuk(b),kl=keluar(b),pv=geser(b,-1),kp=keluar(pv);
  let insight="";
  if(kp>0){const p=Math.round((kl-kp)/kp*100),n=new Date();insight=`Pengeluaran ${p<=0?"turun":"naik"} ${Math.abs(p)}% dibanding ${bNama(pv)}${n.getDate()<new Date(n.getFullYear(),n.getMonth()+1,0).getDate()?" (bulan lalu sudah penuh)":""}.`}
  const qa=`<button class="qa-item" data-a="pform" data-v="keluar"><span class="qa-circle">＋</span>Catat</button>
<button class="qa-item" data-a="ppindahbuka"><span class="qa-circle">⇄</span>Pindah</button>
<button class="qa-item" data-a="ptab" data-v="anggaran"><span class="qa-circle">◔</span>Anggaran</button>
<button class="qa-item" data-a="ptab" data-v="laporan"><span class="qa-circle">▤</span>Laporan</button>`;
  const ag=P.d.ang.map(g=>{const p=pakai(g.kategori,b),pc=Math.round(p/g.batas*100),c=pc>=100?"#ff8978":pc>=80?"#f6c453":"var(--lime,#b6f034)";
    return `<div class="ac"><div class="rg" style="--p:${Math.min(100,pc)};--c:${c}"><span>${ikon(g.kategori,"keluar")}</span></div><b style="font-size:12px">${esc(g.kategori)}</b><span class="m" style="${pc>=100?"color:#ff8978":""}">${pc}% · sisa ${rp(Math.max(0,g.batas-p))}</span></div>`}).join("");
  return pHeader("Total saldo",rp(total),`▲ ${rp(mk)}`,`▼ ${rp(kl)} bulan ini`,qa)+
  (D.length?`<div class="sec-head"><h2>Dompet</h2><button class="pl" data-a="ptab" data-v="atur">Kelola</button></div><div class="pg">${D.map(d=>`<div class="pc"><span class="m">${ikD[d.jenis]||""} ${esc(d.nama)}</span><b>${rp(s[d.id])}</b></div>`).join("")}${D.length>1?`<button class="pc" data-a="ppindahbuka"><span class="m">⇄ Antar dompet</span><b>Pindah saldo</b></button>`:""}</div>`:kosongDompet())+
  `<div class="sec-head"><h2>Anggaran bulan ini</h2><button class="pl" data-a="ptab" data-v="anggaran">Atur</button></div>`+
  (ag?`<div class="ar">${ag}</div>`:`<div class="k"><p class="m">Belum ada anggaran. Atur batas per kategori di tab Anggaran.</p></div>`)+
  (insight?`<p class="m">${insight}</p>`:"")+
  `<div class="sec-head"><h2>Transaksi terakhir</h2><button class="pl" data-a="ptab" data-v="transaksi">Semua</button></div><div class="k">${P.d.trx.slice(0,6).map(t=>baris(t,false)).join("")||`<p class="m">Belum ada transaksi. Tekan Catat untuk mulai.</p>`}</div>`;
}
function vTrx(){
  const f=P.filter,list=dlm(P.bulan).filter(t=>f==="semua"||t.jenis===f);
  return `<h1>Transaksi</h1>${navBulan()}`+
  (!P.d.dompet.length?kosongDompet():P.form?(P.form.pindah?fPindah():fTrx()):`<button class="b" data-a="pform" data-v="keluar">＋ Catat transaksi</button>${P.d.dompet.length>1?`<button class="b g" data-a="ppindahbuka">⇄ Pindah saldo</button>`:""}`)+
  `<div class="ch" style="margin-top:14px">${[["semua","Semua"],["masuk","Masuk"],["keluar","Keluar"]].map(([k,l])=>`<button data-a="pfilter" data-v="${k}" class="${f===k?"on":""}">${l}</button>`).join("")}</div>
<div class="k">${list.map(t=>baris(t,true)).join("")||`<p class="m">Belum ada transaksi di bulan ini.</p>`}</div>`;
}
function vAng(){
  const b=bln0();
  return `<h1>Anggaran</h1><p class="m">Batas pengeluaran per kategori untuk ${bNama(b)}. Kosongkan kolom untuk menghapus.</p><div class="k">`+
  KEL.map(([k,ik],i)=>{const g=P.d.ang.find(x=>x.kategori===k),p=pakai(k,b);
    return `<div style="margin-top:12px"><div class="row" style="border:0;padding:0"><b>${ik} ${esc(k)}</b><span class="m">${rp(p)} terpakai</span></div><input id="ag${i}" type="number" inputmode="numeric" min="0" placeholder="Batas per bulan (Rp)" value="${g?g.batas:""}">${g?`<div class="bar" style="margin-top:6px"><i style="width:${Math.min(100,Math.round(p/g.batas*100))}%"></i></div>`:""}</div>`}).join("")+
  `<button class="b" data-a="pagsimpan">Simpan anggaran</button></div>`;
}
function vTgt(){
  return `<h1>Tabungan</h1><div class="k"><h2>Target baru</h2><label>Nama target<input id="tn" placeholder="Contoh: Laptop, Wisuda"></label><label>Jumlah target (Rp)<input id="tt" type="number" inputmode="numeric" min="1"></label><button class="b" data-a="ptgtbaru">Tambah target</button></div>`+
  P.d.tgt.map(g=>{const p=Math.min(100,Math.round(g.terkumpul/g.target*100));
    return `<div class="k"><div class="row" style="border:0;padding:0"><b>${esc(g.nama)}</b><span class="p ${p>=100?"ok":"w"}">${p}%</span></div><div class="bar" style="margin:10px 0"><i style="width:${p}%"></i></div><p class="m">${rp(g.terkumpul)} dari ${rp(g.target)}</p>
<div style="display:flex;gap:8px;align-items:center"><input id="ts${g.id}" type="number" inputmode="numeric" min="1" placeholder="Setor (Rp)"><button class="b s" style="margin:6px 0 0" data-a="ptgtsetor" data-v="${g.id}">Setor</button></div><button class="pl" data-a="ptgthapus" data-v="${g.id}">Hapus target</button></div>`}).join("");
}
function vLap(){
  const b=P.bulan,mk=masuk(b),kl=keluar(b),per={};
  dlm(b).filter(t=>t.jenis==="keluar"&&nyata(t)).forEach(t=>{per[t.kategori]=(per[t.kategori]||0)+t.jumlah});
  const kat=Object.entries(per).sort((x,y)=>y[1]-x[1]),mx=Math.max(1,...kat.map(x=>x[1]));
  const enam=[...Array(6)].map((_,i)=>{const k=geser(b,i-5);return[k,masuk(k),keluar(k)]}),mx2=Math.max(1,...enam.flatMap(x=>[x[1],x[2]]));
  return `<h1>Laporan</h1>${navBulan()}<div class="k"><div class="row"><span class="m">Pemasukan</span><b style="color:var(--ok-t,#96f056)">${rp(mk)}</b></div><div class="row"><span class="m">Pengeluaran</span><b style="color:var(--bt,#ff8978)">${rp(kl)}</b></div><div class="row"><span class="m">Selisih</span><b>${rp(mk-kl)}</b></div></div>
<div class="sec-head"><h2>Pengeluaran per kategori</h2></div><div class="k">${kat.map(([k,v])=>`<div style="margin-bottom:12px"><div class="row" style="border:0;padding:0 0 4px"><span>${ikon(k,"keluar")} ${esc(k)}</span><b>${rp(v)}</b></div><div class="bar"><i style="width:${Math.round(v/mx*100)}%"></i></div></div>`).join("")||`<p class="m">Belum ada pengeluaran.</p>`}</div>
<div class="sec-head"><h2>6 bulan terakhir</h2></div><div class="k"><div class="tr">${enam.map(([k,m,x])=>`<div class="tc"><div class="tb"><i style="height:${Math.round(m/mx2*100)}%;background:var(--lime,#b6f034)"></i><i style="height:${Math.round(x/mx2*100)}%;background:#ff8978"></i></div><span class="m" style="font-size:11px">${BLN[+k.slice(5,7)-1]}</span></div>`).join("")}</div><p class="m" style="margin-top:10px">Hijau: pemasukan · Merah: pengeluaran</p></div>`;
}
function vAtur(){
  const s=saldo(),e=P.d.dompet.find(d=>d.id===P.fd)||{};
  return `<h1>Pengaturan pribadi</h1><div class="k"><h2>${P.fd?"Edit":"Tambah"} dompet</h2><label>Nama<input id="dn" value="${esc(e.nama||"")}" placeholder="Contoh: BCA Tabungan"></label>
<label>Jenis<select id="dj">${["Tunai","Bank","E-wallet"].map(j=>`<option ${e.jenis===j?"selected":""}>${j}</option>`).join("")}</select></label>
<label>Saldo awal (Rp)<input id="ds" type="number" inputmode="numeric" value="${e.saldo_awal??0}"></label><button class="b" data-a="pdsimpan">Simpan dompet</button>${P.fd?`<button class="b g" data-a="pdbatal">Batal</button>`:""}</div>
<div class="k">${P.d.dompet.map(d=>`<div class="row"><div><b>${ikD[d.jenis]||""} ${esc(d.nama)}</b><br><span class="m">${d.jenis} · saldo ${rp(s[d.id])}</span></div><div><button class="pl" data-a="pdedit" data-v="${d.id}">Edit</button><button class="pl" data-a="pdhapus" data-v="${d.id}">Hapus</button></div></div>`).join("")||`<p class="m">Belum ada dompet.</p>`}</div>
<button class="b g" data-a="pmode">⇄ Ganti ke mode Pondok</button>`;
}

const IC=(p)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const TABS=[["beranda","Beranda",IC('<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>')],["transaksi","Transaksi",IC('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>')],["anggaran","Anggaran",IC('<path d="M21 12a9 9 0 1 1-9-9v9z"/>')],["tabungan","Tabungan",IC('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>')],["laporan","Laporan",IC('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>')],["atur","Atur",IC('<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>')]];
const V={beranda:vBeranda,transaksi:vTrx,anggaran:vAng,tabungan:vTgt,laporan:vLap,atur:vAtur};

function tampil(){
  langgan();
  if(!P.siap&&!P.memuat){P.memuat=true;muat().finally(()=>{P.memuat=false})}
  const a=$("#app"),n=$("#nav");n.hidden=false;
  n.innerHTML=TABS.map(([k,l,i])=>`<button data-a="ptab" data-v="${k}" class="${P.tab===k?"on":""}">${i}<span>${l}</span></button>`).join("");
  a.innerHTML=P.err?`<div class="k"><h2>Perlu satu langkah lagi</h2><p>${P.err}</p><button class="b g" data-a="pmode">⇄ Kembali ke mode Pondok</button></div>`:!P.siap?`<div class="k"><p class="m">Memuat data pribadi…</p></div>`:V[P.tab]();
}
function suntik(){
  if(!(S.u&&S.me&&S.me.aktif)||S.tahan)return;
  const ic=$(".top-icons");
  if(ic){if(!ic.querySelector("[data-a=pmode]"))ic.insertAdjacentHTML("afterbegin",`<button class="ic-btn" data-a="pmode" title="Uang Pribadi" aria-label="Buka Uang Pribadi" style="font-weight:800;font-size:12px">Rp</button>`)}
  else{const a=$("#app");if(a&&!a.querySelector("[data-a=pmode]"))a.insertAdjacentHTML("afterbegin",`<div style="text-align:right;margin-top:12px"><button class="b s g" data-a="pmode">Uang Pribadi ⇄</button></div>`)}
}

/* ---------- Aksi ---------- */
const hapusDompetNama=id=>dnama(id);
Object.assign(A,{
  pmode(){P.on=!P.on;try{localStorage.setItem("modeKas",P.on?"pribadi":"pondok")}catch(e){}P.tab="beranda";P.form=null;render();window.scrollTo(0,0)},
  ptab(el){P.tab=el.dataset.v;P.form=null;P.fd=null;render();window.scrollTo(0,0)},
  pgeser(el){P.bulan=geser(P.bulan,+el.dataset.v);render()},
  pfilter(el){P.filter=el.dataset.v;render()},
  pform(el){if(!P.d.dompet.length){P.tab="transaksi";render();return info("Tambah dompet dulu.")}P.form={jenis:el.dataset.v||"keluar"};P.tab="transaksi";render();window.scrollTo(0,0)},
  pjenis(el){P.form={...P.form,jenis:el.dataset.v};render()},
  ptutup(){P.form=null;render()},
  pedit(el){const t=P.d.trx.find(x=>x.id===el.dataset.v);if(!t)return;P.form={id:t.id,jenis:t.jenis};P.tab="transaksi";render();window.scrollTo(0,0)},
  ppindahbuka(){P.form={pindah:true};P.tab="transaksi";render();window.scrollTo(0,0)},
  async psimpan(){
    const o={jenis:P.form.jenis,jumlah:Math.round(+$("#pj").value),kategori:$("#pk").value,dompet_id:$("#pd").value||null,tanggal:$("#pt").value,catatan:$("#pc").value.trim()||null};
    o.metode=dnama(o.dompet_id,null);
    if(!(o.jumlah>0)||!o.tanggal||!o.dompet_id)return info("Isi jumlah, dompet, dan tanggal.");
    const{error}=await(P.form.id?sb.from("pribadi_transaksi").update(o).eq("id",P.form.id):sb.from("pribadi_transaksi").insert(o));
    if(error)return info(error.message);P.form=null;info("Tersimpan.");muat();
  },
  async phapus(el){if(!confirm("Hapus transaksi ini?"))return;const{error}=await sb.from("pribadi_transaksi").delete().eq("id",el.dataset.v);info(error?error.message:"Dihapus.");muat()},
  async ppindah(){
    const a=$("#pa").value,b=$("#pb").value,n=Math.round(+$("#pn").value),t=$("#pt").value;
    if(!a||!b||a===b)return info("Pilih dua dompet yang berbeda.");if(!(n>0))return info("Isi jumlah yang dipindah.");
    const da=dnama(a),db=dnama(b);
    const{error}=await sb.from("pribadi_transaksi").insert([
      {jenis:"keluar",jumlah:n,kategori:"Transfer",dompet_id:a,tanggal:t,catatan:"Pindah ke "+db,metode:da},
      {jenis:"masuk",jumlah:n,kategori:"Transfer",dompet_id:b,tanggal:t,catatan:"Dari "+da,metode:db}]);
    if(error)return info(error.message);P.form=null;info("Saldo dipindahkan.");muat();
  },
  async pagsimpan(){
    const rows=[],hapus=[];
    KEL.forEach(([k],i)=>{const v=Math.round(+($("#ag"+i).value||0));if(v>0)rows.push({user_id:S.u.id,kategori:k,batas:v});else hapus.push(k)});
    let err=null;
    if(rows.length){const r=await sb.from("pribadi_anggaran").upsert(rows,{onConflict:"user_id,kategori"});err=r.error}
    if(!err&&hapus.length){const r=await sb.from("pribadi_anggaran").delete().in("kategori",hapus);err=r.error}
    info(err?err.message:"Anggaran tersimpan.");muat();
  },
  async ptgtbaru(){
    const n=$("#tn").value.trim(),t=Math.round(+$("#tt").value);if(!n||!(t>0))return info("Isi nama dan jumlah target.");
    const{error}=await sb.from("pribadi_target").insert({nama:n,target:t});info(error?error.message:"Target ditambahkan.");muat();
  },
  async ptgtsetor(el){
    const g=P.d.tgt.find(x=>x.id===el.dataset.v),v=Math.round(+$("#ts"+el.dataset.v).value);if(!g||!(v>0))return info("Isi jumlah setoran.");
    const{error}=await sb.from("pribadi_target").update({terkumpul:g.terkumpul+v}).eq("id",g.id);info(error?error.message:"Setoran dicatat.");muat();
  },
  async ptgthapus(el){if(!confirm("Hapus target ini?"))return;const{error}=await sb.from("pribadi_target").delete().eq("id",el.dataset.v);info(error?error.message:"Dihapus.");muat()},
  async pcepat(el){const[n,j]=el.dataset.v.split("|");const{error}=await sb.from("pribadi_dompet").insert({nama:n,jenis:j,saldo_awal:0});info(error?error.message:"Dompet ditambahkan.");muat()},
  pdedit(el){P.fd=el.dataset.v;render();window.scrollTo(0,0)},pdbatal(){P.fd=null;render()},
  async pdsimpan(){
    const o={nama:$("#dn").value.trim(),jenis:$("#dj").value,saldo_awal:Math.round(+$("#ds").value||0)};if(!o.nama)return info("Isi nama dompet.");
    const{error}=await(P.fd?sb.from("pribadi_dompet").update(o).eq("id",P.fd):sb.from("pribadi_dompet").insert(o));
    if(error)return info(error.message);P.fd=null;info("Dompet tersimpan.");muat();
  },
  async pdhapus(el){if(!confirm("Hapus dompet ini? Transaksinya tetap ada tetapi tidak terhitung di saldo."))return;const{error}=await sb.from("pribadi_dompet").delete().eq("id",el.dataset.v);info(error?error.message:"Dompet dihapus.");muat()}
});

/* ---------- Pasang ke aplikasi utama ---------- */
const _render=render;
render=function(){
  if(!S.u){if(P.ch){sb.removeChannel(P.ch);P.ch=null}P.siap=false;P.memuat=false}
  if(P.on&&S.u&&S.me&&S.me.aktif&&!S.tahan){tampil();return}
  _render();suntik();
};
if(typeof topHeader==="function"){const _th=topHeader;topHeader=function(...a){return _th(...a).replace('<div class="user-meta">','<div class="user-meta"><span class="sapa" style="font-weight:700">'+sapaan()+'</span>')}}
setInterval(()=>document.querySelectorAll(".sapa").forEach(e=>{e.textContent=sapaan()}),30000);
render();
})();
