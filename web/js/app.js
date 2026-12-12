import { CONFIG, ADVICE } from "./generated.js";
import { SHEET_ENDPOINT, STUDY_CODE, SUGGESTED_DEMO_SEC } from "./settings.js";
import { Detector } from "./detect.js";
import {
  AdviceEngine, BuddyEventMapper, BuddyStateMachine, CalibrationSession, HabitEvaluator, SILENT, SlidingWindow,
  StressScorer, defaultCalibration, extractFeatures,
} from "./analysis.js";

const $ = (id) => document.getElementById(id);
const nowSec = () => performance.now() / 1000;
const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const r2 = (x) => (x == null || Number.isNaN(x) ? null : Math.round(x * 100) / 100);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// =====================================================================
// Buddy: sprite asli aplikasi + kedip, napas, miring mengikuti kursor, dielus keluar hati.
// =====================================================================
const ANIM = { // state -> [keyframe, durasi ms, loop, efek] (mengikuti assets/cat/animations.yaml)
  idle: ["breathe", 2400, true, ""], happy: ["bounce", 1200, false, "✨"], sleepy: ["nod", 3000, true, "💤"],
  worried: ["sway", 1800, true, "💧"], alert: ["alertpop", 1500, false, "❗"], concerned: ["breathe", 2600, true, ""],
  stretch: ["stretch", 2000, false, ""], curious: ["tilt", 1600, false, "❓"], eye_care: ["slowblink", 2200, false, ""],
  sleeping: ["breathe", 4000, true, "💤"], wake_greet: ["wave", 1800, false, "👋"], celebrate: ["bounce", 2000, false, "🎉"],
};
Object.keys(ANIM).concat("idle_blink").forEach((s) => { new Image().src = `assets/cat/${s}.png`; });
const cats = [];

class Cat {
  constructor(el) {
    this.el = el;
    el.innerHTML = `<div class="cat-halo"></div><div class="cat-hop"><div class="cat-tilt"><div class="cat-anim"><img alt="Buddy"></div></div></div><div class="cat-shadow"></div><span class="cat-fx"></span>`;
    this.img = el.querySelector("img");
    this.anim = el.querySelector(".cat-anim");
    this.hopEl = el.querySelector(".cat-hop");
    this.tiltEl = el.querySelector(".cat-tilt");
    this.fx = el.querySelector(".cat-fx");
    this.eyesClosed = false;
    this.onAnimEnd = null;
    this.onPet = null;
    this.set(el.dataset.cat || "idle");
    this.blinkLoop();
    el.addEventListener("click", () => { this.pet(); this.onPet?.(); });
    cats.push(this);
  }
  set(state) {
    const [kf, ms, loop, fx] = ANIM[state] || ANIM.idle;
    this.state = state;
    this.img.src = `assets/cat/${this.eyesClosed && state === "idle" ? "idle_blink" : state}.png`;
    this.anim.style.animation = "none"; void this.anim.offsetWidth;
    this.anim.style.animation = `${kf} ${ms}ms ease-in-out ${loop ? "infinite" : "1"}`;
    this.fx.textContent = fx; this.fx.classList.toggle("on", !!fx);
    clearTimeout(this.timer);
    if (!loop) this.timer = setTimeout(() => this.onAnimEnd?.(state), ms);
  }
  closeEyes(on) { this.eyesClosed = on; if (this.state === "idle") this.img.src = `assets/cat/${on ? "idle_blink" : "idle"}.png`; }
  async blinkLoop() {
    for (;;) {
      await sleep(2200 + Math.random() * 3800);
      if (this.state !== "idle" || this.eyesClosed || this.el.closest("[hidden]")) continue;
      const times = Math.random() < 0.25 ? 2 : 1;
      for (let i = 0; i < times; i++) {
        this.img.src = "assets/cat/idle_blink.png"; await sleep(130);
        if (this.state === "idle" && !this.eyesClosed) this.img.src = "assets/cat/idle.png";
        await sleep(160);
      }
    }
  }
  hop() { this.hopEl.classList.remove("hop"); void this.hopEl.offsetWidth; this.hopEl.classList.add("hop"); setTimeout(() => this.hopEl.classList.remove("hop"), 600); }
  burst(items = ["💗", "🧡", "💖", "✨"], n = 5) {
    for (let i = 0; i < n; i++) {
      const s = document.createElement("span");
      s.className = "heart"; s.textContent = pick(items);
      s.style.setProperty("--dx", `${(Math.random() - 0.5) * 140}%`);
      s.style.setProperty("--rot", `${(Math.random() - 0.5) * 50}deg`);
      s.style.animationDelay = `${i * 70}ms`;
      this.el.appendChild(s);
      setTimeout(() => s.remove(), 1400 + i * 70);
    }
  }
  say(text, ms = 2600) {
    this.el.querySelector(".cat-say")?.remove();
    const b = document.createElement("div");
    b.className = "cat-say"; b.textContent = text;
    this.el.appendChild(b);
    setTimeout(() => b.remove(), ms);
  }
  pet() { this.hop(); this.burst(); }
}
document.querySelectorAll(".buddy-cat").forEach((el) => new Cat(el));
const catOf = (id) => cats.find((c) => c.el.id === id);

