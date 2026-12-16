/* =====================================================================
 * ASET PROSEDURAL — model 3D yang dibangun sendiri dengan kode three.js
 * Menggantikan model GLB berlisensi (pohon, palem, semak, lampu jalan,
 * tiang listrik). Setiap builder mengembalikan THREE.Group berisi Mesh;
 * ukuran akhir dinormalkan oleh whole() di kawasan_osm.js.
 *
 * Teknik: tabung berjari-jari menyempit (batang/cabang), kartu daun
 * bertekstur kanvas dengan alphaTest (tajuk), strip pelepah melengkung
 * (palem), warna vertex untuk variasi nada, seeded random agar hasil
 * selalu sama.
 * ===================================================================== */
(function(){
const T=THREE;
let _s=1;const rnd=()=>{_s=(_s*16807)%2147483647;return _s/2147483647},seed=n=>{_s=n%2147483647||1};
const rr=(a,b)=>a+(b-a)*rnd(),pick=a=>a[Math.floor(rnd()*a.length)];

/* ---------- utilitas geometri ---------- */
// Menggabungkan beberapa geometri (sudah diberi posisi/warna) menjadi satu BufferGeometry.
class Acc{
  constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.i=[]}
  add(geo,mat,color){                                   // mat: Matrix4 opsional; color: THREE.Color opsional
    const g=geo.index?geo:geo.clone();const pos=g.attributes.position,nor=g.attributes.normal,uv=g.attributes.uv;
    const base=this.p.length/3,v=new T.Vector3(),nm=new T.Matrix3();if(mat)nm.getNormalMatrix(mat);
    for(let k=0;k<pos.count;k++){
      v.fromBufferAttribute(pos,k);if(mat)v.applyMatrix4(mat);this.p.push(v.x,v.y,v.z);
      if(nor){v.fromBufferAttribute(nor,k);if(mat)v.applyMatrix3(nm).normalize();this.n.push(v.x,v.y,v.z)}else this.n.push(0,1,0);
      this.u.push(uv?uv.getX(k):0,uv?uv.getY(k):0);
      const cc=color||{r:1,g:1,b:1};this.c.push(cc.r,cc.g,cc.b);
    }
    if(g.index)for(let k=0;k<g.index.count;k++)this.i.push(base+g.index.getX(k));else for(let k=0;k<pos.count;k++)this.i.push(base+k);
    return this;
  }
  geo(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.u,2));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setIndex(this.i);return g}
}
const M4=(x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),new T.Vector3(s,s,s));

// Tabung mengikuti lintasan titik, jari-jari berubah per titik. uv.v memanjang sesuai panjang (untuk tekstur kulit kayu).
function tube(pts,radii,seg=8,vScale=.5){
  const P=[],N=[],U=[],I=[];const up=new T.Vector3(0,1,0);let acc=0;
  for(let i=0;i<pts.length;i++){
    const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],t=b.clone().sub(a).normalize();
    let s=new T.Vector3().crossVectors(t,Math.abs(t.y)>.95?new T.Vector3(1,0,0):up).normalize(),q=new T.Vector3().crossVectors(s,t).normalize();
    if(i>0)acc+=pts[i].distanceTo(pts[i-1]);
    for(let j=0;j<=seg;j++){const th=j/seg*Math.PI*2,cx=Math.cos(th),cz=Math.sin(th);
      const nx=s.x*cx+q.x*cz,ny=s.y*cx+q.y*cz,nz=s.z*cx+q.z*cz;
      P.push(pts[i].x+nx*radii[i],pts[i].y+ny*radii[i],pts[i].z+nz*radii[i]);N.push(nx,ny,nz);U.push(j/seg,acc*vScale)}
  }
  for(let i=0;i<pts.length-1;i++)for(let j=0;j<seg;j++){const a=i*(seg+1)+j,b=a+seg+1;I.push(a,b,a+1,b,b+1,a+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);return g;
}
const curve=(a,b,c,n=7)=>{const q=new T.QuadraticBezierCurve3(a,b,c);return q.getPoints(n)};

