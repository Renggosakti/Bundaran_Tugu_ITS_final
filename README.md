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

## Cara Menjalankan

1. Buka `index.html` langsung di Chrome, Edge, atau Firefox terbaru (klik dua kali; berjalan lewat `file://`).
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

- **Tugu dan papan nama** (`scene.js`): `shaft()` membentuk tiang berfacet dari 10 tingkat heksagonal; `foldedScreen()` membuat 12 layar tembaga terlipat berlubang dengan triangulasi `tracedPiercings` (`THREE.ShapeUtils.triangulateShape`); `roundaboutSign()` membuat rambu bundaran; `signBeam()`, `stonePier()`, `lettering()` membuat balok papan nama, pilar batu, dan huruf timbul; `crestBody`/`crestPlane` memasang lambang ITS.
- **Taman dan paving** (`scene.js`): `sector()`, `slopedBed()`, `riser()`, `pavingBand()`, `curvedBand()`, `gardenShoot()` + `InstancedMesh` semak, dan tajuk pohon latar (`crownGeo`, `canopy`).
- **Lingkungan OSM** (`kawasan_osm.js`): `buatKawasanOSM()` membangun bangunan, jalan, kanal, gapura, jembatan, tiang, kabel, dan kendaraan dari data OSM; model GLB dipasang berinstansi lewat `loadModels()`/`whole()`/`place()`.
- **Taman tepi** (`pinggiran.js`): `tamanPinggir()` membentuk bedeng tanam, pohon, dan semak tepi secara prosedural.
- **Catatan fidelity**: tinggi bangunan hanya yang tercantum di tag OSM; selebihnya estimasi dari luas/posisi, bukan hasil survei.

### Transformasi, kamera, dan interaksi

- **Kamera orbit** (`kamera.js`): `draw()` menghitung posisi bola `fokus + radius·(sin yaw·cos pitch, sin pitch, cos yaw·cos pitch)`; `setView()` memakai transisi smoothstep `t²(3−2t)`; `presets` menyimpan 15 sudut; `POI` + `updatePOI()` menangani 16 label objek; `pointer`/`wheel` menangani orbit, pinch, dan zoom.
- **Kamera ortografik** (`kontrol_ekstra.js`): `orthoCam`, `activeCam()`, `updateOrthoFrustum()`, `setOrtho()`; kubah langit disembunyikan saat ortografik agar latar tetap warna `scene.background`. Di mode Panorama kamera kembali perspektif di titik tetap.
- **Kontrol keyboard** (`kontrol_ekstra.js`): `aksiGerak()`, `keysDown`, dan `frameHooks` untuk pan/orbit/naik-turun; `manual()` menghentikan tur/orbit/transisi.
- **Transformasi hierarkis**: `roundaboutSign()` memakai `T.Group` yang diputar dengan pelat dan panah sebagai anak berkoordinat lokal; kendaraan di `root.userData.tick` memakai `Matrix4.compose(posisi, rotasi, skala)` lalu dikalikan `base` per bagian kendaraan.

### Cahaya dan shading

- **Jenis cahaya** (`scene.js`): `DirectionalLight` matahari dengan bayangan PCFSoft (`mapSize` 2048, `shadow.camera` ±42, `normalBias` 0,025), `HemisphereLight` langit, tiga `PointLight` lampu taman, dan `SpotLight` untuk Lambang ITS.
- **Waktu 0–24 jam** (`cahayaPadaJam()` di `scene.js`): interpolasi linear antar keyframe (jam 0, 4.5, 5, 6, 12, 18, 19, 24) untuk posisi/warna/intensitas matahari, langit, eksposur, latar, kabut, dan environment; `daylight()` menyediakan pemetaan mode Siang/Sore/Malam.
- **Lampu otomatis**: lampu taman, lampu jalan, dan SpotLight menyala pukul 17.30–05.00; kubah langit dan environment mengikuti `area.setSky()`.
- **Material dan tone mapping**: `MeshStandardMaterial` (PBR), `ACESFilmicToneMapping`, `FogExp2`, environment map PMREM dari `skyProbe()`.

### Tekstur dan material

