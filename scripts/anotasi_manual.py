#!/usr/bin/env python3
"""Label mata secara manual, lalu bandingkan EAR, YOLO, dan fusi terhadap label manusia.

0) Di komputer yang menyimpan dataset, kumpulkan 1.510 frame yang dibutuhkan jadi satu zip:
     python scripts/anotasi_manual.py pack --images data/dataset/images
   Ekstrak zip itu ke data/frame_manual di komputer penilai.
   Kalau dataset hilang, bangun ulang frame yang sama dari unduhan Kaggle NTHU-DDD multi-class:
     python scripts/anotasi_manual.py nthu --images "D:/dataset-kt/nthu"
   (hasilnya langsung di data/frame_manual).
1) Dua penilai melabeli sendiri-sendiri (label otomatis dan prediksi tidak ditampilkan):
     python scripts/anotasi_manual.py label --images data/frame_manual --penilai A
     python scripts/anotasi_manual.py label --images data/frame_manual --penilai B
   Tombol: t = tertutup, b = terbuka, s = tidak jelas, z = batal satu, q = keluar (bisa dilanjutkan).
2) Hitung hasil (ditulis ke docs/eval/manual/hasil_manual.md):
     python scripts/anotasi_manual.py eval --images data/frame_manual --penilai A B
"""

from __future__ import annotations

import argparse
import csv
import json
import random
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

import cv2  # noqa: E402

ROWS = ROOT / "docs" / "eval" / "eye_rows.json"
OUT = ROOT / "docs" / "eval" / "manual"
CLOSED, OPEN = 0, 1  # sama dengan indeks kelas detektor


def find_images(folder: Path, names: list[str]) -> dict[str, Path]:
    found = {p.name: p for p in folder.rglob("*") if p.suffix.lower() in {".jpg", ".jpeg", ".png"}}
    missing = [n for n in names if n not in found]
    if missing:
        sys.exit(f"{len(missing)} dari {len(names)} gambar tidak ada di {folder} (contoh: {missing[0]})")
    return {n: found[n] for n in names}


def rebuild_nthu(src: Path, names: list[str], out_dir: Path) -> None:
    """Bangun ulang frame evaluasi dari NTHU-DDD Kaggle dengan langkah yang sama seperti import_public.py."""
    from scripts.import_public import parse_nthu, remove_color_overlay
    from src.core.config import load_config

    imp = load_config()["dataset"]["import"]
    index = {}
    for p in src.rglob("*.jpg"):
        f = parse_nthu(p)
        if f is not None:
            index[(f"nthu-{f.subject}", f.hint, f.glasses, f.scenario.lower(), f.frame)] = p
    if not index:
        sys.exit(f"Tidak ada frame NTHU di {src}. Pilih folder hasil ekstrak zip Kaggle NTHU-DDD multi-class.")
    out_dir.mkdir(parents=True, exist_ok=True)
    missing = []
    for name in names:
        subj, hint, glasses, rest = name[:-4].split("__")
        scenario, frame = rest.rsplit("-", 1)
        path = index.get((subj, hint, glasses, scenario, int(frame)))
        if path is None:
            missing.append(name)
            continue
        img, _ = remove_color_overlay(cv2.imread(str(path)), int(imp["overlay_color_diff"]), int(imp["overlay_dilate_px"]))
        gray = cv2.cvtColor(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY), cv2.COLOR_GRAY2BGR)  # sama dengan split_dataset
        cv2.imwrite(str(out_dir / name), gray, [cv2.IMWRITE_JPEG_QUALITY, 95])
    print(f"{len(names) - len(missing)} dari {len(names)} frame dibuat di {out_dir}")
    if missing:
        sys.exit(f"{len(missing)} frame tidak ditemukan (contoh: {missing[0]}). Pastikan subjek 002 dan 006 ikut terunduh.")


def pack(images: dict[str, Path], out: Path) -> None:
    with zipfile.ZipFile(out, "w") as z:
        for name, path in images.items():
            z.write(path, name)
    print(f"{len(images)} frame -> {out}")


def read_labels(rater: str) -> dict[str, str]:
    path = OUT / f"label_{rater}.csv"
    if not path.exists():
        return {}
    with path.open(encoding="utf-8", newline="") as fh:
        return {r["file"]: r["label"] for r in csv.DictReader(fh)}


def write_labels(rater: str, labels: dict[str, str]) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    with (OUT / f"label_{rater}.csv").open("w", encoding="utf-8", newline="") as fh:
        w = csv.writer(fh)
        w.writerow(["file", "label"])
        w.writerows(labels.items())


