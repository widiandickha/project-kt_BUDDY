# Akurasi Sistem Level Event (FASE 8.2)

Toleransi waktu ±2 detik kecuali disebut lain.

## p01 (sesi informal 1 Des) (2026-12-15 16:44, jendela ±2 s, ambang EAR 0.210, 4.2 FPS)

| Event | Label | Terdeteksi | TP | FP | FN | Precision | Recall | F1 |
|---|---|---|---|---|---|---|---|---|
| yawn | 3 | 3 | 3 | 0 | 0 | 1.00 | 1.00 | 1.00 |
| eye_closed_long | 3 | 33 | 3 | 30 | 0 | 0.09 | 1.00 | 0.17 |
| hand_to_forehead | 3 | 1 | 0 | 1 | 3 | 0.00 | 0.00 | – |

## p02 (2026-12-15 16:44, jendela ±2 s, ambang EAR 0.210, 17.6 FPS)

| Event | Label | Terdeteksi | TP | FP | FN | Precision | Recall | F1 |
|---|---|---|---|---|---|---|---|---|
| yawn | 3 | 1 | 0 | 1 | 3 | 0.00 | 0.00 | – |
| eye_closed_long | 3 | 27 | 3 | 24 | 0 | 0.11 | 1.00 | 0.20 |
| hand_to_forehead | 3 | 4 | 0 | 4 | 3 | 0.00 | 0.00 | – |

## p01 (sesi informal 1 Des) (2026-12-15 16:44, jendela −2 s sampai +8 s, ambang EAR 0.210, 4.2 FPS)

| Event | Label | Terdeteksi | TP | FP | FN | Precision | Recall | F1 |
|---|---|---|---|---|---|---|---|---|
| yawn | 3 | 3 | 3 | 0 | 0 | 1.00 | 1.00 | 1.00 |
| eye_closed_long | 3 | 33 | 3 | 30 | 0 | 0.09 | 1.00 | 0.17 |
| hand_to_forehead | 3 | 1 | 1 | 0 | 2 | 1.00 | 0.33 | 0.50 |

## p02 (2026-12-15 16:44, jendela −2 s sampai +8 s, ambang EAR 0.210, 17.6 FPS)

| Event | Label | Terdeteksi | TP | FP | FN | Precision | Recall | F1 |
|---|---|---|---|---|---|---|---|---|
| yawn | 3 | 1 | 1 | 0 | 2 | 1.00 | 0.33 | 0.50 |
| eye_closed_long | 3 | 27 | 3 | 24 | 0 | 0.11 | 1.00 | 0.20 |
| hand_to_forehead | 3 | 4 | 0 | 4 | 3 | 0.00 | 0.00 | – |

## e01 (prospektif, pejam lama 1 s) (2026-12-16 00:38, jendela ±2 s, ambang EAR 0.210, 18.7 FPS)

| Event | Label | Terdeteksi | TP | FP | FN | Precision | Recall | F1 |
|---|---|---|---|---|---|---|---|---|
| yawn | 3 | 3 | 2 | 1 | 1 | 0.67 | 0.67 | 0.67 |
| eye_closed_long | 3 | 11 | 3 | 8 | 0 | 0.27 | 1.00 | 0.43 |

## e02 (prospektif, pejam lama 1 s) (2026-12-16 13:14, jendela ±2 s, ambang EAR 0.210, 15.0 FPS)

| Event | Label | Terdeteksi | TP | FP | FN | Precision | Recall | F1 |
|---|---|---|---|---|---|---|---|---|
| yawn | 3 | 0 | 0 | 0 | 3 | – | 0.00 | – |
| eye_closed_long | 3 | 15 | 3 | 12 | 0 | 0.20 | 1.00 | 0.33 |

## e03 (prospektif, pejam lama 1 s) (2026-12-16 13:48, jendela ±2 s, ambang EAR 0.210, 14.7 FPS)

| Event | Label | Terdeteksi | TP | FP | FN | Precision | Recall | F1 |
|---|---|---|---|---|---|---|---|---|
| yawn | 3 | 0 | 0 | 0 | 3 | – | 0.00 | – |
| eye_closed_long | 3 | 1 | 0 | 1 | 3 | 0.00 | 0.00 | – |

## e04 (prospektif, pejam lama 1 s) (2026-12-16 14:08, jendela ±2 s, ambang EAR 0.210, 14.2 FPS)

| Event | Label | Terdeteksi | TP | FP | FN | Precision | Recall | F1 |
|---|---|---|---|---|---|---|---|---|
| yawn | 3 | 2 | 0 | 2 | 3 | 0.00 | 0.00 | – |
| eye_closed_long | 3 | 8 | 1 | 7 | 2 | 0.12 | 0.33 | 0.18 |

## e09 (prospektif, pejam lama 1 s) (2026-12-16 23:45, jendela ±2 s, ambang EAR 0.210, 13.1 FPS)

| Event | Label | Terdeteksi | TP | FP | FN | Precision | Recall | F1 |
|---|---|---|---|---|---|---|---|---|
| yawn | 3 | 3 | 1 | 2 | 2 | 0.33 | 0.33 | 0.33 |
| eye_closed_long | 3 | 8 | 2 | 6 | 1 | 0.25 | 0.67 | 0.36 |