let mouseX = innerWidth / 2, tiltQueued = false;
addEventListener("pointermove", (e) => {
  mouseX = e.clientX;
  if (tiltQueued) return;
  tiltQueued = true;
  requestAnimationFrame(() => {
    tiltQueued = false;
    for (const c of cats) {
      const r = c.el.getBoundingClientRect();
      if (!r.width) continue;
      const dx = (mouseX - (r.left + r.width / 2)) / innerWidth;
      c.tiltEl.style.setProperty("--tilt", `${Math.max(-8, Math.min(8, dx * 22))}deg`);
    }
  });
});

let audio;
function beep(freq = 880, ms = 160, when = 0) {
  try {
    audio = audio || new AudioContext();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = "sine"; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, audio.currentTime + when);
    g.gain.exponentialRampToValueAtTime(0.25, audio.currentTime + when + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + when + ms / 1000);
    o.connect(g).connect(audio.destination);
    o.start(audio.currentTime + when); o.stop(audio.currentTime + when + ms / 1000 + 0.05);
  } catch { /* tanpa suara */ }
}

// =====================================================================
// State sesi
// =====================================================================
const data = { kode_studi: STUDY_CODE, waktu_mulai: new Date().toISOString(), elus_buddy: 0 };
const det = new Detector(CONFIG);
let video, mode = "idle", calib = null, calibSession = null;
let win, scorer, habit, mapper, sm, advice;
let demoStart = 0, lastTick = 0, fpsT0 = 0, fpsN = 0, fps = 0, fpsSum = 0, fpsCount = 0, lastFace = 0;
const rec = { scores: [], levels: { rendah: 0, sedang: 0, tinggi: 0 }, perclos: [], blink: [], series: [], bubbles: 0, oke: 0, eyeLong: 0, blinks: 0 };
const tried = new Set();

const ORDER = ["intro", "calib", "demo", "survey"];
function show(name) {
  document.querySelectorAll(".screen").forEach((s) => (s.hidden = s.id !== `s-${name}`));
  const i = ORDER.indexOf(name);
  document.querySelectorAll("#progress span").forEach((el, j) => {
    el.classList.toggle("on", j === i);
    el.classList.toggle("done", i < 0 || j < i);
  });
  scrollTo({ top: 0, behavior: "smooth" });
}

const MOODS = [["😄", "Segar banget"], ["🙂", "Segar"], ["😐", "Biasa"], ["😩", "Lelah"], ["😫", "Lelah banget"]];
document.querySelectorAll(".emoji-scale").forEach((el) => {
  const req = el.hasAttribute("data-required") ? " required" : "";
  el.innerHTML = MOODS.map(([e, t], i) => `<label><input type="radio" name="${el.dataset.name}" value="${i + 1}"${req}><span><em>${e}</em>${t}</span></label>`).join("");
});

// ---------------- 1. pembuka ----------------
const heroCat = document.querySelector("#s-intro .buddy-cat");
const hero = cats.find((c) => c.el === heroCat);
setTimeout(() => hero.say(heroCat.dataset.bubble, 3800), 700);
const PET_LINES = ["Meong! 💕", "Prrr… 😽", "Hehe, geli!", "Lagi, lagi! 😻", "Ayo mulai! 😺"];
for (const c of cats) c.onPet = () => { data.elus_buddy++; if (c !== demoCat) c.say(pick(PET_LINES), 1600); };

$("f-intro").addEventListener("submit", async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  data.nama = fd.get("nama").trim();
  for (const k of ["jenis_kelamin", "status", "kacamata", "jam_laptop"]) data[k] = fd.get(k);
  data.usia = Number(fd.get("usia"));
  data.lelah_sebelum = Number(fd.get("lelah_sebelum"));
  show("calib");
  await startCamera();
});

