#!/usr/bin/env python3
"""Zero-install remote web version of Stress Buddy (FASE 7 & 8).

Runs the full Stress Buddy application (floating Virtual Buddy cat widget, interactive Quests,
speech bubbles, right-click menu, on-demand Camera Preview, Daily Dashboard, and Settings) in the
participant's browser over HTTPS (Cloudflare Tunnel) without installing anything locally.
All features and logs are recorded in the background for journal evaluation.

Usage:
    .venv\\Scripts\\python scripts/web_demo.py --tunnel
    .venv\\Scripts\\python scripts/web_demo.py --analyze
"""

from __future__ import annotations

import argparse
import csv
import json
import logging
import os
import re
import secrets
import shutil
import subprocess
import sys
import threading
import time
from dataclasses import asdict, dataclass, field
from datetime import date, datetime
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

import cv2  # noqa: E402
import numpy as np  # noqa: E402

from scripts.analyze_questionnaire import UX_ITEMS  # noqa: E402
from scripts.scenario_session import DEFAULT_SCRIPT, Step, script_labels, step_at  # noqa: E402
from src.analysis.calibration import Calibration, CalibrationSession  # noqa: E402
from src.analysis.engine import AnalysisEngine  # noqa: E402
from src.analysis.feature_extractor import FeatureExtractor  # noqa: E402
from src.analysis.replay import compact  # noqa: E402
from src.buddy.advice_engine import Advice, AdviceEngine  # noqa: E402
from src.buddy.buddy_state import BASE_STATES, BuddyState, BuddyStateMachine  # noqa: E402
from src.buddy.event_mapper import BuddyEventMapper  # noqa: E402
from src.buddy.quests import ADVICE_QUEST_MAP, QUESTS, quest_for_advice  # noqa: E402
from src.core.config import load_config, resolve_path  # noqa: E402
from src.storage import daily_summary as ds  # noqa: E402
from src.storage.db import Database  # noqa: E402
from src.storage.repository import Repository, StressRow  # noqa: E402

logger = logging.getLogger("web_demo")

UI_HTML_PATH = Path(__file__).resolve().parent / "web_demo_ui.html"
SPRITES_DIR = ROOT / "src" / "buddy" / "assets" / "cat"
SAFE_ID_RE = re.compile(r"[^a-zA-Z0-9_-]+")
REACTION_HOLD_SEC = 3.0
SESSION_TTL_SEC = 3600.0

SHORT_SCRIPT: tuple[Step, ...] = (
    Step(8, "Duduk normal, lihat layar, berkedip biasa"),
    Step(7, "MENGUAP sekarang (lebar, 2-3 detik)", "yawn"),
    Step(6, "Normal"),
    Step(6, "PEJAMKAN MATA 3 detik", "eye_closed_long"),
    Step(6, "Normal"),
    Step(8, "BICARA: ucapkan 1 kalimat biasa (bukan menguap)"),
    Step(7, "MENGUAP sekarang (2-3 detik)", "yawn"),
    Step(6, "Normal"),
    Step(6, "PEJAMKAN MATA 3 detik", "eye_closed_long"),
    Step(6, "Normal, selesai sebentar lagi"),
)


def sanitize_code(raw: str) -> str:
    """Safe participant code for filenames."""
    cleaned = SAFE_ID_RE.sub("", raw.strip().lower())[:24]
    return cleaned or f"p_{datetime.now():%m%d_%H%M%S}"


def append_csv(path: Path, header: list[str], row: list[Any], lock: threading.Lock) -> None:
    """Thread-safe CSV row append, writing header when creating the file."""
    with lock:
        path.parent.mkdir(parents=True, exist_ok=True)
        write_header = not path.exists() or path.stat().st_size == 0
        with path.open("a", newline="", encoding="utf-8") as fh:
            w = csv.writer(fh)
            if write_header:
                w.writerow(header)
            w.writerow(row)


def buddy_headline(t: ds.DailySummary | None) -> tuple[str, str]:
    """(cat sprite, headline sentence) for the dashboard hero card."""
    if t is None or t.work_minutes <= 0:
        return "idle", "Aku siap menemanimu bekerja di pojok layar! Klik kanan tubuhku untuk menu lengkap."
    if t.burnout_flag:
        return "worried", "Hari ini kamu tampak sangat kelelahan dan butuh istirahat lebih panjang."
    hs = t.health_score or 0.0
    avg = t.avg_stress or 0.0
    if hs >= 80 and avg < 35:
        return "celebrate", "Kerja bagus hari ini! Ritme fokus dan waktu istirahatmu sangat seimbang."
    if hs >= 65:
        return "happy", "Kondisi kerjamu hari ini cukup terjaga, tetap sisipkan jeda singkat ya."
    if avg >= 60 or t.longest_stretch_min >= 90:
        return "concerned", "Skor kelelahanmu cukup tinggi hari ini. Jangan lupa istirahatkan mata dan bahu."
    return "idle", "Terus jaga postur dan kedipan mata selama bekerja di depan layar."


