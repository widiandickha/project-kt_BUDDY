#!/usr/bin/env python3
"""Build the assets of the web demo (web/) from the desktop app's own sources.

    python scripts/export_web.py            # config + advice bank + sprites + models
    python scripts/export_web.py --no-models

Writes:
    web/js/generated.js         config.yaml (score/ear/window/...) + advice bank as JS constants
    web/assets/cat/*.png        Buddy sprites
    web/models/face.onnx        models/best.pt exported at inference.imgsz (needs `pip install onnx onnxslim`)
    web/models/pose.onnx        models/yolov8n-pose.pt at 320 px (lighter for the browser)
    web/models/face_landmarker.task

The browser code (web/js/analysis.js) ports the Python rules one to one, so the thresholds,
weights and advice texts always come from the same files as the desktop app.
"""

from __future__ import annotations

import argparse
import json
import shutil
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

import yaml  # noqa: E402

from src.core.config import load_config, resolve_path  # noqa: E402

WEB = ROOT / "web"
POSE_IMGSZ = 320
CONFIG_KEYS = ("det", "pose", "ear", "ear_adaptive", "landmark", "calibration", "window", "score", "habit", "buddy", "inference")


def write_generated(cfg: dict) -> Path:
    """config subset + advice bank -> web/js/generated.js."""
    advice = yaml.safe_load((ROOT / "src/buddy/assets/advice_id.yaml").read_text(encoding="utf-8"))
    sub = {k: cfg[k] for k in CONFIG_KEYS}
    sub["web"] = {"pose_imgsz": POSE_IMGSZ}
    out = WEB / "js" / "generated.js"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(
        "// Dibuat otomatis oleh scripts/export_web.py dari config.yaml dan advice_id.yaml. Jangan diedit manual.\n"
        f"export const CONFIG = {json.dumps(sub, ensure_ascii=False, indent=1)};\n"
        f"export const ADVICE = {json.dumps(advice, ensure_ascii=False, indent=1)};\n",
        encoding="utf-8",
    )
    return out


def copy_sprites() -> int:
    """Buddy sprites (preview sheet skipped) + an idle frame with closed eyes for blinking."""
    from PIL import Image, ImageDraw, ImageFilter

    src = ROOT / "src/buddy/assets/cat"
    dst = WEB / "assets" / "cat"
    dst.mkdir(parents=True, exist_ok=True)
    n = 0
    for p in src.glob("*.png"):
        if not p.name.startswith("_"):
            shutil.copy2(p, dst / p.name)
            n += 1
    # idle_blink.png: the closed "happy" eyes pasted onto the idle pose (same head position, 512 px canvas).
    idle = Image.open(src / "idle.png").convert("RGBA")
    happy = Image.open(src / "happy.png").convert("RGBA")
    mask = Image.new("L", idle.size, 0)
    draw = ImageDraw.Draw(mask)
    draw.ellipse((170, 138, 264, 240), fill=255)
    draw.ellipse((248, 138, 342, 240), fill=255)
    Image.composite(happy, idle, mask.filter(ImageFilter.GaussianBlur(3))).save(dst / "idle_blink.png", optimize=True)
    return n + 1


def export_models(cfg: dict) -> None:
    """ONNX exports of the face detector and the pose model + the MediaPipe landmarker."""
    from ultralytics import YOLO

    dst = WEB / "models"
    dst.mkdir(parents=True, exist_ok=True)
    jobs = (
        (resolve_path(cfg["det"]["model"]), int(cfg["inference"]["imgsz"]), "face.onnx"),
        (resolve_path(cfg["pose"]["model"]), POSE_IMGSZ, "pose.onnx"),
    )
    with tempfile.TemporaryDirectory() as tmp:
        for src, imgsz, name in jobs:
            work = Path(tmp) / src.name
            shutil.copy2(src, work)
            onnx = YOLO(str(work)).export(format="onnx", imgsz=imgsz, opset=12, simplify=True, dynamic=False)
            shutil.copy2(onnx, dst / name)
            print(f"{name}: {(dst / name).stat().st_size / 1e6:.1f} MB (imgsz {imgsz})")
    shutil.copy2(resolve_path(cfg["landmark"]["model"]), dst / "face_landmarker.task")


def main(argv: list[str] | None = None) -> int:
    """Entry point."""
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--no-models", action="store_true", help="lewati ekspor ONNX")
    args = ap.parse_args(argv)
    cfg = load_config()
    print("tulis", write_generated(cfg).relative_to(ROOT))
    print("sprite:", copy_sprites())
    if not args.no_models:
        export_models(cfg)
    return 0


if __name__ == "__main__":
    sys.exit(main())
