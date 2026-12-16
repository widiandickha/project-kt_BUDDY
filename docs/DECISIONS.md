# Catatan Keputusan

Keputusan yang diambil saat spesifikasi ambigu atau saat kode menyimpang dari spesifikasi. Format: ID, konteks, keputusan, alasan.

## FASE 1

### D-001 · Kode lama dipindah ke `legacy/`
- **Konteks:** repo sudah berisi prototipe dari Antigravity dengan struktur yang berbeda dari bagian 3. Hasil auditnya ada di `docs/AUDIT_SPEC.md`.
- **Keputusan:** semua kode lama (`main.py`, `src/`, `scripts/`, `config.yaml`, `README.md`, `DESIGN.md`, `requirements.txt`) dipindah apa adanya ke `legacy/` dengan `git mv`, sehingga riwayatnya tetap terlacak. Venv lama (Python 3.12) diganti nama menjadi `.venv-legacy/`.
- **Alasan:** struktur baru bisa dibangun bersih tanpa bentrok nama, sementara kode lama tetap jadi referensi untuk di-port per fase. `legacy/` **tidak dimaksudkan untuk dijalankan** karena path `models/` di dalamnya kini relatif ke `legacy/`.

### D-002 · Python 3.11 via `uv`
- **Konteks:** spesifikasi meminta Python 3.10 atau 3.11. Di mesin ini, `python@3.11` dari Homebrew rusak di macOS 26: `pyexpat` membutuhkan simbol yang tidak ada di `/usr/lib/libexpat`, sehingga `ensurepip` gagal.
- **Keputusan:** Python 3.11.18 dipasang lewat `uv python install 3.11` (build mandiri yang membawa `libexpat` sendiri). Venv dibuat dengan `uv venv --python 3.11 .venv`.
- **Alasan:** cara paling sederhana yang lolos DoD. `uv` juga yang dulu dipakai untuk venv lama.

### D-003 · Pemilihan device `auto` = CUDA → MPS → CPU
- **Konteks:** spesifikasi hanya menyebut "log `torch.cuda.is_available()`, fallback CPU dengan imgsz=480". Laptop pengembangan adalah Mac Apple Silicon (tanpa CUDA).
- **Keputusan:** `src/core/device.py` memilih CUDA bila ada, lalu Apple MPS, lalu CPU. Accelerator yang diminta tapi tidak tersedia jatuh ke CPU dengan peringatan. Di CPU, `imgsz` dibatasi maksimal 480. `device.py` adalah modul tambahan di luar daftar bagian 3.
- **Alasan:** MPS jauh lebih cepat daripada CPU di Mac. Target performa bagian 8.3 tetap bisa diuji dengan `--device cpu`.

### D-004 · Bagian `logging` di config
- **Konteks:** bagian 7 meminta "logging ke `logs/app.log`, level dari config", tetapi bagian 10 tidak punya kunci untuk itu.
- **Keputusan:** ditambahkan `logging: {level: INFO, file: logs/app.log}`.

### D-005 · Validasi config saat dimuat
- **Keputusan:** `load_config()` menolak config bila: ada bagian yang hilang, `score.weights` tidak berjumlah 1.0, `low ≥ high`, `fusion_w_ear + fusion_w_yolo ≠ 1.0`, atau `privacy.save_frames = true`.
- **Alasan:** aturan "total bobot = 1.0" dan "frame tidak boleh ditulis ke disk" ditegakkan di satu tempat.

### D-006 · Benchmark menerima sumber selain webcam
- **Keputusan:** `scripts/benchmark_fps.py` punya opsi `--source <video/gambar>` dan `--no-show`. Bobot `yolov8n.pt` resmi diunduh otomatis ke `models/`.
- **Alasan:** benchmark bisa diuji ulang tanpa kamera (CI atau mesin tanpa webcam). Mode default tetap webcam + jendela live sesuai DoD.

## FASE 2

### D-007 · MRL Eye tidak dipakai untuk detektor
- **Konteks:** MRL berisi potongan satu mata (inframerah, ±80–150 px), bukan frame webcam wajah penuh. Kode lama memberinya box 90% gambar.
- **Keputusan:** MRL tidak diimpor ke dataset detektor.
- **Alasan:** domainnya beda dan tidak cocok dengan konvensi box D-009.

### D-008 · Skema nama file mentah `<subjek>__<petunjuk>__<kondisi>__<id>`
- **Keputusan:** semua gambar di `data/raw/` diberi nama sesuai skema ini (`training/common.py`). Contoh subjek: `self-andi`, `nthu-001`, `uta-12`.
- **Alasan:** split per orang dan uji per kondisi (FASE 8.1) butuh identitas subjek dan kondisi. Pemisah `__` tetap utuh walaupun Roboflow menambahkan akhiran `_jpg.rf.<hash>`.

### D-009 · Konvensi box
- **Keputusan:**
  - `mata_*`: **satu box untuk kedua mata**.
  - `menguap`: wajah bawah, dari pangkal hidung sampai dagu, termasuk mulut.
  - `kerutan_dahi`: dahi dan alis.
  - Rincian lengkap ada di `docs/ANOTASI.md`.
- **Alasan:** box satu mata di jarak 90 cm hanya sekitar 20 px, sulit untuk YOLOv8n di imgsz 480. Box gabungan lebih besar dan stabil. Kondisi satu mata terpejam jarang terjadi dan EAR per mata tetap tersedia dari MediaPipe. Dengan konvensi ini tidak ada aturan kiri/kanan, jadi horizontal flip aman dipakai.

