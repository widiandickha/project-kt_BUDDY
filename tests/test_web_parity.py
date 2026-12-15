"""Kesetaraan logika demo web (web/js/analysis.js) dengan aturan Python (src/analysis).

Urutan fitur sintetis 10 menit diputar ke kedua implementasi, lalu statistik jendela, skor,
dan level dibandingkan tiap detik. Juga memastikan CONFIG di web/js/generated.js sama dengan
config.yaml (dibuat ulang lewat scripts/export_web.py bila config berubah).
Butuh Node.js; dilewati bila `node` tidak ada.
"""

from __future__ import annotations

import json
import random
import shutil
import subprocess
from pathlib import Path

import pytest

from src.analysis.sliding_window import SlidingWindow
from src.analysis.stress_scorer import StressScorer
from src.core.config import load_config
from src.core.events import FrameFeatures

ROOT = Path(__file__).resolve().parents[1]
NODE = shutil.which("node")
pytestmark = pytest.mark.skipif(NODE is None, reason="Node.js tidak terpasang")

RUNNER = r"""
import { readFileSync } from "node:fs";
const { SlidingWindow, StressScorer } = await import(process.argv[2]);
const { CONFIG } = await import(process.argv[3]);
const frames = JSON.parse(readFileSync(0, "utf8"));
const thr = CONFIG.ear.closed_threshold;
const win = new SlidingWindow(CONFIG, thr), sc = new StressScorer(CONFIG);
const out = []; let next = Math.floor(frames[0].ts) + 1;
for (const f of frames) {
  while (f.ts >= next) {
    const st = win.stats(next), snap = sc.update(st, next);
    out.push({ t: next, perclos: st.perclos, blink: st.blink_rate, yawn: st.yawn_count, hand: st.hand_forehead_count,
               motion: st.trajectory_motion, score: snap ? snap.score : null, level: snap ? snap.level : null });
    next += 1;
  }
  win.add(f);
}
console.log(JSON.stringify({ config: CONFIG, ticks: out }));
"""


def scenario(det: bool, seed: int = 0) -> list[dict]:
    """12 fps, 600 s: normal, mengantuk, lalu menguap dan tangan ke dahi bertumpuk (lelah), pergi, kembali."""
    rng = random.Random(seed)
    frames, fps, t0 = [], 12, 1_700_000_000.0
    for i in range(600 * fps):
        t = i / fps
        present = not (420 <= t < 480)
        closed = (t % 3.7) < 0.15                       # kedip normal
        if 120 <= t < 300 and (t % 4) < 2.0:            # mengantuk: pejam 2 s tiap 4 s
            closed = True
        yawn = 180 <= t < 330 and (t % 14) < 2.2
        hand = 210 <= t < 420 and (t % 12) < 3.0
        wobble = 0.03 if 330 <= t < 420 else 0.004
        f = {"ts": round(t0 + t, 4), "user_present": present}
        if present:
            ear = (0.09 if closed else 0.30) + rng.uniform(-0.02, 0.02)
            f.update(ear_mean=round(ear, 4), ear_left=round(ear, 4), ear_right=round(ear, 4),
                     yawn=1.0 if yawn else 0.0, hand_to_forehead=hand,
                     nose_xy=[round(0.5 + rng.uniform(-wobble, wobble), 4), round(0.45 + rng.uniform(-wobble, wobble), 4)])
            if det:
                conf = 0.85 if closed else 0.1
                if rng.random() < 0.08:                 # sesekali YOLO tidak setuju dengan EAR
                    conf = 1 - conf
                f.update(det_available=True, eye_closed_yolo=round(conf, 3))
        frames.append(f)
    return frames


def python_ticks(frames: list[dict], cfg: dict) -> list[dict]:
    win, sc = SlidingWindow(cfg, cfg["ear"]["closed_threshold"]), StressScorer(cfg)
    out, nxt = [], int(frames[0]["ts"]) + 1
    for d in frames:
        while d["ts"] >= nxt:
            st = win.stats(nxt)
            snap = sc.update(st, nxt)
            out.append({"t": nxt, "perclos": st.perclos, "blink": st.blink_rate, "yawn": st.yawn_count,
                        "hand": st.hand_forehead_count, "motion": st.trajectory_motion,
                        "score": None if snap is None else snap.score, "level": None if snap is None else snap.level})
            nxt += 1
        win.add(FrameFeatures.from_dict(d))
    return out


def js_ticks(frames: list[dict], tmp_path: Path) -> dict:
    for name in ("analysis.js", "generated.js"):  # .mjs: Node memperlakukannya sebagai modul ES
        shutil.copy(ROOT / "web/js" / name, tmp_path / name.replace(".js", ".mjs"))
    runner = tmp_path / "runner.mjs"
    runner.write_text(RUNNER, encoding="utf-8")
    res = subprocess.run([NODE, str(runner), (tmp_path / "analysis.mjs").as_uri(), (tmp_path / "generated.mjs").as_uri()],
                         input=json.dumps(frames), capture_output=True, text=True, timeout=120, check=True)
    return json.loads(res.stdout)


def close(a, b, tol: float) -> bool:
    if a is None or b is None:
        return a is None and b is None
    return abs(a - b) <= tol


@pytest.mark.parametrize("det", [False, True], ids=["landmark", "fusi-yolo"])
def test_js_matches_python(det: bool, tmp_path: Path) -> None:
    cfg = load_config()
    frames = scenario(det)
    py = python_ticks(frames, cfg)
    js = js_ticks(frames, tmp_path)["ticks"]
    assert len(py) == len(js) == 599  # detik 1..599 dari rekaman 600 s
    bad = []
    for p, j in zip(py, js):
        for k, tol in (("perclos", 1e-9), ("blink", 1e-9), ("motion", 1e-9), ("score", 0.006)):  # Python membulatkan skor 2 desimal
            if not close(p[k], j[k], tol):
                bad.append((p["t"], k, p[k], j[k]))
        for k in ("yawn", "hand", "level"):
            if p[k] != j[k]:
                bad.append((p["t"], k, p[k], j[k]))
    assert not bad, f"{len(bad)} selisih, contoh: {bad[:5]}"
    levels = {p["level"] for p in py if p["level"]}
    assert {"rendah", "sedang", "tinggi"} <= levels, "skenario harus melewati ketiga level"


def test_generated_config_matches_yaml(tmp_path: Path) -> None:
    cfg = load_config()
    js_cfg = js_ticks(scenario(False)[:24], tmp_path)["config"]
    for section in ("ear", "window", "score", "calibration", "habit", "buddy", "pose"):
        if section not in js_cfg:
            continue
        for key, val in js_cfg[section].items():
            if key in cfg.get(section, {}):
                assert cfg[section][key] == val, f"{section}.{key}: config.yaml={cfg[section][key]} web={val}"
