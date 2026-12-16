# Uji kejadian prospektif (konfigurasi sekarang)

Pejam lama >= 1000 ms, ambang EAR 0.210, jendela ±2 detik (ditetapkan sebelum pengumpulan data).

| Sesi | FPS | Menguap TP/FP/FN | Pejam lama TP/FP/FN |
|---|---|---|---|
| e01 | 18.7 | 2/1/1 | 3/5/0 |
| e02 | 15.0 | 0/0/3 | 3/12/0 |
| e03 | 14.7 | 0/0/3 | 0/1/3 |
| e04 | 14.2 | 0/2/3 | 1/7/2 |
| e05 | 29.6 | 2/1/1 | 1/6/2 |
| e06 | 29.8 | 2/1/1 | 3/10/0 |
| e07 | 29.7 | 1/2/2 | 2/7/1 |
| e08 | 29.2 | 2/0/1 | 0/5/3 |
| e09 | 13.1 | 1/2/2 | 2/6/1 |

## Total semua sesi

| Kejadian | TP | FP | FN | Precision | Recall |
|---|---|---|---|---|---|
| yawn | 10 | 9 | 17 | 0.53 | 0.37 |
| eye_closed_long | 15 | 59 | 12 | 0.20 | 0.56 |

9 sesi.
