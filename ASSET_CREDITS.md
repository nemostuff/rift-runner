# Asal aset Rift Runner — Sector 07

| Berkas | Pembuat | Lisensi | Sumber |
|---|---|---|---|
| models/R07.glb | Quaternius / Don McCurdy | CC0-1.0 | [Source](https://github.com/mrdoob/three.js/tree/r170/examples/models/gltf/RobotExpressive) |
| models/scout.glb | Kenney | CC0-1.0 | [Source](https://kenney.nl/assets/space-kit) |
| models/sentinel.glb | Kenney | CC0-1.0 | [Source](https://kenney.nl/assets/space-kit) |
| models/cables.glb | Kenney | CC0-1.0 | [Source](https://kenney.nl/assets/modular-space-kit) |
| models/Textures/colormap.png | Kenney | CC0-1.0 | [Source](https://kenney.nl/assets/modular-space-kit) |
| fonts/BarlowCondensed-Bold.ttf | Barlow Project Authors | OFL-1.1 | [Source](https://github.com/google/fonts/tree/main/ofl/barlowcondensed) |
| audio/click_001.ogg | Kenney | CC0-1.0 | [Source](https://opengameart.org/content/interface-sounds) |
| audio/confirmation_001.ogg | Kenney | CC0-1.0 | [Source](https://opengameart.org/content/interface-sounds) |
| audio/explosionCrunch_000.ogg | Kenney | CC0-1.0 | [Source](https://opengameart.org/content/sci-fi-sounds) |
| audio/forceField_000.ogg | Kenney | CC0-1.0 | [Source](https://opengameart.org/content/sci-fi-sounds) |
| audio/impactMetal_000.ogg | Kenney | CC0-1.0 | [Source](https://opengameart.org/content/sci-fi-sounds) |
| audio/laserLarge_000.ogg | Kenney | CC0-1.0 | [Source](https://opengameart.org/content/sci-fi-sounds) |
| audio/laserSmall_000.ogg | Kenney | CC0-1.0 | [Source](https://opengameart.org/content/sci-fi-sounds) |
| audio/thrusterFire_000.ogg | Kenney | CC0-1.0 | [Source](https://opengameart.org/content/sci-fi-sounds) |

## Berkas yang diunduh melalui GitHub

Enam berkas berasal dari unduhan GitHub. Model dasar R-07 adalah RobotExpressive karya Tomás Laulhé (Quaternius), dimodifikasi oleh Don McCurdy dan didistribusikan melalui repositori Three.js. Dua bodi drone, kabel, dan tekstur warna adalah karya Kenney yang diunduh melalui mirror `shorepine/kenney`. Kelima berkas model dan tekstur tersebut tercatat sebagai CC0 1.0. Font Barlow Condensed Bold berasal dari repositori Google Fonts dengan SIL Open Font License 1.1. Kedelapan sampel audio Kenney diunduh dari OpenGameArt.

## Bagian yang dibuat di dalam proyek

- **Arena dan grafis.** Kode membangun tata letak hanggar, panel lantai, penanda, peti, dan papan sektor. Model kabel dan tekstur pada tabel melengkapi arena.
- **Karakter dan efek.** Kode menyesuaikan ukuran dan material model, memasang perlengkapan R-07, serta mengatur kamera, gerakan, dan pemutaran animasi. Model dasar dan klip animasi R-07 berasal dari RobotExpressive. Shader medan energi, efek tembakan, dan partikel dibuat di proyek.
- **Permainan dan antarmuka.** Kode proyek mengatur gelombang musuh, perilaku Scout dan Sentinel, tabrakan, HP, skor, dash, pulse, menu, HUD, dan kondisi menang atau kalah.
- **Audio.** Modul audio menyintesis nada dengan Web Audio dan memutar sampel eksternal yang tercantum di tabel.

Three.js adalah pustaka pihak ketiga yang dipakai untuk merender grafis. Pembuatan dan revisi kode proyek dibantu Codex sebagaimana dicatat dalam [catatan penggunaan AI](docs/AI_USAGE.md). Untuk mencocokkan setiap berkas dengan URL unduhan, lisensi, dan hash SHA-256, lihat [manifest aset](public/assets/manifest.json) dan [berkas lisensi](public/assets/licenses/).