def wait_key() -> int:
    """Tunggu tombol; jendela yang ditutup dengan tombol X dianggap 'q'."""
    while True:
        key = cv2.waitKey(100)
        if key != -1:
            return key & 0xFF
        if cv2.getWindowProperty("anotasi", cv2.WND_PROP_VISIBLE) < 1:
            return ord("q")


SAMPLE_N = 400  # sampel acak yang sama untuk semua penilai; cukup untuk kappa dan akurasi (IK 95% sekitar ±3 poin)


def sample_names(names) -> list[str]:
    """Sampel acak tetap SAMPLE_N frame dari daftar evaluasi (sama di setiap komputer)."""
    pool = sorted(names)
    random.Random("sampel-mata-400").shuffle(pool)
    return sorted(pool[:SAMPLE_N])


def label(images: dict[str, Path], rater: str) -> None:
    order = sample_names(images)
    # urutan acak; A tetap memakai urutan lama (42), penilai lain mendapat urutan berbeda
    # agar pelabelan ulang oleh orang yang sama tidak mengikuti urutan yang sudah diingat
    random.Random(42 if rater == "A" else f"urutan-{rater}").shuffle(order)
    labels = {k: v for k, v in read_labels(rater).items() if k in order}
    history: list[str] = []
    keys = {ord("t"): "tertutup", ord("b"): "terbuka", ord("s"): "ragu"}
    while True:
        todo = [n for n in order if n not in labels]
        if not todo:
            break
        name = todo[0]
        img = cv2.imread(str(images[name]))
        img = cv2.resize(img, None, fx=960 / img.shape[1], fy=960 / img.shape[1])
        text = f"{len(labels) + 1}/{len(order)}  t=tertutup b=terbuka s=ragu z=batal q=keluar"
        cv2.putText(img, text, (10, 28), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 255), 2)
        cv2.imshow("anotasi", img)
        key = wait_key()
        if key == ord("q"):
            break
        if key == ord("z") and history:
            labels.pop(history.pop(), None)
        elif key in keys:
            labels[name] = keys[key]
            history.append(name)
        write_labels(rater, labels)
    cv2.destroyAllWindows()
    print(f"{len(labels)}/{len(order)} frame berlabel -> {OUT / f'label_{rater}.csv'}")


def kappa(a: list[str], b: list[str]) -> float:
    """Cohen's kappa dua penilai."""
    n = len(a)
    po = sum(x == y for x, y in zip(a, b)) / n
    pe = sum((a.count(c) / n) * (b.count(c) / n) for c in set(a) | set(b))
    return 1.0 if pe == 1 else (po - pe) / (1 - pe)


def metrics(gt: list[int], pred: list[int | None]) -> dict[str, float]:
    """Kelas positif: mata tertutup. Prediksi kosong dihitung salah."""
    p = [1 - g if x is None else x for g, x in zip(gt, pred)]
    tp = sum(g == CLOSED and x == CLOSED for g, x in zip(gt, p))
    fn = sum(g == CLOSED and x == OPEN for g, x in zip(gt, p))
    fp = sum(g == OPEN and x == CLOSED for g, x in zip(gt, p))
    tn = sum(g == OPEN and x == OPEN for g, x in zip(gt, p))
    div = lambda a, b: a / b if b else float("nan")
    return {"akurasi": div(tp + tn, len(gt)), "recall": div(tp, tp + fn), "precision": div(tp, tp + fp),
            "spesifisitas": div(tn, tn + fp), "f1": div(2 * tp, 2 * tp + fp + fn)}


def yolo_pred(box: list | None) -> int | None:
    """Aturan evaluasi artikel: tertutup bila box mata terbaik = tertutup dengan confidence >= 0,5."""
    if box is None:
        return None
    return CLOSED if box[0] == CLOSED and box[1] >= 0.5 else OPEN


def fused(ear: float | None, box: list | None, w_ear: float, threshold: float = 0.21) -> int | None:
    """Fusi aplikasi (src/analysis/sliding_window.eye_closed) dengan bobot EAR yang bisa diganti."""
    conf = box[1] if box is not None and box[0] == CLOSED else 0.0
    if ear is None:
        return None if box is None else (CLOSED if conf > 0.5 else OPEN)
    return CLOSED if w_ear * (ear < threshold) + (1 - w_ear) * conf >= 0.5 else OPEN