/* ---------- tekstur kanvas ---------- */
const cache={};
function canvasTex(key,w,h,draw,opt={}){
  if(cache[key])return cache[key];
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  if(opt.repeat){t.wrapS=t.wrapT=T.RepeatWrapping}
  return cache[key]=t;
}
function leafShape(g,x,y,len,wid,ang,kind){
  g.save();g.translate(x,y);g.rotate(ang);g.beginPath();
  if(kind==='maple'){                                   // daun berlekuk lima
    const r=len*.5;for(let k=0;k<10;k++){const a=k/10*Math.PI*2-Math.PI/2,rad=k%2?r*.42:r*(k%4===0?1:.9);g[k?'lineTo':'moveTo'](Math.cos(a)*rad,Math.sin(a)*rad)}g.closePath();
  }else{g.moveTo(0,-len/2);g.quadraticCurveTo(wid,-len/6,0,len/2);g.quadraticCurveTo(-wid,-len/6,0,-len/2)}
  g.fill();g.restore();
}
// Gugus daun (kartu): banyak daun di atas latar transparan; dipakai sebagai kartu bersilang.
function leafCard(kind,cols,n,len,wid){
  return canvasTex('leaf_'+kind,256,256,(g,w,h)=>{
    g.clearRect(0,0,w,h);
    // ranting tipis di tengah
    g.strokeStyle='#4a3a24';g.lineWidth=3;g.beginPath();g.moveTo(w/2,h-6);g.quadraticCurveTo(w/2+10,h/2,w/2,18);g.stroke();
    for(let i=0;i<n;i++){
      const r=Math.sqrt(rnd())*.46,a=rnd()*6.283,x=w/2+Math.cos(a)*r*w*1.0,y=h/2+Math.sin(a)*r*h*1.0;
      g.fillStyle=cols[Math.floor(rnd()*cols.length)];
      leafShape(g,x,y,len*(.7+rnd()*.6),wid*(.7+rnd()*.6),rnd()*6.283,kind);
    }
    // bayangan tipis di tepi gelap agar gugus terbaca
    g.globalCompositeOperation='source-atop';const gr=g.createRadialGradient(w/2,h/2,w*.1,w/2,h/2,w*.52);gr.addColorStop(0,'rgba(255,255,255,.07)');gr.addColorStop(1,'rgba(0,0,0,.28)');g.fillStyle=gr;g.fillRect(0,0,w,h);g.globalCompositeOperation='source-over';
  });
}
function barkTex(base,dark){
  return canvasTex('bark_'+base,128,256,(g,w,h)=>{
    g.fillStyle=base;g.fillRect(0,0,w,h);
    for(let i=0;i<120;i++){g.strokeStyle=rnd()<.5?dark:'rgba(255,255,255,.12)';g.globalAlpha=.25+rnd()*.35;g.lineWidth=1+rnd()*3;const x=rnd()*w;g.beginPath();g.moveTo(x,0);let yy=0;while(yy<h){yy+=12+rnd()*20;g.lineTo(x+(rnd()-.5)*6,yy)}g.stroke()}
    g.globalAlpha=1;
  },{repeat:true});
}
function ringTex(base,dark){                            // batang palem: cincin bekas pelepah
  return canvasTex('ring_'+base,64,128,(g,w,h)=>{
    g.fillStyle=base;g.fillRect(0,0,w,h);
    for(let y=0;y<h;y+=9){g.fillStyle=dark;g.globalAlpha=.55;g.fillRect(0,y,w,2+rnd()*2);g.globalAlpha=.18;g.fillRect(0,y+3,w,4)}
    for(let i=0;i<160;i++){g.globalAlpha=.1+rnd()*.15;g.fillStyle=rnd()<.5?'#000':'#fff';g.fillRect(rnd()*w,rnd()*h,1+rnd()*2,4+rnd()*8)}
    g.globalAlpha=1;
  },{repeat:true});
}
function frondTex(dark,light){                           // pelepah menyirip: tulang tengah + anak daun
  return canvasTex('frond_'+dark,128,256,(g,w,h)=>{
    g.clearRect(0,0,w,h);
    g.strokeStyle='#5a7a2e';g.lineWidth=3;g.beginPath();g.moveTo(w/2,h);g.lineTo(w/2,0);g.stroke();
    for(let y=h-4;y>6;y-=3.4){
      const t=y/h,len=(w/2-3)*(Math.min(1,(1-t)*5+.25))*(.55+.45*Math.sin(Math.min(1,(h-y)/h*1.1)*Math.PI*.9+.2));
      for(const sg of [-1,1]){g.strokeStyle=rnd()<.5?dark:light;g.lineWidth=1.7;g.beginPath();g.moveTo(w/2,y);g.quadraticCurveTo(w/2+sg*len*.55,y-len*.35,w/2+sg*len,y+len*.28);g.stroke()}
    }
  });
}
function fanTex(dark,light){                              // daun kipas (palem pendek)
  return canvasTex('fan_'+dark,256,256,(g,w,h)=>{
    g.clearRect(0,0,w,h);const cx=w/2,cy=h-6,R=h-14;
    for(let k=0;k<46;k++){const a=-Math.PI*.46+k/45*Math.PI*.92-Math.PI/2;g.strokeStyle=k%2?dark:light;g.lineWidth=7;g.lineCap='round';
      g.beginPath();g.moveTo(cx,cy);g.quadraticCurveTo(cx+Math.cos(a)*R*.5,cy+Math.sin(a)*R*.55,cx+Math.cos(a+.05)*R,cy+Math.sin(a+.05)*R);g.stroke()}
  });
}
const mLeaf=(tex,extra={})=>new T.MeshStandardMaterial(Object.assign({map:tex,alphaTest:.5,side:T.DoubleSide,roughness:.82,vertexColors:true},extra));
const mBark=(tex)=>new T.MeshStandardMaterial({map:tex,roughness:.95,vertexColors:true});
const col=(h)=>new T.Color(h);

