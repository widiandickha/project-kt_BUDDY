# Demo web Stress Buddy + kuesioner

Versi browser dari Stress Buddy untuk uji coba pengguna. Responden membuka satu link, menjalani kalibrasi, mencoba aplikasi selama yang dia mau (tidak ada batas minimal), lalu mengisi kuesioner satu pertanyaan per layar di halaman yang sama. Tampilan mengikuti bahasa desain slide presentasi Stress Buddy (krem, bata, persik, Fredoka + Nunito). Jawaban langsung masuk ke Google Sheet.

## Isi

| File | Fungsi |
|---|---|
| `index.html`, `style.css` | Halaman: persetujuan, kalibrasi, demo, kuesioner, selesai |
| `js/detect.js` | MediaPipe Face Landmarker, YOLOv8n wajah 3 kelas (ONNX), YOLOv8n-pose (ONNX) |
| `js/analysis.js` | Port 1:1 aturan Python: fusi mata, jendela geser, skor + EMA + histeresis, kalibrasi, kebiasaan, mesin status Buddy, cooldown saran |
| `js/generated.js` | Parameter `config.yaml` dan bank saran, dibuat oleh `scripts/export_web.py` |
| `js/settings.js` | **Diubah sebelum link dibagikan**: URL Google Sheet, kode studi |
| `apps_script.gs` | Penampung jawaban di Google Sheets |
| `models/`, `assets/cat/` | Model ONNX, landmarker, sprite Buddy (dibuat oleh `scripts/export_web.py`) |

Kalau `config.yaml`, model, atau bank saran berubah, jalankan ulang:

```bash
pip install onnx onnxslim
python scripts/export_web.py
```

## Langkah menerbitkan (sekali saja)

### 1. Buat Google Sheet penampung

1. Buat Google Sheet baru, misalnya "Jawaban Uji Stress Buddy".
2. Buka **Extensions > Apps Script**, hapus isinya, tempel seluruh isi `web/apps_script.gs`, lalu simpan.
3. Klik **Deploy > New deployment**, pilih tipe **Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
4. Klik **Deploy**, izinkan aksesnya, lalu salin **Web app URL** (berakhiran `/exec`).

### 2. Tempel URL ke demo

Buka `web/js/settings.js`, lalu isi:

```js
export const SHEET_ENDPOINT = "https://script.google.com/macros/s/XXXX/exec";
```

### 3. Terbitkan ke GitHub Pages

Isi folder `web/` diterbitkan lewat branch `gh-pages`.

1. Commit perubahan di `main`, lalu kirim isi `web/` ke branch `gh-pages` (ulangi setiap kali `web/` berubah):

   ```bash
   git push origin main
   git subtree push --prefix web origin gh-pages
   ```

2. Di GitHub buka **Settings > Pages**. Pada **Source** pilih **Deploy from a branch**, lalu pilih branch **gh-pages** dan folder **/ (root)**.
3. Tunggu 1–2 menit. Link-nya adalah `https://widiandickha.github.io/project-kt_BUDDY/`.

GitHub Pages gratis untuk repo publik. Untuk repo privat butuh akun GitHub Pro.

### 4. Uji sendiri sebelum disebar

Buka link, jalani satu sesi sampai kirim jawaban, lalu pastikan satu baris muncul di sheet `jawaban`.

## Coba di komputer sendiri

Kamera browser hanya jalan di `https` atau `localhost`:

```bash
cd web && python3 -m http.server 8000
```

Lalu buka <http://localhost:8000>.

## Data yang terkumpul (satu baris per responden)

- **Responden:** `nama`, usia, jenis kelamin, status, kacamata, jam di depan laptop per hari.
- **Kondisi diri:** `lelah_sebelum` dan `lelah_sesudah` (skala 1–5).
- **SUS:** `sus_1` … `sus_10` dan `sus_skor` (0–100; item ganjil = jawaban − 1, item genap = 5 − jawaban, jumlah × 2,5).
- **Pengalaman (1–5):** `kesesuaian_level`, `respons_deteksi`, `kejelasan_saran`, `kepercayaan_saran`, `gangguan` (item negatif), `kelucuan`, `rasa_aman_privasi`, `ingin_memakai_lagi`, ditambah `komentar`. Nama kolom `gangguan` … `ingin_memakai_lagi` sama dengan `scripts/analyze_questionnaire.py ux`.
- **Ringkasan sesi dari sistem:**
  - Skor: `skor_rata`, `skor_maks`, `skor_akhir`, `level_akhir`, `persen_rendah/sedang/tinggi`, dan `skor_tiap_5_detik`.
  - Indikator: `perclos_rata`, `kedip_per_menit_rata`, `menguap_total`, `tangan_dahi_total`, `pejam_lama_total`.
  - Buddy: `saran_tampil`, `saran_oke`.
  - Kalibrasi: `kalibrasi_ok` dan `ear_ambang`.
  - Teknis: `fps_rata`, `backend`, `browser`, `perangkat`, `durasi_demo_detik`.
  - Interaksi: `coba_terdeteksi` (kartu "Mau coba?" yang terdeteksi: pejam, menguap, dahi), `kedip_total`, `elus_buddy` (berapa kali Buddy diklik).

Tidak ada gambar atau video yang dikirim. Nama hanya untuk catatan peneliti; di laporan dan artikel pakai kode responden (R01, R02, …), bukan nama.

## Perbedaan dengan aplikasi desktop (tulis di bagian metode)

- **Pipeline sama:** model YOLO final yang sama (diekspor ke ONNX), MediaPipe Face Landmarker yang sama, serta rumus, bobot, ambang, EMA, dan histeresis yang sama dari `config.yaml`.
- **Pose lebih kecil:** YOLOv8n-pose berjalan pada 320 px dan setiap 2 frame, agar ringan di browser.
- **Aturan kebiasaan jangka panjang tidak dipakai:** perlu istirahat 50 menit, istirahat bagus, 2 jam tenang, dan tren burnout tidak bisa muncul dalam sesi 5 menit. Aturan yang aktif: postur, terlalu dekat, jarang berkedip, larut malam, serta pergi dan kembali.
- **Tidak ada SQLite, dashboard, atau overlay desktop:** ringkasan sesi dikirim sebagai satu baris jawaban.
