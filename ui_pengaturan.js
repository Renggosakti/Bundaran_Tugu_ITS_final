// Tata letak UI: accordion panel Pengaturan, bottom sheet mobile, dan tombol Escape.
// Tidak mengubah logika 3D; hanya mengatur buka/tutup node panel yang sudah ada.
const panelPengaturan=$('pengaturan');
const tombolPengaturan=$('tombolPengaturan');
const isiPengaturan=$('pengaturanIsi');
const mediaSempit=matchMedia('(max-width:680px)');
const headerAccordion=[...panelPengaturan.querySelectorAll('.acc-header')];
let pengaturanBuka=!mediaSempit.matches;

function aturBagian(header,open){
  header.setAttribute('aria-expanded',String(open));
  const body=$(header.getAttribute('aria-controls'));
  if(body)body.hidden=!open;
}

function tutupBagianLain(kecuali){
  for(const h of headerAccordion){
    if(h===kecuali)continue;
    if(h.id==='statistik'){
      if(typeof statOn!=='undefined'&&statOn&&typeof toggleStatistik==='function')toggleStatistik(false);
      else aturBagian(h,false);
    }else{
      aturBagian(h,false);
    }
  }
}

function aturPanel(buka){
  pengaturanBuka=!!buka;
  tombolPengaturan.setAttribute('aria-expanded',String(pengaturanBuka));
  isiPengaturan.hidden=!pengaturanBuka;
  panelPengaturan.classList.toggle('terbuka',pengaturanBuka);
  panelPengaturan.classList.toggle('lipat',!pengaturanBuka);
}

// Dipanggil statistik.js saat tombol Performa/#statistik atau F mengubah status.
function onStatistikToggle(on){
  const h=$('statistik');
  aturBagian(h,on);
  if(on){
    for(const other of headerAccordion)if(other!==h)aturBagian(other,false);
    if(!pengaturanBuka)aturPanel(true);
  }
}

for(const h of headerAccordion){
  if(h.id==='statistik')continue;
  h.addEventListener('click',()=>{
    const buka=h.getAttribute('aria-expanded')!=='true';
    if(buka){
      tutupBagianLain(h);
      aturBagian(h,true);
    }else{
      aturBagian(h,false);
    }
  });
}

tombolPengaturan.onclick=()=>aturPanel(!pengaturanBuka);
mediaSempit.addEventListener('change',()=>aturPanel(!mediaSempit.matches));

// Pastikan status awal semua bagian konsisten dengan atribut di HTML.
for(const h of headerAccordion)aturBagian(h,h.getAttribute('aria-expanded')==='true');
aturPanel(pengaturanBuka);

addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  const bantuan=$('bantuan');
  if(bantuan&&!bantuan.hidden){
    if(typeof toggleHelp==='function')toggleHelp(false);
    else bantuan.hidden=true;
    return;
  }
  if(pengaturanBuka){
    aturPanel(false);
    tombolPengaturan.focus();
  }
});