### D-010 · Overlay tercetak di NTHU-DDD dihapus
- **Konteks:** sekitar 97% frame NTHU versi Kaggle (samymesbah) memuat kotak berwarna tercetak (wajah hijau, mata biru, mulut merah) yang sering tidak pas. Model bisa belajar mengenali garis itu, bukan wajahnya.
- **Keputusan:** saat import, piksel berwarna (selisih kanal > `overlay_color_diff`) di-inpaint, karena frame aslinya grayscale. Pengecekan acak menunjukkan 0 frame yang masih berwarna.
- **Catatan FASE 3:** frame NTHU grayscale, sedangkan webcam berwarna. Kesenjangan domain ini perlu ditutup dengan rekaman relawan (berwarna) dan/atau augmentasi grayscale saat training.

### D-011 · Pra-anotasi dari landmark MediaPipe
- **Keputusan:**
  - `scripts/preannotate.py` membuat draf box: EAR < 0.18 → `mata_tertutup`, EAR > 0.24 → `mata_terbuka`, di antaranya ditandai `ragu_mata`; MAR > 0.45 → `menguap`.
  - `kerutan_dahi` hanya diberikan dari petunjuk instruksi, karena landmark tidak bisa menilai kerutan dengan andal.
  - Label yang sudah ada tidak pernah ditimpa tanpa `--overwrite`.
- **Alasan:** anotasi ribuan frame dari nol terlalu lambat. Draf ini mempercepat kerja, tapi **tetap harus dikoreksi manual** sesuai spesifikasi.

### D-012 · Algoritma split dan pengecekan DoD
- **Split:** subjek utuh dibagikan secara greedy agar mendekati 70/20/10 jumlah gambar. Dengan ≥ 3 subjek, val dan test masing-masing dijamin dapat satu subjek; dengan 2 subjek, val yang dijamin. Ada `--assign` untuk memaksa subjek ke split tertentu.
- **Augmentasi:** offline dan hanya di train (`__aug<k>`). Ultralytics tetap menjalankan augmentasi online saat training.
- **DoD `yolo val`:** dijalankan lewat `training/check_dataset.py` dengan YOLOv8n 4 kelas tanpa bobot, agar nama kelas cocok. Metriknya ≈ 0 dan memang tidak bermakna di fase ini.
- **Sampling NTHU:** frame-nya berurutan dari video, sehingga diambil merata per grup (subjek × kacamata × skenario). Kuota per petunjuk ada di config (`menguap` 300 agar instance menguap cukup).

## FASE 3

### D-013 · Input detektor grayscale
- **Konteks:** seluruh data NTHU grayscale, sedangkan webcam dan rekaman relawan berwarna (D-010).
- **Keputusan:** `det.grayscale: true`.
  - `split_dataset.py` mengubah gambar berwarna menjadi grayscale 3 kanal. Gambar yang sudah abu-abu cukup di-link.
  - `FaceDetector.predict()` mengubah frame webcam dengan cara yang sama.
  - Augmentasi warna Ultralytics (`hsv_h`, `hsv_s`) dimatikan.
- **Alasan:** cara paling sederhana agar training dan inferensi melihat domain yang sama. Warna tidak dibutuhkan untuk membedakan mata tertutup, menguap, atau kerutan dahi.

### D-014 · Training di Apple MPS
- **Keputusan:** training memakai device `auto`, yang di Mac berarti MPS. Hyperparameter mengikuti spesifikasi: `epochs=100, imgsz=640, batch=16, patience=20`, plus `deterministic=True, seed=42`.
  - Ultralytics memaksa `workers=0` di MPS.
  - Kecepatannya sekitar 4 menit per epoch untuk 5.114 gambar train (2.557 asli + 2.557 augmentasi).
- **Status (12 Nov 2026):** run pertama dengan label draf dihentikan atas permintaan setelah 2 epoch (val mAP50 0,90 → 0,86). Angka tinggi ini wajar karena label draf berasal dari aturan MediaPipe yang mudah ditiru. Checkpoint ada di `runs/detect/face/` (bisa dilanjutkan dengan `--resume`). `models/best.pt` belum dibuat, sehingga DoD FASE 3 belum terpenuhi.
- **Model v1 (19 Nov 2026):** dilatih ulang dari awal di RTX 3050 (bantuan teman, `dataset_v1_draf`, label draf) mengikuti `docs/PANDUAN_TRAINING.md`.
  - Berhenti otomatis di epoch 30 (patience 20) setelah 53 menit. Epoch terbaik 10.
  - Hasil di split test (nthu-006) direproduksi sama persis di M4: mAP50 0,853 (mata_terbuka 0,95, menguap 0,85 dengan hanya 9 instance, mata_tertutup 0,76).
  - Kelemahan utama: 78 dari 192 mata terbuka diprediksi tertutup (subjek uji berkacamata). `kerutan_dahi` tidak bisa dideteksi karena belum ada datanya.
  - Bobot ada di `models/best.pt`, run di `runs/detect/face_rtx3050/`. Aplikasi otomatis memakainya. Fusi mata tetap 0,6 EAR + 0,4 YOLO, jadi YOLO saja tidak cukup untuk memicu "mata tertutup".
  - Ini **model sementara**, bukan untuk Bab IV. Model final dilatih setelah label dikoreksi dan rekaman relawan masuk.
