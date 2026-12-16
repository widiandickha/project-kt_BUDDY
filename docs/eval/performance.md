# Performa (FASE 8.3)

Target spesifikasi: >= 10 FPS di laptop CPU kelas menengah, latensi < 1 detik, CPU < 40%.
CPU% dihitung psutil untuk proses ini (100% = satu core penuh). Inferensi dibatasi `inference.target_fps` seperti di aplikasi, kecuali ditandai 'tanpa batas'. Event→bubble: rata-rata = inferensi p50 + rata-rata tunggu tick 0,5 s + animasi 200 ms; maks = inferensi p95 + tick 1 s + 200 ms.

| Waktu | Mesin | Device | imgsz | YOLO wajah | Sumber | Batas FPS | FPS | Latensi p50/p95 (ms) | CPU % | RAM (MB) | Event→bubble rata-rata / maks (ms) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 2026-11-12 11:03 | Darwin arm64 | cpu | 480 | tidak | nthu_seq | 12 | 10.9 | 27 / 38 | 63 | 329 | 727 / 1238 |
| 2026-11-12 11:04 | Darwin arm64 | mps | 480 | tidak | nthu_seq | 12 | 10.7 | 38 / 47 | 24 | 441 | 738 / 1247 |
| 2026-11-12 11:13 | Darwin arm64 | cpu | 480 | tidak | nthu_seq | tanpa batas | 15.2 | 62 / 108 | 182 | 525 | 762 / 1308 |
| 2026-11-26 09:24 | Darwin arm64 | cpu | 480 | ya | nthu_seq | 12 | 11.1 | 62 / 65 | 152 | 526 | 762 / 1265 |
| 2026-11-26 09:24 | Darwin arm64 | mps | 480 | ya | nthu_seq | 12 | 10.8 | 47 / 69 | 36 | 674 | 747 / 1269 |

Catatan run 26 Nov 2026 (Mac Apple M4, **dengan model final `models/best.pt`**, sumber 736 frame nthu-002 640×480, 30 detik):
- Target ≥ 10 FPS terpenuhi (11,1 FPS CPU; 10,8 FPS MPS).
- CPU < 40% terpenuhi di MPS (36%), tidak di CPU saja (152%, naik dari 63% karena detektor wajah ikut berjalan). Di laptop tanpa GPU, aktifkan `inference.performance_mode`.
- Latensi event→bubble rata-rata ±0,75 s (< 1 s); terburuk ±1,27 s.
- Uji ketahanan 10 menit belum diulang dengan model final.

Catatan run 12 Nov 2026 (Mac Apple M4, tanpa model YOLO wajah, sumber 736 frame NTHU 640×480):
- Target ≥ 10 FPS terpenuhi (10,7–10,9 FPS dengan batas 12).
- CPU < 40% terpenuhi di MPS (24%), tidak di CPU saja (63%). Di laptop tanpa GPU, aktifkan `inference.performance_mode`.
- Latensi event→bubble rata-rata ±0,73 s (< 1 s). Kasus terburuk ±1,24 s karena tick analisis 1 detik.
- Baris "tanpa batas" diukur bersamaan dengan uji ketahanan, jadi angkanya kurang mewakili.
- Uji ketahanan 10 menit (aplikasi penuh, offscreen): RSS stabil ±600 MB (tidak ada kebocoran), CPU 15–26%, 0 error.
  Uji 1 jam dengan webcam asli dilakukan oleh pengguna (lihat failure_tests.md).
| 2026-12-15 19:05 | Windows AMD64 | cpu | 480 | ya | frame_manual | 12 | 10.9 | 52 / 73 | 712 | 495 | 752 / 1273 |
| 2026-12-15 19:06 | Windows AMD64 | cpu | 480 | tidak | frame_manual | 12 | 11.3 | 31 / 38 | 710 | 456 | 731 / 1238 |
| 2026-12-15 19:39 | Windows AMD64 | cpu | 480 | ya | seq002 | 12 | 11.2 | 33 / 38 | 124 | 459 | 733 / 1238 |
| 2026-12-15 19:40 | Windows AMD64 | cpu | 480 | tidak | seq002 | 12 | 11.9 | 7 / 9 | 15 | 291 | 707 / 1209 |

Catatan run 15 Des 2026 (laptop Windows 11, AMD Ryzen 7 8840HS, grafis terintegrasi, inferensi CPU, imgsz 480, batas 12 FPS,
sumber 1.232 frame nthu-002 dari data/frame_manual, 30 detik):
- Konfigurasi versi yang dievaluasi (pose aktif, OpenMP default): tanpa detektor 11,3 FPS, 33/40 ms, CPU 716%, 457 MB;
  dengan detektor 11,2 FPS, 59/65 ms, CPU 733%, 496 MB (diukur dengan skrip probe, bukan baris tabel di atas).
- Penyebab CPU ~700%: thread OpenMP PyTorch berputar menunggu (busy-wait); torch.set_num_threads dan OMP_NUM_THREADS saja
  tidak berpengaruh. Per langkah, dengan detektor (skrip probe, input sama):
  pose + tunggu bawaan 11,2 FPS, 59/65 ms, 733%, 496 MB; pose + OMP_WAIT_POLICY=PASSIVE 11,3 FPS, 65/69 ms, 230%, 497 MB;
  tanpa pose + tunggu bawaan 11,3 FPS, 29/31 ms, 709%, 457 MB; tanpa pose + pasif (konfigurasi sekarang) 124%.
- Konfigurasi sekarang (D-037: pose mati, OMP_WAIT_POLICY=PASSIVE di src/__init__.py): dua baris 2026-12-15 19:39 dan 19:40 di tabel.
  Tanpa detektor CPU 15% (memenuhi batas 40%); dengan detektor 124%.

Pengukuran ulang 16 Des 2026 (laptop Windows 11, Ryzen 7 8840HS, inferensi CPU, imgsz 480, batas 12 FPS, sumber 1.232 frame
nthu-002, baterai 72% dengan skema daya High performance). Setiap konfigurasi 3 × 30 detik dengan scripts/benchmark_fps.py
--pipeline; rata-rata ± SB. Data mentah: docs/eval/bench_windows_ulang.txt.

| Konfigurasi | Pose | Tunggu OpenMP | Detektor | FPS | Latensi p50 / p95 (ms) | CPU % | RAM (MB) |
|---|---|---|---|---|---|---|---|
| Dievaluasi | ya | bawaan | ya | 10,6 ± 0,3 | 66 / 77 | 720 ± 21 | 498 |
| Dievaluasi | ya | bawaan | tidak | 11,0 ± 0,1 | 39 / 46 | 706 ± 7 | 463 |
| Dievaluasi + tunggu pasif | ya | PASSIVE | ya | 10,3 ± 0,7 | 82 / 95 | 240 ± 22 | 499 |
| Tanpa pose, tunggu bawaan | tidak | bawaan | ya | 11,1 ± 0,0 | 32 / 35 | 707 ± 1 | 458 |
| Sekarang (D-037) | tidak | PASSIVE | ya | 10,9 ± 0,0 | 54 / 63 | 166 ± 3 | 459 |
| Sekarang (D-037) | tidak | PASSIVE | tidak | 11,9 ± 0,0 | 12 / 15 | 25 ± 1 | 292 |

Tunggu pasif menurunkan CPU tetapi menaikkan latensi (thread yang tidur perlu dibangunkan): 66 → 82 ms dengan pose,
32 → 54 ms tanpa pose. Angka ini menggantikan pengukuran tunggal 15 Des di atas, yang mungkin diambil dalam kondisi daya berbeda.
