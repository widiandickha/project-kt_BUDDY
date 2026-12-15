# Cara Melabeli Mata (Stress Buddy)

Kamu akan melihat foto wajah satu per satu, lalu menilai matanya **tertutup** atau **terbuka**.
Jumlahnya 1.510 foto, kira-kira 1 jam. Boleh dicicil.

Yang kamu perlukan cuma **satu file: `LABEL_MATA.bat`**.

---

## Langkah 1. Perbarui proyek

Buka folder proyek `project-kt_BUDDY`, klik kanan di ruang kosong, pilih **Open in Terminal**, lalu ketik:

```
git pull
```

## Langkah 2. Taruh file

Salin `LABEL_MATA.bat` ke **folder utama proyek**, yaitu folder yang berisi `docs`, `scripts`, dan `.venv`.

```
project-kt_BUDDY\
├── .venv\
├── docs\
├── scripts\
└── LABEL_MATA.bat      <- taruh di sini
```

## Langkah 3. Klik dua kali `LABEL_MATA.bat`

Kalau muncul **"Windows protected your PC"**, klik **More info** lalu **Run anyway**.

Akan muncul menu:

```
  1. Siapkan gambar
  2. Mulai melabeli
  3. Hitung hasil
  4. Keluar
```

Ketik angka lalu tekan **Enter**.

---

## Kamu bertugas apa?

### A. Menyiapkan gambar (cukup satu orang)

**Kalau folder `data\dataset` masih ada:** pilih **1**. Selesai.

**Kalau dataset sudah terhapus:**
1. Buka https://www.kaggle.com/datasets/samymesbah/nthu-dataset-ddd-multi-class, login, lalu klik **Download** (sekitar 2,3 GB).
2. Ekstrak zip-nya di **luar** folder proyek, misalnya ke `D:\dataset-kt\nthu`.
3. Klik dua kali `LABEL_MATA.bat`, pilih **1**.
4. Saat diminta lokasi folder, buka folder hasil ekstrak di File Explorer, klik address bar, salin alamatnya, lalu tempel (klik kanan) dan tekan **Enter**.

Hasilnya file **`frame_manual.zip`** di folder proyek. Kirim ke penilai lewat Google Drive atau WhatsApp. **Jangan** diunggah ke GitHub.

### B. Melabeli (dua orang: A dan B)

1. Taruh **`frame_manual.zip`** di folder utama proyek, di sebelah `LABEL_MATA.bat`. Tidak perlu diekstrak.
2. Klik dua kali `LABEL_MATA.bat`, pilih **2**.
3. Ketik huruf penilaimu (**A** atau **B**, sesuai yang sudah dibagi), lalu Enter.
4. Baca aturannya, tekan Enter, lalu **klik jendela foto** yang muncul.
5. Nilai setiap foto dengan menekan tombol:

| Tombol | Artinya | Kapan |
|---|---|---|
| `t` | Tertutup | Mata tertutup, atau hampir tertutup (sekitar 80% ke atas) |
| `b` | Terbuka | Hitam mata masih kelihatan, walaupun sayu |
| `s` | Ragu | Mata terhalang, buram, atau tertutup pantulan kacamata |
| `z` | Batal | Salah tekan? Kembali ke foto sebelumnya |
| `q` | Berhenti | Progres tersimpan. Lanjutkan nanti dengan pilih **2** lagi |

6. Kalau sudah 1510/1510, akan muncul tulisan **SELESAI SEMUA**. Kirim file **`label_A.csv`** atau **`label_B.csv`** yang ada di folder proyek.

**Aturan penting:**
- Nilai sendiri. **Jangan** diskusi atau melihat jawaban penilai lain sebelum keduanya selesai.
- Istirahat tiap 15–20 menit supaya tetap teliti.

### C. Menghitung hasil (satu orang, setelah A dan B selesai)

1. Taruh `label_A.csv` dan `label_B.csv` di folder utama proyek.
2. Klik dua kali `LABEL_MATA.bat`, pilih **3**, lalu tunggu beberapa menit.
3. Kirim file **`docs\eval\manual\hasil_manual.md`**.

---

## Kalau ada masalah

| Pesan / masalah | Solusi |
|---|---|
| `SALAH TEMPAT` | `LABEL_MATA.bat` belum ada di folder utama proyek (lihat Langkah 2) |
| `Gambar belum ada` | `frame_manual.zip` belum ditaruh di sebelah `LABEL_MATA.bat` |
| `... frame tidak ditemukan` | Unduhan Kaggle belum lengkap atau folder yang ditempel salah. Kirim screenshot pesannya |
| Tombol tidak bereaksi | Klik dulu jendela foto, baru tekan tombol |
| Jendela langsung tertutup / pesan lain | Kirim screenshot pesannya |