- **Catatan:** beberapa operasi MPS tidak punya implementasi deterministik (muncul peringatan), sehingga hasil bisa sedikit berbeda antar-run. Untuk run final, GPU CUDA atau Google Colab lebih cepat; caranya cukup `--device cuda`.

### D-015 · Evaluasi dan status label
- **Keputusan:**
  - `training/evaluate.py` mengevaluasi split **test** (subjek yang tidak dipakai saat training) di imgsz training, lalu menulis `docs/eval/metrics.md`, `metrics.json`, confusion matrix, kurva PR/F1, dan kurva training.
  - Flag `--label-status` defaultnya `draf`, dan laporannya diberi peringatan "tidak untuk Bab IV". Pakai `--label-status final` hanya setelah label dikoreksi manual.
- **Alasan:** mencegah angka dari label otomatis tidak sengaja masuk laporan.
- **Catatan:** inferensi runtime memakai `inference.imgsz=480` agar lebih cepat. Selisih akurasi 640 vs 480 diukur di FASE 8 (`evaluate.py --imgsz 480`).

## FASE 4

### D-016 · Detektor YOLO wajah opsional
- **Konteks:** training ditunda karena belum ada hardware yang memadai, sehingga `models/best.pt` belum ada.
- **Keputusan:** seluruh pipeline jalan tanpa YOLO wajah.
  - EAR (sumber utama mata) tetap dari MediaPipe.
  - `yawn` diambil dari MAR > `landmark.mar_yawn`.
  - `brow_furrow` diambil dari rasio alis di bawah baseline kalibrasi × (1 − `landmark.brow_drop`). Ini rencana cadangan dari risiko `kerutan_dahi`.
  - Begitu `models/best.pt` ada, nilai confidence YOLO otomatis dipakai dan `det_available = true`.

### D-017 · Tambahan pada kontrak data dan modul `engine.py`
- **`FrameFeatures`** mendapat field tambahan `det_available`, `mar`, `brow_ratio`, dan `nose_xy`. Gunanya: fusi hanya dipakai saat YOLO tersedia, ada data mentah untuk cadangan landmark dan kalibrasi, dan posisi hidung untuk `trajectory_motion`.
- **`StressSnapshot`** mendapat `raw_score` (sebelum EMA) dan `burnout_risk`.
- **Dataclass baru:** `HabitAlert` dan `PresenceEvent`.
- **`src/analysis/engine.py`** menggabungkan window, scorer, burnout, dan habit di balik `add()`/`tick()`. Modul ini dipakai oleh `replay.py` dan pipeline FASE 7, supaya logikanya hanya ada di satu tempat.

### D-018 · Rumus postur dan jendela panjang
- **`shoulder_slouch`:** spesifikasi menulis `(nose_y − mean(shoulder_y)) / lebar_bahu` dan "makin kecil = kepala makin turun". Karena sumbu y gambar mengarah ke bawah, rumus itu justru membesar saat kepala turun. Yang dipakai: `(mean(shoulder_y) − nose_y) / lebar_bahu`, yang memang mengecil saat kepala turun.
- **`head_pitch_proxy`:** `(nose_y − mean(shoulder_y)) / tinggi_frame`.
- **Jendela panjang 30 menit:** tidak disimpan per frame. Kebutuhannya dipenuhi oleh timer di `HabitEvaluator` (durasi 2–3 menit dan 50 menit) dan rata-rata per menit di `BurnoutTrend`, sehingga memorinya kecil.

### D-019 · Detail perhitungan yang ambigu di spesifikasi
- **Fusi mata:** sinyal EAR biner, sinyal YOLO berupa confidence, lalu dibandingkan dengan `ear.fusion_threshold` 0,5. Dengan bobot 0,6/0,4, EAR praktis menentukan saat keduanya ada, sedangkan YOLO menjadi cadangan saat EAR tidak ada.
- **Blink abnormal:** jarak blink rate di luar rentang normal `score.blink_normal` [15, 20] per menit, dibagi 15.
- **Motion:** rata-rata standar deviasi posisi hidung ternormalisasi, dibagi `score.norm.motion` (0,05).
- **Menguap:** episode ≥ 1 detik dihitung sekali. Episode berikutnya yang mulai < 10 detik kemudian tidak dihitung, dan hitungan disimpan antar-tick agar tidak ganda.
- **Skor:** dihitung bila jendela sudah berisi ≥ `score.min_window_sec` (20 detik) dan pengguna terlihat. Tidak dihitung selama `user_away`.
- **Burnout slope:** satuannya poin per jam, dari regresi linier rata-rata bergerak 30 menit selama 4 jam terakhir. `slope_min` 0,5 diartikan 0,5 poin per jam.
- **late_night:** jam ≥ 23 sampai < 04 dihitung sebagai satu malam, jadi alert hanya muncul sekali.
- **good_break:** away 5–15 menit setelah kerja ≥ `habit.long_work_min` (30 menit).
- **doing_great:** 2 jam berturut-turut di level rendah.

## FASE 5

### D-020 · State machine Buddy
- **Bentuk:** enum 12 state + tabel transisi `(state, trigger) → state` di `buddy_state.py`.
- **Aturan prioritas:**
  - Baris yang ditulis khusus untuk state saat ini selalu boleh (misalnya WORRIED --stress_calm--> IDLE).
  - Baris wildcard tidak boleh memotong reaksi berprioritas lebih tinggi.
  - Mood dasar (IDLE, WORRIED, CONCERNED, SLEEPY, SLEEPING) tidak diganti mood yang lebih rendah.
  - Reaksi singkat berprioritas rendah (HAPPY saat WORRIED) boleh tampil, lalu kembali ke mood dasar.
  - Klik pengguna selalu dijawab, kecuali saat tidur.
  - SLEEPING hanya bangun lewat `user_returned`.