// ---------------- 2. kalibrasi ----------------
const calibCat = catOf("calib-cat");
const RING = 326.7;
async function startCamera() {
  const msg = $("calib-msg");
  try {
    msg.textContent = "Meminta izin kamera…";
    const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: "user" }, audio: false });
    video = document.createElement("video");
    video.playsInline = true; video.muted = true; video.srcObject = stream;
    await video.play();
  } catch (err) {
    console.error(err);
    msg.textContent = "Kamera tidak bisa dibuka";
    $("calib-phase").textContent = "Butuh izin kamera";
    $("calib-text").textContent = "Izinkan akses kamera lewat ikon kamera di bilah alamat, lalu muat ulang halaman. Pastikan kamera tidak sedang dipakai aplikasi lain.";
    calibCat.set("worried");
    return;
  }
  try {
    await det.load((t, p) => { $("calib-text").textContent = t; $("load-fill").style.width = `${p * 100}%`; });
  } catch (err) {
    console.error(err);
    $("calib-phase").textContent = "Model gagal dimuat";
    $("calib-text").textContent = "Periksa koneksi internet lalu muat ulang halaman, atau coba di Chrome/Edge terbaru.";
    calibCat.set("worried");
    return;
  }
  data.backend = det.backend;
  mode = "preview";
  $("loadbar").hidden = true;
  $("calib-phase").textContent = "Siap!";
  $("calib-text").innerHTML = "Hadapkan wajah ke kamera seperti saat bekerja. <b>15 detik</b> mata terbuka biasa (boleh berkedip), lalu <b>5 detik</b> pejamkan mata saat terdengar bunyi <b>ting</b>.";
  $("btn-calib").disabled = false; $("btn-skip-calib").disabled = false;
  msg.textContent = "Kamera aktif";
  calibCat.hop();
  loop();
}

$("btn-calib").addEventListener("click", () => {
  beep(660, 120);
  calibSession = new CalibrationSession(CONFIG, nowSec());
  mode = "calib"; calibPhase = "open";
  $("btn-calib").disabled = true;
  $("ring").style.strokeDashoffset = RING;
});
$("btn-skip-calib").addEventListener("click", () => finishCalibration(null));

let calibPhase = "";
function calibStep(f, t, out) {
  calibSession.add(f);
  const ph = calibSession.phase(t);
  const left = Math.ceil(calibSession.total - (t - calibSession.start));
  $("ring").style.strokeDashoffset = RING * (1 - calibSession.progress(t));
  const msg = $("calib-msg");
  if (ph !== calibPhase) {
    if (ph === "closed") { beep(880, 260); calibCat.closeEyes(true); }
    if (ph === "done") { beep(988, 140); beep(1319, 220, 0.16); calibCat.closeEyes(false); }
    calibPhase = ph;
  }
  msg.classList.toggle("big", ph === "closed");
  if (ph === "open") {
    $("calib-phase").textContent = `Mata terbuka… ${left - calibSession.closedSec}`;
    msg.textContent = f.ear_mean == null ? "Wajah belum terlihat, hadapkan ke kamera" : "Bagus, tetap seperti ini";
  } else if (ph === "closed") {
    $("calib-phase").textContent = `Pejamkan mata… ${left}`;
    msg.textContent = `Pejamkan mata… ${left}`;
  }
  draw($("cv-calib"), out, null);
  if (ph !== "done") return;
  msg.classList.remove("big");
  const res = calibSession.result();
  if (res) { msg.textContent = "Kalibrasi berhasil ✓"; calibCat.set("happy"); setTimeout(() => finishCalibration(res), 700); mode = "preview"; return; }
  mode = "preview";
  msg.textContent = "Kalibrasi belum berhasil";
  $("calib-phase").textContent = "Coba sekali lagi, ya";
  $("calib-text").textContent = "Wajah kurang terlihat atau mata kurang terpejam. Pastikan cahaya cukup dan wajah menghadap kamera. Atau lewati saja.";
  calibCat.set("worried");
  $("btn-calib").disabled = false; $("btn-calib").textContent = "Ulangi kalibrasi";
}

function finishCalibration(result) {
  calib = result || defaultCalibration(CONFIG);
  data.kalibrasi_ok = result ? "ya" : "tidak";
  data.ear_terbuka = r2(calib.open_ear); data.ear_tertutup = r2(calib.closed_ear); data.ear_ambang = r2(calib.ear_threshold);
  startDemo();
}

// ---------------- loop utama ----------------
async function loop() {
  if (mode === "done") return;
  const t = nowSec();
  let out = null;
  try { out = await det.process(video, Math.round(performance.now())); } catch (err) { console.error(err); }
  if (out) {
    const f = extractFeatures(t, out.lm, out.faces, out.pose, CONFIG);
    if (f.user_present) lastFace = t;
    fpsN++;
    if (t - fpsT0 >= 1) { fps = fpsN / (t - fpsT0); fpsT0 = t; fpsN = 0; }
    if (mode === "calib") calibStep(f, t, out);
    else if (mode === "demo") demoStep(f, t, out);
    else draw($("cv-calib"), out, null);
  }
  requestAnimationFrame(loop);
}

