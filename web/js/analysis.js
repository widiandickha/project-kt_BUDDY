// Port 1:1 dari aturan Python Stress Buddy (src/analysis, src/buddy) untuk demo web.
// Setiap kelas menyebut file Python asalnya. Parameter dari CONFIG (= config.yaml).

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const median = (a) => {
  const v = a.filter((x) => x != null).sort((p, q) => p - q);
  if (!v.length) return null;
  const m = v.length >> 1;
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
};
const percentile = (a, p) => {
  const v = [...a].sort((x, y) => x - y);
  const idx = (p / 100) * (v.length - 1);
  const lo = Math.floor(idx), hi = Math.ceil(idx);
  return v[lo] + (v[hi] - v[lo]) * (idx - lo);
};
const ACTIVE = 0.5;
export const LEVELS = ["rendah", "sedang", "tinggi"];

// ---------- src/detection/ear_calculator.py ----------
const LEFT_EYE = [362, 385, 387, 263, 373, 380];
const RIGHT_EYE = [33, 160, 158, 133, 153, 144];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function ear(pts, idx) {
  const [p1, p2, p3, p4, p5, p6] = idx.map((i) => pts[i]);
  const h = dist(p1, p4);
  return h < 1e-6 ? 0 : (dist(p2, p6) + dist(p3, p5)) / (2 * h);
}
export function measureLandmarks(pts, w, h) {
  const left = ear(pts, LEFT_EYE), right = ear(pts, RIGHT_EYE);
  const horiz = dist(pts[78], pts[308]);
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  for (const [x, y] of pts) { x1 = Math.min(x1, x); y1 = Math.min(y1, y); x2 = Math.max(x2, x); y2 = Math.max(y2, y); }
  return {
    face_found: true, ear_left: left, ear_right: right, ear_mean: (left + right) / 2,
    mar: horiz < 1e-6 ? 0 : dist(pts[13], pts[14]) / horiz,
    face_size_ratio: (x2 - x1) / Math.max(w, 1),
    face_box: [x1, y1, x2, y2],
    nose_xy: [pts[1][0] / Math.max(w, 1), pts[1][1] / Math.max(h, 1)],
  };
}

// ---------- src/detection/pose_estimator.py ----------
const NOSE = 0, L_SH = 5, R_SH = 6;
export function analyzeKeypoints(k, w, h, cfg) {
  const minConf = cfg.pose.min_kp_conf;
  const ok = k.map((p) => p[2] >= minConf);
  const res = { person_found: true, keypoints: k, shoulder_slouch: null, nose_xy: null };
  if (ok[NOSE]) res.nose_xy = [k[NOSE][0] / w, k[NOSE][1] / h];
  if (!(ok[NOSE] && ok[L_SH] && ok[R_SH])) return res;
  const shW = dist(k[L_SH], k[R_SH]);
  if (shW < 1) return res;
  const shY = (k[L_SH][1] + k[R_SH][1]) / 2, noseY = k[NOSE][1];
  res.shoulder_slouch = (shY - noseY) / shW;
  return res;
}

// ---------- src/analysis/feature_extractor.py ----------
export function extractFeatures(ts, lm, faces, pose, cfg) {
  const L = lm && lm.face_found ? lm : null;
  const P = pose && pose.person_found ? pose : null;
  const f = {
    ts, user_present: !!(L || P), ear_mean: null, face_size_ratio: null, nose_xy: null,
    det_available: false, eye_closed_yolo: 0, yawn: 0, shoulder_slouch: null,
  };
  if (L) { f.ear_mean = L.ear_mean; f.face_size_ratio = L.face_size_ratio; f.nose_xy = L.nose_xy; f.mar = L.mar; }
  if (faces) {
    f.det_available = true;
    f.eye_closed_yolo = faces.conf.mata_tertutup || 0;
    f.yawn = faces.conf.menguap || 0;
  } else if (L) {
    f.yawn = L.mar > cfg.landmark.mar_yawn ? 1 : 0;
  }
  if (P) {
    f.shoulder_slouch = P.shoulder_slouch;
    if (!f.nose_xy) f.nose_xy = P.nose_xy;
  }
  return f;
}

