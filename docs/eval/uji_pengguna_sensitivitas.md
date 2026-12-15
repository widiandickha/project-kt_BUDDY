# Uji pengguna: analisis lanjutan

Dianalisis 28 isian (anggota tim R01, R21 dikeluarkan); 27 sesi menghasilkan skor.

- Sesi tanpa skor: R23, durasi 6 s (skor baru dihitung setelah 20 s data).

## Apa yang mendorong skor rata-rata sesi

| Variabel | ρ dengan skor | p | ρ dengan lelah sebelum | p |
|---|---|---|---|---|
| perclos_rata | 0.94 | 0.000 | 0.72 | 0.000 |
| kedip_per_menit_rata | -0.36 | 0.066 | -0.52 | 0.006 |
| menguap_total | 0.20 | 0.311 | 0.03 | 0.875 |
| pejam_lama_total | 0.06 | 0.773 | -0.06 | 0.750 |
| tangan_dahi_total | -0.11 | 0.568 | -0.20 | 0.309 |
| fps_rata | -0.12 | 0.554 | -0.00 | 0.985 |
| durasi_demo_detik | -0.04 | 0.849 | -0.16 | 0.421 |

## Korelasi skor ~ lelah sebelum, per subset (bootstrap 95%)

| Subset | ρ | IK 95% | p | n |
|---|---|---|---|---|
| Semua sesi | 0.71 | 0.42–0.86 | 0.0000 | 27 |
| Laptop/desktop | 0.76 | 0.45–0.89 | 0.0004 | 17 |
| HP | 0.55 | -0.27–0.95 | 0.0975 | 10 |
| FPS ≥ 15 | 0.70 | 0.28–0.88 | 0.0074 | 13 |
| Laptop/desktop dan FPS ≥ 15 | 0.70 | 0.29–0.88 | 0.0074 | 13 |

Korelasi parsial (rank) dengan kontrol fps_rata, komputer, kacamata_ya, durasi_demo_detik: ρ = 0.73, p = 0.0001.
Sesi di bawah 10 FPS: 12 dari 27.