class SharedDetectors:
    """Heavy YOLO pose (+ optional face) models shared across sessions; MediaPipe EAR is per-session."""

    def __init__(self, cfg: dict[str, Any]) -> None:
        from src.detection.pose_estimator import PoseEstimator

        self.cfg = cfg
        self.lock = threading.Lock()
        self.pose = PoseEstimator(cfg)
        self.face = None
        if resolve_path(cfg["det"]["model"]).exists():
            from src.detection.face_detector import FaceDetector

            self.face = FaceDetector(cfg)

    def infer_shared(self, frame_bgr: np.ndarray, run_pose: bool = True, run_face: bool = True) -> tuple[Any | None, Any | None]:
        """Run optional face YOLO + pose estimator thread-safely on every frame."""
        with self.lock:
            faces = self.face.predict(frame_bgr) if (self.face is not None and run_face) else None
            pose = self.pose.process(frame_bgr) if run_pose else None
        return faces, pose


@dataclass
class WebSession:
    """Per-participant live app session."""

    session_id: str
    peserta: str
    mode: str
    cahaya: str
    kacamata: str
    cfg: dict[str, Any]
    out_dir: Path
    ear_calc: Any
    cal_session: CalibrationSession | None
    extractor: FeatureExtractor
    engine: AnalysisEngine
    mapper: BuddyEventMapper
    state_machine: BuddyStateMachine
    advice_engine: AdviceEngine
    db: Database
    repo: Repository
    db_session_id: int
    script: tuple[Step, ...] = SHORT_SCRIPT
    free_sec: float = 60.0
    work_sec: float = 1800.0
    checkin_every_sec: float = 600.0
    phase: str = "app"  # 'calibration' | 'app' | 'scenario' | 'survey'
    phase_started: float = field(default_factory=time.time)
    last_seen: float = field(default_factory=time.time)
    last_tick: float = 0.0
    last_db_log: float = 0.0
    scenario_anchor: float | None = None
    feat_fh: Any | None = None
    active_bubble: Advice | None = None
    bubble_expires: float = 0.0
    reaction_until: float = 0.0
    active_quest_id: str | None = None
    quest_ends_at: float = 0.0
    paused_until: float = 0.0
    next_checkin_at: float = 0.0
    checkin_pending: bool = False
    fps: float = 0.0
    _prev_frame_ts: float = 0.0
    _frame_idx: int = 0
    _last_faces: Any | None = None
    _last_pose: Any | None = None
    _last_banner: tuple[str, str, float, bool, bool] = ("", "", 0.0, False, False)
    _logged_yawns: int = 0
    _score_history: list[dict[str, Any]] = field(default_factory=list)
    lock: threading.Lock = field(default_factory=threading.Lock)
    closed: bool = False

    def start_phase(self, phase: str, now: float) -> None:
        """Transition phase and prepare background feature logging."""
        self.phase = phase
        self.phase_started = now
        sesi_dir = self.out_dir / "sesi"
        sesi_dir.mkdir(parents=True, exist_ok=True)
        if phase == "scenario":
            label_path = sesi_dir / f"{self.peserta}_labels.csv"
            with label_path.open("w", newline="", encoding="utf-8") as fh:
                w = csv.writer(fh)
                w.writerow(["type", "start_sec"])
                w.writerows(script_labels(self.script))
            self._close_features_file()
            self.feat_fh = (sesi_dir / f"{self.peserta}_features.jsonl").open("w", encoding="utf-8")
            self.scenario_anchor = None
        elif phase == "app":
            if self.feat_fh is None:
                self.feat_fh = (sesi_dir / f"{self.peserta}_features.jsonl").open("a", encoding="utf-8")
            self.next_checkin_at = now + self.checkin_every_sec

    def _close_features_file(self) -> None:
        if self.feat_fh is not None:
            self.feat_fh.close()
            self.feat_fh = None

    def close(self) -> None:
        """Release file handles, MediaPipe tracker, and SQLite connection."""
        with self.lock:
            if self.closed:
                return
            self.closed = True
            self._close_features_file()
            try:
                self.repo.end_session(self.db_session_id)
                ds.aggregate(self.repo, date.today(), self.cfg)
                self.repo.flush()
                self.db.close()
            except Exception:
                pass
            if self.ear_calc is not None:
                try:
                    self.ear_calc.close()
                except Exception:
                    pass

    def _show_bubble(self, adv: Advice, now: float) -> None:
        self.active_bubble = adv
        self.bubble_expires = now + float(self.cfg["buddy"]["bubble_sec"])
        self.repo.add_advice(adv.ts, adv.key, adv.expression)

    def _apply_buddy_events(self, events: list[Any], now: float) -> None:
        for ev in events:
            if self.active_quest_id is None:
                tr = self.state_machine.handle(ev.kind)
                if tr is not None and self.state_machine.state not in BASE_STATES:
                    self.reaction_until = now + REACTION_HOLD_SEC
            if ev.message_key and self.active_quest_id is None:
                adv = self.advice_engine.request(ev.message_key, now)
                if adv is not None:
                    self._show_bubble(adv, now)

    def start_quest(self, quest_id: str, now: float | None = None) -> dict[str, Any]:
        """Start one of the 6 interactive Quests from src/buddy/quests.py."""
        now = now if now is not None else time.time()
        q = QUESTS.get(quest_id)
        if q is None:
            raise ValueError(f"Quest tidak dikenal: {quest_id}")
        self.active_quest_id = q.id
        self.quest_ends_at = now + q.duration_sec
        self.active_bubble = None
        try:
            self.state_machine.state = BuddyState(q.active_expression)
        except ValueError:
            pass
        self.repo.add_event(now, self.db_session_id, f"quest_start:{q.id}", 1, {"title": q.title})
        return self.snapshot_dict()

    def finish_quest(self, completed: bool, now: float | None = None) -> dict[str, Any]:
        """Complete or cancel the active Quest."""
        now = now if now is not None else time.time()
        qid = self.active_quest_id
        self.active_quest_id = None
        self.quest_ends_at = 0.0
        if completed and qid in QUESTS:
            q = QUESTS[qid]
            self.state_machine.state = BuddyState.CELEBRATE
            self.reaction_until = now + 4.0
            self.active_bubble = Advice("good_break", q.done_text, "celebrate", 1, "lembut", now)
            self.bubble_expires = now + 8.0
            self.repo.add_event(now, self.db_session_id, "good_break", 1, {"quest": qid})
        else:
            self.state_machine.state = self.state_machine.base
        return self.snapshot_dict()

    def process_frame(self, frame_bgr: np.ndarray, shared: SharedDetectors, now: float | None = None) -> dict[str, Any]:
        """Process one flipped BGR frame and return JSON UI state."""
        with self.lock:
            now = now if now is not None else time.time()
            self.last_seen = now
            if self._prev_frame_ts > 0 and now > self._prev_frame_ts:
                inst = 1.0 / (now - self._prev_frame_ts)
                self.fps = inst if self.fps == 0.0 else 0.85 * self.fps + 0.15 * inst
            self._prev_frame_ts = now

            if now < self.paused_until:
                return self.snapshot_dict()

            self._frame_idx += 1
            lm = self.ear_calc.process(frame_bgr, time.monotonic()) if self.ear_calc is not None else None
            faces, pose = shared.infer_shared(frame_bgr, run_pose=True, run_face=True)
            self._last_faces, self._last_pose = faces, pose
            feat = self.extractor.extract(now, lm, faces, pose)
            # Fuse YOLO yawn with MediaPipe MAR rule so dim webcam lighting never drops yawns
            if lm is not None and lm.face_found:
                feat.yawn = max(feat.yawn, self.extractor._yawn_rule(lm))

            if self.active_quest_id is not None and now >= self.quest_ends_at:
                self.finish_quest(completed=True, now=now)

            if self.active_bubble is not None and now >= self.bubble_expires:
                if self.active_bubble.key in self.advice_engine.bank:
                    self.advice_engine.respond(self.active_bubble.key, "diabaikan", now)
                    self.repo.set_advice_response(self.active_bubble.ts, self.active_bubble.key, "diabaikan")
                self.active_bubble = None
            if self.reaction_until and now >= self.reaction_until and self.active_quest_id is None:
                self.state_machine.animation_finished(self.state_machine.state.value)
                self.reaction_until = 0.0

            instruction = ""
            phase_label = ""
            progress = 0.0
            highlight = False
            can_finish_early = True

            if self.phase == "calibration" and self.cal_session is not None:
                self.cal_session.add(feat)
                sub = self.cal_session.phase(now)
                progress = self.cal_session.progress(now)
                phase_label = "Kalibrasi Personal (20 detik)"
                if sub == "open":
                    instruction = "Duduk tegak menghadap layar, mata terbuka normal..."
                elif sub == "closed":
                    instruction = "Sekarang PEJAMKAN MATA selama 5 detik..."
                    highlight = True
                else:
                    cal = self.cal_session.result()
                    if cal is not None and (cal.open_ear - cal.closed_ear) >= 0.04:
                        cal.ear_threshold = float(np.clip(cal.ear_threshold, 0.16, 0.25))
                        self.extractor.set_calibration(cal)
                        self.engine.set_calibration(cal)
                        self.repo.set_calibration(cal.to_rows())
                    self.start_phase("scenario" if self.mode == "scenario" else "app", now)

            if self.phase == "scenario":
                if self.scenario_anchor is None:
                    self.scenario_anchor = now
                    feat.ts = now
                elapsed = now - self.scenario_anchor
                total = sum(s.duration for s in self.script)
                step, left = step_at(self.script, elapsed)
                if step is None:
                    self.start_phase("app", now)
                else:
                    if self.feat_fh is not None:
                        self.feat_fh.write(json.dumps(compact(feat.to_dict()), separators=(",", ":")) + "\n")
                    phase_label = "Uji Skenario Terpandu"
                    instruction = f"{step.text} ({left:0.0f} dtk)"
                    highlight = step.event is not None
                    progress = elapsed / max(total, 1.0)

            if self.phase == "app":
                if self.feat_fh is not None:
                    self.feat_fh.write(json.dumps(compact(feat.to_dict()), separators=(",", ":")) + "\n")
                if self.next_checkin_at and now >= self.next_checkin_at:
                    self.checkin_pending = True
                    self.next_checkin_at = now + self.checkin_every_sec

            if self.phase in ("app", "scenario", "free", "work", "survey"):
                self.engine.add(feat)
                if now - self.last_tick >= 1.0:
                    self.last_tick = now
                    res = self.engine.tick(now)
                    b_events = []
                    for p in res.presence:
                        self.repo.add_event(now, self.db_session_id, p.kind, 1, {"away_sec": round(p.away_sec, 1)})
                        b_events.extend(self.mapper.on_presence(p))
                    for a in res.alerts:
                        self.repo.add_event(now, self.db_session_id, a.kind, 1 if a.positive else 2, a.detail)
                        b_events.extend(self.mapper.on_habit(a))
                    if res.snapshot is not None:
                        b_events.extend(self.mapper.on_snapshot(res.snapshot))
                        self._score_history.append(
                            {"t": datetime.fromtimestamp(now).strftime("%H:%M:%S"), "score": round(res.snapshot.score, 1), "level": res.snapshot.level}
                        )
                        if len(self._score_history) > 120:
                            self._score_history = self._score_history[-120:]
                    win = self.engine.window
                    for _ in range(win.total_yawns - self._logged_yawns):
                        self.repo.add_event(now, self.db_session_id, "yawn", 1, {})
                    self._logged_yawns = win.total_yawns
                    b_events.extend(self.mapper.tick(now))
                    self._apply_buddy_events(b_events, now)

                    log_every = float(self.cfg["storage"]["log_every_sec"])
                    if now - self.last_db_log >= log_every:
                        self.last_db_log = now
                        snap = res.snapshot
                        st = res.stats
                        self.repo.add_stress(
                            StressRow(
                                ts=now,
                                session_id=self.db_session_id,
                                score=None if snap is None else snap.score,
                                level=None if snap is None else snap.level,
                                perclos=round(st.perclos, 4),
                                blink_rate=None if st.blink_rate is None else round(st.blink_rate, 2),
                                yawn_count=st.yawn_count,
                                hand_count=0,  # kolom lama; tangan ke dahi sudah dihapus
                                user_present=not self.engine.habits.away and st.present_ratio > 0,
                            )
                        )

            self._last_banner = (phase_label, instruction, progress, highlight, can_finish_early)
            return self.snapshot_dict(feat, lm)

    def snapshot_dict(self, feat: Any | None = None, lm: Any | None = None) -> dict[str, Any]:
        phase_label, instruction, progress, highlight, can_finish_early = self._last_banner
        snap = self.engine.last_snapshot
        stats = self.engine.window.stats(self.last_seen)
        now = time.time()
        bub = None
        if self.active_bubble is not None:
            q = quest_for_advice(self.active_bubble.key)
            bub = {
                "key": self.active_bubble.key,
                "text": self.active_bubble.text,
                "tone": self.active_bubble.tone,
                "quest": None if q is None else {"id": q.id, "label": q.button_label},
            }
        quest_info = None
        if self.active_quest_id and self.active_quest_id in QUESTS:
            q = QUESTS[self.active_quest_id]
            rem = max(0, int(round(self.quest_ends_at - now)))
            quest_info = {
                "id": q.id,
                "title": q.title,
                "icon": q.icon,
                "hint": q.active_hint,
                "remaining_sec": rem,
                "total_sec": q.duration_sec,
            }
        from src.analysis.sliding_window import eye_closed

        eyes_closed = bool(eye_closed(feat, self.engine.calibration.ear_threshold, self.cfg)) if (feat and feat.user_present) else False
        bad_posture = False
        cal_slouch = self.engine.calibration.shoulder_slouch
        if feat and feat.shoulder_slouch is not None and cal_slouch:
            bad_posture = feat.shoulder_slouch < cal_slouch * (1.0 - float(self.cfg["habit"]["slouch_drop"]))
        too_close = False
        cal_face = self.engine.calibration.face_size_ratio
        if feat and feat.face_size_ratio is not None and cal_face:
            too_close = feat.face_size_ratio > cal_face * float(self.cfg["habit"]["too_close_ratio"])

        return {
            "phase": self.phase,
            "phase_label": phase_label,
            "instruction": instruction,
            "phase_progress": round(progress, 4),
            "highlight_action": highlight,
            "can_finish_early": can_finish_early,
            "checkin_due": self.checkin_pending,
            "paused": now < self.paused_until,
            "muted": self.advice_engine.muted(now),
            "fps": round(self.fps, 1),
            "face_found": bool(lm and lm.face_found),
            "face_box": list(lm.face_box) if (lm and lm.face_box) else None,
            "eye_box": list(lm.eye_box) if (lm and lm.eye_box) else None,
            "mouth_box": list(lm.mouth_box) if (lm and lm.mouth_box) else None,
            "eyes_closed": eyes_closed,
            "bad_posture": bad_posture,
            "too_close": too_close,
            "ear": round(feat.ear_mean, 3) if (feat and feat.ear_mean is not None) else None,
            "mar": round(feat.mar, 3) if (feat and feat.mar is not None) else None,
            "yawn": round(feat.yawn, 2) if feat else 0.0,
            "slouch": round(feat.shoulder_slouch, 3) if (feat and feat.shoulder_slouch is not None) else None,
            "score": round(snap.score, 1) if snap is not None else None,
            "level": snap.level if snap is not None else None,
            "perclos": round(stats.perclos, 3),
            "blink_rate": round(stats.blink_rate, 1) if stats.blink_rate is not None else None,
            "yawn_count": stats.yawn_count,
            "buddy": {
                "state": self.state_machine.state.value,
                "bubble": bub,
                "quest": quest_info,
            },
        }

    def dashboard_dict(self) -> dict[str, Any]:
        """Compute live DailySummary + insights + recent timeline for the Dashboard view."""
        with self.lock:
            today = date.today()
            summary = ds.aggregate(self.repo, today, self.cfg)
            hist = ds.last_days(self.repo, today, self.cfg, days=7)
            sprite, headline = buddy_headline(summary)
            return {
                "summary": asdict(summary),
                "hero_sprite": sprite,
                "hero_headline": headline,
                "insights": ds.insights(summary, hist),
                "timeline": self._score_history[-60:],
            }


