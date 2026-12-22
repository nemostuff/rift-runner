# Inspeksi aset Sector 07

[R-07, Scout dan Sentinel di renderer](../screenshots/asset-contact-sheet.png). [Tampilan dekat R-07](../screenshots/02-character-closeup.png).

RobotExpressive adalah model rigged CC0 oleh Quaternius dengan konversi Don McCurdy. File berisi 14 mesh, dua skin tangan, dan tiga material Grey, Main, Black. Pengukuran presisi vertex pada awal Idle memberi tinggi sekitar 4,48 unit sebelum diskalakan menjadi 1,65 m. Inspeksi menu pertama menemukan ukuran karakter terlalu kecil akibat bounds skin yang terlalu luas. Pengukuran diganti dengan evaluasi Idle dan bounds vertex presisi. Tangan kanan memakai socket Palm2R.

Klip dalam file: Dance, Death, Idle, Jump, No, Punch, Running, Sitting, Standing, ThumbsUp, Walking, WalkJump, Wave, Yes. Gameplay memakai Idle, Running, dan Death, sedangkan recoil bekerja pada socket blaster dan kilatan menandai impact. Collision radius dijaga tetap untuk seluruh pose.

Scout memakai craft_speederA dari Space Kit, dinormalisasi berdasarkan bentang horizontal 1,08 m, dengan hover dan eye koral. Sentinel memakai rover dari kit yang sama, bentang horizontal 1,50 m, dengan turret dan laras. Bentuk sayap dan sasis roda membuat keduanya dapat dibedakan dari kamera atas. Cables dan colormap berasal dari Modular Space Kit. Penanda lantai, panel hanggar, blaster, partikel dan shader dibuat di source. Rincian sumber dan SHA-256 per file ada di public/assets/manifest.json.