/* ---------- kartu daun ---------- */
function card(acc,pos,size,faceDir,tilt=.6,tone=1){
  // kartu persegi yang menghadap faceDir, lalu dimiringkan acak
  const g=new T.PlaneGeometry(size,size);
  const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),faceDir.clone().normalize());
  q.multiply(new T.Quaternion().setFromEuler(new T.Euler((rnd()-.5)*tilt,(rnd()-.5)*tilt,rnd()*6.283)));
  const m=new T.Matrix4().compose(pos,q,new T.Vector3(1,1,1));
  const t=tone*(.78+rnd()*.34);acc.add(g,m,{r:t,g:t,b:t});
}

/* ---------- POHON ---------- */
// p: batang(h,r), tajuk(R radius,Y pusat tinggi), nCards, size, pola kartu
function buildTree(p){
  seed(p.seed||7);
  const grp=new T.Group(),bark=new Acc(),leaf=new Acc();
  const tex=leafCard(p.kind,p.cols,p.nLeaf||70,p.leafLen||26,p.leafWid||11);
  // batang melengkung ringan
  const lean=(rnd()-.5)*p.lean,pts=[],rad=[];const N=9;
  for(let i=0;i<=N;i++){const t=i/N;pts.push(new T.Vector3(Math.sin(t*2)*lean*.5*t,t*p.h,Math.cos(t*2.4)*lean*.3*t));rad.push(p.r*(1-t*.62)*(1+Math.pow(1-t,6)*.9))}
  bark.add(tube(pts,rad,9,.45));
  const top=pts[N].clone();
  // cabang utama + cabang kedua; ujung cabang menjadi pusat gugus daun
  const tips=[];
  const nb=p.limbs;
  for(let i=0;i<nb;i++){
    const a=i/nb*6.283+rnd()*.7,start=pts[Math.floor(N*(p.limbFrom+rnd()*(1-p.limbFrom)))].clone();
    const L=p.R*(.7+rnd()*.5),up=rr(.35,p.limbUp);
    const end=start.clone().add(new T.Vector3(Math.cos(a)*L,L*up+p.R*.15,Math.sin(a)*L));
    const mid=start.clone().lerp(end,.5).add(new T.Vector3(0,L*.12,0));
    const lp=curve(start,mid,end,6),lr=lp.map((_,k)=>p.r*.42*(1-k/6*.78));
    bark.add(tube(lp,lr,6,.5));tips.push(end);
    for(let s=0;s<2;s++){                              // cabang kedua
      const k=2+Math.floor(rnd()*3),o=lp[k],a2=a+(rnd()-.5)*1.8,L2=L*rr(.4,.65);
      const e2=o.clone().add(new T.Vector3(Math.cos(a2)*L2,L2*rr(.1,.5),Math.sin(a2)*L2));
      const l2=curve(o,o.clone().lerp(e2,.5).add(new T.Vector3(0,L2*.1,0)),e2,4);bark.add(tube(l2,l2.map((_,q)=>p.r*.2*(1-q/4*.8)),5,.6));tips.push(e2);
    }
  }
  // gugus daun: bentuk tajuk elips di sekitar ujung cabang
  const cy=p.Y,c0=new T.Vector3(top.x,cy,top.z);
  for(let i=0;i<p.nCards;i++){
    const tip=pick(tips),spread=p.size*rr(.2,.9);
    const pos=tip.clone().add(new T.Vector3((rnd()-.5)*spread*2,(rnd()-.5)*spread*1.5,(rnd()-.5)*spread*2));
    // batasi di dalam elips tajuk supaya siluet membulat
    const d=pos.clone().sub(c0);d.y/=p.squash;const lim=p.R*1.18;if(d.length()>lim)pos.copy(c0).addScaledVector(d.setLength(lim*rr(.82,1)),1).setY(c0.y+(pos.y-c0.y)*(lim/Math.max(lim,d.length()))*0+(d.y*p.squash));
    const out=pos.clone().sub(c0);if(out.lengthSq()<.01)out.set(0,1,0);
    card(leaf,pos,p.size*rr(.8,1.25),out.add(new T.Vector3((rnd()-.5)*.9,(rnd()-.2)*.7,(rnd()-.5)*.9)),.7,p.tone(pos.y/(p.h+p.R)));
  }
  const bm=new T.Mesh(bark.geo(),mBark(barkTex(p.bark,'#1d140c')));bm.name='batang';bm.castShadow=true;
  const lm=new T.Mesh(leaf.geo(),mLeaf(tex));lm.name='daun';lm.castShadow=true;
  grp.add(bm,lm);return grp;
}
const treeDefs={
  oak:  {kind:'oak',cols:['#3d6a2a','#4c7c33','#2f5524','#5a8a3a','#355f26'],h:3.2,r:.38,R:3.6,Y:5.4,limbs:6,limbFrom:.45,limbUp:.9,lean:1.1,nCards:130,size:2.5,squash:.72,bark:'#5a4632',seed:11,tone:t=>.72+t*.55},
  maple:{kind:'maple',cols:['#a73320','#c4521e','#d98a2b','#8f2a1a','#e0a032'],h:3,r:.3,R:3.2,Y:5.0,limbs:6,limbFrom:.5,limbUp:1.0,lean:.8,nCards:150,size:2.1,squash:.8,bark:'#6b5240',seed:23,tone:t=>.75+t*.5,leafLen:30,leafWid:12},
  smaple:{kind:'maple',cols:['#5f8f2b','#7aa433','#9ab53a','#4c7a24','#c9bb45'],h:3.4,r:.32,R:3.4,Y:5.6,limbs:6,limbFrom:.5,limbUp:1.1,lean:.7,nCards:150,size:2.2,squash:.85,bark:'#6a5846',seed:37,tone:t=>.78+t*.45,leafLen:30,leafWid:12}
};
function buildOakLow(){                                   // pohon "low poly" bertekstur: tajuk gumpalan segi banyak
  seed(41);const grp=new T.Group(),bark=new Acc(),leaf=new Acc();
  const pts=[];for(let i=0;i<=5;i++)pts.push(new T.Vector3(Math.sin(i)*.12,i*.62,0));bark.add(tube(pts,[.28,.24,.2,.17,.14,.1],7,.5));
  const cols=['#4f9a3a','#6dbb45','#3a7d2f'];
  for(let k=0;k<9;k++){
    const c=new T.Vector3(rr(-1.3,1.3),rr(2.7,4.3)+(k>6?.6:0),rr(-1.3,1.3)),s=rr(.95,1.55);
    const g=new T.IcosahedronGeometry(s,1);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)*1.1,p.getY(i)*.85,p.getZ(i)*1.1);
    g.computeVertexNormals();const cc=col(pick(cols));leaf.add(g.toNonIndexed(),M4(c.x,c.y,c.z,0,rnd()*6),{r:cc.r,g:cc.g,b:cc.b});
  }
  const tx=canvasTex('lp_leaf',128,128,(g,w,h)=>{g.fillStyle='#d8d8d8';g.fillRect(0,0,w,h);for(let i=0;i<260;i++){const v=150+Math.floor(rnd()*90);g.fillStyle='rgb('+v+','+v+','+v+')';leafShape(g,rnd()*w,rnd()*h,12,5,rnd()*6.28,'oak')}},{repeat:true});
  const lg=leaf.geo();                                   // UV planar (xz) agar tekstur daun terlihat di permukaan facet
  const pp=lg.attributes.position,uv=[];for(let i=0;i<pp.count;i++)uv.push(pp.getX(i)*.5+pp.getY(i)*.2,pp.getZ(i)*.5+pp.getY(i)*.3);lg.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const bm=new T.Mesh(bark.geo(),mBark(barkTex('#5a4632','#1d140c')));bm.name='batang';bm.castShadow=true;
  const lm=new T.Mesh(lg,new T.MeshStandardMaterial({map:tx,vertexColors:true,roughness:.85,flatShading:true}));lm.name='daun';lm.castShadow=true;
  grp.add(bm,lm);return grp;
}