// ---------------- 3. coba ----------------
const demoCat = catOf("demo-cat");
function startDemo() {
  win = new SlidingWindow(CONFIG, calib.ear_threshold);
  scorer = new StressScorer(CONFIG);
  habit = new HabitEvaluator(CONFIG, calib);
  mapper = new BuddyEventMapper(CONFIG);
  sm = new BuddyStateMachine();
  advice = new AdviceEngine(CONFIG, ADVICE);
  demoCat.onAnimEnd = (name) => { const tr = sm.animationFinished(name); if (tr) demoCat.set(tr.state); };
  demoCat.onPet = () => {
    data.elus_buddy++;
    const tr = sm.handle("click");
    if (tr) demoCat.set(tr.state);
    const a = advice.pick("click", nowSec(), true);
    if (a) say(a.text, { buttons: false });
  };
  demoStart = lastTick = nowSec();
  mode = "demo";
  show("demo");
  renderIndicators(null, null);
  demoCat.set("wake_greet");
  say(`Hai ${firstName()}! Aku Buddy. Coba-coba saja sesukamu, ya. Aku ikut bereaksi 😺`, { buttons: false });
}
const firstName = () => (data.nama || "").split(/\s+/)[0] || "kamu";

let closedRunStart = null, prevYawns = 0, prevHand = 0;
function demoStep(f, t, out) {
  const s = win.add(f);
  habit.observe(f);
  if (s.closed && closedRunStart == null) closedRunStart = t;
  if (!s.closed && closedRunStart != null) {
    const d = t - closedRunStart;
    closedRunStart = null;
    if (d >= 1.2) { rec.eyeLong++; feedback("pejam", "😌 Mata terpejam lama terdeteksi"); }
    else if (d >= CONFIG.ear.blink_min_ms / 1000 && d < CONFIG.ear.microsleep_ms / 1000) {
      rec.blinks++;
      const b = $("m-blink"); b.textContent = `kedip ${rec.blinks}`; b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump");
    }
  }
  if (win.totalHand > prevHand) { prevHand = win.totalHand; feedback("dahi", "🤚 Tangan di dahi terdeteksi"); }
  if (t - lastTick >= 1) { lastTick = t; tick(t); }
  draw($("cv-demo"), out, s);
  $("m-timer").textContent = `⏱ ${fmt(t - demoStart)}`;
  $("m-fps").textContent = `${fps.toFixed(0)} FPS`;
  const eye = $("m-eye");
  eye.textContent = !out.lm.face_found ? "wajah: tidak terlihat" : s.closed ? "mata: tertutup" : "mata: terbuka";
  eye.className = `pill ${!out.lm.face_found ? "" : s.closed ? "closed" : "open"}`;
  const msg = $("demo-msg");
  msg.hidden = t - lastFace < 2;
  msg.textContent = "Wajahmu tidak terlihat. Hadapkan ke kamera, ya.";
}

function feedback(key, text) {
  toast(text);
  demoCat.hop();
  demoCat.burst([key === "menguap" ? "🥱" : key === "dahi" ? "🤚" : "😌"], 1);
  const card = document.querySelector(`[data-try="${key}"]`);
  if (card && !tried.has(key)) { tried.add(key); card.classList.add("ok"); }
}
function toast(text) {
  const el = document.createElement("div");
  el.className = "toast"; el.textContent = text;
  $("toasts").appendChild(el);
  setTimeout(() => el.remove(), 2700);
}

function tick(t) {
  if (fps > 0) { fpsSum += fps; fpsCount++; }
  const st = win.stats(t);
  if (win.totalYawns > prevYawns) { prevYawns = win.totalYawns; feedback("menguap", "🥱 Menguap terdeteksi"); }
  const { presence, alerts } = habit.tick(t, st);
  const triggers = [];
  for (const p of presence) triggers.push(...mapper.onPresence(p));
  let snap = null;
  if (!habit.away) snap = scorer.update(st, t);
  if (snap) {
    triggers.push(...mapper.onSnapshot(snap));
    rec.scores.push(snap.score); rec.levels[snap.level]++; rec.perclos.push(st.perclos);
    if (st.blink_rate != null) rec.blink.push(st.blink_rate);
    if (rec.scores.length % 5 === 0) rec.series.push(Math.round(snap.score));
  }
  triggers.push(...mapper.tick(t), ...alerts);
  for (const tr of triggers) trigger(tr, t);
  renderScore(snap, st);
  const el = t - demoStart;
  $("finish-hint").textContent = !rec.scores.length
    ? `Skor muncul setelah ±20 detik (${Math.max(0, 20 - Math.floor(el))} s lagi)`
    : el < SUGGESTED_DEMO_SEC ? "Makin lama mencoba, makin terlihat perubahannya." : "Sudah cukup? Lanjut kapan saja 👉";
}

