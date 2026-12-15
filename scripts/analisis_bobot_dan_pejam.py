#!/usr/bin/env python3
"""Analisis tambahan untuk naskah (post hoc, data yang sudah ada):

1. Bobot skor: skor proksi per sesi uji pengguna dengan bobot lama (dengan tangan ke dahi) dan
   bobot sekarang, PERCLOS saja, dan 10.000 bobot acak (Dirichlet), dikorelasikan dengan rasa
   lelah sebelum mencoba. Proksi dihitung dari ringkasan sesi (rata-rata PERCLOS, total menguap,
   rata-rata kedipan, total tangan ke dahi), tanpa EMA dan tanpa gerak kepala.
2. Pejam lama: durasi deteksi benar dan palsu pada sesi uji kejadian, dan pengaruh durasi minimum
   0,4/0,7/1,0/1,5 s. Aplikasi tetap memakai 0,4 s; angka lain hanya diagnosis.

    python scripts/analisis_bobot_dan_pejam.py

Keluaran: docs/eval/analisis_bobot_dan_pejam.md
"""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd
from scipy import stats

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from scripts import eval_events as E  # noqa: E402
from src.analysis.sliding_window import eye_closed  # noqa: E402
from src.core.config import load_config  # noqa: E402

TIM = ("R01", "R21")
SESI = [
    ("Sesi 1 (4,2 FPS)", "docs/eval/web_sessions/sesi/p_1201_000941_features.jsonl",
     "docs/eval/web_sessions/sesi/p_1201_000941_labels.csv"),
    ("Sesi 2 (17,6 FPS)", "docs/eval/sesi/p02_features.jsonl", "docs/eval/sesi/p02_labels.csv"),
]


def bobot() -> list[str]:
    d = pd.read_csv(ROOT / "docs/eval/uji_pengguna_anon.csv")
    d = d[~d.kode.isin(TIM)].dropna(subset=["skor_rata"])
    menit = np.maximum(d.durasi_demo_detik / 60, 1)
    c = lambda x: np.clip(x, 0, 1)  # noqa: E731
    p = c(d.perclos_rata / 0.30)
    y = c(d.menguap_total / menit / 3)
    k = d.kedip_per_menit_rata.fillna(17.5)
    b = c(np.maximum(0, np.maximum(15 - k, k - 20)) / 15)
    h = c(d.tangan_dahi_total / menit / 4)
    t = d.lelah_sebelum
    sp = lambda a, z: stats.spearmanr(a, z)  # noqa: E731
    lama = 0.35 * p + 0.25 * y + 0.15 * b + 0.20 * h
    out = ["## 1. Bobot skor (uji pengguna, proksi per sesi)", "",
           f"Sesi: {len(d)}. Validitas proksi: ρ(proksi bobot lama, skor aplikasi) = {sp(lama, d.skor_rata).statistic:.2f}.",
           "", "| Skor | ρ dengan lelah sebelum | p |", "|---|---|---|"]
    for nama, x in [("Skor aplikasi (bobot lama, sebenarnya)", d.skor_rata), ("Proksi bobot lama", lama),
                    ("Proksi bobot sekarang (tanpa tangan)", 0.44 * p + 0.31 * y + 0.19 * b),
                    ("PERCLOS saja", p), ("Tanpa PERCLOS", 0.31 * y + 0.19 * b)]:
        r = sp(x, t)
        out.append(f"| {nama} | {r.statistic:.2f} | {r.pvalue:.4f} |")
    w = np.random.default_rng(42).dirichlet([1, 1, 1], 10_000)
    x = np.column_stack([p, y, b])
    rs = np.array([sp(x @ wi, t).statistic for wi in w])
    out += ["", "Bobot acak Dirichlet(1,1,1) untuk PERCLOS, menguap, kedipan (10.000 kali):", "",
            "| Bobot PERCLOS | n | ρ median | persentil 2,5–97,5 |", "|---|---|---|---|"]
    for lo, hi in [(0, 1.01), (0, 0.2), (0.2, 0.4), (0.4, 1.01)]:
        s = rs[(w[:, 0] >= lo) & (w[:, 0] < hi)]
        q = np.percentile(s, [2.5, 50, 97.5])
        out.append(f"| {lo:.1f}–{min(hi, 1):.1f} | {len(s)} | {q[1]:.2f} | {q[0]:.2f}–{q[2]:.2f} |")
    return out


def pejam() -> list[str]:
    cfg = load_config()
    out = ["", "## 2. Pejam lama (uji kejadian, ambang EAR 0,21)", "",
           "| Sesi | Durasi deteksi benar (s) | Durasi deteksi palsu: median (min–maks) | min 0,4 s TP/FP | 0,7 s | 1,0 s | 1,5 s |",
           "|---|---|---|---|---|---|---|"]
    for nama, ff, lf in SESI:
        feats = list(E.read_features(ROOT / ff))
        lab = E.read_labels(ROOT / lf)["eye_closed_long"]
        t0 = feats[0].ts
        times = [f.ts - t0 for f in feats]
        closed = [bool(eye_closed(f, 0.21, cfg)) if f.user_present else False for f in feats]
        runs = E._runs(times, closed)
        near = lambda s: any(lb - 2 <= s <= lb + 2 for lb in lab)  # noqa: E731
        tp = sorted(d for s, d in runs if d >= 0.4 and near(s))
        fp = sorted(d for s, d in runs if d >= 0.4 and not near(s))
        cells = []
        for m in (0.4, 0.7, 1.0, 1.5):
            a, b, _ = E.match([s for s, d in runs if d >= m], lab, 2.0)
            cells.append(f"{a}/{b}")
        out.append(f"| {nama} | {', '.join(f'{x:.1f}' for x in tp)} | {np.median(fp):.2f} "
                   f"({min(fp):.2f}–{max(fp):.2f}) | " + " | ".join(cells) + " |")
    return out


def main() -> None:
    rep = ["# Analisis tambahan: bobot skor dan pejam lama", "",
           "Post hoc pada data yang sudah ada; bukan pengujian ulang aplikasi.", ""] + bobot() + pejam()
    path = ROOT / "docs/eval/analisis_bobot_dan_pejam.md"
    path.write_text("\n".join(rep) + "\n", encoding="utf-8")
    print("\n".join(rep))


if __name__ == "__main__":
    main()
