#!/usr/bin/env python3
"""Analisis sesi kerja KSS (scripts/sesi_kerja_kss.py).

Setiap sesi diputar ulang melalui AnalysisEngine aplikasi dengan kalibrasi peserta itu sendiri,
lalu skor dibandingkan dengan KSS. Korelasi Spearman dengan interval bootstrap 95%; dengan sedikit
peserta hasilnya eksploratif dan dilaporkan apa adanya.

    python scripts/analisis_kss.py                 # baca docs/eval/kss/sesi.csv
    python scripts/analisis_kss.py --dir docs/eval/kss

Keluaran: docs/eval/kss/kss.md dan docs/eval/kss/kss_data.csv
"""

from __future__ import annotations

import argparse
import csv
import statistics
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

import numpy as np  # noqa: E402
from scipy.stats import spearmanr  # noqa: E402

from src.analysis.calibration import Calibration  # noqa: E402
from src.analysis.engine import AnalysisEngine  # noqa: E402
from src.analysis.replay import read_features, replay  # noqa: E402
from src.core.config import load_config, resolve_path  # noqa: E402

LAST_SEC = 300.0  # "akhir sesi" = 5 menit terakhir
MIN_SEC = 600.0   # sesi lebih pendek dari 10 menit tidak dianalisis (protokol: 10-20 menit)


def session_summary(features_path: Path, cfg: dict, calib: Calibration) -> dict:
    """Replay one session through the application's analysis and summarise it."""
    features = list(read_features(features_path))
    engine = AnalysisEngine(cfg, calib)
    ticks = replay(features, engine)
    scored = [(r.ts, r.snapshot.score) for r in ticks if r.snapshot is not None]
    end = ticks[-1].ts if ticks else 0.0
    last = [s for t, s in scored if t >= end - LAST_SEC]
    present = [f for f in features if f.user_present]
    return {
        "frame": len(features),
        "hadir": round(len(present) / len(features), 3) if features else 0.0,
        "skor_rata": round(statistics.mean(s for _, s in scored), 2) if scored else None,
        "skor_akhir": round(statistics.mean(last), 2) if last else None,
        "skor_maks": round(max(s for _, s in scored), 2) if scored else None,
        "perclos_rata": round(statistics.mean(r.stats.perclos for r in ticks), 4) if ticks else None,
        "menguap": engine.window.total_yawns,
        "pejam_lama": engine.window.total_long_closures,
        "level_tinggi_detik": sum(1 for r in ticks if r.snapshot is not None and r.snapshot.level == "tinggi"),
    }


def spearman_ci(x: list[float], y: list[float], n_boot: int = 2000, seed: int = 0) -> tuple[float, float, float, float]:
    """rho, p, and a percentile bootstrap 95% interval (nan when it cannot be computed)."""
    rho, p = spearmanr(x, y)
    rng = np.random.default_rng(seed)
    xs, ys, vals = np.asarray(x, float), np.asarray(y, float), []
    for _ in range(n_boot):
        idx = rng.integers(0, len(xs), len(xs))
        if len(set(xs[idx])) > 1 and len(set(ys[idx])) > 1:
            vals.append(spearmanr(xs[idx], ys[idx])[0])
    lo, hi = (np.percentile(vals, [2.5, 97.5]) if len(vals) >= 100 else (float("nan"), float("nan")))
    return float(rho), float(p), float(lo), float(hi)