// ---------- src/analysis/sliding_window.py ----------
export function eyeClosed(f, thr, cfg) {
  const e = cfg.ear;
  const earSig = f.ear_mean == null ? null : f.ear_mean < thr ? 1 : 0;
  if (f.det_available && earSig != null) return e.fusion_w_ear * earSig + e.fusion_w_yolo * f.eye_closed_yolo >= e.fusion_threshold;
  if (earSig != null) return earSig >= ACTIVE;
  if (f.det_available && f.user_present) return f.eye_closed_yolo > cfg.det.conf_eye;
  return null;
}
function runs(samples, attr, endTs) {
  const out = [];
  let start = null;
  samples.forEach((s, i) => {
    const on = !!s[attr];
    if (on && start == null) start = s.ts;
    if (!on && start != null) { out.push([start, s.ts - start]); start = null; }
    if (i === samples.length - 1 && start != null) out.push([start, Math.max(endTs, s.ts) - start]);
  });
  return out;
}
// D-039: adaptive EAR threshold, same rule as src/analysis/sliding_window.py EarBaseline.
export class EarBaseline {
  constructor(cfg, thr, openEar) {
    const a = cfg.ear_adaptive || {};
    this.enabled = !!a.enabled; this.window = a.window_sec ?? 60; this.pct = a.percentile ?? 75;
    this.minSec = a.min_sec ?? 10; this.floor = a.floor_ratio ?? 0.8;
    this.buf = []; this.setThreshold(thr, openEar ?? cfg.calibration.default_open_ear);
  }
  setThreshold(thr, openEar) {
    this.thr = thr;
    if (openEar != null) this.openEar = Math.max(openEar, thr + 1e-6);
    this.current = thr;
  }
  update(f) {
    if (!this.enabled) return this.thr;
    if (f.user_present && f.ear_mean != null) this.buf.push([f.ts, f.ear_mean]);
    while (this.buf.length && this.buf[0][0] < f.ts - this.window) this.buf.shift();
    if (!this.buf.length || this.buf[this.buf.length - 1][0] - this.buf[0][0] < this.minSec) return (this.current = this.thr);
    const v = this.buf.map((b) => b[1]).sort((x, y) => x - y);
    const pos = (v.length - 1) * this.pct / 100, lo = Math.floor(pos), hi = Math.ceil(pos);
    const base = v[lo] + (v[hi] - v[lo]) * (pos - lo);  // numpy "linear" percentile
    this.current = Math.min(this.thr, Math.max(this.floor * this.thr, this.thr * base / this.openEar));
    return this.current;
  }
}
export class SlidingWindow {
  constructor(cfg, thr, openEar) {
    this.cfg = cfg; this.span = cfg.window.short_sec; this.thr = thr;
    this.baseline = new EarBaseline(cfg, thr, openEar);
    this.blinkMin = cfg.ear.blink_min_ms / 1000; this.micro = cfg.ear.microsleep_ms / 1000;
    this.yawnMin = cfg.window.yawn_min_sec; this.yawnDeb = cfg.window.yawn_debounce_sec;
    this.samples = []; this.lastYawn = -Infinity; this.counted = [];
    this.totalYawns = 0;
  }
  add(f) {
    const s = {
      ts: f.ts, present: f.user_present,
      closed: f.user_present ? eyeClosed(f, this.baseline.update(f), this.cfg) : null,
      yawn: f.user_present && f.yawn > ACTIVE,
      nose: f.user_present ? f.nose_xy : null,
    };
    this.samples.push(s);
    const cut = f.ts - this.span;
    while (this.samples.length && this.samples[0].ts < cut) this.samples.shift();
    return s;
  }
  updateYawns(samples, now) {
    for (const [start, dur] of runs(samples, "yawn", now)) {
      if (dur >= this.yawnMin && start - this.lastYawn >= this.yawnDeb) {
        this.lastYawn = start; this.counted.push(start); this.totalYawns++;
      }
    }
    while (this.counted.length && this.counted[0] < now - this.span) this.counted.shift();
    return this.counted.length;
  }
  stats(now) {
    const S = this.samples;
    if (!S.length) return { span_sec: 0, present_ratio: 0, perclos: 0, blink_rate: null, yawn_count: 0, trajectory_motion: 0, eyes_closed_now: false };
    const span = Math.max(1e-6, Math.min(this.span, now - S[0].ts));
    const present = S.filter((s) => s.present);
    const presentRatio = present.length / S.length;
    const cr = runs(S.filter((s) => s.closed != null), "closed", now);
    const perclos = cr.filter(([, d]) => d >= this.micro).reduce((a, [, d]) => a + d, 0) / span;
    const blinks = cr.filter(([, d]) => d >= this.blinkMin && d < this.micro).length;
    const blinkRate = span >= this.cfg.score.min_window_sec && presentRatio > 0 ? (blinks * 60) / span : null;
    const noses = present.map((s) => s.nose).filter(Boolean);
    let motion = 0;
    if (noses.length >= 3) {
      const std = (i) => { const m = noses.reduce((a, n) => a + n[i], 0) / noses.length; return Math.sqrt(noses.reduce((a, n) => a + (n[i] - m) ** 2, 0) / noses.length); };
      motion = (std(0) + std(1)) / 2;
    }
    return {
      span_sec: span, present_ratio: presentRatio, perclos: Math.min(1, perclos), blink_rate: blinkRate,
      yawn_count: this.updateYawns(S, now),
      trajectory_motion: motion, eyes_closed_now: !!S[S.length - 1].closed,
    };
  }
}

