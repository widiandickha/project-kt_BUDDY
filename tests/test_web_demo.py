"""End-to-end HTTP + evaluation compatibility tests for scripts/web_demo.py."""

from __future__ import annotations

import http.client
import json
import threading
from http.server import ThreadingHTTPServer
from pathlib import Path
from typing import Any

import cv2
import numpy as np

from scripts.web_demo import SessionManager, make_handler, run_batch_analysis
from src.core.config import load_config
from src.detection.ear_calculator import LandmarkResult
from src.detection.pose_estimator import PoseResult


class _FakeEar:
    def __init__(self, _cfg: dict[str, Any]) -> None:
        self.closed = False

    def process(self, _frame: np.ndarray, _ts: float | None = None) -> LandmarkResult:
        return LandmarkResult(
            face_found=True,
            ear_left=0.28,
            ear_right=0.28,
            ear_mean=0.28,
            mar=0.52,  # triggers yawn rule
            face_size_ratio=0.32,
            face_box=(120, 80, 320, 280),
            nose_xy=(0.5, 0.5),
        )

    def close(self) -> None:
        self.closed = True


class _FakeShared:
    def infer_shared(self, _frame: np.ndarray, **_kwargs: Any) -> tuple[None, PoseResult]:
        return None, PoseResult(person_found=True, shoulder_slouch=0.05, head_pitch_proxy=0.1)


def _req(port: int, path: str, method: str = "GET", body: bytes | None = None, headers: dict[str, str] | None = None) -> tuple[int, bytes]:
    conn = http.client.HTTPConnection("127.0.0.1", port, timeout=5)
    try:
        conn.request(method, path, body=body, headers=headers or {})
        resp = conn.getresponse()
        return resp.status, resp.read()
    finally:
        conn.close()


def test_web_demo_end_to_end_and_batch_analysis(tmp_path: Path, monkeypatch: Any) -> None:
    cfg = load_config()
    # Redirect evaluation report output to tmp_path so repo docs/eval isn't dirtied during test
    eval_out = tmp_path / "eval_reports"
    cfg["train"]["eval_dir"] = str(eval_out)
    monkeypatch.setattr("scripts.analyze_questionnaire.load_config", lambda: cfg)
    monkeypatch.setattr("scripts.eval_events.load_config", lambda: cfg)

    out_dir = tmp_path / "web_sessions"
    mgr = SessionManager(cfg, out_dir=out_dir, shared=_FakeShared(), ear_factory=_FakeEar, free_sec=5.0, work_min=1.0, checkin_min=0.5)
    server = ThreadingHTTPServer(("127.0.0.1", 0), make_handler(mgr))
    port = server.server_address[1]
    th = threading.Thread(target=server.serve_forever, daemon=True)
    th.start()

    try:
        st, html = _req(port, "/")
        assert st == 200 and b"Stress Buddy" in html

        st, png = _req(port, "/sprites/idle.png")
        assert st == 200 and png[:8] == b"\x89PNG\r\n\x1a\n"

        # Start session in normal 'app' mode + optional scenario test
        st, raw = _req(
            port,
            "/api/session/start",
            method="POST",
            body=json.dumps({"peserta": "p01", "mode": "scenario", "cahaya": "terang", "kacamata": "tidak", "skip_calibration": True, "consent": True}).encode(),
            headers={"Content-Type": "application/json"},
        )
        assert st == 200
        start_data = json.loads(raw)
        sid = start_data["session_id"]
        assert len(start_data["quests"]) == 6
        hdr_s = {"X-Session-Id": sid}

        ok, jpg = cv2.imencode(".jpg", np.zeros((360, 480, 3), dtype=np.uint8))
        assert ok

        # Simulate 25 seconds of frames using synthetic clock directly on session to fill 20s min_window_sec + stress_log
        sess = mgr.get(sid)
        assert sess is not None
        t0 = 1_700_000_000.0
        for sec in range(26):
            state = sess.process_frame(np.zeros((360, 480, 3), dtype=np.uint8), mgr.shared, now=t0 + sec)
        assert state["score"] is not None
        assert state["face_found"] is True

        # Also test actual HTTP POST /api/frame, click, demo_bubble, advice respond, rating, survey
        st, fr_raw = _req(port, "/api/frame", method="POST", body=jpg.tobytes(), headers={**hdr_s, "Content-Type": "image/jpeg"})
        assert st == 200 and json.loads(fr_raw)["face_found"] is True

        st, clk_raw = _req(port, "/api/buddy/click", method="POST", body=b"{}", headers=hdr_s)
        assert st == 200 and json.loads(clk_raw)["buddy"]["state"] == "happy"

        st, bub_raw = _req(port, "/api/buddy/demo_bubble", method="POST", body=b"{}", headers=hdr_s)
        assert st == 200 and json.loads(bub_raw)["buddy"]["bubble"] is not None

        st, _ = _req(
            port,
            "/api/advice/respond",
            method="POST",
            body=json.dumps({"response": "oke", "key": "sleepy"}).encode(),
            headers={**hdr_s, "Content-Type": "application/json"},
        )
        assert st == 200

        # Test interactive Quests and Dashboard endpoints
        st, q_raw = _req(
            port,
            "/api/quest/start",
            method="POST",
            body=json.dumps({"quest_id": "drink_water"}).encode(),
            headers={**hdr_s, "Content-Type": "application/json"},
        )
        assert st == 200 and json.loads(q_raw)["buddy"]["quest"]["id"] == "drink_water"

        st, qf_raw = _req(
            port,
            "/api/quest/finish",
            method="POST",
            body=json.dumps({"completed": True}).encode(),
            headers={**hdr_s, "Content-Type": "application/json"},
        )
        assert st == 200 and json.loads(qf_raw)["buddy"]["state"] == "celebrate"

        st, dash_raw = _req(port, "/api/dashboard", method="GET", headers=hdr_s)
        assert st == 200 and "summary" in json.loads(dash_raw)

        # Record 3 fatigue ratings across synthetic timestamps so Pearson/Spearman can run
        mgr.record_rating(sess, 2, now=t0 + 12)
        mgr.record_rating(sess, 3, now=t0 + 75)
        # Add another stress_log point at t0 + 70 with higher score
        from src.storage.repository import StressRow
        sess.repo.add_stress(StressRow(t0 + 70, sess.db_session_id, 55.0, "sedang", 0.2, 12.0, 2, 0, True))
        sess.repo.add_stress(StressRow(t0 + 135, sess.db_session_id, 72.0, "tinggi", 0.35, 10.0, 3, 1, True))

        mgr.record_survey(
            sess,
            {
                "gangguan": 2,
                "kejelasan_saran": 5,
                "kelucuan": 5,
                "kepercayaan_saran": 4,
                "ingin_memakai_lagi": 4,
                "skor_lelah": 4,
                "catatan": "Sangat membantu!",
            },
            now=t0 + 140,
        )

        assert (out_dir / "sesi" / "p01_features.jsonl").stat().st_size > 0
        assert (out_dir / "sesi" / "p01_labels.csv").exists()
        assert (out_dir / "likert.csv").exists()
        assert (out_dir / "ratings.csv").exists()
        assert (out_dir / "notes.csv").exists()

        # Verify seamless compatibility with eval_events.py + analyze_questionnaire.py!
        rc = run_batch_analysis(out_dir, window_min=1.0)
        assert rc == 0
        assert (eval_out / "ux.md").exists()
        assert (eval_out / "stress_correlation.md").exists()
        assert (eval_out / "events.md").exists()
    finally:
        server.shutdown()
        server.server_close()
