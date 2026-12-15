# Analisis tambahan: bobot skor dan pejam lama

Post hoc pada data yang sudah ada; bukan pengujian ulang aplikasi.

## 1. Bobot skor (uji pengguna, proksi per sesi)

Sesi: 27. Validitas proksi: ρ(proksi bobot lama, skor aplikasi) = 0.82.

| Skor | ρ dengan lelah sebelum | p |
|---|---|---|
| Skor aplikasi (bobot lama, sebenarnya) | 0.71 | 0.0000 |
| Proksi bobot lama | 0.68 | 0.0001 |
| Proksi bobot sekarang (tanpa tangan) | 0.78 | 0.0000 |
| PERCLOS saja | 0.72 | 0.0000 |
| Tanpa PERCLOS | 0.47 | 0.0126 |

Bobot acak Dirichlet(1,1,1) untuk PERCLOS, menguap, kedipan (10.000 kali):

| Bobot PERCLOS | n | ρ median | persentil 2,5–97,5 |
|---|---|---|---|
| 0.0–1.0 | 10000 | 0.69 | 0.22–0.80 |
| 0.0–0.2 | 3540 | 0.59 | 0.15–0.70 |
| 0.2–0.4 | 2753 | 0.71 | 0.45–0.77 |
| 0.4–1.0 | 3707 | 0.78 | 0.65–0.81 |

## 2. Pejam lama (uji kejadian, ambang EAR 0,21)

| Sesi | Durasi deteksi benar (s) | Durasi deteksi palsu: median (min–maks) | min 0,4 s TP/FP | 0,7 s | 1,0 s | 1,5 s |
|---|---|---|---|---|---|---|
| Sesi 1 (4,2 FPS) | 1.0, 4.0, 4.9 | 0.83 (0.40–6.43) | 3/30 | 3/20 | 2/12 | 2/6 |
| Sesi 2 (17,6 FPS) | 2.3, 3.4, 4.5 | 0.71 (0.42–1.76) | 3/24 | 3/13 | 3/4 | 3/2 |
