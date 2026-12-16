# Protokol Uji Kejadian (Stress Buddy desktop)

> **Pembaruan 16 Desember (D-038):** uji berikutnya memakai ambang pejam lama 1 detik dan dijalankan lewat `UJI_PESERTA.bat` menu 1 (kode `e01`, `e02`, …; hasil di `docs/eval/sesi_v2/`). Panduan singkat: [PANDUAN_UJI_PESERTA.md](PANDUAN_UJI_PESERTA.md). Sesi lama (s1, p02) tetap dilaporkan terpisah sebagai hasil retrospektif.

Tujuan: mengukur apakah aplikasi desktop mendeteksi **menguap** dan **pejam lama** pada saat yang tepat (deteksi tangan ke dahi sudah dihapus, lihat D-036). Sekarang baru ada 2 sesi, jadi targetnya **8–10 peserta**.

## Ringkasnya

| Hal | Isi |
|---|---|
| Peserta | 8–10 orang, **bukan anggota tim**, minimal 3 berkacamata |
| Durasi | Sekitar 10 menit per orang (sesi skenario 3 menit) |
| Alat | Laptop Windows atau Mac dengan `.venv` proyek dan webcam bawaan |
| Data yang disimpan | Hanya angka (fitur per frame). Tidak ada foto atau video. |

## Sebelum mulai

1. `git pull` proyek, lalu pastikan aplikasi desktop berjalan normal.
2. Duduk di ruangan terang, wajah menghadap kamera, jarak sekitar 50–70 cm.
3. Tutup aplikasi berat lain supaya FPS tetap tinggi (minimal 10 FPS). Sesi lama berjalan sekitar 5 FPS, dan itu salah satu dugaan penyebab hasilnya buruk.
4. Bacakan dan minta persetujuan tertulis (lihat bagian bawah). Simpan formulir di luar repositori.

## Menjalankan satu sesi

Beri kode peserta berurutan, mulai dari `p02` (p01 sudah dipakai sesi lama). Jangan memakai nama.

Windows:

```powershell
.venv\Scripts\python.exe scripts\scenario_session.py --peserta p02 --out docs\eval\sesi
```

Instruksi muncul di layar pratinjau: menguap 3 kali, pejam lama 3 kali, ditambah bagian bicara dan berkedip normal. Peserta cukup mengikuti instruksi begitu muncul.

Setelah selesai, hitung hasilnya:

```powershell
.venv\Scripts\python.exe scripts\eval_events.py --features docs\eval\sesi\p02_features.jsonl --labels docs\eval\sesi\p02_labels.csv --name p02
```

Hasil per sesi ditambahkan ke `docs/eval/events.md`. Jalankan juga sekali lagi dengan jendela lebar (analisis tambahan, sampai 8 detik setelah instruksi):

```powershell
.venv\Scripts\python.exe scripts\eval_events.py --features docs\eval\sesi\p02_features.jsonl --labels docs\eval\sesi\p02_labels.csv --name p02 --after 8
```

Ulangi untuk p03, p04, dan seterusnya. Sudah selesai: p02 (15 Desember).

## Lembar catatan (isi tiap peserta)

| Kode | Kacamata (ya/tidak) | Laptop / OS | Cahaya (terang/redup) | FPS rata-rata | Ikut instruksi dengan benar? | Catatan |
|---|---|---|---|---|---|---|
| p02 | | | | | | |
| p03 | | | | | | |
| p04 | | | | | | |
| p05 | | | | | | |
| p06 | | | | | | |
| p07 | | | | | | |
| p08 | | | | | | |
| p09 | | | | | | |
| p10 | | | | | | |
| p11 | | | | | | |

Kalau peserta terlambat atau tidak mengikuti instruksi, **tetap catat dan jangan dibuang**. Tulis keterangannya di kolom Catatan.

## Setelah semua sesi selesai

Kirim `docs/eval/events.md`, `docs/eval/events.json`, dan lembar catatan ini ke penyusun artikel. Folder `docs/eval/sesi/` cukup disimpan lokal.

## Teks persetujuan (dibacakan dan ditandatangani)

> Saya bersedia mengikuti uji aplikasi Stress Buddy selama sekitar 10 menit. Saya diminta menguap, memejamkan mata, dan menyentuh dahi sesuai instruksi di layar. Kamera hanya dipakai saat sesi berlangsung, dan **tidak ada foto atau video yang disimpan**. Yang disimpan hanya angka hasil pengukuran dengan kode peserta, tanpa nama. Hasilnya dapat dipakai dalam laporan dan artikel ilmiah. Saya boleh berhenti kapan saja tanpa konsekuensi.
>
> Kode peserta: ____ Tanggal: ____ Tanda tangan: ____
