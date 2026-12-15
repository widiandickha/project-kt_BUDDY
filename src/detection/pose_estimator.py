"""yolov8n-pose (pretrained, no retraining) -> shoulder slouch, head pitch, nose position (spec 4.1).

The hand-to-forehead rule was removed on 15 Dec 2026: it matched 0 of 6 scripted gestures.

COCO keypoints used: 0 nose, 5/6 shoulders.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

import numpy as np

from src.core.config import resolve_path
from src.core.device import select_device

NOSE, L_SH, R_SH = 0, 5, 6
MIN_SHOULDER_PX = 1.0


@dataclass
class PoseResult:
    """Pose measurements of the main person in one frame."""

    person_found: bool
    keypoints: np.ndarray | None = None  # (17, 3) x, y, conf in pixels
    shoulder_slouch: float | None = None
    head_pitch_proxy: float | None = None
    nose_xy: tuple[float, float] | None = None


def analyze_keypoints(kpts: np.ndarray, width: int, height: int, min_conf: float) -> PoseResult:
    """Pure geometry on one person's keypoints.

    * shoulder_slouch: (mean shoulder_y - nose_y) / shoulder width; smaller = head lower (D-018).
    * head_pitch_proxy: (nose_y - mean shoulder_y) / frame height.
    """
    ok = kpts[:, 2] >= min_conf
    res = PoseResult(person_found=True, keypoints=kpts)
    if ok[NOSE]:
        res.nose_xy = (float(kpts[NOSE, 0] / width), float(kpts[NOSE, 1] / height))
    if not (ok[NOSE] and ok[L_SH] and ok[R_SH]):
        return res
    sh_w = float(np.linalg.norm(kpts[L_SH, :2] - kpts[R_SH, :2]))
    if sh_w < MIN_SHOULDER_PX:
        return res
    sh_y = float((kpts[L_SH, 1] + kpts[R_SH, 1]) / 2.0)
    nose_y = float(kpts[NOSE, 1])
    res.shoulder_slouch = (sh_y - nose_y) / sh_w
    res.head_pitch_proxy = (nose_y - sh_y) / height
    return res


class PoseEstimator:
    """Runs yolov8n-pose and keeps the largest person."""

    def __init__(self, cfg: dict[str, Any], device: str | None = None) -> None:
        from ultralytics import YOLO
        from ultralytics.utils.downloads import attempt_download_asset

        pose = cfg["pose"]
        self.model = YOLO(str(attempt_download_asset(str(resolve_path(pose["model"])))))
        self.min_conf = float(pose["min_kp_conf"])
        self.imgsz = int(cfg["inference"]["imgsz"])
        self.device = select_device(device or cfg["inference"]["device"]).device

    def process(self, frame_bgr: np.ndarray) -> PoseResult:
        """Analyze one frame."""
        h, w = frame_bgr.shape[:2]
        res = self.model.predict(frame_bgr, imgsz=self.imgsz, device=self.device, verbose=False)[0]
        if res.keypoints is None or res.boxes is None or len(res.boxes) == 0:
            return PoseResult(person_found=False)
        boxes = res.boxes.xyxy.cpu().numpy()
        areas = (boxes[:, 2] - boxes[:, 0]) * (boxes[:, 3] - boxes[:, 1])
        i = int(np.argmax(areas))
        xy = res.keypoints.xy[i].cpu().numpy()
        conf = res.keypoints.conf[i].cpu().numpy() if res.keypoints.conf is not None else np.ones(len(xy))
        kpts = np.concatenate([xy, conf[:, None]], axis=1).astype(np.float32)
        return analyze_keypoints(kpts, w, h, self.min_conf)
