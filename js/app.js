import { CONFIG, ADVICE } from "./generated.js";
import { MIN_DEMO_SEC, SHEET_ENDPOINT, STUDY_CODE, SUGGESTED_DEMO_SEC } from "./settings.js";
import { Detector } from "./detect.js";
import {
  AdviceEngine, BuddyEventMapper, BuddyStateMachine, CalibrationSession, HabitEvaluator, SILENT, SlidingWindow,
  StressScorer, defaultCalibration, extractFeatures,
} from "./analysis.js";

const $ = (id) => document.getElementById(id);
const nowSec = () => performance.now() / 1000;
const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const r2 = (x) => (x == null || Number.isNaN(x) ? null : Math.round(x * 100) / 100);

// ---------------- state ----------------
const data = { kode_studi: STUDY_CODE, waktu_mulai: new Date().toISOString() };
const det = new Detector(CONFIG);
let video, mode = "idle", calib = null, calibSession = null;
let win, scorer, habit, mapper, sm, advice;
let demoStart = 0, lastTick = 0, frames = 0, fpsT0 = 0, fpsN = 0, fps = 0, fpsSum = 0, fpsCount = 0;
let lastFace = 0;
const rec = { scores: [], levels: { rendah: 0, sedang: 0, tinggi: 0 }, perclos: [], blink: [], series: [], bubbles: 0, oke: 0, eyeLong: 0 };

// ---------------- navigation ----------------
const ORDER = ["intro", "calib", "demo", "survey"];
function show(name) {
  document.querySelectorAll(".screen").forEach((s) => (s.hidden = s.id !== `s-${name}`));
  const i = ORDER.indexOf(name);
  document.querySelectorAll("#steps li").forEach((li, j) => {
    li.classList.toggle("on", j === i);
    li.classList.toggle("done", i < 0 || j < i);
  });
  window.scrollTo(0, 0);
}

function scaleOpts(container, name) {
  const req = container.closest("#f-intro") ? " required" : ""; // kuesioner divalidasi sendiri agar butir kosong ditandai
  container.innerHTML = [1, 2, 3, 4, 5].map((v) => `<label><input type="radio" name="${name}" value="${v}"${req}><span>${v}</span></label>`).join("");
}
document.querySelectorAll(".opts[data-name]").forEach((el) => scaleOpts(el, el.dataset.name));

// ---------------- 1. intro ----------------
$("f-intro").addEventListener("submit", async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  for (const k of ["jenis_kelamin", "status", "kacamata", "jam_laptop"]) data[k] = fd.get(k);
  data.usia = Number(fd.get("usia"));
  data.lelah_sebelum = Number(fd.get("lelah_sebelum"));
  show("calib");
  await startCamera();
});

async function startCamera() {
  const msg = $("calib-msg");
  try {
    msg.textContent = "Meminta izin kamera…";
    const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: "user" }, audio: false });
    video = document.createElement("video");
    video.playsInline = true; video.muted = true; video.srcObject = stream;
    await video.play();
  } catch (err) {
    msg.textContent = "Kamera tidak bisa dibuka.";
    $("calib-text").innerHTML = "Izinkan akses kamera untuk situs ini (ikon kamera di bilah alamat), lalu muat ulang halaman. Pastikan kamera tidak sedang dipakai aplikasi lain.";
    console.error(err);
    return;
  }
  try {
    await det.load((t, p) => { $("calib-text").textContent = t; $("calib-bar").style.width = `${p * 100}%`; });
  } catch (err) {
    console.error(err);
    $("calib-text").textContent = "Model gagal dimuat. Periksa koneksi internet lalu muat ulang halaman, atau coba di Chrome/Edge terbaru.";
    return;
  }
  data.backend = det.backend;
  mode = "preview";
  $("calib-bar").style.width = "0%";
  $("calib-text").innerHTML = "Posisikan wajah di tengah kamera seperti saat bekerja. Kalibrasi 20 detik: <b>15 detik mata terbuka normal</b> (boleh berkedip), lalu <b>5 detik mata terpejam</b> saat diminta.";
  $("btn-calib").disabled = false;
  msg.textContent = "Kamera aktif";
  loop();
}

$("btn-calib").addEventListener("click", () => {
  calibSession = new CalibrationSession(CONFIG, nowSec());
  mode = "calib";
  $("btn-calib").disabled = true;
  $("btn-skip-calib").hidden = true;
});
$("btn-skip-calib").addEventListener("click", () => finishCalibration(null));