- **ALERT:** di `animations.yaml`, ALERT tidak berulang (pop 1,5 detik). Setelah animasinya selesai, kucing kembali ke mood dasar (WORRIED bila stres masih tinggi). "Saran selesai" (Oke/tutup bubble) membawa ke IDLE.
- **STRETCH:** diputar saat pengguna menekan Oke pada saran `need_break`.

### D-021 · `BuddyEvent` dan pemetaan event
- `BuddyEvent.kind` adalah trigger state machine, sedangkan `message_key` adalah kunci bank saran (kosong berarti tanpa bubble).
- `event_mapper.py` mengubah output analisis menjadi BuddyEvent:
  - kenaikan level → `stress_sedang` / `stress_tinggi`
  - rendah selama `buddy.calm_sec` → `stress_calm`
  - `burnout_risk` saat mulai terdeteksi
  - indikator PERCLOS atau menguap ternormalisasi ≥ `buddy.sleepy_component` → `sleepy`
  - away ≥ `away_sleep_sec` → `user_away_long`
  - ≥ 4 `good_break` sehari → `celebrate`
  - alert habit dipetakan 1:1.

### D-022 · Bubble, menu, dan Do Not Disturb
- **Tombol bubble:**
  - "Jangan ingatkan hari ini" hanya membisukan **kunci saran itu** sampai tengah malam.
  - "Diam hari ini" di menu klik kanan membisukan semua saran.
  - "Nanti" menunda kunci itu 10 menit.
  - Bubble yang hilang sendiri dicatat "diabaikan" dan dihitung untuk eskalasi nada.
- **Batas 8 bubble per jam** berlaku untuk semua severity.
- **Klik kucing** menampilkan "Meong!" lewat bubble, karena belum ada aset suara.
- **Deteksi fullscreen** bersifat best-effort: di macOS memakai Quartz (`pyobjc-framework-Quartz`), di Windows memakai ctypes, dan di platform lain nonaktif. Saat ada aplikasi lain yang fullscreen, kucing disembunyikan dan saran ditahan.
- **Opsi aktivitas keyboard intens** (spesifikasi 5.5, sifatnya opsional) tidak dibuat, karena butuh hook keyboard global yang bermasalah untuk privasi.

## FASE 6

### D-023 · Database dan ringkasan harian
- **Skema:** sesuai spesifikasi, ditambah tabel `app_state` (key/value teks, misalnya status disclaimer first-run) lewat migrasi versi 2. Indeks ditambahkan pada kolom `ts`.
- **Penulisan:** `DbWriter` (thread terpisah) mem-flush antrean setiap `storage.flush_sec` dan saat aplikasi ditutup. `stress_log` ditulis setiap `storage.log_every_sec` (10 detik). Respons saran diperbarui berdasarkan `(ts, message_key)`, karena `advice_log` tidak punya kolom id.
- **Definisi ringkasan:**
  - `work_minutes`: jumlah baris dengan pengguna terlihat × 10 detik.
  - `break_count`: event `user_returned` dengan away ≥ `habit.away_min_sec`.
  - `longest_stretch_min`: deret baris hadir terpanjang (jeda > 3 interval memutus deret).
  - `bad_posture_minutes`: jumlah event `bad_posture` × `posture_hold_min`.
  - `yawn_total`: event `yawn`.
  - `advice_followed`: respons `oke`.
- **health_score:** `100 − avg × 0,5 − 5/jam kerja melebihi 50 menit tanpa jeda − 2 per 10 menit postur buruk + 3 per good_break (maks 15)`, di-clamp ke 0..100. Semua koefisien ada di `config.health`.
- **Grafik dashboard:** memakai matplotlib (`backend_qtagg`) agar tidak menambah dependensi baru.

## FASE 7

### D-024 · Integrasi runtime
- **Thread:**
  - A: `CaptureThread`, antrean 2 frame yang membuang frame lama.
  - B: `InferenceThread`. Model MediaPipe dan YOLO dibuat di dalam thread ini.
  - Tick analisis 1 detik berjalan di **main thread** lewat `QTimer` (spesifikasi membolehkan thread C *atau* timer). Dengan begitu Buddy, database, dan dashboard tidak butuh sinkronisasi tambahan.
- **Jeda vs fullscreen:**
  - "Jeda" melepas perangkat kamera (lampu kamera mati) dan menghentikan inferensi.
  - Fullscreen hanya menghentikan inferensi; kamera tetap terbuka agar bisa lanjut cepat.
  - Setelah jeda, status kehadiran di-reset, jadi menjeda tidak dihitung sebagai `user_away`.
- **Ketahanan:**
  - Kamera hilang atau dipakai aplikasi lain → dicoba lagi tiap `camera.retry_sec`, kucing tidur, dan tooltip tray memberi tahu.
  - Error inferensi berturut-turut ≥ `runtime.restart_after_errors` → model dimuat ulang.
  - Thread inferensi mati → dijalankan ulang oleh watchdog di tick.
  - Saat keluar: thread dihentikan, ringkasan hari ini ditulis, database di-flush.