// ---------- src/analysis/stress_scorer.py ----------
export function normalizedIndicators(st, cfg) {
  const n = cfg.score.norm, [lo, hi] = cfg.score.blink_normal;
  const blinkAbn = st.blink_rate == null ? 0 : Math.max(0, lo - st.blink_rate, st.blink_rate - hi);
  return {
    perclos: clamp01(st.perclos / n.perclos), yawn: clamp01(st.yawn_count / n.yawn),
    blink: clamp01(blinkAbn / n.blink),
    motion: clamp01(st.trajectory_motion / n.motion),
  };
}
const levelOf = (s, low, high) => (s > high ? "tinggi" : s >= low ? "sedang" : "rendah");
export class StressScorer {
  constructor(cfg) {
    const sc = cfg.score;
    this.cfg = cfg; this.w = sc.weights; this.low = sc.thresholds.low; this.high = sc.thresholds.high;
    this.alpha = sc.ema_alpha; this.upHold = sc.up_hold_sec; this.downHold = sc.down_hold_sec;
    this.margin = sc.down_margin; this.minSpan = sc.min_window_sec;
    this.level = "rendah"; this.ema = null; this.upSince = null; this.downSince = null;
  }
  lowerBound(l) { return { rendah: -Infinity, sedang: this.low, tinggi: this.high }[l]; }
  hysteresis(score, now) {
    const target = levelOf(score, this.low, this.high);
    if (LEVELS.indexOf(target) > LEVELS.indexOf(this.level)) {
      this.downSince = null;
      if (this.upSince == null) this.upSince = now;
      if (now - this.upSince >= this.upHold) { this.level = target; this.upSince = null; }
      return;
    }
    this.upSince = null;
    if (score < this.lowerBound(this.level) - this.margin) {
      if (this.downSince == null) this.downSince = now;
      if (now - this.downSince >= this.downHold) { this.level = levelOf(score + this.margin, this.low, this.high); this.downSince = null; }
    } else this.downSince = null;
  }
  update(st, now) {
    if (st.span_sec < this.minSpan || st.present_ratio <= 0) return null;
    const norm = normalizedIndicators(st, this.cfg);
    const comp = {};
    let raw = 0;
    for (const k of Object.keys(this.w)) { comp[k] = 100 * this.w[k] * norm[k]; raw += comp[k]; }
    this.ema = this.ema == null ? raw : this.alpha * raw + (1 - this.alpha) * this.ema;
    this.hysteresis(this.ema, now);
    return { ts: now, score: this.ema, raw, level: this.level, components: comp, norm };
  }
}

// ---------- src/analysis/calibration.py ----------
export class CalibrationSession {
  constructor(cfg, start) {
    const c = cfg.calibration;
    this.total = c.total_sec; this.closedSec = c.closed_sec; this.minSamples = c.min_samples;
    this.start = start; this.open = []; this.closed = [];
    this.minOpen = c.min_open_ear ?? 0; this.minGap = c.min_gap ?? 0;
  }
  phase(now) { const t = now - this.start; return t < this.total - this.closedSec ? "open" : t < this.total ? "closed" : "done"; }
  progress(now) { return Math.min(1, Math.max(0, (now - this.start) / this.total)); }
  add(f) {
    if (f.ear_mean == null) return;
    const ph = this.phase(f.ts);
    if (ph === "open") this.open.push(f); else if (ph === "closed") this.closed.push(f.ear_mean);
  }
  result() {
    if (this.open.length < this.minSamples || this.closed.length < Math.max(3, Math.floor(this.minSamples / 3))) return null;
    const openEar = median(this.open.map((f) => f.ear_mean));
    const closedEar = percentile(this.closed, 25);
    if (openEar == null || closedEar >= openEar) return null;
    if (openEar < this.minOpen || openEar - closedEar < this.minGap) return null;  // D-040
    return {
      open_ear: openEar, closed_ear: closedEar, ear_threshold: openEar - 0.4 * (openEar - closedEar),
      shoulder_slouch: median(this.open.map((f) => f.shoulder_slouch)),
      face_size_ratio: median(this.open.map((f) => f.face_size_ratio)),
    };
  }
}
export const defaultCalibration = (cfg) => ({
  open_ear: cfg.calibration.default_open_ear, closed_ear: cfg.calibration.default_closed_ear,
  ear_threshold: cfg.ear.closed_threshold, shoulder_slouch: null, face_size_ratio: null, fallback: true,
});

