#!/usr/bin/env python3
"""Gambar berbahasa Inggris untuk artikel: arsitektur dan linimasa skor (replay sintetis).

    python scripts/figures_en.py      # -> docs/report_assets/{architecture,score_timeline}_en.png
"""

from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

import matplotlib  # noqa: E402

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from matplotlib.patches import FancyBboxPatch, Rectangle  # noqa: E402

from src.core.config import load_config, resolve_path  # noqa: E402

OUT = ROOT / "docs" / "report_assets"
plt.rcParams["font.family"] = ["Times New Roman", "DejaVu Serif"]


def architecture() -> None:
    fig, ax = plt.subplots(figsize=(11, 6))
    ax.set_xlim(0, 110)
    ax.set_ylim(0, 60)
    ax.axis("off")
    ax.add_patch(Rectangle((1, 1), 108, 57, fill=False, ls="--", lw=1))
    ax.text(3, 55, "User's device: all processing is local; video frames stay in memory", fontsize=11)

    def box(x, y, w, h, title, *lines):
        ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0,rounding_size=1.2", fc="white", ec="black", lw=1.3))
        ax.text(x + w / 2, y + h - 3, title, ha="center", va="center", fontsize=12, weight="bold")
        for i, line in enumerate(lines):
            ax.text(x + w / 2, y + h - 7.2 - 4.1 * i, line, ha="center", va="center", fontsize=10.5)

    def arrow(a, b, text="", at=None, ha="center"):
        ax.annotate("", xy=b, xytext=a, arrowprops=dict(arrowstyle="-|>", color="black", lw=1.3))
        if text:
            ax.text(*at, text, ha=ha, va="center", fontsize=9.5, style="italic")

    box(4, 32, 15, 19, "Webcam", "640×480", "30 fps")
    box(25, 32, 19, 19, "Thread A", "Image capture", "2-frame queue")
    box(50, 32, 27, 19, "Thread B · Inference", "MediaPipe → EAR, MAR", "YOLOv8n → eyes, yawn",
        "YOLOv8n-pose → hand, posture")
    box(83, 32, 24, 19, "Main thread · Analysis", "60 s sliding window", "Score + EMA + hysteresis",
        "Burnout trend, habits")
    box(83, 6, 24, 13, "Virtual Buddy", "12 expressions", "Advice + cooldown")
    box(50, 6, 27, 13, "SQLite database", "Scores, events, advice", "(no images)")
    box(25, 6, 19, 13, "Dashboard", "Daily summary", "CSV export")
    arrow((19, 41.5), (25, 41.5), "frame", (22, 43.5))
    arrow((44, 41.5), (50, 41.5), "latest", (47, 43.5))
    arrow((77, 41.5), (83, 41.5), "features", (80, 43.5))
    ax.plot([89, 89, 63.5], [32, 26, 26], color="black", lw=1.3)
    arrow((63.5, 26), (63.5, 19))
    ax.text(76, 27.5, "log every 10 s", ha="center", fontsize=9.5, style="italic")
    arrow((99, 32), (99, 19), "level and\nevents", (98, 25.5), ha="right")
    arrow((50, 12.5), (44, 12.5))
    fig.savefig(OUT / "architecture_en.png", dpi=200, bbox_inches="tight")
    plt.close(fig)


def score_timeline() -> None:
    from src.analysis.calibration import Calibration
    from src.analysis.engine import AnalysisEngine
    from src.analysis.replay import make_sample, read_features, replay

    cfg = load_config()
    sample = resolve_path("data/samples/sample.jsonl")
    if not sample.exists():
        make_sample(sample)
    feats = list(read_features(sample))
    res = replay(feats, AnalysisEngine(cfg, Calibration.from_values(0.31, 0.09, 0.62, 0.30)))
    t0 = feats[0].ts
    fig, ax = plt.subplots(figsize=(10, 3.6))
    snaps = [r for r in res if r.snapshot]
    ax.plot([r.ts - t0 for r in snaps], [r.snapshot.score for r in snaps], color="black", lw=1.6,
            label="score (EMA)")
    low, high = cfg["score"]["thresholds"]["low"], cfg["score"]["thresholds"]["high"]
    for y0, y1, shade, name in ((0, low, "0.96", "low"), (low, high, "0.91", "medium"), (high, 100, "0.85", "high")):
        ax.axhspan(y0, y1, color=shade)
        ax.text(0.995, (y0 + y1) / 200, name, transform=ax.transAxes, ha="right", va="center", fontsize=9)
    names = {"user_away": "user away", "user_returned": "user returned"}
    for r in res:
        for kind in [p.kind for p in r.presence] + [a.kind for a in r.alerts]:
            ax.axvline(r.ts - t0, color="0.3", ls=":", lw=0.8)
            ax.text(r.ts - t0, 95, names.get(kind, kind.replace("_", " ")), rotation=90, fontsize=8, va="top")
    ax.set(xlabel="time (s)", ylabel="score (0–100)", ylim=(0, 100))
    ax.legend(loc="upper left", fontsize=9)
    fig.savefig(OUT / "score_timeline_en.png", dpi=200, bbox_inches="tight")
    plt.close(fig)


if __name__ == "__main__":
    architecture()
    score_timeline()