function finishCalibration(result) {
  calib = result || defaultCalibration(CONFIG);
  data.kalibrasi_ok = result ? "ya" : "tidak";
  data.ear_terbuka = r2(calib.open_ear); data.ear_tertutup = r2(calib.closed_ear); data.ear_ambang = r2(calib.ear_threshold);
  startDemo();
}

// ---------------- 2. main loop ----------------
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

function calibStep(f, t, out) {
  calibSession.add(f);
  const ph = calibSession.phase(t);
  $("calib-bar").style.width = `${calibSession.progress(t) * 100}%`;
  const left = Math.ceil(calibSession.total - (t - calibSession.start));
  const msg = $("calib-msg");
  msg.classList.toggle("big", ph === "closed");
  if (ph === "open") msg.textContent = f.ear_mean == null ? "Wajah belum terlihat, hadapkan wajah ke kamera" : `Mata terbuka normal… ${left - calibSession.closedSec} s`;
  else if (ph === "closed") msg.textContent = `Pejamkan mata… ${left}`;
  draw($("cv-calib"), out, null);
  if (ph === "done") {
    msg.classList.remove("big");
    const res = calibSession.result();
    if (res) { msg.textContent = "Kalibrasi berhasil"; finishCalibration(res); return; }
    mode = "preview";
    msg.textContent = "Kalibrasi gagal";
    $("calib-text").innerHTML = "Wajah kurang terlihat atau mata kurang terpejam. Pastikan cahaya cukup dan wajah menghadap kamera, lalu ulangi.";
    $("btn-calib").disabled = false; $("btn-calib").textContent = "Ulangi kalibrasi";
    $("btn-skip-calib").hidden = false;
  }
}

// ---------------- 3. demo ----------------
const TASKS = [
  { id: "normal", text: "Duduk dan bekerja seperti biasa ±1 menit", sub: "Skor muncul setelah 20 detik data terkumpul.", done: () => rec.scores.length >= 40 },
  { id: "pejam", text: "Pejamkan mata ±2 detik, ulangi 3 kali", sub: "Seperti mata berat karena mengantuk.", done: () => rec.eyeLong >= 3 },
  { id: "menguap", text: "Menguap atau buka mulut lebar ±2 detik", done: () => win.totalYawns >= 1 },
  { id: "dahi", text: "Taruh tangan di dahi beberapa detik", sub: "Seperti sedang pusing atau berpikir keras.", done: () => win.totalHand >= 1 },
  { id: "buddy", text: "Perhatikan ekspresi dan saran Buddy di bawah video", sub: "Klik Buddy kalau mau menyapa.", done: () => rec.bubbles >= 1 },
];
let tasksDone = new Set();
function renderTasks() {
  $("tasks").innerHTML = TASKS.map((t) => `<li class="${tasksDone.has(t.id) ? "ok" : ""}">${t.text}${t.sub ? `<small>${t.sub}</small>` : ""}</li>`).join("");
}

function startDemo() {
  win = new SlidingWindow(CONFIG, calib.ear_threshold);
  scorer = new StressScorer(CONFIG);
  habit = new HabitEvaluator(CONFIG, calib);
  mapper = new BuddyEventMapper(CONFIG);
  sm = new BuddyStateMachine();
  advice = new AdviceEngine(CONFIG, ADVICE);
  demoStart = lastTick = nowSec();
  mode = "demo";
  show("demo");
  renderTasks();
  renderIndicators(null);
  setCat("idle");
  say({ text: "Hai, aku Buddy! Aku menemanimu selama uji coba ini. Kerjakan daftar di samping, ya.", severity: 1, key: "hai" }, true);
}

let closedRunStart = null;
function demoStep(f, t, out) {
  const s = win.add(f);
  habit.observe(f);
  if (s.closed && closedRunStart == null) closedRunStart = t;
  if (!s.closed && closedRunStart != null) { if (t - closedRunStart >= 1.2) rec.eyeLong++; closedRunStart = null; }
  if (t - lastTick >= 1) { lastTick = t; tick(t); }
  draw($("cv-demo"), out, s);
  const el = nowSec() - demoStart;
  $("m-timer").textContent = fmt(el);
  $("m-fps").textContent = `${fps.toFixed(1)} FPS`;
  $("m-face").textContent = out.lm.face_found ? "wajah terdeteksi" : "wajah tidak terlihat";
  const msg = $("demo-msg");
  msg.hidden = t - lastFace < 2;
  msg.textContent = "Wajah tidak terlihat. Hadapkan wajah ke kamera.";
}