// ---------- src/analysis/habit_evaluator.py (aturan yang relevan untuk sesi singkat) ----------
class Sustained {
  constructor(hold) { this.hold = hold; this.since = null; this.fired = false; }
  update(now, cond) {
    if (!cond) { this.since = null; this.fired = false; return false; }
    if (this.since == null) this.since = now;
    if (!this.fired && now - this.since >= this.hold) { this.fired = true; return true; }
    return false;
  }
  reset() { this.since = null; this.fired = false; }
}
export class HabitEvaluator {
  constructor(cfg, calib) {
    const h = cfg.habit;
    this.calib = calib; this.h = h;
    this.posture = new Sustained(h.posture_hold_min * 60);
    this.close = new Sustained(h.close_hold_min * 60);
    this.dry = new Sustained(h.blink_hold_min * 60);
    this.lastSeen = null; this.awaySince = null; this.slouch = null; this.faceSize = null; this.lateKey = null;
  }
  get away() { return this.awaySince != null; }
  observe(f) {
    if (!f.user_present) return;
    this.lastSeen = f.ts;
    if (f.shoulder_slouch != null) this.slouch = f.shoulder_slouch;
    if (f.face_size_ratio != null) this.faceSize = f.face_size_ratio;
  }
  tick(now, st) {
    const presence = [], alerts = [];
    if (this.lastSeen == null) return { presence, alerts };
    const gone = now - this.lastSeen;
    if (this.awaySince == null && gone > this.h.away_after_sec) {
      this.awaySince = this.lastSeen; presence.push({ kind: "user_away", ts: now, away_sec: gone });
      [this.posture, this.close, this.dry].forEach((s) => s.reset());
    } else if (this.awaySince != null && gone <= this.h.away_after_sec) {
      presence.push({ kind: "user_returned", ts: now, away_sec: this.lastSeen - this.awaySince });
      this.awaySince = null;
    }
    if (this.away) return { presence, alerts };
    const bs = this.calib.shoulder_slouch;
    if (bs && this.slouch != null && this.posture.update(now, this.slouch < bs * (1 - this.h.slouch_drop))) alerts.push("bad_posture");
    const bf = this.calib.face_size_ratio;
    if (bf && this.faceSize != null && this.close.update(now, this.faceSize > bf * this.h.too_close_ratio)) alerts.push("too_close");
    if (st.blink_rate != null && this.dry.update(now, st.blink_rate < this.h.low_blink)) alerts.push("dry_eyes");
    const d = new Date();
    if (d.getHours() >= this.h.late_hour || d.getHours() < 4) {
      const key = new Date(d.getTime() - 4 * 3600e3).toDateString();
      if (this.lateKey !== key) { this.lateKey = key; alerts.push("late_night"); }
    }
    return { presence, alerts };
  }
}

// ---------- src/buddy/event_mapper.py ----------
export class BuddyEventMapper {
  constructor(cfg) {
    const b = cfg.buddy;
    this.calmSec = b.calm_sec; this.awaySleep = b.away_sleep_sec; this.sleepyLevel = b.sleepy_component;
    this.level = "rendah"; this.calmSince = null; this.elevated = false; this.sleepy = false;
    this.awaySince = null; this.slept = false;
  }
  onSnapshot(s) {
    const out = [];
    if (LEVELS.indexOf(s.level) > LEVELS.indexOf(this.level)) out.push(`stress_${s.level}`);
    this.level = s.level;
    if (s.level === "rendah") {
      if (this.elevated) {
        this.calmSince = this.calmSince ?? s.ts;
        if (s.ts - this.calmSince >= this.calmSec) { out.push("stress_calm"); this.elevated = false; this.calmSince = null; }
      }
    } else { this.elevated = true; this.calmSince = null; }
    const sleepy = Math.max(s.norm.perclos, s.norm.yawn) >= this.sleepyLevel;
    if (sleepy && !this.sleepy) { out.push("sleepy"); this.elevated = true; }
    this.sleepy = sleepy;
    return out;
  }
  onPresence(p) {
    if (p.kind === "user_away") { this.awaySince = p.ts - p.away_sec; this.slept = false; return []; }
    this.awaySince = null; return ["user_returned"];
  }
  tick(now) {
    if (this.awaySince != null && !this.slept && now - this.awaySince >= this.awaySleep) { this.slept = true; return ["user_away_long"]; }
    return [];
  }
}
export const SILENT = new Set(["stress_calm", "user_away_long"]);

