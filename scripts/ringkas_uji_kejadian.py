#!/usr/bin/env python3
"""Ringkasan uji kejadian prospektif (konfigurasi sekarang: pejam lama >= ear.long_closure_ms, D-038).

Membaca semua pasangan <kode>_features.jsonl dan <kode>_labels.csv di --dir, mendeteksi kejadian dengan
aturan aplikasi, lalu mencocokkan dengan jendela ±2 detik yang ditetapkan SEBELUM data dikumpulkan.
Hasil per sesi dan total (jumlah TP/FP/FN dari semua sesi) ditulis ke --dir/ringkasan.md.

    python scripts/ringkas_uji_kejadian.py                 # default docs/eval/sesi_v2
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from scripts.eval_events import DEFAULT_TOLERANCE, EVENT_TYPES, _fmt, detect_events, match, read_labels  # noqa: E402
from src.analysis.calibration import Calibration  # noqa: E402
from src.analysis.replay import read_features  # noqa: E402
from src.core.config import load_config, resolve_path  # noqa: E402


def summarize(d: Path, cfg: dict, tolerance: float = DEFAULT_TOLERANCE) -> list[str]:
    """Markdown lines with per-session and pooled results."""
    thr = Calibration.default(cfg).ear_threshold
    total = {t: [0, 0, 0] for t in EVENT_TYPES}
    out = ["# Uji kejadian prospektif (konfigurasi sekarang)", "",
           f"Pejam lama >= {cfg['ear'].get('long_closure_ms', cfg['ear']['microsleep_ms'])} ms, ambang EAR {thr:.3f}, "
           f"jendela ±{tolerance:g} detik (ditetapkan sebelum pengumpulan data).", "",
           "| Sesi | FPS | Menguap TP/FP/FN | Pejam lama TP/FP/FN |", "|---|---|---|---|"]
    sessions = sorted(d.glob("*_features.jsonl"))
    for fp in sessions:
        code = fp.name.removesuffix("_features.jsonl")
        lp = d / f"{code}_labels.csv"
        if not lp.exists():
            continue
        feats = list(read_features(fp))
        span = feats[-1].ts - feats[0].ts if len(feats) > 1 else 0.0
        det, lab = detect_events(feats, cfg, thr), read_labels(lp)
        cells = []
        for t in EVENT_TYPES:
            tp, f_p, fn = match(det.get(t, []), lab.get(t, []), tolerance)
            for i, v in enumerate((tp, f_p, fn)):
                total[t][i] += v
            cells.append(f"{tp}/{f_p}/{fn}")
        out.append(f"| {code} | {len(feats) / span:.1f} | {cells[0]} | {cells[1]} |" if span > 0 else f"| {code} | – | {cells[0]} | {cells[1]} |")
    out += ["", "## Total semua sesi", "", "| Kejadian | TP | FP | FN | Precision | Recall |", "|---|---|---|---|---|---|"]
    for t in EVENT_TYPES:
        tp, f_p, fn = total[t]
        p = tp / (tp + f_p) if tp + f_p else None
        r = tp / (tp + fn) if tp + fn else None
        out.append(f"| {t} | {tp} | {f_p} | {fn} | {_fmt(p)} | {_fmt(r)} |")
    out += ["", f"{len(sessions)} sesi."]
    return out


def main(argv: list[str] | None = None) -> int:
    """Entry point."""
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--dir", type=Path, default=Path("docs/eval/sesi_v2"))
    args = ap.parse_args(argv)
    d = resolve_path(args.dir)
    if not d.exists():
        print(f"{d} belum ada. Jalankan dulu uji kejadian.")
        return 1
    lines = summarize(d, load_config())
    (d / "ringkasan.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print("\n".join(lines))
    return 0


if __name__ == "__main__":
    sys.exit(main())
