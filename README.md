# Bundaran ITS - Mulyosari

Visualisasi 3D interaktif kawasan Bundaran Tugu ITS (Gerbang Mulyosari), Surabaya. Proyek ini memodelkan tugu berfacet, pelat tembaga berlubang, papan nama kampus, lanskap taman, serta lingkungan sekitar dari data OpenStreetMap, lalu memvisualisasikannya dengan three.js r160 tanpa bundler dan tanpa server.

**Anggota kelompok:**

| Nama | NRP |
|---|---|
| Arya Rangga Putra Pratama | 5025241072 |
| Hisyam Syafa Raditya | 5025241130 |
| Muhammad Hilman Azhar | 5025241264 |
| A. Wildan Kevin Assyauqi | 5025241265 |

- Video demo: _(isi tautan)_
- Presentasi: _(isi tautan)_
- Pembuat utama: **Arya Rangga Putra Pratama** dan **Muhammad Hilman Azhar**; dua anggota lain mengerjakan bagian pendukung (lihat [Kontribusi Anggota](#kontribusi-anggota)).

## Cara Menjalankan

1. Buka `index.html` (atau `Bundaran_ITS_offline.html`) langsung di Chrome, Edge, atau Firefox terbaru (klik dua kali; berjalan lewat `file://`).
2. Tidak perlu server, instalasi, atau koneksi internet. Pastikan WebGL aktif di browser.
3. Versi satu berkas tersedia di `Bundaran_ITS_offline.html` (semua `<script src>` sudah di-inline).
4. Setelah mengubah berkas JS, bangun ulang versi offline dengan:

   ```bash
   python3 tools/bundle_offline.py
   ```

   Python 3 hanya diperlukan untuk build ulang; untuk menjalankan aplikasi tidak diperlukan.

## Kontrol

### Mouse dan sentuh

| Aksi | Fungsi |
|---|---|
| Seret mouse kiri / satu jari | Orbit kamera (yaw dan pitch). Di Panorama: melihat sekeliling dari titik tetap. |
| Roda mouse / cubit dua jari | Zoom (jarak 3,5–150). Tidak aktif di mode Panorama. |

### Keyboard

Hanya untuk menggerakkan kamera. Shortcut diabaikan saat fokus berada di `input`, `select`, atau `textarea`.

| Tombol | Fungsi |
|---|---|
| `W` `A` `S` `D` | Geser kamera maju/mundur/kiri/kanan. Di Panorama: memutar pandangan. |
| `←` `↑` `→` `↓` | Orbit kamera (yaw dan pitch). |
| `Q` / `E` | Turunkan / naikkan posisi kamera. Tidak aktif di Panorama. |
| `Shift` | Gerakan menjadi 2× lebih cepat. |

Panduan keyboard juga tampil di panel kiri pada layar lebar.

### Panel kamera kiri

| Kontrol | Fungsi |
|---|---|
| Objek penting | Memilih salah satu dari 16 titik penting dan memfokuskan kamera ke sana. |
| `‹` / `›` | Sudut sebelumnya / berikutnya (15 sudut kamera + 16 objek penting). |
| Sudut kamera | Dropdown dengan dua grup: **Sudut kamera** (15 preset) dan **Objek penting** (16 POI). |
| Mulai tur / Jeda tur | Menjalankan tur otomatis mengikuti rute preset; jeda/kembali. |
| Orbit | Memutar kamera mengelilingi fokus secara otomatis. |
| Reset | Kembali ke sudut awal (`Perspektif kawasan`). |
| Caption | Penjelasan singkat sudut/objek yang sedang dilihat. |

### Panel Pengaturan kanan atas

Panel dapat dilipat menjadi tombol **Pengaturan**. Di layar ≤680 px panel menjadi bottom sheet yang dibuka dari tombol tersebut. Ketiga bagian dapat dibuka bersamaan.

- **Waktu & Cahaya**
  - Segmented **Siang | Sore | Malam** (preset jam 12.00 / 18.00 / 21.00).
  - Slider **Waktu** 0–24 jam (langkah 15 menit).
  - **Mulai timelapse / Jeda timelapse**: memajukan waktu otomatis 1 jam per detik (satu siklus 24 jam = 24 detik). Timelapse berhenti saat slider atau preset waktu diubah.
  - Catatan: lampu taman, lampu jalan, dan sorot lambang menyala pukul 17.30–05.00.
- **Tampilan**
  - **Proyeksi**: Perspektif / Ortografis.
  - **Label objek**: menampilkan/menyembunyikan 16 label objek penting.
  - **Angin dan air**: mengaktifkan/menonaktifkan animasi awan, goyangan daun, dan riak air. Default selalu aktif (tetap aktif meskipun `prefers-reduced-motion`).
  - **Simpan foto**: mengunduh tangkapan kanvas sebagai JPEG.
- **Performa**
  - Statistik FPS, ms/frame, draw call, jumlah segitiga, geometri, dan tekstur; diperbarui sekitar 4 kali per detik saat bagian ini dibuka.

## Fitur per Item Rubrik

### Pemodelan dan fidelity

- **Tugu dan papan nama** (`src/dunia/scene.js`): `shaft()` membentuk tiang berfacet dari 10 tingkat heksagonal; `foldedScreen()` membuat 12 layar tembaga terlipat berlubang dengan triangulasi `tracedPiercings` (`THREE.ShapeUtils.triangulateShape`); `roundaboutSign()` membuat rambu bundaran; `signBeam()`, `stonePier()`, `lettering()` membuat balok papan nama, pilar batu, dan huruf timbul; `crestBody`/`crestPlane` memasang lambang ITS.
- **Taman dan paving** (`src/dunia/scene.js`): `sector()`, `slopedBed()`, `riser()`, `pavingBand()`, `curvedBand()`, `gardenShoot()` + `InstancedMesh` semak, dan tajuk pohon latar (`crownGeo`, `canopy`).
- **Lingkungan OSM** (`src/dunia/kawasan_osm.js`): `buatKawasanOSM()` membangun bangunan, jalan, kanal, gapura, jembatan, tiang, kabel, dan kendaraan dari data OSM; model GLB dipasang berinstansi lewat `loadModels()`/`whole()`/`place()`.
- **Taman tepi** (`src/dunia/pinggiran.js`): `tamanPinggir()` membentuk bedeng tanam, pohon, dan semak tepi secara prosedural.
- **Catatan fidelity**: tinggi bangunan hanya yang tercantum di tag OSM; selebihnya estimasi dari luas/posisi, bukan hasil survei.

### Transformasi, kamera, dan interaksi

- **Kamera orbit** (`src/ui/kamera.js`): `draw()` menghitung posisi bola `fokus + radius·(sin yaw·cos pitch, sin pitch, cos yaw·cos pitch)`; `setView()` memakai transisi smoothstep `t²(3−2t)`; `presets` menyimpan 15 sudut; `POI` + `updatePOI()` menangani 16 label objek; `pointer`/`wheel` menangani orbit, pinch, dan zoom.
- **Kamera ortografik** (`src/ui/kontrol_ekstra.js`): `orthoCam`, `activeCam()`, `updateOrthoFrustum()`, `setOrtho()`; kubah langit disembunyikan saat ortografik agar latar tetap warna `scene.background`. Di mode Panorama kamera kembali perspektif di titik tetap.
- **Kontrol keyboard** (`src/ui/kontrol_ekstra.js`): `aksiGerak()`, `keysDown`, dan `frameHooks` untuk pan/orbit/naik-turun; `manual()` menghentikan tur/orbit/transisi.
- **Transformasi hierarkis**: `roundaboutSign()` memakai `T.Group` yang diputar dengan pelat dan panah sebagai anak berkoordinat lokal; kendaraan di `root.userData.tick` memakai `Matrix4.compose(posisi, rotasi, skala)` lalu dikalikan `base` per bagian kendaraan.

### Cahaya dan shading

- **Jenis cahaya** (`src/dunia/scene.js`): `DirectionalLight` matahari dengan bayangan PCFSoft (`mapSize` 2048, `shadow.camera` ±42, `normalBias` 0,025), `HemisphereLight` langit, tiga `PointLight` lampu taman, dan `SpotLight` untuk Lambang ITS.
- **Waktu 0–24 jam** (`cahayaPadaJam()` di `scene.js`): interpolasi linear antar keyframe (jam 0, 4.5, 5, 6, 12, 18, 19, 24) untuk posisi/warna/intensitas matahari, langit, eksposur, latar, kabut, dan environment; `daylight()` menyediakan pemetaan mode Siang/Sore/Malam.
- **Lampu otomatis**: lampu taman, lampu jalan, dan SpotLight menyala pukul 17.30–05.00; kubah langit dan environment mengikuti `area.setSky()`.
- **Material dan tone mapping**: `MeshStandardMaterial` (PBR), `ACESFilmicToneMapping`, `FogExp2`, environment map PMREM dari `skyProbe()`.

### Tekstur dan material

- **Peta warna + normal tertanam** (`src/data/permukaan.js`): `surfaceMaps` berisi 10 material (aspal `#606160`, paving `#ac7974`, `#dac6a1`, `#90999b`, `#a4928f`, rumput `#71834d`, kerikil `#77736b`, sandstone `#dbc8a7`, `shaft`, `metal`) sebagai pasangan JPEG base64 warna + normal.
- **Pemetaan** (`src/dunia/scene.js`): `surface(key)` memuat dan meng-cache tekstur dengan `RepeatWrapping` serta anisotropi 8; `tile(color, type)` mempertahankan urutan RNG lama; `detailUV(g)` menghitung UV dari koordinat agar sambungan tekstur menyambung.
- **Prosedural** (`src/dunia/suasana.js`): `roofMap` (genteng 128×128 `DataTexture`), `ripples` (normal map air 128×128 yang offset-nya dianimasikan), dan `update(dt)` untuk waktu langit/angin/air.
- **Daun dan material khusus** (`src/dunia/kawasan_osm.js`): `leafify()` menempelkan tekstur daun kanvas ke material pohon lewat `onBeforeCompile`; tekstur fasad, jendela, lambang, dan papan nama dibuat dengan `CanvasTexture`/`DataTexture`; vertex color untuk tajuk dan semak.
- **Sumber foto tekstur**: _(isi: nama pengambil foto, kamera, lokasi/tanggal, dan cara pengolahan menjadi peta warna + normal)_.
- **Tekstur yang bukan dari foto kelompok**: _(isi bila ada; misalnya tekstur prosedural yang disebut di atas)_.

### Fitur tambahan

- **Shader langit GLSL** (`src/dunia/suasana.js`): kubah `dome` dengan noise 3 oktaf untuk awan, cakram matahari `pow(dot(d, sunDir), 12)`, dan `gl_Position = p.xyww`.
- **Environment map PMREM** (`src/dunia/suasana.js`): `skyProbe()` membuat `DataTexture` equirectangular lalu diproses `PMREMGenerator` ke `scene.environment`.
- **Angin** (`src/dunia/suasana.js`): `onBeforeCompile` menyisipkan uniform `breeze` ke vertex shader tajuk agar daun bergoyang.
- **Air beranimasi** (`src/dunia/suasana.js`): normal map riak prosedural digeser offset-nya.
- **Kendaraan bergerak** (`src/dunia/kawasan_osm.js`): `root.userData.tick` memajukan kendaraan di jalur tertutup dan memperbarui `InstancedMesh` tiap frame.
- **Label objek** (`src/ui/kamera.js`): 16 label `.tag` diproyeksikan ke layar dan mengikuti objek.
- **Tur otomatis, orbit otomatis, preset kamera, panorama, ortografik, timelapse, slider waktu, statistik performa, simpan foto** (`src/ui/*.js`).
- **Tata letak UI**: panel kamera di kiri, panel Pengaturan accordion di kanan (bottom sheet di mobile), indikator status `aria-pressed`/`aria-expanded`, dan tombol dapat dijangkau keyboard.

## Struktur Folder

```
Bundaran_Tugu_ITS/
├── index.html                  Halaman utama (memuat semua skrip berurutan)
├── Bundaran_ITS_offline.html   Versi satu berkas (hasil tools/bundle_offline.py)
├── vendor/                     Pustaka pihak ketiga: three.min.js, gltf_loader.js, lisensi
├── src/
│   ├── data/                   Data mentah: model GLB base64, OSM, tekstur, huruf, lambang
│   ├── dunia/                  Pembangun dunia 3D: scene, kawasan OSM, taman tepi, langit/angin/air
│   └── ui/                     Kamera, panel pengaturan, cahaya/waktu, keyboard, statistik
├── aset/
│   ├── Lambang_ITS.png         Lambang resmi ITS
│   └── model_berlisensi/       Salinan model 3D pihak ketiga yang dipakai proyek, dipisah per status lisensi
│       └── cc0/                Sedan & bus (Innerscene, CC0) + tank (modifikasi sendiri dari sedan)
├── blender/                    aset_prosedural.blend (13 aset buatan sendiri)
└── tools/bundle_offline.py     Skrip build versi offline
```

Urutan muat skrip di `index.html` sama dengan urutan tabel di bawah.

## Peta Kode

| Berkas | Isi |
|---|---|
| `vendor/three.min.js` | three.js r160 build klasik (MIT). |
| `vendor/gltf_loader.js` | GLTFLoader dari three.js (MIT), dipakai `kawasan_osm.js`. |
| `src/data/model_data.js` | Data 3 model GLB berlisensi (bus, sedan, tank) base64 dalam `window.MODEL_B64`. |
| `src/dunia/aset_prosedural.js` | Pohon, palem, semak, lampu jalan, tiang listrik buatan sendiri (`window.ASET`). |
| `src/dunia/gedung_fkk.js` | Gedung FKK prosedural + tekstur jendela malam. |
| `src/data/letters.js` | Data outline glyph huruf papan nama (DejaVu). |
| `src/data/lambang.js` | Data `crestRings` dan gambar lambang ITS. |
| `src/data/permukaan.js` | Data peta warna + normal base64 dalam `surfaceMaps` (tidak diedit). |
| `src/data/osm_data.js` | Data OpenStreetMap mentah (ODbL). |
| `src/data/kawasan_data.js` | Data kawasan tambahan; saat ini tidak dimuat oleh `index.html`. |
| `src/dunia/kawasan_osm.js` | `buatKawasanOSM()`, `leafify()`, bangunan/jalan/kanal/jembatan/gapura/kendaraan, instancing GLB, `root.userData.tick`. |
| `src/dunia/pinggiran.js` | `tamanPinggir()`: taman dan vegetasi tepi prosedural. |
| `src/dunia/suasana.js` | `hidupkanKawasan()`: atap, shader langit, `skyProbe`, angin `onBeforeCompile`, riak air, `update()`. |
| `src/dunia/scene.js` | Renderer/scene, material & tekstur, geometri tugu/papan nama/lambang/taman, pohon, cahaya, `cahayaPadaJam()`, `presets`. |
| `src/ui/kamera.js` | Kamera orbit, `setView()`, `applyLight()`, `POI`, label, pointer/pinch/wheel, `draw()`, `frameHooks`, simpan foto. |
| `src/ui/cahaya_ui.js` | Slider waktu, binding tombol waktu, timelapse, sinkronisasi `onLightMode()`. |
| `src/ui/kontrol_ekstra.js` | Kamera ortografik dan kontrol keyboard gerak kamera. |
| `src/ui/statistik.js` | Kartu statistik performa (FPS, ms, draw call, segitiga, geometri, tekstur). |
| `src/ui/ui_pengaturan.js` | Accordion panel Pengaturan, tombol lipat, bottom sheet mobile, sinkronisasi Performa. |
| `tools/bundle_offline.py` | Skrip build `Bundaran_ITS_offline.html`. |

## Aset: Buatan Sendiri vs Berlisensi

### A. Dibuat sendiri oleh kelompok (tanpa model 3D siap pakai)

Semuanya dibangun dari kode three.js (`BufferGeometry`, `ExtrudeGeometry`, `ShapeUtils`, `InstancedMesh`, `CanvasTexture`, `onBeforeCompile`) dan tidak membutuhkan berkas model.

| Aset | Berkas | Cara pembuatan |
|---|---|---|
| Tugu berfacet dan pelat tembaga berlubang | `src/dunia/scene.js` | Geometri prosedural: `shaft()`, `foldedScreen()`, `tracedPiercings`. |
| Papan nama, pilar batu, huruf timbul "ITS" | `src/dunia/scene.js`, `src/data/letters.js` | Huruf diekstrusi dari kontur font DejaVu. |
| Lambang ITS 3D | `src/dunia/scene.js`, `src/data/lambang.js` | Kontur diambil dari gambar lambang, lalu diekstrusi. |
| Taman bundaran, paving, bedeng, semak berdaun runcing | `src/dunia/scene.js` | `gardenShoot()` dan `InstancedMesh`; tajuk pohon latar dari `crownGeo`. |
| Bangunan, jalan, kanal, jembatan, kabel, tiang | `src/dunia/kawasan_osm.js` | Dibangun dari data OSM: ekstrusi tapak, tekstur fasad kanvas. |
| Gapura RT/RW, gapura tiga pilar melengkung, pos jaga | `src/dunia/kawasan_osm.js` | Kotak, silinder, dan geometri strip kustom dengan UV. |
| Tembok dan semak tepi kanal | `src/dunia/kawasan_osm.js` | Penelusuran tepi air + kotak dan semak instansi. |
| Rumah pengisi lahan kosong | `src/dunia/kawasan_osm.js` | Denah persegi acak berbasis arah jalan terdekat. |
| Tekstur daun pohon low poly | `src/dunia/kawasan_osm.js` (`leafify`) | Tekstur kanvas triplanar lewat `onBeforeCompile`. |
| Langit (shader), awan, matahari, angin, riak air | `src/dunia/suasana.js` | GLSL kustom, `DataTexture`, PMREM. |
| Taman tepi jalan | `src/dunia/pinggiran.js` | Bedeng, pohon, dan semak prosedural. |
| Kendaraan bergerak (jalur, giliran, roda) | `src/dunia/kawasan_osm.js` | Logika gerak buatan sendiri; bodi memakai model berlisensi di bagian B. |
| Kamera orbit/ortografik, keyboard, UI, tur, label, statistik | `src/ui/*.js` | Kode buatan sendiri. |

### A2. Aset 3D yang awalnya berlisensi, kini dibuat sendiri (prosedural)

Model berikut sebelumnya memakai GLB pihak ketiga (vinish.dev CC BY 4.0, tevy.dev CC0, "Nature Palm Kit"). Semuanya sudah **digantikan** model buatan kelompok yang dibangun dengan kode three.js, sehingga berkas GLB-nya dihapus dari proyek.

| Kunci | Aset | Berkas | Cara pembuatan |
|---|---|---|---|
| `sains` | **Gedung FKK** (Fakultas Kedokteran & Kesehatan), menggantikan "Science Building" | `src/dunia/gedung_fkk.js` | Dua sayap putih + kaca gelap bermodul (tekstur kanvas), kolom batu lantai dasar, lantai atas mundur, ujung kaca, blok tengah menonjol (bingkai putih, kolom kaca biru, louver kayu, lambang & papan nama), kanopi kaca + tiga pintu, plaza paving. Jendela menyala saat malam (emissive map). |
| `lampu` | Lampu jalan lengan ganda | `src/dunia/aset_prosedural.js` | Silinder meruncing + lengan melengkung (`tube`) + armatur; kaca LED emissive. |
| `tiang` | Tiang listrik beton | `aset_prosedural.js` | Silinder bercincin, palang ganda, isolator, trafo, kabel. |
| `oak`, `maple`, `smaple` | Pohon oak, maple musim gugur, sugar maple | `aset_prosedural.js` | Batang & cabang `tube`, tajuk dari ratusan kartu daun bertekstur (alphaTest), warna per ketinggian. |
| `oakl` | Pohon low poly | `aset_prosedural.js` | Gumpalan ikosahedron facet + tekstur daun kanvas. |
| `palem` | Palem (date palm) | `aset_prosedural.js` | Batang bercincin + pelepah menyirip melengkung. |
| `pwa`, `pry`, `pco` | Palem kipas, palem royal, palem kelapa | `aset_prosedural.js` | Parameter berbeda pada pembangun palem yang sama. |
| `pos` | Pos jaga / pos satpam lingkungan | `src/dunia/pos_jaga.js` | Bangunan 4,4 x 3,6 m: dinding plester + kaki keramik, list kuning-jingga, jendela nako berteralis, pintu kaca ganda, teras berkolom, atap limas genteng + lisplank + nok, papan nama, bangku kayu, kentongan, papan jadwal ronda, tiang bendera, tong sampah. |
| `hyd`, `fbush` | Hydrangea, semak berbunga | `aset_prosedural.js` | Kartu daun + bola bunga / cakram bunga acak. |

GLB siap impor ke Blender (skala meter asli, titik asal di tanah):  —  (semua aset berjajar di atas tanah sederhana) dan satu GLB per aset. GLB siap impor ke Blender (skala meter asli, titik asal di tanah): `blender/glb/` — `aset_semua.glb` (semua aset berjajar di atas tanah sederhana) dan satu GLB per aset. File Blender: `blender/aset_prosedural.blend` (14 Collection sekaligus) dan `blender/per_aset/*.blend` (satu file per aset: palem, pohon, semak, lampu, tiang, gedung FKK). Kode three.js tetap menjadi sumber yang dijalankan program; `.blend` adalah hasil konversinya. Dibuat dengan `tools/export_glb.js` (export GLB lewat browser), `tools/mkblend.py` (`bpy`), lalu `tools/pisah_blend.py` untuk memecah per aset.

### Cara membuat model Gedung FKK (`src/dunia/gedung_fkk.js`)

1. **Ukur dari referensi.** Gedung 5 lantai: lantai dasar 4,2 m, tiga lantai atas 3,6 m, pita atas mundur 3,2 m. Lebar 56 m, dalam 11 m; blok tengah lebar 18 m, menonjol 3 m, lebih tinggi 2,4 m. Letak dan arah diambil dari tapak "Fakultas Kedokteran" di data OSM.
2. **Massa dasar.** Kotak putih untuk dua sayap dan blok tengah; kotak kaca gelap untuk dua ujung.
3. **Fasad bermodul.** Satu modul 7 m x 3,6 m digambar di kanvas (dinding putih, tiga jendela kaca gelap, sirip putih, railing balkon) lalu diulang (`RepeatWrapping`) sepanjang sayap. Modul kedua berisi pola jendela menyala dipakai sebagai `emissiveMap`, aktif saat mode Malam.
4. **Lantai dasar.** Kaca gelap bergaris + kolom batu abu-abu bertekstur; slab lantai dua menjorok.
5. **Atap.** Pita atas gelap mundur, slab atap datar dan parapet putih.
6. **Blok tengah.** Bingkai putih, dua kolom kaca biru sempit, bidang louver kayu (tekstur garis vertikal cokelat), lambang bulat putih ITS, papan nama biru "FAKULTAS KEDOKTERAN & KESEHATAN" (tekstur teks).
7. **Pintu masuk.** Kanopi kaca transparan dengan batang penyangga, tiga pintu kaca, tangga rendah, plaza paving.
8. **Pemasangan.** `kawasan_osm.js` memakai builder ini di titik kampus pada sisi jalan ke ITS (`whole('sains', ..., {native:true})`).

Catatan: ini pendekatan dari gambar referensi, bukan gambar teknik; detail kecil (jumlah jendela, lambang) hanya mendekati aslinya.

### B. Model 3D berlisensi (pihak ketiga) yang masih dipakai

Salinan berkas ada di `aset/model_berlisensi/`. Berkas itu telah dikompres dan diperkecil (glTF-Transform) agar muat di `model_data.js`; geometri bentuknya tidak diubah.

| Kunci | Model | Pembuat | Lisensi | Pemakaian |
|---|---|---|---|---|
| `sedan` | Sedan car (`sedan-original.glb`) | Innerscene | CC0 1.0 — https://www.innerscene.com/v/7lafwid2qQRD3JZmL8eU5b (halaman pustaka: https://www.innerscene.com/tools/library/3d-parts/sedan-car-42109739) | Mobil bergerak dan parkir; warna `blue` diubah per instance. |
| `bus` | School Bus | Innerscene | CC0 (pustaka Innerscene) — https://www.innerscene.com/v/2GtlUcW32sGTxmLXdPthib | Bus bergerak; `BusYellow` diwarnai merah. |
| `tank` | Tank | **Buatan kelompok sendiri**, hasil modifikasi model sedan Innerscene (CC0) | CC0 turunan dari sedan di atas | Kendaraan hiasan seukuran bus. |

### C. Pustaka, data, dan gambar lain

| Aset / pustaka | Keterangan | Lisensi / sumber |
|---|---|---|
| Data OpenStreetMap | `src/data/osm_data.js`; diolah menjadi geometri lingkungan di `kawasan_osm.js` | © OpenStreetMap contributors, ODbL — https://www.openstreetmap.org/copyright |
| three.js r160 | `vendor/three.min.js` | MIT — `vendor/LICENSE` |
| GLTFLoader | `vendor/gltf_loader.js` (berasal dari three.js) | MIT — lihat `vendor/LICENSE` |
| Font DejaVu | Outline huruf papan nama di `src/data/letters.js` | Lisensi DejaVu — `vendor/DejaVu-LICENSE.txt` |
| Lambang ITS | `aset/Lambang_ITS.png` dan data `src/data/lambang.js` | Milik Institut Teknologi Sepuluh Nopember, dipakai untuk keperluan tugas kuliah. |
| Foto referensi / lapangan (Google Street View) | Acuan bentuk dan penempatan objek | _(isi: tangkapan layar yang dipakai, tanggal pengambilan)_ |

## Penggunaan Alat Bantu AI

Selama pengembangan, kelompok memakai asisten AI (Claude) sebagai alat bantu penulisan dan penyempurnaan kode, termasuk pembangunan lingkungan dari data OSM, penempatan model, kontrol kamera, dan perapian struktur proyek. Arah desain, pemilihan referensi, pengujian visual terhadap foto lapangan, dan keputusan akhir ditentukan anggota kelompok. _(Sesuaikan kalimat ini dengan proses yang sebenarnya.)_

## Kontribusi Anggota

Pembagian di bawah ini dibuat merata; dua pembuat utama memegang inti modul 3D, dua anggota lain memegang modul pendukung. _(Sesuaikan dengan pembagian kerja yang sebenarnya sebelum dikumpulkan.)_

| Nama | NRP | Peran | Berkas / fitur yang dikerjakan |
|---|---|---|---|
| Arya Rangga Putra Pratama | 5025241072 | **Pembuat utama** — lingkungan kawasan | `src/dunia/kawasan_osm.js`: bangunan, jalan, kanal, jembatan, gapura, pos jaga, kendaraan bergerak, vegetasi dan penempatan model; `src/data/osm_data.js`. |
| Muhammad Hilman Azhar | 5025241264 | **Pembuat utama** — tugu, cahaya, dan shader | `src/dunia/scene.js`: tugu, papan nama, lambang, taman bundaran, cahaya siang-sore-malam (`cahayaPadaJam`); `src/dunia/suasana.js`: langit GLSL, angin, air. |
| Hisyam Syafa Raditya | 5025241130 | Kamera, kontrol, dan antarmuka | `src/ui/kamera.js`, `src/ui/kontrol_ekstra.js` (ortografik, keyboard), `src/ui/ui_pengaturan.js`, preset dan objek penting. |
| A. Wildan Kevin Assyauqi | 5025241265 | Tekstur, performa, dan dokumentasi | `src/data/permukaan.js` (tekstur warna + normal), `src/ui/statistik.js`, `src/ui/cahaya_ui.js`, `tools/bundle_offline.py`, pengujian, video, presentasi. |