// ---------- src/buddy/buddy_state.py ----------
const PRIORITY = { idle: 0, happy: 1, celebrate: 1, wake_greet: 1, worried: 2, curious: 2, eye_care: 2, sleepy: 2, stretch: 2, alert: 3, concerned: 3, sleeping: 4 };
const BASE = new Set(["idle", "worried", "concerned", "sleepy", "sleeping"]);
const T = {
  "idle|stress_sedang": "worried", "sleepy|stress_sedang": "worried", "worried|stress_tinggi": "alert",
  "idle|stress_tinggi": "alert", "sleepy|stress_tinggi": "alert", "worried|stress_calm": "idle",
  "alert|stress_calm": "idle", "sleepy|stress_calm": "idle", "concerned|stress_calm": "idle",
  "alert|advice_done": "idle", "sleeping|user_returned": "wake_greet",
  "*|user_away_long": "sleeping", "*|burnout_risk": "concerned", "*|late_night": "concerned", "*|need_break": "alert",
  "*|bad_posture": "worried", "*|too_close": "curious", "*|dry_eyes": "eye_care", "*|sleepy": "sleepy",
  "*|stretch": "stretch", "*|good_break": "happy", "*|doing_great": "happy", "*|click": "happy", "*|celebrate": "celebrate",
};
export class BuddyStateMachine {
  constructor() { this.state = "idle"; this.base = "idle"; }
  handle(trigger) {
    const specific = `${this.state}|${trigger}`;
    const target = T[specific] || T[`*|${trigger}`];
    if (!target || target === this.state) return null;
    if (!(specific in T)) {
      if (this.state === "sleeping") return null;
      if (trigger !== "click") {
        const lower = PRIORITY[target] < PRIORITY[this.state];
        if (!BASE.has(this.state) ? lower : lower && BASE.has(target)) return null;
      }
    }
    const prev = this.state;
    this.state = target;
    if (BASE.has(target)) this.base = target;
    else if (trigger === "stress_calm" || trigger === "advice_done") this.base = "idle";
    return { prev, state: target, trigger };
  }
  animationFinished(name) {
    if (name !== this.state || BASE.has(this.state)) return null;
    const prev = this.state;
    this.state = this.state !== "wake_greet" ? this.base : "idle";
    if (this.state === "idle") this.base = "idle";
    return { prev, state: this.state, trigger: "anim_finished" };
  }
}

// ---------- src/buddy/advice_engine.py (cooldown, batas per jam, eskalasi nada) ----------
export class AdviceEngine {
  constructor(cfg, bank) {
    const b = cfg.buddy;
    this.bank = bank; this.cdKey = b.cooldown_key_min * 60; this.cdGlobal = b.cooldown_global_min * 60;
    this.maxPerHour = b.max_per_hour; this.escalate = b.escalate_after;
    this.next = {}; this.lastGlobal = -Infinity; this.shown = []; this.ignored = {}; this.idx = {};
  }
  pick(key, now, force = false) {
    const e = this.bank[key];
    if (!e) return null;
    if (!force) {
      if (now < (this.next[key] ?? -Infinity)) return null;
      this.shown = this.shown.filter((t) => t > now - 3600);
      if (this.shown.length >= this.maxPerHour) return null;
      if (e.severity < 3 && now - this.lastGlobal < this.cdGlobal) return null;
    }
    const tone = (this.ignored[key] || 0) >= this.escalate && e.tegas ? "tegas" : "lembut";
    const list = e[tone];
    const i = (this.idx[`${key}:${tone}`] = ((this.idx[`${key}:${tone}`] ?? -1) + 1) % list.length);
    if (!force) { this.next[key] = now + this.cdKey; this.lastGlobal = now; this.shown.push(now); }
    return { key, tone, text: list[i], severity: e.severity };
  }
  response(key, resp) {
    if (resp === "abaikan") this.ignored[key] = (this.ignored[key] || 0) + 1;
    else this.ignored[key] = 0;
  }
}
