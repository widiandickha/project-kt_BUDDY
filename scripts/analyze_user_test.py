#!/usr/bin/env python3
"""Analisis uji pengguna demo web (SUS + butir tambahan + data sesi).

    python scripts/analyze_user_test.py
    python scripts/analyze_user_test.py --csv docs/eval/uji_pengguna_anon.csv --out docs/report_assets

Masukan: docs/eval/uji_pengguna_anon.csv (jawaban Google Sheet tanpa nama, kode R01..Rnn).
Keluaran:
  docs/eval/uji_pengguna.md    ringkasan untuk laporan
  docs/eval/uji_pengguna.json  semua angka yang dikutip laporan, artikel, dan slide
  <out>/uji_sus.png, uji_butir.png, uji_skor_lelah.png, uji_perangkat.png

Kriteria eksklusi: hanya isian anggota tim pengembang (TIM), karena mereka bukan responden independen.
Isian berkualitas rendah tetap dianalisis; pengaruhnya dilaporkan sebagai analisis sensitivitas:
  - straight-lining: 10 butir SUS dijawab dengan angka yang sama, termasuk butir negatif;
  - durasi mencoba < 20 detik, sehingga skor stres belum sempat muncul (min_window_sec).
Hasil dengan seluruh isian tetap dilaporkan sebagai pembanding.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402
import pandas as pd  # noqa: E402
from scipy import stats  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
ACCENT, GREEN, AMBER, RED, TEXT = "#9A3412", "#166534", "#92400E", "#991B1B", "#1C1917"
DPI = 160

SUS = [f"sus_{i}" for i in range(1, 11)]
EXTRA = {
    "kesesuaian_level": "Level yang ditampilkan sesuai yang saya rasakan",
    "respons_deteksi": "Aplikasi bereaksi tepat saat pejam, menguap, pegang dahi",
    "kejelasan_saran": "Saran Buddy jelas dan mudah dipahami",
    "kepercayaan_saran": "Saran Buddy sesuai kondisi saya saat itu",
    "gangguan": "Buddy dan sarannya mengganggu pekerjaan (butir negatif)",
    "kelucuan": "Buddy menyenangkan dan membuat saya memperhatikan saran",
    "rasa_aman_privasi": "Saya merasa aman karena video diproses di perangkat sendiri",
    "ingin_memakai_lagi": "Saya mau memakai aplikasi ini saat belajar/bekerja",
}
JAM = {"< 2 jam": 1, "2–4 jam": 2, "4–6 jam": 3, "6–8 jam": 4, "> 8 jam": 5}
GESTURES = {"pejam": "Pejam lama", "menguap": "Menguap", "dahi": "Tangan di dahi"}
# Skala nilai SUS Sauro & Lewis (2016) dan kata sifat Bangor dkk. (2009).
GRADES = [("A+", 84.1), ("A", 80.8), ("A-", 78.9), ("B+", 77.2), ("B", 74.1), ("B-", 72.6),
          ("C+", 71.1), ("C", 65.0), ("C-", 62.7), ("D", 51.7), ("F", 0.0)]
ADJ = [("Best imaginable", 90.9), ("Excellent", 85.5), ("Good", 71.4), ("OK", 50.9), ("Poor", 35.7),
       ("Awful", 20.3), ("Worst imaginable", 0.0)]


def sus_score(row: pd.Series) -> float:
    odd = sum(row[f"sus_{i}"] - 1 for i in (1, 3, 5, 7, 9))
    even = sum(5 - row[f"sus_{i}"] for i in (2, 4, 6, 8, 10))
    return 2.5 * (odd + even)


def grade(v: float) -> str:
    return next(g for g, lo in GRADES if v >= lo)


def adjective(v: float) -> str:
    """Kata sifat terdekat dari rata-rata per kategori Bangor dkk. (2009)."""
    return min(ADJ, key=lambda a: abs(a[1] - v))[0]


def describe(x: pd.Series) -> dict:
    x = x.dropna().astype(float)
    n = len(x)
    m, sd = x.mean(), x.std(ddof=1)
    h = stats.t.ppf(0.975, n - 1) * sd / np.sqrt(n) if n > 1 else float("nan")
    return {"n": n, "mean": round(m, 2), "sd": round(sd, 2), "median": round(x.median(), 2),
            "min": round(x.min(), 2), "max": round(x.max(), 2), "ci95": [round(m - h, 1), round(m + h, 1)]}


def cronbach_alpha(items: pd.DataFrame) -> float:
    k = items.shape[1]
    return k / (k - 1) * (1 - items.var(ddof=1).sum() / items.sum(axis=1).var(ddof=1))


def spearman(df: pd.DataFrame, a: str, b: str) -> dict:
    x = df[[a, b]].dropna()
    rho, p = stats.spearmanr(x[a], x[b])
    r, pr = stats.pearsonr(x[a], x[b])
    return {"rho": round(rho, 2), "p": round(p, 6), "pearson_r": round(r, 2), "pearson_p": round(pr, 6), "n": len(x)}


TIM = ("R01", "R21")  # isian anggota tim pengembang (dicocokkan dari Sheet asli, nama tidak disimpan di CSV)


def analyse(csv: Path) -> tuple[dict, pd.DataFrame, pd.DataFrame]:
    d = pd.read_csv(csv)
    d["sus_hitung"] = d.apply(sus_score, axis=1)
    if not np.allclose(d["sus_hitung"], d["sus_skor"]):
        raise SystemExit("sus_skor di Sheet tidak cocok dengan rumus SUS")
    d["straight"] = d[SUS].nunique(axis=1) == 1
    d["singkat"] = d["durasi_demo_detik"] < 20
    d["alasan_eksklusi"] = np.where(d.kode.isin(TIM), "anggota tim", "")
    d["hp"] = d["perangkat"].isin(["iPhone", "Android"])
    d["jam_laptop_n"] = d["jam_laptop"].map(JAM)
    c = d[d.alasan_eksklusi == ""].copy()

    rev = c[SUS].copy()
    for i in (2, 4, 6, 8, 10):
        rev[f"sus_{i}"] = 6 - rev[f"sus_{i}"]

    sus_c = c["sus_skor"]
    out: dict = {
        "periode": [d["tanggal"].min(), d["tanggal"].max()],
        "n_isian": len(d),
        "n_analisis": len(c),
        "eksklusi": d.loc[d.alasan_eksklusi != "", ["kode", "alasan_eksklusi"]].to_dict("records"),
        "sus": {**describe(sus_c), "grade": grade(sus_c.mean()), "adjektiva": adjective(sus_c.mean()),
                "alpha": round(cronbach_alpha(rev), 3),
                "di_atas_68": int((sus_c > 68).sum()), "di_atas_70": int((sus_c > 70).sum()),
                "50_70": int(((sus_c >= 50) & (sus_c <= 70)).sum()), "di_bawah_50": int((sus_c < 50).sum()),
                "uji_t_vs_68": {"t": round(stats.ttest_1samp(sus_c, 68).statistic, 2),
                                "p": round(stats.ttest_1samp(sus_c, 68).pvalue, 6)},
                "butir": {k: round(v, 2) for k, v in c[SUS].mean().items()}},
        "sus_semua": {**describe(d["sus_skor"]), "grade": grade(d["sus_skor"].mean())},
        "sensitivitas": {
            "tanpa_straight_lining": {**describe(c.loc[~c.straight, "sus_skor"]), "kode": list(c.loc[c.straight, "kode"])},
            "tanpa_mencoba_singkat": {**describe(c.loc[~c.singkat, "sus_skor"]), "kode": list(c.loc[c.singkat, "kode"])},
        },
        "sus_laptop": describe(c.loc[~c.hp, "sus_skor"]),
        "sus_hp": describe(c.loc[c.hp, "sus_skor"]),
        "sus_laptop_vs_hp_p": round(stats.mannwhitneyu(c.loc[~c.hp, "sus_skor"], c.loc[c.hp, "sus_skor"]).pvalue, 6),
        "sus_kacamata": {k: round(v, 1) for k, v in c.groupby("kacamata")["sus_skor"].mean().items()},
        "butir_tambahan": {k: {**describe(c[k]), "teks": t, "setuju_pct": round(100 * (c[k] >= 4).mean()),
                               "tidak_setuju_pct": round(100 * (c[k] <= 2).mean())} for k, t in EXTRA.items()},
        "demografi": {col: c[col].value_counts().to_dict() for col in
                      ["jenis_kelamin", "status", "kacamata", "jam_laptop", "perangkat"]},
        "usia": describe(c["usia"]),
        "kalibrasi_ok": c["kalibrasi_ok"].value_counts().to_dict(),
        "kalibrasi_gagal": c.loc[c.kalibrasi_ok == "tidak", ["kode", "kacamata", "perangkat"]].to_dict("records"),
        "ear_terbuka_kacamata": {k: round(v, 3) for k, v in c.groupby("kacamata")["ear_terbuka"].mean().items()},
        "durasi_demo": describe(c["durasi_demo_detik"]),
        "fps_laptop": describe(c.loc[~c.hp, "fps_rata"]),
        "fps_hp": describe(c.loc[c.hp, "fps_rata"]),
        "fps_di_bawah_10": {"laptop": int(((~c.hp) & (c.fps_rata < 10)).sum()), "hp": int((c.hp & (c.fps_rata < 10)).sum())},
        "n_laptop": int((~c.hp).sum()), "n_hp": int(c.hp.sum()),
        "deteksi": {g: {"semua": int(c.coba_terdeteksi.fillna("").str.contains(g).sum()),
                        "laptop": int(c.loc[~c.hp, "coba_terdeteksi"].fillna("").str.contains(g).sum()),
                        "hp": int(c.loc[c.hp, "coba_terdeteksi"].fillna("").str.contains(g).sum())} for g in GESTURES},
        "deteksi_ketiganya": int(c.coba_terdeteksi.fillna("").apply(lambda s: all(g in s for g in GESTURES)).sum()),
        "skor_rata": describe(c["skor_rata"]),
        "skor_maks": describe(c["skor_maks"]),
        "kedip_per_menit": describe(c["kedip_per_menit_rata"]),
        "level_akhir": c["level_akhir"].value_counts().to_dict(),
        "pernah_sedang_atau_tinggi": int(((c.persen_sedang + c.persen_tinggi) > 0).sum()),
        "pernah_tinggi": int((c.persen_tinggi > 0).sum()),
        "saran": {"tampil": int(c.saran_tampil.sum()), "oke": int(c.saran_oke.sum()), "peserta": int((c.saran_tampil > 0).sum())},
        "elus_buddy": {**describe(c["elus_buddy"]), "pernah": int((c.elus_buddy > 0).sum())},
        "lelah_sebelum": {**describe(c["lelah_sebelum"]), "sebaran": {int(k): int(v) for k, v in c["lelah_sebelum"].value_counts().sort_index().items()}},
        "lelah_sesudah": {**describe(c["lelah_sesudah"]), "sebaran": {int(k): int(v) for k, v in c["lelah_sesudah"].value_counts().sort_index().items()}},
    }
    w = stats.wilcoxon(c["lelah_sebelum"], c["lelah_sesudah"])
    out["lelah_wilcoxon"] = {"W": float(w.statistic), "p": round(w.pvalue, 6),
                             "turun": int((c.lelah_sesudah < c.lelah_sebelum).sum()),
                             "sama": int((c.lelah_sesudah == c.lelah_sebelum).sum()),
                             "naik": int((c.lelah_sesudah > c.lelah_sebelum).sum())}
    out["korelasi"] = {f"{a}~{b}": spearman(c, a, b) for a, b in [
        ("skor_rata", "lelah_sebelum"), ("skor_maks", "lelah_sebelum"), ("perclos_rata", "lelah_sebelum"),
        ("skor_rata", "lelah_sesudah"), ("skor_rata", "kesesuaian_level"), ("jam_laptop_n", "lelah_sebelum"),
        ("durasi_demo_detik", "skor_maks"), ("sus_skor", "ingin_memakai_lagi"), ("sus_skor", "kelucuan")]}
    out["komentar"] = [{"kode": k, "teks": t} for k, t in zip(c.kode, c.komentar) if isinstance(t, str) and t.strip()]
    return out, d, c


# ------------------------------------------------------------------ grafik
def _style(ax) -> None:
    ax.spines[["top", "right"]].set_visible(False)
    ax.tick_params(colors=TEXT, labelsize=9)


def fig_sus(c: pd.DataFrame, res: dict, path: Path) -> None:
    fig, ax = plt.subplots(figsize=(8, 3.6))
    bands = [(0, 51.7, "#FDE2E2", "F (< 51,7)"), (51.7, 68, "#FDEBD8", "D–C (51,7–68)"),
             (68, 80.3, "#E7F1E4", "C+–B+ (68–80,3)"), (80.3, 100, "#D3EBD6", "A (≥ 80,3)")]
    for lo, hi, col, lab in bands:
        ax.axvspan(lo, hi, color=col, zorder=0)
        ax.text(max(lo, 35) + 0.6, 9.4, lab, ha="left", fontsize=8, color=TEXT)
    ax.hist(c["sus_skor"], bins=np.arange(40, 101, 5), color=ACCENT, edgecolor="white", zorder=2)
    m = res["sus"]["mean"]
    ax.axvline(68, color=TEXT, ls="--", lw=1, zorder=3)
    ax.text(67.4, 6.6, "rata-rata\nglobal 68", ha="right", fontsize=8)
    ax.axvline(m, ymax=0.88, color=GREEN, lw=2, zorder=3)
    ax.text(m + 0.6, 6.6, f"rata-rata\npeserta {m:.1f}".replace(".", ","), ha="left", fontsize=8, color=GREEN)
    ax.set_xlim(35, 100)
    ax.set_ylim(0, 10)
    ax.set_xlabel("Skor SUS (0–100)")
    ax.set_ylabel("Jumlah peserta")
    _style(ax)
    fig.tight_layout()
    fig.savefig(path, dpi=DPI)
    plt.close(fig)


def fig_butir(c: pd.DataFrame, path: Path) -> None:
    keys = list(EXTRA)
    labels = [EXTRA[k] for k in keys]
    colors = ["#991B1B", "#E8A07A", "#D6D3D1", "#86B49A", "#166534"]
    names = ["Sangat tidak setuju", "Tidak setuju", "Netral", "Setuju", "Sangat setuju"]
    pct = np.array([[100 * (c[k] == v).mean() for v in range(1, 6)] for k in keys])
    fig, ax = plt.subplots(figsize=(9, 4.4))
    y = np.arange(len(keys))[::-1]
    left = -(pct[:, 0] + pct[:, 1] + pct[:, 2] / 2)
    for j in range(5):
        ax.barh(y, pct[:, j], left=left, color=colors[j], edgecolor="white", label=names[j], height=0.65)
        for yi, l, w in zip(y, left, pct[:, j]):
            if w >= 9:
                ax.text(l + w / 2, yi, f"{w:.0f}", ha="center", va="center", fontsize=7.5,
                        color="white" if j in (0, 4) else TEXT)
        left = left + pct[:, j]
    ax.axvline(0, color=TEXT, lw=0.8)
    ax.set_yticks(y)
    ax.set_yticklabels(labels, fontsize=8.5)
    ax.set_xlim(-100, 100)
    ax.set_xticks([-100, -50, 0, 50, 100])
    ax.set_xticklabels(["100%", "50%", "0", "50%", "100%"])
    h, lab = ax.get_legend_handles_labels()
    fig.legend(h, lab, ncol=5, fontsize=7.5, loc="lower center", frameon=False)
    _style(ax)
    fig.tight_layout(rect=(0, 0.07, 1, 1))
    fig.savefig(path, dpi=DPI)
    plt.close(fig)


def fig_skor_lelah(c: pd.DataFrame, res: dict, path: Path) -> None:
    rng = np.random.default_rng(42)
    fig, ax = plt.subplots(figsize=(6.4, 4))
    x = c["lelah_sebelum"] + rng.uniform(-0.12, 0.12, len(c))
    ax.scatter(x, c["skor_rata"], s=36, color=ACCENT, alpha=0.85, zorder=3, edgecolor="white")
    med = c.groupby("lelah_sebelum")["skor_rata"].median()
    ax.plot(med.index, med.values, color=TEXT, lw=1.2, marker="_", ms=18, zorder=2, label="median per tingkat")
    k = res["korelasi"]["skor_rata~lelah_sebelum"]
    ax.text(0.03, 0.95, f"Spearman ρ = {k['rho']:.2f}; p < 0,001; n = {k['n']}".replace("0.", "0,"),
            transform=ax.transAxes, fontsize=9, va="top")
    ax.set_xticks(range(1, 6))
    ax.set_xticklabels(["1\nSegar\nbanget", "2\nSegar", "3\nBiasa", "4\nLelah", "5\nLelah\nbanget"], fontsize=8.5)
    ax.set_xlabel("Rasa lelah sebelum mencoba (isian sendiri)")
    ax.set_ylabel("Rata-rata skor stres selama mencoba")
    ax.set_ylim(0, 75)
    ax.legend(fontsize=8, loc="lower right", frameon=False)
    _style(ax)
    fig.tight_layout()
    fig.savefig(path, dpi=DPI)
    plt.close(fig)


def fig_perangkat(c: pd.DataFrame, res: dict, path: Path) -> None:
    fig, (a1, a2) = plt.subplots(1, 2, figsize=(9.5, 3.8), gridspec_kw={"width_ratios": [1, 1.25]})
    rng = np.random.default_rng(7)
    for i, (mask, lab) in enumerate([(~c.hp, f"Laptop (n={int((~c.hp).sum())})"), (c.hp, f"HP (n={int(c.hp.sum())})")]):
        v = c.loc[mask, "fps_rata"]
        a1.scatter(i + rng.uniform(-0.12, 0.12, len(v)), v, color=ACCENT, s=30, alpha=0.85, edgecolor="white", zorder=3)
        a1.hlines(v.median(), i - 0.25, i + 0.25, color=TEXT, lw=2, zorder=4)
    a1.axhline(10, color=RED, ls="--", lw=1)
    a1.text(1.45, 10.4, "target 10 FPS", color=RED, fontsize=8, ha="right")
    a1.set_xticks([0, 1])
    a1.set_xticklabels([f"Laptop (n={res['n_laptop']})", f"HP (n={res['n_hp']})"])
    a1.set_xlim(-0.5, 1.5)
    a1.set_ylabel("FPS rata-rata di browser")
    a1.set_title("(a) Kecepatan pemrosesan", fontsize=10)
    _style(a1)
    g = list(GESTURES)
    x = np.arange(len(g))
    lap = [100 * res["deteksi"][k]["laptop"] / res["n_laptop"] for k in g]
    hp = [100 * res["deteksi"][k]["hp"] / res["n_hp"] for k in g]
    a2.bar(x - 0.18, lap, 0.36, color=ACCENT, label="Laptop")
    a2.bar(x + 0.18, hp, 0.36, color="#E8A07A", label="HP")
    for xi, v in zip(x - 0.18, lap):
        a2.text(xi, v + 2, f"{v:.0f}%", ha="center", fontsize=8)
    for xi, v in zip(x + 0.18, hp):
        a2.text(xi, v + 2, f"{v:.0f}%", ha="center", fontsize=8)
    a2.set_xticks(x)
    a2.set_xticklabels([GESTURES[k] for k in g])
    a2.set_ylim(0, 110)
    a2.set_ylabel("Peserta yang gerakannya terdeteksi (%)")
    a2.set_title("(b) Gerakan yang terdeteksi saat mencoba", fontsize=10)
    a2.legend(fontsize=8, frameon=False)
    _style(a2)
    fig.tight_layout()
    fig.savefig(path, dpi=DPI)
    plt.close(fig)


# ------------------------------------------------------------------ ringkasan
def fmt(v: float, nd: int = 1) -> str:
    return f"{v:.{nd}f}".replace(".", ",")


def markdown(res: dict, d: pd.DataFrame, c: pd.DataFrame) -> str:
    s = res["sus"]
    lines = [
        "# Uji pengguna demo web Stress Buddy",
        "",
        f"Dibuat otomatis oleh `scripts/analyze_user_test.py` dari `docs/eval/uji_pengguna_anon.csv`. "
        f"Periode isian {res['periode'][0]} sampai {res['periode'][1]} (WITA).",
        "",
        f"- Isian masuk: {res['n_isian']}; dianalisis: {res['n_analisis']}.",
        "- Dikeluarkan: " + "; ".join(f"{e['kode']} ({e['alasan_eksklusi']})" for e in res["eksklusi"]) + ".",
        "- Sensitivitas SUS: tanpa straight-lining ("
        + ", ".join(res["sensitivitas"]["tanpa_straight_lining"]["kode"]) + f") {fmt(res['sensitivitas']['tanpa_straight_lining']['mean'])}"
        f" (n = {res['sensitivitas']['tanpa_straight_lining']['n']}); tanpa yang mencoba < 20 detik ("
        + ", ".join(res["sensitivitas"]["tanpa_mencoba_singkat"]["kode"]) + f") {fmt(res['sensitivitas']['tanpa_mencoba_singkat']['mean'])}"
        f" (n = {res['sensitivitas']['tanpa_mencoba_singkat']['n']}).",
        "",
        "## SUS",
        "",
        "| Kelompok | n | Rata-rata | SD | Median | IK 95% | Nilai |",
        "|---|---|---|---|---|---|---|",
        f"| Dianalisis | {s['n']} | {fmt(s['mean'])} | {fmt(s['sd'])} | {fmt(s['median'])} | {fmt(s['ci95'][0])}–{fmt(s['ci95'][1])} | {s['grade']} ({s['adjektiva']}) |",
        f"| Semua isian | {res['sus_semua']['n']} | {fmt(res['sus_semua']['mean'])} | {fmt(res['sus_semua']['sd'])} | {fmt(res['sus_semua']['median'])} | {fmt(res['sus_semua']['ci95'][0])}–{fmt(res['sus_semua']['ci95'][1])} | {res['sus_semua']['grade']} |",
        f"| Laptop | {res['sus_laptop']['n']} | {fmt(res['sus_laptop']['mean'])} | {fmt(res['sus_laptop']['sd'])} | {fmt(res['sus_laptop']['median'])} | | |",
        f"| HP | {res['sus_hp']['n']} | {fmt(res['sus_hp']['mean'])} | {fmt(res['sus_hp']['sd'])} | {fmt(res['sus_hp']['median'])} | | |",
        "",
        f"Cronbach α = {fmt(s['alpha'], 2)}. Di atas 68: {s['di_atas_68']} orang; di atas 70: {s['di_atas_70']}; "
        f"50–70: {s['50_70']}; di bawah 50: {s['di_bawah_50']}. Uji t satu sampel terhadap 68: t = {fmt(s['uji_t_vs_68']['t'], 2)}, "
        f"p = {fmt(s['uji_t_vs_68']['p'], 3)}. Laptop vs HP (Mann-Whitney): p = {fmt(res['sus_laptop_vs_hp_p'], 3)}.",
        "",
        "## Butir tambahan (1 = sangat tidak setuju, 5 = sangat setuju)",
        "",
        "| Butir | Rata-rata | SD | Setuju (4–5) | Tidak setuju (1–2) |",
        "|---|---|---|---|---|",
    ]
    for v in res["butir_tambahan"].values():
        lines.append(f"| {v['teks']} | {fmt(v['mean'], 2)} | {fmt(v['sd'], 2)} | {v['setuju_pct']}% | {v['tidak_setuju_pct']}% |")
    lines += ["", "## Sesi mencoba", "",
              f"- Durasi mencoba: median {fmt(res['durasi_demo']['median'], 0)} detik (rentang {fmt(res['durasi_demo']['min'], 0)}–{fmt(res['durasi_demo']['max'], 0)}).",
              f"- Kalibrasi berhasil: {res['kalibrasi_ok'].get('ya', 0)} dari {res['n_analisis']}; gagal: "
              + ", ".join(f"{g['kode']} (kacamata {g['kacamata'].lower()}, {g['perangkat']})" for g in res["kalibrasi_gagal"]) + ".",
              f"- FPS laptop: rata-rata {fmt(res['fps_laptop']['mean'])} (median {fmt(res['fps_laptop']['median'])}); HP: rata-rata {fmt(res['fps_hp']['mean'])} (median {fmt(res['fps_hp']['median'])}). "
              f"Di bawah 10 FPS: {res['fps_di_bawah_10']['laptop']} laptop, {res['fps_di_bawah_10']['hp']} HP.",
              "- Gerakan terdeteksi: " + "; ".join(f"{GESTURES[g]} {v['semua']}/{res['n_analisis']}" for g, v in res["deteksi"].items())
              + f"; ketiganya {res['deteksi_ketiganya']}.",
              f"- Skor stres rata-rata per peserta: {fmt(res['skor_rata']['mean'])} (SD {fmt(res['skor_rata']['sd'])}); skor maksimum rata-rata {fmt(res['skor_maks']['mean'])}. "
              f"Pernah di level sedang/tinggi: {res['pernah_sedang_atau_tinggi']}; pernah tinggi: {res['pernah_tinggi']}.",
              f"- Saran tampil {res['saran']['tampil']} kali pada {res['saran']['peserta']} peserta; tombol Oke ditekan {res['saran']['oke']} kali.",
              f"- Buddy dielus (diklik) oleh {res['elus_buddy']['pernah']} peserta.",
              "", "## Rasa lelah dan korelasi", "",
              f"- Rasa lelah sebelum: rata-rata {fmt(res['lelah_sebelum']['mean'], 2)}; sesudah: {fmt(res['lelah_sesudah']['mean'], 2)} "
              f"(Wilcoxon p = {fmt(res['lelah_wilcoxon']['p'], 3)}; turun {res['lelah_wilcoxon']['turun']}, sama {res['lelah_wilcoxon']['sama']}, naik {res['lelah_wilcoxon']['naik']}).",
              "", "| Pasangan | ρ Spearman | p | r Pearson | n |", "|---|---|---|---|---|"]
    for k, v in res["korelasi"].items():
        lines.append(f"| {k.replace('~', ' vs ')} | {fmt(v['rho'], 2)} | {fmt(v['p'], 3)} | {fmt(v['pearson_r'], 2)} | {v['n']} |")
    lines += ["", "## Komentar", ""] + [f"- {k['kode']}: {k['teks']}" for k in res["komentar"]] + [""]
    return "\n".join(lines)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--csv", type=Path, default=ROOT / "docs/eval/uji_pengguna_anon.csv")
    ap.add_argument("--out", type=Path, default=ROOT / "docs/report_assets")
    ap.add_argument("--eval-dir", type=Path, default=ROOT / "docs/eval")
    a = ap.parse_args()
    res, d, c = analyse(a.csv)
    a.out.mkdir(parents=True, exist_ok=True)
    fig_sus(c, res, a.out / "uji_sus.png")
    fig_butir(c, a.out / "uji_butir.png")
    fig_skor_lelah(c, res, a.out / "uji_skor_lelah.png")
    fig_perangkat(c, res, a.out / "uji_perangkat.png")
    (a.eval_dir / "uji_pengguna.json").write_text(json.dumps(res, ensure_ascii=False, indent=1, default=float), encoding="utf-8")
    (a.eval_dir / "uji_pengguna.md").write_text(markdown(res, d, c), encoding="utf-8")
    print(f"SUS {res['sus']['mean']} (n={res['n_analisis']}), grafik di {a.out}")


if __name__ == "__main__":
    main()