def main(argv: list[str] | None = None) -> int:
    """Entry point."""
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--dir", type=Path, default=Path("docs/eval/kss"))
    args = ap.parse_args(argv)
    d = resolve_path(args.dir)
    sesi_path = d / "sesi.csv"
    if not sesi_path.exists():
        print(f"{sesi_path} belum ada. Jalankan dulu scripts/sesi_kerja_kss.py.")
        return 1
    cfg = load_config()
    rows = list(csv.DictReader(sesi_path.open(encoding="utf-8")))
    data = []
    for r in rows:
        fp = d / f"{r['peserta']}_features.jsonl"
        if not fp.exists():
            print(f"lewati {r['peserta']}: {fp.name} tidak ada")
            continue
        if float(r["durasi_detik"]) < MIN_SEC:
            print(f"lewati {r['peserta']}: sesi {float(r['durasi_detik']) / 60:.1f} menit, kurang dari {MIN_SEC / 60:.0f} menit")
            continue
        o, c = float(r["open_ear"]), float(r["closed_ear"])
        ok = r.get("kalibrasi") == "ya" and Calibration.plausible(o, c, cfg)
        calib = Calibration(o, c, None, None, float(r["ear_threshold"])) if ok else Calibration.default(cfg)  # D-040
        s = session_summary(fp, cfg, calib)
        data.append({**{k: r[k] for k in ("peserta", "kss_awal", "kss_akhir", "kacamata", "fps")},
                     "kalibrasi": "ya" if ok else "bawaan (kalibrasi tidak valid)",
                     "durasi_menit": round(float(r["durasi_detik"]) / 60, 1), **s})

    with (d / "kss_data.csv").open("w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=list(data[0].keys()) if data else ["peserta"])
        w.writeheader()
        w.writerows(data)

    out = ["# Sesi kerja dengan Karolinska Sleepiness Scale", "",
           f"{len(data)} sesi. Skor dihitung ulang dengan analisis aplikasi (config sekarang) dan kalibrasi tiap peserta.",
           "Tidak ada instruksi memejam atau menguap selama sesi.", "",
           "| Peserta | Menit | FPS | Kacamata | Kalibrasi | KSS awal | KSS akhir | Skor rata | Skor 5 mnt akhir | PERCLOS | Menguap | Pejam lama |",
           "|---|---|---|---|---|---|---|---|---|---|---|---|"]
    for r in data:
        out.append(f"| {r['peserta']} | {r['durasi_menit']} | {r['fps']} | {r['kacamata']} | {r['kalibrasi']} | {r['kss_awal']} | {r['kss_akhir']} | "
                   f"{r['skor_rata']} | {r['skor_akhir']} | {r['perclos_rata']} | {r['menguap']} | {r['pejam_lama']} |")
    usable = [r for r in data if r["skor_rata"] is not None and r["skor_akhir"] is not None]
    out += ["", "## Korelasi (Spearman, interval bootstrap 95%)", ""]
    if len(usable) < 4:
        out.append(f"Baru {len(usable)} sesi yang punya skor; korelasi butuh minimal 4 sesi (disarankan 8 atau lebih).")
    else:
        pairs = [("Skor 5 menit akhir vs KSS akhir", "skor_akhir", lambda r: float(r["kss_akhir"])),
                 ("Skor rata-rata vs KSS akhir", "skor_rata", lambda r: float(r["kss_akhir"])),
                 ("Skor rata-rata vs perubahan KSS (akhir - awal)", "skor_rata",
                  lambda r: float(r["kss_akhir"]) - float(r["kss_awal"]))]
        out += ["| Pasangan | n | ρ | p | IK 95% |", "|---|---|---|---|---|"]
        for name, key, yfun in pairs:
            x, y = [float(r[key]) for r in usable], [yfun(r) for r in usable]
            if len(set(x)) < 2 or len(set(y)) < 2:
                out.append(f"| {name} | {len(usable)} | – | – | nilai tidak bervariasi |")
                continue
            rho, p, lo, hi = spearman_ci(x, y)
            ci = "–" if np.isnan(lo) else f"{lo:.2f} – {hi:.2f}"
            out.append(f"| {name} | {len(usable)} | {rho:.2f} | {p:.3f} | {ci} |")
        out += ["", "Dengan n kecil, interval lebar dan hasil bersifat eksploratif."]
    (d / "kss.md").write_text("\n".join(out) + "\n", encoding="utf-8")
    print("\n".join(out))
    return 0


if __name__ == "__main__":
    sys.exit(main())
