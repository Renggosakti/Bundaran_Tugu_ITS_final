/* =====================================================================
 * POS JAGA / POS SATPAM LINGKUNGAN (gaya perumahan Indonesia) — prosedural.
 * Acuan umum pos satpam/pos kamling kompleks: lantai ditinggikan, dinding
 * bata plester cat krem dengan list kuning-jingga, kaki dinding keramik,
 * jendela kaca nako berkusen + teralis, pintu kaca, teras depan dengan dua
 * kolom, atap limas genteng tanah liat berlisplank + nok, papan nama
 * "POS KEAMANAN LINGKUNGAN", lampu dinding, kentongan, bangku kayu,
 * tiang bendera merah putih, papan info ronda, tong sampah.
 * Sumbu lokal: x lebar, y atas, +z menghadap jalan; titik asal di tanah
 * tengah bangunan. Registrasi: ASET.pos.
 * ===================================================================== */
(function(){
const T=THREE,W=4.4,D=3.6,H=2.8,PORCH=1.5,FL=.3;
const cv=(w,h,f,rep)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;return t};
const tileTex=()=>cv(256,256,(g,w,h)=>{g.fillStyle='#8a4a30';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=32){for(let x=0;x<w;x+=16){const v=Math.random()*30-15;g.fillStyle=`rgb(${160+v},${82+v},${52+v})`;g.fillRect(x+1,y+1,14,26);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(x+13,y+1,2,26);g.fillStyle='rgba(255,255,255,.12)';g.fillRect(x+1,y+1,14,3)}}},1);   // genteng tanah liat
const wallTex=()=>cv(128,128,(g,w,h)=>{g.fillStyle='#ecdcae';g.fillRect(0,0,w,h);for(let i=0;i<400;i++){g.fillStyle=Math.random()<.5?'rgba(120,90,40,.05)':'rgba(255,255,255,.07)';g.fillRect(Math.random()*w,Math.random()*h,3+Math.random()*10,2+Math.random()*6)}},1);
const ceramic=()=>cv(128,128,(g,w,h)=>{g.fillStyle='#9a6a3e';g.fillRect(0,0,w,h);g.strokeStyle='#5d3d22';g.lineWidth=2;for(let i=0;i<=w;i+=32){g.beginPath();g.moveTo(i,0);g.lineTo(i,h);g.stroke();g.beginPath();g.moveTo(0,i);g.lineTo(w,i);g.stroke()}},1);
const floorTex=()=>cv(128,128,(g,w,h)=>{g.fillStyle='#c9c4b6';g.fillRect(0,0,w,h);g.strokeStyle='#8f8a7c';g.lineWidth=2;for(let i=0;i<=w;i+=64){g.beginPath();g.moveTo(i,0);g.lineTo(i,h);g.stroke();g.beginPath();g.moveTo(0,i);g.lineTo(w,i);g.stroke()}},1);
const signTex=()=>cv(512,128,(g,w,h)=>{g.fillStyle='#14507a';g.fillRect(0,0,w,h);g.strokeStyle='#fff';g.lineWidth=5;g.strokeRect(5,5,w-10,h-10);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font='bold 54px sans-serif';g.fillText('POS KEAMANAN',w/2,46);g.font='bold 36px sans-serif';g.fillText('LINGKUNGAN RW 03',w/2,94)});
const infoTex=()=>cv(128,160,(g,w,h)=>{g.fillStyle='#e8e0c8';g.fillRect(0,0,w,h);g.fillStyle='#8a1f1a';g.fillRect(0,0,w,26);g.fillStyle='#fff';g.font='bold 16px sans-serif';g.textAlign='center';g.fillText('JADWAL RONDA',w/2,19);g.strokeStyle='#555';g.lineWidth=1;for(let y=36;y<h;y+=18){g.beginPath();g.moveTo(8,y);g.lineTo(w-8,y);g.stroke()}g.beginPath();g.moveTo(54,26);g.lineTo(54,h);g.stroke()});
const flagTex=()=>cv(64,40,(g,w,h)=>{g.fillStyle='#d4202a';g.fillRect(0,0,w,h/2);g.fillStyle='#fff';g.fillRect(0,h/2,w,h/2)});
const glassTex=(lit)=>cv(128,128,(g,w,h)=>{g.fillStyle=lit?'#ffe3a0':'#6f8c9a';g.fillRect(0,0,w,h);if(!lit){const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,'rgba(255,255,255,.4)');gr.addColorStop(.5,'rgba(255,255,255,0)');gr.addColorStop(1,'rgba(0,0,0,.25)');g.fillStyle=gr;g.fillRect(0,0,w,h)}});

