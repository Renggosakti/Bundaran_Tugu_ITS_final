const area=hidupkanKawasan(T,scene,surface);
const $=id=>document.getElementById(id);
const selector=$('view'),play=$('play'),orbit=$('tour'),canvas=renderer.domElement;
const captions=[
  'Pola paving melingkari taman pusat.',
  'Tugu dari ketinggian pengendara.',
  'Pelat berlubang menapak pada undakan taman.',
  'Papan nama melengkung mengikuti tepi jalan.',
  'Susunan jalan dan taman dilihat dari atas.',
  'Huruf ITS di depan bedeng rendah.',
  'Tanaman di bawah balok papan nama.',
  'Lambang ITS di ujung deretan huruf.',
  'Arah masuk dari jembatan Mulyosari.',
  'Kanal memisahkan bundaran dan permukiman.',
  'Tepi jalan menuju jembatan.',
  'Dari tepi taman · seret untuk melihat sekeliling.',
  'Kawasan dari selatan: permukiman, kanal, dan menara latar.',
  'Arah Pakuwon: dinding papan nama di kiri mulut jalan, menara di kejauhan.',
  'Arah ITS: median bertugu iTS dan pohon peneduh di kedua sisi.'
];
const itinerary=[8,0,2,5,7,3,11,9,12,13,14];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let panorama=false,resumeTour=false;
let yaw,pitch,radius,focus=new T.Vector3(),transition=null,playing=false,automatic=false,dwell=0,dusk=false;
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
function state(el,on){el.setAttribute('aria-pressed',String(on))}
function stopTour(){resumeTour=false;playing=false;state(play,false);play.textContent='Mulai tur';dwell=0}
function stopOrbit(){automatic=false;state(orbit,false)}

function setView(i,instant=false){
  selector.selectedIndex=i;
  $('caption').textContent=captions[i];
  const [az,elev,dist,x,y,z]=presets[i],dest=new T.Vector3(x,y,z),aspect=camera.aspect;
  let target=dist;
  if(i===3)target=Math.max(dist,18.8/(Math.tan(camera.fov*Math.PI/360)*aspect));
  else if(aspect<.85)target*=Math.min(1.6,.88/aspect);
  if(i===11||panorama)instant=true;
  panorama=i===11;
  if(panorama){transition=null;yaw=.58;pitch=.02;radius=1;return}
  if(instant||reduced.matches){yaw=az;pitch=elev;radius=target;focus.copy(dest);transition=null;return}
  const delta=Math.atan2(Math.sin(az-yaw),Math.cos(az-yaw));
  // Transisi 1,6 detik: smoothstep t²(3−2t) dengan lengkungan kecil di tengah jalur.
  transition={
    start:performance.now(),az:yaw,delta,elev:pitch,toElev:elev,r:radius,toR:target,origin:focus.clone(),dest,
    lift:Math.min(.27,focus.distanceTo(dest)*.009+Math.abs(delta)*.065)
  };
}
function manual(){stopTour();stopOrbit();transition=null}
function choose(i){stopTour();stopOrbit();setView(i)}

selector.onchange=()=>choose(selector.selectedIndex);
$('prev').onclick=()=>choose((selector.selectedIndex+presets.length-1)%presets.length);
$('next').onclick=()=>choose((selector.selectedIndex+1)%presets.length);
$('reset').onclick=()=>choose(0);
orbit.onclick=()=>{stopTour();transition=null;automatic=!automatic;state(orbit,automatic)};
play.onclick=()=>{
  if(playing){stopTour();resumeTour=true;transition=null;return}
  stopOrbit();
  playing=true;
  state(play,true);
  play.textContent='Jeda tur';
  dwell=0;
  setView(resumeTour?selector.selectedIndex:itinerary[0]);
  resumeTour=false;
};

let night=false;
// Satu pintu masuk perubahan waktu: perbarui lampu 3D, kubah langit, lalu status tombol Siang/Sore/Malam.
function applyLight(){
  const info=cahayaPadaJam(jamCahaya);
  dusk=info.dusk;
  night=info.night;
  area.setSky(dusk,night,info.top,info.horizon);
  if(kawasan.userData.setNight)kawasan.userData.setNight(night);
  document.querySelectorAll('#tod button').forEach(b=>state(b,(+b.dataset.m)===(night?2:dusk?1:0)));
  if(typeof onLightMode==='function')onLightMode();
}
document.querySelectorAll('#tod button').forEach(b=>b.onclick=()=>{
  jamCahaya=[12,18,21][+b.dataset.m];
  applyLight();
});