- **Performa:**
  - FPS < `runtime.min_fps` → pose dijalankan tiap 2–3 frame, lalu deteksi YOLO tiap 2 frame; kembali normal bila FPS pulih.
  - `inference.performance_mode` memaksa pose tiap 3 dan deteksi tiap 2 frame.
- **Pengaturan pengguna:** disimpan di `data/settings.yaml` (overlay di atas `config.yaml`, di-ignore git), sehingga `config.yaml` beserta komentarnya tidak pernah ditulis ulang oleh aplikasi.
- **Log:** `logs/app.log` berputar (1 MB × 3), tanpa data sensitif.
- **Opsi uji:** `--record-features` menyimpan FrameFeatures (angka saja) untuk replay dan uji event FASE 8. `--source` menerima file video atau folder gambar.
- **Packaging PyInstaller:** opsional di spesifikasi dan belum dibuat.

## FASE 8

### D-025 · Tool pengujian dan batasan hasilnya
- **8.1 Akurasi per kondisi** (`training/evaluate_robustness.py`) punya dua metode:
  - `yolo`: mAP per kondisi, butuh `models/best.pt`.
  - `landmark`: aturan EAR/MAR yang dipakai aplikasi tanpa YOLO.
  - Kondisi diambil dari tag nama file. Dengan label draf, metode landmark melingkar (hasilnya 1,00), jadi hasilnya tidak disimpan ke repo.
- **8.2 Akurasi event:**
  - `scripts/scenario_session.py` memandu sesi berskenario (3× menguap, pejam lama, tangan ke dahi, plus bicara sebagai negatif) dan menulis label dari jadwal skrip.
  - `scripts/eval_events.py` mencocokkan deteksi dengan label (±2 detik, satu-ke-satu).
  - Deteksi memakai aturan yang sama dengan aplikasi.
- **8.3 Performa:**
  - `benchmark_fps.py --pipeline` mengukur stack aplikasi (MediaPipe + pose + YOLO bila ada).
  - Inferensi kini dibatasi `inference.target_fps` (12), baik di aplikasi maupun di benchmark. Tanpa batas, CPU terbuang untuk FPS yang tidak dibutuhkan (131% vs 63% di mode CPU).
  - Latensi event→bubble dilaporkan sebagai rata-rata dan maksimum, karena tick analisis 1 detik (spesifikasi 4.1) membuat kasus terburuknya di atas 1 detik.
- **8.4 / 8.5 Kuesioner:**
  - `scripts/analyze_questionnaire.py` menghitung Pearson dan Spearman dari skor sistem (rata-rata 30 menit sebelum pengisian) terhadap rating subjektif, per peserta dan gabungan.
  - Skrip yang sama merangkum Likert UX dan rasio saran yang diikuti dari `advice_log`.
  - Template CSV tersedia di `docs/eval/templates/`.
- **8.6 Uji kegagalan:** checklist di `docs/eval/failure_tests.md`. Uji yang butuh perangkat atau manusia (1 jam webcam asli, multi-monitor, DPI, masker) diisi oleh pengguna.
- **Belum bisa diisi tanpa partisipan atau model:** akurasi model per kelas, robustness YOLO, akurasi event dari sesi nyata, korelasi kuesioner (≥ 10 partisipan), dan UX.

## FASE 9

### D-026 · Aset laporan
- **`scripts/make_report_assets.py`:**
  - Selalu membuat diagram arsitektur, alur fase, lembar 12 ekspresi Buddy, dan timeline skor dari replay sampel sintetis.
  - Membuat grafik metrik model, akurasi event, performa, korelasi kuesioner, dan UX hanya bila file hasilnya ada.
  - `docs/report_assets/README.md` mencatat grafik mana yang masih menunggu data.
- **`docs/LAPORAN.md`:** memetakan setiap bab laporan ke file di repo, dan berisi keterbatasan, etika & privasi, serta skenario demo 5 menit (termasuk cadangan tanpa webcam).
- **Video demo:** tidak dibuat di repo, karena harus direkam pengguna dan tanpa wajah orang lain tanpa izin.

## Pembaruan setelah FASE 9

### D-027 · Sprite kucing final
- **Keputusan:** sprite placeholder dari Lampiran B diganti dengan ilustrasi vektor orisinal (kucing oranye bergaris, gaya stiker) yang digambar dengan QPainter oleh `scripts/generate_cat_sprites.py`.
- **Kontrak tetap sama:** 12 PNG RGBA 512×512, kaki di bawah-tengah, dan nama file sama dengan nama state. Jadi `animations.yaml`, transform, dan overlay kode tidak berubah.
- **Pose:** kepala selalu di separuh atas kanvas, sesuai asumsi overlay. `stretch` dan `sleeping` memakai pose rebah. `wake_greet` dan `celebrate` mengangkat kaki depan.
- **Alasan:** gambar dari internet berisiko hak cipta. Script ini bisa diulang, dan PNG-nya tetap bisa ditimpa gambar sendiri.

### D-028 · Tata letak dashboard
- **Keputusan:** dashboard memakai kartu dalam area yang bisa di-scroll, dengan susunan:
  - Kartu utama: kucing beserta kalimat sesuai kondisi hari itu, rata-rata stres, dan label level.
  - Cincin health score.
  - Enam kartu statistik.
  - Tiga grafik di kartu terpisah. Grafik per jam memberi warna latar sesuai zona level.
  - Insight dalam bentuk kartu.
  - Navigasi tanggal: ‹ › dan "Hari ini".
