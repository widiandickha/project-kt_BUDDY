"""Pratinjau kamera untuk perekam uji peserta, meniru jendela "Kamera & Deteksi" aplikasi (D-032).

Kotak wajah/mata/mulut (landmark), kotak detektor YOLO dengan kelas dan confidence, lencana
"LIVE - tidak disimpan", dan panel status di kanan. Teks status memakai fungsi yang sama dengan
aplikasi (src.ui.preview_window.indicators). Ditambah baris "Posisi" untuk mengecek wajah masuk frame.
Hanya tampilan di layar: tidak ada gambar yang ditulis ke disk.
"""

from __future__ import annotations

import time
from types import SimpleNamespace
from typing import Any, Callable

import cv2
import numpy as np

from src.ui import theme
from src.ui.preview_window import CLASS_COLORS, LANDMARK_COLOR, indicators

FACE_MIN, FACE_MAX = 0.12, 0.55  # lebar wajah / lebar frame
EDGE = 0.03                       # jarak minimum kotak wajah ke tepi frame (fraksi)
PANEL_W = 270
BG = (16, 18, 20)
FONT = cv2.FONT_HERSHEY_SIMPLEX


def bgr(hex_color: str) -> tuple[int, int, int]:
    h = hex_color.lstrip("#")
    r, g, b = int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)
    return (b, g, r)


OK_C, WARN_C, BAD_C = bgr("#15803D"), bgr("#B45309"), bgr("#B91C1C")


def framing_status(lm, width: int, height: int) -> tuple[str, tuple[int, int, int], bool]:
    """(pesan, warna, siap) dari hasil landmark satu frame."""
    if lm is None or not getattr(lm, "face_found", False):
        return "wajah tidak terlihat", BAD_C, False
    size = lm.face_size_ratio or 0.0
    if size < FACE_MIN:
        return "terlalu jauh, mendekat", WARN_C, False
    if size > FACE_MAX:
        return "terlalu dekat, mundur", WARN_C, False
    if lm.face_box is not None:
        x1, y1, x2, y2 = lm.face_box
        mx, my = width * EDGE, height * EDGE
        if x1 < mx or y1 < my or x2 > width - mx or y2 > height - my:
            return "terpotong, geser ke tengah", WARN_C, False
    return "baik", OK_C, True


def _ascii(text: str) -> str:
    return text.replace("–", "-").replace("…", "...").replace("·", "-")


def _dashed_rect(img, xyxy, color, thickness: int = 1, dash: int = 7) -> None:
    x1, y1, x2, y2 = map(int, xyxy)
    for (a, b) in (((x1, y1), (x2, y1)), ((x2, y1), (x2, y2)), ((x2, y2), (x1, y2)), ((x1, y2), (x1, y1))):
        length = int(np.hypot(b[0] - a[0], b[1] - a[1]))
        for s in range(0, length, dash * 2):
            e = min(s + dash, length)
            p = (int(a[0] + (b[0] - a[0]) * s / max(length, 1)), int(a[1] + (b[1] - a[1]) * s / max(length, 1)))
            q = (int(a[0] + (b[0] - a[0]) * e / max(length, 1)), int(a[1] + (b[1] - a[1]) * e / max(length, 1)))
            cv2.line(img, p, q, color, thickness, cv2.LINE_AA)


def _tag(img, x: int, y: int, text: str, color) -> None:
    (tw, th), _ = cv2.getTextSize(text, FONT, 0.45, 1)
    y0 = max(0, y - th - 10)
    cv2.rectangle(img, (x, y0), (x + tw + 10, y0 + th + 8), color, -1)
    cv2.putText(img, text, (x + 5, y0 + th + 4), FONT, 0.45, (255, 255, 255), 1, cv2.LINE_AA)


