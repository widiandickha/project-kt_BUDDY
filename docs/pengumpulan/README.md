# Paket Pengumpulan Stress Buddy

Isi folder ini: daftar periksa lima berkas yang dikumpulkan, panduan untuk dua berkas yang hanya bisa dibuat dengan akun kalian (bukti submit jurnal dan hasil Turnitin), metadata siap salin, dan surat pengantar untuk editor.

## Daftar periksa

| No | Yang dikumpulkan | Berkas | Status |
|---|---|---|---|
| 1 | Laporan project | `docs/Laporan_Akhir_Stress_Buddy.pdf` (sumber: `.docx`) | Siap, tinggal isi sampul (lihat di bawah) |
| 2 | Jurnal | `docs/Artikel_Jurnal_Stress_Buddy.pdf` (sumber: `.docx`) | Siap, tinggal isi nama penulis dan email |
| 3 | PPT | `docs/Presentasi_Stress_Buddy.pptx` (cadangan: `.pdf`) | Siap |
| 4 | Bukti submit jurnal (screenshot) | dibuat sendiri setelah submit | Perlu akun jurnal kalian |
| 5 | Hasil Turnitin (PDF) | diunduh dari Turnitin | Perlu akun Turnitin kampus |

## Yang masih harus diisi manual

Bagian yang perlu diisi ditandai **sorotan kuning** di berkas Word.

- **Laporan (sampul):** `[Nama Mata Kuliah]`, `[Logo Universitas]` (ganti dengan gambar logo), `[Nama Dosen]`. Nama dan NIM tim sudah terisi.
- **Artikel:** `[Nama Penulis 1–3]` (urutan penulis sesuai kesepakatan tim) dan `[email penulis korespondensi]`.
- **Surat pengantar:** `[kota]`, `[tanggal]`, `[Nama Jurnal]`, nama dan email penulis korespondensi, nama penulis.

Setelah mengisi di Word, ekspor ulang PDF lewat **File → Save As → PDF**, atau jalankan:

```bash
osascript scripts/export_pdf.applescript "/path/absolut/berkas.docx" "/path/absolut/berkas.pdf"
```

Word di macOS hanya boleh menulis di foldernya sendiri. Kalau skrip gagal, salin berkas ke `~/Library/Containers/com.microsoft.Word/Data/tmp/` terlebih dahulu.

Catatan: laporan, artikel, dan PPT dibuat ulang dari skrip (`scripts/build_laporan.js`, `scripts/build_artikel.js`, `scripts/build_ppt.js`). Kalau nanti dibangun ulang, isian manual di Word akan tertimpa. Isi manual di akhir saja, atau ubah teksnya langsung di skrip.

## 4 · Bukti submit jurnal

1. **Pilih jurnal.** Cari jurnal informatika atau teknologi informasi berbahasa Indonesia, sebaiknya terindeks SINTA dan memakai OJS. Tanyakan dulu ke dosen apakah ada jurnal yang diwajibkan.
2. **Cocokkan dengan pedoman penulis.** Buka *Author Guidelines* jurnal tersebut. Kalau jurnal punya template sendiri, pindahkan isi artikel ke template itu. Struktur artikel ini (Pendahuluan, Penelitian Terkait, Metode, Hasil dan Pembahasan, Kesimpulan) dan gaya rujukan IEEE sudah umum, tetapi tetap cek batas jumlah halaman dan gaya rujukan yang diminta.
3. **Siapkan naskah untuk *blind review*** bila jurnal memintanya: simpan salinan artikel tanpa nama penulis, afiliasi, dan email.
4. **Daftar akun** di situs jurnal (peran *Author*), lalu pilih **New Submission**:
   - centang daftar persyaratan;
   - unggah naskah `.docx`;
   - isi metadata dengan menyalin dari [`metadata_submit.md`](metadata_submit.md): judul Indonesia dan Inggris, abstrak, kata kunci, penulis, afiliasi, dan daftar pustaka;
   - bila diminta, unggah [`Surat_Pengantar_Jurnal.docx`](Surat_Pengantar_Jurnal.docx) yang sudah diisi;
   - selesaikan dengan **Finish Submission**.
5. **Ambil screenshot asli:**
   - halaman konfirmasi *Submission complete*;
   - daftar *My Queue* atau *Active Submissions* yang memperlihatkan judul, nomor ID submisi, tanggal, dan status;
   - email konfirmasi otomatis dari jurnal sebagai cadangan.

   Tampilkan alamat situs jurnal di screenshot, dan jangan mengedit gambarnya.

## 5 · Hasil Turnitin (PDF)

1. Pakai akun Turnitin kampus (lewat perpustakaan atau kelas Turnitin dari dosen dengan *Class ID* dan *enrollment key*). Tanyakan ke dosen dokumen mana yang dicek: artikel, laporan, atau keduanya.
2. **Urutan yang aman:** cek Turnitin **sebelum** submit ke jurnal, karena banyak jurnal juga mengecek kemiripan.
3. Bila ada pilihan repositori, pilih ***no repository*** (atau minta dosen mengaturnya). Kalau naskah tersimpan di *standard paper repository*, pengecekan berikutnya, termasuk oleh jurnal, akan cocok hampir 100% dengan naskah kalian sendiri.
4. Unggah `.docx` atau `.pdf`, tunggu *Similarity Report*, lalu unduh lewat **Download → Current View** (PDF). Laporan inilah yang dikumpulkan; *Digital Receipt* saja biasanya tidak cukup.
5. Kalau skor di atas batas dari dosen:
   - buka sumber yang cocok dan parafrase bagian yang terlalu mirip;
   - aktifkan *exclude bibliography* atau *exclude quotes* hanya bila dosen mengizinkan.

## Angka utama (untuk tanya jawab)

| Hal | Nilai |
|---|---|
| Detektor final (subjek uji nthu-002, label pra-anotasi) | mAP50 0,956 |
| Akurasi keputusan mata v1 → final (1.510 frame) | 0,832 → 0,877; McNemar χ² = 27,4, p < 0,001 |
| Kinerja desktop (Mac M4) | 10,8–11,1 FPS, latensi saran 0,75 detik, CPU 36% |
| Uji otomatis | 216 lulus (termasuk 3 uji kesetaraan web) |
| Kesetaraan web vs Python | level sama 599/599 detik, selisih skor maks 0,005 |
| Uji pengguna | 30 isian, 27 dianalisis, 13–14 Desember 2026 |
| SUS | 74,4 (SD 13,3; IK 95% 69,2–79,7), nilai B; α = 0,87 |
| Skor sesi vs rasa lelah | Spearman ρ = 0,76 (p < 0,001) |
| Level sesuai perasaan | 52% setuju (butir terlemah) |
| FPS versi web | laptop 17,7; HP 7,3 |

Rincian lengkap ada di `docs/eval/uji_pengguna.md`, dan angkanya dihitung ulang oleh `scripts/analyze_user_test.py`.