- **Alasan:** status hari itu langsung terbaca, dan Buddy menjadi wajah dashboard. Isi data dan ekspor CSV tidak berubah.

### D-029 · Impor folder milik sendiri
- **Keputusan:** `import_public.py folder` mengimpor foto/video dari `data/incoming/<kelas>/<kode_orang>/` (default kelas `kerutan_dahi`) ke `data/raw/ext-<kode>/<kelas>/`. Kelas dipakai sebagai petunjuk untuk pra-anotasi.
- **Alasan:** `kerutan_dahi` tidak tersedia di dataset publik mana pun. Satu folder per orang menjaga split per subjek tetap berlaku.

### D-030 · Sumber tambahan dari Roboflow dan pembagian kerja dataset
- **Sumber:**
  - *Driver yawn* (UC3M, frame YawDD, CC BY 4.0) untuk `menguap`.
  - *Roboflow One wrinkles* (CC BY 4.0, kelas `frown`) sebagai pelengkap `kerutan_dahi`. Isinya kebanyakan kerutan permanen orang tua, jadi dibatasi 300 gambar agar model tidak belajar "wajah tua = stres".
  - UTA-RLDD (CC0) diunduh per fold untuk menambah jumlah orang.
- **Importer:** `import_public.py roboflow` hanya memakai label sumber sebagai petunjuk per gambar, lalu box-nya digambar ulang oleh pra-anotasi (D-009 dan D-011). Ekspor Roboflow tidak menyimpan identitas orang, jadi seluruh ekspor menjadi satu subjek `rf-<nama>` dan ditaruh di train, kecuali `--subjek-regex` bisa membaca kode orang dari nama file.
- **Pembagian kerja:**
  - Teman yang punya GPU mengurus seluruh alur dataset sampai training ([PANDUAN_DATASET.md](PANDUAN_DATASET.md)).
  - Pemilik proyek mengurus relawan dan formulir persetujuan, lalu mengirim rekaman lewat Drive yang hanya dibagikan ke email teman.
  - Anotasi dikerjakan di CVAT, bukan di proyek Roboflow publik, karena NTHU, UTA, dan relawan tidak boleh disebarkan ulang.

### D-031 · `kerutan_dahi` ditunda dan memakai aturan landmark
- **Konteks:** tidak ada dataset terbuka yang cocok. DISFA, CK+, dan UNBC hanya bisa diminta oleh dosen atau peneliti. Roboflow *wrinkles* berisi kerutan permanen, bukan ekspresi. Rekaman relawan juga tidak dikumpulkan.
- **Keputusan:**
  - Detektor tetap 4 kelas, jadi indeks kelas, `data.yaml`, dan model lama tetap cocok. Kelas `kerutan_dahi` dibiarkan tanpa data.
  - `det.landmark_classes: [kerutan_dahi]` membuat `brow_furrow` tetap dihitung dari aturan landmark walaupun `models/best.pt` aktif. Tanpa pengaturan ini, nilai `brow_furrow` selalu 0, karena YOLO tidak pernah melihat kelas tersebut, sehingga komponen kerutan hilang dari skor.
  - Bobot skor tidak diubah.
- **Akibat:** kerutan hanya terdeteksi setelah kalibrasi, karena butuh baseline `brow_ratio`. Metrik detektor untuk kelas ini ditulis "–". Keterbatasan ini dicatat di LAPORAN.md.

### D-032 · Pratinjau kamera
- **Keputusan:** jendela `src/ui/preview_window.py` bisa dibuka dari menu kucing, menu tray, atau `--preview`. Isinya:
  - Frame terbaru beserta kotak YOLO (warna per kelas dan confidence), kotak landmark (wajah, mata, mulut), dan kerangka pose.
  - Panel status indikator yang memakai aturan yang sama dengan skor: `eye_closed` dengan fusi EAR+YOLO, MAR, kerutan landmark (D-031), postur dan jarak terhadap kalibrasi, skor stres, dan FPS.
- **Aliran data:** `InferenceThread.frame_listener` hanya diisi selama jendela terbuka (`Pipeline.set_preview_listener`), jadi saat tertutup tidak ada biaya tambahan. Frame diberikan apa adanya (tanpa inferensi tambahan). Jendela hanya menyimpan frame terbaru dan menggambarnya sekitar 15 Hz di thread utama.
- **Privasi:** frame hanya ada di memori. Tidak ada tombol screenshot atau rekam. Selama jendela terbuka tampil label "LIVE · tidak disimpan". Saat ditutup, frame dibuang dan listener dilepas. Test memastikan tidak ada `imwrite` atau `QImage.save`.
- **Kegunaan:** membantu pengguna memahami kenapa Buddy bereaksi, mengecek posisi kamera dan pencahayaan, dan dipakai untuk demo atau gambar Bab IV (pakai wajah sendiri).

