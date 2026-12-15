# Uji pengguna demo web Stress Buddy

Dibuat otomatis oleh `scripts/analyze_user_test.py` dari `docs/eval/uji_pengguna_anon.csv`. Periode isian 2026-12-13 sampai 2026-12-14 (WITA).

- Isian masuk: 30; dianalisis: 27.
- Dikeluarkan: R01 (straight-lining dan mencoba < 20 detik); R02 (straight-lining); R23 (mencoba < 20 detik).

## SUS

| Kelompok | n | Rata-rata | SD | Median | IK 95% | Nilai |
|---|---|---|---|---|---|---|
| Dianalisis | 27 | 74,4 | 13,3 | 77,5 | 69,2–79,7 | B (Good) |
| Semua isian | 30 | 71,8 | 15,1 | 75,0 | 66,1–77,4 | C+ |
| Laptop | 18 | 77,5 | 9,5 | 80,0 | | |
| HP | 9 | 68,3 | 17,9 | 60,0 | | |

Cronbach α = 0,87. Di atas 68: 20 orang; di atas 70: 19; 50–70: 7; di bawah 50: 1. Uji t satu sampel terhadap 68: t = 2,52, p = 0,018. Laptop vs HP (Mann-Whitney): p = 0,366.

## Butir tambahan (1 = sangat tidak setuju, 5 = sangat setuju)

| Butir | Rata-rata | SD | Setuju (4–5) | Tidak setuju (1–2) |
|---|---|---|---|---|
| Level yang ditampilkan sesuai yang saya rasakan | 3,63 | 0,88 | 52% | 7% |
| Aplikasi bereaksi tepat saat pejam, menguap, pegang dahi | 4,19 | 0,74 | 81% | 0% |
| Saran Buddy jelas dan mudah dipahami | 4,33 | 0,62 | 93% | 0% |
| Saran Buddy sesuai kondisi saya saat itu | 3,93 | 0,68 | 74% | 0% |
| Buddy dan sarannya mengganggu pekerjaan (butir negatif) | 1,67 | 0,78 | 4% | 89% |
| Buddy menyenangkan dan membuat saya memperhatikan saran | 4,41 | 0,57 | 96% | 0% |
| Saya merasa aman karena video diproses di perangkat sendiri | 4,15 | 0,60 | 89% | 0% |
| Saya mau memakai aplikasi ini saat belajar/bekerja | 4,11 | 0,70 | 81% | 0% |

## Sesi mencoba

- Durasi mencoba: median 136 detik (rentang 22–276).
- Kalibrasi berhasil: 25 dari 27; gagal: R10 (kacamata ya, macOS), R25 (kacamata ya, Windows).
- FPS laptop: rata-rata 17,7 (median 18,0); HP: rata-rata 7,3 (median 7,7). Di bawah 10 FPS: 2 laptop, 9 HP.
- Gerakan terdeteksi: Pejam lama 23/27; Menguap 19/27; Tangan di dahi 13/27; ketiganya 10.
- Skor stres rata-rata per peserta: 33,5 (SD 12,2); skor maksimum rata-rata 48,8. Pernah di level sedang/tinggi: 18; pernah tinggi: 5.
- Saran tampil 31 kali pada 21 peserta; tombol Oke ditekan 11 kali.
- Buddy dielus (diklik) oleh 17 peserta.

## Rasa lelah dan korelasi

- Rasa lelah sebelum: rata-rata 3,19; sesudah: 2,59 (Wilcoxon p = 0,007; turun 12, sama 13, naik 2).

| Pasangan | ρ Spearman | p | r Pearson | n |
|---|---|---|---|---|
| skor_rata vs lelah_sebelum | 0,76 | 0,000 | 0,73 | 27 |
| skor_maks vs lelah_sebelum | 0,51 | 0,006 | 0,53 | 27 |
| perclos_rata vs lelah_sebelum | 0,71 | 0,000 | 0,63 | 27 |
| skor_rata vs lelah_sesudah | 0,56 | 0,002 | 0,52 | 27 |
| skor_rata vs kesesuaian_level | -0,11 | 0,573 | -0,03 | 27 |
| jam_laptop_n vs lelah_sebelum | 0,00 | 0,990 | 0,03 | 27 |
| durasi_demo_detik vs skor_maks | 0,31 | 0,112 | 0,29 | 27 |
| sus_skor vs ingin_memakai_lagi | 0,53 | 0,005 | 0,59 | 27 |
| sus_skor vs kelucuan | 0,19 | 0,349 | 0,27 | 27 |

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
