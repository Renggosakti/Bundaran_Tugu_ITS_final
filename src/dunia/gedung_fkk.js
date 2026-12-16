/* =====================================================================
 * GEDUNG FKK (Fakultas Kedokteran & Kesehatan ITS) — dibangun prosedural.
 * Acuan: render resmi gedung (5 lantai). Susunan:
 *   - dua sayap panjang: dinding putih, jendela kaca gelap berkelompok,
 *     sirip vertikal putih, railing balkon;
 *   - lantai dasar: kolom batu abu-abu + kaca gelap;
 *   - lantai atas mundur (pita gelap) + slab atap datar;
 *   - dua ujung kaca (curtain wall);
 *   - blok tengah menonjol & lebih tinggi: bingkai putih, kolom kaca biru,
 *     louver warna kayu, lambang ITS bulat putih, tulisan nama fakultas,
 *     kanopi kaca dengan tiga pintu, plaza berpaving.
 * Sumbu lokal: x sepanjang fasad, y atas, +z menghadap jalan.
 * Hasil: THREE.Group (window.ASET.sains). Tekstur emissive untuk malam hari
 * didaftarkan lewat material.userData.win (dinyalakan oleh setNight).
 * ===================================================================== */
(function(){
const T=THREE,W=56,D=11,FH0=4.2,FH=3.6,NUP=3,ATTIC=3.2;
const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t};
const WALL='#eceae4',GLASS='#1f2c38';
// satu modul fasad sayap (7 m x 3.6 m): dinding putih, 3 jendela, sirip, railing balkon
function bay(lit){return cv(256,128,(g,w,h)=>{
  g.fillStyle=lit?'#000':WALL;g.fillRect(0,0,w,h);
  const win=(x,y,ww,hh)=>{
    if(lit){const on=Math.random()<.62;g.fillStyle=on?'#ffd68a':'#141008';g.fillRect(x,y,ww,hh)}
    else{const gr=g.createLinearGradient(0,y,0,y+hh);gr.addColorStop(0,'#33485a');gr.addColorStop(.5,GLASS);gr.addColorStop(1,'#16212b');g.fillStyle=gr;g.fillRect(x,y,ww,hh);g.fillStyle='rgba(255,255,255,.18)';g.beginPath();g.moveTo(x,y+hh);g.lineTo(x+ww*.45,y);g.lineTo(x+ww*.6,y);g.lineTo(x+ww*.15,y+hh);g.fill()}
  };
  for(let i=0;i<3;i++)win(34+i*60,16,54,70);
  if(!lit){
    g.fillStyle='#fff';g.fillRect(0,0,10,h);g.fillRect(w-10,0,10,h);                  // sirip
    g.fillStyle='#cfcdc6';g.fillRect(0,92,w,5);g.fillStyle='#8a8a86';g.fillRect(0,100,w,2);   // pelat + railing
    for(let x=6;x<w;x+=12){g.fillStyle='#9a9a95';g.fillRect(x,97,2,3)}
    g.fillStyle='rgba(0,0,0,.12)';g.fillRect(10,0,3,h);g.fillRect(w-13,0,3,h)
  }
})}
const stone=()=>cv(128,128,(g,w,h)=>{g.fillStyle='#8e8f8c';g.fillRect(0,0,w,h);for(let i=0;i<500;i++){g.fillStyle=Math.random()<.5?'rgba(0,0,0,.13)':'rgba(255,255,255,.12)';g.fillRect(Math.random()*w,Math.random()*h,2+Math.random()*7,1+Math.random()*3)}for(let y=0;y<h;y+=32){g.fillStyle='rgba(0,0,0,.25)';g.fillRect(0,y,w,1.5)}});
const louver=()=>cv(128,128,(g,w,h)=>{g.fillStyle='#6b4a2a';g.fillRect(0,0,w,h);for(let x=0;x<w;x+=8){g.fillStyle=x%16?'#b9824c':'#9a6a3a';g.fillRect(x,0,6,h);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(x+6,0,2,h)}});
const blueGlass=(lit)=>cv(64,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,w,0);gr.addColorStop(0,lit?'#000':'#2a6db0');gr.addColorStop(1,lit?'#000':'#79b4ec');g.fillStyle=gr;g.fillRect(0,0,w,h);if(lit){for(let y=0;y<h;y+=64){g.fillStyle='#ffe3a0';g.fillRect(8,y+10,w-16,40)}}else{g.fillStyle='rgba(255,255,255,.55)';for(let y=0;y<h;y+=64)g.fillRect(0,y,w,3)}});
function curtain(lit){return cv(128,128,(g,w,h)=>{
  g.fillStyle=lit?'#000':'#26394a';g.fillRect(0,0,w,h);
  if(lit){g.fillStyle='#ffdca0';for(let y=0;y<h;y+=64)for(let x=0;x<w;x+=32)if(Math.random()<.55)g.fillRect(x+4,y+8,24,48)}
  else{g.strokeStyle='#d9dde0';g.lineWidth=3;for(let x=0;x<=w;x+=32){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke()}for(let y=0;y<=h;y+=64){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke()}}
})}
function signTex(){return cv(1024,128,(g,w,h)=>{g.fillStyle='#0b3b66';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font='bold 42px DejaVu Sans, Arial, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('FAKULTAS KEDOKTERAN & KESEHATAN',w/2,h/2+3)})}
function crestTex(){const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d'),t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
  const base=()=>{g.clearRect(0,0,512,512);g.fillStyle='#fff';g.beginPath();g.arc(256,256,254,0,7);g.fill()};base();
  if(typeof crestImage!=='undefined'){const im=new Image();im.onload=()=>{base();g.drawImage(im,40,40,432,432);t.needsUpdate=true};im.src=crestImage}   // lambang ITS resmi dari aset (src/data/lambang.js)
  return t}

function build(){
  const G=new T.Group(),mats=[];
  const std=(o)=>new T.MeshStandardMaterial(o);
  const win=(m,lit)=>{m.userData.win=lit;mats.push(m);return m};
  const add=(geo,m,x,y,z,name)=>{const me=new T.Mesh(geo,m);me.position.set(x,y,z);me.castShadow=true;me.receiveShadow=true;if(name)me.name=name;G.add(me);return me};
  const plane=(w,h,m,x,y,z,ry=0,name)=>{const me=add(new T.PlaneGeometry(w,h),m,x,y,z,name);me.rotation.y=ry;return me};
  const box=(w,h,d,m,x,y,z,name)=>add(new T.BoxGeometry(w,h,d),m,x,y,z,name);
  const rep=(t,rx,ry)=>{const c=t.clone();c.needsUpdate=true;c.repeat.set(rx,ry);return c};
  const white=std({color:0xf1efe9,roughness:.8,name:'beton_putih'});
  const slab=std({color:0xd9d7d0,roughness:.85});
  const dark=std({color:0x1b2530,roughness:.3,metalness:.4});
  const frontZ=D/2,y1=FH0,hUp=FH*NUP,yTop=FH0+hUp,H=yTop+ATTIC;
  const CW=18,PROJ=3,CH=H+2.4,CX=0;                  // blok tengah: lebar, menonjol, tinggi
  // ---------- sayap (kiri & kanan) ----------
  const wingW=(W-CW)/2-4.5;                           // lebar sayap bagian fasad bermodul; 4.5 m ujung = kaca
  for(const sg of [-1,1]){
    const cx=sg*(CW/2+wingW/2);
    // badan putih
    box(wingW,H,D,white,cx,H/2,0,'badan_sayap');
    // fasad lantai atas bermodul
    const tex=bay(false),texL=bay(true);
    const tx=rep(tex,wingW/7,NUP),te=rep(texL,wingW/7,NUP);
    const m=win(std({map:tx,emissiveMap:te,emissive:0x000000,roughness:.35,metalness:.15}),true);
    plane(wingW,hUp,m,cx,y1+hUp/2,frontZ+.02,0,'fasad_jendela');
    // lantai dasar: kaca gelap + kolom batu
    const gm=win(std({map:rep(curtain(false),wingW/4,1),emissiveMap:rep(curtain(true),wingW/4,1),emissive:0,roughness:.2,metalness:.5}),true);
    plane(wingW,FH0,gm,cx,FH0/2,frontZ-.3,0,'kaca_lt1');
    const st=std({map:stone(),roughness:.9});
    const n=Math.round(wingW/4.6);
    for(let i=0;i<=n;i++)box(.7,FH0,.7,st,cx-wingW/2+i*wingW/n,FH0/2,frontZ+.1,'kolom_batu');
    // slab lantai dua menjorok (kanopi lantai dasar)
    box(wingW,.35,1.8,slab,cx,FH0,frontZ+.55,'slab_lt2');
    // lantai atas (mundur): pita gelap + atap datar menjorok
    const am=win(std({map:rep(curtain(false),wingW/4,1),emissiveMap:rep(curtain(true),wingW/4,1),emissive:0,roughness:.25,metalness:.4}),true);
    plane(wingW,ATTIC-.6,am,cx,yTop+(ATTIC-.6)/2,frontZ-.5,0,'pita_atas');
    box(wingW+.6,.6,D+1.6,slab,cx,H-.3+.3,0.2,'slab_atap');
    box(wingW+.6,.45,.2,white,cx,H+.55,frontZ+.9,'parapet');
    // ujung sayap: sirip + sisi
    plane(D,H,std({color:0xe4e2dc,roughness:.9}),cx+sg*wingW/2+sg*.02,H/2,0,sg*Math.PI/2,'sisi');
  }
  // ---------- ujung kaca (curtain wall) ----------
  for(const sg of [-1,1]){
    const ex=sg*(W/2-2.25);
    box(4.5,H,D,dark,ex,H/2,0,'ujung_kaca');
    const cm=win(std({map:rep(curtain(false),1.1,H/3.6),emissiveMap:rep(curtain(true),1.1,H/3.6),emissive:0,roughness:.12,metalness:.55}),true);
    plane(4.5,H,cm,ex,H/2,frontZ+.03,0,'kaca_ujung');
    plane(D,H,cm,sg*(W/2)+sg*.03,H/2,0,sg*Math.PI/2,'kaca_ujung_sisi');
    box(4.9,.45,D+.6,slab,ex,H+.1,0,'atap_ujung');
  }
  // ---------- blok tengah ----------
  const cz=frontZ+PROJ/2-.3;
  box(CW,CH,D+PROJ-.6,white,CX,CH/2,cz-frontZ+frontZ-(D+PROJ)/2+ (D+PROJ)/2-.0,'blok_tengah').position.z=(PROJ-.6)/2;
  const fz=frontZ+PROJ-.3;                            // muka depan blok
  // bingkai putih tebal
  const frame=(w,h,x,y)=>box(w,h,.6,white,x,y,fz+.1,'bingkai');
  frame(CW,1.4,0,CH-.7);frame(.9,CH,-CW/2+.45,CH/2);frame(.9,CH,CW/2-.45,CH/2);
  frame(CW,.9,0,FH0+.2);
  // kolom kaca biru sempit di kedua sisi
  const bg=win(std({map:rep(blueGlass(false),1,(CH-3)/4),emissiveMap:rep(blueGlass(true),1,(CH-3)/4),emissive:0,roughness:.1,metalness:.6}),true);
  for(const sg of [-1,1])plane(1.5,CH-2.4-FH0,bg,sg*(CW/2-2),FH0+(CH-2.4-FH0)/2+.35,fz+.2,0,'kaca_biru');
  // louver kayu di bidang tengah
  const lw=CW-5.6;
  plane(lw,CH-2.6-FH0,std({map:rep(louver(),lw/1.2,1),roughness:.7}),0,FH0+(CH-2.6-FH0)/2+.35,fz+.15,0,'louver_kayu');
  // lantai dasar blok: kaca penuh
  const eg=win(std({map:rep(curtain(false),CW/4,1),emissiveMap:rep(curtain(true),CW/4,1),emissive:0,roughness:.12,metalness:.55}),true);
  plane(CW-1.8,FH0-.5,eg,0,(FH0-.5)/2,fz,0,'kaca_masuk');
  // papan nama + lambang
  const sg=box(CW-2.4,1.1,.25,std({map:signTex(),roughness:.5}),0,CH-.7,fz+.45,'papan_nama');
  // map hanya di sisi depan (index 4 = +z): pakai material array
  const sm=std({map:signTex(),roughness:.5}),sd=std({color:0x0b3b66});sg.material=[sd,sd,sd,sd,sm,sd];
  const crest=new T.Mesh(new T.CircleGeometry(1.55,40),new T.MeshStandardMaterial({map:crestTex(),roughness:.5,transparent:true}));crest.position.set(0,CH-3.1,fz+.46);crest.name='lambang';G.add(crest);
  // kanopi kaca + batang + tiga pintu
  const can=std({color:0x9ec7e0,transparent:true,opacity:.45,roughness:.05,metalness:.2});
  box(CW-3,.12,2.8,can,0,FH0+.2-.9,fz+1.4,'kanopi_kaca');
  for(const x of [-6,-3,0,3,6])for(const zz of [fz+2.5])box(.07,1.3,.07,std({color:0xc0c4c8,metalness:.8,roughness:.3}),x,FH0-.55,zz,'batang_kanopi');
  for(const x of [-2.4,0,2.4]){box(2,2.7,.08,std({color:0x16222d,roughness:.15,metalness:.5,transparent:true,opacity:.9}),x,1.4,fz+.06,'pintu');box(.05,.9,.05,std({color:0xdddddd,metalness:.9}),x+.75,1.3,fz+.14,'handle')}
  // tangga + plaza paving
  box(CW-1,.15,1.2,std({color:0x9b9a94,roughness:.9}),0,.08,fz+.6,'tangga1');
  const pav=cv(128,128,(g,w,h)=>{g.fillStyle='#b8b4aa';g.fillRect(0,0,w,h);g.strokeStyle='#8f8b82';g.lineWidth=2;for(let i=0;i<=w;i+=32){g.beginPath();g.moveTo(i,0);g.lineTo(i,h);g.stroke();g.beginPath();g.moveTo(0,i);g.lineTo(w,i);g.stroke()}});
  pav.repeat.set((W+10)/4,10/4);
  const pl=add(new T.PlaneGeometry(W+10,10),std({map:pav,roughness:.95}),0,.02,frontZ+PROJ+4.7,'plaza');pl.rotation.x=-Math.PI/2;pl.castShadow=false;
  box(W+.4,.25,D+.4,std({color:0x7e7e7a,roughness:.9}),0,.12,0,'plint');
  G.userData.winMats=mats;G.userData.h=CH+.2;
  return G;
}
(window.ASET=window.ASET||{}).sains=build;
})();
// Model GLB berlisensi yang sudah digantikan oleh builder prosedural: tandai "ada" agar logika penempatan tetap jalan.
(function(){window.MODEL_B64=window.MODEL_B64||{};for(const k of Object.keys(window.ASET))window.MODEL_B64[k]='prosedural'})();