function renderScore(snap, st) {
  if (!snap) {
    if (habit.away) { $("level").textContent = "tidak di depan kamera"; $("level").className = "level"; }
    renderIndicators(null, st);
    return;
  }
  $("score").textContent = Math.round(snap.score);
  $("g-num").classList.remove("wait");
  $("needle").style.transform = `rotate(${-90 + 1.8 * Math.min(100, snap.score)}deg)`;
  $("level").textContent = snap.level;
  $("level").className = `level ${snap.level}`;
  renderIndicators(snap, st);
  drawSpark();
}

const IND = [
  ["perclos", "😌 Mata terpejam lama", (s) => `${Math.round(s.perclos * 100)}%`],
  ["blink", "👁️ Kedipan tak normal", (s) => (s.blink_rate == null ? "–" : `${Math.round(s.blink_rate)}/menit`)],
  ["yawn", "🥱 Menguap", (s) => `${s.yawn_count}×/menit`],
  ["hand", "🤚 Tangan di dahi", (s) => `${s.hand_forehead_count}×/menit`],
  ["motion", "↔️ Gerak kepala", (s) => s.trajectory_motion.toFixed(3)],
];
function renderIndicators(snap, st) {
  $("indicators").innerHTML = IND.map(([k, label, val]) => {
    const w = snap ? Math.round(snap.norm[k] * 100) : 0;
    return `<span class="${w >= 50 ? "lit" : ""}">${label}</span><div class="b"><div style="width:${w}%"></div></div><span class="v">${st && st.span_sec ? val(st) : "–"}</span>`;
  }).join("");
}