- **Peta warna + normal tertanam** (`permukaan.js`): `surfaceMaps` berisi 10 material (aspal `#606160`, paving `#ac7974`, `#dac6a1`, `#90999b`, `#a4928f`, rumput `#71834d`, kerikil `#77736b`, sandstone `#dbc8a7`, `shaft`, `metal`) sebagai pasangan JPEG base64 warna + normal.
- **Pemetaan** (`scene.js`): `surface(key)` memuat dan meng-cache tekstur dengan `RepeatWrapping` serta anisotropi 8; `tile(color, type)` mempertahankan urutan RNG lama; `detailUV(g)` menghitung UV dari koordinat agar sambungan tekstur menyambung.
- **Prosedural** (`suasana.js`): `roofMap` (genteng 128×128 `DataTexture`), `ripples` (normal map air 128×128 yang offset-nya dianimasikan), dan `update(dt)` untuk waktu langit/angin/air.
- **Daun dan material khusus** (`kawasan_osm.js`): `leafify()` menempelkan tekstur daun kanvas ke material pohon lewat `onBeforeCompile`; tekstur fasad, jendela, lambang, dan papan nama dibuat dengan `CanvasTexture`/`DataTexture`; vertex color untuk tajuk dan semak.
- **Sumber foto tekstur**: _(isi: nama pengambil foto, kamera, lokasi/tanggal, dan cara pengolahan menjadi peta warna + normal)_.
- **Tekstur yang bukan dari foto kelompok**: _(isi bila ada; misalnya tekstur prosedural yang disebut di atas)_.

### Fitur tambahan

- **Shader langit GLSL** (`suasana.js`): kubah `dome` dengan noise 3 oktaf untuk awan, cakram matahari `pow(dot(d, sunDir), 12)`, dan `gl_Position = p.xyww`.
- **Environment map PMREM** (`suasana.js`): `skyProbe()` membuat `DataTexture` equirectangular lalu diproses `PMREMGenerator` ke `scene.environment`.
- **Angin** (`suasana.js`): `onBeforeCompile` menyisipkan uniform `breeze` ke vertex shader tajuk agar daun bergoyang.
- **Air beranimasi** (`suasana.js`): normal map riak prosedural digeser offset-nya.
- **Kendaraan bergerak** (`kawasan_osm.js`): `root.userData.tick` memajukan kendaraan di jalur tertutup dan memperbarui `InstancedMesh` tiap frame.
- **Label objek** (`kamera.js`): 16 label `.tag` diproyeksikan ke layar dan mengikuti objek.
- **Tur otomatis, orbit otomatis, preset kamera, panorama, ortografik, timelapse, slider waktu, statistik performa, simpan foto** (`kamera.js`, `cahaya_ui.js`, `kontrol_ekstra.js`, `statistik.js`, `ui_pengaturan.js`).
- **Tata letak UI**: panel kamera di kiri, panel Pengaturan accordion di kanan (bottom sheet di mobile), indikator status `aria-pressed`/`aria-expanded`, dan tombol dapat dijangkau keyboard.

## Peta Kode

Urutan muat di `index.html`:

