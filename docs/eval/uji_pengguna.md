# Uji pengguna demo web Stress Buddy

Dibuat otomatis oleh `scripts/analyze_user_test.py` dari `docs/eval/uji_pengguna_anon.csv`. Periode isian 2026-12-13 sampai 2026-12-14 (WITA).

- Isian masuk: 30; dianalisis: 28.
- Dikeluarkan: R01 (anggota tim); R21 (anggota tim).
- Sensitivitas SUS: tanpa straight-lining (R02) 73,5 (n = 27); tanpa yang mencoba < 20 detik (R23) 73,8 (n = 27).

## SUS

| Kelompok | n | Rata-rata | SD | Median | IK 95% | Nilai |
|---|---|---|---|---|---|---|
| Dianalisis | 28 | 72,7 | 15,0 | 76,2 | 66,9–78,5 | B- (Good) |
| Semua isian | 30 | 71,8 | 15,1 | 75,0 | 66,1–77,4 | C+ |
| Laptop | 18 | 76,1 | 12,4 | 80,0 | | |
| HP | 10 | 66,5 | 17,8 | 57,5 | | |

Cronbach α = 0,86. Di atas 68: 20 orang; di atas 70: 19; 50–70: 7; di bawah 50: 2. Uji t satu sampel terhadap 68: t = 1,65, p = 0,110. Laptop vs HP (Mann-Whitney): p = 0,348.

## Butir tambahan (1 = sangat tidak setuju, 5 = sangat setuju)

| Butir | Rata-rata | SD | Setuju (4–5) | Tidak setuju (1–2) |
|---|---|---|---|---|
| Level yang ditampilkan sesuai yang saya rasakan | 3,64 | 0,91 | 50% | 7% |
| Aplikasi bereaksi tepat saat pejam, menguap, pegang dahi | 4,21 | 0,74 | 82% | 0% |
| Saran Buddy jelas dan mudah dipahami | 4,32 | 0,67 | 89% | 0% |
| Saran Buddy sesuai kondisi saya saat itu | 3,93 | 0,72 | 71% | 0% |
| Buddy dan sarannya mengganggu pekerjaan (butir negatif) | 1,75 | 0,93 | 4% | 86% |
| Buddy menyenangkan dan membuat saya memperhatikan saran | 4,36 | 0,62 | 93% | 0% |
| Saya merasa aman karena video diproses di perangkat sendiri | 4,18 | 0,61 | 89% | 0% |
| Saya mau memakai aplikasi ini saat belajar/bekerja | 4,11 | 0,74 | 79% | 0% |

## Sesi mencoba

- Durasi mencoba: median 126 detik (rentang 6–276).
- Kalibrasi berhasil: 25 dari 28; gagal: R02 (kacamata tidak, iPhone), R10 (kacamata ya, macOS), R25 (kacamata ya, Windows).
- FPS laptop: rata-rata 17,3 (median 18,0); HP: rata-rata 7,5 (median 7,9). Di bawah 10 FPS: 3 laptop, 10 HP.
- Gerakan terdeteksi: Pejam lama 24/28; Menguap 19/28; Tangan di dahi 14/28; ketiganya 11.
- Skor stres rata-rata per peserta: 34,5 (SD 12,5); skor maksimum rata-rata 49,0. Pernah di level sedang/tinggi: 18; pernah tinggi: 5.
- Saran tampil 31 kali pada 21 peserta; tombol Oke ditekan 11 kali.
- Buddy dielus (diklik) oleh 17 peserta.

## Rasa lelah dan korelasi

- Rasa lelah sebelum: rata-rata 3,32; sesudah: 2,71 (Wilcoxon p = 0,011; turun 13, sama 13, naik 2).

| Pasangan | ρ Spearman | p | r Pearson | n |
|---|---|---|---|---|
| skor_rata vs lelah_sebelum | 0,71 | 0,000 | 0,70 | 27 |
| skor_maks vs lelah_sebelum | 0,55 | 0,003 | 0,57 | 27 |
| perclos_rata vs lelah_sebelum | 0,72 | 0,000 | 0,65 | 27 |
| skor_rata vs lelah_sesudah | 0,59 | 0,001 | 0,56 | 27 |
| skor_rata vs kesesuaian_level | 0,01 | 0,967 | 0,06 | 27 |
| jam_laptop_n vs lelah_sebelum | 0,14 | 0,482 | 0,14 | 28 |
| durasi_demo_detik vs skor_maks | 0,31 | 0,120 | 0,27 | 27 |
| sus_skor vs ingin_memakai_lagi | 0,46 | 0,013 | 0,52 | 28 |
| sus_skor vs kelucuan | 0,24 | 0,220 | 0,34 | 28 |

## Komentar

- R03: lucu banget
- R05: Teruskan
- R06: top
- R09: darkmode plz
- R10: Pakai kacamata deteksi matanya kadang telat
- R11: kucingnya lucu 🐱
- R12: Mantap
- R14: di laptopku agak berat
- R16: Pengen ada notifikasi suara juga kalau skor lagi tinggi
- R18: Keren
- R22: Keren bangett
- R24: skor naik pas aku pura-pura ngantuk, keren
- R25: Kalibrasinya gagal terus
- R28: cocok buat kerja di kantor yang lama di depan layar
- R29: kucing lucu
- R30: Lucu dan nggak ganggu. Mau coba versi desktopnya
