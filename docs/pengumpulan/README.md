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
| Kinerja desktop (Mac M4) | 10,8–11,1 FPS, CPU 36% (MPS); jeda saran diperkirakan ±0,75 detik (estimasi, bukan pengukuran langsung) |
| Uji otomatis | 216 lulus (termasuk 3 uji kesetaraan web) |
| Kesetaraan web vs Python | level sama 599/599 detik, selisih skor maks 0,005 |
| Uji pengguna | 30 isian, 2 anggota tim dikeluarkan, 28 dianalisis, 13–14 Desember 2026 |
| SUS | 72,7 (SD 15,0; IK 95% 66,9–78,5; median 76,3); α = 0,86; 20 dari 28 ≥ 68 |
| Skor sesi vs rasa lelah | Spearman ρ = 0,71 (IK 95% bootstrap 0,43–0,86; p < 0,001; n = 27 sesi dengan skor), eksploratif |
| Level sesuai perasaan | 14 dari 28 (50%) setuju, rata-rata 3,64 (butir terlemah) |
| FPS versi web | laptop 17,3 (n = 18); HP 7,5 (n = 10) |

Angka uji pengguna di atas mengikuti naskah `docs/Lontar_Stress_Buddy_draft.docx` (28 responden). `docs/eval/uji_pengguna.md` dan `scripts/analyze_user_test.py` masih memakai aturan lama (27 responden) dan perlu disamakan.