def compute_ear_all(images: dict[str, Path]) -> dict[str, float | None]:
    from src.core.config import load_config, resolve_path
    from src.detection.ear_calculator import LEFT_EYE, RIGHT_EYE, ImageLandmarker, compute_ear

    lm = ImageLandmarker(resolve_path(load_config()["landmark"]["model"]))
    out: dict[str, float | None] = {}
    for name, path in images.items():
        pts = lm.points(cv2.imread(str(path)))
        out[name] = None if pts is None else (compute_ear(pts, LEFT_EYE) + compute_ear(pts, RIGHT_EYE)) / 2
    lm.close()
    return out


def evaluate(rows: list[dict], raters: list[str], ears: dict[str, float | None]) -> str:
    sets = [read_labels(r) for r in raters]
    for rater, labels in zip(raters, sets):
        if not labels:
            sys.exit(f"Label penilai {rater} tidak ada di {OUT}")
    both = [r for r in rows if all(r["file"] in s for s in sets)]
    if not both:
        sys.exit("Tidak ada frame yang dilabeli semua penilai")
    lines = ["# Evaluasi terhadap label manusia", "",
             f"Penilai: {', '.join(raters)}. Frame dilabeli semua penilai: {len(both)} dari {len(rows)}."]
    if len(sets) == 2:
        a, b = ([s[r["file"]] for r in both] for s in sets)
        lines.append(f"Cohen's kappa: {kappa(a, b):.3f} (tidak sepakat: {sum(x != y for x, y in zip(a, b))} frame).")
    used = [r for r in both if len({s[r["file"]] for s in sets}) == 1 and sets[0][r["file"]] != "ragu"]
    if not used:
        sys.exit("Tidak ada frame yang disepakati")
    lines.append(f"Dipakai (sepakat dan jelas): {len(used)} frame.")
    lines.append(f"Frame tanpa wajah terdeteksi (EAR kosong): {sum(ears[r['file']] is None for r in used)}.")
    lines.append("Pilih bobot fusi dari hasil nthu-006 saja, lalu laporkan nthu-002, agar bobot tidak disetel pada data uji.")
    methods = {
        "Label otomatis (lama)": lambda r: r["gt"],
        "EAR saja (0,21)": lambda r: None if ears[r["file"]] is None else (CLOSED if ears[r["file"]] < 0.21 else OPEN),
        "YOLO v1": lambda r: yolo_pred(r["v1"]),
        "YOLO final": lambda r: yolo_pred(r["final"]),
    }
    for w in (0.6, 0.5, 0.4, 0.3):
        methods[f"Fusi w_EAR={w} (YOLO final)"] = lambda r, w=w: fused(ears[r["file"]], r["final"], w)
    for subj in ("nthu-006", "nthu-002", "semua"):
        rs = [r for r in used if subj in ("semua", r["subj"])]
        if not rs:
            continue
        gt = [CLOSED if sets[0][r["file"]] == "tertutup" else OPEN for r in rs]
        lines += ["", f"## {subj} (n={len(rs)})", "",
                  "| Metode | Akurasi | Recall | Precision | Spesifisitas | F1 |", "|---|---|---|---|---|---|"]
        for name, fn in methods.items():
            m = metrics(gt, [fn(r) for r in rs])
            lines.append(f"| {name} | " + " | ".join(f"{v:.3f}" for v in m.values()) + " |")
    return "\n".join(lines) + "\n"


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("mode", choices=["nthu", "pack", "label", "eval"])
    ap.add_argument("--images", required=True, type=Path)
    ap.add_argument("--penilai", nargs="+", default=[])
    ap.add_argument("--out", type=Path, default=ROOT / "frame_manual.zip", help="hasil mode pack")
    args = ap.parse_args(argv)
    if args.mode != "pack" and not args.penilai:
        ap.error("--penilai wajib untuk label dan eval")
    rows = json.loads(ROWS.read_text(encoding="utf-8"))
    if args.mode == "nthu":
        rebuild_nthu(args.images, [r["file"] for r in rows], ROOT / "data" / "frame_manual")
        return 0
    images = find_images(args.images, [r["file"] for r in rows])
    if args.mode == "pack":
        pack(images, args.out)
    elif args.mode == "label":
        label(images, args.penilai[0])
    else:
        report = evaluate(rows, args.penilai, compute_ear_all(images))
        OUT.mkdir(parents=True, exist_ok=True)
        (OUT / "hasil_manual.md").write_text(report, encoding="utf-8")
        print(report)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