/* ---------- PALEM ---------- */
function frondStrip(acc,base,dirAng,len,wid,droop,lift,twist=.18,seg=7){
  // pelepah melengkung: tulang di bidang vertikal arah dirAng, dengan lipatan V ringan
  const d=new T.Vector3(Math.cos(dirAng),0,Math.sin(dirAng)),side=new T.Vector3(-d.z,0,d.x);
  const spine=[];for(let i=0;i<=seg;i++){const t=i/seg;spine.push(base.clone().addScaledVector(d,len*t).add(new T.Vector3(0,lift*Math.sin(Math.min(1,t*1.3)*Math.PI*.5)*len-droop*t*t*len,0)))}
  const P=[],U=[],C=[],I=[],N=[];
  for(let i=0;i<=seg;i++){const t=i/seg,w=wid*(.12+.88*Math.sin(Math.min(1,t*1.15+.1)*Math.PI*.95))*.5;
    for(const sg of [-1,1]){P.push(spine[i].x+side.x*sg*w,spine[i].y+sg*0+(-Math.abs(sg)*w*twist),spine[i].z+side.z*sg*w);U.push(sg<0?0:1,t);C.push(1,1,1);N.push(0,1,0)}}
  for(let i=0;i<seg;i++){const a=i*2;I.push(a,a+1,a+2,a+1,a+3,a+2)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();
  acc.add(g,null);
}
function buildPalm(o){
  seed(o.seed||5);const grp=new T.Group(),trunk=new Acc(),fr=new Acc(),extra=new Acc();
  const N=14,pts=[],rad=[];
  for(let i=0;i<=N;i++){const t=i/N;pts.push(new T.Vector3(Math.sin(t*Math.PI*.9)*o.curve*t,t*o.h,Math.cos(t*2.2)*o.curve*.12*t));
    rad.push(o.r*(1-t*.3)*(1+Math.pow(1-t,8)*o.flare)*(o.bulge?(1+Math.sin(t*Math.PI)*o.bulge):1))}
  trunk.add(tube(pts,rad,12,.28));
  const top=pts[N].clone().add(new T.Vector3(0,.05,0));
  if(o.crownshaft){const g=new T.CylinderGeometry(o.r*.72,o.r*.82,o.h*.12,12);trunk.add(g,M4(top.x,top.y-o.h*.03,top.z),{r:.55,g:.8,b:.4})}
  // rok pelepah kering (palem kipas)
  if(o.skirt){for(let i=0;i<o.skirt;i++){const a=i/o.skirt*6.283+rnd(),y=top.y-rr(.2,o.skirtH);
      frondStrip(extra,new T.Vector3(top.x,y,top.z),a,rr(.9,1.5),.8,.9,-.3);}}
  const ftex=o.fan?fanTex(o.dark,o.light):frondTex(o.dark,o.light);
  for(let i=0;i<o.fronds;i++){
    const a=i/o.fronds*6.283*(o.fronds>14?1:1)+rnd()*.35,ring=i%3,L=o.L*rr(.85,1.12);
    const lift=o.lift*(1-ring*.28)*rr(.8,1.15),drp=o.droop*(.7+ring*.35)*rr(.8,1.2);
    const base=top.clone().add(new T.Vector3(Math.cos(a)*.15,ring*.08,Math.sin(a)*.15));
    if(o.fan){                                        // daun kipas: tangkai + piringan
      const d=new T.Vector3(Math.cos(a),0,Math.sin(a)),tip=base.clone().addScaledVector(d,L*.55).add(new T.Vector3(0,L*(.35+ring*-.08),0));
      const sp=curve(base,base.clone().lerp(tip,.5).add(new T.Vector3(0,L*.15,0)),tip,5);fr.add(tube(sp,sp.map(()=>.035),4,1));
      const disc=new T.PlaneGeometry(L*.95,L*.95);const nrm=d.clone().multiplyScalar(.45).add(new T.Vector3(0,1,0)).normalize();
      const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),nrm);q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),Math.atan2(d.z,d.x)-Math.PI/2));
      disc.translate(0,L*.42,0);disc.rotateX(0);
      const m=new T.Matrix4().compose(tip,q,new T.Vector3(1,1,1));fr.add(disc,m,{r:.85+rnd()*.25,g:.9+rnd()*.2,b:.85});
    }else frondStrip(fr,base,a,L,o.wid,drp,lift);
  }
  if(o.nuts){for(let k=0;k<o.nuts;k++){const a=rnd()*6.283,g=new T.SphereGeometry(.16,7,6);fr.add(g,M4(top.x+Math.cos(a)*.3,top.y-.25,top.z+Math.sin(a)*.3),{r:.45,g:.55,b:.2})}}
  const tm=new T.Mesh(trunk.geo(),new T.MeshStandardMaterial({map:ringTex(o.bark,o.barkDark),roughness:.95,vertexColors:true}));tm.name='batang';tm.castShadow=true;
  const fm=new T.Mesh(fr.geo(),mLeaf(ftex,{roughness:.7}));fm.name='daun';fm.castShadow=true;
  grp.add(tm,fm);
  if(extra.p.length){const em=new T.Mesh(extra.geo(),mLeaf(frondTex('#7a6232','#9b8248')));em.name='daun_kering';grp.add(em)}
  return grp;
}
const palmDefs={
  palem:{seed:3,h:6.5,r:.3,curve:.5,flare:.5,bulge:0,fronds:30,L:3.3,wid:1.35,lift:.55,droop:.95,bark:'#8a6a45',barkDark:'#3f2c18',dark:'#2f6a2a',light:'#4a8a35',nuts:9},
  pwa:{seed:9,h:3.2,r:.34,curve:.15,flare:.25,fronds:22,L:1.9,fan:true,lift:.5,droop:.4,bark:'#9a8a6e',barkDark:'#4a3f2c',dark:'#2f6a2a',light:'#5a9a3f',skirt:7,skirtH:.9},
  pry:{seed:13,h:11,r:.34,curve:.15,flare:.4,bulge:.1,crownshaft:true,fronds:14,L:4.6,wid:1.5,lift:.9,droop:1.25,bark:'#b9b2a2',barkDark:'#6f6859',dark:'#2f6a2a',light:'#4f8f3a'},
  pco:{seed:17,h:8.5,r:.22,curve:1.5,flare:.35,fronds:20,L:4.2,wid:1.3,lift:.65,droop:1.5,bark:'#8d7656',barkDark:'#43341f',dark:'#3c7a2e',light:'#5c9a3c',nuts:8}
};

