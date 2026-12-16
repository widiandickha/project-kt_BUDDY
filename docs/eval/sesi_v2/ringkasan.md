# Uji kejadian prospektif (konfigurasi sekarang)

Pejam lama >= 1000 ms, ambang EAR 0.210, jendela ±2 detik (ditetapkan sebelum pengumpulan data).

| Sesi | FPS | Menguap TP/FP/FN | Pejam lama TP/FP/FN |
|---|---|---|---|
| e01 | 18.7 | 2/1/1 | 3/5/0 |
| e02 | 15.0 | 0/0/3 | 3/12/0 |
| e03 | 14.7 | 0/0/3 | 0/1/3 |
| e04 | 14.2 | 0/2/3 | 1/7/2 |

## Total semua sesi

| Kejadian | TP | FP | FN | Precision | Recall |
|---|---|---|---|---|---|
| yawn | 2 | 3 | 10 | 0.40 | 0.17 |
| eye_closed_long | 7 | 25 | 5 | 0.22 | 0.58 |

4 sesi.
