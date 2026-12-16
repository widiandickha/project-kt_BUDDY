"""Time-based sliding window over FrameFeatures (spec 4.3 + 4.4).

Per window: PERCLOS (only closures >= ear.microsleep_ms count), blink rate (closures between
blink_min_ms and microsleep_ms), yawn count (>= yawn_min_sec, debounced),
and trajectory motion (std of the nose position). Closures >= ear.long_closure_ms are also counted
as long-closure events (D-038); PERCLOS keeps the microsleep_ms definition.
"""

from __future__ import annotations

import threading
from collections import deque
from dataclasses import dataclass
from typing import Any

import numpy as np

from src.core.events import FrameFeatures

ACTIVE = 0.5  # a YOLO/landmark signal in 0..1 counts as active above this


def eye_closed(f: FrameFeatures, ear_threshold: float, cfg: dict[str, Any]) -> bool | None:
    """Fused eye state (spec 4.3); None when neither source is available.

    Both available: w_ear * [ear < threshold] + w_yolo * conf_yolo >= ear.fusion_threshold.
    Only one: that source alone. With the spec weights (0.6/0.4) EAR decides when it is present.
    """
    ear_cfg = cfg["ear"]
    ear_sig = None if f.ear_mean is None else (1.0 if f.ear_mean < ear_threshold else 0.0)
    if f.det_available and ear_sig is not None:
        fused = float(ear_cfg["fusion_w_ear"]) * ear_sig + float(ear_cfg["fusion_w_yolo"]) * f.eye_closed_yolo
        return fused >= float(ear_cfg["fusion_threshold"])
    if ear_sig is not None:
        return ear_sig >= ACTIVE
    if f.det_available and f.user_present:
        return f.eye_closed_yolo > float(cfg["det"]["conf_eye"])
    return None


class EarBaseline:
    """Adaptive EAR threshold (D-039).

    The calibrated threshold assumes the gaze used during calibration (looking at the screen). Looking
    down at a keyboard or notes narrows the eye opening for minutes at a time, so EAR stays under a fixed
    threshold although the eyes are open. The open-eye level is therefore tracked as a high percentile of
    EAR over the last window_sec, and the threshold is scaled by it:

        thr_eff = clip(thr * baseline / open_ear, floor_ratio * thr, thr)

    The threshold is only lowered, never raised, and never below floor_ratio * thr, so a persistently
    drooping eye still counts. Real closures do not move a 75th percentile unless they fill more than
    a quarter of the window.
    """

    def __init__(self, cfg: dict[str, Any], ear_threshold: float, open_ear: float | None = None) -> None:
        a = cfg.get("ear_adaptive", {}) or {}
        self.enabled = bool(a.get("enabled", False))
        self.window = float(a.get("window_sec", 60))
        self.pct = float(a.get("percentile", 75))
        self.min_sec = float(a.get("min_sec", 10))
        self.floor = float(a.get("floor_ratio", 0.8))
        self.set_threshold(ear_threshold, open_ear if open_ear is not None else float(cfg["calibration"]["default_open_ear"]))
        self._buf: deque[tuple[float, float]] = deque()

    def set_threshold(self, ear_threshold: float, open_ear: float | None = None) -> None:
        """Use a new calibration."""
        self.thr = ear_threshold
        if open_ear is not None:
            self.open_ear = max(open_ear, ear_threshold + 1e-6)
        self.current = ear_threshold

    def update(self, f: FrameFeatures) -> float:
        """Add one frame and return the threshold to use for it."""
        if not self.enabled:
            return self.thr
        if f.user_present and f.ear_mean is not None:
            self._buf.append((f.ts, f.ear_mean))
        while self._buf and self._buf[0][0] < f.ts - self.window:
            self._buf.popleft()
        if not self._buf or self._buf[-1][0] - self._buf[0][0] < self.min_sec:
            self.current = self.thr
            return self.current
        base = float(np.percentile([e for _, e in self._buf], self.pct))
        self.current = min(self.thr, max(self.floor * self.thr, self.thr * base / self.open_ear))
        return self.current


@dataclass
class _Sample:
    ts: float
    present: bool
    closed: bool | None
    yawn: bool
    nose: tuple[float, float] | None


@dataclass
class WindowStats:
    """Indicators of the short window."""

    span_sec: float
    present_ratio: float
    perclos: float
    blink_rate: float | None
    yawn_count: int
    trajectory_motion: float
    eyes_closed_now: bool


