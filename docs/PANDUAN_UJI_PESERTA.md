# Panduan Uji Peserta (satu klik)

Untuk penguji. Semua dijalankan di laptop ini dengan file **`UJI_PESERTA.bat`** di folder utama proyek.

## Siapa pesertanya

- **Bukan anggota tim.** Teman sekelas boleh.
- Satu orang boleh ikut kedua uji (kode berbeda: `e01` untuk uji kejadian, `k01` untuk sesi KSS).
- Jangan pakai nama. Catat kode saja.

## Sebelum mulai (setiap peserta)

1. Ruangan terang, wajah menghadap kamera, jarak sekitar 50–70 cm.
2. Tutup aplikasi berat lain (browser dengan banyak tab, game, video).
3. Laptop dicolok ke charger.
4. Bacakan kalimat persetujuan ini, lalu tanyakan apakah peserta setuju:

   > "Ini uji aplikasi pemantau kelelahan untuk tugas kuliah. Kamera hanya dipakai untuk menghitung angka (bukaan mata, mulut, posisi wajah). Tidak ada foto atau video yang disimpan. Nama Anda tidak dicatat, hanya kode. Anda boleh berhenti kapan saja."

## Menu

Klik dua kali `UJI_PESERTA.bat`.

### 1 — Uji kejadian (sekitar 4 menit)

- Tekan Enter untuk memakai kode yang disarankan (`e01`, `e02`, …), lalu ketik `ya` untuk persetujuan.
- Jendela kamera menampilkan instruksi: duduk normal, **menguap** 3 kali, **pejamkan mata 3 detik** 3 kali, bicara, dan berkedip biasa.
- Minta peserta melakukan setiap instruksi **begitu muncul**.
- Setelah selesai, hasil langsung dihitung dan ringkasannya ada di `docs/eval/sesi_v2/ringkasan.md`.
- Target: **minimal 5 peserta**.

### 2 — Sesi kerja dengan KSS (20 menit)

- Kode otomatis `k01`, `k02`, …
- Peserta menjawab kacamata (ya/tidak) dan kegiatan (misalnya mengetik tugas).
- **KSS awal:** peserta memilih angka 1–9 dari daftar yang muncul (1 = sangat waspada, 9 = sangat mengantuk).
- **Kalibrasi 20 detik:** mata terbuka biasa, lalu pejam 5 detik saat diminta.
- **Sesi 20 menit:** peserta bekerja atau belajar seperti biasa di laptop. **Jangan** minta peserta memejam atau menguap. Jendela kecil hanya menampilkan sisa waktu.
- **KSS akhir:** peserta memilih angka 1–9 lagi.
- Target: **5–8 peserta**. Kalau bisa, campur waktu (pagi dan sore/malam) supaya rasa kantuknya beragam.

### 3 — Lihat hasil semua peserta

Menampilkan ringkasan uji kejadian dan korelasi skor dengan KSS (muncul setelah minimal 4 sesi).

## Setelah semua peserta selesai

Kirim ke Claude (atau commit) folder:

- `docs/eval/sesi_v2/` (uji kejadian)
- `docs/eval/kss/` (sesi KSS)

Isinya hanya angka dan kode peserta.

## Kalau ada masalah

- **"SALAH TEMPAT"**: file `.bat` harus di folder utama `project-kt_BUDDY`.
- **Kamera tidak bisa dibuka**: tutup aplikasi lain yang memakai kamera (Zoom, Meet, aplikasi Stress Buddy).
- **Mau membatalkan**: tekan `q` di jendela kamera.
