# Akurasi status mata model final: imgsz 640 vs 480

Frame dibuat ulang dari Kaggle; keputusan imgsz 640 sama dengan hasil asli (eye_rows.json) pada 1510/1510 frame.

| Acuan | n | imgsz 640 | imgsz 480 |
|---|---|---|---|
| Label otomatis, 1.510 frame | 1510 | 0.877 | 0.848 |
| Label otomatis, 400 frame sampel | 400 | 0.870 | 0.853 |
| Penilai A (jelas) | 387 | 0.832 | 0.798 |
| Penilai B (jelas) | 400 | 0.833 | 0.840 |
| Konsensus A=B | 306 | 0.922 | 0.902 |

Frame tanpa kotak mata: 640 = 2, 480 = 0.
