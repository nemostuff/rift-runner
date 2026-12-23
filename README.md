# Rift Runner — Sector 07

Kelompok KECAP MANIS

| Nama           | NRP        | 
| ---            | ---        |
| Ahsin Khuluqil Karim | 5025241063 | 
| Azil Alriansyah Hidayat | 5025241070 | 
| Muhamad Aziz Romdhoni | 5025241071 |

Rift Runner adalah game arena shooter 3D single-player berbasis browser yang berjalan di atas WebGL 2 dan Three.js. Pemain mengendalikan unit R-07 yang terjebak di hanggar orbital dengan sistem keamanan rusak. Tujuan utamanya adalah menghancurkan 24 drone musuh dalam tiga gelombang untuk membuka pintu evakuasi.

Game dirancang untuk dimainkan di browser desktop menggunakan keyboard dan mouse. Seluruh model, font, audio, dan library disajikan secara lokal sehingga build produksi dapat dimainkan tanpa koneksi internet.

## Fitur utama

- **Pertarungan tiga gelombang** berisi 5, 8, dan 11 drone, dengan dua jeda antar-gelombang yang masing-masing berdurasi tiga detik dan memulihkan hingga 20 HP.
- **Dua tipe musuh**: Scout yang mengejar dan memberi isyarat sebelum kontak, serta Sentinel yang menjaga jarak dan memberi isyarat sebelum menembak.
- **Mekanik bertahan hidup**: dash dengan kekebalan 0,22 detik, pulse berjangkauan 4,7 meter dengan cincin energi selama 0,8 detik yang memusnahkan proyektil lawan, dan peti yang bisa dijadikan perlindungan.
- **Skor maksimum 3.000 poin** dari 24 musuh dengan nilai berbeda per tipe.
- **Hanggar prosedural**: panel geometri, cat lantai, papan sektor, goresan, dan variasi warna dibangkitkan dengan seed tetap.
- **Efek grafis**: shader energi untuk pulse dan telegraph, sistem partikel hingga 640 partikel, pencahayaan berbayang, serta animasi karakter.
- **Simulasi tetap 60 Hz** yang memisahkan logika permainan dari rendering, sehingga perilaku gerak, tembakan, dan tumbukan konsisten.
- **Mode kualitas dan aksesibilitas**: pengaturan kualitas grafis, reduced motion, kontrol volume, serta panel bantuan dan jeda.

## Kontrol

| Tombol | Aksi |
|---|---|
| `WASD` / panah | Bergerak |
| Mouse + tombol kiri | Membidik dan menembak |
| `J` | Menembak memakai arah terakhir atau target terdekat |
| `Spasi` | Dash dengan kekebalan sementara |
| `E` | Pulse untuk menghancurkan proyektil di sekitar pemain |
| `C` | Mengganti kamera |
| `H` | Membuka panel bantuan |
| `Esc` | Menjeda permainan |
| `F3` | Menampilkan statistik renderer dan simulasi |

`F3` menampilkan atau menyembunyikan panel debug. `F4` mengganti shader energi dan `F7` mengganti seed detail hanggar kapan saja, baik saat bermain maupun di menu; keduanya juga membuka panel debug. Saat panel debug terbuka, `F6` mengganti lampu utama.

## Cara menjalankan

### Build siap pakai

Di Windows, klik dua kali `RUN_GAME.bat`. Launcher akan menjalankan server lokal di `http://127.0.0.1:8077` melalui Python 3 atau Node.js. Biarkan jendela terminal tetap terbuka selama bermain. Jika folder `dist` belum ada, jalankan `npm run build` terlebih dahulu.

Alternatif lain, sajikan folder `dist` dengan server statis:

```bash
python -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Lalu buka `http://127.0.0.1:8000` di browser.

### Dari source

Dibutuhkan Node.js 22.

```bash
npm ci
npm test
npm run dev
npm run build
npm run preview
```

Buka URL yang dicetak oleh Vite. Perintah `npm run build` menghasilkan build produksi di folder `dist`.

## Teknologi

- **Three.js 0.170** untuk rendering 3D, animasi, dan pemuatan model glTF.
- **Vite 6.4.1** sebagai dev server dan bundler.
- **WebGL 2** untuk shader dan rendering.
- **Node.js test runner** untuk pengujian simulasi, aturan permainan, dan validasi aset.
- **HTML, CSS, dan JavaScript modular** tanpa framework UI tambahan.

## Struktur proyek

```text
.
├── index.html              # Halaman utama dan canvas game
├── package.json            # Dependensi dan skrip npm
├── vite.config.js          # Konfigurasi build Vite
├── public/assets/          # Model, audio, font, lisensi, dan manifest aset
├── src/sector/
│   ├── main.js             # Titik masuk dan loop permainan
│   ├── simulation.js       # Simulasi permainan tetap 60 Hz
│   ├── balance.js          # Konstanta gameplay, gelombang, dan peta
│   ├── actors.js           # Perilaku musuh dan state machine
│   ├── collision.js        # Deteksi tumbukan
│   ├── physics.js          # Fisika proyektil dan impuls
│   ├── geometry.js         # Geometri hanggar prosedural
│   ├── arena.js            # Penyusunan arena
│   ├── view.js             # Renderer, kamera, dan animasi
│   ├── effects.js          # Partikel dan efek visual
│   ├── audio.js            # Pemutaran audio
│   ├── ui.js               # Menu, HUD, dan panel bantuan
│   ├── style.css           # Gaya antarmuka dan HUD
│   └── shaders/            # Shader medan energi dan partikel spark
├── tests/                  # Pengujian simulasi, kombat, dan aset
├── docs/                   # Dokumentasi grafika, pengujian, AI, dan screenshot
├── ASSET_CREDITS.md        # Kredit dan lisensi aset
├── serve.mjs               # Server lokal sederhana
└── RUN_GAME.bat            # Launcher build siap pakai untuk Windows
```

Alur utama permainan: input pengguna dan UI masuk ke simulasi tetap 60 Hz, yang menghasilkan peristiwa tembakan, tumbukan, dan gelombang. Renderer Three.js kemudian menggambar keadaan terbaru lengkap dengan animasi, efek, dan audio.

## Aset dan lisensi

Model karakter dan drone, font, serta efek suara berasal dari aset berlisensi CC0 dan OFL. Daftar lengkap pembuat, lisensi, dan sumber dapat dilihat di [ASSET_CREDITS.md](ASSET_CREDITS.md). Hash dan metadata aset tersimpan di `public/assets/manifest.json`, sedangkan berkas lisensi berada di `public/assets/licenses/`.

Geometri arena, cat prosedural, partikel, efek tembakan, dan nada sintetis merupakan bagian orisinal dari proyek ini.

## Dokumentasi tambahan

- [Implementasi grafika](docs/GRAPHICS.md)
- [Laporan pengujian](docs/TEST_REPORT.md)
- [Catatan penggunaan AI](docs/AI_USAGE.md)
- [Panduan aset visual](docs/art/asset-review.md)
- [Referensi visual](docs/art/references.md)
- [Tangkapan layar](docs/screenshots/)
