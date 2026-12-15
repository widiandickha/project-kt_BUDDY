#!/usr/bin/env python3
"""Analisis lanjutan uji pengguna: apa yang mendorong skor, dan apakah korelasi skor~rasa lelah
bertahan setelah perangkat dan frame rate dikendalikan.

    python scripts/analisis_sensitivitas_uji.py

Masukan: docs/eval/uji_pengguna_anon.csv (tanpa nama). Anggota tim (R01, R21) dikeluarkan,
sama dengan scripts/analyze_user_test.py. Keluaran: docs/eval/uji_pengguna_sensitivitas.md
"""

from __future__ import annotations

from pathlib import Path

import numpy as np
import pandas as pd
from scipy import stats

ROOT = Path(__file__).resolve().parents[1]
TIM = ("R01", "R21")
SEED = 42
N_BOOT = 10_000


def boot_ci(df: pd.DataFrame, a: str, b: str, rng: np.random.Generator) -> tuple[float, float, float, float, int]:
    r = stats.spearmanr(df[a], df[b])
    vals = []
    for _ in range(N_BOOT):
        x = df.iloc[rng.integers(0, len(df), len(df))]
        if x[a].nunique() > 1 and x[b].nunique() > 1:
            vals.append(stats.spearmanr(x[a], x[b]).statistic)
    return r.statistic, np.percentile(vals, 2.5), np.percentile(vals, 97.5), r.pvalue, len(df)


def partial_spearman(df: pd.DataFrame, a: str, b: str, covs: list[str]) -> tuple[float, float]:
    r = df[[a, b, *covs]].rank()
    x = np.column_stack([np.ones(len(r))] + [r[c] for c in covs])
    res = lambda y: y - x @ np.linalg.lstsq(x, y, rcond=None)[0]  # noqa: E731
    rho = float(np.corrcoef(res(r[a].to_numpy()), res(r[b].to_numpy()))[0, 1])
    dof = len(df) - 2 - len(covs)
    t = rho * np.sqrt(dof / (1 - rho * rho))
    return rho, float(2 * stats.t.sf(abs(t), dof))


def main() -> None:
    d = pd.read_csv(ROOT / "docs/eval/uji_pengguna_anon.csv")
    d = d[~d.kode.isin(TIM)].copy()
    s = d[d.skor_rata.notna()].copy()
    s["komputer"] = s.perangkat.isin(["Windows", "macOS"]).astype(int)
    s["kacamata_ya"] = s.kacamata.astype(str).str.lower().str.startswith("y").astype(int)
    rng = np.random.default_rng(SEED)

    out = ["# Uji pengguna: analisis lanjutan", "",
           f"Dianalisis {len(d)} isian (anggota tim {', '.join(TIM)} dikeluarkan); {len(s)} sesi menghasilkan skor.", ""]
    tanpa = d[d.skor_rata.isna()]
    for _, r in tanpa.iterrows():
        out.append(f"- Sesi tanpa skor: {r.kode}, durasi {r.durasi_demo_detik:.0f} s (skor baru dihitung setelah 20 s data).")
    out += ["", "## Apa yang mendorong skor rata-rata sesi", "", "| Variabel | ρ dengan skor | p | ρ dengan lelah sebelum | p |", "|---|---|---|---|---|"]
    for v in ["perclos_rata", "kedip_per_menit_rata", "menguap_total", "pejam_lama_total", "tangan_dahi_total", "fps_rata", "durasi_demo_detik"]:
        a = stats.spearmanr(s.skor_rata, s[v]); b = stats.spearmanr(s.lelah_sebelum, s[v])
        out.append(f"| {v} | {a.statistic:.2f} | {a.pvalue:.3f} | {b.statistic:.2f} | {b.pvalue:.3f} |")
    out += ["", "## Korelasi skor ~ lelah sebelum, per subset (bootstrap 95%)", "", "| Subset | ρ | IK 95% | p | n |", "|---|---|---|---|---|"]
    subsets = {
        "Semua sesi": s,
        "Laptop/desktop": s[s.komputer == 1],
        "HP": s[s.komputer == 0],
        "FPS ≥ 15": s[s.fps_rata >= 15],
        "Laptop/desktop dan FPS ≥ 15": s[(s.komputer == 1) & (s.fps_rata >= 15)],
    }
    for name, df in subsets.items():
        rho, lo, hi, p, n = boot_ci(df, "skor_rata", "lelah_sebelum", rng)
        out.append(f"| {name} | {rho:.2f} | {lo:.2f}–{hi:.2f} | {p:.4f} | {n} |")
    covs = ["fps_rata", "komputer", "kacamata_ya", "durasi_demo_detik"]
    rho, p = partial_spearman(s, "skor_rata", "lelah_sebelum", covs)
    out += ["", f"Korelasi parsial (rank) dengan kontrol {', '.join(covs)}: ρ = {rho:.2f}, p = {p:.4f}.",
            f"Sesi di bawah 10 FPS: {(s.fps_rata < 10).sum()} dari {len(s)}.", ""]
    path = ROOT / "docs/eval/uji_pengguna_sensitivitas.md"
    path.write_text("\n".join(out), encoding="utf-8")
    print(path)


if __name__ == "__main__":
    main()