/* ---------- SEMAK ---------- */
function buildBush(o){
  seed(o.seed);const grp=new T.Group(),st=new Acc(),lf=new Acc(),fl=new Acc();
  const tex=leafCard('bush'+o.seed,o.cols,60,22,10);
  for(let i=0;i<o.stems;i++){const a=rnd()*6.283,L=rr(.5,.9)*o.H;const e=new T.Vector3(Math.cos(a)*L*.35,L,Math.sin(a)*L*.35);
    const p=curve(new T.Vector3(0,0,0),e.clone().multiplyScalar(.5),e,4);st.add(tube(p,p.map((_,k)=>.02*(1-k/4*.6)),4,1))}
  for(let i=0;i<o.cards;i++){
    const a=rnd()*6.283,r=Math.sqrt(rnd())*o.W,y=o.H*(.25+rnd()*.8)*(1-r/o.W*.35);
    const pos=new T.Vector3(Math.cos(a)*r,y,Math.sin(a)*r);card(lf,pos,o.size*rr(.8,1.3),pos.clone().add(new T.Vector3(0,.5,0)),.9,.7+y/o.H*.45);
  }
  if(o.flowers){
    const fc=o.flowers;for(let i=0;i<o.nFl;i++){
      const a=rnd()*6.283,r=Math.sqrt(rnd())*o.W*.95,y=o.H*(.55+rnd()*.5);const c=new T.Vector3(Math.cos(a)*r,y,Math.sin(a)*r);
      if(o.head){const g=new T.IcosahedronGeometry(o.head*rr(.8,1.2),1);const cc=col(pick(fc));const gp=g.attributes.position;for(let k=0;k<gp.count;k++){const j=1+(rnd()-.5)*.25;gp.setXYZ(k,gp.getX(k)*j,gp.getY(k)*j*.8,gp.getZ(k)*j)}
        g.computeVertexNormals();fl.add(g.toNonIndexed(),M4(c.x,c.y,c.z),{r:cc.r,g:cc.g,b:cc.b})}
      else{const g=new T.CircleGeometry(o.flR,7);const cc=col(pick(fc));fl.add(g,new T.Matrix4().compose(c,new T.Quaternion().setFromEuler(new T.Euler(-1.2+rnd()*.5,rnd()*6.28,0)),new T.Vector3(1,1,1)),{r:cc.r,g:cc.g,b:cc.b})}
    }
  }
  const sm=new T.Mesh(st.geo(),new T.MeshStandardMaterial({color:0x4a3a28,roughness:.9,vertexColors:true}));sm.name='ranting';
  const lm=new T.Mesh(lf.geo(),mLeaf(tex));lm.name='daun';lm.castShadow=true;
  grp.add(sm,lm);
  if(fl.p.length){const fm=new T.Mesh(fl.geo(),new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.75,side:T.DoubleSide}));fm.name='bunga';grp.add(fm)}
  return grp;
}
const bushDefs={
  hyd:{seed:51,H:1.1,W:.7,stems:9,cards:46,size:.62,cols:['#2f6a2a','#3d7f34','#4a8f3a','#27571f'],flowers:['#ffffff','#ffffff','#ffffff'],nFl:26,head:.17},
  fbush:{seed:61,H:1.0,W:.75,stems:8,cards:56,size:.55,cols:['#4a7a35','#5d9142','#3f6a2e','#6aa04a'],flowers:['#f4d23c','#f6e46a','#ffffff'],nFl:46,flR:.055}
};

