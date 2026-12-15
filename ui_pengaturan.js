// Tata letak UI: accordion panel Pengaturan dan bottom sheet mobile.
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

function aturPanel(buka){
  pengaturanBuka=!!buka;
  tombolPengaturan.setAttribute('aria-expanded',String(pengaturanBuka));
  isiPengaturan.hidden=!pengaturanBuka;
  panelPengaturan.classList.toggle('terbuka',pengaturanBuka);
  panelPengaturan.classList.toggle('lipat',!pengaturanBuka);
}

// Dipanggil statistik.js saat tombol Performa/#statistik mengubah status.
function onStatistikToggle(on){
  aturBagian($('statistik'),on);
  if(on&&!pengaturanBuka)aturPanel(true);
}

// Setiap bagian dapat dibuka/ditutup secara independen (boleh beberapa terbuka bersamaan).
for(const h of headerAccordion){
  if(h.id==='statistik')continue;
  h.addEventListener('click',()=>{
    aturBagian(h,h.getAttribute('aria-expanded')!=='true');
  });
}

tombolPengaturan.onclick=()=>aturPanel(!pengaturanBuka);
mediaSempit.addEventListener('change',()=>aturPanel(!mediaSempit.matches));

// Pastikan status awal semua bagian konsisten dengan atribut di HTML.
for(const h of headerAccordion)aturBagian(h,h.getAttribute('aria-expanded')==='true');
aturPanel(pengaturanBuka);
