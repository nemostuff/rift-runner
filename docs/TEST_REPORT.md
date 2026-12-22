# Rift Runner — laporan pengujian

Build produksi disajikan dengan HTTP lokal. Pengujian browser memakai Chrome headless, WebGL 2 melalui ANGLE/Vulkan SwiftShader, dan CPU Intel Core i5-1235U. Simulasi diuji dengan Node.js 22. Hasil ini berasal dari eksekusi lokal.

| Skenario | Hasil | Bukti dan batas pengujian |
|---|---|---|
| T01–02 muat dan pulihkan aset | Lulus | Build produksi masuk ke wave 1. Browser tidak meminta sumber daya dari origin lain. Ketika R07.glb diblokir, layar menyebut nama file. Setelah blokir dilepas, Retry kembali ke menu. |
| T03–07 gerak dan pertarungan | Lulus pada simulasi | Uji diagonal pada 30/60 Hz, lima tembakan dalam satu detik, dash terhadap crate dan batas, kekebalan, radius pulse, dan damage berulang. |
| T08–11 alur tiga wave | Lulus | Jumlah 5/8/11, batas aktif, jarak spawn, healing, satu kali skor per musuh dan defeat diuji di Node. Renderer browser menunjukkan hasil 24/24 dan 3.000 poin. |
| T12–13 jeda dan ulang | Lulus pada kasus yang diuji | State simulasi tetap sama selama lima detik jeda. Sepuluh reset membersihkan HP, skor, wave, proyektil dan cooldown. Profil memori lintas restart belum diukur. |
| T14–15 kamera dan kualitas | Sebagian | Frame kamera dan Low diperiksa. Menu diuji pada 1280×720, 1366×768, 1920×1080 dan 1024×768. Kedua preset menggunakan simulasi yang sama. Belum ada playtest manusia untuk menilai kenyamanan. |
| T16–17 fisika | Lulus | Interseksi segmen, collider peti, impuls dibagi massa dan stabilitas terhadap lantai diuji di Node. |
| T18–20 shader, partikel, panel | Sebagian | Renderer menggambar pulse dan telegraph. Perbandingan shader disimpan. Generator panel diperiksa terhadap normal, UV, bounds, dan seed. Batas partikel 640 ditentukan oleh buffer. Uji kebocoran jangka panjang belum dilakukan. |
| T21 aset | Lulus | Tes memeriksa hash dan berkas lisensi seluruh entri manifest, magic glTF, tinggi model setelah normalisasi, socket tangan, dan keberadaan animasi. |
| T22 durasi dan hasil sesi | Sebagian | Pengendali otomatis melalui input simulasi menang tiga kali, sekitar 27,85 detik aktif per sesi. Sesi browser mencapai victory pada 28,32 detik dalam skenario inspeksi dan defeat pada 14,58 detik saat diam. Durasi sasaran 3–5 menit belum terbukti untuk pemain manusia. |
| T23–25 UI, audio dan fokus | Sebagian | Menu berada dalam viewport pada empat resolusi. Pengaturan volume nol tersimpan, Play bekerja, H membuka Controls dan Esc kembali ke game. Kualitas pencampuran melalui speaker belum diuji dengan pendengar. |

## Pengukuran render

Sampel kartu grafis virtual memakai adegan wave 3 pada 1348×672, kualitas Low. Tercatat 91 draw calls dan 23.925 triangle. Dalam 5,15 detik diperoleh 24 frame dan median sekitar 4 FPS saat menggambar adegan tetap. Angka ini mewakili software rendering. Target 60 FPS median serta minimum 30 FPS pada laptop demo perlu diukur di perangkat dengan GPU aktif.

## Reproduksi

Jalankan npm test, npm run build, dan npm run preview. Pilih Play, tahan J, gunakan WASD, Spasi dan E. Uji ulang di dekat crate, pilih pause lalu lanjutkan. Diamkan R-07 sampai kalah untuk memeriksa Retry. Buka F3 di wave 3 untuk membaca draw call, triangle dan FPS. Untuk uji gagal muat, blokir permintaan R07.glb di DevTools, muat ulang, hapus blokir, dan pilih Retry.

Tangkapan menu, close-up, arena, wave, pulse, pause, hasil, serta kualitas Low tersimpan di folder screenshots. Skenario otomatis memakai simulasi asli. Inspeksi efek pulse dan foto kelompok menggunakan penataan posisi khusus agar objek terlihat dalam satu frame. Tidak ada klaim sesi manual, benchmark GPU fisik, atau nilai akademik.