### D-033 · Model final menggantikan v1
- **Keputusan:** `models/best.pt` diganti dengan hasil training final (`runs/detect/face_final`: 13 subjek train, termasuk 11 orang UTA dan Roboflow driver-yawn; epoch terbaik 35). v1 disimpan sebagai `models/best.prev.pt` untuk perbandingan.
- **Alasan:** pada dua subjek NTHU yang tidak dipakai melatih bobot kedua model, mAP50 naik (0,923→0,956 dan 0,853→0,951), dan kesalahan "mata terbuka terbaca tertutup" turun dari 19,4% ke 9,0% (`docs/eval/perbandingan_model.md`).
- **Catatan jujur:** label dataset final dibuat ulang oleh pra-anotasi tepat sebelum split dan tidak dikoreksi manual, jadi status labelnya tetap **draf** walau evaluasi aslinya ditandai `final`. `metrics.md` dan `metrics.json` sudah dikoreksi.
- **Akibat:** model final lebih sering melewatkan mata terpejam (16,9% vs 10,8%), tapi efeknya diredam fusi EAR (D-019). Konfigurasi aplikasi tidak berubah.

### D-034 · Uji pengguna lewat versi web
- **Keputusan:** penerimaan pengguna diukur lewat versi web (`web/`, GitHub Pages) yang menjalankan `analysis.js`, salinan 1:1 aturan Python dengan parameter dari `config.yaml` (`scripts/export_web.py`). Kesetaraannya dijaga oleh `tests/test_web_parity.py`: level sama 599/599 detik, selisih skor maksimum 0,005 dari pembulatan.
- **Protokol:** satu sesi tanpa kelompok kontrol, 13–14 Desember 2026. Isian dikeluarkan bila 10 butir SUS dijawab sama atau durasi mencoba < 20 detik (jendela skor butuh 20 detik data). Hasil: 30 isian, 27 dianalisis.
- **Privasi:** video hanya diproses di browser. Sheet hanya menerima jawaban dan ringkasan angka. Repo hanya menyimpan data anonim berkode R01–R30 (`docs/eval/uji_pengguna_anon.csv`); ekspor mentah yang memuat nama tidak di-commit.
- **Presisi:** `scripts/analyze_user_test.py` menyimpan nilai p dengan 6 desimal. Sebelumnya dibulatkan 4 desimal lalu dibulatkan lagi saat ditulis, sehingga Wilcoxon p = 0,00654 sempat tertulis 0,006; yang benar 0,007.

### D-035 · Dokumen pengumpulan dibangun dari skrip
- **Keputusan:** laporan, artikel, dan presentasi dibuat oleh `scripts/build_laporan.js`, `scripts/build_artikel.js`, dan `scripts/build_ppt.js`, yang membaca angka langsung dari `docs/eval/`. PDF diekspor dengan Word/PowerPoint (`scripts/export_pdf.applescript`) supaya daftar isi dan font sama dengan yang dilihat dosen.
- **Akibat:** isian manual di Word (sampul, nama penulis) tertimpa bila dokumen dibangun ulang, jadi isian itu dikerjakan paling akhir. Panduan ada di `docs/pengumpulan/README.md`.

### D-036 · Deteksi tangan ke dahi dihapus

- **Alasan:** pada dua sesi uji kejadian berskenario, aturan tangan ke dahi mencocokkan 0 dari 6 gerakan (1 dari 6 dengan jendela lebar). Dari keypoint yang tersimpan, saat telapak di dahi pergelangan tangan sering di luar batas 0,45 × lebar bahu atau di bawah hidung, sedangkan batas yang lebih longgar ikut memicu saat tangan di dekat wajah tanpa menyentuh dahi.
- **Perubahan:** aturan dihapus dari `pose_estimator.py`, fitur, jendela analisis, skor, pipeline, pratinjau, demo web, perekam uji, dan evaluator. Bobotnya (0,20) dibagi proporsional ke indikator lain: PERCLOS 0,44, menguap 0,31, kedip 0,19, gerak kepala 0,06. Kolom `hand_count` di basis data dibiarkan (diisi 0) agar basis data lama tetap terbaca.
- **Dampak:** studi pengguna 28 responden dan uji kejadian dijalankan dengan versi lama yang masih memakai tangan ke dahi; angka di artikel berasal dari versi itu. Bobot baru belum diuji pada pengguna.

### D-037 · Model pose dimatikan dan thread OpenMP menunggu pasif

- **Alasan:** setelah D-036, pose hanya dipakai pengingat postur yang tidak dievaluasi, tetapi menggandakan latensi inferensi (59 menjadi 33 ms tanpa pose di laptop Windows Ryzen 7 8840HS). Beban CPU ~710% di laptop itu berasal dari thread OpenMP PyTorch yang berputar saat menganggur (busy-wait); `OMP_WAIT_POLICY=PASSIVE` menurunkannya ke ~120% pada FPS yang sama, sedangkan `torch.set_num_threads` dan `OMP_NUM_THREADS` tidak berpengaruh.
- **Perubahan:** `pose.enabled: false` di `config.yaml`; `default_models` dan `scripts/benchmark_fps.py` tidak memuat pose bila mati; `src/__init__.py` menyetel `OMP_WAIT_POLICY=PASSIVE` (nilai dari lingkungan tetap dihormati). Pengingat postur bungkuk tidak aktif tanpa pose; pengingat jarak layar tetap jalan karena memakai landmark wajah, dan kehadiran pengguna kini hanya dari landmark. Demo web tidak diubah.
- **Dampak (pengukuran ulang 16 Des, 3 × 30 detik, baterai):** dengan detektor, penantian pasif saja menurunkan CPU 720% → 240%, lalu tanpa pose 166% (tanpa pose tetapi tunggu bawaan masih 707%); tanpa detektor 25%. Penantian pasif menaikkan latensi (32 → 54 ms tanpa pose) tanpa menurunkan FPS di bawah 10. Angka di `docs/eval/performance.md`.

