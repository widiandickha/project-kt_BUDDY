#!/usr/bin/env python3
"""Diagram arsitektur demo web (hitam-putih, gaya sama dengan architecture_bw.png).

    python scripts/make_web_diagram.py   # -> docs/report_assets/web_architecture_bw.png
"""

from __future__ import annotations

from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from matplotlib.patches import FancyArrowPatch, FancyBboxPatch, Rectangle  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
plt.rcParams["font.family"] = "Times New Roman"


def box(ax, x, y, w, h, title, lines, dashed=False):
    ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0,rounding_size=0.018", fc="white", ec="black",
                                lw=1.6, ls="--" if dashed else "-"))
    ax.text(x + w / 2, y + h - 0.045, title, ha="center", va="top", fontsize=13, fontweight="bold")
    for i, t in enumerate(lines):
        ax.text(x + w / 2, y + h - 0.115 - i * 0.058, t, ha="center", va="top", fontsize=11.5)


def arrow(ax, a, b, label="", lxy=None, ha="center"):
    ax.add_patch(FancyArrowPatch(a, b, arrowstyle="-|>", mutation_scale=16, lw=1.5, color="black"))
    if label:
        x, y = lxy or ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.025)
        ax.text(x, y, label, ha=ha, va="bottom", fontsize=11, style="italic")


def main() -> None:
    fig, ax = plt.subplots(figsize=(14, 7.6))
    ax.set_xlim(0, 1.4)
    ax.set_ylim(0, 1)
    ax.axis("off")
    ax.add_patch(Rectangle((0.01, 0.42), 1.38, 0.56, fill=False, ls="--", lw=1.3))
    ax.text(0.03, 0.955, "Browser peserta (laptop atau HP): video hanya di memori, tidak pernah dikirim", fontsize=12.5, va="top")
    box(ax, 0.04, 0.47, 0.22, 0.42, "Webcam", ["getUserMedia", "dicerminkan", "seperti aplikasi desktop"])
    box(ax, 0.33, 0.47, 0.36, 0.42, "Inferensi · WebGPU / WASM",
        ["MediaPipe Face Landmarker", "→ EAR, MAR", "YOLOv8n wajah (ONNX, 480)", "→ mata, menguap",
         "YOLOv8n-pose (ONNX, 320) → tangan"])
    box(ax, 0.76, 0.47, 0.28, 0.42, "analysis.js",
        ["port 1:1 aturan Python", "jendela geser 60 s", "skor + EMA + hysteresis", "Buddy + saran"])
    box(ax, 1.10, 0.47, 0.26, 0.42, "Halaman uji",
        ["persetujuan", "kalibrasi 20 s", "coba bebas", "kuesioner 20 butir"])
    arrow(ax, (0.26, 0.68), (0.33, 0.68), "frame")
    arrow(ax, (0.69, 0.68), (0.76, 0.68), "fitur")
    arrow(ax, (1.04, 0.68), (1.10, 0.68), "skor")
    box(ax, 0.04, 0.04, 0.40, 0.27, "GitHub Pages + CDN", ["HTML, JS, sprite, model ONNX", "onnxruntime-web, MediaPipe"], dashed=True)
    box(ax, 0.92, 0.04, 0.44, 0.27, "Google Apps Script → Google Sheet",
        ["jawaban kuesioner + ringkasan angka", "(tanpa gambar dan video)"], dashed=True)
    arrow(ax, (0.40, 0.31), (0.40, 0.47), "diunduh sekali saat halaman dibuka", lxy=(0.42, 0.355), ha="left")
    arrow(ax, (1.23, 0.47), (1.23, 0.31), "dikirim sekali di akhir", lxy=(1.21, 0.355), ha="right")
    out = ROOT / "docs/report_assets/web_architecture_bw.png"
    fig.savefig(out, dpi=170, bbox_inches="tight", facecolor="white")
    print(out)


if __name__ == "__main__":
    main()