// ---- objek penting: daftar, label melayang, dan cincin sorot ----
const ct=kawasan.userData.contoh||{},g3=kawasan.userData.gapura3,gp=kawasan.userData.gapura;
const POI=[
  ['Bundaran & tugu ITS','Tugu dan taman bundaran di pusat kawasan.',0,2,0,60,.5],
  ['Logo ITS (lambang & huruf)','Lambang ITS di ujung deretan huruf papan nama.',-20.6,3.55,-21.3,9,.1,.7],
  ['Logo Pakuwon City Mall','Dinding papan nama Pakuwon City Mall di tepi kanal, berpagar tembok dan semak.',-45,2,34,34,.28],
  ['Jembatan Mulyosari','Jembatan ke arah Mulyosari: sedikit menanjak seperti gundukan.',4,2,48,40,.3],
  ['Semak & tembok tepi kanal','Tembok rendah dan semak rapat dari jembatan Mulyosari sampai logo Pakuwon.',-52,1,37,48,.55],
  ['Pos jaga','Pos jaga beratap merah di mulut jalan kecil (Jl. Tegal Mulyorejo).',24.5,1.5,14.5,17,.2,null,1],
  ['Gapura RT/RW & tembok gang','Gapura masuk kampung; tembok pembatas gang dan kanal di sampingnya.',gp?gp[0]+14:70,1.5,gp?gp[1]+8:30,34,.25,null,1],
  ['Gapura tiga pilar','Gapura melengkung bertiga pilar setelah jembatan arah Pakuwon; pilar tengah di median.',g3?g3[0]:-198,5,g3?g3[1]:34,40,.18,null,1],
  ['Jembatan Pakuwon Mall','Jembatan Jl. Kejawan Putih Tambak di atas kanal, arah Pakuwon Mall.',-135,2,26,75,.28],
  ['Lampu jalan','Lampu jalan lengan ganda di tepi jalan.',ct.lampu?ct.lampu.x:50,5,ct.lampu?ct.lampu.z:-30,16,.12],
  ['Tiang listrik','Tiang listrik beton dengan kabel melintang jalan.',ct.tiang?ct.tiang.x:55,5,ct.tiang?ct.tiang.z:-30,16,.12],
  ['Apartemen Pakuwon (latar)','Dua menara Pakuwon di kejauhan, arah timur.',-421,25,8,170,.12],
  ['Apartemen Olive Tower (Mulyosari)','Menara apartemen tinggi di Mulyosari, arah utara.',130,55,183,230,.12],
  ['Gedung FKK / Science Building','Gedung FKK (Science Building) dan sekitarnya di sisi jalan ke ITS.',114,6,-71,80,.3],
  ['Jalan arah ITS (median)','Median bersemak bundaran lalu palem selang-seling semak.',60,1,-18,55,.35],
  ['Jalan arah Pakuwon (median)','Median arah Pakuwon Mall.',-45,1,5,60,.35]
];
const poiSel=$('poi'),baseCount=presets.length;
POI.forEach((p,i)=>{
  const [nm,ds,x,y,z,r,el,az0,fl]=p;
  const yaw=Math.atan2(-x,-z||-.001),az=az0!=null?az0:(Math.hypot(x,z)<6)?.5:yaw+(fl?.55:0);
  presets.push([az,el,r,x,y,z]);
  captions.push(nm+' — '+ds);
  const o=document.createElement('option');
  o.value=String(baseCount+i);
  o.textContent=nm;
  poiSel.appendChild(o);
  const o2=document.createElement('option');
  o2.textContent=nm;
  ($('viewPoiGroup')||selector).appendChild(o2);
});
poiSel.onchange=()=>{
  if(poiSel.value!=='')choose(+poiSel.value);
  poiSel.selectedIndex=0;
};
const tagBox=$('tags'),tags=POI.map(p=>{
  const d=document.createElement('div');
  d.className='tag';
  d.textContent=p[0];
  d.style.display='none';
  tagBox.appendChild(d);
  return d;
});
let showTags=false;
$('labels').onclick=()=>{
  showTags=!showTags;
  state($('labels'),showTags);
  if(!showTags)tags.forEach(t=>t.style.display='none');
};
const tv=new T.Vector3();
function updatePOI(time){
  const si=selector.selectedIndex-baseCount,on=si>=0&&si<POI.length;
  for(let i=0;i<POI.length;i++){
    const t=tags[i];
    t.classList.toggle('on',i===si);
    if(!showTags&&i!==si){t.style.display='none';continue}
    // Offset Y tiap POI berbeda supaya label tidak menutupi atap atau menara objeknya.
    const p=POI[i];
    const offsetY=p[0].startsWith('Apartemen Pakuwon')?22
      :p[0].startsWith('Apartemen Olive')?80
      :p[0].startsWith('Gedung')?10
      :p[0]==='Gapura tiga pilar'?9:3;
    tv.set(p[2],p[3]+offsetY,p[4]).project(typeof activeCam==='function'?activeCam():camera);
    if(tv.z>1||tv.z<-1||Math.abs(tv.x)>1.1||Math.abs(tv.y)>1.1){t.style.display='none';continue}
    t.style.display='block';
    t.style.left=((tv.x+1)/2*innerWidth)+'px';
    t.style.top=((1-tv.y)/2*innerHeight)+'px';
  }
}