function build(){
  const G=new T.Group(),std=o=>new T.MeshStandardMaterial(o);
  const add=(geo,m,x,y,z,name)=>{const me=new T.Mesh(geo,m);me.position.set(x,y,z);me.castShadow=true;me.receiveShadow=true;if(name)me.name=name;G.add(me);return me};
  const box=(w,h,d,m,x,y,z,n)=>add(new T.BoxGeometry(w,h,d),m,x,y,z,n);
  const cyl=(r1,r2,h,m,x,y,z,n,seg=12)=>add(new T.CylinderGeometry(r1,r2,h,seg),m,x,y,z,n);
  const rep=(t,a,b)=>{t.repeat.set(a,b);return t};
  const wall=std({map:rep(wallTex(),W/1.5,H/1.5),roughness:.9}),cream=std({color:0xf0e6c8,roughness:.85}),orange=std({color:0xd9902a,roughness:.8}),
        steel=std({color:0x3c3f44,roughness:.5,metalness:.6}),wood=std({color:0x7a5230,roughness:.85}),kusen=std({color:0x4b3626,roughness:.7});
  const z0=-PORCH/2;                                   // badan bangunan digeser ke belakang; teras di depan
  // lantai: pelat beton ditinggikan + keramik teras
  box(W+.8,FL,D+PORCH+.5,std({map:rep(floorTex(),(W+.8)/.5,(D+PORCH+.5)/.5),roughness:.9}),0,FL/2,0,'lantai');
  box(W+1,.08,.5,std({color:0x9b9a94,roughness:.95}),0,.04,(D+PORCH)/2+.55,'anak_tangga');
  const by=FL;
  // dinding bata plester + kaki keramik
  box(W,H,D,wall,0,by+H/2,z0,'dinding');
  box(W+.06,.9,D+.06,std({map:rep(ceramic(),W,1),roughness:.5}),0,by+.45,z0,'kaki_keramik');
  box(W+.12,.08,D+.12,orange,0,by+.92,z0,'list_kaki');
  box(W+.1,.14,D+.1,orange,0,by+H-.07,z0,'list_atas');
  // kolom sudut + kolom teras (kuning-jingga)
  for(const sx of [-1,1]){for(const sz of [-1,1])box(.26,H,.26,orange,sx*(W/2-.1),by+H/2,z0+sz*(D/2-.1),'kolom');
    box(.24,H,.24,cream,sx*(W/2-.2),by+H/2,z0+D/2+PORCH-.2,'kolom_teras');
    box(.34,.14,.34,orange,sx*(W/2-.2),by+.07,z0+D/2+PORCH-.2,'sloof')}
  const zf=z0+D/2;
  // pintu kaca ganda + kusen
  const gl=std({map:glassTex(false),emissiveMap:glassTex(true),emissive:0x000000,roughness:.1,metalness:.5});gl.userData.win=true;
  box(1.5,2.0,.06,kusen,-.7,by+1.0,zf+.04,'kusen_pintu');
  for(const s of [-1,1])box(.68,1.88,.05,gl,-.7+s*.36,by+1.0,zf+.075,'pintu_kaca');
  box(.05,.9,.05,std({color:0xdddddd,metalness:.9}),-.78,by+1.0,zf+.12,'handle');box(.05,.9,.05,std({color:0xdddddd,metalness:.9}),-.62,by+1.0,zf+.12,'handle');
  // jendela kaca nako depan + sisi, dengan teralis
  const win=(x,y,z,ry,w=1.3,h=1.0)=>{const g=new T.Group();g.position.set(x,y,z);g.rotation.y=ry;G.add(g);
    const k=new T.Mesh(new T.BoxGeometry(w+.14,h+.14,.07),kusen);k.castShadow=true;g.add(k);
    const p=new T.Mesh(new T.PlaneGeometry(w,h),gl);p.position.z=.04;g.add(p);
    for(let i=1;i<3;i++){const b=new T.Mesh(new T.BoxGeometry(.03,h,.04),kusen);b.position.set(-w/2+i*w/3,0,.05);g.add(b)}
    for(let i=0;i<=5;i++){const b=new T.Mesh(new T.BoxGeometry(.018,h,.018),steel);b.position.set(-w/2+.08+i*(w-.16)/5,0,.1);g.add(b)}
    const sill=new T.Mesh(new T.BoxGeometry(w+.3,.06,.14),cream);sill.position.set(0,-h/2-.07,.04);g.add(sill)};
  win(1.15,by+1.55,zf+.03,0,1.5,1.0);
  win(W/2+.03,by+1.55,z0,Math.PI/2,1.6,1.0);win(-W/2-.03,by+1.55,z0,-Math.PI/2,1.6,1.0);
  // kanopi teras: balok + pelat
  box(W+.6,.16,PORCH+.9,cream,0,by+H+.0,z0+D/2+PORCH/2-.1,'plat_kanopi');
  box(W+.6,.2,.16,orange,0,by+H-.1,z0+D/2+PORCH+.35,'balok_kanopi');
  // atap limas bertekstur genteng + lisplank + nok
  const rw=(W+1.5)/2,rd=(D+PORCH+1.2)/2,rh=1.3,rcz=z0+(PORCH+0.1)/2+.05;
  const rg=new T.ConeGeometry(1,1,4,1,false);rg.rotateY(Math.PI/4);
  const tile=tileTex();tile.repeat.set(5,3);
  const roof=add(rg,std({map:tile,roughness:.75}),0,by+H+.16+rh/2,rcz,'atap_genteng');roof.scale.set(rw*1.4142,rh,rd*1.4142);
  // kolom penyangga atap/lisplank keliling
  for(const [w,d,x,z] of [[W+1.55,.12,0,rcz-rd],[W+1.55,.12,0,rcz+rd],[.12,D+PORCH+1.25,-rw,rcz],[.12,D+PORCH+1.25,rw,rcz]])box(w,.18,d,cream,x,by+H+.2,z,'lisplank');
  box(.3,.22,.3,std({color:0x7e2e1d,roughness:.7}),0,by+H+.16+rh+.1,rcz,'nok');
  // papan nama di atas teras
  box(2.5,.62,.08,std({map:signTex(),roughness:.5}),0,by+H+.45,rcz+rd-.05,'papan_nama').material=[cream,cream,cream,cream,std({map:signTex(),roughness:.5}),cream];
  // lampu dinding + AC kecil
  for(const x of [-1.9,1.9]){cyl(.1,.1,.05,steel,x,by+2.35,zf+.03,'dudukan_lampu').rotation.x=Math.PI/2;
    const l=add(new T.SphereGeometry(.12,10,8),std({color:0xfff3d0,emissive:0x000000,roughness:.4}),x,by+2.35,zf+.16,'lampu_teras');l.material.userData.win=true}
  // bangku kayu di teras + kentongan
  const bz=z0+D/2+PORCH-.55;
  box(1.5,.07,.42,wood,1.0,by+.46,bz,'bangku_dudukan');box(1.5,.35,.05,wood,1.0,by+.7,bz-.2,'bangku_sandaran');
  for(const x of [.35,1.65])for(const zz of [-.15,.15])box(.06,.43,.06,wood,x,by+.22,bz+zz,'bangku_kaki');
  const kt=cyl(.09,.09,.55,wood,-1.65,by+.45,bz+.1,'kentongan',10);kt.rotation.z=Math.PI/2;
  for(const x of [-1.9,-1.4])box(.05,.9,.05,wood,x,by+.45,bz+.1,'gantungan');box(.5,.04,.05,wood,-1.65,by+.9,bz+.1,'gantungan_atas');
  // papan info ronda di dinding
  box(.7,.9,.03,std({map:infoTex(),roughness:.8}),-W/2+.55,by+1.6,zf+.03,'papan_ronda');
  // tiang bendera + bendera merah putih
  const px=W/2+.9,pz=z0+D/2+PORCH-.2;
  cyl(.04,.05,4.2,std({color:0xcfd2d6,metalness:.8,roughness:.3}),px,2.1,pz,'tiang_bendera',8);
  const fl=add(new T.PlaneGeometry(.9,.6),std({map:flagTex(),side:T.DoubleSide,roughness:.8}),px+.47,3.8,pz,'bendera');
  box(.5,.3,.5,std({color:0x9b9a94,roughness:.95}),px,.15,pz,'dudukan_tiang');
  // tong sampah
  const tong=cyl(.22,.19,.55,std({color:0x2a6a3a,roughness:.6}),-W/2-.5,.28,z0+D/2+PORCH-.3,'tong_sampah',14);
  // palang portal kecil
  G.userData.winMats=[gl];
  return G;
}
(window.ASET=window.ASET||{}).pos=build;
})();