/* ---------- LAMPU JALAN GANDA ---------- */
function buildLampu(){
  const grp=new T.Group(),met=new Acc(),head=new Acc(),glow=new Acc();
  const H=9.6,steel=col('#8f959c');
  // tiang meruncing + pangkal + sambungan
  met.add(new T.CylinderGeometry(.11,.19,H,16),M4(0,H/2,0),steel);
  met.add(new T.CylinderGeometry(.3,.34,.55,16),M4(0,.28,0),col('#6c7178'));
  met.add(new T.CylinderGeometry(.22,.3,.2,16),M4(0,.62,0),col('#7a8087'));
  met.add(new T.CylinderGeometry(.14,.14,.25,12),M4(0,H+.05,0),steel);
  for(const sg of [-1,1]){
    const a=new T.Vector3(0,H-.9,0),b=new T.Vector3(sg*1.0,H+.55,0),c=new T.Vector3(sg*2.2,H+.15,0);
    const p=curve(a,b,c,10);met.add(tube(p,p.map((_,k)=>.075-k*.003),8,1),null,steel);
    // armatur lampu (kepala) menghadap bawah
    head.add(new T.BoxGeometry(1.15,.14,.42),M4(sg*2.55,H+.1,0),col('#aab0b6'));
    head.add(new T.BoxGeometry(1.0,.1,.34),M4(sg*2.55,H+.01,0),col('#c9ced3'));
    head.add(new T.BoxGeometry(.5,.09,.22),M4(sg*1.98,H+.18,0),col('#8f959c'));
    glow.add(new T.BoxGeometry(.9,.03,.28),M4(sg*2.55,H-.05,0),col('#fff7e0'));
  }
  const m1=new T.Mesh(met.geo(),new T.MeshStandardMaterial({vertexColors:true,roughness:.45,metalness:.7}));m1.name='tiang_lengan';m1.castShadow=true;
  const m2=new T.Mesh(head.geo(),new T.MeshStandardMaterial({vertexColors:true,roughness:.4,metalness:.55}));m2.name='armatur';m2.castShadow=true;
  const m3=new T.Mesh(glow.geo(),new T.MeshStandardMaterial({vertexColors:true,color:0xffffff,emissive:0xffe9b0,emissiveIntensity:0,roughness:.3}));m3.name='LED_White';
  grp.add(m1,m2,m3);return grp;
}

