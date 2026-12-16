// Lingkungan sekitar Bundaran ITS Tugu, dibangun dari data OpenStreetMap (osm_data.js).
// Koordinat: meter lokal dengan pusat di bundaran, x = -timur, z = utara, y = atas.
// Tinggi bangunan hanya diketahui dari tag OSM yang ada (Olive Tower, asrama, Fakultas Kedokteran, masjid);
// selebihnya diperkirakan dari luas dan posisi, jadi bukan ukuran survei.
// Tempelkan tekstur daun prosedural ke material pohon lewat onBeforeCompile (vertex + fragment shader).
function leafify(m){
  if(!window.__leafTex){
    const c=document.createElement('canvas');
    c.width=c.height=256;
    const g=c.getContext('2d');
    g.fillStyle='#9a9a9a';
    g.fillRect(0,0,256,256);
    let s=7;
    const r=()=>(s=(s*16807)%2147483647)/2147483647;
    for(let i=0;i<1500;i++){
      const x=r()*256,y=r()*256,a=r()*6.28,l=3+r()*7,w=1.4+r()*2.6,v=Math.floor(70+r()*150);
      g.fillStyle='rgb('+v+','+v+','+v+')';
      for(const [dx,dy] of [[0,0],[256,0],[-256,0],[0,256],[0,-256]]){
        g.beginPath();
        g.ellipse(x+dx,y+dy,l,w,a,0,6.283);
        g.fill();
      }
    }
    const t=new THREE.CanvasTexture(c);
    t.wrapS=t.wrapT=THREE.RepeatWrapping;
    t.anisotropy=8;
    window.__leafTex=t;
  }
  const prev=m.onBeforeCompile;
  m.onBeforeCompile=sh=>{
    if(prev)prev(sh);
    sh.uniforms.leafMap={value:window.__leafTex};
    sh.vertexShader=sh.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec3 vLP;varying vec3 vLN;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvLP=position;vLN=normal;');
    sh.fragmentShader=sh.fragmentShader
      .replace('#include <common>','#include <common>\nvarying vec3 vLP;varying vec3 vLN;uniform sampler2D leafMap;')
      .replace('#include <color_fragment>','#include <color_fragment>\n{vec3 w=pow(abs(normalize(vLN)),vec3(4.));w/=(w.x+w.y+w.z);vec3 t=texture2D(leafMap,vLP.zy*.5).rgb*w.x+texture2D(leafMap,vLP.xz*.5).rgb*w.y+texture2D(leafMap,vLP.xy*.5).rgb*w.z;diffuseColor.rgb*=t*1.5;}');
  };
  m.customProgramCacheKey=()=>'leafify';
  m.needsUpdate=true;
  return m;
}
window.leafify=leafify;
function buatKawasanOSM(T,D){
  {                                                      // kanal di jembatan Mulyosari dipersempit ~3 m; rawa bundar dikecilkan sedikit
    const w=D.water[0].slice(),mv=(x,z,nz)=>{for(let i=0;i<w.length;i+=2)if(Math.abs(w[i]-x)<.2&&Math.abs(w[i+1]-z)<.2)w[i+1]=nz};
    mv(-8.7,37.2,38.7);mv(11.9,35.9,37.4);mv(48.4,35.9,37.2);mv(-8.7,60.2,58.7);mv(14.9,62.9,61.4);mv(42.6,62.3,60.8);
    for(let i=0;i<w.length;i+=2){const x=w[i],z=w[i+1];if(x<=-103&&x>=-191&&z<=32){w[i]=-140+(x+140)*.92;w[i+1]=10+(z-10)*.92}}
    for(let i=0;i<w.length;i+=2){const x=w[i],z=w[i+1];
      if((Math.abs(x+84)<.3&&Math.abs(z-41.1)<.3)||(Math.abs(x+107.25)<.4&&Math.abs(z-12)<.4))w[i]=x-3;               // ujung timur jembatan Pakuwon, geser 3 m
      else if(Math.abs(x+170.4)<.4&&Math.abs(z-30)<.4)w[i]=x+3;else if(Math.abs(x+176.3)<.3&&Math.abs(z-42.4)<.3)w[i]=x+3;else if(Math.abs(x+172.8)<.8&&Math.abs(z-15.3)<1)w[i]=x+2}  // ujung barat
    D.water=[w,...D.water.slice(1)];
  }
  const root=new T.Group();root.name='Kawasan OSM';
  const bank=new T.Group();bank.name='Lingkungan Mulyosari';root.add(bank);   // hanya berisi Mesh (dipakai suasana.js)
  const extras=new T.Group();extras.name='Perlengkapan kawasan';root.add(extras);
  let seed=90211;const rnd=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  const pick=a=>a[Math.floor(rnd()*a.length)];
  const L=430,PL=33;                                   // batas ground, jari-jari taman pusat yang dipertahankan
  const BASE=-.194,WATER_Y=-1.35;

  // ---------- pembantu geometri ----------
  const mk=withColor=>({p:[],n:[],c:withColor?[]:null,col:[1,1,1],uv:null});
  function emit(g,a,b,d){
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];
    let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz);if(l<1e-9)return;nx/=l;ny/=l;nz/=l;
    g.p.push(a[0],a[1],a[2],b[0],b[1],b[2],d[0],d[1],d[2]);
    for(let i=0;i<3;i++){g.n.push(nx,ny,nz);if(g.c)g.c.push(...g.col)}
  }
  function emitOut(g,a,b,d,o){                           // normal menjauhi titik o
    const cx=(a[0]+b[0]+d[0])/3-o[0],cy=(a[1]+b[1]+d[1])/3-o[1],cz=(a[2]+b[2]+d[2])/3-o[2];
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
    if(nx*cx+ny*cy+nz*cz<0)emit(g,a,d,b);else emit(g,a,b,d);
  }
  const quadOut=(g,a,b,c,d,o)=>{emitOut(g,a,b,c,o);emitOut(g,a,c,d,o)};
  const setCol=(g,hex)=>{const c=new T.Color(hex);g.col=[c.r,c.g,c.b]};
  const buckets=new Map(),deferred=[];
  const bk=hex=>{let g=buckets.get(hex);if(!g){g=mk(false);buckets.set(hex,g)}return g};
  function box(g,cx,cy,cz,w,h,d,yaw=0){
    const co=Math.cos(yaw),si=Math.sin(yaw),hw=w/2,hh=h/2,hd=d/2;
    const P=(x,y,z)=>[cx+co*x+si*z,cy+y,cz-si*x+co*z];
    const v=[P(-hw,-hh,-hd),P(hw,-hh,-hd),P(hw,-hh,hd),P(-hw,-hh,hd),P(-hw,hh,-hd),P(hw,hh,-hd),P(hw,hh,hd),P(-hw,hh,hd)];
    const o=[cx,cy,cz],q=(a,b,c,d)=>quadOut(g,v[a],v[b],v[c],v[d],o);
    q(4,7,6,5);q(0,4,5,1);q(3,2,6,7);q(0,3,7,4);q(1,5,6,2);
  }
  function minRect(pts){
    const n=pts.length/2;let best=null;
    for(let i=0;i<n;i++){
      const j=(i+1)%n,dx=pts[2*j]-pts[2*i],dz=pts[2*j+1]-pts[2*i+1],l=Math.hypot(dx,dz);if(l<.05)continue;
      const ux=dx/l,uz=dz/l,vx=-uz,vz=ux;let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;
      for(let k=0;k<n;k++){const px=pts[2*k]-pts[2*i],pz=pts[2*k+1]-pts[2*i+1],s=px*ux+pz*uz,t=px*vx+pz*vz;
        if(s<a0)a0=s;if(s>a1)a1=s;if(t<b0)b0=t;if(t>b1)b1=t}
      const area=(a1-a0)*(b1-b0);
      if(!best||area<best.area){
        const mu=(a0+a1)/2,mv=(b0+b1)/2;
        best={area,ux,uz,vx,vz,a:(a1-a0)/2,b:(b1-b0)/2,cx:pts[2*i]+ux*mu+vx*mv,cz:pts[2*i+1]+uz*mu+vz*mv};
      }
    }
    if(best.b>best.a){const t=best;best={area:t.area,ux:t.vx,uz:t.vz,vx:-t.ux,vz:-t.uz,a:t.b,b:t.a,cx:t.cx,cz:t.cz}}
    return best;
  }
  function polyArea(pts){let s=0;const n=pts.length/2;for(let i=0;i<n;i++){const j=(i+1)%n;s+=pts[2*i]*pts[2*j+1]-pts[2*j]*pts[2*i+1]}return s/2}
  function pip(x,z,pts){let c=false;const n=pts.length/2;for(let i=0,j=n-1;i<n;j=i++){
    const xi=pts[2*i],zi=pts[2*i+1],xj=pts[2*j],zj=pts[2*j+1];
    if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)c=!c}return c}
  function segDist(x,z,ax,az,bx,bz){const dx=bx-ax,dz=bz-az,l2=dx*dx+dz*dz;let t=l2?((x-ax)*dx+(z-az)*dz)/l2:0;t=t<0?0:t>1?1:t;
    return Math.hypot(x-(ax+t*dx),z-(az+t*dz))}
  function wallQuads(pts,y0,y1,fn){
    const n=pts.length/2,sg=polyArea(pts)>0;let run=0;
    for(let i=0;i<n;i++){
      const j=(i+1)%n;let ax=pts[2*i],az=pts[2*i+1],bx=pts[2*j],bz=pts[2*j+1];const l=Math.hypot(bx-ax,bz-az);
      if(sg){[ax,bx]=[bx,ax];[az,bz]=[bz,az]}
      fn([ax,y0,az],[bx,y0,bz],[bx,y1,bz],[ax,y1,az],run,run+l);run+=l;
    }
  }
  function cap(g,pts,y){
    const v=[];for(let i=0;i<pts.length;i+=2)v.push(new T.Vector2(pts[i],pts[i+1]));
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(v,[])){
      const A=[v[a].x,y,v[a].y],B=[v[b].x,y,v[b].y],C=[v[c].x,y,v[c].y];
      const ny=(B[2]-A[2])*(C[0]-A[0])-(B[0]-A[0])*(C[2]-A[2]);   // komponen y dari (B-A)x(C-A)
      ny>=0?emit(g,A,B,C):emit(g,A,C,B);
    }
  }
  function toGeo(g,uv){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(g.p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(g.n,3));
    if(g.c)geo.setAttribute('color',new T.Float32BufferAttribute(g.c,3));
    if(uv)geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    return geo;
  }
  function addMesh(parent,geo,material,shadow=true){const m=new T.Mesh(geo,material);m.castShadow=shadow;m.receiveShadow=true;parent.add(m);return m}

  // ---------- tanah: kisi dengan alur kanal ----------
  const polys=D.water.map(p=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(let i=0;i<p.length;i+=2){a=Math.min(a,p[i]);c=Math.max(c,p[i]);b=Math.min(b,p[i+1]);d=Math.max(d,p[i+1])}return {p,box:[a-6,b-6,c+6,d+6]}});
  const streams=D.stream.map(([w,p])=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(let i=0;i<p.length;i+=2){a=Math.min(a,p[i]);c=Math.max(c,p[i]);b=Math.min(b,p[i+1]);d=Math.max(d,p[i+1])}return {w,p,box:[a-w-6,b-w-6,c+w+6,d+w+6]}});
  function waterSD(x,z){
    let d=-1e9;
    for(const {p,box} of polys){
      if(x<box[0]||x>box[2]||z<box[1]||z>box[3])continue;
      let m=1e9;const n=p.length/2;for(let i=0,j=n-1;i<n;j=i++)m=Math.min(m,segDist(x,z,p[2*j],p[2*j+1],p[2*i],p[2*i+1]));
      d=Math.max(d,pip(x,z,p)?m:-m);
    }
    for(const {w,p,box} of streams){
      if(x<box[0]||x>box[2]||z<box[1]||z>box[3])continue;
      let m=1e9;for(let i=0;i+3<p.length;i+=2)m=Math.min(m,segDist(x,z,p[i],p[i+1],p[i+2],p[i+3]));
      d=Math.max(d,w/2-m);
    }
    return d;
  }
  const sstep=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
  const groundH=(x,z)=>BASE-1.55*sstep(-1.4,1.4,waterSD(x,z));
  const GS=2.5,NG=Math.round(2*L/GS)+1,H=new Float32Array(NG*NG);
  for(let j=0;j<NG;j++)for(let i=0;i<NG;i++)H[j*NG+i]=groundH(-L+i*GS,-L+j*GS);
  const hAt=(x,z)=>{                                       // tinggi tanah terinterpolasi
    const fx=(x+L)/GS,fz=(z+L)/GS,i=Math.min(NG-2,Math.max(0,Math.floor(fx))),j=Math.min(NG-2,Math.max(0,Math.floor(fz))),u=fx-i,v=fz-j;
    return (H[j*NG+i]*(1-u)+H[j*NG+i+1]*u)*(1-v)+(H[(j+1)*NG+i]*(1-u)+H[(j+1)*NG+i+1]*u)*v;
  };
  {
    const pos=new Float32Array(NG*NG*3),idx=new Uint32Array((NG-1)*(NG-1)*6);
    for(let j=0;j<NG;j++)for(let i=0;i<NG;i++){const k=(j*NG+i)*3;pos[k]=-L+i*GS;pos[k+1]=H[j*NG+i];pos[k+2]=-L+j*GS}
    let q=0;for(let j=0;j<NG-1;j++)for(let i=0;i<NG-1;i++){const a=j*NG+i,b=a+1,c=a+NG,d=c+1;idx.set([a,c,b,b,c,d],q);q+=6}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setIndex(new T.BufferAttribute(idx,1));geo.computeVertexNormals();
    if(geo.attributes.normal.getY(NG*NG/2|0)<0){for(let t=0;t<idx.length;t+=3){const s=idx[t+1];idx[t+1]=idx[t+2];idx[t+2]=s}geo.setIndex(new T.BufferAttribute(idx,1));geo.computeVertexNormals()}
    const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:0x819168,roughness:.95,side:T.DoubleSide}));m.receiveShadow=true;m.userData.noLift=true;bank.add(m);
  }
  // permukaan air
  {
    const g=mk(false);
    for(const {p} of polys){
      const v=[];for(let i=0;i<p.length;i+=2)v.push(new T.Vector2(p[i],p[i+1]));
      for(const [a,b,c] of T.ShapeUtils.triangulateShape(v,[])){
        const A=[v[a].x,WATER_Y,v[a].y],B=[v[b].x,WATER_Y,v[b].y],C=[v[c].x,WATER_Y,v[c].y];
        const ny=(B[2]-A[2])*(C[0]-A[0])-(B[0]-A[0])*(C[2]-A[2]);ny>=0?emit(g,A,B,C):emit(g,A,C,B);
      }
    }
    for(const {w,p} of streams)ribbonTo(g,p,w,WATER_Y+.01,null);
    const m=new T.Mesh(toGeo(g),new T.MeshStandardMaterial({color:0x526d5b,roughness:.5,side:T.DoubleSide}));m.receiveShadow=true;m.userData.noLift=true;bank.add(m);
  }
  function ribbonTo(g,pts,w,y,uvArr){                      // pita datar dengan normal ke atas
    const n=pts.length/2,Ls=[],Rs=[];
    for(let i=0;i<n;i++){
      const a=Math.max(0,i-1),b=Math.min(n-1,i+1);let tx=pts[2*b]-pts[2*a],tz=pts[2*b+1]-pts[2*a+1];const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;
      Ls.push([pts[2*i]-tz*w/2,y,pts[2*i+1]+tx*w/2]);Rs.push([pts[2*i]+tz*w/2,y,pts[2*i+1]-tx*w/2]);
    }
    const up=(a,b,c)=>{const ny=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);return ny>=0?[a,b,c]:[a,c,b]};
    for(let i=0;i<n-1;i++){
      for(const t of [[Ls[i],Rs[i],Ls[i+1]],[Rs[i],Rs[i+1],Ls[i+1]]]){const [a,b,c]=up(...t);emit(g,a,b,c);
        if(uvArr)for(const q of [a,b,c])uvArr.push(q[0]/3,q[2]/3)}
    }
  }

  // ---------- jalan ----------
  const WIDTH={p:7.8,t:7.4,r:5.2,s:3.8,l:3.6};
  function trimCircle(pts,R){                              // buang bagian jalan di dalam taman pusat
    const out=[];let cur=[];const n=pts.length/2,inside=i=>Math.hypot(pts[2*i],pts[2*i+1])<R;
    for(let i=0;i<n;i++){
      if(!inside(i)){
        if(i>0&&inside(i-1)){
          const ax=pts[2*i-2],az=pts[2*i-1],bx=pts[2*i],bz=pts[2*i+1];let lo=0,hi=1;
          for(let k=0;k<24;k++){const m=(lo+hi)/2;Math.hypot(ax+(bx-ax)*m,az+(bz-az)*m)<R?lo=m:hi=m}
          cur.push(ax+(bx-ax)*hi,az+(bz-az)*hi);
        }
        cur.push(pts[2*i],pts[2*i+1]);
      }else if(cur.length){
        const ax=pts[2*i-2],az=pts[2*i-1],bx=pts[2*i],bz=pts[2*i+1];let lo=0,hi=1;
        for(let k=0;k<24;k++){const m=(lo+hi)/2;Math.hypot(ax+(bx-ax)*m,az+(bz-az)*m)<R?hi=m:lo=m}
        cur.push(ax+(bx-ax)*lo,az+(bz-az)*lo);out.push(cur);cur=[];
      }
    }
    if(cur.length)out.push(cur);
    return out.filter(c=>c.length>=4);
  }
  const roads=[];
  for(const [c,name,p] of D.road)for(const piece of trimCircle(p,24.3))roads.push({c,name,w:WIDTH[c],p:piece,id:roads.length});
  const asphaltMat=typeof asphalt!=='undefined'?asphalt:new T.MeshStandardMaterial({color:0x606160,roughness:.9,side:T.DoubleSide});
  {
    const stretch=p=>{                                    // sambungkan ujung jalan ke dalam lingkaran bundaran (tertutup paving)
      const q=p.slice(),n=q.length/2,e=(i,j)=>{const x=q[2*i],z=q[2*i+1],dx=x-q[2*j],dz=z-q[2*j+1],l=Math.hypot(dx,dz)||1;return [x,z,dx/l,dz/l]};
      const A=e(0,1),B=e(n-1,n-2);
      if(Math.hypot(B[0],B[1])<27){q.push(B[0]+B[2]*9,B[1]+B[3]*9)}
      if(Math.hypot(A[0],A[1])<27){q.unshift(A[0]+A[2]*9,A[1]+A[3]*9)}
      return q};
    const g=mk(false),uv=[];for(const r of roads)ribbonTo(g,stretch(r.p),r.w,-.02,uv);
    addMesh(extras,toGeo(g,uv),asphaltMat,false);
    // marka jalan putus-putus di tengah lajur
    const mg=mk(false);
    for(const r of roads){
      if(r.c!=='p'&&r.c!=='t')continue;
      const cum=[0];for(let i=0;i+3<r.p.length;i+=2)cum.push(cum[cum.length-1]+Math.hypot(r.p[i+2]-r.p[i],r.p[i+3]-r.p[i+1]));
      const total=cum[cum.length-1];
      const at=d=>{let k=1;while(k<cum.length-1&&cum[k]<d)k++;const a=cum[k-1],l=(cum[k]-a)||1,t=Math.min(1,Math.max(0,(d-a)/l));
        const ax=r.p[2*(k-1)],az=r.p[2*(k-1)+1],bx=r.p[2*k],bz=r.p[2*k+1];return [ax+(bx-ax)*t,az+(bz-az)*t,(bx-ax)/l,(bz-az)/l]};
      for(let d=1.5;d+2<total;d+=6.2){
        const p0=at(d),p1=at(d+2),nx=-p0[3]*.08,nz=p0[2]*.08;
        const A=[p0[0]-nx,.012,p0[1]-nz],B=[p0[0]+nx,.012,p0[1]+nz],C=[p1[0]+nx,.012,p1[1]+nz],E=[p1[0]-nx,.012,p1[1]-nz];
        for(const t of [[A,B,C],[A,C,E]]){
          const ny=(t[1][2]-t[0][2])*(t[2][0]-t[0][0])-(t[1][0]-t[0][0])*(t[2][2]-t[0][2]);ny>=0?emit(mg,...t):emit(mg,t[0],t[2],t[1])}
      }
    }
    const mm=new T.MeshStandardMaterial({color:0xe6e5d8,roughness:.8,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:T.DoubleSide});
    addMesh(extras,toGeo(mg),mm,false);
  }
  // titik sampel sepanjang jalan
  function sampleLine(p,step,off=0){
    const out=[];let next=off,done=0;
    for(let i=0;i+3<p.length;i+=2){
      const ax=p[i],az=p[i+1],bx=p[i+2],bz=p[i+3],l=Math.hypot(bx-ax,bz-az);if(l<.01)continue;const tx=(bx-ax)/l,tz=(bz-az)/l;
      while(next<=done+l){const t=next-done;out.push({x:ax+tx*t,z:az+tz*t,tx,tz});next+=step}
      done+=l;
    }
    return out;
  }

  // ---------- jembatan di tempat jalan melintasi kanal ----------
  const bridgeRuns=[];
  {
    const deck=bk(0xbfb8a6),rail=bk(0xa8483a),post=bk(0xcfc9b8);
    for(const r of roads){
      const s=sampleLine(r.p,1);let run=[];
      const flush=()=>{
        if(run.length>=3){
          const a=Math.max(0,run[0]-2),b=Math.min(s.length-1,run[run.length-1]+2);
          bridgeRuns.push({r,s,a,b});
          for(let i=a;i<b;i++){
            const p=s[i],q=s[i+1],dx=q.x-p.x,dz=q.z-p.z,l=Math.hypot(dx,dz)||1,yaw=Math.atan2(-dz,dx);
            box(deck,(p.x+q.x)/2,-.37,(p.z+q.z)/2,l+.05,.56,r.w+1.4,yaw);
            const nx=-dz/l,nz=dx/l;
            for(const side of [-1,1]){
              const ox=nx*side*(r.w/2+.55),oz=nz*side*(r.w/2+.55);
              box(deck,(p.x+q.x)/2+ox,.15,(p.z+q.z)/2+oz,l+.05,.46,.3,yaw);
              box(rail,(p.x+q.x)/2+ox,.78,(p.z+q.z)/2+oz,l+.05,.09,.1,yaw);
              if(i%3===0)box(post,p.x+ox,.55,p.z+oz,.22,.95,.22,yaw);
            }
          }
        }
        run=[];
      };
      s.forEach((p,i)=>{if(hAt(p.x,p.z)<-.9)run.push(i);else if(run.length)flush()});
      if(run.length)flush();
    }
  }
  // ---------- jembatan arah Mulyosari dibuat sedikit naik-turun (gundukan dengan tanjakan) ----------
  const liftG=new Map(),lgk=(x,z)=>Math.floor(x/6)+','+Math.floor(z/6);
  const liftAt=(x,z)=>{
    if(!liftG.size)return 0;const gx=Math.floor(x/6),gz=Math.floor(z/6);let best=0,bd=1e9;
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const q of liftG.get((gx+i)+','+(gz+j))||[]){
      const d=Math.hypot(q.x-x,q.z-z);if(d<q.w/2+4.5&&d<bd){bd=d;best=q.v}}
    return best;
  };
  const liftInfo=[];
  {
    const HM=1.7,RAMP=30,sst=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
    const eg=mk(false),emb=[];
    for(const br of bridgeRuns){
      const mid=br.s[(br.a+br.b)>>1];
      liftInfo.push([(br.r.name||'').slice(0,14),Math.round(mid.x),Math.round(mid.z),br.b-br.a]);
      if(!(/Mulyosari/.test(br.r.name||'')&&mid.z>20&&br.b-br.a>=10))continue;
      for(let i=Math.max(0,br.a-RAMP-8);i<=Math.min(br.s.length-1,br.b+RAMP+8);i++){
        const v=HM*Math.min(sst((i-(br.a-RAMP))/(RAMP+6)),sst(((br.b+RAMP)-i)/(RAMP+6)));
        if(v<.01)continue;
        const p=br.s[i],k=lgk(p.x,p.z);if(!liftG.has(k))liftG.set(k,[]);liftG.get(k).push({x:p.x,z:p.z,v,w:br.r.w});
        if(hAt(p.x,p.z)>-.6){emb.push({i,p,v,w:br.r.w,br})}
      }
    }
    // tanggul tanjakan: lereng berumput di kiri-kanan jalan yang naik
    const up=(a,b,c)=>{const ny=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);return ny>=0?[a,b,c]:[a,c,b]};
    const sec=(q)=>{const nx=-q.p.tz,nz=q.p.tx,e=q.w/2+.55,f=e+(q.v+.1)*2.7+.4,yt=q.v-.12,yb=-.4;
      return {L:[[q.p.x+nx*e,yt,q.p.z+nz*e],[q.p.x+nx*f,yb,q.p.z+nz*f]],R:[[q.p.x-nx*e,yt,q.p.z-nz*e],[q.p.x-nx*f,yb,q.p.z-nz*f]]}};
    for(let k=0;k+1<emb.length;k++){
      const A=emb[k],B=emb[k+1];if(A.br!==B.br||B.i-A.i!==1)continue;
      const a=sec(A),b=sec(B);
      for(const sd of ['L','R']){
        const [t0,f0]=a[sd],[t1,f1]=b[sd];
        for(const tri of [[t0,f0,t1],[f0,f1,t1]])emit(eg,...up(...tri));
      }
      emit(eg,...up(a.L[0],a.R[0],b.L[0]));emit(eg,...up(a.R[0],b.R[0],b.L[0]));
    }
    if(eg.p.length){const m=addMesh(extras,toGeo(eg),new T.MeshStandardMaterial({color:0x66794a,roughness:1,side:T.DoubleSide}),false);m.userData.noLift=true}
  }
  // ---------- raster hunian (untuk menghindari tabrakan pohon) ----------
  const RS=1,RN=2*L/RS+1,occ=new Uint8Array(RN*RN),ROAD=1,BLD=2,WAT=4,PLZ=8;
  const cell=(x,z)=>{const i=Math.round((x+L)/RS),j=Math.round((z+L)/RS);return (i<0||j<0||i>=RN||j>=RN)?-1:j*RN+i};
  const occAt=(x,z)=>{const k=cell(x,z);return k<0?255:occ[k]};
  for(let j=0;j<RN;j++)for(let i=0;i<RN;i++){const x=-L+i*RS,z=-L+j*RS;
    if(hAt(x,z)<-.5)occ[j*RN+i]|=WAT;if(Math.hypot(x,z)<PL)occ[j*RN+i]|=PLZ}
  for(const r of roads)for(let i=0;i+3<r.p.length;i+=2){
    const ax=r.p[i],az=r.p[i+1],bx=r.p[i+2],bz=r.p[i+3],hw=r.w/2+.3;
    for(let z=Math.floor(Math.min(az,bz)-hw);z<=Math.ceil(Math.max(az,bz)+hw);z+=RS)for(let x=Math.floor(Math.min(ax,bx)-hw);x<=Math.ceil(Math.max(ax,bx)+hw);x+=RS){
      const k=cell(x,z);if(k>=0&&segDist(x,z,ax,az,bx,bz)<hw)occ[k]|=ROAD}
  }
  function paintPoly(pts,margin){
    let a=1e9,b=1e9,c=-1e9,d=-1e9;for(let i=0;i<pts.length;i+=2){a=Math.min(a,pts[i]);c=Math.max(c,pts[i]);b=Math.min(b,pts[i+1]);d=Math.max(d,pts[i+1])}
    for(let z=Math.floor(b-margin);z<=Math.ceil(d+margin);z+=RS)for(let x=Math.floor(a-margin);x<=Math.ceil(c+margin);x+=RS){
      const k=cell(x,z);if(k<0)continue;
      if(pip(x,z,pts)){occ[k]|=BLD;continue}
      if(margin>0){const n=pts.length/2;for(let i=0,j=n-1;i<n;j=i++)if(segDist(x,z,pts[2*j],pts[2*j+1],pts[2*i],pts[2*i+1])<margin){occ[k]|=BLD;break}}
    }
  }

  // ---------- bangunan ----------
  const wallColors=[0xe3dccb,0xd8cfb8,0xcdb99a,0xd5c0a4,0xb9b3a2,0xc9d3cf,0xd9b9b0,0xe8d9a8,0xbcc7d6,0xcfc4b0,0xe0e0d6,0xcaa89a];
  const roofColors=[0xb4684a,0xb4684a,0xb4684a,0xa3644e,0xa3644e,0x8f5846,0x9a5a45,0x865541,0x787570,0xa9a9a2];
  const shutters=[0x5b6f6a,0x7a4a3a,0x3f5f8a,0x6d7b4c,0x9a3b30,0x4a4f55];
  const LV=3.15;
  function facadeTexture(){
    const c=document.createElement('canvas');c.width=128;c.height=128;const g=c.getContext('2d');
    g.fillStyle='#d9d6cb';g.fillRect(0,0,128,128);                       // pelat lantai / spandrel
    const gr=g.createLinearGradient(0,0,128,0);gr.addColorStop(0,'#3d6f8e');gr.addColorStop(.55,'#5e93b0');gr.addColorStop(1,'#35637f');
    g.fillStyle=gr;g.fillRect(8,10,112,84);                              // kaca
    g.fillStyle='rgba(255,255,255,.22)';g.beginPath();g.moveTo(8,10);g.lineTo(60,10);g.lineTo(8,70);g.fill();  // pantulan
    g.fillStyle='#e8e6dd';g.fillRect(62,10,4,84);                        // mullion tengah
    g.fillStyle='#2b3a42';g.fillRect(8,10,112,3);g.fillRect(8,91,112,3);
    g.fillStyle='#f1efe6';g.fillRect(0,94,128,6);                        // lis lantai
    g.fillStyle='#b9b6aa';g.fillRect(0,100,128,2);
    const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;
  }
  const facadeTex=facadeTexture();
  const facadeEmi=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,128,128);g.fillStyle='#ffcf7a';g.fillRect(8,10,112,84);g.fillStyle='#000';g.fillRect(62,10,4,84);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;return t})();
  const tall=new Map();                                    // tint -> {g,uv}
  const tallBk=tint=>{let t=tall.get(tint);if(!t){t={g:mk(false),uv:[]};tall.set(tint,t)}return t};
  function tallBuilding(pts,h,tint){
    const t=tallBk(tint),levels=Math.max(1,Math.round(h/LV));
    wallQuads(pts,0,h,(a,b,c,d,u0,u1)=>{
      const s0=u0/3.0,s1=u1/3.0;
      emit(t.g,a,b,c);t.uv.push(s0,0,s1,0,s1,levels);
      emit(t.g,a,c,d);t.uv.push(s0,0,s1,levels,s0,levels);
    });
    cap(bk(0x8d8f8a),pts,h);
    const n=pts.length/2;
    if(h>25){
      const rim=bk(0xe6e2d6);
      if(n<=8){for(let i=0;i<n;i++)box(rim,pts[2*i],h/2,pts[2*i+1],1.1,h,1.1)}   // tiang sudut
      for(let i=0;i<n;i++){const j=(i+1)%n,dx=pts[2*j]-pts[2*i],dz=pts[2*j+1]-pts[2*i+1],l=Math.hypot(dx,dz);if(l<2)continue;
        box(rim,(pts[2*i]+pts[2*j])/2,h+.5,(pts[2*i+1]+pts[2*j+1])/2,l,1.0,.5,Math.atan2(-dz,dx))}
    }
  }
  // jarak ke jalan terdekat, untuk menentukan sisi depan dan gaya ruko
  const roadSegs=[];for(const r of roads)if(r.c==='p'||r.c==='t'||r.c==='r')for(let i=0;i+3<r.p.length;i+=2)roadSegs.push([r.p[i],r.p[i+1],r.p[i+2],r.p[i+3],r.w,r.c]);
  function nearRoad(x,z){let best=1e9,bx=0,bz=0,bc='';for(const [ax,az,cx,cz,w,c] of roadSegs){
    const dx=cx-ax,dz=cz-az,l2=dx*dx+dz*dz;let t=l2?((x-ax)*dx+(z-az)*dz)/l2:0;t=t<0?0:t>1?1:t;
    const px=ax+t*dx,pz=az+t*dz,d=Math.hypot(x-px,z-pz)-w/2;if(d<best){best=d;bx=px;bz=pz;bc=c}}
    return {d:best,x:bx,z:bz,c:bc}}

  // ---------- detail fasad: plint, lis lantai, jendela berbingkai, pintu, kanopi, balkon ----------
  const GLASS=0x30505c,FRAME=0xf0eee5,PLINTH=0x85806f,BAND=0xd2cbbb;
  function detailWalls(pts,levels,wc,b){
    const n=pts.length/2,E=[];let door=-1,bd=1e9;
    for(let i=0;i<n;i++){
      const j=(i+1)%n,ax=pts[2*i],az=pts[2*i+1],bx=pts[2*j],bz=pts[2*j+1],l=Math.hypot(bx-ax,bz-az);
      if(l<1.8){E.push(null);continue}
      const ux=(bx-ax)/l,uz=(bz-az)/l;let nx=-uz,nz=ux;const mx=(ax+bx)/2,mz=(az+bz)/2;
      if(pip(mx+nx*.4,mz+nz*.4,pts)){nx=-nx;nz=-nz}
      E.push({ax,az,ux,uz,nx,nz,l,yaw:Math.atan2(-uz,ux)});
      if(l>=3){const d=Math.hypot(mx-b.road.x,mz-b.road.z);if(d<bd){bd=d;door=i}}
    }
    const sc=pick(shutters),shut=!b.ruko&&rnd()<.4,tone=rnd()<.5?FRAME:0xe4dccb;
    const Bx=(c,e,s,y,o,w,h,d)=>box(bk(c),e.ax+e.ux*s+e.nx*o,y,e.az+e.uz*s+e.nz*o,w,h,d,e.yaw);
    for(let i=0;i<n;i++){
      const e=E[i];if(!e)continue;
      Bx(PLINTH,e,e.l/2,.15,.05,e.l,.6,.1);
      for(let f=1;f<levels;f++)Bx(BAND,e,e.l/2,f*LV-.15,.06,e.l,.2,.12);
      const nb=Math.floor((e.l-1)/3.1);
      for(let k=0;k<nb;k++){
        const s=(k+.5)*e.l/nb;
        for(let f=0;f<levels;f++){
          if(i===door&&f===0&&(b.ruko||Math.abs(s-e.l/2)<1.7))continue;
          const y=f*LV+1.35;
          Bx(tone,e,s,y,.05,1.3,1.5,.1);
          Bx(GLASS,e,s,y,.08,1.04,1.24,.16);
          Bx(tone,e,s,y,.17,.05,1.24,.08);
          Bx(tone,e,s,y+.15,.17,1.04,.05,.08);
          Bx(tone,e,s,y-.8,.12,1.6,.09,.26);
          if(shut){Bx(sc,e,s-.82,y,.1,.4,1.5,.07);Bx(sc,e,s+.82,y,.1,.4,1.5,.07)}
        }
      }
      if(i===door){
        const s=e.l/2;
        if(b.ruko){
          Bx(0x5d6a6e,e,s,1.1,.08,Math.min(e.l*.7,6),2.3,.1);
          for(let q=-2;q<=2;q++)Bx(0x4a5558,e,s+q*Math.min(e.l*.7,6)/5,1.1,.14,.04,2.3,.06);
          Bx(sc,e,s,2.55,.3,Math.min(e.l*.85,7),.5,.6);
          for(let f=1;f<levels;f++){Bx(0xd6cfbf,e,s,f*LV-.1,.55,Math.min(e.l*.85,7),.14,1.1);Bx(0x59666a,e,s,f*LV+.45,1.05,Math.min(e.l*.85,7),.9,.05)}
        }else{
          Bx(0x58442f,e,s,.95,.08,1.05,2.1,.12);Bx(tone,e,s,1.0,.04,1.35,2.3,.1);
          Bx(0x9c9488,e,s,2.4,.5,1.9,.12,1.0);Bx(0xb0aa9c,e,s,-.05,.55,1.7,.2,.7);
        }
      }
    }
  }
  const plotColor=0x9a9486;
  const bPlans=[];
  for(const [kind,lv,name,pts] of D.bld){
    let mx=0,mz=0;for(let i=0;i<pts.length;i+=2){mx+=pts[i];mz+=pts[i+1]}mx/=pts.length/2;mz/=pts.length/2;
    if(Math.hypot(mx,mz)<PL+2)continue;   // jangan menutup taman pusat
    const R=minRect(pts),area=Math.abs(polyArea(pts)),rectness=area/(4*R.a*R.b);
    const road=nearRoad(R.cx,R.cz);
    let levels=lv,style='pitched',isRuko=false;
    if(!levels){
      const minDim=2*R.b;
      if(kind===1)levels=2;
      else if(area<40)levels=1;
      else if(area<120)levels=rnd()<.5?1:2;
      else if(area<400)levels=rnd()<.6?2:rnd()<.5?3:1;
      else levels=3;
      if(road.d<18&&minDim<=8.5&&area>50&&area<400&&rnd()<.65){levels=2+Math.floor(rnd()*2);isRuko=true}
    }
    if(levels>=3||area>=350||rectness<.72||kind>=1||isRuko)style='flat';
    bPlans.push({kind,levels,name,pts,R,area,rectness,road,style,ruko:isRuko});
  }
  // ---------- gedung kampus berpagar di kiri-kanan Jl. Raya ITS (sisi luar kedua jalur) ----------
  for(const b of bPlans)paintPoly(b.pts,1.4);
  const HAVE=typeof MODEL_B64!=='undefined'&&typeof GLTFLoader!=='undefined',lampSpots=[],poleSpots=[],plantSpots=[],busSpots=[],tankSpots=[],carSpots=[],palmSpots=[],treeSpots=[],hydSpots=[],hedgeSpots=[],fbSpots=[],signPts=[],rbSpots=[],kitSpots={pwa:[],pry:[],pco:[]},galleryS=[],clumpSpots=[];
  const shrubPal=[0x6a7838,0x70804a,0x686e42,0x718950,0x6d824e,0x778855,0x70804a,0x9ca959,0x76505a,0x816859];
  const addRb=(x,z,w,h,d,y)=>rbSpots.push({x,y:(y===undefined?hAt(x,z):y)+.07,z,w,h,d,rot:rnd()*6.28,c:pick([0x6a7838,0x6a7838,0x9ca959,0x76505a,0x785160])});   // semak gaya bundaran (tetap bentuk rumpun)
  const addClump=(x,z,w,h,d,y)=>clumpSpots.push({x,y:(y===undefined?hAt(x,z):y)+.07,z,w,h,d,rot:rnd()*6.28,c:pick(shrubPal)});
  const campusC=[0xe8e6de,0xe8e6de,0xd2d0c6,0xdacdb2,0xb0584e,0xc9c2b0],itsFront=[];
  if(HAVE&&MODEL_B64.sains){                        // gedung kampus (model GLB) di kiri dan kanan jalan ke ITS
    const usedC=[];
    for(const [dist,wantLeft] of [[100,true],[235,true],[165,false]]){
      let best=null;
      for(const r of roads){
        if(!/ITS/.test(r.name||'')||r.c!=='p')continue;
        for(const p of sampleLine(r.p,1)){
          const d=Math.hypot(p.x,p.z);if(d<PL+dist-85||d>PL+dist+85)continue;
          const away=(p.x*p.tx+p.z*p.tz)>0?1:-1,fx=p.tx*away,fz=p.tz*away,lx=fz,lz=-fx;            // kiri arah ke ITS
          for(const sd of [-1,1]){
            const nx=-p.tz*sd,nz=p.tx*sd,dot=nx*lx+nz*lz;if(wantLeft?dot<.9:dot>-.9)continue;
            const dep=36,len=49,off=r.w/2+8+dep/2,cx=p.x+nx*off,cz=p.z+nz*off,pts=[];
            if(usedC.some(u=>Math.hypot(u[0]-cx,u[1]-cz)<70))continue;
            if(nearRoad(p.x+nx*(r.w/2+9),p.z+nz*(r.w/2+9)).d<6)continue;                               // sisi dalam
            for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]])pts.push(cx+p.tx*u*len/2+nx*v*dep/2,cz+p.tz*u*len/2+nz*v*dep/2);
            let ok=true;for(const u of [-.5,-.25,0,.25,.5])for(const v of [-.5,-.25,0,.25,.5]){const qx=cx+p.tx*u*len+nx*v*dep,qz=cz+p.tz*u*len+nz*v*dep;if(occAt(qx,qz)&(BLD|WAT|PLZ|ROAD)||hAt(qx,qz)<-.2)ok=false}
            if(ok&&(!best||Math.abs(d-(PL+dist))<best.e))best={e:Math.abs(d-(PL+dist)),cx,cz,pts,rot:Math.atan2(-nx,-nz)};
          }
        }
      }
      if(best){paintPoly(best.pts,3);usedC.push([best.cx,best.cz]);galleryS.push({x:best.cx,y:hAt(best.cx,best.cz),z:best.cz,rot:best.rot});(root.userData.kampus=root.userData.kampus||[]).push([Math.round(best.cx),Math.round(best.cz)])}
    }
  }
  for(const r of roads){
    if(!/ITS/.test(r.name||'')||r.c!=='p')continue;
    const S=sampleLine(r.p,1);
    for(const side of [-1,1]){
      let i=6;
      while(i<S.length-40){
        const len=14+Math.floor(rnd()*16),dep=12+Math.floor(rnd()*8),j=i+len;if(j>=S.length)break;
        const p0=S[i],p1=S[j],pm=S[i+(len>>1)];
        if(Math.hypot(pm.x,pm.z)>330||Math.hypot(pm.x,pm.z)<PL+25||Math.abs(p0.tx*p1.tz-p0.tz*p1.tx)>.1){i+=len;continue}
        const nx=-pm.tz*side,nz=pm.tx*side,offF=r.w/2+7;
        const at=(u,v)=>[pm.x+pm.tx*u+nx*v,pm.z+pm.tz*u+nz*v];
        let ok=true;
        const o0=at(0,r.w/2+9);if(nearRoad(o0[0],o0[1]).d<7)ok=false;   // sisi dalam (arah median) dilewati
        for(const u of [-.5,-.25,0,.25,.5])for(const v of [r.w/2+3.5,offF,offF+dep/2,offF+dep]){
          const q=at(u*len,v);if(occAt(q[0],q[1])||hAt(q[0],q[1])<-.2)ok=false}
        if(!ok){i+=5;continue}
        const pts=[...at(-len/2,offF),...at(len/2,offF),...at(len/2,offF+dep),...at(-len/2,offF+dep)];
        const R=minRect(pts),lv=2+Math.floor(rnd()*3),ruko=rnd()<.18;
        paintPoly(pts,2.5);
        bPlans.push({kind:0,levels:ruko?3:lv,name:'',pts,R,area:len*dep,rectness:1,road:{d:7,x:pm.x,z:pm.z,c:'p'},style:'flat',ruko,wc:ruko?pick(wallColors):pick(campusC)});
        i=j+(rnd()<.5?Math.floor(4+rnd()*8):0);
      }
    }
  }
  // ---------- rumah pengisi di lahan kosong (sisi Mulyosari dan sekitarnya) ----------
  {
    let nF=0;
    for(let gz=40;gz<L-14&&nF<420;gz+=11)for(let gx=-L+14;gx<L-14&&nF<420;gx+=13){
      const cx=gx+(rnd()-.5)*5,cz=gz+(rnd()-.5)*5;
      if(Math.hypot(cx,cz)<PL+70)continue;
      const nr=nearRoad(cx,cz);if(nr.d<7||nr.d>75||rnd()<(nr.d>44?.45:.12))continue;
      const lv=rnd()<.6?1:2,A=3.8+rnd()*2.6,B=3.4+rnd()*2.2;
      let ux=nr.x-cx,uz=nr.z-cz;const l=Math.hypot(ux,uz)||1;ux/=l;uz/=l;const vx=-uz,vz=ux;
      const pts=[];for(const [s,t] of [[-A,-B],[A,-B],[A,B],[-A,B]])pts.push(cx+ux*s+vx*t,cz+uz*s+vz*t);
      let ok=true;
      for(let i=-2;i<=2&&ok;i++)for(let j=-2;j<=2&&ok;j++){const x=cx+ux*i*(A+3)/2+vx*j*(B+3)/2,z=cz+uz*i*(A+3)/2+vz*j*(B+3)/2;
        if(occAt(x,z)||hAt(x,z)<-.2||Math.abs(x)>L-10||Math.abs(z)>L-10)ok=false}
      if(!ok)continue;
      const R=minRect(pts);paintPoly(pts,2.2);nF++;
      bPlans.push({kind:0,levels:lv,name:'',pts,R,area:4*A*B,rectness:1,road:nr,style:'pitched',ruko:false});
    }
    root.userData.rumahPengisi=nF;
  }
  for(const b of bPlans){
    const {kind,levels,name,pts,R,area,rectness,road,style}=b;
    paintPoly(pts,1.4);
    const h=levels*LV;
    if(kind===3||levels>=5||(kind===4&&levels>=3&&area>500)||kind===2){
      const tint=kind===3?0xc9ab8c:kind===2?0xe6dfcf:0xd9d8cf;
      tallBuilding(pts,levels>=30?levels*3.1:h,tint);
      if(kind===3){const top=levels*3.1;box(bk(0x6e7370),R.cx,top+1.6,R.cz,R.a*1.1,3.2,R.b*1.1,Math.atan2(-R.uz,R.ux));
        box(bk(0x9b9d98),R.cx,top+5.5,R.cz,.35,5,.35)}
      continue;
    }
    const wc=b.wc||pick(wallColors);
    wallQuads(pts,-.15,h-.15,(a,bb,c,d)=>{emit(bk(wc),a,bb,c);emit(bk(wc),a,c,d)});
    const yaw=Math.atan2(-R.uz,R.ux);
    if(rectness>.72&&area<700){
      const pw=2*R.a+5,pd=2*R.b+5;let ok=true;
      for(const [sa,sb] of [[1,1],[1,-1],[-1,1],[-1,-1]])if(hAt(R.cx+R.ux*pw/2*sa+R.vx*pd/2*sb,R.cz+R.uz*pw/2*sa+R.vz*pd/2*sb)<-.4)ok=false;
      if(ok)box(bk(plotColor),R.cx,-.175,R.cz,pw,.05,pd,yaw);
    }
    const rooftop=h-.15;
    if(style==='pitched'&&rectness>=.72){
      const rc=pick(roofColors),ov=.4,a=R.a+ov,bb=R.b+ov,rl=Math.max(a-bb*.95,.3),rise=Math.min(2.5,bb*.55+.3);
      const P=(s,t,hh)=>[R.cx+R.ux*s+R.vx*t,rooftop+hh,R.cz+R.uz*s+R.vz*t],o=[R.cx,rooftop-1,R.cz],g=bk(rc);
      if(rnd()<.35){ // pelana: bubungan sepanjang sumbu panjang
        const c1=P(-a,-bb,0),c2=P(a,-bb,0),c3=P(a,bb,0),c4=P(-a,bb,0),r1=P(-a,0,rise),r2=P(a,0,rise);
        quadOut(g,c1,c2,r2,r1,o);quadOut(g,c3,c4,r1,r2,o);
        emitOut(bk(wc),c2,c3,r2,o);emitOut(bk(wc),c4,c1,r1,o);{const q=P(0,0,rise+.06);box(bk(0x7c4533),q[0],q[1],q[2],2*a,.22,.34,yaw)}
      }else{
        const c1=P(-a,-bb,0),c2=P(a,-bb,0),c3=P(a,bb,0),c4=P(-a,bb,0),r1=P(-rl,0,rise),r2=P(rl,0,rise);
        quadOut(g,c1,c2,r2,r1,o);quadOut(g,c3,c4,r1,r2,o);emitOut(g,c2,c3,r2,o);emitOut(g,c4,c1,r1,o);{const q=P(0,0,rise+.06);box(bk(0x7c4533),q[0],q[1],q[2],2*rl,.22,.34,yaw)}
      }
    }else{
      cap(bk(0xa8a699),pts,rooftop+.02);
      const n=pts.length/2;
      for(let i=0;i<n;i++){const j=(i+1)%n,dx=pts[2*j]-pts[2*i],dz=pts[2*j+1]-pts[2*i+1],l=Math.hypot(dx,dz);if(l<.3)continue;
        box(bk(wc),(pts[2*i]+pts[2*j])/2,rooftop+.28,(pts[2*i+1]+pts[2*j+1])/2,l,.55,.2,Math.atan2(-dz,dx));box(bk(0xece9de),(pts[2*i]+pts[2*j])/2,rooftop+.6,(pts[2*i+1]+pts[2*j+1])/2,l,.08,.34,Math.atan2(-dz,dx))}
      if(rectness>.72&&area<400&&levels>=2)box(bk(0x3a6ea5),R.cx+R.ux*R.a*.4,rooftop+1.1,R.cz+R.uz*R.a*.4,1.5,1.4,1.5,yaw);
      if(kind===1){ // masjid: kubah dan menara
        const dome=mk(true),r=Math.min(R.a,R.b)*.42;setCol(dome,0x7b9b92);
        const ico=new T.IcosahedronGeometry(1,2),pa=ico.attributes.position;
        for(let i=0;i<pa.count;i+=3){const v=[0,1,2].map(k=>{const x=pa.getX(i+k),y=pa.getY(i+k),z=pa.getZ(i+k);return [R.cx+x*r,rooftop+.6+Math.max(0,y)*r*1.05,R.cz+z*r]});emitOut(dome,v[0],v[1],v[2],[R.cx,rooftop,R.cz])}
        const dm=new T.Mesh(toGeo(dome),new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.5,metalness:.15,side:T.DoubleSide}));dm.castShadow=true;dm.receiveShadow=true;extras.add(dm);
        box(bk(0xe8e4d6),R.cx+R.ux*(R.a-1.5)+R.vx*(R.b-1.5),rooftop+10,R.cz+R.uz*(R.a-1.5)+R.vz*(R.b-1.5),1.8,20,1.8,yaw);
        box(bk(0x7b9b92),R.cx+R.ux*(R.a-1.5)+R.vx*(R.b-1.5),rooftop+21.2,R.cz+R.uz*(R.a-1.5)+R.vz*(R.b-1.5),2.3,2.4,2.3,yaw);
      }
    }
    if(area>=9)detailWalls(pts,levels,wc,b);
  }
  // ---------- tugu "ITS" memakai lambang resmi (aset ITS yang sama dengan lambang di gerbang bundaran) ----------
  const crestTex=(()=>{const c=document.createElement('canvas');c.width=c.height=512;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
    if(typeof crestImage!=='undefined'){const im=new Image();im.onload=()=>{c.getContext('2d').drawImage(im,0,0,512,512);t.needsUpdate=true};im.src=crestImage}return t})();
  const letterGeo=(()=>{                                   // huruf ITS yang sama dengan huruf biru di taman bundaran (outlines.ITS)
    const path=new T.ShapePath();for(const ring of outlines['ITS']){path.moveTo(...ring[0]);for(const xy of ring.slice(1))path.lineTo(...xy)}
    const g=new T.ExtrudeGeometry(path.toShapes(false),{depth:.1,bevelEnabled:false});g.computeBoundingBox();
    const bb=g.boundingBox,k=1.7/(bb.max.x-bb.min.x);g.translate(-(bb.max.x+bb.min.x)/2,-bb.min.y,0);g.scale(k,k,1);g.computeVertexNormals();return g})();
  const letterMat=new T.MeshStandardMaterial({color:0x163d83,roughness:.6});
  function crestSign(x,z,rotY,y0){
    if(y0===undefined)y0=hAt(x,z);
    const grp=new T.Group();grp.position.set(x,y0,z);grp.rotation.y=rotY;
    const stone=new T.MeshStandardMaterial({color:0xcdbb98,roughness:.92});
    const base=new T.Mesh(new T.BoxGeometry(2.2,1.0,.8),stone);base.position.y=.5;grp.add(base);
    const cap=new T.Mesh(new T.BoxGeometry(2.4,.12,.95),new T.MeshStandardMaterial({color:0xaaa08a,roughness:.9}));cap.position.y=1.06;grp.add(cap);
    const post=new T.Mesh(new T.BoxGeometry(.28,.9,.28),new T.MeshStandardMaterial({color:0x8e918f,roughness:.7}));post.position.y=1.6;grp.add(post);
    const cm=new T.MeshStandardMaterial({map:crestTex,alphaTest:.4,roughness:.55,side:T.DoubleSide});
    for(const sd of [1,-1]){const L=new T.Mesh(letterGeo,letterMat);L.position.set(0,.2,sd*.4);if(sd<0)L.rotation.y=Math.PI;grp.add(L)}
    const crest=new T.Mesh(new T.PlaneGeometry(1.6,1.6),cm);crest.position.y=2.75;grp.add(crest);
    grp.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true}});extras.add(grp);return grp;
  }
  // ---------- gerbang masuk Pakuwon City: dinding papan nama, tugu baji ber-"iTS", dan siluet menara ----------
  // Posisi dinding: jalur kosong antara Jl. Kejawan Putih Tambak (sisi utara) dan kanal, di kiri mulut jalan ke timur.
  // Letak menara adalah perkiraan dari arah pandang foto Street View; OSM tidak mencatatnya.
  {
    const WX=-45,WZ=32.6,TH=.178,co=Math.cos(TH),si=Math.sin(TH),WL=26;
    const wl=(lx,ly,lz)=>[WX+co*lx+si*lz,ly,WZ-si*lx+co*lz];
    const wb=(c,lx,ly,lz,w,h,d)=>{const q=wl(lx,ly,lz);box(bk(c),q[0],q[1],q[2],w,h,d,TH)};
    const rect=(cx,cz,w,d,yaw,m)=>{const c=Math.cos(yaw),n=Math.sin(yaw),r=[];for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const lx=a*w/2,lz=b*d/2;r.push(cx+c*lx+n*lz,cz-n*lx+c*lz)}return r};
    const y0=hAt(WX,WZ);
    // dinding batu abu-abu bersirip vertikal
    wb(0x6b7075,0,y0+3.2,0,WL,6.4,1.2);
    for(let i=0;i<10;i++)wb(i%2?0x7a8085:0x868b90,-11.7+i*2.6,y0+3.4,-.85,1.1,6.8,.5);
    wb(0x4d5157,0,y0+6.55,-.2,WL+.3,.3,1.7);
    wb(0x585d62,0,y0+.5,-.7,WL,1,.5);
    // pagar tanaman di depan dinding
    deferred.push(()=>{const hg=mk(true);for(let i=0;i<14;i++){const lx=-12.4+i*1.9,q=wl(lx,y0+.5,-3.2+(rnd()-.5)*.5);blob(hg,q[0],q[1],q[2],1.2,.6+rnd()*.25,.8,[0x4d8a3a,0x5a9a44,0x3f7a35][i%3],.1)}
      addMesh(extras,toGeo(hg),new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.92,side:T.DoubleSide}),false)});
    paintPoly(rect(WX,WZ,WL+12,26,TH),2.5);
    const cv=document.createElement('canvas');cv.width=1400;cv.height=190;const g2=cv.getContext('2d');
    let fs=150;g2.font=`bold ${fs}px Georgia, "Times New Roman", serif`;g2.textBaseline='middle';
    {const tw=g2.measureText('PAKUWON CITY MALL').width;if(tw>1320){fs=Math.floor(fs*1320/tw);g2.font=`bold ${fs}px Georgia, "Times New Roman", serif`}}
    const w1=g2.measureText('PAKUWON CITY ').width,w2=g2.measureText('MALL').width,x0=(1400-w1-w2)/2;
    g2.fillStyle='#c42b3a';g2.fillText('PAKUWON CITY ',x0,100);g2.fillStyle='#2a56a8';g2.fillText('MALL',x0+w1,100);
    const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
    const sign=new T.Mesh(new T.PlaneGeometry(21.5,2.9),new T.MeshStandardMaterial({map:tex,transparent:true,alphaTest:.15,roughness:.7,side:T.DoubleSide}));
    {const q=wl(0,y0+2.8,-1.2);sign.position.set(q[0],q[1],q[2]);sign.rotation.y=TH+Math.PI;extras.add(sign)}
    // tugu baji berbahan batu krem dan blok putih dengan huruf iTS biru
    const wedgeShape=new T.Shape();wedgeShape.moveTo(0,0);wedgeShape.lineTo(6.2,0);wedgeShape.lineTo(0,9.6);wedgeShape.lineTo(0,0);
    const wedge=new T.Mesh(new T.ExtrudeGeometry(wedgeShape,{depth:1.4,bevelEnabled:false}),new T.MeshStandardMaterial({color:0xcbb48e,roughness:.92}));
    wedge.geometry.translate(-3.1,0,-.7);{const q=wl(16.9,y0,-.6);wedge.position.set(q[0],q[1],q[2]);wedge.rotation.y=TH;wedge.castShadow=wedge.receiveShadow=true;extras.add(wedge)}
    {const q=wl(21.4,y0,-.4);crestSign(q[0],q[2],TH,y0)}
    paintPoly(rect(WX+co*18,WZ-si*18,14,10,TH),3);
    // menara-menara latar
    const towerAt=(cx,cz,w,d,yaw,h,tint,crown=true)=>{
      const pts=rect(cx,cz,w,d,yaw);paintPoly(pts,1);tallBuilding(pts,h,tint);
      if(crown){box(bk(0x6e7370),cx,h+1.4,cz,w*.55,2.8,d*.55,yaw);box(bk(0x9b9d98),cx,h+4.5,cz,.3,4.4,.3)}
    };
    towerAt(-414,-6,27,18,.1,68,0x6c7b8c,false);                             // dua menara Pakuwon di kejauhan (siluet, tidak menjulang)
    towerAt(-428,22,21,16,.12,62,0x7f7468,false);
  }
  for(const [hex,g] of buckets){
    if(!g.p.length)continue;
    const m=addMesh(bank,toGeo(g),new T.MeshStandardMaterial({color:hex,roughness:hex===GLASS?.18:.9,metalness:hex===GLASS?.35:0,side:T.DoubleSide}));m.castShadow=true;
    g.p=[];g.n=[];
  }
  for(const [tint,t] of tall){
    const m=addMesh(extras,toGeo(t.g,t.uv),new T.MeshStandardMaterial({color:tint,map:facadeTex,roughness:.6,metalness:.12,side:T.DoubleSide}));m.castShadow=true;
  }


  // ---------- pohon (instancing) ----------
  const blobIco=new T.IcosahedronGeometry(1,1),bp=blobIco.attributes.position;
  let crownC=null;                                         // pusat tajuk: normal dicampur agar tajuk terlihat bulat dan lembut
  function blob(g,cx,cy,cz,rx,ry,rz,hex,jit=.18){
    setCol(g,hex);const ph=rnd()*7;
    for(let i=0;i<bp.count;i++){
      const x=bp.getX(i),y=bp.getY(i),z=bp.getZ(i),k=1+jit*Math.sin(5*x+ph+3*z)*Math.cos(4*y-2*z+ph);
      g.p.push(cx+x*rx*k,cy+y*ry*k,cz+z*rz*k);
      let nx=x/rx,ny=y/ry,nz=z/rz;const l0=Math.hypot(nx,ny,nz)||1;nx/=l0;ny/=l0;nz/=l0;
      if(crownC){const ox=cx+x*rx-crownC[0],oy=cy+y*ry-crownC[1],oz=cz+z*rz-crownC[2],ol=Math.hypot(ox,oy,oz)||1;nx=nx*.35+ox/ol*.65;ny=ny*.35+oy/ol*.65;nz=nz*.35+oz/ol*.65}
      const l=Math.hypot(nx,ny,nz)||1;g.n.push(nx/l,ny/l,nz/l);
      const b=.78+.26*(y*.5+.5)+.16*Math.sin(9*x+4*z+ph)*Math.cos(7*y-3*z);g.c.push(g.col[0]*b,g.col[1]*b,g.col[2]*b);
    }
  }
  function trunk(g,x,z,r0,r1,h,hex,lean=0){
    setCol(g,hex);const seg=6,o=[x,h/2,z];
    for(let i=0;i<seg;i++){
      const a0=i*2*Math.PI/seg,a1=(i+1)*2*Math.PI/seg;
      const P=(a,r,y,l)=>[x+Math.cos(a)*r+lean*l,y,z+Math.sin(a)*r];
      const A=P(a0,r0,0,0),B=P(a1,r0,0,0),C=P(a1,r1,h,1),D2=P(a0,r1,h,1);
      quadOut(g,A,B,C,D2,[x+lean*.5,h/2,z]);
    }
  }
  const treeGeo={};
  { // palem: batang ramping dan mahkota pelepah melengkung
    const g=mk(true),h=8.5,lean=.7;trunk(g,0,0,.24,.14,h,0x8a7d66,lean);
    const greens=[0x5d8a3a,0x6b9a45,0x4f7a34];
    for(let f=0;f<12;f++){
      const a=f*2.4+rnd()*.3,len=3.4+rnd()*.9,ca=Math.cos(a),sa=Math.sin(a);setCol(g,greens[f%3]);
      const P=(t,side)=>{const w=side*.34*Math.sin(Math.PI*Math.min(1,t*1.05))*(1-t*.5);
        return [lean+ca*len*t-sa*w,h+.5*Math.sin(Math.PI*t*.8)-1.9*t*t+.15,sa*len*t+ca*w]};
      for(let n=0;n<6;n++){const t=n/6,u=(n+1)/6;
        emit(g,P(t,-1),P(t,1),P(u,1));emit(g,P(t,-1),P(u,1),P(u,-1))}
    }
    treeGeo.palm=g;
  }
  { // pohon peneduh: batang tinggi, tajuk oval tersusun dari banyak gumpalan kecil
    const g=mk(true);trunk(g,0,0,.3,.18,6.4,0x7a6c58,0);crownC=[0,9.7,0];
    const gs=[0x3c6234,0x486f3b,0x557b43,0x62874d,0x35552f];
    for(let i=0;i<30;i++){
      const a=rnd()*6.28,r=Math.sqrt(rnd()),y=6.4+rnd()*6.2,k=Math.max(.2,1-Math.abs(y-9.7)/5.6);
      blob(g,Math.cos(a)*r*3.4*k,y,Math.sin(a)*r*3.4*k,.85+rnd()*.5,.75+rnd()*.45,.85+rnd()*.5,gs[Math.floor(rnd()*5)],.16);
    }
    crownC=null;treeGeo.shade=g;
  }
  { // trembesi: tajuk melebar seperti payung, batang tinggi
    const g=mk(true);trunk(g,0,0,.42,.26,7,0x7a6c58,0);crownC=[0,8.2,0];
    const gs=[0x4f7742,0x5d8449,0x456c3a,0x3b6037];
    for(let i=0;i<24;i++){const a=i*.9+rnd()*.5,r=i?1.2+rnd()*4.4:0;blob(g,Math.cos(a)*r,8.7+rnd()*1.6-r*.1,Math.sin(a)*r,1.3+rnd()*.7,.75+rnd()*.3,1.3+rnd()*.7,gs[i%4],.16)}
    crownC=null;treeGeo.umbrella=g;
  }
  { // pisang
    const g=mk(true),h=3.4;trunk(g,0,0,.22,.17,h,0x8aa05a,.2);
    const cols=[0x6d8f3f,0x7ea04b,0x5c8039];
    for(let j=0;j<8;j++){
      const a=j*.8+rnd()*.4,L2=2.8+rnd()*1.2,ca=Math.cos(a),sa=Math.sin(a);setCol(g,cols[j%3]);
      const P=(t,s)=>{const w=s*.5*Math.sin(Math.PI*t);return [.2+ca*L2*t-sa*w,h+1.1*Math.sin(Math.PI*Math.min(t*1.3,1)*.8)-1.7*t*t,sa*L2*t+ca*w]};
      for(let n=0;n<4;n++){const t=n/4,u=(n+1)/4;emit(g,P(t,-1),P(t,1),P(u,1));emit(g,P(t,-1),P(u,1),P(u,-1))}
    }
    treeGeo.banana=g;
  }
  { // semak pangkas
    const g=mk(true);blob(g,0,.55,0,1.1,.75,1.1,0x4c7a3d,.12);blob(g,.7,.45,.2,.7,.5,.7,0x5e8a47,.12);treeGeo.shrub=g;
  }
  const inst={};for(const k in treeGeo)inst[k]=[];
  const treeGrid=new Map(),gk=(x,z)=>Math.floor(x/4)+','+Math.floor(z/4);
  function freeSpot(x,z,r=3.4){
    if(Math.abs(x)>L-4||Math.abs(z)>L-4)return false;
    const gx=Math.floor(x/4),gz=Math.floor(z/4);
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const c=treeGrid.get((gx+i)+','+(gz+j));if(c)for(const [a,b,rr] of c)if(Math.hypot(a-x,b-z)<Math.max(r,rr))return false}
    return true;
  }
  function plant(type,x,z,s=1,ignoreRoad=false){
    const o=occAt(x,z);
    if(o&(BLD|WAT|PLZ)||(!ignoreRoad&&(o&ROAD))||o===255)return false;
    const rad=type==='umbrella'?5.5:type==='shade'?4:type==='shrub'?1.1:type==='banana'?1.6:1.9;
    if(!freeSpot(x,z,rad*s))return false;
    const k=gk(x,z);if(!treeGrid.has(k))treeGrid.set(k,[]);treeGrid.get(k).push([x,z,rad*s]);
    inst[type].push([x,hAt(x,z)+.03,z,s*(.85+rnd()*.4),rnd()*6.28,.88+rnd()*.24]);return true;
  }
  const typeFor=c=>{const r=rnd();return c==='p'||c==='t'?(r<.45?'palm':r<.9?'shade':'umbrella'):(r<.55?'shade':r<.88?'palm':'umbrella')};
  // ---------- trotoar, kerb, pagar dan semak pangkas di sisi luar jalan besar ----------
  {
    const brick=0xb9a798,kerbLt=0xbdb9ac,fenceC=0xe4e1d6,barC=0x2e3b3a,hedges=[0x4a7a38,0x3f6e32,0x56853d,0x7a4254,0x8d9a43];
    for(const r of roads){
      if(r.c!=='p'&&r.c!=='t')continue;
      const its=/ITS/.test(r.name||''),S=sampleLine(r.p,3);
      for(const side of [-1,1]){
        let run=0,chunk=0,type=0;
        for(let k=0;k+1<S.length;k++){
          const a=S[k],b=S[k+1],l=Math.hypot(b.x-a.x,b.z-a.z);
          const nx=-a.tz*side,nz=a.tx*side,mx=(a.x+b.x)/2,mz=(a.z+b.z)/2,yaw=Math.atan2(-(b.z-a.z),b.x-a.x);
          const ow=r.w/2+1.4,px=mx+nx*ow,pz=mz+nz*ow;
          if(Math.hypot(px,pz)<PL+3||occAt(px,pz)&(BLD|WAT|PLZ)||nearRoad(px,pz).d<1.2||nearRoad(mx+nx*(r.w/2+8),mz+nz*(r.w/2+8)).d<5.5&&r.c==='p'&&nearRoad(mx+nx*(r.w/2+8),mz+nz*(r.w/2+8)).c==='p'&&its){run+=l;continue}
          const y0=hAt(px,pz);if(y0<-.3){run+=l;continue}
          box(bk(brick),px,y0+.0,pz,l+.1,.24,2.2,yaw);                                // trotoar
          const kx=mx+nx*(r.w/2+.15),kz=mz+nz*(r.w/2+.15);
          box(bk(/ITS|Kejawan/.test(r.name||'')?((Math.floor(run/4.5)%2)?0xe3b93d:0x2b2b2b):kerbLt),kx,y0+.01,kz,l+.1,.26,.3,yaw);   // kerb hitam-kuning
          if(its){
            const fx=mx+nx*(r.w/2+2.9),fz=mz+nz*(r.w/2+2.9);
            if(occAt(fx,fz)&(BLD|WAT|PLZ)||nearRoad(fx,fz).d<1.5){run+=l;continue}
            if(run>=chunk){chunk=run+25+rnd()*30;type=Math.floor(rnd()*3)}
            if(type===0){box(bk(fenceC),fx,y0+1.05,fz,l+.1,2.1,.22,yaw);box(bk(0x9d9a8e),fx,y0+2.15,fz,l+.1,.12,.34,yaw);if(Math.floor((run+l)/6)!==Math.floor(run/6))box(bk(0xd3cfc2),fx,y0+1.3,fz,.5,2.6,.5,yaw)}
            else{
              box(bk(fenceC),fx,y0+.45,fz,l+.1,.9,.22,yaw);box(bk(barC),fx,y0+1.95,fz,l+.1,.05,.06,yaw);box(bk(barC),fx,y0+1.0,fz,l+.1,.05,.06,yaw);
              for(let q=0;q<3;q++){const t=(q+.5)/3-.5;box(bk(barC),fx+(b.x-a.x)*t,y0+1.5,fz+(b.z-a.z)*t,.05,1.1,.05,yaw)}
              if(type===2){for(const o of [-.5,.5])addClump(fx+nx*1.1+(b.x-a.x)*o*.5,fz+nz*1.1+(b.z-a.z)*o*.5,.8+rnd()*.3,.55+rnd()*.25,.7,y0)}   // semak kotak di belakang pagar
            }
          }
          run+=l;
        }
      }
    }
  }
  const roadSamples=roads.map(r=>({r,s:sampleLine(r.p,1.5)}));
  // tepi jalan
  for(const {r,s} of roadSamples){
    const isITS=/ITS/.test(r.name||''),step=isITS?6:r.c==='p'||r.c==='t'?9:13,pts=sampleLine(r.p,step,rnd()*step);
    for(const p of pts){
      for(const side of [-1,1]){
        if(rnd()>(isITS?.1:r.c==='p'||r.c==='t'?.2:.3))continue;
        const off=r.w/2+1.6+rnd()*1.2,x=p.x-p.tz*side*off,z=p.z+p.tx*side*off;
        const t=isITS?(rnd()<.7?'shade':rnd()<.6?'umbrella':'palm'):/Kejawan/.test(r.name||'')?'palm':typeFor(r.c);plant(t,x,z,t==='palm'?.8+rnd()*.3:.7+rnd()*.3);
      }
    }
  }
  // pembatas tengah antar dua jalur: semak dan palem, lampu jalan berlengan dua
  const medianSeen=new Set(),lampSeen=new Set(),lampPos=[],medBy=new Map(),medOf=new Map();
  const allSamples=[];for(const {r,s} of roadSamples)if(r.c==='p'||r.c==='t')s.forEach((p,i)=>allSamples.push({r,p,i}));
  const sgrid=new Map(),sk=(x,z)=>Math.floor(x/12)+','+Math.floor(z/12);
  for(const a of allSamples){const k=sk(a.p.x,a.p.z);if(!sgrid.has(k))sgrid.set(k,[]);sgrid.get(k).push(a)}
  root.userData.hAt=hAt;root.userData.occAt=occAt;
  root.userData.contoh={lampu:(lampSpots.filter(l=>{const d=Math.hypot(l.x,l.z);return d>45&&d<80})[0]||lampSpots[0]||null),tiang:(poleSpots.filter(l=>{const d=Math.hypot(l.x,l.z);return d>45&&d<90})[0]||poleSpots[0]||null)};
  const KJ=r=>/Kejawan|ITS/.test(r.name||'');
  {                                                         // median Jalan Kejawan Putih Tambak: pasangan jalur dihitung tepat (titik ke garis)
    const kj=roads.filter(r=>KJ(r)&&(r.c==='p'||r.c==='t'));
    const nearOn=(p,x,z)=>{let bd=1e9,bx=0,bz=0;for(let i=0;i+3<p.length;i+=2){const ax=p[i],az=p[i+1],dx=p[i+2]-ax,dz=p[i+3]-az,l2=dx*dx+dz*dz||1;let t=((x-ax)*dx+(z-az)*dz)/l2;t=Math.max(0,Math.min(1,t));const px=ax+dx*t,pz=az+dz*t,d=Math.hypot(x-px,z-pz);if(d<bd){bd=d;bx=px;bz=pz}}return [bd,bx,bz]};
    for(const r1 of kj)for(const r2 of kj){
      if(r1.id>=r2.id)continue;
      const S=sampleLine(r1.p,3);let idx=0;
      for(const q of S){
        idx++;const [d,bx,bz]=nearOn(r2.p,q.x,q.z),lim=(r1.w+r2.w)/2;
        if(d<lim+.6||d>lim+44)continue;
        const mx=(q.x+bx)/2,mz=(q.z+bz)/2;if(Math.hypot(mx,mz)<30||hAt(mx,mz)<-.5)continue;
        if(!medBy.has(r1))medBy.set(r1,[]);medBy.get(r1).push({i:idx,x:mx,z:mz,w:d-lim});
        if(!medOf.has(r2))medOf.set(r2,[]);medOf.get(r2).push({x:mx,z:mz});
      }
    }
  }
  for(const a of allSamples){
    const gx=Math.floor(a.p.x/12),gz=Math.floor(a.p.z/12);let best=null,bd=1e9;
    for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++)for(const b of sgrid.get((gx+i)+','+(gz+j))||[]){
      if(b.r===a.r)continue;const d=Math.hypot(a.p.x-b.p.x,a.p.z-b.p.z);
      if(d>(a.r.w+b.r.w)/2+.6&&d<(a.r.w+b.r.w)/2+(a.r.name&&a.r.name===b.r.name&&/Kejawan|ITS/.test(a.r.name)?44:9)&&d<bd){bd=d;best=b}
    }
    if(!best)continue;
    const mx=(a.p.x+best.p.x)/2,mz=(a.p.z+best.p.z)/2,key=Math.round(mx/2.4)+','+Math.round(mz/2.4);
    if(Math.hypot(mx,mz)<PL+3||(occAt(mx,mz)&(WAT|BLD)))continue;
    if(a.r.id<best.r.id&&!(KJ(a.r)&&KJ(best.r))){const mw=bd-(a.r.w+best.r.w)/2;if(!medBy.has(a.r))medBy.set(a.r,[]);medBy.get(a.r).push({i:a.i,x:mx,z:mz,w:mw});if(!medOf.has(best.r))medOf.set(best.r,[]);medOf.get(best.r).push({x:mx,z:mz})}
    if(!medianSeen.has(key)){medianSeen.add(key);
    }
    const lk=Math.round(mx/26)+','+Math.round(mz/26);
    if(!lampSeen.has(lk)){lampSeen.add(lk);lampPos.push({x:mx,z:mz,yaw:Math.atan2(a.p.tx,a.p.tz)})}
  }

  // ---------- pembatas tengah: jalur rumput bertepi kerb, palem berjajar ----------
  function ribbonVar(g,pts,ws,y){
    const n=pts.length/2,Ls=[],Rs=[];
    for(let i=0;i<n;i++){
      const a=Math.max(0,i-1),b=Math.min(n-1,i+1);let tx=pts[2*b]-pts[2*a],tz=pts[2*b+1]-pts[2*a+1];const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;
      const w=ws[i];Ls.push([pts[2*i]-tz*w/2,y,pts[2*i+1]+tx*w/2]);Rs.push([pts[2*i]+tz*w/2,y,pts[2*i+1]-tx*w/2]);
    }
    const up=(a,b,c)=>{const ny=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);return ny>=0?[a,b,c]:[a,c,b]};
    for(let i=0;i<n-1;i++)for(const t of [[Ls[i],Rs[i],Ls[i+1]],[Rs[i],Rs[i+1],Ls[i+1]]])emit(g,...up(...t));
  }
  const dbg=root.userData.dbg={pieces:0,tried:0,ok:0,skipw:0};
  {
    const grass=mk(false),kerbLight=mk(false),kerbBlack=mk(false),kerbYellow=mk(false),pieces=[];
    for(const [r,list] of medBy){
      list.sort((a,b)=>a.i-b.i);let cur=[];
      const flush=()=>{if(cur.length>=4)pieces.push({r,pts:cur.slice()});cur=[]};
      for(const m of list){
        const last=cur[cur.length-1];
        if(hAt(m.x,m.z)<-.9||m.w<1.2||m.w>44||(last&&(m.i-last.i>2||Math.hypot(m.x-last.x,m.z-last.z)>4)))flush();
        if(!(hAt(m.x,m.z)<-.9||m.w<1.2||m.w>44))cur.push(m);
      }
      flush();
    }
    dbg.pieces=pieces.length;
    dbg.pc=pieces.map(({r,pts})=>[(r.name||'').slice(0,12),Math.round(pts[0].x),Math.round(pts[0].z),Math.round(pts[pts.length-1].x),Math.round(pts[pts.length-1].z),+pts[0].w.toFixed(1),pts.length]);
    for(const {r,pts} of pieces){
      const flat=[],ws=[];
      pts.forEach((m,i)=>{let sw=0,c=0;for(let k=Math.max(0,i-3);k<=Math.min(pts.length-1,i+3);k++){sw+=pts[k].w;c++}flat.push(m.x,m.z);ws.push(Math.max(1,sw/c-.35))});
      ribbonVar(grass,flat,ws,.07);
      const its=/ITS|Kejawan/.test(r.name||'');
      for(const side of [-1,1]){
        const off=[];for(let i=0;i<pts.length;i++){
          const a=Math.max(0,i-1),b=Math.min(pts.length-1,i+1);let tx=flat[2*b]-flat[2*a],tz=flat[2*b+1]-flat[2*a+1];const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;
          off.push(flat[2*i]-tz*side*(ws[i]/2+.18),flat[2*i+1]+tx*side*(ws[i]/2+.18));
        }
        let run=0;
        for(let i=0;i+1<pts.length;i++){
          const seg=[off[2*i],off[2*i+1],off[2*i+2],off[2*i+3]],sl=Math.hypot(seg[2]-seg[0],seg[3]-seg[1]);
          const target=its?((Math.floor(run/4.5)%2)?kerbYellow:kerbBlack):kerbLight;
          ribbonVar(target,seg,[.4,.4],.11);run+=sl;
        }
      }
      // palem berjajar di tengah median
      let acc=2.5;const gap=/ITS|Kejawan/.test(r.name||'')?5.5:r.c==='t'?6:8;
      for(let i=0;i+1<pts.length;i++){
        const a=pts[i],b=pts[i+1],l=Math.hypot(b.x-a.x,b.z-a.z);acc+=l;
        if(acc>=gap){acc=0;if(pts[i].w>2.6&&!(HAVE&&MODEL_B64.pwa)){const ok=plant('palm',a.x,a.z,.46+rnd()*.05,true);dbg.tried++;if(ok)dbg.ok++}else dbg.skipw++}
      }
    }
    if(HAVE&&MODEL_B64.pwa&&MODEL_B64.fbush){
      // penataan median rapi: pagar semak terpangkas menerus di tepi, dua baris semak berbunga selang-seling, palem di tengah
      for(const {r,pts} of pieces){
        if(pts.length<2)continue;
        const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i].x-pts[i-1].x,pts[i].z-pts[i-1].z));
        const total=cum[cum.length-1];if(total<3)continue;
        const at=(d,q)=>{let i=0;while(i<pts.length-2&&cum[i+1]<d)i++;
          const a=pts[i],b=pts[i+1],f=Math.min(1,Math.max(0,(d-cum[i])/((cum[i+1]-cum[i])||1))),l=Math.hypot(b.x-a.x,b.z-a.z)||1,tx=(b.x-a.x)/l,tz=(b.z-a.z)/l;
          const w=a.w+(b.w-a.w)*f,x=a.x+(b.x-a.x)*f-tz*q,z=a.z+(b.z-a.z)*f+tx*q;return {x,z,tx,tz,w}};
        const front=c=>Math.hypot(c.x,c.z)<PL+30;
        // bagian depan (setelah bundaran): rumpun semak seperti di taman bundaran
        for(let d=.5;d<total;d+=.75){
          const c=at(d,0);if(!front(c)||c.w<1.5)continue;
          const nl=Math.max(1,Math.floor((c.w-.7)/.85)),hw=(c.w-.7)/2;
          for(let k=0;k<nl;k++){const q=nl<=1?0:(k/(nl-1)-.5)*2*hw+(rnd()-.5)*.15,p=at(d+(rnd()-.5)*.3,q);addRb(p.x,p.z,.6+rnd()*.3,.34+rnd()*.2,.55+rnd()*.25)}
        }
        // selebihnya: pohon palem di tengah, rumput di sekelilingnya, bush di bawah palem
        let n=0;
        for(let d=3.2;d<total;d+=6.4){
          const c=at(d,0);if(front(c))continue;n++;
          if(c.w>=1.6){
            const k=rnd(),kind=k<.5?'pwa':k<.8?'pry':'pco';
            kitSpots[kind].push({x:c.x,y:hAt(c.x,c.z)+.02,z:c.z,rot:rnd()*6.28,s:.85+rnd()*.3});
            const p=at(d+3.2,0);if(!front(p))fbSpots.push({x:p.x,y:hAt(p.x,p.z)+.02,z:p.z,rot:rnd()*6.28,s:1.5+rnd()*.3});
          }
        }
      }
    }else
    for(const {r,pts} of pieces){                         // semak median: rumpun bulat seperti di taman bundaran
      let acc=rnd()*1.2;
      for(let i=0;i+1<pts.length;i++){
        const a=pts[i],b=pts[i+1],l=Math.hypot(b.x-a.x,b.z-a.z)||1;acc+=l;
        if(acc>=1.15&&a.w>1.5){
          acc=0;const ux=(b.x-a.x)/l,uz=(b.z-a.z)/l,nx=-uz,nz=ux;
          const nl=Math.min(5,Math.floor(a.w/2.4)),lanes=nl<=1?[0]:Array.from({length:nl},(_,k)=>(k/(nl-1)-.5)*2*(nl>2?1.0:.5));
          for(const o of lanes){const q=o*(a.w/2-.7)*(nl>2?1:.55)+(rnd()-.5)*.3;addClump(a.x+nx*q,a.z+nz*q,.55+rnd()*.35,.3+rnd()*.22,.5+rnd()*.25)}
        }
      }
    }
    const mat=(c,rough=.9)=>new T.MeshStandardMaterial({color:c,roughness:rough,side:T.DoubleSide});
    if(grass.p.length)addMesh(extras,toGeo(grass),mat(0x74a03f,.95),false);
    for(const [g,c] of [[kerbLight,0xb9b5a8],[kerbBlack,0x2b2b2b],[kerbYellow,0xe3b93d]])if(g.p.length)addMesh(extras,toGeo(g),mat(c),false);
  }
  // tepi kanal
  {
    const rings=[...polys.map(p=>p.p),...streams.map(s=>s.p)];
    for(const ring of rings){
      for(const q of sampleLine(ring.concat(ring.slice(0,2)),9,rnd()*9)){
        for(const side of [-1,1]){
          if(rnd()>.1)continue;
          for(const off of [3.2,4.8]){
            const x=q.x-q.tz*side*off,z=q.z+q.tx*side*off;
            if(hAt(x,z)<BASE-.4)continue;
            const t=rnd()<.5?'shade':rnd()<.6?'palm':'umbrella';if(plant(t,x,z,.6+rnd()*.3))break;
          }
        }
      }
    }
  }
  // pekarangan rumah
  for(const b of bPlans){
    if(b.area<55||b.kind===3||b.levels>3||rnd()>.14)continue;
    const a=rnd()*6.28,r=Math.max(b.R.a,b.R.b)+2.8+rnd()*2;
    plant(rnd()<.55?'palm':'shade',b.R.cx+Math.cos(a)*r,b.R.cz+Math.sin(a)*r,.5+rnd()*.25);
  }
  // lahan terbuka: kebun pisang, pohon, dan semak, lebih rapat di luar area bangunan
  for(let k=0;k<200;k++){
    const x=(rnd()*2-1)*(L-8),z=(rnd()*2-1)*(L-8);
    if(Math.hypot(x,z)<58)continue;
    const o=occAt(x,z);if(o)continue;
    const r=rnd();
    if(r<.38){const n=3+Math.floor(rnd()*6);for(let i=0;i<n;i++)plant('banana',x+(rnd()-.5)*9,z+(rnd()-.5)*9,.8+rnd()*.5)}
    else if(r<.7)plant(rnd()<.85?'shade':'umbrella',x,z,.6+rnd()*.35);
    else if(r<.85)plant('palm',x,z,.8+rnd()*.4);
    else plant('shrub',x,z,1+rnd()*.8);
  }
  for(const type in inst){if(type==='palm')continue;inst[type]=inst[type].filter(([x,,z])=>!(x>-110&&x<-4&&z>-8&&z<46))}   // jangan menutup dinding Pakuwon
  if(HAVE&&MODEL_B64.palem){for(const e of inst.palm)palmSpots.push({x:e[0],y:e[1]-.03,z:e[2],s:e[3]/.75,rot:e[4]});inst.palm=[];
    for(const e of inst.banana)if(rnd()<.3)palmSpots.push({x:e[0],y:e[1]-.03,z:e[2],s:e[3]*.5,rot:e[4]});inst.banana=[]}
  if(HAVE&&MODEL_B64.oak){for(const type of ['shade','umbrella']){for(const e of inst[type])treeSpots.push({k:pick(['oak','maple','smaple','oakl','smaple','oakl']),x:e[0],y:e[1]-.03,z:e[2],s:e[3]*1.2,rot:e[4]});inst[type]=[]}}

  // ---------- deretan pohon rimbun di belakang dinding tulisan INSTITUT TEKNOLOGI SEPULUH NOPEMBER ----------
  if(HAVE&&MODEL_B64.oak){
    const kinds=['oak','smaple','oakl','maple','oakl','smaple'];let ki=0,nW=0;
    for(const [rr,gap,jit] of [[40,4.6,1.2],[46.5,5.2,1.6],[53,5.8,2],[60,6.5,2.4]]){
      const a0=-1.85,a1=1.45,n=Math.floor((a1-a0)*rr/gap);
      for(let i=0;i<=n;i++){
        const a=a0+(a1-a0)*i/n+(rnd()-.5)*gap/rr*.6,r=rr+(rnd()-.5)*jit;
        const x=r*Math.sin(a),z=-r*Math.cos(a);
        if(occAt(x,z)||Math.abs(x)>L-8||Math.abs(z)>L-8)continue;
        if(treeSpots.some(t=>Math.hypot(t.x-x,t.z-z)<3.8))continue;
        treeSpots.push({k:kinds[ki++%kinds.length],x,y:hAt(x,z),z,s:.85+rnd()*.5,rot:rnd()*6.28});nW++;
      }
    }
    root.userData.pohonBelakangTulisan=nW;
  }
  // buat InstancedMesh (dekat bayangan, jauh tanpa bayangan)
  const trees=[];
  {
    const dummy=new T.Object3D(),col=new T.Color();
    for(const type in treeGeo){
      const geo=toGeo(treeGeo[type]);
      for(const near of [true,false]){
        const list=inst[type].filter(([x,,z])=>(Math.hypot(x,z)<70)===near);if(!list.length)continue;
        const m=new T.InstancedMesh(geo,leafify(new T.MeshStandardMaterial({color:0xeaffea,vertexColors:true,roughness:.93,side:T.DoubleSide})),list.length);m.name='pohon_'+type+(near?'_dekat':'_jauh');
        list.forEach(([x,y,z,s,yaw,sy],i)=>{dummy.position.set(x,y,z);dummy.rotation.set(0,yaw,0);dummy.scale.set(s,s*sy,s);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);
          const v=.86+rnd()*.28;m.setColorAt(i,col.setRGB(v,v,v))});
        m.instanceMatrix.needsUpdate=true;m.castShadow=near;m.receiveShadow=true;m.frustumCulled=false;trees.push(m);root.add(m);
      }
    }
  }
  root.userData.pohon=trees;
  root.userData.dbg.inst=inst;
  deferred.forEach(f=>f());

  // ---------- tugu penanda "iTS" di pembatas Jalan Raya ITS (arah masuk dari barat) ----------
  function signsAlong(re,dists){                         // tugu ITS di tengah median, mulai tepat setelah bundaran
    const cand=[];for(const [r,list] of medBy){if(!re.test(r.name||''))continue;list.forEach((m,k)=>{if(m.w>2.4&&hAt(m.x,m.z)>-.5)cand.push({m,list,k})})}
    const used=[];
    for(const dd of dists){
      let best=null,bd=1e9;
      for(const c of cand){const e=Math.abs(Math.hypot(c.m.x,c.m.z)-(PL+dd));if(e<bd&&!used.some(u=>Math.hypot(u.x-c.m.x,u.z-c.m.z)<25)){bd=e;best=c}}
      if(!best||bd>14)continue;
      const a=best.list[Math.max(0,best.k-1)],b=best.list[Math.min(best.list.length-1,best.k+1)];
      crestSign(best.m.x,best.m.z,Math.atan2(b.x-a.x,b.z-a.z),hAt(best.m.x,best.m.z)+.07);used.push(best.m);signPts.push(best.m);
    }
    return used.length;
  }
  root.userData.tugu={its:signsAlong(/ITS/,[6,75,150,230]),pakuwon:signsAlong(/Kejawan/,[6,60,120,190])};
  {                                                          // tepi utara kanal: dari ujung jembatan Mulyosari sampai ujung dinding Pakuwon -> tembok rendah + semak rapat
    const g=bk(0xcfcabd),water=(x,z)=>hAt(x,z)<-.45;
    const edge=[];
    for(let x=-99;x<=-8;x+=1.0){
      let zw=null;for(let z=28;z<70;z+=.4){if(water(x,z)){zw=z;break}}
      if(zw===null)continue;
      edge.push({x,z:zw-.9});
    }
    root.userData.tepiSungai=edge.length;
    let prev=null;
    for(const e of edge){
      if(signPts.some(u=>Math.hypot(u.x-e.x,u.z-e.z)<2.2)){prev=null;continue}
      if(prev){const dx=e.x-prev.x,dz=e.z-prev.z,l=Math.hypot(dx,dz),mx=(e.x+prev.x)/2,mz=(e.z+prev.z)/2,y0=hAt(mx,mz),yaw=Math.atan2(-dz,dx);
        box(g,mx,y0+.24,mz,l+.05,.48,.22,yaw);box(g,mx,y0+.52,mz,l+.05,.07,.30,yaw)}
      prev=e;
    }
    let k=0;
    for(const e of edge){
      k++;
      // pita semak rapat (gaya bundaran) dua baris di belakang tembok, sisi darat (z lebih kecil)
      for(const off of [1.0,2.0])for(const sh of [0,.5]){
        const x=e.x+sh,z=e.z-off+(rnd()-.5)*.25;
        if(occAt(x,z)&ROAD||hAt(x,z)<-.3)continue;
        if(signPts.some(u=>Math.hypot(u.x-x,u.z-z)<2.4))continue;
        addRb(x,z,.62+rnd()*.25,.42+rnd()*.22,.62+rnd()*.25);
      }
      // semak tinggi di belakang pita
      if(k%2===0){const x=e.x,z=e.z-3.0;if(!(occAt(x,z)&ROAD)&&hAt(x,z)>-.3&&!signPts.some(u=>Math.hypot(u.x-x,u.z-z)<3.4))fbSpots.push({x,y:hAt(x,z)+.02,z,rot:rnd()*6.28,s:1.8+rnd()*.35})}
      if(k%5===0){const x=e.x,z=e.z-4.2;if(!(occAt(x,z)&ROAD)&&hAt(x,z)>-.3&&!signPts.some(u=>Math.hypot(u.x-x,u.z-z)<3.4))hydSpots.push({x,y:hAt(x,z)-.02,z,rot:rnd()*6.28,s:1.35+rnd()*.25,c:pick([0xffffff,0xf6e6ff,0xe2ecff])})}
    }
    for(let i=treeSpots.length-1;i>=0;i--){const t=treeSpots[i];if(t.x>-100&&t.x<-5&&edge.some(e=>Math.hypot(e.x-t.x,e.z-3-t.z)<4))treeSpots.splice(i,1)}
  }
  // ---------- pos jaga + gapura RT/RW di jalan kecil (Jl. Tegal Mulyorejo) ----------
  {
    const P={x:24.5,z:14.5},fz=1;                              // pos: sudut mulut jalan kecil, menghadap jalan (+z)
    const wallC=bk(0xe9dcb4),colC=bk(0xe0a030),band=bk(0xbd7a2c),dark=bk(0x4a3426),louv=bk(0x5f6e66),kerbY=bk(0xf0c02a),kerbK=bk(0x1c1c1c);
    const y0=hAt(P.x,P.z),W=4.4,D=3.6,H=2.7;
    box(band,P.x,y0+.2,P.z,W+.1,.4,D+.1,0);                    // kaki bawah
    box(wallC,P.x,y0+.4+(H-.4)/2,P.z,W,H-.4,D,0);
    for(const sx of [-1,1])for(const sz of [-1,1])box(colC,P.x+sx*(W/2-.12),y0+H/2,P.z+sz*(D/2-.12),.28,H,.28,0);   // kolom kuning-jingga
    box(colC,P.x,y0+H-.05,P.z+D/2,W,.22,.1,0);
    box(dark,P.x-.5,y0+1.3,P.z+D/2+.03,1.3,1.8,.08,0);          // pintu kaca ganda
    box(louv,P.x+1.3,y0+1.55,P.z+D/2+.03,1.0,1.1,.08,0);        // jendela krepyak
    box(louv,P.x-1.8,y0+1.55,P.z+D/2+.03,.8,1.1,.08,0);
    box(louv,P.x+W/2+.03,y0+1.5,P.z,.08,1.2,1.6,0);
    const roofGeo=new T.ConeGeometry(1,1,4,1,false);roofGeo.rotateY(Math.PI/4);
    const roof=new T.Mesh(roofGeo,new T.MeshStandardMaterial({color:0x9c3b27,roughness:.8}));
    roof.scale.set((W/2+.55)*1.4142,1.35,(D/2+.55)*1.4142);roof.position.set(P.x,y0+H+.675,P.z);roof.castShadow=true;extras.add(roof);
    // gapura RT/RW melintang jalan kecil
    let gx=null;for(let x=50;x<95&&gx===null;x+=1){let zs=[];for(let z=14;z<40;z+=.5)if(occAt(x,z)&ROAD)zs.push(z);if(zs.length>=6)gx={x,z0:Math.min(...zs),z1:Math.max(...zs)}}
    if(gx){
      const cz=(gx.z0+gx.z1)/2,hw=(gx.z1-gx.z0)/2+.5,yg=hAt(gx.x,cz);
      const pil=bk(0xf0ede2),red=bk(0xb8322a),grn=bk(0x2f6b3f);
      for(const sz of [-1,1]){box(pil,gx.x,yg+1.75,cz+sz*hw,.55,3.5,.55,0);box(red,gx.x,yg+.5,cz+sz*hw,.6,.2,.6,0);box(red,gx.x,yg+3.55,cz+sz*hw,.7,.2,.7,0)}
      box(pil,gx.x,yg+3.85,cz,.5,.7,hw*2+.5,0);box(red,gx.x,yg+4.25,cz,.6,.12,hw*2+.8,0);
      const cv=document.createElement('canvas');cv.width=512;cv.height=128;const c2=cv.getContext('2d');
      c2.fillStyle='#2f6b3f';c2.fillRect(0,0,512,128);c2.strokeStyle='#f5f0e0';c2.lineWidth=5;c2.strokeRect(6,6,500,116);
      c2.fillStyle='#f5f0e0';c2.textAlign='center';c2.font='bold 40px sans-serif';c2.fillText('SELAMAT DATANG',256,56);c2.font='bold 34px sans-serif';c2.fillText('RW 03  ·  RT 05',256,100);
      const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;
      for(const sx of [-1,1]){const pl=new T.Mesh(new T.PlaneGeometry(Math.min(hw*2-.2,4.6),1.15),new T.MeshStandardMaterial({map:tx,roughness:.7}));
        pl.position.set(gx.x+sx*.27,yg+3.85,cz);pl.rotation.y=sx>0?Math.PI/2:-Math.PI/2;extras.add(pl)}
      root.userData.gapura=[gx.x,cz];
    }
    root.userData.pos=[P.x,P.z];
  }
  {                                                          // tembok pembatas gang kecil dan kanal, dari depan gapura ke arah barat (tidak terlalu panjang)
    const gp=root.userData.gapura;
    if(gp){
      const g=bk(0xcfcabd);let prev=null,zs=[];
      for(let x=gp[0];x<=gp[0]+34;x+=1){let zw=null;for(let z=24;z<60;z+=.3){if(hAt(x,z)<-.45){zw=z;break}}zs.push(zw)}
      const sm=zs.map((v,i)=>{if(v===null)return null;let s=0,n=0;for(let j=i-4;j<=i+4;j++)if(zs[j]!=null){s+=zs[j];n++}return s/n});
      sm.forEach((zw,i)=>{
        const x=gp[0]+i;if(zw===null){prev=null;return}
        const e={x,z:zw-1.3};
        if(prev){const dx=e.x-prev.x,dz=e.z-prev.z,l=Math.hypot(dx,dz),mx=(e.x+prev.x)/2,mz=(e.z+prev.z)/2,y0=hAt(mx,mz),yaw=Math.atan2(-dz,dx);
          box(g,mx,y0+.45,mz,l+.04,.9,.22,yaw);box(g,mx,y0+.94,mz,l+.04,.08,.34,yaw)}
        if(i%4===0)box(g,e.x,hAt(e.x,e.z)+.55,e.z,.3,1.1,.3,0);
        if(i%2===0)addRb(e.x,e.z-.8-rnd()*.3,.62+rnd()*.25,.42+rnd()*.2,.62+rnd()*.25);
        prev=e;
      });
    }
  }
  {                                                          // gapura tiga pilar melengkung setelah jembatan arah Pakuwon: pilar tengah tepat di median, dua pilar lain di tepi jalan
    const gx0=-198;
    const hits=[];for(let z=0;z<70;z+=.25)if(occAt(gx0,z)&ROAD)hits.push(z);
    // kelompokkan sapuan jalan (celah < 7 m = satu ruas jalan berlajur ganda)
    const groups=[];for(const z of hits){const g=groups[groups.length-1];if(g&&z-g[g.length-1]<7)g.push(z);else groups.push([z])}
    const big=groups.filter(g=>g[g.length-1]-g[0]>10).sort((p,q)=>Math.abs((p[0]+p[p.length-1])/2-28)-Math.abs((q[0]+q[q.length-1])/2-28))[0];
    if(big){
      const zmin=big[0],zmax=big[big.length-1];
      let gap=null;for(let i=1;i<big.length;i++)if(big[i]-big[i-1]>1.2){gap=[big[i-1],big[i]];break}   // median
      const zc=gap?(gap[0]+gap[1])/2:(zmin+zmax)/2,half=Math.max(zc-zmin,zmax-zc);
      let tp=null,bd=1e9;for(const r of roads)if(KJ(r))for(const p of sampleLine(r.p,1)){const d=Math.hypot(p.x-gx0,p.z-zc);if(d<bd){bd=d;tp=p}}
      const tx=tp?tp.tx:1,tz=tp?tp.tz:0,nx=-tz,nz=tx;
      for(const arr of [kitSpots.pwa,kitSpots.pry,kitSpots.pco,palmSpots,fbSpots,hydSpots,rbSpots])for(let i=arr.length-1;i>=0;i--)if(Math.hypot(arr[i].x-gx0,arr[i].z-zc)<2.4)arr.splice(i,1);
      const m={x:gx0,z:zc},sideU=half+1.25,U=sideU+2.4,H0=9.6;                       // pilar samping tepat di tepi jalan; atap menjorok sedikit ke luar
      const cu=u=>-1.6*(1-(u/U)*(u/U)),wu=u=>5.4*(1-.55*(u/U)*(u/U)),hu=u=>H0-1.0*(u/U)*(u/U),th=.34;
      const P=(u,v,h)=>[m.x+nx*u+tx*v,h,m.z+nz*u+tz*v];
      const pos=[],col=[],uvs=[],N=32;
      const quad=(a,b,c,d,hex,ua,ub)=>{const cc=new T.Color(hex),uv=[[ua[0],ua[1]],[ub[0],ua[1]],[ub[0],ub[1]],[ua[0],ub[1]]],idx=[0,1,2,0,2,3],q=[a,b,c,d];for(const i of idx){pos.push(...q[i]);col.push(cc.r,cc.g,cc.b);uvs.push(...uv[i])}};
      const y0=hAt(m.x,m.z);
      for(let i=0;i<N;i++){
        const u0=-U+2*U*i/N,u1=-U+2*U*(i+1)/N;
        const f0=cu(u0)+wu(u0)/2,b0=cu(u0)-wu(u0)/2,f1=cu(u1)+wu(u1)/2,b1=cu(u1)-wu(u1)/2,h0=y0+hu(u0),h1=y0+hu(u1);
        const uA=(u0+U)/3,uB=(u1+U)/3;
        quad(P(u0,f0,h0+th),P(u1,f1,h1+th),P(u1,b1,h1+th),P(u0,b0,h0+th),0xc4cacf,[uA,0],[uB,1.6]);       // atap atas (abu bertekstur)
        quad(P(u0,b0,h0),P(u1,b1,h1),P(u1,f1,h1),P(u0,f0,h0),0x8c949b,[uA,0],[uB,1.6]);                    // bawah (panel plafon)
        quad(P(u0,f0,h0),P(u1,f1,h1),P(u1,f1,h1+th),P(u0,f0,h0+th),0xdfe3e5,[uA,0],[uB,.1]);               // tepi depan
        quad(P(u1,b1,h1),P(u0,b0,h0),P(u0,b0,h0+th),P(u1,b1,h1+th),0xdfe3e5,[uA,0],[uB,.1]);               // tepi belakang
      }
      for(const sg of [-1,1]){const u=sg*U,f=cu(u)+wu(u)/2,b=cu(u)-wu(u)/2,h=y0+hu(u);
        if(sg<0)quad(P(u,b,h),P(u,f,h),P(u,f,h+th),P(u,b,h+th),0xdfe3e5,[0,0],[.5,.1]);else quad(P(u,f,h),P(u,b,h),P(u,b,h+th),P(u,f,h+th),0xdfe3e5,[0,0],[.5,.1])}
      const cvs=document.createElement('canvas');cvs.width=cvs.height=256;const g2=cvs.getContext('2d');
      g2.fillStyle='#9aa1a7';g2.fillRect(0,0,256,256);
      for(let i=0;i<2200;i++){const v=140+Math.floor(Math.random()*40);g2.fillStyle='rgba('+v+','+v+','+(v+4)+',.5)';g2.fillRect(Math.random()*256,Math.random()*256,2,2)}
      g2.strokeStyle='#5d656c';g2.lineWidth=3;for(let i=0;i<=256;i+=64){g2.beginPath();g2.moveTo(i,0);g2.lineTo(i,256);g2.stroke();g2.beginPath();g2.moveTo(0,i);g2.lineTo(256,i);g2.stroke()}
      g2.strokeStyle='#7c848b';g2.lineWidth=1;for(let i=32;i<256;i+=64){g2.beginPath();g2.moveTo(i,0);g2.lineTo(i,256);g2.stroke()}
      const rtx=new T.CanvasTexture(cvs);rtx.wrapS=rtx.wrapT=T.RepeatWrapping;rtx.colorSpace=T.SRGBColorSpace;rtx.anisotropy=8;
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geo.computeVertexNormals();
      const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({map:rtx,vertexColors:true,roughness:.5,metalness:.25,side:T.DoubleSide}));mesh.castShadow=true;extras.add(mesh);
      for(const [u,rad] of [[-sideU,.5],[0,.62],[sideU,.5]]){            // pilar ramping (jauh lebih kecil dari lebar atap)
        const p=P(u,cu(u),0),yy=hAt(p[0],p[2]),hh=hu(u)-.05+(y0-yy);
        const cyl=new T.Mesh(new T.CylinderGeometry(rad*.9,rad,hh,24),new T.MeshStandardMaterial({color:0xf3f3ef,roughness:.45}));
        cyl.position.set(p[0],yy+hh/2,p[2]);cyl.castShadow=true;extras.add(cyl);
        const base=new T.Mesh(new T.CylinderGeometry(rad*1.18,rad*1.25,.3,24),new T.MeshStandardMaterial({color:0xb9b6aa,roughness:.8}));base.position.set(p[0],yy+.15,p[2]);extras.add(base);
      }
      root.userData.gapura3=[Math.round(m.x),Math.round(m.z),Math.round(U)];
    }
  }
  {                                                          // pohon HD di lahan kosong sepanjang jalan setelah bundaran
    let n=0;
    for(let gz=-150;gz<150&&n<110;gz+=10)for(let gx=-330;gx<330&&n<110;gx+=10){
      const x=gx+(rnd()-.5)*8,z=gz+(rnd()-.5)*8,d0=Math.hypot(x,z);
      if(d0<PL+6||d0>250||rnd()<.55)continue;
      if(x>-112&&x<-2&&z>-10&&z<50)continue;
      if(occAt(x,z)||hAt(x,z)<-.2)continue;
      const nr=nearRoad(x,z);if(nr.d<7||nr.d>26)continue;
      if(treeSpots.some(t=>Math.hypot(t.x-x,t.z-z)<9)||palmSpots.some(t=>Math.hypot(t.x-x,t.z-z)<5))continue;
      treeSpots.push({k:pick(['oak','maple','smaple','oakl','smaple','oakl']),x,y:hAt(x,z),z,s:.95+rnd()*.4,rot:rnd()*6.28});n++;
    }
    root.userData.pohonTambahan=n;
  }
  {                                                          // pohon HD dari bundaran ke arah Pakuwon, mengelilingi rawa bundar
    let n=0;const cand=[];
    const nearPond=(x,z)=>{for(const r of [5,9,14,20,27])for(let a=0;a<6.28;a+=.785){const px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;if(pz<36&&px<-60&&px>-240&&hAt(px,pz)<-.45)return true}return false};
    for(let gz=-110;gz<=40;gz+=6.5)for(let gx=-250;gx<=-14;gx+=6.5){
      const x=gx+(rnd()-.5)*5,z=gz+(rnd()-.5)*5;
      const corr=x>-100&&x<-26&&z>-70&&z<14;
      if(!(corr||nearPond(x,z)))continue;
      if(x>-112&&x<-2&&z>-8&&z<50)continue;
      if(Math.hypot(x,z)<PL+8||occAt(x,z)||hAt(x,z)<-.3||rnd()<.3)continue;
      const nr=nearRoad(x,z);if(nr.d<6.5)continue;
      cand.push([x,z]);
    }
    for(const [x,z] of cand){
      if(n>=230)break;
      if(treeSpots.some(t=>Math.hypot(t.x-x,t.z-z)<6.5)||palmSpots.some(t=>Math.hypot(t.x-x,t.z-z)<4))continue;
      treeSpots.push({k:pick(['oak','maple','oak','maple','oak']),x,y:hAt(x,z),z,s:.95+rnd()*.45,rot:rnd()*6.28});n++;
    }
    root.userData.pohonRawa=n;
  }
  {                                                          // pohon besar jangan tumbuh di dalam median
    const mp=[];for(const L2 of [...medBy.values()])for(const m of L2)mp.push(m);
    for(let i=treeSpots.length-1;i>=0;i--){const t=treeSpots[i];if(mp.some(m=>Math.hypot(m.x-t.x,m.z-t.z)<m.w/2+2.2))treeSpots.splice(i,1)}
    for(const arr of [hydSpots,fbSpots])for(let i=arr.length-1;i>=0;i--){const q=arr[i];if(palmSpots.some(u=>Math.hypot(u.x-q.x,u.z-q.z)<1.05))arr.splice(i,1)}
  }
  root.userData.signPts=signPts.map(p=>[Math.round(p.x),Math.round(p.z)]);
  for(const arr of [hedgeSpots,fbSpots,hydSpots,palmSpots,kitSpots.pwa,kitSpots.pry,kitSpots.pco,rbSpots]){                 // kosongkan sekitar papan ITS
    for(let i=arr.length-1;i>=0;i--){const q=arr[i];if(signPts.some(u=>Math.hypot(u.x-q.x,u.z-q.z)<(arr===hedgeSpots?2.0:arr===rbSpots?1.4:1.7)))arr.splice(i,1)}
  }
  // ---------- tiang listrik, kabel, lampu jalan, menara ----------
  {
    const poleG=bk(0x9a9a94),armG=bk(0x59534a),lampG=bk(0x56595c),headG=bk(0xe4e2d4),banG=[bk(0xb83a2e),bk(0x2f5d9a)];
    const wires=[];
    const cat=(a,b,sag,n=6)=>{for(let i=0;i<n;i++){const t0=i/n,t1=(i+1)/n,f=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-sag*4*t*(1-t),a[2]+(b[2]-a[2])*t];wires.push(...f(t0),...f(t1))}};
    for(const r of roads){
      if(r.c!=='p'&&r.c!=='t')continue;
      const side=rnd()<.5?-1:1,pts=sampleLine(r.p,38,rnd()*38);let prev=null;
      for(const p of pts){
        const off=r.w/2+3.1,x=p.x-p.tz*side*off,z=p.z+p.tx*side*off;
        if(occAt(x,z)&(BLD|WAT|PLZ)||nearRoad(x,z).d<.6){prev=null;continue}
        const y0=hAt(x,z),ox=-p.tz,oz=p.tx;                               // arah melintang jalan
        if(HAVE)poleSpots.push({x,y:y0,z,rot:Math.atan2(-oz,ox)});else{box(poleG,x,y0+4.5,z,.24,9,.24);box(armG,x,y0+8.6,z,.18,.16,2.0,Math.atan2(ox,oz))}
        const cur=[-.8,0,.8].map(k=>[x+ox*k,y0+(HAVE?9.1:8.75),z+oz*k]);
        if(prev)for(let i=0;i<3;i++)cat(prev[i],cur[i],.55);
        prev=cur;
      }
    }
    for(const l of lampPos){
      if(Math.hypot(l.x,l.z)<PL+3||(occAt(l.x,l.z)&(WAT|BLD))||nearRoad(l.x,l.z).d<.5)continue;
      const y0=hAt(l.x,l.z),ax=Math.cos(l.yaw),az=-Math.sin(l.yaw);
      if(HAVE){lampSpots.push({x:l.x,y:y0,z:l.z,rot:Math.atan2(ax,az)});continue}
      box(lampG,l.x,y0+4.4,l.z,.2,8.8,.2);
      for(const s of [-1,1]){box(lampG,l.x+ax*s*1.1,y0+8.8,l.z+az*s*1.1,2.2,.1,.1,Math.atan2(-az,ax));box(headG,l.x+ax*s*2.2,y0+8.68,l.z+az*s*2.2,.8,.14,.3,Math.atan2(-az,ax))}
      if(rnd()<.35)box(pick(banG),l.x+ax*.5,y0+6.2,l.z+az*.5,.7,2.6,.05,Math.atan2(-az,ax)+Math.PI/2);
    }
    // lampu jalan lengan tunggal di tepi jalan besar
    for(const r of roads){
      if(r.c!=='p'&&r.c!=='t')continue;
      let sd=rnd()<.5?-1:1;
      for(const p of sampleLine(r.p,36,rnd()*36)){
        sd=-sd;const off=r.w/2+1.3,x=p.x-p.tz*sd*off,z=p.z+p.tx*sd*off;
        if(Math.hypot(x,z)<PL+4||(occAt(x,z)&(BLD|WAT|PLZ))||nearRoad(x,z).d<.5||hAt(x,z)<-.5)continue;
        const y0=hAt(x,z),ax=-p.tz*-sd,az=p.tx*-sd;                       // lengan mengarah ke jalan
        box(lampG,x,y0+4.2,z,.18,8.4,.18);
        box(lampG,x+ax*1.1,y0+8.4,z+az*1.1,2.2,.1,.1,Math.atan2(-az,ax));box(headG,x+ax*2.1,y0+8.28,z+az*2.1,.9,.14,.32,Math.atan2(-az,ax));
      }
    }
    // papan reklame besar di tepi jalan
    {
      const panels=[0xb73a2f,0x2f5d9a,0xe0b13a,0x3b7a4a,0xf0eee6];let n=0;
      for(const r of roads){
        if(r.c!=='p'&&r.c!=='t')continue;
        for(const p of sampleLine(r.p,95,rnd()*95)){
          const sd=rnd()<.5?-1:1,off=r.w/2+4.5,x=p.x-p.tz*sd*off,z=p.z+p.tx*sd*off;
          if(Math.hypot(x,z)<PL+25||occAt(x,z)||nearRoad(x,z).d<2.5||hAt(x,z)<-.5)continue;
          const y0=hAt(x,z),yaw=Math.atan2(-p.tz,p.tx)+.6*sd;
          box(poleG,x,y0+4,z,.4,8,.4);box(bk(0x303336),x,y0+9.4,z,6.4,3.4,.3,yaw);
          box(bk(pick(panels)),x+p.tz*sd*.2,y0+9.4,z-p.tx*sd*.2,6,3,.12,yaw);
          if(++n>14)break;
        }
      }
    }
    // kendaraan: mobil dan sepeda motor berinstansi di sepanjang jalan
    {
      const car=mk(true),bike=mk(true);
      const part=(g,hex,cx,cy,cz,w,h,d)=>{setCol(g,hex);box(g,cx,cy,cz,w,h,d)};
      part(car,0xffffff,0,.62,0,1.78,.62,4.2);part(car,0x1c2a33,0,1.12,-.1,1.66,.42,2.15);part(car,0xffffff,0,1.36,-.1,1.55,.08,2.0);
      for(const sx of [-1,1])for(const sz of [-1,1])part(car,0x111111,sx*.88,.32,sz*1.35,.22,.64,.64);
      part(bike,0x111111,0,.3,.7,.14,.6,.6);part(bike,0x111111,0,.3,-.7,.14,.6,.6);part(bike,0xffffff,0,.68,0,.32,.45,1.35);
      part(bike,0x2c3e5e,0,1.18,-.12,.42,.62,.36);part(bike,0x3a3a3a,0,1.62,-.08,.3,.28,.3);
      const carL=[],bikeL=[],cc=[0xffffff,0xffffff,0xc9ccd0,0x2a2c30,0xb73a2f,0xe0b13a,0x6f7f90,0x1f3f6a],bc=[0x1b1b1b,0xb73a2f,0xf0eee6,0x2f5d9a,0x2a2c30];
      for(const r of roads){
        if(r.c!=='p'&&r.c!=='t'&&r.c!=='r')continue;
        const dens=r.c==='p'?.45:r.c==='t'?.4:.15;
        for(const p of sampleLine(r.p,6.5,rnd()*6.5)){
          if(Math.hypot(p.x,p.z)<PL+4)continue;
          for(const sd of [-1,1]){
            if(HAVE||rnd()>dens)continue;
            const off=sd*(r.w/4+(rnd()-.5)*r.w*.12),x=p.x-p.tz*off,z=p.z+p.tx*off;
            if(hAt(x,z)<-.5)continue;
            const hx=sd>0?p.tx:-p.tx,hz=sd>0?p.tz:-p.tz,yaw=Math.atan2(hx,hz),y=hAt(x,z)+.05;
            if(HAVE){const q=rnd();if(r.c==='p'&&q<.035)busSpots.push({x,y,z,rot:yaw});else if(r.c==='p'&&q<.05)tankSpots.push({x,y,z,rot:yaw});else carSpots.push({x,y,z,rot:yaw,c:pick(cc)})}
            else if(rnd()<.35)carL.push([x,y,z,yaw,pick(cc)]);
            else{bikeL.push([x,y,z,yaw,pick(bc)]);if(rnd()<.35)bikeL.push([x-hx*1.6+p.tz*.9*sd,y,z-hz*1.6-p.tx*.9*sd,yaw,pick(bc)])}
          }
        }
      }

      const fleet={sedan:{list:carSpots,parts:[]},bus:{list:busSpots,parts:[]},tank:{list:tankSpots,parts:[]}};
      if(HAVE){
        const STEP=4,segs=[];
        for(const r of roads){
          if(r.c!=='p'&&r.c!=='t')continue;
          const S=sampleLine(r.p,STEP);let run=[];
          const flush=()=>{if(run.length>=10)segs.push({r,pts:run,len:(run.length-1)*STEP});run=[]};
          for(const q of S){if(Math.hypot(q.x,q.z)<PL+6||hAt(q.x,q.z)<-.5)flush();else run.push(q)}
          flush();
        }
        const veh=[];
        for(const sg of segs){
          const med=medBy.get(sg.r)||medOf.get(sg.r),mid=sg.pts[sg.pts.length>>1];let dirs=[1,-1],offs=[sg.r.w/4,sg.r.w/4];
          if(med&&med.length){                                   // jalur satu arah: pembatas harus di sisi kanan (lalu lintas kiri)
            let bm=null,bd=1e9;for(const m of med){const d=Math.hypot(m.x-mid.x,m.z-mid.z);if(d<bd){bd=d;bm=m}}
            if(bm&&bd<40){const side=(bm.x-mid.x)*(-mid.tz)+(bm.z-mid.z)*mid.tx;dirs=[side>0?1:-1,side>0?1:-1];offs=[sg.r.w/6,-sg.r.w/6]}
          }
          const gap=sg.r.c==='p'?95:140;
          dirs.forEach((dir,li)=>{
            const n=Math.max(1,Math.round(sg.len/gap)),v=5+rnd()*3;
            for(let k=0;k<n;k++)veh.push({sg,dir,off:offs[li],v,s:(k+rnd()*.5)*sg.len/n});
          });
        }
        for(let i=veh.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[veh[i],veh[j]]=[veh[j],veh[i]]}
        veh.length=Math.min(veh.length,70);
        const adv=(v,dt)=>{
          const sg=v.sg,S=sg.pts;v.s+=v.v*dt;if(v.s>=sg.len)v.s-=sg.len;
          const d=v.dir>0?v.s:sg.len-v.s,i=Math.min(S.length-2,Math.floor(d/STEP)),f=d/STEP-i,a=S[i],b=S[i+1];
          const px=a.x+(b.x-a.x)*f,pz=a.z+(b.z-a.z)*f;let tx=(a.tx+(b.tx-a.tx)*f)*v.dir,tz=(a.tz+(b.tz-a.tz)*f)*v.dir;const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;
          v.x=px+tz*v.off;v.z=pz-tx*v.off;v.y=hAt(v.x,v.z)+.05+liftAt(v.x,v.z);v.rot=Math.atan2(tx,tz);
        };
        const byD=veh.map((v,i)=>[Math.hypot(v.sg.pts[0].x,v.sg.pts[0].z),i]).sort((a,b)=>a[0]-b[0]).map(e=>e[1]);
        const kind=new Array(veh.length).fill('sedan');
        [[0,'bus'],[3,'tank'],[7,'bus'],[12,'tank'],[18,'bus']].forEach(([r,k])=>{if(byD[r]!==undefined)kind[byD[r]]=k});
        veh.forEach((v,i)=>{adv(v,0);if(kind[i]==='tank')v.v=3.5;else if(kind[i]==='bus')v.v=Math.min(v.v,5.5);v.c=pick(cc);v.kind=kind[i];
          (kind[i]==='bus'?busSpots:kind[i]==='tank'?tankSpots:carSpots).push(v)});
        const q=new T.Quaternion(),ax=new T.Vector3(0,1,0);
        const P=new T.Vector3(),S1=new T.Vector3(1,1,1),tmp=new T.Matrix4();
        // Kendaraan bergerak di jalur tertutup: posisi dihitung di JS, tiap instance memakai
        // Matrix4.compose(posisi, rotasi Y, skala) agar transformasi hierarkis tetap murah.
        root.userData.tick=dt=>{
          for(const k in fleet){
            const F=fleet[k];
            if(!F.parts.length)continue;
            const Ms=F.list.map(v=>{
              adv(v,dt);
              return new T.Matrix4().compose(P.set(v.x,v.y,v.z),q.setFromAxisAngle(ax,v.rot),S1);
            });
            for(const p of F.parts){
              Ms.forEach((M,i)=>p.m.setMatrixAt(i,tmp.multiplyMatrices(M,p.base)));
              p.m.instanceMatrix.needsUpdate=true;
            }
          }
        };
        root.userData.fleet=fleet;
      }
      const dm=new T.Object3D(),col=new T.Color();
      for(const [g,list] of [[car,carL],[bike,bikeL]]){
        if(!list.length)continue;
        const m=new T.InstancedMesh(toGeo(g),new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.4,metalness:.3}),list.length);m.name=g===car?'mobil_parkir':'motor';
        list.forEach(([x,y,z,yaw,c],i)=>{dm.position.set(x,y,z);dm.rotation.set(0,yaw,0);dm.scale.set(1,1,1);dm.updateMatrix();m.setMatrixAt(i,dm.matrix);m.setColorAt(i,col.set(c))});
        m.instanceMatrix.needsUpdate=true;m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;extras.add(m);
      }
      root.userData.kendaraan={mobil:carL.length,motor:bikeL.length};
    }
    // jaringan transmisi 150 kV dan menara
    const pyl=[];
    for(const ln of D.power){
      let prev=null;
      for(let i=0;i<ln.length;i+=2){
        const x=ln[i],z=ln[i+1];if(Math.abs(x)>L-6||Math.abs(z)>L-6){prev=null;continue}
        const y0=hAt(x,z);pyl.push([x,y0,z]);
        const cur=[];for(const dx of [-5.2,0,5.2])cur.push([x+dx,y0+30,z]);
        if(prev)for(let k=0;k<3;k++)cat(prev[k],cur[k],4,10);
        prev=cur;
      }
    }
    const steel=bk(0x8f9498);
    for(const [x,y0,z] of pyl){
      for(const sx of [-1,1])for(const sz of [-1,1])box(steel,x+sx*1.9,y0+10,z+sz*1.9,.28,20,.28);
      box(steel,x,y0+23,z,.4,6,.4);
      for(const [yy,w] of [[0,3.8],[8,3.0],[15,2.2],[21,1.5]])box(steel,x,y0+yy+1,z,w+.3,.14,w+.3);
      for(const yy of [22.2,27.6])box(steel,x,y0+yy,z,12,.3,.3);
      for(const sx of [-1,1])box(steel,x+sx*3,y0+25,z,.14,5.6,.14);
    }
    const tm=D.mast;
    if(tm){
      const [x,z,h]=tm,y0=hAt(x,z);
      for(let k=0;k<3;k++){const a=k*2.094;box(steel,x+Math.cos(a)*1.1,y0+h/2,z+Math.sin(a)*1.1,.18,h,.18)}
      for(let yy=2;yy<h;yy+=4)box(steel,x,y0+yy,z,2.3,.1,2.3);
      for(const yy of [h-4,h-12])box(bk(0xb83a2e),x,y0+yy,z,2.6,1.1,2.6);
      box(steel,x,y0+h+3,z,.1,6,.1);
    }
    const lines=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(wires,3)),new T.LineBasicMaterial({color:0x2a2b2c}));
    lines.frustumCulled=false;extras.add(lines);
  }
  // ---------- model GLB (lampu jalan, tiang listrik, tanaman, bus) dipasang secara berinstansi ----------
  function loadModels(){
    const ld=new GLTFLoader(),buf=n=>{const b=atob(MODEL_B64[n]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u.buffer};
    let curModel='';
    const place=(mesh,base,mats,shadow,colors,reg)=>{
      if(curModel==='oakl'&&window.leafify&&mesh.material.color&&mesh.material.color.g>mesh.material.color.r*1.1&&!mesh.material.map&&!mesh.material.__leaf){mesh.material.__leaf=1;leafify(mesh.material)}
      const m=new T.InstancedMesh(mesh.geometry,mesh.material,mats.length);m.name='model_'+curModel;
      const t=new T.Matrix4(),cc=new T.Color();mats.forEach((M,i)=>{m.setMatrixAt(i,t.multiplyMatrices(M,base));if(colors)m.setColorAt(i,cc.set(colors[i]))});
      m.instanceMatrix.needsUpdate=true;m.castShadow=shadow;m.receiveShadow=false;m.frustumCulled=false;extras.add(m);if(reg)reg.push({m,base:base.clone()});
    };
    const spotM=(sp,s=1)=>new T.Matrix4().compose(new T.Vector3(sp.x,sp.y,sp.z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),sp.rot||0),new T.Vector3(s,s,s));
    const whole=(name,spots,o)=>{ if(!spots.length)return;
      ld.parse(buf(name),'',g=>{
        curModel=name;const sc=g.scene;sc.updateMatrixWorld(true);
        const bb=new T.Box3().setFromObject(sc),sz=bb.getSize(new T.Vector3()),c=bb.getCenter(new T.Vector3());
        const spin=o.len&&sz.x>sz.z?Math.PI/2:0,k=o.len?o.len/Math.max(sz.x,sz.z):o.h/sz.y;
        const norm=new T.Matrix4().makeScale(k,k,k).multiply(new T.Matrix4().makeRotationY(spin)).multiply(new T.Matrix4().makeTranslation(-c.x,-bb.min.y,-c.z));
        const mats=spots.map(sp=>spotM(sp,sp.s||1));
        sc.traverse(m=>{if(!m.isMesh)return;
          if(o.recolor&&m.material&&m.material.name==='BusYellow'){m.material=m.material.clone();m.material.color.set(0xc43a2f)}
          let cols=o.tint?spots.map(sp=>sp.c):null;if(o.paint&&m.material&&m.material.name===o.paint){m.material=m.material.clone();m.material.color.set(0xffffff);cols=spots.map(sp=>sp.c)}
          place(m,new T.Matrix4().multiplyMatrices(norm,m.matrixWorld),mats,!!o.shadow,cols,o.reg)});
      },e=>console.warn('model',name,e));
    };
    whole('lampu',lampSpots,{h:9.6});
    whole('tiang',poleSpots,{h:10.4});
    const FL=root.userData.fleet||{};
    whole('bus',busSpots,{len:10.5,recolor:true,shadow:true,reg:FL.bus&&FL.bus.parts});
    whole('sedan',carSpots,{len:4.7,paint:'blue',shadow:true,reg:FL.sedan&&FL.sedan.parts});
    whole('tank',tankSpots,{len:10.5,shadow:true,reg:FL.tank&&FL.tank.parts});
    whole('palem',palmSpots,{h:7.5,shadow:true});
    whole('oak',treeSpots.filter(t=>t.k==='oak'),{h:9.5,shadow:true});
    whole('maple',treeSpots.filter(t=>t.k==='maple'),{h:8.5,shadow:true});
    whole('smaple',treeSpots.filter(t=>t.k==='smaple'),{h:9,shadow:true});
    whole('oakl',treeSpots.filter(t=>t.k==='oakl'),{h:7.5,shadow:true});
    whole('hyd',hydSpots,{h:1.3,tint:true});
    whole('pwa',kitSpots.pwa,{h:5.4,shadow:true});
    whole('pry',kitSpots.pry,{h:8.2,shadow:true});
    whole('pco',kitSpots.pco,{h:7.2,shadow:true});
    whole('hedge',hedgeSpots,{len:2});
    whole('fbush',fbSpots,{h:1.15});
    whole('sains',galleryS,{h:13.6,shadow:true});
    if(plantSpots.length)ld.parse(buf('tanaman'),'',g=>{
      const sc=g.scene;sc.updateMatrixWorld(true);const by={};sc.traverse(o=>{if(o.name&&!by[o.name])by[o.name]=o});
      for(const kind of new Set(plantSpots.map(p=>p.k))){
        const node=by[kind];if(!node)continue;
        const bb=new T.Box3().setFromObject(node),c=bb.getCenter(new T.Vector3()),sp=plantSpots.filter(p=>p.k===kind);
        const base=new T.Matrix4().makeTranslation(-c.x,-bb.min.y,-c.z);
        node.traverse(m=>{if(m.isMesh)place(m,new T.Matrix4().multiplyMatrices(base,m.matrixWorld),sp.map(p=>spotM(p,p.s)),false)});
      }
    },e=>console.warn('model tanaman',e));
  }
  if(HAVE&&MODEL_B64.hyd&&clumpSpots.length){
    const keep=new Map(),gk2=(x,z)=>Math.floor(x/1.5)+','+Math.floor(z/1.5),tints=[0xffffff,0xffffff,0xf6e6ff,0xe2ecff,0xffeef2];
    for(const q of clumpSpots){
      const gx=Math.floor(q.x/1.5),gz=Math.floor(q.z/1.5);let ok=true;
      for(let i=-1;i<=1&&ok;i++)for(let j=-1;j<=1&&ok;j++){const c=keep.get((gx+i)+','+(gz+j));if(c&&Math.hypot(c.x-q.x,c.z-q.z)<1.55)ok=false}
      if(!ok)continue;
      keep.set(gx+','+gz,q);hydSpots.push({x:q.x,y:q.y-.02,z:q.z,rot:rnd()*6.28,s:.75+rnd()*.5,c:pick(tints)});
    }
    clumpSpots.length=0;
  }
  for(const q of rbSpots)clumpSpots.push(q);
  if(clumpSpots.length){
    const pts=[];let sd=7;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
    for(let k=0;k<9;k++){
      const ox=(rnd()-.5)*.9,oz=(rnd()-.5)*.9,sc=.55+rnd()*.45,ph=rnd()*6.28,ly=.3+rnd()*.15,ln=Math.cos(ph)*0;
      for(let j=0;j<13;j++){
        const a=j*2.39996+ph,h=j/16,w=.21+.08*Math.sin(j*1.7),len=(.88-.025*j)*sc;
        const pt=(r,t,y)=>[ox+(r*Math.cos(a)-t*Math.sin(a))*sc,ly+y*sc,oz+(r*Math.sin(a)+t*Math.cos(a))*sc];
        const root=pt(.02,0,h-.4),left=pt(len/sc*.49,w,h-.18),right=pt(len/sc*.49,-w,h-.18),rib=pt(len/sc*.5,0,h+.01),tip=pt(len/sc,0,h+.14);
        for(const v of [root,rib,left,left,rib,tip,root,right,rib,right,tip,rib])pts.push(...v);
      }
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.computeVertexNormals();
    const m=new T.InstancedMesh(g,new T.MeshStandardMaterial({color:0xffffff,roughness:.9,side:T.DoubleSide}),clumpSpots.length);m.name='semak_median';const dm=new T.Object3D(),col=new T.Color();
    clumpSpots.forEach((q,i)=>{dm.position.set(q.x,q.y,q.z);dm.rotation.set(0,q.rot,0);dm.scale.set(q.w,q.h,q.d);dm.updateMatrix();m.setMatrixAt(i,dm.matrix);m.setColorAt(i,col.set(q.c))});
    m.instanceMatrix.needsUpdate=true;m.castShadow=false;m.receiveShadow=true;m.frustumCulled=false;extras.add(m);
  }
  root.userData.jumlah={bus:busSpots.length,tank:tankSpots.length,mobil:carSpots.length,palem:palmSpots.length,pohon:treeSpots.length,hydrangea:hydSpots.length,pagar:hedgeSpots.length,semakBunga:fbSpots.length,tiang:poleSpots.length,lampu:lampSpots.length,tankPos:tankSpots.map(t=>[Math.round(t.x),Math.round(t.z)]),busPos:busSpots.map(t=>[Math.round(t.x),Math.round(t.z)])};
  if(liftG.size)for(const arr of [lampSpots,poleSpots,palmSpots,treeSpots,hydSpots,fbSpots,hedgeSpots,galleryS,kitSpots.pwa,kitSpots.pry,kitSpots.pco])for(const q of arr)q.y+=liftAt(q.x,q.z);
  if(HAVE)loadModels();
  // bucket yang ditambahkan setelah mesh bangunan dibuat (tiang, rel jembatan, lampu)
  for(const [hex,g] of buckets){
    if(!g.p.length)continue;
    const m=new T.Mesh(toGeo(g),new T.MeshStandardMaterial({color:hex,roughness:.85,side:T.DoubleSide}));m.castShadow=true;m.receiveShadow=true;extras.add(m);
  }
  if(liftG.size){                                           // naikkan geometri jalan dan perlengkapannya di jembatan
    root.updateMatrixWorld(true);
    root.traverse(o=>{
      if(!o.isMesh||o.isInstancedMesh||o.userData.noLift)return;
      if(o.matrixWorld.elements.some((e,i)=>Math.abs(e-(i%5===0?1:0))>1e-6))return;
      const pa=o.geometry.attributes.position;if(!pa)return;let ch=false;
      for(let i=0;i<pa.count;i++){const y=pa.getY(i);if(y<-1||y>4)continue;const v=liftAt(pa.getX(i),pa.getZ(i));if(v>0){pa.setY(i,y+v);ch=true}}
      if(ch){pa.needsUpdate=true;o.geometry.computeBoundingSphere();o.geometry.computeBoundingBox()}
    });
  }
  root.userData.dbg.lift=liftInfo;
  root.userData.setNight=on=>{
    root.traverse(o=>{const ms=Array.isArray(o.material)?o.material:[o.material];
      for(const m of ms){if(!m||!m.isMeshStandardMaterial)continue;
        if(m.map===facadeTex){m.emissiveMap=facadeEmi;m.emissive.set(0xffffff);m.emissiveIntensity=on?.85:0;m.needsUpdate=true}
        else if(!m.map&&!m.vertexColors&&m.color.getHex()===0x30505c){m.emissive.set(0xffc875);m.emissiveIntensity=on?1.15:0}}});
  };
  return root;
}