function tick(t) {
  if (fps > 0) { fpsSum += fps; fpsCount++; }
  const st = win.stats(t);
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
  for (const task of TASKS) if (!tasksDone.has(task.id) && task.done()) tasksDone.add(task.id);
  renderTasks();
  const el = t - demoStart;
  const ready = el >= MIN_DEMO_SEC;
  $("btn-finish").disabled = !ready;
  $("finish-hint").textContent = ready
    ? el < SUGGESTED_DEMO_SEC ? `Boleh selesai sekarang. Disarankan sampai ${fmt(SUGGESTED_DEMO_SEC)}.` : "Terima kasih, silakan lanjut ke kuesioner."
    : `Tombol aktif setelah ${fmt(MIN_DEMO_SEC)} (sisa ${fmt(MIN_DEMO_SEC - el)}).`;
}

function renderScore(snap, st) {
  if (!snap) {
    if (habit.away) { $("level").textContent = "tidak di depan kamera"; $("level").className = "level"; }
    renderIndicators(null, st);
    return;
  }
  $("score").textContent = Math.round(snap.score);
  $("gauge").style.left = `calc(${Math.min(100, snap.score)}% - 2px)`;
  $("level").textContent = snap.level;
  $("level").className = `level ${snap.level}`;
  renderIndicators(snap, st);
  drawSpark();
}

const IND = [
  ["perclos", "Mata terpejam lama (PERCLOS)", (s) => `${Math.round(s.perclos * 100)}%`],
  ["blink", "Kedipan tidak normal", (s) => (s.blink_rate == null ? "–" : `${Math.round(s.blink_rate)}/menit`)],
  ["yawn", "Menguap", (s) => `${s.yawn_count}× /menit`],
  ["hand", "Tangan di dahi", (s) => `${s.hand_forehead_count}× /menit`],
  ["motion", "Gerak kepala", (s) => s.trajectory_motion.toFixed(3)],
];
function renderIndicators(snap, st) {
  $("indicators").innerHTML = IND.map(([k, label, val]) => {
    const w = snap ? Math.round(snap.norm[k] * 100) : 0;
    return `<span>${label}</span><div class="b"><div style="width:${w}%"></div></div><span class="v">${st ? val(st) : "–"}</span>`;
  }).join("");
}