/* ---------- TIANG LISTRIK BETON ---------- */
function buildTiang(){
  const grp=new T.Group(),conc=new Acc(),ar=new Acc(),ins=new Acc(),cab=new Acc();
  const H=10.4;
  conc.add(new T.CylinderGeometry(.14,.23,H,14),M4(0,H/2,0),col('#a9a69d'));
  for(let k=1;k<5;k++)conc.add(new T.CylinderGeometry(.235-k*.01,.235-k*.01,.05,14),M4(0,k*1.5,0),col('#8f8c84'));      // cincin sambungan beton
  // palang silang ganda
  for(const [y,w] of [[H-.55,2.6],[H-1.35,2.0]]){
    ar.add(new T.BoxGeometry(w,.12,.12),M4(0,y,0),col('#4a4d52'));
    ar.add(new T.BoxGeometry(.1,.1,.5),M4(0,y-.1,0),col('#4a4d52'));
    for(const x of [-w*.46,-w*.16,w*.16,w*.46]){
      ins.add(new T.CylinderGeometry(.045,.07,.22,8),M4(x,y+.17,0),col('#b8b3a2'));ins.add(new T.CylinderGeometry(.075,.075,.04,8),M4(x,y+.1,0),col('#b8b3a2'));
      // kabel menggantung ke dua arah (barat/timur)
      for(const sg of [-1,1]){const a=new T.Vector3(x,y+.3,0),c=new T.Vector3(x,y+.3,sg*5),b=new T.Vector3(x,y-.35,sg*2.5);const p=curve(a,b,c,8);cab.add(tube(p,p.map(()=>.018),4,1),null,col('#1b1c1e'))}
    }
  }
  // trafo kecil + kabel layanan turun ke rumah
  ar.add(new T.CylinderGeometry(.34,.34,.8,14),M4(.55,H-2.5,0),col('#7d8288'));
  const m=[['batang',conc,.95,0,'#ffffff'],['palang',ar,.55,.6],['isolator',ins,.5,.1],['kabel',cab,.6,.2]];
  for(const [n,a,r,mt] of m){const me=new T.Mesh(a.geo(),new T.MeshStandardMaterial({vertexColors:true,roughness:r,metalness:mt}));me.name=n;me.castShadow=true;grp.add(me)}
  return grp;
}

/* ---------- registrasi ---------- */
const A={};
for(const k of Object.keys(treeDefs))A[k]=()=>buildTree(treeDefs[k]);
A.oakl=buildOakLow;
for(const k of Object.keys(palmDefs))A[k]=()=>buildPalm(palmDefs[k]);
for(const k of Object.keys(bushDefs))A[k]=()=>buildBush(bushDefs[k]);
A.lampu=buildLampu;A.tiang=buildTiang;
window.ASET=A;
})();