let activity=!reduced.matches;
state($('breeze'),activity);
$('breeze').onclick=()=>{activity=!activity;state($('breeze'),activity)};

const pointers=new Map();
let span=0;
canvas.onpointerdown=e=>{
  manual();
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId,[e.clientX,e.clientY]);
  span=0;
};
canvas.onpointermove=e=>{
  const prev=pointers.get(e.pointerId);
  if(!prev)return;
  pointers.set(e.pointerId,[e.clientX,e.clientY]);
  if(pointers.size===2){
    const [a,b]=pointers.values(),d=Math.hypot(a[0]-b[0],a[1]-b[1]);
    if(!panorama&&span&&d)radius=clamp(radius*span/d,3.5,150);
    span=d;
  }else{
    yaw-=(e.clientX-prev[0])*.006;
    pitch=clamp(pitch+(e.clientY-prev[1])*.005,panorama?-.60:.025,panorama?.75:1.54);
  }
};
canvas.onpointerup=canvas.onpointercancel=e=>{pointers.delete(e.pointerId);span=0};
canvas.onwheel=e=>{
  e.preventDefault();
  manual();
  if(panorama)return;
  radius=clamp(radius*Math.exp(e.deltaY*.0012),3.5,150);
};

function resize(){
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
  if(typeof updateOrthoFrustum==='function')updateOrthoFrustum();
}
onresize=resize;
resize();
setView(0,true);

function draw(){
  if(panorama){
    area.dome.visible=true;
    camera.position.set(6.9,2.62,6.1);
    camera.lookAt(
      camera.position.x+sin(yaw)*cos(pitch),
      camera.position.y+sin(pitch),
      camera.position.z+cos(yaw)*cos(pitch)
    );
    renderer.render(scene,camera);
    return;
  }
  // Koordinat bola kamera orbit:
  // posisi = fokus + radius·(sin yaw·cos pitch, sin pitch, cos yaw·cos pitch).
  // Ortografik memakai posisi yang sama dengan frustum baru; kubah langit disembunyikan.
  camera.position.set(
    radius*sin(yaw)*cos(pitch),
    radius*sin(pitch),
    radius*cos(yaw)*cos(pitch)
  ).add(focus);
  camera.lookAt(focus);
  const pakaiOrtho=typeof orthoAktif!=='undefined'&&orthoAktif;
  if(pakaiOrtho){
    orthoCam.position.copy(camera.position);
    orthoCam.lookAt(focus);
    updateOrthoFrustum();
    area.dome.visible=false;
  }else{
    area.dome.visible=true;
  }
  renderer.render(scene,typeof activeCam==='function'?activeCam():camera);
}

$('photo').onclick=()=>{
  draw();
  canvas.toBlob(blob=>{
    if(!blob)return;
    const u=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=u;
    a.download='ITS-'+selector.value.replaceAll(' ','-')+(night?'-malam':dusk?'-senja':'')+'.jpg';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(u),30000);
  },'image/jpeg',.94);
};

const frameHooks=[];
let previous=0;
renderer.setAnimationLoop(time=>{
  const dt=previous?Math.min(.25,Math.max(0,(time-previous)/1000)):0;
  previous=time;
  if(document.hidden)return;
  if(transition){
    const a=transition,t=clamp((time-a.start)/1600,0,1),k=t*t*(3-2*t);
    yaw=a.az+a.delta*k;
    pitch=a.elev+(a.toElev-a.elev)*k+a.lift*Math.sin(Math.PI*k);
    radius=a.r+(a.toR-a.r)*k;
    focus.lerpVectors(a.origin,a.dest,k);
    if(t===1)transition=null;
  }else if(playing){
    dwell+=dt;
    if(dwell>=4.4){
      dwell=0;
      const k=itinerary.indexOf(selector.selectedIndex)+1;
      if(k>=itinerary.length)stopTour();else setView(itinerary[k]);
    }
  }
  if(automatic)yaw+=dt*.13;
  if(activity)area.update(dt);
  if(kawasan.userData.tick)kawasan.userData.tick(dt);
  for(const f of frameHooks)f(dt);
  draw();
  updatePOI(time);
});