class Pratinjau:
    """Gambar satu tampilan: video dengan overlay + panel status. Panggil tick() tiap frame untuk FPS."""

    def __init__(self, cfg: dict[str, Any]) -> None:
        self.cfg = cfg
        self.fps = 0.0
        self._last: float | None = None

    def tick(self) -> None:
        now = time.monotonic()
        if self._last is not None and now > self._last:
            inst = 1.0 / (now - self._last)
            self.fps = inst if self.fps == 0 else 0.9 * self.fps + 0.1 * inst
        self._last = now

    def render(self, frame: np.ndarray, features, lm, faces, calibration, lines: list[str] | None = None,
               highlight: bool = False) -> tuple[np.ndarray, bool]:
        """Kembalikan (gambar, posisi_baik). `frame` sudah dicerminkan seperti yang dilihat peserta."""
        h, w = frame.shape[:2]
        video = frame.copy()
        if lm is not None and lm.face_found:
            if lm.face_box:
                _dashed_rect(video, lm.face_box, bgr(LANDMARK_COLOR), 2)
                _tag(video, lm.face_box[0], lm.face_box[1], "wajah", bgr(LANDMARK_COLOR))
            for b in (lm.eye_box, lm.mouth_box):
                if b:
                    _dashed_rect(video, b, bgr(LANDMARK_COLOR), 1)
        if faces is not None:
            for d in faces.boxes:
                c = bgr(CLASS_COLORS.get(d.cls_name, "#FFFFFF"))
                x1, y1, x2, y2 = map(int, d.xyxy)
                cv2.rectangle(video, (x1, y1), (x2, y2), c, 2, cv2.LINE_AA)
                _tag(video, x1, y1, f"{d.cls_name} {d.conf:.2f}", c)
        # lencana privasi, sama seperti aplikasi
        bx = w - 200
        overlay = video.copy()
        cv2.rectangle(overlay, (bx, 10), (w - 10, 36), (13, 14, 15), -1)
        video = cv2.addWeighted(overlay, 0.7, video, 0.3, 0)
        cv2.circle(video, (bx + 13, 23), 5, bgr("#EF4444"), -1, cv2.LINE_AA)
        cv2.putText(video, "LIVE - tidak disimpan", (bx + 24, 28), FONT, 0.45, (255, 255, 255), 1, cv2.LINE_AA)

        # panel status kanan
        panel = np.full((h, PANEL_W, 3), BG, np.uint8)
        pos_text, pos_color, good = framing_status(lm, w, h)
        ind = indicators(SimpleNamespace(features=features, fps=self.fps), calibration, self.cfg, None)
        rows = [("Posisi", pos_text, pos_color),
                ("Wajah", *ind["wajah"]), ("Mata", *ind["mata"]), ("Menguap", *ind["menguap"]),
                ("FPS", *ind["fps"])]
        if features.ear_mean is not None:
            rows.insert(3, ("EAR", f"{features.ear_mean:.3f} (ambang {calibration.ear_threshold:.3f})", (200, 200, 200)))
        cv2.putText(panel, "Kamera & Deteksi", (14, 30), FONT, 0.6, (240, 240, 240), 1, cv2.LINE_AA)
        y = 52
        for name, text, color in rows:
            if color in (theme.TEXT, theme.TEXT_2):  # teks tema untuk latar terang; di panel gelap pakai abu terang
                color = (200, 200, 200)
            col = bgr(color) if isinstance(color, str) else color
            cv2.rectangle(panel, (10, y), (PANEL_W - 10, y + 46), (32, 34, 37), -1)
            cv2.rectangle(panel, (10, y), (15, y + 46), col, -1)
            cv2.putText(panel, name, (24, y + 18), FONT, 0.42, (170, 170, 170), 1, cv2.LINE_AA)
            cv2.putText(panel, _ascii(text), (24, y + 38), FONT, 0.5,
                        (235, 235, 235) if col == (200, 200, 200) else col, 1, cv2.LINE_AA)
            y += 54

        out = np.hstack([video, panel])
        if lines:
            bar = np.full((30 * len(lines) + 12, out.shape[1], 3), (28, 26, 24), np.uint8)
            for i, line in enumerate(lines):
                color = (0, 200, 255) if (highlight and i == 0) else (240, 240, 240)
                cv2.putText(bar, line, (14, 30 + 30 * i), FONT, 0.65, color, 2 if i == 0 else 1, cv2.LINE_AA)
            out = np.vstack([bar, out])
        return out, good


def scaled(img: np.ndarray, factor: float) -> np.ndarray:
    if factor == 1.0:
        return img
    h, w = img.shape[:2]
    return cv2.resize(img, (int(w * factor), int(h * factor)), interpolation=cv2.INTER_AREA)


def framing_check(cap, process: Callable[[np.ndarray, float], tuple], view: Pratinjau, calibration, win: str,
                  title: str, hold_sec: float = 1.0) -> bool:
    """Pratinjau sampai posisi wajah baik selama `hold_sec` detik, lalu operator menekan Enter/Spasi.

    `process(frame, now)` mengembalikan (features, landmark, faces). Frame di sini tidak direkam.
    q/Esc = batal (False).
    """
    good_since: float | None = None
    min_dt = 1.0 / float(view.cfg["inference"]["target_fps"])  # sama dengan batas aplikasi, supaya CPU tidak terbuang
    while True:
        t0 = time.monotonic()
        ok, frame = cap.read()
        if not ok:
            if cv2.waitKey(30) & 0xFF in (ord("q"), 27):
                return False
            continue
        frame = cv2.flip(frame, 1)
        view.tick()
        f, lm, faces = process(frame, time.time())
        now = time.monotonic()
        _, _, good = framing_status(lm, frame.shape[1], frame.shape[0])
        good_since = (good_since or now) if good else None
        ready = good_since is not None and now - good_since >= hold_sec
        hint = "Posisi baik - tekan ENTER untuk mulai" if ready else "Atur posisi sampai 'Posisi' HIJAU"
        img, _ = view.render(frame, f, lm, faces, calibration, [title, hint + "   (q = batal)"], highlight=ready)
        cv2.imshow(win, img)
        key = cv2.waitKey(max(1, int((min_dt - (time.monotonic() - t0)) * 1000))) & 0xFF
        if key in (ord("q"), 27):
            return False
        if ready and key in (13, 10, 32):
            return True