| Berkas | Isi |
|---|---|
| `vendor/three.min.js` | three.js r160 build klasik (MIT). |
| `gltf_loader.js` | GLTFLoader dari three.js (MIT), dipakai `kawasan_osm.js`. |
| `model_data.js` | Data 16 model GLB base64 dalam `window.MODEL_B64` (tidak diedit). |
| `letters.js` | Data outline glyph huruf papan nama (DejaVu). |
| `lambang.js` | Data `crestRings` dan gambar lambang ITS. |
| `permukaan.js` | Data peta warna + normal base64 dalam `surfaceMaps` (tidak diedit). |
| `osm_data.js` | Data OpenStreetMap mentah (ODbL). |
| `kawasan_osm.js` | `buatKawasanOSM()`, `leafify()`, bangunan/jalan/kanal/kendaraan/instancing GLB, `root.userData.tick`. |
| `pinggiran.js` | `tamanPinggir()`: taman dan vegetasi tepi prosedural. |
| `suasana.js` | `hidupkanKawasan()`: atap, shader langit, `skyProbe`, angin `onBeforeCompile`, riak air, `update()`. |
| `scene.js` | Renderer/scene, material & tekstur, geometri tugu/papan nama/lambang/taman, pohon, cahaya, `cahayaPadaJam()`, `presets`. |
| `kamera.js` | Kamera orbit, `setView()`, `applyLight()`, `POI`, label, pointer/pinch/wheel, `draw()`, `frameHooks`, simpan foto. |
| `cahaya_ui.js` | Slider waktu, binding tombol waktu, timelapse, sinkronisasi `onLightMode()`. |
| `kontrol_ekstra.js` | Kamera ortografik dan kontrol keyboard gerak kamera. |
| `statistik.js` | Kartu statistik performa (FPS, ms, draw call, segitiga, geometri, tekstur). |
| `ui_pengaturan.js` | Accordion panel Pengaturan, tombol lipat, bottom sheet mobile, sinkronisasi Performa. |
| `tools/bundle_offline.py` | Skrip build `Bundaran_ITS_offline.html`. |
| `Bundaran_ITS_offline.html` | Versi satu berkas hasil `bundle_offline.py`. |
| `aset/Lambang_ITS.png` | Berkas asli lambang ITS. |
| `kawasan_data.js` | Data kawasan tambahan; saat ini tidak dimuat oleh `index.html`. |

## Kredit dan Lisensi Aset

### Model GLB (`window.MODEL_B64`)

Semua model diinstansikan dan dinormalisasi skalanya di `kawasan_osm.js`; geometri aslinya tidak diubah.

| Kunci | Judul / model | Pembuat | Lisensi | Sumber | Catatan |
|---|---|---|---|---|---|
| `lampu` | Double Arm Street Light | vinish.dev | CC BY 4.0 | https://vinish.dev/free-3d-models/ | Diinstansikan sebagai lampu jalan. |
| `palem` | Date Palm | vinish.dev | CC BY 4.0 | https://vinish.dev/free-3d-models/ | Diinstansikan di median. |
| `sains` | Science Building | vinish.dev | CC BY 4.0 | https://vinish.dev/free-3d-models/ | Diinstansikan sebagai gedung sekitar. |
| `oak` | Oak Tree | vinish.dev | CC BY 4.0 | https://vinish.dev/free-3d-models/ | Diinstansikan sebagai pohon latar. |
| `maple` | Autumn Maple | vinish.dev | CC BY 4.0 | https://vinish.dev/free-3d-models/ | Diinstansikan sebagai pohon latar. |
| `smaple` | Sugar Maple | vinish.dev | CC BY 4.0 | https://vinish.dev/free-3d-models/ | Diinstansikan sebagai pohon latar. |
| `oakl` | Low Poly Oak Tree | vinish.dev | CC BY 4.0 | https://vinish.dev/free-3d-models/ | Diinstansikan; material daun ditambah tekstur kanvas (`leafify`). |
| `hyd` | Hydrangea Bush | vinish.dev | CC BY 4.0 | https://vinish.dev/free-3d-models/ | Diinstansikan; warna bervariasi per instance. |
| `tiang` | Tiang listrik (kemungkinan Concrete Utility Pole) | tevy.dev | CC0 1.0 | https://tevy.dev/models | Terbaca dari `asset.copyright` GLB: `CC0 1.0, https://tevy.dev`. |
| `sedan` | Sedan | Innerscene Corp (innerscene.com) | CC0 1.0 / public domain | Metadata GLB `asset.copyright` menyebut innerscene.com; URL asli belum tercantum | Material `blue` diwarnai ulang per instance. |
| `bus` | School Bus | Quaternius (Public Transport Pack) | CC0 1.0 | https://quaternius.com/packs/publictransport.html | Metadata GLB kosong; dicocokkan dari nama mesh `SchoolBus`/material `BusYellow`; material `BusYellow` diwarnai ulang menjadi merah. **Mohon verifikasi.** |
| `fbush` | Bush with Flowers | Quaternius | CC0 1.0 | https://poly.pizza/m/U1ymDy8tbY | Metadata GLB kosong; dicocokkan dari mesh `Bush_Common_Flowers` dan material `Leaves_NormalTree`/`Flowers`. **Mohon verifikasi.** |
| `tank` | _(isi)_ | _(isi)_ | _(isi)_ | _(isi)_ | Metadata GLB kosong. |
| `pwa` | _(isi)_ | _(isi)_ | _(isi)_ | _(isi)_ | Metadata GLB kosong; mesh `PWA_*`, material `MAT_NPM_*`. |
| `pry` | _(isi)_ | _(isi)_ | _(isi)_ | _(isi)_ | Metadata GLB kosong; mesh `PRY_*`, material `MAT_NPM_*`. |
| `pco` | _(isi)_ | _(isi)_ | _(isi)_ | _(isi)_ | Metadata GLB kosong; mesh `PCO_*`, material `MAT_NPM_*`. |

