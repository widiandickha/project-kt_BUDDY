#!/usr/bin/env python3
"""Akurasi status mata per frame model final pada ukuran citra 640 (evaluasi) dan 480 (aplikasi).

Memakai 1.510 frame evaluasi yang dibuat ulang di data/frame_manual (LABEL_MATA.bat menu 1), aturan
keputusan yang sama dengan scripts/eval_eye_paired.py (kotak mata confidence tertinggi = tertutup dan
confidence >= 0,5; tanpa kotak = salah), dan dibandingkan dengan label otomatis serta label manusia
(docs/eval/manual/label_A.csv dan label_B.csv).

    python scripts/eval_eye_imgsz.py

Keluaran: docs/eval/eye_imgsz.md dan docs/eval/eye_imgsz.json
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import cv2

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from ultralytics import YOLO  # noqa: E402

from scripts import anotasi_manual as am  # noqa: E402

FRAMES = ROOT / "data" / "frame_manual"
SIZES = (640, 480)


def best_eye(res) -> list | None:
    best = None
    for c, cf in zip(res.boxes.cls.tolist(), res.boxes.conf.tolist()):
        if int(c) in (0, 1) and (best is None or cf > best[1]):
            best = [int(c), float(cf)]
    return best


def acc(rows: list[dict], key: str, ref) -> tuple[int, int]:
    ok = sum(am.yolo_pred(r[key]) == ref(r) for r in rows)
    return ok, len(rows)


def main() -> None:
    rows = json.loads((ROOT / "docs/eval/eye_rows.json").read_text(encoding="utf-8"))
    model = YOLO(str(ROOT / "models/best.pt"))
    for r in rows:
        img = cv2.imread(str(FRAMES / r["file"]))
        g = cv2.cvtColor(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY), cv2.COLOR_GRAY2BGR)
        for s in SIZES:
            r[f"p{s}"] = best_eye(model.predict(g, imgsz=s, conf=0.001, verbose=False, device="cpu")[0])
    (ROOT / "docs/eval/eye_imgsz.json").write_text(json.dumps(rows), encoding="utf-8")

    a, b = am.read_labels("A"), am.read_labels("B")
    sample = set(am.sample_names([r["file"] for r in rows]))
    cons = [r for r in rows if r["file"] in sample and a[r["file"]] == b[r["file"]] != "ragu"]
    lab = lambda d: lambda r: am.CLOSED if d[r["file"]] == "tertutup" else am.OPEN  # noqa: E731
    refs = {
        "Label otomatis, 1.510 frame": (rows, lambda r: r["gt"]),
        "Label otomatis, 400 frame sampel": ([r for r in rows if r["file"] in sample], lambda r: r["gt"]),
        "Penilai A (jelas)": ([r for r in rows if r["file"] in sample and a[r["file"]] != "ragu"], lab(a)),
        "Penilai B (jelas)": ([r for r in rows if r["file"] in sample and b[r["file"]] != "ragu"], lab(b)),
        "Konsensus A=B": (cons, lab(a)),
    }
    same = sum(am.yolo_pred(r["p640"]) == am.yolo_pred(r["final"]) for r in rows)
    out = ["# Akurasi status mata model final: imgsz 640 vs 480", "",
           f"Frame dibuat ulang dari Kaggle; keputusan imgsz 640 sama dengan hasil asli (eye_rows.json) pada {same}/{len(rows)} frame.",
           "", "| Acuan | n | imgsz 640 | imgsz 480 |", "|---|---|---|---|"]
    for name, (rs, ref) in refs.items():
        c6, n = acc(rs, "p640", ref)
        c4, _ = acc(rs, "p480", ref)
        out.append(f"| {name} | {n} | {c6 / n:.3f} | {c4 / n:.3f} |")
    miss = {s: sum(r[f"p{s}"] is None for r in rows) for s in SIZES}
    out += ["", f"Frame tanpa kotak mata: 640 = {miss[640]}, 480 = {miss[480]}."]
    (ROOT / "docs/eval/eye_imgsz.md").write_text("\n".join(out) + "\n", encoding="utf-8")
    print("\n".join(out))


if __name__ == "__main__":
    main()
