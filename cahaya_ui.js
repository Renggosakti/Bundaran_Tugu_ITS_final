// Panel waktu: slider jam 0-24 mengatur posisi matahari, langit, eksposur,
// dan lampu (menyala 17.30-05.00). Tombol Siang/Sore/Malam menjadi preset jam.
const panelCahaya=$('cahaya'),uiJam=$('jam'),uiJamOut=$('jamOut');
function cahayaFormatJam(jam){
  if(jam>=24)return '24:00';
  const h=Math.floor(jam),m=Math.round((jam-h)*60);
  return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0');
}
function syncLightUI(){
  uiJam.value=jamCahaya;
  uiJamOut.textContent=cahayaFormatJam(jamCahaya);
}
// Dipanggil dari applyLight() setiap preset atau slider mengubah jam.
function onLightMode(){syncLightUI()}
uiJam.addEventListener('input',()=>{jamCahaya=+uiJam.value;applyLight()});
panelCahaya.open=innerWidth>680;
syncLightUI();
