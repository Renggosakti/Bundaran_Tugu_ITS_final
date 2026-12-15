// Panel kontrol cahaya: slider matahari, langit, lampu taman, eksposur,
// bayangan, dan kualitas peta bayangan. Semua nilai mengubah objek tiga.js langsung.
const panelCahaya=$('cahaya');
const uiAz=$('sunAz'),uiEl=$('sunEl'),uiSunInt=$('sunInt'),uiSkyInt=$('skyInt'),uiLampInt=$('lampInt'),uiExposure=$('exposure'),uiCastShadow=$('castShadow'),uiShadowSize=$('shadowSize'),uiLightList=$('lightList');
const uiOut={az:$('sunAzOut'),el:$('sunElOut'),sun:$('sunIntOut'),sky:$('skyIntOut'),lamp:$('lampIntOut'),exp:$('exposureOut')};
const cahayaClamp=(v,min,max)=>Math.min(max,Math.max(min,v));
const cahayaNum=(v,n=2)=>{const s=(+v).toFixed(n);return s.includes('.')?s.replace(/\.?0+$/,''):s};

// Posisi matahari dihitung dari sudut bola: azimut 0° searah +Z, elevasi dari horizon.
function cahayaSetSun(){
  const az=+uiAz.value*Math.PI/180,el=+uiEl.value*Math.PI/180,d=50;
  sun.position.set(d*Math.cos(el)*Math.sin(az),d*Math.sin(el),d*Math.cos(el)*Math.cos(az));
  area.setSky(dusk,night);
}
function cahayaSunAngles(){
  const p=sun.position,len=p.length()||1;
  const el=Math.asin(cahayaClamp(p.y/len,-1,1))*180/Math.PI;
  let az=Math.atan2(p.x,p.z)*180/Math.PI;if(az<0)az+=360;
  return [az,el];
}
function cahayaOutputs(){
  uiOut.az.textContent=cahayaNum(uiAz.value,0)+'°';
  uiOut.el.textContent=cahayaNum(uiEl.value,0)+'°';
  uiOut.sun.textContent=cahayaNum(uiSunInt.value);
  uiOut.sky.textContent=cahayaNum(uiSkyInt.value);
  uiOut.lamp.textContent=cahayaNum(uiLampInt.value,0);
  uiOut.exp.textContent=cahayaNum(uiExposure.value);
}
function cahayaLightList(){
  const n={Directional:0,Hemisphere:0,Point:0,Spot:0};
  scene.traverse(o=>{if(o.isDirectionalLight)n.Directional++;else if(o.isHemisphereLight)n.Hemisphere++;else if(o.isPointLight)n.Point++;else if(o.isSpotLight)n.Spot++});
  uiLightList.textContent=`Directional ×${n.Directional} · Hemisphere ×${n.Hemisphere} · Point ×${n.Point} · Spot ×${n.Spot}`;
}
function syncLightUI(){
  const [az,el]=cahayaSunAngles();
  uiAz.value=Math.round(az);
  uiEl.value=Math.round(cahayaClamp(el,3,88));
  uiSunInt.value=cahayaClamp(sun.intensity,0,4);
  uiSkyInt.value=cahayaClamp(sky.intensity,0,3);
  uiLampInt.value=cahayaClamp(uplights.length?uplights[0].intensity:0,0,60);
  uiExposure.value=cahayaClamp(renderer.toneMappingExposure,.5,2);
  uiCastShadow.checked=sun.castShadow;
  uiShadowSize.value=String(sun.shadow.mapSize.x);
  cahayaOutputs();
  cahayaLightList();
}
// Dipanggil dari applyLight() setiap mode Siang/Sore/Malam berubah.
function onLightMode(){syncLightUI()}

function cahayaShadowRefresh(){
  scene.traverse(o=>{
    const list=Array.isArray(o.material)?o.material:[o.material];
    for(const m of list)if(m)m.needsUpdate=true;
  });
}
uiAz.addEventListener('input',()=>{cahayaSetSun();cahayaOutputs()});
uiEl.addEventListener('input',()=>{cahayaSetSun();cahayaOutputs()});
uiSunInt.addEventListener('input',()=>{sun.intensity=+uiSunInt.value;cahayaOutputs()});
uiSkyInt.addEventListener('input',()=>{sky.intensity=+uiSkyInt.value;cahayaOutputs()});
uiLampInt.addEventListener('input',()=>{const v=+uiLampInt.value;for(const lamp of uplights)lamp.intensity=v;cahayaOutputs()});
uiExposure.addEventListener('input',()=>{renderer.toneMappingExposure=+uiExposure.value;cahayaOutputs()});
uiCastShadow.addEventListener('change',()=>{sun.castShadow=uiCastShadow.checked;cahayaShadowRefresh()});
uiShadowSize.addEventListener('change',()=>{
  const n=+uiShadowSize.value;
  if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}
  sun.shadow.mapSize.set(n,n);
});
$('lightReset').onclick=()=>applyLight();
panelCahaya.open=innerWidth>680;
syncLightUI();