class SessionManager:
    """Creates, stores, and persists remote participant sessions."""

    def __init__(
        self,
        cfg: dict[str, Any],
        out_dir: Path,
        shared: SharedDetectors | None = None,
        ear_factory: Any | None = None,
        script: tuple[Step, ...] = SHORT_SCRIPT,
        free_sec: float = 60.0,
        work_min: float = 30.0,
        checkin_min: float = 10.0,
    ) -> None:
        self.cfg = cfg
        self.out_dir = out_dir
        self.out_dir.mkdir(parents=True, exist_ok=True)
        self.shared = shared if shared is not None else SharedDetectors(cfg)
        self.ear_factory = ear_factory
        self.script = script
        self.free_sec = free_sec
        self.work_sec = work_min * 60.0
        self.checkin_every_sec = checkin_min * 60.0
        self.sessions: dict[str, WebSession] = {}
        self.lock = threading.Lock()
        self.csv_lock = threading.Lock()

    def _new_ear(self) -> Any:
        if self.ear_factory is not None:
            return self.ear_factory(self.cfg)
        from src.detection.ear_calculator import EarCalculator

        return EarCalculator(self.cfg)

    def create(self, payload: dict[str, Any]) -> WebSession:
        if not payload.get("consent"):
            raise ValueError("Persetujuan partisipan wajib dicentang.")
        self.cleanup_expired()
        peserta = sanitize_code(str(payload.get("peserta") or ""))
        raw_mode = str(payload.get("mode") or "app")
        mode = raw_mode if raw_mode in ("app", "scenario", "quick", "natural") else "app"
        cahaya = str(payload.get("cahaya") or "terang")[:24]
        kacamata = str(payload.get("kacamata") or "tidak")[:16]
        skip_cal = bool(payload.get("skip_calibration"))

        now = time.time()
        cal = Calibration.default(self.cfg)
        db_dir = self.out_dir / "db"
        db_dir.mkdir(parents=True, exist_ok=True)
        db = Database(db_dir / f"{peserta}.db")
        repo = Repository(db)
        db_sess_id = repo.start_session(now)

        sess = WebSession(
            session_id=secrets.token_urlsafe(18),
            peserta=peserta,
            mode=mode,
            cahaya=cahaya,
            kacamata=kacamata,
            cfg=self.cfg,
            out_dir=self.out_dir,
            ear_calc=self._new_ear(),
            cal_session=None if skip_cal else CalibrationSession(self.cfg, now),
            extractor=FeatureExtractor(self.cfg, cal),
            engine=AnalysisEngine(self.cfg, cal),
            mapper=BuddyEventMapper(self.cfg),
            state_machine=BuddyStateMachine(),
            advice_engine=AdviceEngine(self.cfg["buddy"]),
            db=db,
            repo=repo,
            db_session_id=db_sess_id,
            script=self.script,
            free_sec=self.free_sec,
            work_sec=self.work_sec,
            checkin_every_sec=self.checkin_every_sec,
        )
        if skip_cal:
            sess.start_phase("scenario" if mode == "scenario" else "app", now)
        else:
            sess.start_phase("calibration", now)

        append_csv(
            self.out_dir / "participants.csv",
            ["peserta", "waktu_mulai", "mode", "cahaya", "kacamata", "kalibrasi"],
            [peserta, datetime.fromtimestamp(now).strftime("%Y-%m-%d %H:%M:%S"), mode, cahaya, kacamata, not skip_cal],
            self.csv_lock,
        )
        with self.lock:
            self.sessions[sess.session_id] = sess
        logger.info("Sesi dimulai: peserta=%s mode=%s cahaya=%s kacamata=%s", peserta, mode, cahaya, kacamata)
        return sess

    def get(self, session_id: str | None) -> WebSession | None:
        if not session_id:
            return None
        with self.lock:
            return self.sessions.get(session_id)

    def record_rating(self, sess: WebSession, skor_lelah: int, now: float | None = None) -> None:
        now = now if now is not None else time.time()
        val = max(1, min(5, int(skor_lelah)))
        waktu = datetime.fromtimestamp(now + 59.0).strftime("%Y-%m-%d %H:%M")
        sess.checkin_pending = False
        append_csv(self.out_dir / "ratings.csv", ["peserta", "waktu", "skor_lelah"], [sess.peserta, waktu, val], self.csv_lock)

    def record_survey(self, sess: WebSession, data: dict[str, Any], now: float | None = None) -> None:
        now = now if now is not None else time.time()
        vals = [max(1, min(5, int(data[k]))) for k in UX_ITEMS]
        append_csv(self.out_dir / "likert.csv", ["peserta", *UX_ITEMS], [sess.peserta, *vals], self.csv_lock)
        if "skor_lelah" in data and data["skor_lelah"] is not None:
            self.record_rating(sess, int(data["skor_lelah"]), now)
        note = str(data.get("catatan") or "").strip()
        if note:
            append_csv(
                self.out_dir / "notes.csv",
                ["peserta", "waktu", "catatan"],
                [sess.peserta, datetime.fromtimestamp(now).strftime("%Y-%m-%d %H:%M:%S"), note],
                self.csv_lock,
            )
        sess.close()
        with self.lock:
            self.sessions.pop(sess.session_id, None)
        logger.info("Sesi selesai & kuesioner tersimpan: peserta=%s", sess.peserta)

    def cleanup_expired(self) -> None:
        now = time.time()
        with self.lock:
            stale = [sid for sid, s in self.sessions.items() if now - s.last_seen > SESSION_TTL_SEC]
            for sid in stale:
                self.sessions.pop(sid).close()


