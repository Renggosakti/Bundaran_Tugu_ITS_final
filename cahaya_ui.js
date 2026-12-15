// Panel waktu: slider jam 0-24 dan timelapse mengatur posisi matahari, langit,
// eksposur, dan lampu (menyala 17.30-05.00). Tombol Siang/Sore/Malam jadi preset jam.
const panelCahaya=$('cahaya'),uiJam=$('jam'),uiJamOut=$('jamOut'),uiTimelapse=$('timelapse');
function cahayaFormatJam(jam){
  if(jam>=24)return '24:00';
  const h=Math.floor(jam),m=Math.round((jam-h)*60);
  return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0');
}
function syncLightUI(){
  uiJam.value=jamCahaya;
  uiJamOut.textContent=cahayaFormatJam(jamCahaya);
}
// Dipanggil dari applyLight() setiap preset, slider, atau timelapse mengubah jam.
function onLightMode(){syncLightUI()}
let timelapseOn=false,timelapseAcc=0;
const TIMELAPSE_SPEED=0.5; // jam per detik: 1 detik = 30 menit, siklus 24 jam = 48 detik
function setTimelapse(on){
  timelapseOn=on;timelapseAcc=0;
  state(uiTimelapse,on);
  uiTimelapse.textContent=on?'Jeda timelapse':'Mulai timelapse';
}
uiTimelapse.onclick=()=>setTimelapse(!timelapseOn);
uiJam.addEventListener('input',()=>{setTimelapse(false);jamCahaya=+uiJam.value;applyLight()});
document.querySelectorAll('#tod button').forEach(b=>b.addEventListener('click',()=>setTimelapse(false)));
// Majukan waktu memakai dt dari loop render; diperbarui ~20 kali per detik agar ringan.
frameHooks.push(dt=>{
  if(!timelapseOn)return;
  timelapseAcc+=dt;
  if(timelapseAcc<0.05)return;
  jamCahaya=(jamCahaya+timelapseAcc*TIMELAPSE_SPEED)%24;
  timelapseAcc=0;
  applyLight();
});
panelCahaya.open=innerWidth>680;
syncLightUI();
