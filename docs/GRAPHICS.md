# Implementasi grafika

## Transform dan kamera

Bidang XZ menjadi lantai 30 × 24 meter. Model R-07 dipasang pada pivot badan di bawah pivot posisi dunia. Posisi vertex akhir diperoleh dengan projection × view × parentWorld × local × vertex. Rig dinormalisasi menggunakan bounds vertex presisi setelah evaluasi pose Idle. Senjata memakai posisi dunia bone Palm2R dan yaw arah tembak sehingga locomotion dan bidikan tetap independen. AnimationMixer membaurkan Idle, Running, dan Death. Recoil bekerja pada model blaster.

Kamera perspektif memakai dua offset dan damping 1 − exp(−10 dt). Pointer diproyeksikan kembali melalui kamera dan dipotong dengan bidang y=0. Mesh memakai material rough metal dengan sumber hemisphere, matahari directional berbayang, point light pintu, serta directional rim. Garis cat dan papan dibuat di hanggar. Tulisan sektor memakai CanvasTexture sRGB dan UV plane. [Menu](screenshots/01-menu.png) · [Model](screenshots/02-character-closeup.png) · [Arena](screenshots/03-arena-overview.png).

## Empat teknik

1. **Shader energi.** Vertex shader menggeser ketinggian sepanjang normal lokal dengan sinus kecil. Fragment shader memakai jarak lokal `length(vUv*2.-1.)`, dua pita smoothstep, lebar anti-alias fwidth, serta uniform progres, waktu, warna dan opasitas. Pulse dan telegraph memakai shader yang sama dengan skala berbeda. Kedalaman tetap diuji dan efek tidak menulis depth. [Pulse](screenshots/06-pulse.png).
2. **Partikel.** Satu Points memakai typed arrays posisi, kecepatan, warna, umur, dan ukuran. Slot baru menimpa slot terlama setelah 640 partikel. Sparks terkena gravitasi, redaman dan menyusut menjelang kedaluwarsa. Low dan Reduced motion mengurangi emisi kosmetik.
3. **Fisika.** Pada langkah 1/60 detik, `vy -= 9.81*dt` lalu posisi ditambah kecepatan baru. Impuls pulse pada tabung dibagi massa. Kecepatan vertikal dipantulkan dengan restitusi 0,4 dan kontak lantai memakai redaman horizontal eksponensial. Pecahan musuh kembali ke pool. Bolt menguji segmen terhadap circle dan slab AABB, kemudian hanya menerapkan tumbukan terdekat.
4. **Geometri prosedural.** Delapan titik outline membentuk panel chamfer. Cap dan side mempunyai vertex terpisah untuk normal tajam, UV, index dan kelompok material. Dimensi serta spacing menentukan jumlah panel. Baut dan struktur berulang di-instance per kombinasi geometri/material. Seed 207 mengatur goresan dan variasi warna; posisi collider ditentukan layout.

## Waktu simulasi

Akumulator membatasi catch-up menjadi lima langkah. Simulasi berhenti saat pause. Tampilan dan input berbagi satu animation loop. Pool proyektil berisi 96 slot. FSM Scout dan Sentinel mengatur spawn, seek, telegraph, attack, recover, death; pemilihan sudut penghalang dan separation menggunakan posisi lokal.

