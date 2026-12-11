# Panduan Training Model (untuk yang membantu training)

Panduan ini untuk teman yang punya GPU NVIDIA (misalnya RTX 3050) dan membantu melatih detektor wajah YOLOv8 proyek **Stress Buddy**. Perkiraan waktu: setup 15–30 menit, training 1–2 jam.

Model yang dilatih mendeteksi 4 kelas pada wajah:

| ID | Kelas | Arti |
|---|---|---|
| 0 | `mata_tertutup` | mata terpejam |
| 1 | `mata_terbuka` | mata terbuka normal |
| 2 | `menguap` | mulut menguap |
| 3 | `kerutan_dahi` | dahi berkerut / alis menegang |

## Yang perlu diunduh

| Apa | Link |
|---|---|
| Kode | https://github.com/widiandickha/project-kt_BUDDY |
| Dataset (`dataset_v1_draf.zip`, 211 MB) | https://drive.google.com/file/d/1D42vDYRWaogg4xkTbWF9YvOTTFNty2dv/view?usp=sharing |

Dataset **tidak** ada di GitHub karena ukurannya besar dan berisi wajah orang. Datasetnya hanya untuk keperluan training proyek ini. Jangan disebarkan, dan hapus setelah selesai.

## 1. Siapkan kode dan dataset

```bash
git clone https://github.com/widiandickha/project-kt_BUDDY.git
cd project-kt_BUDDY
```

Ekstrak `dataset_v1_draf.zip` **di dalam folder repo**. Hasilnya harus seperti ini:

```text
project-kt_BUDDY/
  data/
    data.yaml
    dataset/
      images/train  images/val  images/test
      labels/train  labels/val  labels/test
  training/
  ...
```

Kalau hasil ekstraknya jadi `data/dataset/dataset/...` atau `dataset_v1_draf/data/...`, pindahkan foldernya sampai strukturnya sama seperti di atas.

## 2. Pasang Python dan library

Butuh **Python 3.11** ([python.org](https://www.python.org/downloads/)). Jalankan semua perintah dari folder repo.

**Windows (PowerShell / CMD):**

```bat
py -3.11 -m venv .venv
.venv\Scripts\activate
python -m pip install --upgrade pip
pip install torch==2.15.0 torchvision==0.29.2 --index-url https://download.pytorch.org/whl/cu128
pip install -r requirements.txt
```

**Linux:**

```bash
python3.11 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
pip install torch==2.15.0 torchvision==0.29.2 --index-url https://download.pytorch.org/whl/cu128
pip install -r requirements.txt
```

Kalau versi torch itu tidak ketemu di index CUDA, ambil perintah yang cocok dari [pytorch.org](https://pytorch.org/get-started/locally/), lalu jalankan `pip install -r requirements.txt` lagi.

**Cek GPU terbaca:**

```bash
python -c "import torch; print(torch.cuda.is_available(), torch.cuda.get_device_name(0))"
```

Harus muncul `True` dan nama GPU-nya. Kalau `False`, torch yang terpasang masih versi CPU: ulangi langkah pemasangan torch dengan index CUDA. Pastikan juga driver NVIDIA sudah terbaru.

## 3. Tes cepat (2–3 menit)

Tujuannya memastikan semuanya jalan sebelum training panjang:

```bash
python training/check_dataset.py
python training/train.py --epochs 1 --fraction 0.1 --name smoke --no-copy
```

- Kalau muncul **out of memory**, tambahkan `--batch 8` di semua perintah training berikutnya (atau `--batch 4` kalau masih gagal).
- Kalau error soal `workers` atau `DataLoader` di Windows, ubah `workers: 4` menjadi `workers: 0` di bagian `train:` pada `config.yaml`.

## 4. Training

```bash
python training/train.py
```

- Default: 100 epoch, imgsz 640, batch 16. Training berhenti otomatis kalau 20 epoch berturut-turut tidak membaik.
- Model terbaik otomatis disalin ke `models/best.pt`.
- Jangan pakai `--resume`. Jangan biarkan laptop sleep (colok charger, matikan sleep).
- Kalau training terputus di tengah jalan, `python training/train.py --resume` boleh dipakai untuk melanjutkan run **yang kamu jalankan sendiri** tadi.

## 5. Evaluasi

```bash
python training/evaluate.py
```

Hasilnya ada di `docs/eval/metrics.md`. Lihat kolom **mAP50** di baris `all`:

- **≥ 0.80**: selesai, lanjut ke langkah 6.
- **< 0.80**: ulangi training dengan model yang lebih besar, lalu evaluasi lagi:

  ```bash
  python training/train.py --model yolov8s.pt --name face_s
  python training/evaluate.py
  ```

`kerutan_dahi` memang belum punya data di dataset versi ini, jadi metriknya kosong atau nol. Itu normal.

## 6. Kirim balik hasilnya

Zip tiga hal ini lalu kirim balik (Drive/WA/email):

| Apa | Isi |
|---|---|
| `models/best.pt` | bobot model hasil training |
| `runs/detect/face/` (dan `face_s/` kalau ada) | kurva training, confusion matrix, log |
| `docs/eval/` | metrik per kelas di split test |

Setelah itu hapus dataset dari laptopmu.

## Masalah umum

| Masalah | Solusi |
|---|---|
| `torch.cuda.is_available()` = `False` | Pasang ulang torch dari index CUDA (langkah 2), perbarui driver NVIDIA. |
| `CUDA out of memory` | `--batch 8` atau `--batch 4`. Tutup game/browser yang memakai GPU. |
| `FileNotFoundError ... data/dataset/images/train` | Struktur folder dataset salah. Cek langkah 1. |
| Error `mediapipe`/`PySide6` saat `pip install` | Tidak dipakai untuk training. Pasang tanpa keduanya: `pip install ultralytics==8.4.211 opencv-python numpy pandas matplotlib pillow PyYAML tabulate psutil`. |
| Training sangat lambat (lebih dari 5 menit per epoch) | Kemungkinan jalan di CPU. Cek baris `device` di awal log, harus `cuda:0`. |
