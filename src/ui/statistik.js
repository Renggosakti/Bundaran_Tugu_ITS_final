// Kartu statistik performa: FPS, ms/frame, draw call, segitiga, geometri, tekstur.
// Sampel dihitung dengan performance.now() tiap ±250 ms (±4 kali per detik).
const statBtn=$('statistik'),statPanel=$('statPanel');
const statOut={fps:$('statFps'),ms:$('statMs'),calls:$('statCalls'),tris:$('statTris'),geo:$('statGeo'),tex:$('statTex')};
let statOn=false,statFrames=0,statWindow=0;
function toggleStatistik(force){
  const on=force!=null?!!force:!statOn;
  statOn=on;
  state(statBtn,statOn);
  statPanel.hidden=!statOn;
  if(on){statFrames=0;statWindow=performance.now()}
  if(typeof onStatistikToggle==='function')onStatistikToggle(statOn);
}
statBtn.onclick=()=>toggleStatistik();
frameHooks.push(()=>{
  if(!statOn)return;
  statFrames++;
  const now=performance.now(),elapsed=now-statWindow;
  if(elapsed<250)return;
  statOut.fps.textContent=String(Math.round(statFrames*1000/elapsed));
  statOut.ms.textContent=(elapsed/statFrames).toFixed(1);
  statOut.calls.textContent=String(renderer.info.render.calls);
  statOut.tris.textContent=String(renderer.info.render.triangles);
  statOut.geo.textContent=String(renderer.info.memory.geometries);
  statOut.tex.textContent=String(renderer.info.memory.textures);
  statFrames=0;statWindow=now;
});