function drawSpark() {
  const c = $("spark"), ctx = c.getContext("2d");
  const W = (c.width = c.clientWidth * devicePixelRatio), H = (c.height = 60 * devicePixelRatio);
  const pts = rec.scores.slice(-180);
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "rgba(0,0,0,.04)";
  ctx.fillRect(0, H * (1 - 0.65), W, H * 0.3);
  if (pts.length < 2) return;
  ctx.strokeStyle = "#2f5d8a"; ctx.lineWidth = 2 * devicePixelRatio; ctx.beginPath();
  pts.forEach((v, i) => { const x = (i / (pts.length - 1)) * W, y = H - (Math.min(100, v) / 100) * H; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
  ctx.stroke();
}

// ---------------- buddy ----------------
const ANIM = {
  idle: ["breathe", 2400, true, ""], happy: ["bounce", 1200, false, "✨"], sleepy: ["nod", 3000, true, "💤"],
  worried: ["sway", 1800, true, "💧"], alert: ["pop", 1500, false, "❗"], concerned: ["breathe", 2600, true, ""],
  stretch: ["stretch", 2000, false, ""], curious: ["tilt", 1600, false, "❓"], eye_care: ["blink", 2200, false, "👁"],
  sleeping: ["breathe", 4000, true, "💤"], wake_greet: ["wave", 1800, false, "👋"], celebrate: ["bounce", 2000, false, "🎉"],
};
let animTimer = null;
function setCat(state) {
  const [kf, ms, loopy, fx] = ANIM[state];
  const img = $("cat");
  img.src = `assets/cat/${state}.png`;
  img.style.animation = "none"; void img.offsetWidth;
  img.style.animation = `${kf} ${ms}ms ease-in-out ${loopy ? "infinite" : "1"}`;
  $("fx").textContent = fx; $("fx").classList.toggle("on", !!fx);
  clearTimeout(animTimer);
  if (!loopy) animTimer = setTimeout(() => { const tr = sm.animationFinished(state); if (tr) setCat(tr.state); }, ms);
}
function trigger(tr, t) {
  const res = sm.handle(tr);
  if (res) setCat(res.state);
  if (!SILENT.has(tr) && (res || tr.startsWith("stress_") || tr === "user_returned")) {
    const a = advice.pick(tr, t);
    if (a) say(a);
  }
}
let bubbleTimer = null, bubbleKey = null;
function say(a, intro = false) {
  if (bubbleKey && !intro) closeBubble("abaikan");
  bubbleKey = intro ? null : a.key;
  if (!intro) rec.bubbles++;
  $("bubble-text").textContent = a.text;
  $("bubble").className = `bubble sev${a.severity}`;
  $("bubble").hidden = false;
  clearTimeout(bubbleTimer);
  bubbleTimer = setTimeout(() => closeBubble("abaikan"), (intro ? 10 : CONFIG.buddy.bubble_sec) * 1000);
}
function closeBubble(resp) {
  clearTimeout(bubbleTimer);
  $("bubble").hidden = true;
  if (bubbleKey) {
    advice.response(bubbleKey, resp);
    if (resp === "oke") { rec.oke++; const tr = sm.handle("advice_done"); if (tr) setCat(tr.state); }
  }
  bubbleKey = null;
}
$("b-ok").addEventListener("click", () => closeBubble("oke"));
$("b-later").addEventListener("click", () => closeBubble("abaikan"));
$("cat-wrap").addEventListener("click", () => {
  if (!sm) return;
  const tr = sm.handle("click");
  if (tr) setCat(tr.state);
  const a = advice.pick("click", nowSec(), true);
  if (a) { say(a); rec.bubbles--; }
});

// ---------------- drawing ----------------
const EYE_IDX = [33, 160, 158, 133, 153, 144, 362, 385, 387, 263, 373, 380];
const MOUTH_IDX = [78, 308, 13, 14];
const BOX_COLOR = { mata_tertutup: "#e5534b", mata_terbuka: "#3fb26b", menguap: "#f0a33a" };
function draw(canvas, out, sample) {
  const src = det.frame;
  if (canvas.width !== src.width) { canvas.width = src.width; canvas.height = src.height; }
  const ctx = canvas.getContext("2d");
  ctx.drawImage(src, 0, 0);
  if (out.pts) {
    ctx.fillStyle = "#7fd3ff";
    for (const i of EYE_IDX) { const [x, y] = out.pts[i]; ctx.beginPath(); ctx.arc(x, y, 2, 0, 7); ctx.fill(); }
    ctx.fillStyle = "#ffd27f";
    for (const i of MOUTH_IDX) { const [x, y] = out.pts[i]; ctx.beginPath(); ctx.arc(x, y, 2, 0, 7); ctx.fill(); }
  }
  ctx.font = "600 14px system-ui"; ctx.lineWidth = 2;
  for (const [name, b] of Object.entries(out.faces.boxes)) {
    ctx.strokeStyle = ctx.fillStyle = BOX_COLOR[name];
    ctx.strokeRect(b[0], b[1], b[2] - b[0], b[3] - b[1]);
    ctx.fillText(`${name.replace("_", " ")} ${out.faces.conf[name].toFixed(2)}`, b[0], Math.max(14, b[1] - 5));
  }
  const p = out.pose;
  if (p?.person_found && p.hand_near_forehead) { ctx.fillStyle = "#f0a33a"; ctx.fillText("tangan di dahi", 12, canvas.height - 14); }
  if (out.lm.face_found) {
    ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(8, 8, 172, sample ? 46 : 26);
    ctx.fillStyle = "#fff";
    ctx.fillText(`EAR ${out.lm.ear_mean.toFixed(3)}`, 16, 26);
    if (sample) { ctx.fillStyle = sample.closed ? "#ff8a80" : "#a5d6a7"; ctx.fillText(sample.closed ? "mata: tertutup" : "mata: terbuka", 16, 46); }
  }
}

// ---------------- 4. survey ----------------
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
function qBlock(container, items) {
  container.innerHTML = items.map(([name, text], i) => `
    <div class="q" data-q="${name}"><p>${i + 1}. ${text}</p>
      <div class="opts">${[1, 2, 3, 4, 5].map((v) => `<label><input type="radio" name="${name}" value="${v}"><span>${v}</span></label>`).join("")}</div>
      <div class="ends"><span>Sangat tidak setuju</span><span>Sangat setuju</span></div></div>`).join("");
}
qBlock($("q-sus"), SUS.map((t, i) => [`sus_${i + 1}`, t]));
qBlock($("q-extra"), EXTRA);

$("btn-finish").addEventListener("click", () => {
  mode = "done";
  video?.srcObject?.getTracks().forEach((tr) => tr.stop());
  closeBubble("abaikan");
  $("buddy").hidden = true;
  const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
  const n = rec.scores.length || 1;
  Object.assign(data, {
    durasi_demo_detik: Math.round(nowSec() - demoStart),
    skor_rata: r2(avg(rec.scores)), skor_maks: r2(rec.scores.length ? Math.max(...rec.scores) : null),
    skor_akhir: r2(rec.scores.at(-1)), level_akhir: scorer.level,
    persen_rendah: r2((100 * rec.levels.rendah) / n), persen_sedang: r2((100 * rec.levels.sedang) / n), persen_tinggi: r2((100 * rec.levels.tinggi) / n),
    perclos_rata: r2(avg(rec.perclos)), kedip_per_menit_rata: r2(avg(rec.blink)),
    menguap_total: win.totalYawns, tangan_dahi_total: win.totalHand, pejam_lama_total: rec.eyeLong,
    saran_tampil: rec.bubbles, saran_oke: rec.oke,
    tugas_selesai: [...tasksDone].join(","), fps_rata: r2(fpsCount ? fpsSum / fpsCount : null),
    skor_tiap_5_detik: rec.series.join(" "),
    perangkat: navigator.userAgentData?.platform || navigator.platform, browser: browserName(),
  });
  show("survey");
});

function browserName() {
  const b = navigator.userAgentData?.brands?.find((x) => !/Not.A.Brand|Chromium/.test(x.brand));
  if (b) return `${b.brand} ${b.version}`;
  const m = navigator.userAgent.match(/(Firefox|Edg|Chrome|Safari)\/(\d+)/);
  return m ? `${m[1]} ${m[2]}` : "lainnya";
}

$("f-survey").addEventListener("submit", async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const names = [...SUS.map((_, i) => `sus_${i + 1}`), ...EXTRA.map(([n]) => n), "lelah_sesudah"];
  let missing = 0;
  for (const n of names) {
    const q = document.querySelector(`[data-q="${n}"]`);
    const ok = fd.get(n) != null;
    q?.classList.toggle("missing", !ok);
    if (!ok) missing++;
  }
  $("survey-err").hidden = !missing;
  if (missing) { document.querySelector(".q.missing, #survey-err")?.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
  for (const n of names) data[n] = Number(fd.get(n));
  data.komentar = (fd.get("komentar") || "").trim();
  let sus = 0;
  for (let i = 1; i <= 10; i++) sus += i % 2 ? data[`sus_${i}`] - 1 : 5 - data[`sus_${i}`];
  data.sus_skor = sus * 2.5;
  data.waktu_selesai = new Date().toISOString();
  $("btn-submit").disabled = true; $("btn-submit").textContent = "Mengirim…";
  const sent = await submit(data);
  localStorage.setItem(`stressbuddy_${data.waktu_mulai}`, JSON.stringify(data));
  showDone(sent);
});

async function submit(payload) {
  if (!SHEET_ENDPOINT) return false;
  try {
    await fetch(SHEET_ENDPOINT, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(payload) });
    return true;
  } catch (err) { console.error(err); return false; }
}

function showDone(sent) {
  show("done");
  $("done-text").textContent = sent
    ? "Jawaban Anda sudah terkirim. Halaman ini boleh ditutup."
    : "Jawaban belum bisa terkirim otomatis. Mohon unduh salinan jawaban di bawah lalu kirimkan ke peneliti.";
  const tile = (v, l) => `<div><b>${v ?? "–"}</b><span>${l}</span></div>`;
  $("summary").innerHTML = tile(data.skor_rata == null ? null : Math.round(data.skor_rata), "rata-rata skor Anda")
    + tile(data.kedip_per_menit_rata == null ? null : Math.round(data.kedip_per_menit_rata), "kedip per menit")
    + tile(data.sus_skor, "skor SUS Anda");
}
$("btn-download").addEventListener("click", () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: "application/json" }));
  a.download = `jawaban_stress_buddy_${data.waktu_mulai.slice(0, 19).replace(/[:T]/g, "-")}.json`;
  a.click();
});

show("intro");
if (!SHEET_ENDPOINT) console.warn("SHEET_ENDPOINT kosong: jawaban tidak akan terkirim (lihat web/README.md).");