def make_handler(manager: SessionManager) -> type[BaseHTTPRequestHandler]:
    """Bind a SessionManager to a BaseHTTPRequestHandler subclass."""

    class Handler(BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"

        def log_message(self, fmt: str, *args: Any) -> None:
            if not self.path.startswith("/api/frame"):
                logger.info("%s - %s", self.address_string(), fmt % args)

        def _send_json(self, obj: dict[str, Any], status: int = HTTPStatus.OK) -> None:
            body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(body)

        def _send_error_text(self, msg: str, status: int = HTTPStatus.BAD_REQUEST) -> None:
            self.close_connection = True
            body = msg.encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def _read_body(self, max_bytes: int = 2_000_000) -> bytes:
            if "chunked" in (self.headers.get("Transfer-Encoding") or "").lower():
                chunks: list[bytes] = []
                total = 0
                while True:
                    line = self.rfile.readline(64)
                    if not line:
                        break
                    size = int(line.split(b";", 1)[0].strip(), 16)
                    if size == 0:
                        self.rfile.readline(64)
                        break
                    total += size
                    if total > max_bytes:
                        raise ValueError("Ukuran request melebihi batas.")
                    chunks.append(self.rfile.read(size))
                    self.rfile.read(2)
                return b"".join(chunks)
            length = int(self.headers.get("Content-Length") or 0)
            if length <= 0 or length > max_bytes:
                raise ValueError("Ukuran request tidak valid.")
            return self.rfile.read(length)

        def _require_session(self) -> WebSession | None:
            sess = manager.get(self.headers.get("X-Session-Id"))
            if sess is None:
                self._send_error_text("Sesi tidak ditemukan atau sudah selesai.", HTTPStatus.GONE)
            return sess

        def do_GET(self) -> None:  # noqa: N802
            path = self.path.split("?", 1)[0]
            if path in ("/", "/index.html"):
                body = UI_HTML_PATH.read_bytes()
                self.send_response(HTTPStatus.OK)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
                return
            if path == "/api/health":
                self._send_json({"ok": True, "active_sessions": len(manager.sessions)})
                return
            if path == "/api/dashboard":
                sess = self._require_session()
                if sess is not None:
                    self._send_json(sess.dashboard_dict())
                return
            if path.startswith("/sprites/") and path.endswith(".png"):
                name = Path(path).name
                sprite = SPRITES_DIR / name
                if sprite.is_file() and sprite.parent == SPRITES_DIR:
                    body = sprite.read_bytes()
                    self.send_response(HTTPStatus.OK)
                    self.send_header("Content-Type", "image/png")
                    self.send_header("Content-Length", str(len(body)))
                    self.send_header("Cache-Control", "public, max-age=3600")
                    self.end_headers()
                    self.wfile.write(body)
                    return
            self._send_error_text("Tidak ditemukan", HTTPStatus.NOT_FOUND)

        def do_POST(self) -> None:  # noqa: N802
            path = self.path.split("?", 1)[0]
            try:
                if path == "/api/session/start":
                    payload = json.loads(self._read_body(32_768).decode("utf-8"))
                    sess = manager.create(payload)
                    self._send_json(
                        {
                            "session_id": sess.session_id,
                            "peserta": sess.peserta,
                            "mode": sess.mode,
                            "quests": [asdict(q) for q in QUESTS.values()],
                        }
                    )
                    return

                sess = self._require_session()
                if sess is None:
                    return

                if path == "/api/frame":
                    raw = self._read_body(1_500_000)
                    arr = np.frombuffer(raw, dtype=np.uint8)
                    frame = cv2.imdecode(arr, cv2.IMREAD_COLOR)
                    if frame is None:
                        self._send_error_text("JPEG tidak valid.")
                        return
                    frame = cv2.flip(frame, 1)
                    self._send_json(sess.process_frame(frame, manager.shared))
                    return

                if path == "/api/phase/skip":
                    with sess.lock:
                        now = time.time()
                        if sess.phase in ("calibration", "scenario"):
                            sess.start_phase("app", now)
                        else:
                            sess._close_features_file()
                            sess.phase = "survey"
                        self._send_json(sess.snapshot_dict())
                    return

                if path == "/api/scenario/start":
                    with sess.lock:
                        sess.start_phase("scenario", time.time())
                        self._send_json(sess.snapshot_dict())
                    return

                if path == "/api/recalibrate":
                    with sess.lock:
                        now = time.time()
                        sess.cal_session = CalibrationSession(sess.cfg, now)
                        sess.start_phase("calibration", now)
                        self._send_json(sess.snapshot_dict())
                    return

                if path == "/api/pause":
                    with sess.lock:
                        now = time.time()
                        if now < sess.paused_until:
                            sess.paused_until = 0.0
                        else:
                            sess.paused_until = now + float(sess.cfg["buddy"]["pause_min"]) * 60.0
                        self._send_json(sess.snapshot_dict())
                    return

                if path == "/api/silence":
                    with sess.lock:
                        now = time.time()
                        if sess.advice_engine.muted(now):
                            sess.advice_engine.unmute()
                        else:
                            sess.advice_engine.mute_until(now + 86400.0)
                        self._send_json(sess.snapshot_dict())
                    return

                if path == "/api/quest/start":
                    data = json.loads(self._read_body(4096).decode("utf-8"))
                    with sess.lock:
                        self._send_json(sess.start_quest(str(data["quest_id"])))
                    return

                if path == "/api/quest/finish":
                    data = json.loads(self._read_body(4096).decode("utf-8"))
                    with sess.lock:
                        self._send_json(sess.finish_quest(bool(data.get("completed", True))))
                    return

                if path == "/api/buddy/click":
                    with sess.lock:
                        now = time.time()
                        if sess.active_quest_id is None:
                            sess.state_machine.handle("click")
                            sess.reaction_until = now + REACTION_HOLD_SEC
                        self._send_json(sess.snapshot_dict())
                    return

                if path == "/api/buddy/demo_bubble":
                    data = json.loads(self._read_body(4096).decode("utf-8")) if int(self.headers.get("Content-Length") or 0) > 0 else {}
                    key = str(data.get("key") or "sleepy")
                    with sess.lock:
                        now = time.time()
                        if key not in sess.advice_engine.bank:
                            key = "sleepy"
                        entry = sess.advice_engine.bank[key]
                        text = sess.advice_engine.pick_text(key, "lembut")
                        adv = Advice(key, text, str(entry["expression"]), int(entry["severity"]), "lembut", now)
                        sess._show_bubble(adv, now)
                        try:
                            sess.state_machine.handle(key)
                        except ValueError:
                            pass
                        self._send_json(sess.snapshot_dict())
                    return

                if path == "/api/buddy/set_expression":
                    data = json.loads(self._read_body(4096).decode("utf-8"))
                    expr = str(data.get("expression") or "idle")
                    with sess.lock:
                        sess.state_machine.state = BuddyState(expr)
                        sess.reaction_until = time.time() + 5.0
                        self._send_json(sess.snapshot_dict())
                    return

                if path == "/api/advice/respond":
                    data = json.loads(self._read_body(8192).decode("utf-8"))
                    resp = str(data.get("response") or "ditutup")
                    with sess.lock:
                        now = time.time()
                        if sess.active_bubble is not None:
                            if sess.active_bubble.key in sess.advice_engine.bank:
                                sess.advice_engine.respond(sess.active_bubble.key, resp, now)
                                sess.repo.set_advice_response(sess.active_bubble.ts, sess.active_bubble.key, resp)
                            sess.active_bubble = None
                            if resp == "oke":
                                sess.state_machine.handle("advice_done")
                    self._send_json({"ok": True})
                    return

                if path == "/api/rating":
                    data = json.loads(self._read_body(8192).decode("utf-8"))
                    manager.record_rating(sess, int(data["skor_lelah"]))
                    self._send_json({"ok": True})
                    return

                if path == "/api/survey":
                    data = json.loads(self._read_body(16_384).decode("utf-8"))
                    manager.record_survey(sess, data)
                    self._send_json({"ok": True})
                    return

                self._send_error_text("Endpoint tidak dikenal.", HTTPStatus.NOT_FOUND)
            except Exception as exc:
                logger.exception("Error di %s", path)
                self._send_error_text(str(exc), HTTPStatus.BAD_REQUEST)

    return Handler


def run_batch_analysis(out_dir: Path, window_min: float = 10.0) -> int:
    """Run eval_events.py + analyze_questionnaire.py across all collected web sessions."""
    from scripts import analyze_questionnaire, eval_events

    sesi_dir = out_dir / "sesi"
    if sesi_dir.is_dir():
        for feat_file in sorted(sesi_dir.glob("*_features.jsonl")):
            if feat_file.stat().st_size == 0:
                continue
            peserta = feat_file.name.removesuffix("_features.jsonl")
            lbl_file = sesi_dir / f"{peserta}_labels.csv"
            if lbl_file.exists():
                print(f"\n=== Evaluasi Event: {peserta} ===")
                eval_events.main(["--features", str(feat_file), "--labels", str(lbl_file), "--name", peserta])

    db_args: list[str] = []
    db_dir = out_dir / "db"
    if db_dir.is_dir():
        for db_file in sorted(db_dir.glob("*.db")):
            db_args.extend(["--db", f"{db_file.stem}={db_file}"])

    likert = out_dir / "likert.csv"
    if likert.exists():
        print("\n=== Evaluasi Kuesioner UX ===")
        analyze_questionnaire.main(["ux", "--likert", str(likert), *db_args])

    ratings = out_dir / "ratings.csv"
    if ratings.exists() and db_args:
        print("\n=== Evaluasi Korelasi Skor Stres ===")
        analyze_questionnaire.main(["stress", "--ratings", str(ratings), "--window-min", str(window_min), *db_args])
    return 0


def _find_cloudflared() -> str | None:
    """Locate cloudflared binary even when an existing PowerShell tab hasn't refreshed PATH."""
    found = shutil.which("cloudflared")
    if found:
        return found
    local_app = os.environ.get("LOCALAPPDATA", "")
    candidates = [
        Path(r"C:\Program Files (x86)\cloudflared\cloudflared.exe"),
        Path(r"C:\Program Files\cloudflared\cloudflared.exe"),
    ]
    if local_app:
        candidates.append(Path(local_app) / "Microsoft" / "WinGet" / "Links" / "cloudflared.exe")
    for c in candidates:
        if c.is_file():
            return str(c)
    return None


def _shorten_isgd(url: str) -> str | None:
    """Create a clean short URL via is.gd (no account needed, best-effort)."""
    import urllib.parse
    import urllib.request

    try:
        api = "https://is.gd/create.php?format=simple&url=" + urllib.parse.quote(url, safe="")
        with urllib.request.urlopen(api, timeout=4) as resp:  # noqa: S310
            short = resp.read().decode("utf-8").strip()
            return short if short.startswith("https://") else None
    except Exception:
        return None


def _start_cloudflared(port: int) -> Any | None:
    """Spawn `cloudflared tunnel` in background and print the public trycloudflare.com URL."""
    exe = _find_cloudflared()
    if exe is None:
        print("PERINGATAN: cloudflared tidak ditemukan. Buka terminal baru lalu jalankan:")
        print(f"    cloudflared tunnel --url http://127.0.0.1:{port}")
        return None
    proc = subprocess.Popen(
        [exe, "tunnel", "--no-autoupdate", "--url", f"http://127.0.0.1:{port}"],
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    url_re = re.compile(r"https://[a-zA-Z0-9-]+\.trycloudflare\.com")

    def _watch() -> None:
        assert proc.stdout is not None
        for line in proc.stdout:
            m = url_re.search(line)
            if m:
                full_url = m.group(0)
                short_url = _shorten_isgd(full_url)
                print("\n" + "=" * 70)
                print(f"  LINK PUBLIK PESERTA (HTTPS): {full_url}")
                if short_url:
                    print(f"  LINK PENDEK (MUDAH DIBAGI) : {short_url}")
                print("=" * 70 + "\n", flush=True)

    threading.Thread(target=_watch, daemon=True).start()
    return proc


def main(argv: list[str] | None = None) -> int:
    """CLI entry point."""
    logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--host", default="127.0.0.1")
    ap.add_argument("--port", type=int, default=8000)
    ap.add_argument("--tunnel", action="store_true", help="otomatis buka link publik HTTPS via cloudflared")
    ap.add_argument("--out", type=Path, default=Path("docs/eval/web_sessions"))
    ap.add_argument("--free-sec", type=float, default=60.0)
    ap.add_argument("--full-script", action="store_true")
    ap.add_argument("--work-min", type=float, default=30.0)
    ap.add_argument("--checkin-min", type=float, default=10.0)
    ap.add_argument("--analyze", action="store_true", help="olah semua hasil web_sessions jadi laporan evaluasi")
    args = ap.parse_args(argv)

    out_dir = resolve_path(args.out)
    if args.analyze:
        return run_batch_analysis(out_dir, window_min=args.checkin_min)

    cfg = load_config()
    print("Memuat model deteksi (MediaPipe + YOLOv8 Pose)...")
    manager = SessionManager(
        cfg,
        out_dir=out_dir,
        script=DEFAULT_SCRIPT if args.full_script else SHORT_SCRIPT,
        free_sec=args.free_sec,
        work_min=args.work_min,
        checkin_min=args.checkin_min,
    )
    server = ThreadingHTTPServer((args.host, args.port), make_handler(manager))
    print(f"\nServer lokal aktif di: http://{args.host}:{args.port}")
    print(f"Data evaluasi disimpan ke: {out_dir}")
    tunnel_proc = _start_cloudflared(args.port) if args.tunnel else None
    if not args.tunnel:
        print(f"Untuk link publik HTTPS otomatis, jalankan dengan `--tunnel` atau di terminal lain:\n    cloudflared tunnel --url http://127.0.0.1:{args.port}\n")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nMenutup sesi aktif...")
    finally:
        if tunnel_proc is not None:
            tunnel_proc.terminate()
        server.server_close()
        for s in list(manager.sessions.values()):
            s.close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
