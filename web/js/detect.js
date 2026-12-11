// Inferensi di browser: MediaPipe Face Landmarker (EAR/MAR), YOLOv8n wajah 3 kelas (ONNX) dan
// YOLOv8n-pose (ONNX). Setara src/detection/*.py. Frame hanya ada di memori browser.
import { FaceLandmarker, FilesetResolver } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs";
import { analyzeKeypoints, measureLandmarks, ConsecutiveFrames } from "./analysis.js";

const ort = window.ort;
const CLASS_NAMES = ["mata_tertutup", "mata_terbuka", "menguap"]; // kelas ke-4 lama (kerutan_dahi) diabaikan, sama seperti aplikasi

function letterbox(src, size, gray, ctx) {
  const w = src.width, h = src.height, s = size / Math.max(w, h);
  const nw = Math.round(w * s), nh = Math.round(h * s), left = Math.floor((size - nw) / 2), top = Math.floor((size - nh) / 2);
  ctx.fillStyle = "rgb(114,114,114)";
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(src, left, top, nw, nh);
  const px = ctx.getImageData(0, 0, size, size).data;
  const n = size * size, t = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) {
    let r = px[4 * i], g = px[4 * i + 1], b = px[4 * i + 2];
    if (gray) r = g = b = Math.round(0.299 * r + 0.587 * g + 0.114 * b); // cv2 BGR2GRAY (D-013)
    t[i] = r / 255; t[n + i] = g / 255; t[2 * n + i] = b / 255;
  }
  return { tensor: new ort.Tensor("float32", t, [1, 3, size, size]), s, left, top };
}

export class Detector {
  constructor(cfg) {
    this.cfg = cfg;
    this.faceSize = cfg.inference.imgsz;
    this.poseSize = cfg.web.pose_imgsz;
    this.hand = new ConsecutiveFrames(cfg.pose.hand_min_frames);
    this.frame = document.createElement("canvas");
    this.fctx = this.frame.getContext("2d", { willReadFrequently: true });
    this.lb = document.createElement("canvas");
    this.lctx = this.lb.getContext("2d", { willReadFrequently: true });
    this.backend = "";
    this.n = 0;
    this.lastPose = null;
  }

  async load(onProgress) {
    onProgress?.("Memuat model landmark wajah…", 0.1);
    const fileset = await FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm");
    const mk = (delegate) => FaceLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: "models/face_landmarker.task", delegate }, runningMode: "VIDEO", numFaces: 1,
    });
    try { this.landmarker = await mk("GPU"); } catch { this.landmarker = await mk("CPU"); }

    ort.env.wasm.numThreads = Math.min(4, navigator.hardwareConcurrency || 2);
    const providers = navigator.gpu ? ["webgpu", "wasm"] : ["wasm"];
    const create = async (url, label, p) => {
      onProgress?.(`Memuat ${label}…`, p);
      try { return await ort.InferenceSession.create(url, { executionProviders: providers, graphOptimizationLevel: "all" }); }
      catch (e) { console.warn("webgpu gagal, pakai wasm", e); return ort.InferenceSession.create(url, { executionProviders: ["wasm"] }); }
    };
    this.face = await create("models/face.onnx", "detektor mata & menguap (YOLOv8n)", 0.4);
    this.pose = await create("models/pose.onnx", "estimasi pose (YOLOv8n-pose)", 0.75);
    this.backend = providers[0];
    onProgress?.("Model siap", 1);
  }

  async runFace() {
    const { tensor, s, left, top } = this.prep(this.faceSize, this.cfg.det.grayscale);
    const out = (await this.face.run({ [this.face.inputNames[0]]: tensor }))[this.face.outputNames[0]];
    const [, ch, N] = out.dims, d = out.data;
    const conf = { mata_tertutup: 0, mata_terbuka: 0, menguap: 0 }, boxes = {};
    for (let i = 0; i < N; i++) {
      let best = 0, cls = -1;
      for (let c = 0; c < ch - 4; c++) { const v = d[(4 + c) * N + i]; if (v > best) { best = v; cls = c; } }
      if (cls < 0 || cls >= CLASS_NAMES.length || best < this.cfg.det.conf) continue;
      const name = CLASS_NAMES[cls];
      if (best > conf[name]) {
        conf[name] = best;
        const cx = d[i], cy = d[N + i], w = d[2 * N + i], h = d[3 * N + i];
        boxes[name] = [(cx - w / 2 - left) / s, (cy - h / 2 - top) / s, (cx + w / 2 - left) / s, (cy + h / 2 - top) / s];
      }
    }
    return { conf, boxes };
  }

  async runPose() {
    const W = this.frame.width, H = this.frame.height;
    const { tensor, s, left, top } = this.prep(this.poseSize, false);
    const out = (await this.pose.run({ [this.pose.inputNames[0]]: tensor }))[this.pose.outputNames[0]];
    const [, , N] = out.dims, d = out.data;
    let bestI = -1, bestA = 0;
    for (let i = 0; i < N; i++) {
      if (d[4 * N + i] < 0.25) continue;
      const a = d[2 * N + i] * d[3 * N + i];
      if (a > bestA) { bestA = a; bestI = i; }
    }
    if (bestI < 0) { this.hand.update(false); return { person_found: false }; }
    const k = [];
    for (let j = 0; j < 17; j++) {
      k.push([(d[(5 + 3 * j) * N + bestI] - left) / s, (d[(6 + 3 * j) * N + bestI] - top) / s, d[(7 + 3 * j) * N + bestI]]);
    }
    const res = analyzeKeypoints(k, W, H, this.cfg);
    res.hand_near_forehead = this.hand.update(res.hand_near_forehead);
    return res;
  }

  prep(size, gray) {
    this.lb.width = this.lb.height = size;
    return letterbox(this.frame, size, gray, this.lctx);
  }

  // Satu langkah: frame dicerminkan seperti src/capture/camera.py, lalu ketiga model dijalankan.
  async process(video, tsMs) {
    const W = video.videoWidth, H = video.videoHeight;
    if (!W) return null;
    if (this.frame.width !== W) { this.frame.width = W; this.frame.height = H; }
    this.fctx.save();
    this.fctx.translate(W, 0); this.fctx.scale(-1, 1);
    this.fctx.drawImage(video, 0, 0, W, H);
    this.fctx.restore();

    const t0 = performance.now();
    const r = this.landmarker.detectForVideo(this.frame, tsMs);
    let lm = { face_found: false }, pts = null;
    if (r.faceLandmarks?.length) {
      pts = r.faceLandmarks[0].map((p) => [p.x * W, p.y * H]);
      lm = measureLandmarks(pts, W, H);
    }
    const faces = await this.runFace();
    if (this.n % 2 === 0 || !this.lastPose) this.lastPose = await this.runPose(); // pose tiap 2 frame
    this.n++;
    return { lm, pts, faces, pose: this.lastPose, ms: performance.now() - t0, W, H };
  }
}