def _runs(samples: list[_Sample], attr: str, end_ts: float) -> list[tuple[float, float]]:
    """(start, duration) of consecutive runs where attr is True; a run ends at the next sample."""
    runs: list[tuple[float, float]] = []
    start: float | None = None
    for i, s in enumerate(samples):
        on = bool(getattr(s, attr))
        if on and start is None:
            start = s.ts
        if not on and start is not None:
            runs.append((start, s.ts - start))
            start = None
        if i == len(samples) - 1 and start is not None:
            runs.append((start, max(end_ts, s.ts) - start))
    return runs


class SlidingWindow:
    """Thread-safe: the inference thread adds, the analysis tick reads."""

    def __init__(self, cfg: dict[str, Any], ear_threshold: float, open_ear: float | None = None) -> None:
        self.cfg = cfg
        self.span = float(cfg["window"]["short_sec"])
        self.ear_threshold = ear_threshold
        self.baseline = EarBaseline(cfg, ear_threshold, open_ear)
        ear = cfg["ear"]
        self.blink_min = float(ear["blink_min_ms"]) / 1000.0
        self.microsleep = float(ear["microsleep_ms"]) / 1000.0
        self.long_closure = float(ear.get("long_closure_ms", ear["microsleep_ms"])) / 1000.0
        self.yawn_min = float(cfg["window"]["yawn_min_sec"])
        self.yawn_debounce = float(cfg["window"]["yawn_debounce_sec"])
        self._samples: deque[_Sample] = deque()
        self._lock = threading.Lock()
        self._last_yawn_counted: float = float("-inf")
        self._counted_yawns: deque[float] = deque()
        self.total_yawns = 0          # monotonic counters, used to log events (FASE 7)
        self.total_long_closures = 0
        self._last_long_counted: float = float("-inf")

    def set_threshold(self, ear_threshold: float, open_ear: float | None = None) -> None:
        """Use a newly calibrated EAR threshold."""
        self.ear_threshold = ear_threshold
        self.baseline.set_threshold(ear_threshold, open_ear)

    def add(self, f: FrameFeatures) -> None:
        """Append one frame and drop samples older than the window."""
        s = _Sample(
            ts=f.ts,
            present=f.user_present,
            closed=eye_closed(f, self.baseline.update(f), self.cfg) if f.user_present else None,
            yawn=f.user_present and f.yawn > ACTIVE,
            nose=f.nose_xy if f.user_present else None,
        )
        with self._lock:
            self._samples.append(s)
            cutoff = f.ts - self.span
            while self._samples and self._samples[0].ts < cutoff:
                self._samples.popleft()

    def _update_yawns(self, samples: list[_Sample], now: float) -> int:
        """Count yawn episodes >= yawn_min_sec, at most one per yawn_debounce_sec; counts persist
        across ticks so an episode is never counted twice."""
        for start, dur in _runs(samples, "yawn", now):
            if dur >= self.yawn_min and start - self._last_yawn_counted >= self.yawn_debounce:
                self._last_yawn_counted = start
                self._counted_yawns.append(start)
                self.total_yawns += 1
        while self._counted_yawns and self._counted_yawns[0] < now - self.span:
            self._counted_yawns.popleft()
        return len(self._counted_yawns)

    def stats(self, now: float) -> WindowStats:
        """Compute the window indicators at time `now`."""
        with self._lock:
            samples = list(self._samples)
        if not samples:
            return WindowStats(0.0, 0.0, 0.0, None, 0, 0.0, False)
        span = max(1e-6, min(self.span, now - samples[0].ts))
        present = [s for s in samples if s.present]
        present_ratio = len(present) / len(samples)

        closed_runs = _runs([s for s in samples if s.closed is not None], "closed", now)
        for start, dur in closed_runs:
            if dur >= self.long_closure and start > self._last_long_counted:
                self._last_long_counted = start
                self.total_long_closures += 1
        perclos = sum(d for _, d in closed_runs if d >= self.microsleep) / span
        blinks = sum(1 for _, d in closed_runs if self.blink_min <= d < self.microsleep)
        min_span = float(self.cfg["score"]["min_window_sec"])
        blink_rate = blinks * 60.0 / span if span >= min_span and present_ratio > 0 else None

        noses = np.array([s.nose for s in present if s.nose is not None], dtype=np.float64)
        motion = float(noses.std(axis=0).mean()) if len(noses) >= 3 else 0.0
        return WindowStats(
            span_sec=span,
            present_ratio=present_ratio,
            perclos=min(1.0, perclos),
            blink_rate=blink_rate,
            yawn_count=self._update_yawns(samples, now),
            trajectory_motion=motion,
            eyes_closed_now=bool(samples[-1].closed),
        )
