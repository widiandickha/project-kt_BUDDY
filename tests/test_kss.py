"""Uji alat sesi kerja KSS (scripts/sesi_kerja_kss.py, scripts/analisis_kss.py) dengan data sintetis."""

from __future__ import annotations

import csv
from pathlib import Path

from scripts import analisis_kss, sesi_kerja_kss
from src.analysis.replay import make_sample


def test_ask_kss_accepts_only_1_to_9() -> None:
    answers = iter(["0", "x", "10", "7"])
    assert sesi_kerja_kss.ask_kss("? ", reader=lambda _p: next(answers)) == 7


def test_analysis_on_synthetic_sessions(tmp_path: Path) -> None:
    rows = []
    for i, (awal, akhir) in enumerate([(3, 4), (4, 6), (5, 7), (2, 3), (6, 8)], start=1):
        code = f"k{i:02d}"
        n = make_sample(tmp_path / f"{code}_features.jsonl", seed=i)
        rows.append({"peserta": code, "durasi_detik": 700, "frame": n, "fps": 12, "kss_awal": awal,
                     "kss_akhir": akhir, "kacamata": "tidak", "kalibrasi": "ya", "open_ear": 0.31,
                     "closed_ear": 0.09, "ear_threshold": 0.222})
    for r in rows:
        sesi_kerja_kss.append_row(tmp_path / "sesi.csv", r)

    assert analisis_kss.main(["--dir", str(tmp_path)]) == 0
    report = (tmp_path / "kss.md").read_text(encoding="utf-8")
    assert "Skor 5 menit akhir vs KSS akhir" in report
    data = list(csv.DictReader((tmp_path / "kss_data.csv").open(encoding="utf-8")))
    assert len(data) == 5
    assert all(float(d["skor_rata"]) > 0 for d in data)
    assert all(int(d["pejam_lama"]) >= 0 for d in data)


def test_analysis_reports_too_few_sessions(tmp_path: Path) -> None:
    make_sample(tmp_path / "k01_features.jsonl", seed=1)
    sesi_kerja_kss.append_row(tmp_path / "sesi.csv", {
        "peserta": "k01", "durasi_detik": 700, "fps": 12, "kss_awal": 3, "kss_akhir": 5, "kacamata": "ya",
        "kalibrasi": "ya", "open_ear": 0.31, "closed_ear": 0.09, "ear_threshold": 0.222})
    assert analisis_kss.main(["--dir", str(tmp_path)]) == 0
    assert "minimal 4 sesi" in (tmp_path / "kss.md").read_text(encoding="utf-8")


def test_implausible_calibration_is_rejected() -> None:
    from src.analysis.calibration import Calibration
    from src.core.config import load_config

    cfg = load_config()
    assert Calibration.plausible(0.26, 0.17, cfg)
    assert not Calibration.plausible(0.0675, 0.0455, cfg)   # face poorly tracked
    assert not Calibration.plausible(0.2492, 0.2473, cfg)   # eyes not closed