### Aset dan pustaka lain

| Aset / pustaka | Keterangan | Lisensi / sumber |
|---|---|---|
| Data OpenStreetMap | `osm_data.js`; diolah menjadi geometri lingkungan di `kawasan_osm.js` | © OpenStreetMap contributors, ODbL — https://www.openstreetmap.org/copyright |
| three.js r160 | `vendor/three.min.js` | MIT — `vendor/LICENSE` |
| GLTFLoader | `gltf_loader.js` (berasal dari three.js) | MIT — lihat `vendor/LICENSE` |
| Font DejaVu | Outline huruf papan nama di `letters.js` | Lisensi DejaVu — `vendor/DejaVu-LICENSE.txt` |
| Lambang ITS | `aset/Lambang_ITS.png` dan data `lambang.js`/`crestImage` | Milik Institut Teknologi Sepuluh Nopember, dipakai untuk keperluan tugas kuliah. |
| Foto referensi / lapangan | _(isi nama pengambil foto dan berkas fotonya bila ada)_ | _(isi)_ |
| Geometri dan tekstur prosedural | `scene.js`, `suasana.js`, `pinggiran.js`, `kawasan_osm.js` | Dibuat oleh kelompok di dalam kode proyek. |

## Kontribusi Anggota

| Nama | NRP | Tugas | Berkas / fitur yang dikerjakan |
|---|---|---|---|
| Arya Rangga Putra Pratama | 5025241072 | _(isi)_ | _(isi)_ |
| Hisyam Syafa Raditya | 5025241130 | _(isi)_ | _(isi)_ |
| Muhammad Hilman Azhar | 5025241264 | _(isi)_ | _(isi)_ |
| A. Wildan Kevin Assyauqi | 5025241265 | _(isi)_ | _(isi)_ |

## Keterbatasan yang Diketahui

- Kredit sumber untuk model `tank`, `pwa`, `pry`, `pco` belum ditemukan dan masih kosong; kredit `bus` dan `fbush` hasil pencocokan nama mesh/material dan perlu diverifikasi.
- Sumber dan proses pembuatan tekstur di `permukaan.js` belum terdokumentasi di dalam repo; bagian sumber foto tekstur di atas perlu diisi.
- Foto lapangan, perbandingan foto asli vs render, panel info Raycaster, serta efek hujan/bintang belum diimplementasikan.
- Tidak ada panel slider cahaya manual terpisah; pengguna mengatur pencahayaan lewat jam 0–24 dan preset Siang/Sore/Malam.
- Keyboard hanya untuk gerak kamera (WASD, panah, Q/E, Shift); tidak ada pintasan keyboard untuk tombol UI. Di layar ≤680 px panduan keyboard disembunyikan.
- Koordinat kawasan memakai meter lokal; tinggi sebagian bangunan OSM diperkirakan, bukan hasil survei.
- `Bundaran_ITS_offline.html` menduplikasi seluruh JS (±14 MB); setiap perubahan JS harus diikuti `python3 tools/bundle_offline.py`.
- `kawasan_osm.js` merujuk kunci model `hedge` dan `tanaman` yang tidak ada di `MODEL_B64`; pemuatan keduanya gagal dan hanya memunculkan peringatan di konsol (bukan error).
- `kawasan_data.js` tidak dimuat oleh `index.html` saat ini.