function drawSpark() {
  const c = $("spark"), ctx = c.getContext("2d"), dpr = devicePixelRatio || 1;
  const W = (c.width = c.clientWidth * dpr), H = (c.height = 56 * dpr);
  const pts = rec.scores.slice(-180);
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "rgba(155,52,19,.05)"; ctx.fillRect(0, H * 0.35, W, H * 0.3);
  if (pts.length < 2) return;
  const xy = (v, i) => [(i / (pts.length - 1)) * W, H - (Math.min(100, v) / 100) * (H - 4) - 2];
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "rgba(244,165,74,.35)"); grad.addColorStop(1, "rgba(244,165,74,0)");
  ctx.beginPath(); pts.forEach((v, i) => { const [x, y] = xy(v, i); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fillStyle = grad; ctx.fill();
  ctx.beginPath(); pts.forEach((v, i) => { const [x, y] = xy(v, i); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
  ctx.strokeStyle = "#9b3413"; ctx.lineWidth = 2.2 * dpr; ctx.lineJoin = "round"; ctx.stroke();
}

// ---------------- buddy: mesin status + saran (logika asli) ----------------
function trigger(tr, t) {
  const res = sm.handle(tr);
  if (res) demoCat.set(res.state);
  if (!SILENT.has(tr) && (res || tr.startsWith("stress_") || tr === "user_returned")) {
    const a = advice.pick(tr, t);
    if (a) { rec.bubbles++; say(a.text, { key: a.key, severity: a.severity }); }
  }
}
let bubbleTimer = null, typeTimer = null, bubbleKey = null;
const IDLE_LINES = ["Aku tetap di sini menemanimu 😺", "Lanjut coba-coba, aku memperhatikan 👀", "Kalau capek, istirahat sebentar ya 🧡"];
function say(text, { key = null, severity = 1, buttons = true } = {}) {
  if (bubbleKey) closeBubble("abaikan", true);
  bubbleKey = key;
  const b = $("bubble"), p = $("bubble-text");
  b.className = `bubble sev${severity}`; void b.offsetWidth; b.classList.add("new");
  $("bubble-btn").hidden = !(buttons && key);
  clearInterval(typeTimer);
  let i = 0;
  p.textContent = "";
  typeTimer = setInterval(() => { p.textContent = text.slice(0, ++i); if (i >= text.length) clearInterval(typeTimer); }, 22);
  clearTimeout(bubbleTimer);
  bubbleTimer = setTimeout(() => closeBubble("abaikan"), (key ? CONFIG.buddy.bubble_sec : 7) * 1000);
}
function closeBubble(resp, silent = false) {
  clearTimeout(bubbleTimer);
  if (bubbleKey) {
    advice.response(bubbleKey, resp);
    if (resp === "oke") { rec.oke++; const tr = sm.handle("advice_done"); if (tr) demoCat.set(tr.state); demoCat.burst(["👍", "🧡"], 2); }
  }
  bubbleKey = null;
  $("bubble-btn").hidden = true;
  if (!silent) { clearInterval(typeTimer); $("bubble").className = "bubble"; $("bubble-text").textContent = pick(IDLE_LINES); }
}
$("b-ok").addEventListener("click", () => closeBubble("oke"));
$("b-later").addEventListener("click", () => closeBubble("abaikan"));

// ---------------- gambar di video ----------------
const EYE_IDX = [33, 160, 158, 133, 153, 144, 362, 385, 387, 263, 373, 380];
const MOUTH_IDX = [78, 308, 13, 14];
const BOX_COLOR = { mata_tertutup: "#e3866a", mata_terbuka: "#7fd19b", menguap: "#f4a54a" };
function draw(canvas, out, sample) {
  const src = det.frame;
  if (canvas.width !== src.width) { canvas.width = src.width; canvas.height = src.height; }
  const ctx = canvas.getContext("2d");
  ctx.drawImage(src, 0, 0);
  if (out.pts) {
    ctx.fillStyle = "#ffd9a8";
    for (const i of EYE_IDX) { const [x, y] = out.pts[i]; ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 7); ctx.fill(); }
    ctx.fillStyle = "#f4a54a";
    for (const i of MOUTH_IDX) { const [x, y] = out.pts[i]; ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 7); ctx.fill(); }
  }
  ctx.font = "800 14px Nunito, system-ui"; ctx.lineWidth = 2.5;
  for (const [name, b] of Object.entries(out.faces.boxes)) {
    ctx.strokeStyle = ctx.fillStyle = BOX_COLOR[name];
    ctx.beginPath(); ctx.roundRect(b[0], b[1], b[2] - b[0], b[3] - b[1], 8); ctx.stroke();
    ctx.fillText(`${name.replace("_", " ")} ${out.faces.conf[name].toFixed(2)}`, b[0] + 2, Math.max(16, b[1] - 6));
  }
  if (out.lm.face_found && sample === null) {
    ctx.fillStyle = "rgba(28,25,23,.55)"; ctx.beginPath(); ctx.roundRect(10, 10, 112, 26, 13); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.fillText(`EAR ${out.lm.ear_mean.toFixed(3)}`, 22, 28);
  }
}

// ---------------- 4. kuesioner: satu pertanyaan per layar ----------------
const SUS = [
  "Saya rasa saya akan sering menggunakan aplikasi ini.",
  "Saya merasa aplikasi ini rumit tanpa perlu.",
  "Saya merasa aplikasi ini mudah digunakan.",
  "Saya rasa saya butuh bantuan orang yang paham teknis untuk bisa menggunakan aplikasi ini.",
  "Saya merasa fungsi-fungsi dalam aplikasi ini terpadu dengan baik.",
  "Saya merasa ada terlalu banyak hal yang tidak konsisten dalam aplikasi ini.",
  "Saya rasa kebanyakan orang akan cepat belajar menggunakan aplikasi ini.",
  "Saya merasa aplikasi ini sangat merepotkan untuk digunakan.",
  "Saya merasa sangat percaya diri saat menggunakan aplikasi ini.",
  "Saya perlu mempelajari banyak hal sebelum bisa menggunakan aplikasi ini.",
];
const EXTRA = [
  ["kesesuaian_level", "Level stres/kelelahan yang ditampilkan sesuai dengan yang saya rasakan."],
  ["respons_deteksi", "Aplikasi bereaksi dengan tepat saat saya memejamkan mata, menguap, atau memegang dahi."],
  ["kejelasan_saran", "Saran dari Buddy jelas dan mudah dipahami."],
  ["kepercayaan_saran", "Saran dari Buddy sesuai dengan kondisi saya saat itu."],
  ["gangguan", "Kemunculan Buddy dan sarannya mengganggu pekerjaan saya."],
  ["kelucuan", "Buddy menyenangkan dan membuat saya mau memperhatikan sarannya."],
  ["rasa_aman_privasi", "Saya merasa aman karena video diproses di perangkat saya sendiri."],
  ["ingin_memakai_lagi", "Saya mau memakai aplikasi ini saat belajar atau bekerja di depan laptop."],
];
const QS = [
  ...SUS.map((text, i) => ({ name: `sus_${i + 1}`, sec: "Kegunaan aplikasi", text, type: "agree" })),
  ...EXTRA.map(([name, text]) => ({ name, sec: "Pengalaman dengan Buddy", text, type: "agree" })),
  { name: "lelah_sesudah", sec: "Kondisimu", text: "Gimana kondisimu sekarang, setelah mencoba?", type: "mood" },
  { name: "komentar", sec: "Terakhir", text: "Ada kritik atau saran untuk Stress Buddy? (boleh dikosongkan)", type: "text" },
];
const AGREE = ["Sangat tidak setuju", "Tidak setuju", "Netral", "Setuju", "Sangat setuju"];
const answers = {};
const surveyCat = catOf("survey-cat");
let qi = 0, advancing = false;

function renderQ(dir = "fwd") {
  const q = QS[qi];
  $("qbar-fill").style.width = `${(qi / QS.length) * 100}%`;
  $("q-count").textContent = `Pertanyaan ${qi + 1} dari ${QS.length}`;
  let body;
  if (q.type === "text") {
    body = `<textarea id="q-text" maxlength="1000" placeholder="Tulis di sini…"></textarea>`;
  } else {
    const opts = q.type === "mood" ? MOODS.map(([e, t]) => `<em>${e}</em><span>${t}</span>`) : AGREE.map((t, i) => `<b>${i + 1}</b><span>${t}</span>`);
    body = `<div class="likert">${opts.map((o, i) => `<button type="button" data-v="${i + 1}" class="${answers[q.name] === i + 1 ? "sel" : ""}">${o}</button>`).join("")}</div>`;
  }
  $("q-card").innerHTML = `<div class="q-anim ${dir === "back" ? "back" : ""}"><span class="q-sec">${q.sec}</span><p class="q-text">${q.text}</p>${body}<p class="q-done-err" id="q-err" hidden></p></div>`;
  $("q-back").style.visibility = qi ? "visible" : "hidden";
  const last = qi === QS.length - 1;
  $("q-next").hidden = !(last || answers[q.name] != null);
  $("q-next").innerHTML = last ? "Kirim jawaban <span>✓</span>" : "Lanjut <span>→</span>";
  $("q-card").querySelectorAll(".likert button").forEach((b) => b.addEventListener("click", () => choose(Number(b.dataset.v))));
  if (last) { $("q-text").value = answers.komentar || ""; $("q-text").focus(); }
}
function choose(v) {
  if (advancing) return;
  const q = QS[qi];
  answers[q.name] = v;
  $("q-card").querySelectorAll(".likert button").forEach((b) => b.classList.toggle("sel", Number(b.dataset.v) === v));
  surveyCat.hop();
  advancing = true;
  setTimeout(() => { advancing = false; next(); }, 320);
}
function next() {
  const q = QS[qi];
  if (q.type === "text") { answers.komentar = $("q-text").value.trim(); return submitSurvey(); }
  if (answers[q.name] == null) return;
  qi++;
  if (qi === Math.floor(QS.length / 2)) surveyCat.say("Setengah jalan! 💪", 2200);
  if (qi === QS.length - 1) surveyCat.say("Tinggal satu lagi! 🎉", 2200);
  renderQ();
}
function back() {
  if (!qi) return;
  if (QS[qi].type === "text") answers.komentar = $("q-text").value.trim();
  qi--; renderQ("back");
}
$("q-next").addEventListener("click", next);
$("q-back").addEventListener("click", back);
addEventListener("keydown", (e) => {
  if ($("s-survey").hidden) return;
  if (e.target.tagName === "BUTTON" && (e.key === "Enter" || e.key === " ")) return; // tombol sudah menangani klik sendiri
  const typing = e.target.tagName === "TEXTAREA";
  if (!typing && /^[1-5]$/.test(e.key) && QS[qi].type !== "text") choose(Number(e.key));
  else if (!typing && (e.key === "ArrowLeft" || e.key === "Backspace")) { e.preventDefault(); back(); }
  else if (!typing && (e.key === "Enter" || e.key === "ArrowRight")) next();
});

$("btn-finish").addEventListener("click", () => {
  mode = "done";
  video?.srcObject?.getTracks().forEach((tr) => tr.stop());
  clearTimeout(bubbleTimer);
  const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
  const n = rec.scores.length || 1;
  Object.assign(data, {
    durasi_demo_detik: Math.round(nowSec() - demoStart),
    skor_rata: r2(avg(rec.scores)), skor_maks: r2(rec.scores.length ? Math.max(...rec.scores) : null),
    skor_akhir: r2(rec.scores.at(-1)), level_akhir: scorer.level,
    persen_rendah: r2((100 * rec.levels.rendah) / n), persen_sedang: r2((100 * rec.levels.sedang) / n), persen_tinggi: r2((100 * rec.levels.tinggi) / n),
    perclos_rata: r2(avg(rec.perclos)), kedip_per_menit_rata: r2(avg(rec.blink)), kedip_total: rec.blinks,
    menguap_total: win.totalYawns, tangan_dahi_total: win.totalHand, pejam_lama_total: rec.eyeLong,
    saran_tampil: rec.bubbles, saran_oke: rec.oke,
    coba_terdeteksi: [...tried].join(","), fps_rata: r2(fpsCount ? fpsSum / fpsCount : null),
    skor_tiap_5_detik: rec.series.join(" "),
    perangkat: navigator.userAgentData?.platform || navigator.platform, browser: browserName(),
  });
  show("survey");
  qi = 0; renderQ();
  surveyCat.say(`Terima kasih sudah mencoba, ${firstName()}! 😺`, 2600);
});

function browserName() {
  const b = navigator.userAgentData?.brands?.find((x) => !/Not.A.Brand|Chromium/.test(x.brand));
  if (b) return `${b.brand} ${b.version}`;
  const m = navigator.userAgent.match(/(Firefox|Edg|Chrome|Safari)\/(\d+)/);
  return m ? `${m[1]} ${m[2]}` : "lainnya";
}

async function submitSurvey() {
  const missing = QS.filter((q) => q.type !== "text" && answers[q.name] == null);
  if (missing.length) { qi = QS.indexOf(missing[0]); renderQ("back"); $("q-err").hidden = false; $("q-err").textContent = "Pertanyaan ini belum dijawab."; return; }
  for (const q of QS) data[q.name] = answers[q.name] ?? "";
  let sus = 0;
  for (let i = 1; i <= 10; i++) sus += i % 2 ? data[`sus_${i}`] - 1 : 5 - data[`sus_${i}`];
  data.sus_skor = sus * 2.5;
  data.waktu_selesai = new Date().toISOString();
  $("q-next").disabled = true; $("q-next").innerHTML = "Mengirim…";
  const sent = await submit(data);
  localStorage.setItem(`stressbuddy_${data.waktu_mulai}`, JSON.stringify(data));
  showDone(sent);
}
// sendBeacon: langsung diserahkan ke browser dan tetap terkirim walau tab segera ditutup.
// Apps Script menjawab dengan redirect yang lambat, jadi fetch hanya cadangan.
async function submit(payload) {
  if (!SHEET_ENDPOINT) return false;
  const body = JSON.stringify(payload);
  try {
    if (navigator.sendBeacon?.(SHEET_ENDPOINT, new Blob([body], { type: "text/plain;charset=utf-8" }))) return true;
  } catch (err) { console.warn("sendBeacon gagal", err); }
  try {
    await fetch(SHEET_ENDPOINT, { method: "POST", mode: "no-cors", keepalive: body.length < 60000, headers: { "Content-Type": "text/plain;charset=utf-8" }, body });
    return true;
  } catch (err) { console.error(err); return false; }
}

// ---------------- 5. selesai ----------------
function showDone(sent) {
  show("done");
  $("qbar-fill").style.width = "100%";
  $("done-title").textContent = `Terima kasih, ${firstName()}!`;
  $("done-text").innerHTML = sent
    ? `<span class="sent">Jawaban terkirim ✓</span><br>Kamu sudah membantu penelitian kami. Halaman ini boleh ditutup.`
    : `<span class="sent warn">Belum terkirim</span><br>Unduh salinan jawaban di bawah, lalu kirimkan ke peneliti, ya.`;
  const tile = (v, l) => `<div><b>${v ?? "–"}</b><span>${l}</span></div>`;
  $("summary").innerHTML = tile(data.skor_rata == null ? null : Math.round(data.skor_rata), "rata-rata skor stresmu")
    + tile(data.kedip_total, "kedipan terdeteksi")
    + tile(data.sus_skor, "skor SUS darimu");
  catOf("done-cat").set("celebrate");
  confetti();
}
$("btn-download").addEventListener("click", () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: "application/json" }));
  a.download = `jawaban_stress_buddy_${data.waktu_mulai.slice(0, 19).replace(/[:T]/g, "-")}.json`;
  a.click();
});

function confetti() {
  const c = $("confetti"), ctx = c.getContext("2d");
  c.width = innerWidth; c.height = innerHeight;
  const colors = ["#9b3413", "#f4a54a", "#fdebd8", "#7fd19b", "#e3866a", "#f6c787"];
  const ps = Array.from({ length: 140 }, () => ({
    x: Math.random() * c.width, y: -20 - Math.random() * c.height * 0.5, w: 6 + Math.random() * 6, h: 8 + Math.random() * 8,
    vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 3, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.2, c: pick(colors),
  }));
  const t0 = performance.now();
  (function frame(t) {
    ctx.clearRect(0, 0, c.width, c.height);
    for (const p of ps) {
      p.x += p.vx; p.y += p.vy; p.r += p.vr; p.vy += 0.02;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
    }
    if (t - t0 < 5000) requestAnimationFrame(frame); else ctx.clearRect(0, 0, c.width, c.height);
  })(t0);
}

show("intro");
if (!SHEET_ENDPOINT) console.warn("SHEET_ENDPOINT kosong: jawaban tidak akan terkirim (lihat web/README.md).");