### D-038 · Kejadian pejam lama butuh minimal 1 detik

- **Alasan:** pada dua sesi uji kejadian, pejam lama palsu berdurasi median 0,7–0,8 detik, sedangkan pejam sesuai instruksi 1,0–4,9 detik. Batas 0,4 detik ikut menghitung kedipan lambat (precision 0,09–0,11). Batas 1,0 detik dipilih post hoc dan harus dikonfirmasi pada partisipan baru.
- **Perubahan:** `ear.long_closure_ms: 1000`. Jendela analisis menghitung pejam ≥ 1 detik sebagai kejadian `eye_closed_long` (dicatat pipeline ke tabel `events`); evaluator kejadian memakai batas yang sama; demo web memakai nilai ini untuk umpan balik pejam lama (sebelumnya 1,2 detik). PERCLOS tetap memakai `microsleep_ms` 400 ms, jadi skor tidak berubah.

### D-039 · Ambang EAR adaptif terhadap arah pandang

- **Alasan:** pada sesi kerja nyata k01 (20 menit mengetik, berkacamata), mata terbaca tertutup 48% waktu dan 67–75% pada menit 5–15, dengan 119 kejadian pejam lama. Median EAR saat bekerja 0,229 dibanding 0,260 saat kalibrasi menatap layar: menunduk ke keyboard menyempitkan mata dalam waktu lama sehingga EAR terus di bawah ambang tetap.
- **Perubahan:** `ear_adaptive` (aktif): tingkat mata terbuka dilacak sebagai persentil ke-75 EAR selama 60 detik terakhir (minimal 10 detik data), lalu ambang = ambang kalibrasi × persentil / EAR terbuka kalibrasi, dibatasi antara 0,8 × ambang dan ambang kalibrasi. Ambang hanya bisa turun, tidak naik. Dipakai di analisis desktop, evaluator kejadian, dan demo web (`EarBaseline`). Parameter ditetapkan sebelum membandingkan hasil dan tidak disetel ulang.
- **Dampak pada data yang ada:** k01: mata tertutup 48% → 31%, pejam lama 119 → 67, PERCLOS rata-rata 0,45 → 0,27. Sesi berlabel: pejam lama e01 TP/FP 3/8 → 3/5; p01 dan p02 tidak berubah; menguap tidak berubah. Belum ada label untuk k01, jadi sisa 31% tidak bisa dipastikan apakah pejam sungguhan atau masih efek menunduk. Perlu dikonfirmasi pada peserta baru.

### D-040 · Tolak kalibrasi yang tidak masuk akal

- **Alasan:** dua sesi KSS dari uji 16 Desember (k02, k03) lolos kalibrasi padahal hasilnya tidak masuk akal: k02 EAR terbuka 0,068 (wajah kurang terbaca), k03 selisih terbuka–tertutup hanya 0,002 (mata tidak dipejamkan). Ambang yang dihasilkan (0,059 dan 0,248) membuat mata hampir tidak pernah atau hampir selalu terbaca tertutup.
- **Perubahan:** kalibrasi ditolak bila EAR terbuka < `calibration.min_open_ear` (0,15) atau selisih terbuka–tertutup < `calibration.min_gap` (0,03); aplikasi lalu meminta ulang atau memakai ambang bawaan. Berlaku di desktop, demo web, dan perekam KSS. `analisis_kss.py` memakai ambang bawaan untuk baris yang kalibrasinya tidak lolos aturan ini.

## Catatan untuk FASE 2: dataset yang tersedia

Tiga dataset Kaggle yang dimiliki tim:

| Dataset | Isi | Cocok untuk | Batasan |
|---|---|---|---|
| [MRL Eye Dataset](https://www.kaggle.com/datasets/akashshingha850/mrl-eye-dataset) | Potongan **satu mata** (inframerah, grayscale) dengan label awake/sleepy, banyak subjek | Kontras `mata_terbuka`/`mata_tertutup` level crop; pengujian EAR tidak bisa | Bukan wajah penuh, jadi tidak sama dengan frame webcam. Tidak ada bounding box. |
| [UTA-RLDD](https://www.kaggle.com/datasets/rishab260/uta-reallife-drowsiness-dataset) | **Video webcam** banyak partisipan (alert / low vigilant / drowsy), variasi kacamata, cahaya, dan latar | Sumber frame utama untuk anotasi mata dan menguap; juga untuk uji event (FASE 8.2) | Label hanya per video, tanpa box. Frame harus diekstrak lalu dianotasi. |
| [NTHU-DDD multi-class](https://www.kaggle.com/datasets/samymesbah/nthu-dataset-ddd-multi-class) | Frame wajah dengan label drowsy (yawning, slowBlinkWithNodding, sleepyCombination) / notdrowsy | Kelas `menguap` dan `mata_tertutup` | Jumlah subjek sedikit dan tanpa box (kode lama memakai box posisi tetap, sehingga tidak valid). |

Konsekuensinya:
- **Tidak satu pun dataset punya bounding box.** Anotasi (Roboflow/CVAT/Label Studio, atau pra-anotasi otomatis dari landmark MediaPipe lalu dikoreksi manual) wajib dilakukan.
- **`kerutan_dahi` tidak ada di ketiga dataset**, jadi harus direkam sendiri dari relawan (`scripts/collect_data.py`).
- Keputusan konvensi box mata (per mata atau kedua mata) akan dicatat di FASE 2.
