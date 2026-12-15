// Kamera ortografik dan kontrol keyboard untuk S3.
// Proyeksi ortografik memakai posisi kamera perspektif yang sama, dengan frustum
// dari radius dan fov; kubah langit disembunyikan karena shader-nya perspektif.

const projBtn=$('proj');
const orthoCam=new T.OrthographicCamera(-1,1,1,-1,.1,1600);
let orthoAktif=false;
function activeCam(){return orthoAktif&&!panorama?orthoCam:camera}
// Frustum ortografik mengikuti fov dan radius kamera perspektif agar ukuran objek tetap konsisten.
function updateOrthoFrustum(){
  const h=radius*Math.tan(camera.fov*Math.PI/360),w=h*camera.aspect;
  orthoCam.left=-w;orthoCam.right=w;orthoCam.top=h;orthoCam.bottom=-h;
  orthoCam.updateProjectionMatrix();
}
function setOrtho(on){
  if(panorama)return;
  orthoAktif=!!on;
  state(projBtn,orthoAktif);
  area.dome.visible=!orthoAktif;
  if(orthoAktif)updateOrthoFrustum();
}
projBtn.onclick=()=>setOrtho(!orthoAktif);

// ---- keyboard: gerak kontinu lewat keysDown + frameHooks, pintasan sekali tekan ----
const keysDown=new Set();
let shiftDown=false;
const helpPanel=$('bantuan');
function toggleHelp(force){helpPanel.hidden=force!=null?!force:!helpPanel.hidden}
$('tutupBantuan').onclick=()=>toggleHelp(false);

function aksiGerak(e){
  const c=e.code||'',k=(e.key||'').toLowerCase();
  if(c==='ArrowLeft'||k==='arrowleft')return 'putarKiri';
  if(c==='ArrowRight'||k==='arrowright')return 'putarKanan';
  if(c==='ArrowUp'||k==='arrowup')return 'putarNaik';
  if(c==='ArrowDown'||k==='arrowdown')return 'putarTurun';
  if(c==='KeyW'||k==='w')return 'maju';
  if(c==='KeyS'||k==='s')return 'mundur';
  if(c==='KeyA'||k==='a')return 'geserKiri';
  if(c==='KeyD'||k==='d')return 'geserKanan';
  if(c==='KeyE'||k==='e')return 'atas';
  if(c==='KeyQ'||k==='q')return 'bawah';
  if(c==='Equal'||c==='NumpadAdd'||k==='+'||k==='=')return 'dekat';
  if(c==='Minus'||c==='NumpadSubtract'||k==='-'||k==='_')return 'jauh';
  return null;
}
function isIgnoredTarget(e){
  const t=e.target,tag=t&&t.tagName?t.tagName.toLowerCase():'';
  if(tag==='input'||tag==='select'||tag==='textarea'||(t&&t.isContentEditable))return true;
  const sp=e.code==='Space'||e.key===' '||e.key==='Spacebar';
  if(sp&&tag==='button')return true;
  return false;
}
function pilihWaktu(mode){document.querySelector(`#tod button[data-m="${mode}"]`)?.click()}
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(isIgnoredTarget(e))return;
  shiftDown=e.shiftKey;
  const gerak=aksiGerak(e);
  if(gerak){manual();keysDown.add(gerak);e.preventDefault();return}
  if(e.repeat)return;
  const c=e.code||'',k=(e.key||'').toLowerCase();
  if(c==='Space'||k===' '||k==='spacebar'){e.preventDefault();play.click();return}
  if(c==='KeyO'||k==='o'){e.preventDefault();setOrtho(!orthoAktif);return}
  if(c==='KeyL'||k==='l'){e.preventDefault();$('labels').click();return}
  if(c==='KeyR'||k==='r'){e.preventDefault();$('reset').click();return}
  if(c==='KeyH'||k==='h'){e.preventDefault();toggleHelp();return}
  if(c==='KeyF'||k==='f'){e.preventDefault();if(typeof toggleStatistik==='function')toggleStatistik();return}
  if(c==='Digit1'||c==='Numpad1'||k==='1'){e.preventDefault();pilihWaktu(0);return}
  if(c==='Digit2'||c==='Numpad2'||k==='2'){e.preventDefault();pilihWaktu(1);return}
  if(c==='Digit3'||c==='Numpad3'||k==='3'){e.preventDefault();pilihWaktu(2);return}
});
addEventListener('keyup',e=>{
  shiftDown=e.shiftKey;
  if(e.key==='Shift')shiftDown=false;
  const gerak=aksiGerak(e);
  if(gerak)keysDown.delete(gerak);
});
addEventListener('blur',()=>{keysDown.clear();shiftDown=false});

// Kecepatan gerak keyboard: orbit (rad/s), geser (m/s), naik-turun (m/s), zoom (/s).
// Shift menggandakan kecepatan. Di panorama kamera tetap di tempat: WASD dan panah memutar pandangan.
const KECEPATAN={yaw:1.4,pitch:.9,zoom:1.1,geser:14,vertikal:8};
const BATAS_GESER=180,BATAS_TINGGI=[0,120];
frameHooks.push(dt=>{
  if(!keysDown.size)return;
  const pkiri=keysDown.has('putarKiri'),pkanan=keysDown.has('putarKanan'),pnaik=keysDown.has('putarNaik'),pturun=keysDown.has('putarTurun');
  const maju=keysDown.has('maju'),mundur=keysDown.has('mundur'),gkiri=keysDown.has('geserKiri'),gkanan=keysDown.has('geserKanan');
  const atas=keysDown.has('atas'),bawah=keysDown.has('bawah'),dekat=keysDown.has('dekat'),jauh=keysDown.has('jauh');
  if(!(pkiri||pkanan||pnaik||pturun||maju||mundur||gkiri||gkanan||atas||bawah||dekat||jauh))return;
  manual();
  const faktor=shiftDown?2:1;
  if(panorama){
    const kiri=pkiri||gkiri,kanan=pkanan||gkanan,naik=pnaik||maju,turun=pturun||mundur;
    if(kiri!==kanan)yaw+=(kanan?1:-1)*KECEPATAN.yaw*dt*faktor;
    if(naik!==turun)pitch=clamp(pitch+(naik?1:-1)*KECEPATAN.pitch*dt*faktor,-.60,.75);
    return;
  }
  if(pkiri!==pkanan)yaw+=(pkanan?1:-1)*KECEPATAN.yaw*dt*faktor;
  if(pnaik!==pturun)pitch=clamp(pitch+(pnaik?1:-1)*KECEPATAN.pitch*dt*faktor,.025,1.54);
  if(dekat!==jauh)radius=clamp(radius*Math.exp((jauh?1:-1)*KECEPATAN.zoom*dt*faktor),3.5,150);
  const langkah=KECEPATAN.geser*dt*faktor;
  const depan=(maju?1:0)-(mundur?1:0),samping=(gkanan?1:0)-(gkiri?1:0);
  if(depan||samping){
    // Vektor depan/kanan horizontal dari yaw; focus dan kamera ikut bergeser (pan).
    const fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw);
    focus.x=clamp(focus.x+(fx*depan+rx*samping)*langkah,-BATAS_GESER,BATAS_GESER);
    focus.z=clamp(focus.z+(fz*depan+rz*samping)*langkah,-BATAS_GESER,BATAS_GESER);
  }
  if(atas!==bawah)focus.y=clamp(focus.y+(atas?1:-1)*KECEPATAN.vertikal*dt*faktor,BATAS_TINGGI[0],BATAS_TINGGI[1]);
});
