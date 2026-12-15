// Membuat docs/Presentasi_Stress_Buddy.pptx (presentasi akhir, gaya slide UTS: krem, rust, kucing).
// Angka uji pengguna dibaca dari docs/eval/uji_pengguna.json dan uji_pengguna_anon.csv.
//   node scripts/build_ppt.js [keluaran.pptx]      (butuh paket npm pptxgenjs@3)
const fs = require('fs');
const path = require('path');
const pptxgen = require('pptxgenjs');

const REPO = path.resolve(__dirname, '..');
const OUT = process.argv[2] || path.join(REPO, 'docs/Presentasi_Stress_Buddy.pptx');
const U = JSON.parse(fs.readFileSync(path.join(REPO, 'docs/eval/uji_pengguna.json'), 'utf8'));
const S = U.sus, B = U.butir_tambahan, K = U.korelasi;
const n = (x, d = 1) => Number(x).toFixed(d).replace('.', ',').replace(/^-/, '−');
const CAT = (k) => path.join(REPO, 'web/assets/cat', k + '.png');
const IMG = (k) => path.join(REPO, 'docs/report_assets', k);

// isian bersih dari CSV anonim (kode saja, tanpa nama)
function readCsv(p) {
  const txt = fs.readFileSync(p, 'utf8'); const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (q) { if (c === '"' && txt[i + 1] === '"') { f += '"'; i++; } else if (c === '"') q = false; else f += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; } else if (c !== '\r') f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  const h = rows.shift(); return rows.filter((r) => r.length === h.length).map((r) => Object.fromEntries(h.map((k, i) => [k, r[i]])));
}
const excl = new Set(U.eksklusi.map((e) => e.kode));
const R = readCsv(path.join(REPO, 'docs/eval/uji_pengguna_anon.csv')).filter((r) => !excl.has(r.kode));
if (R.length !== U.n_analisis) throw new Error(`isian bersih ${R.length} != ${U.n_analisis}`);
const grade = (s) => (s >= 80.8 ? 'A' : s >= 71.1 ? 'B' : s >= 62.7 ? 'C' : s >= 51.7 ? 'D' : 'F');
const susBin = { F: 0, D: 0, C: 0, B: 0, A: 0 };
R.forEach((r) => susBin[grade(+r.sus_skor)]++);
const byTired = [1, 2, 3, 4, 5].map((lv) => { const v = R.filter((r) => +r.lelah_sebelum === lv).map((r) => +r.skor_rata); return { lv, n: v.length, m: v.reduce((a, b) => a + b, 0) / v.length }; });
const pct = (a, b) => Math.round((100 * a) / b);

// ---------------------------------------------------------------- tema & tata letak
const H = { ink: '2B2420', white: 'FFFFFF', rust: '9B3413', cream: 'F7F2EC', orange: 'E07B2E', green: '1E7A44', peach: 'FDEBD8', mint: 'DCF3E3', muted: '6B5E55', line: 'E6DACE', gray: 'BDB2A8' };
const THEME = {
  name: 'Stress Buddy', headFontFace: 'Arial Rounded MT Bold', bodyFontFace: 'Calibri',
  colors: { dk1: H.ink, lt1: H.white, dk2: H.rust, lt2: H.cream, accent1: H.rust, accent2: H.orange, accent3: H.green, accent4: H.peach, accent5: H.mint, accent6: H.muted, hlink: H.rust, folHlink: H.muted },
};
const pres = new pptxgen();
pres.layout = 'LAYOUT_WIDE'; // 13,333 x 7,5 inci
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = 'Stress Buddy — Presentasi Akhir';
pres.subject = 'Pemantauan indikator visual kelelahan pengguna komputer';
const C = pres.SchemeColor;
const X0 = 0.6, WC = 12.133, HEAD = '+mj-lt';

pres.defineSlideMaster({
  title: 'JUDUL', background: { color: C.background2 },
  objects: [
    { placeholder: { options: { name: 'kicker', type: 'body', x: 0.9, y: 1.95, w: 6.6, h: 0.4, fontSize: 14, bold: true, color: C.text2, charSpacing: 1.5, margin: 0, valign: 'top' }, text: '' } },
    { placeholder: { options: { name: 'title', type: 'title', x: 0.9, y: 2.35, w: 6.8, h: 1.25, fontSize: 60, color: C.text2, margin: 0, valign: 'middle', align: 'left' }, text: '' } },
    { placeholder: { options: { name: 'sub', type: 'body', x: 0.9, y: 3.7, w: 6.6, h: 1.0, fontSize: 18, color: C.accent6, margin: 0, valign: 'top' }, text: '' } },
    { placeholder: { options: { name: 'names', type: 'body', x: 0.9, y: 4.85, w: 6.6, h: 1.1, fontSize: 15, bold: true, color: C.text1, margin: 0, valign: 'top' }, text: '' } },
  ],
});
pres.defineSlideMaster({
  title: 'KONTEN', background: { color: C.background2 },
  objects: [
    { placeholder: { options: { name: 'kicker', type: 'body', x: X0, y: 0.42, w: WC, h: 0.32, fontSize: 12, bold: true, color: C.text2, charSpacing: 1.5, margin: 0, valign: 'top' }, text: '' } },
    { placeholder: { options: { name: 'title', type: 'title', x: X0, y: 0.74, w: WC, h: 0.7, fontSize: 32, color: C.text1, margin: 0, valign: 'top', align: 'left' }, text: '' } },
  ],
  slideNumber: { x: 12.23, y: 7.02, w: 0.5, h: 0.28, fontSize: 10, color: C.accent6, align: 'right' },
});

let secNow = null;
function slide(sec, kicker, title, notes) {
  if (sec !== secNow) { pres.addSection({ title: sec }); secNow = sec; }
  const s = pres.addSlide({ masterName: 'KONTEN', sectionTitle: sec });
  s.addText(kicker.toUpperCase(), { placeholder: 'kicker' });
  s.addText(title, { placeholder: 'title' });
  if (notes) s.addNotes(notes);
  return s;
}

// ---------------------------------------------------------------- komponen
const T = (s, text, o) => s.addText(text, Object.assign({ isTextBox: true, margin: 0, color: C.text1, fontSize: 14, valign: 'top' }, o));
const HD = (s, text, o) => T(s, text, Object.assign({ fontSize: 18, fontFace: HEAD, h: 0.4 }, o));
function card(s, x, y, w, h, kind = 'white', name) {
  const fill = { white: C.background1, peach: C.accent4, mint: C.accent5 }[kind];
  const line = kind === 'peach' ? { color: C.accent2, width: 1, transparency: 35 } : kind === 'mint' ? { color: C.accent3, width: 0.75, transparency: 55 } : { color: C.accent6, width: 0.75, transparency: 78 };
  const o = { x, y, w, h, rectRadius: 0.14, fill: { color: fill }, line, objectName: name || `kartu ${kind}` };
  if (kind === 'white') o.shadow = { type: 'outer', color: '8A6F5C', opacity: 0.12, blur: 8, offset: 2, angle: 90 };
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, o);
}
function bullets(s, items, o) {
  const sp = o && o.paraSpaceAfter !== undefined ? o.paraSpaceAfter : 7;
  s.addText(items.map((t, i) => ({ text: t, options: { bullet: { indent: 14 }, breakLine: i < items.length - 1, paraSpaceAfter: sp } })),
    Object.assign({ isTextBox: true, margin: 0, color: C.text1, fontSize: 14, valign: 'top' }, o));
}
function cat(s, k, cx, cy, d, circle = true) {
  if (circle) s.addShape(pres.shapes.OVAL, { x: cx - d / 2, y: cy - d / 2, w: d, h: d, fill: { color: C.accent4 }, line: { type: 'none' }, objectName: 'lingkaran kucing' });
  const z = circle ? d * 0.84 : d;
  s.addImage({ path: CAT(k), x: cx - z / 2, y: cy - z / 2 - (circle ? d * 0.02 : 0), w: z, h: z, altText: `Kucing Buddy (${k})` });
}
function badge(s, text, x, y, w, kind = 'mint') {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h: 0.3, rectRadius: 0.15, fill: { color: kind === 'mint' ? C.accent5 : C.accent4 }, line: { type: 'none' }, objectName: 'lencana' });
  T(s, text, { x, y, w, h: 0.3, fontSize: 12, bold: true, align: 'center', valign: 'middle', color: kind === 'mint' ? C.accent3 : C.text2 });
}
function stat(s, x, y, w, h, value, label, bdg, o = {}) {
  card(s, x, y, w, h, o.kind || 'white', 'kartu angka');
  T(s, value, { x: x + 0.25, y: y + 0.2, w: w - 0.4, h: 0.62, fontSize: o.size || 30, fontFace: HEAD, color: C.text2, valign: 'middle', fit: 'shrink' });
  T(s, label, { x: x + 0.25, y: y + 0.86, w: w - 0.4, h: h - (bdg ? 1.34 : 1.0), fontSize: 13, color: C.accent6 });
  if (bdg) badge(s, bdg, x + 0.25, y + h - 0.46, Math.min(w - 0.5, 0.16 + bdg.length * 0.082));
}
function arrow(s, x1, y1, x2, y2) {
  s.addShape(pres.shapes.LINE, { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1) || 0.001, h: Math.abs(y2 - y1) || 0.001, flipV: y2 < y1, line: { color: C.accent6, width: 1.5, endArrowType: 'triangle' }, objectName: 'panah' });
}
function numDot(s, num, x, y, d = 0.42) {
  s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: C.accent1 }, line: { type: 'none' }, objectName: 'nomor' });
  T(s, String(num), { x, y, w: d, h: d, fontSize: 14, fontFace: HEAD, color: C.background1, align: 'center', valign: 'middle' });
}
const TB = { fontSize: 12, color: H.ink, fontFace: 'Calibri', border: { type: 'solid', pt: 0.75, color: H.line }, fill: { color: H.white }, valign: 'middle', margin: [0.04, 0.08, 0.04, 0.08] };
const th = (t, o = {}) => ({ text: t, options: Object.assign({ bold: true, fill: { color: 'F3E6D8' } }, o) });
function table(s, rows, o) { s.addTable(rows, Object.assign({}, TB, o)); }
const AX = {
  catAxisLabelColor: H.muted, valAxisLabelColor: H.muted, catAxisLabelFontSize: 12, valAxisLabelFontSize: 11,
  catAxisLabelFontFace: '+mn-lt', valAxisLabelFontFace: '+mn-lt', valGridLine: { color: H.line, size: 0.75 }, catGridLine: { style: 'none' },
  catAxisLineShow: false, valAxisLineShow: false, showValue: true, dataLabelColor: H.ink, dataLabelFontSize: 11, dataLabelFontFace: '+mn-lt',
  legendFontFace: '+mn-lt', legendFontSize: 12, legendColor: H.ink, showTitle: true, titleFontFace: '+mn-lt', titleColor: H.ink, titleFontSize: 14,
};
const note = (s, text, y = 6.92) => T(s, text, { x: X0, y, w: 11.4, h: 0.3, fontSize: 11, color: C.accent6, italic: true });

// ================================================================= 1 judul
pres.addSection({ title: 'Pembuka' }); secNow = 'Pembuka';
{
  const s = pres.addSlide({ masterName: 'JUDUL', sectionTitle: 'Pembuka' });
  s.addText('PRESENTASI AKHIR PROJECT', { placeholder: 'kicker' });
  s.addText('Stress Buddy', { placeholder: 'title' });
  s.addText('Pemantauan tanda kelelahan pengguna komputer lewat webcam, dengan YOLOv8, MediaPipe, dan Virtual Buddy, lalu diuji oleh 30 responden.', { placeholder: 'sub' });
  s.addText([
    { text: 'Kadek Pande Satya Mandala · 2505551067', options: { breakLine: true } },
    { text: 'Putu Widi Andika · 2505551069', options: { breakLine: true } },
    { text: 'Adrian Ghasi Laksmana · 2505551144' },
  ], { placeholder: 'names' });
  cat(s, 'idle', 10.1, 3.75, 4.6);
  s.addNotes('Pembuka. Stress Buddy adalah aplikasi yang membaca tanda kelelahan dari webcam dan memberi saran lewat karakter kucing. Sejak UTS kami menyelesaikan model final, membuat versi web, dan menguji aplikasi ke 30 responden. Presentasi ini mengikuti urutan: latar belakang, tools dan dataset, algoritma, hasil model, hasil uji pengguna, lalu kesimpulan dan demo.');
}

// ================================================================= 2 latar belakang
{
  const s = slide('Pendahuluan', 'Latar belakang dan tujuan penelitian', 'Kenapa kami membuat Stress Buddy',
    'Latar belakang: banyak orang duduk berjam-jam di depan layar, dan lelah baru terasa ketika fokus sudah turun. Tandanya sebenarnya terlihat di wajah, dan webcam sudah ada di hampir semua laptop. Tujuan kami ada lima; yang baru sejak UTS adalah tujuan kelima, yaitu menguji apakah aplikasi ini mudah dipakai dan diterima pengguna dengan kuesioner SUS.');
  const y = 1.8, h = 4.85, w = 5.9;
  card(s, X0, y, w, h, 'white');
  HD(s, 'Latar belakang', { x: X0 + 0.35, y: y + 0.32, w: 4 });
  bullets(s, [
    'Mahasiswa dan pekerja bisa duduk berjam-jam di depan layar tanpa jeda.',
    'Lelah dan stres sering baru terasa saat fokus sudah turun.',
    'Tandanya terlihat di wajah: mata sering terpejam, menguap, tangan memegang dahi.',
    'Webcam sudah ada di hampir semua laptop.',
  ], { x: X0 + 0.35, y: y + 0.95, w: w - 1.9, h: 3.6, fontSize: 15 });
  cat(s, 'sleepy', X0 + w - 0.85, y + h - 0.85, 1.25);
  const x2 = X0 + w + 0.333;
  card(s, x2, y, w, h, 'peach');
  HD(s, 'Tujuan', { x: x2 + 0.35, y: y + 0.32, w: 4 });
  bullets(s, [
    'Membaca tanda kelelahan dari webcam secara real-time (≥ 10 FPS).',
    'Melatih detektor YOLOv8n tiga kelas (mAP50 ≥ 0,80).',
    'Mengubahnya menjadi skor 0–100 dan saran lewat Virtual Buddy (< 1 detik).',
    'Menjaga privasi: video diproses di perangkat sendiri.',
    'Menguji penerimaan pengguna dengan kuesioner SUS (target ≥ 68).',
  ], { x: x2 + 0.35, y: y + 0.95, w: w - 0.7, h: 3.2, fontSize: 15 });
  cat(s, 'happy', x2 + w - 0.85, y + h - 0.85, 1.25);
}

// ================================================================= 3 sejak UTS
{
  const s = slide('Pendahuluan', 'Perkembangan sejak UTS', 'Apa yang bertambah sejak UTS',
    'Lima hal bertambah sejak UTS. Pertama, model final dilatih dari 13 sumber subjek. Kedua, model final kami bandingkan dengan model awal memakai uji McNemar. Ketiga, kami membuat versi web supaya responden bisa mencoba dari satu tautan tanpa memasang Python. Keempat, kami membuktikan versi web menghitung hal yang sama dengan versi Python. Kelima, 30 responden mencoba dan mengisi kuesioner. Jumlah tes otomatis naik dari 213 menjadi 216.');
  const items = [
    ['Model final', 'Dilatih dari 13 sumber subjek, lalu dievaluasi ulang pada subjek uji.'],
    ['Uji McNemar', `Akurasi keputusan mata naik dari 0,832 menjadi 0,877 (p < 0,001).`],
    ['Versi web', 'Logika analisis yang sama berjalan di browser lewat satu tautan.'],
    ['Uji kesetaraan', 'Python dan JavaScript diberi rekaman yang sama: level sama 599 dari 599 detik.'],
    ['Uji pengguna', `${U.n_isian} responden mencoba pada 13–14 Desember 2026 dan mengisi kuesioner SUS.`],
  ];
  const w = 2.25, gap = 0.22, y = 2.0;
  s.addShape(pres.shapes.LINE, { x: X0 + w / 2, y: y + 0.21, w: (w + gap) * 4, h: 0, line: { color: C.accent2, width: 2, transparency: 30 }, objectName: 'garis linimasa' });
  items.forEach(([a, b], i) => {
    const x = X0 + i * (w + gap);
    numDot(s, i + 1, x + w / 2 - 0.21, y);
    card(s, x, y + 0.7, w, 2.3, i === 4 ? 'peach' : 'white');
    T(s, a, { x: x + 0.2, y: y + 0.92, w: w - 0.4, h: 0.4, fontSize: 17, fontFace: HEAD, color: C.text2 });
    T(s, b, { x: x + 0.2, y: y + 1.4, w: w - 0.4, h: 1.5, fontSize: 15 });
  });
  card(s, X0, 5.4, WC, 1.1, 'mint', 'kartu tes');
  T(s, [
    { text: '216 tes otomatis lulus', options: { fontFace: HEAD, fontSize: 20, color: C.accent3 } },
    { text: '   (213 saat UTS + 3 tes kesetaraan versi web). Semua angka di laporan, artikel, dan slide ini berasal dari skrip yang sama di repositori.', options: { fontSize: 14 } },
  ], { x: X0 + 1.45, y: 5.4, w: WC - 1.7, h: 1.1, valign: 'middle' });
  cat(s, 'celebrate', X0 + 0.7, 5.95, 0.9, false);
}

// ================================================================= 4 tools & dataset
{
  const s = slide('Metode', 'Perangkat (tools) dan dataset', 'Tools dan dataset yang kami gunakan',
    'Aplikasi desktop memakai Python, YOLOv8n untuk mata dan menguap, YOLOv8n-pose untuk tangan dan postur, MediaPipe untuk titik wajah, PySide6 untuk tampilan, dan SQLite untuk riwayat tanpa gambar. Untuk versi web, model YOLO diekspor ke ONNX dan dijalankan dengan ONNX Runtime Web. Dataset berasal dari 17 sumber subjek dengan total 10.671 citra. Pembagian dilakukan per sumber subjek, jadi wajah di data uji tidak pernah dilihat model saat latihan.');
  const y = 1.8, h = 4.95;
  card(s, X0, y, 6.1, h, 'white');
  HD(s, 'Tools', { x: X0 + 0.3, y: y + 0.25, w: 3 });
  const tools = [
    ['Python 3.11', 'Bahasa utama aplikasi desktop'], ['YOLOv8n', 'Deteksi mata tertutup, terbuka, menguap'], ['YOLOv8n-Pose', 'Posisi tangan, bahu, kepala'],
    ['MediaPipe', 'Titik wajah untuk EAR dan MAR'], ['OpenCV · PySide6', 'Kamera, tampilan, Virtual Buddy'], ['SQLite', 'Skor dan riwayat (tanpa gambar)'],
    ['ONNX Runtime Web', 'Model YOLO di browser (WebGPU/WASM)'], ['Google Sheets', 'Menampung jawaban kuesioner'],
  ];
  table(s, [[th('Tools'), th('Kegunaan')], ...tools.map(([a, b]) => [a, b])], { x: X0 + 0.3, y: y + 0.78, w: 5.5, colW: [1.9, 3.6], rowH: 0.42 });
  const x2 = X0 + 6.433, w2 = WC - 6.433;
  card(s, x2, y, w2, h, 'peach');
  HD(s, 'Dataset', { x: x2 + 0.3, y: y + 0.25, w: 3 });
  table(s, [
    [th('Sumber'), th('Citra', { align: 'right' }), th('Orang', { align: 'right' }), th('Lisensi')],
    ['NTHU-DDD', { text: '4.067', options: { align: 'right' } }, { text: '4', options: { align: 'right' } }, 'riset'],
    ['UTA-RLDD', { text: '5.393', options: { align: 'right' } }, { text: '12', options: { align: 'right' } }, 'CC0'],
    ['YawDD (Roboflow)', { text: '1.211', options: { align: 'right' } }, { text: '1 set', options: { align: 'right' } }, 'CC BY 4.0'],
    [{ text: 'Total', options: { bold: true } }, { text: '10.671', options: { bold: true, align: 'right' } }, { text: '17', options: { bold: true, align: 'right' } }, ''],
  ], { x: x2 + 0.3, y: y + 0.78, w: w2 - 0.6, colW: [1.95, 0.95, 0.85, w2 - 0.6 - 3.75], rowH: 0.42 });
  T(s, 'Mata terbuka 8.387 · mata tertutup 2.284 · menguap 853.', { x: x2 + 0.3, y: y + 3.05, w: w2 - 0.6, h: 0.35, fontSize: 14 });
  T(s, 'Dibagi per sumber subjek: 13 latih, 3 validasi, 1 uji (nthu-002). Wajah di data uji tidak pernah dilihat model.', { x: x2 + 0.3, y: y + 3.45, w: w2 - 0.6, h: 0.75, fontSize: 14 });
  T(s, 'Label dibuat dengan pra-anotasi otomatis dan belum dikoreksi manual.', { x: x2 + 0.3, y: y + 4.25, w: w2 - 0.6, h: 0.5, fontSize: 13, italic: true, color: C.accent6 });
}

// ================================================================= 5 ekstraksi fitur
{
  const s = slide('Metode', 'Algoritma ekstraksi fitur visual', 'Cara aplikasi membaca wajah',
    'Setiap frame webcam hanya disimpan di memori. Frame dikirim ke tiga model: MediaPipe menghasilkan titik wajah untuk menghitung EAR dan MAR, YOLOv8n membaca kondisi mata dan menguap, dan YOLOv8n-pose membaca posisi tangan dan kepala. Status mata diputuskan dengan fusi: 60 persen dari EAR terhadap ambang pribadi, 40 persen dari keyakinan YOLO. Ambang pribadi diambil dari kalibrasi 20 detik. Hasilnya dirangkum menjadi lima indikator dalam jendela 60 detik.');
  const by = 2.0;
  card(s, X0, by + 1.15, 1.7, 1.5, 'white'); T(s, [{ text: 'Webcam', options: { fontFace: HEAD, fontSize: 16, breakLine: true } }, { text: 'frame hanya di memori', options: { fontSize: 12, color: C.accent6 } }], { x: X0 + 0.12, y: by + 1.15, w: 1.46, h: 1.5, align: 'center', valign: 'middle' });
  const mods = [['MediaPipe Face Landmarker', 'EAR, MAR'], ['YOLOv8n wajah', 'mata tertutup, menguap'], ['YOLOv8n-pose', 'tangan ke dahi, postur']];
  mods.forEach(([a, b], i) => {
    const y = by + i * 1.35;
    card(s, X0 + 2.15, y, 2.75, 1.1, 'white');
    T(s, [{ text: a, options: { fontFace: HEAD, fontSize: 14, breakLine: true } }, { text: b, options: { fontSize: 13, color: C.accent6 } }], { x: X0 + 2.3, y, w: 2.45, h: 1.1, align: 'center', valign: 'middle' });
    arrow(s, X0 + 1.7, by + 1.9, X0 + 2.15, y + 0.55);
    arrow(s, X0 + 4.9, y + 0.55, X0 + 5.35, by + 1.9);
  });
  card(s, X0 + 5.35, by + 1.0, 1.85, 1.8, 'peach');
  T(s, [{ text: 'Fusi + jendela 60 detik', options: { fontFace: HEAD, fontSize: 14, breakLine: true } }, { text: 'lima indikator', options: { fontSize: 13, color: C.accent6 } }], { x: X0 + 5.45, y: by + 1.0, w: 1.65, h: 1.8, align: 'center', valign: 'middle' });
  T(s, 'Indikator tiap 60 detik', { x: X0, y: by + 4.2, w: 7.2, h: 0.35, fontSize: 15, fontFace: HEAD });
  ['PERCLOS', 'menguap', 'tangan ke dahi', 'kedipan', 'gerak kepala'].forEach((t, i, a) => {
    const w = [1.15, 1.1, 1.5, 1.05, 1.35][i]; const x = X0 + a.slice(0, i).reduce((acc, _, j) => acc + [1.15, 1.1, 1.5, 1.05, 1.35][j] + 0.12, 0);
    badge(s, t, x, by + 4.65, w, 'peach');
  });
  const fx = 8.25, fw = 12.733 - fx;
  const forms = [
    ['EAR = (|p2−p6| + |p3−p5|) ÷ 2|p1−p4|', 'Makin kecil, makin tertutup. MAR = tinggi bukaan bibir ÷ lebar mulut; menguap bila MAR > 0,45 selama ≥ 1 detik.'],
    ['θ = EAR buka − 0,4 × (EAR buka − EAR pejam)', 'Ambang mata pribadi dari kalibrasi 20 detik.'],
    ['0,6 × [EAR < θ] + 0,4 × YOLO ≥ 0,5', 'Fusi status mata. YOLO = keyakinan model bahwa mata tertutup; bila wajah tidak terdeteksi YOLO, hanya EAR yang dipakai.'],
  ];
  forms.forEach(([a, b], i) => {
    const y = 1.8 + i * 1.68;
    card(s, fx, y, fw, 1.5, i === 2 ? 'peach' : 'white');
    T(s, a, { x: fx + 0.25, y: y + 0.18, w: fw - 0.5, h: 0.4, fontSize: 15, bold: true, color: C.text2 });
    T(s, b, { x: fx + 0.25, y: y + 0.62, w: fw - 0.5, h: 0.8, fontSize: 13 });
  });
}

// ================================================================= 6 skor
{
  const s = slide('Metode', 'Algoritma penentuan skor dan klasifikasi stres', 'Dari indikator menjadi level',
    'Lima indikator dinormalisasi ke 0 sampai 1, lalu digabung dengan bobot menjadi skor 0 sampai 100. Skor dihaluskan dengan EMA supaya tidak melompat, lalu hysteresis memastikan level hanya berubah bila skor bertahan: naik setelah 20 detik, turun setelah 30 detik. Grafik di bawah adalah rekaman sintetis: skor naik saat mengantuk dan menguap, lalu turun saat pengguna kembali normal. Buddy mengubah ekspresinya mengikuti level.');
  const steps = [
    ['Normalisasi', 'Setiap indikator dibagi batasnya, lalu dibatasi 0–1.'],
    ['Skor 0–100', '100 × (0,35 PERCLOS + 0,25 menguap + 0,20 tangan + 0,15 kedip + 0,05 gerak)'],
    ['EMA, α = 0,3', 'Skor = 0,3 × skor baru + 0,7 × skor sebelumnya.'],
    ['Hysteresis', 'Rendah < 35 · sedang · tinggi > 65. Naik bila bertahan 20 detik, turun bila 30 detik.'],
  ];
  const w = 2.83, gap = 0.27;
  steps.forEach(([a, b], i) => {
    const x = X0 + i * (w + gap);
    card(s, x, 1.8, w, 1.95, i === 3 ? 'peach' : 'white');
    numDot(s, i + 1, x + 0.22, 2.0, 0.4);
    T(s, a, { x: x + 0.75, y: 2.0, w: w - 0.9, h: 0.4, fontSize: 16, fontFace: HEAD, color: C.text2, valign: 'middle' });
    T(s, b, { x: x + 0.22, y: 2.55, w: w - 0.4, h: 1.15, fontSize: 13 });
  });
  card(s, X0, 4.0, 8.6, 2.85, 'white');
  s.addImage({ path: IMG('score_timeline.png'), x: X0 + (8.6 - 7.1) / 2, y: 4.12, w: 7.1, h: 7.1 * 578 / 1550, altText: 'Skor EMA pada rekaman sintetis: normal, mengantuk, menguap, tangan ke dahi, lelah, pergi, kembali' });
  const lv = [['happy', 'Rendah', '< 35'], ['concerned', 'Sedang', '35–65'], ['worried', 'Tinggi', '> 65']];
  lv.forEach(([k, a, b], i) => {
    const x = 9.55 + i * 1.08;
    cat(s, k, x + 0.47, 4.95, 0.95);
    T(s, a, { x, y: 5.55, w: 0.95, h: 0.32, fontSize: 14, fontFace: HEAD, align: 'center', color: C.text2 });
    T(s, b, { x, y: 5.88, w: 0.95, h: 0.3, fontSize: 12, align: 'center', color: C.accent6 });
  });
  T(s, 'Ekspresi Buddy mengikuti level', { x: 9.4, y: 6.35, w: 3.3, h: 0.35, fontSize: 13, align: 'center', italic: true, color: C.accent6 });
}

// ================================================================= 7 perbandingan
{
  const s = slide('Metode', 'Perbandingan model dan kebaruan penelitian', 'Perbandingan pendekatan dan kebaruan',
    'Setiap model punya kelemahan: MediaPipe kurang akurat pada kacamata dan cahaya redup, YOLOv8n tidak mengukur tingkat bukaan mata, dan pose tidak melihat mata. Fusi menutup kelemahan satu model dengan model lain. Kebaruan kami: kalibrasi pribadi, hysteresis, Buddy berbentuk karakter, semua diproses lokal, dan sekarang ditambah uji pengguna dengan SUS serta uji kesetaraan versi web.');
  const rows = [
    ['MediaPipe', 'EAR dan MAR dari landmark wajah', 'Ringan dan presisi per titik', 'Kurang akurat pada kacamata dan cahaya redup'],
    ['YOLOv8n', 'Kondisi mata dan menguap', 'Stabil terhadap variasi wajah; 3,8 ms per citra', 'Tidak mengukur tingkat bukaan mata'],
    ['YOLOv8n-Pose', 'Posisi tangan, bahu, kepala', 'Mendeteksi tangan ke dahi dan postur', 'Tidak melihat mata dan mulut'],
    [{ text: 'Fusi (sistem ini)', options: { bold: true } }, 'Gabungan ketiga model', 'Kekurangan satu model ditutup model lain', 'Perlu kalibrasi awal 20 detik'],
  ];
  table(s, [[th('Pendekatan'), th('Fitur yang dideteksi'), th('Kelebihan'), th('Kekurangan')], ...rows], { x: X0, y: 1.8, w: WC, colW: [2.1, 3.0, 3.4, 3.633], rowH: 0.46, fontSize: 13 });
  HD(s, 'Kebaruan penelitian', { x: X0, y: 4.35, w: 6 });
  const nov = [['Kalibrasi personal', 'Ambang EAR disesuaikan untuk tiap pengguna'], ['Hysteresis', 'Level tidak berubah akibat lonjakan sesaat'], ['Virtual Buddy', 'Saran lewat karakter kucing, bukan notifikasi biasa'], ['100% lokal', 'Video diproses di perangkat, tidak disimpan atau dikirim'], ['Diuji pengguna', 'SUS 30 responden + uji kesetaraan versi web']];
  const w = 2.25, gap = 0.22;
  nov.forEach(([a, b], i) => {
    const x = X0 + i * (w + gap);
    card(s, x, 4.85, w, 1.6, i === 4 ? 'peach' : 'white');
    T(s, a, { x: x + 0.2, y: 5.02, w: w - 0.4, h: 0.4, fontSize: 15, fontFace: HEAD, color: C.text2 });
    T(s, b, { x: x + 0.2, y: 5.45, w: w - 0.4, h: 0.95, fontSize: 14 });
  });
}

// ================================================================= 8 detektor
{
  const s = slide('Hasil model', 'Hasil evaluasi akurasi model dan analisis kesalahan', 'Detektor pada subjek uji yang belum pernah dilihat',
    'Detektor final diuji pada subjek nthu-002 yang tidak dipakai saat latihan, sebanyak 1.396 objek. Ketiga kelas melewati target mAP50 0,80; rata-ratanya 0,956. Kesalahan terbesar ada pada mata tertutup: sekitar 19 persen terbaca sebagai mata terbuka, karena kelopak setengah terpejam dan pantulan kacamata. Perlu dicatat, label data uji masih hasil pra-anotasi otomatis, jadi angka ini mengukur kesesuaian dengan label tersebut.');
  card(s, X0, 1.8, 7.3, 5.0, 'white');
  s.addChart(pres.charts.BAR, [
    { name: 'Precision', labels: ['Mata tertutup', 'Mata terbuka', 'Menguap'], values: [0.868, 0.864, 0.957] },
    { name: 'Recall', labels: ['Mata tertutup', 'Mata terbuka', 'Menguap'], values: [0.842, 0.978, 0.933] },
    { name: 'mAP50', labels: ['Mata tertutup', 'Mata terbuka', 'Menguap'], values: [0.929, 0.953, 0.987] },
  ], Object.assign({}, AX, { x: X0 + 0.15, y: 1.9, w: 7.0, h: 4.8, barDir: 'col', barGrouping: 'clustered', chartColors: [H.rust, H.orange, H.green], valAxisMinVal: 0, valAxisMaxVal: 1, valAxisMajorUnit: 0.2, dataLabelFormatCode: '0.00', dataLabelPosition: 'outEnd', showLegend: true, legendPos: 'b', title: 'Precision, recall, dan mAP50 per kelas (target mAP50 0,80)', barGapWidthPct: 70, valAxisLabelFormatCode: '0.0' }));
  const x2 = X0 + 7.6, w2 = WC - 7.6;
  stat(s, x2, 1.8, w2, 1.55, '0,956', 'mAP50 rata-rata tiga kelas pada 1.396 objek nthu-002', null, { size: 32 });
  badge(s, 'target ≥ 0,80 ✓', x2 + w2 - 1.75, 1.95, 1.5);
  card(s, x2, 3.55, w2, 1.75, 'white');
  T(s, 'Penyebab kesalahan terbesar', { x: x2 + 0.25, y: 3.7, w: w2 - 0.5, h: 0.35, fontSize: 15, fontFace: HEAD });
  T(s, 'Sekitar 19% kotak mata tertutup terbaca sebagai terbuka: kelopak setengah terpejam dan pantulan kacamata sulit dibedakan.', { x: x2 + 0.25, y: 4.1, w: w2 - 0.5, h: 1.1, fontSize: 13 });
  card(s, x2, 5.5, w2, 1.3, 'peach');
  T(s, 'Upaya mitigasi', { x: x2 + 0.25, y: 5.62, w: w2 - 0.5, h: 0.35, fontSize: 15, fontFace: HEAD });
  T(s, 'Fusi dengan EAR (bobot 60%) dan ambang pribadi dari kalibrasi meredam kesalahan ini.', { x: x2 + 0.25, y: 5.98, w: w2 - 0.5, h: 0.75, fontSize: 13 });
}

// ================================================================= 9 v1 vs final
{
  const E = JSON.parse(fs.readFileSync(path.join(REPO, 'docs/eval/eye_stats.json'), 'utf8'));
  const grp = [['semua', 'Semua'], ['nthu-002', 'nthu-002'], ['nthu-006', 'nthu-006'], ['berkacamata', 'Berkacamata'], ['tanpa kacamata', 'Tanpa kacamata']];
  const m = E['semua|mcnemar'];
  const s = slide('Hasil model', 'Hasil evaluasi akurasi model dan analisis kesalahan', 'Model final lebih akurat dari model awal',
    `Kami membandingkan keputusan mata per frame dari model awal (v1) dan model final pada ${E['semua|v1'].n.toLocaleString('id-ID')} frame yang sama. Akurasi naik dari 0,832 menjadi 0,877. Uji McNemar menghitung frame yang hanya benar pada salah satu model: ${m.c} frame hanya benar di model final, ${m.b} frame hanya benar di v1, dan perbedaannya signifikan. Pada pengguna berkacamata, akurasi tetap sekitar 9,5 poin lebih rendah. Perbandingan pada nthu-002 justru menguntungkan v1 karena subjek ini dipakai v1 untuk validasi.`);
  card(s, X0, 1.8, 7.3, 5.0, 'white');
  s.addChart(pres.charts.BAR, [
    { name: 'Model awal (v1)', labels: grp.map((g) => g[1]), values: grp.map((g) => +E[g[0] + '|v1'].acc.toFixed(3)) },
    { name: 'Model final', labels: grp.map((g) => g[1]), values: grp.map((g) => +E[g[0] + '|final'].acc.toFixed(3)) },
  ], Object.assign({}, AX, { x: X0 + 0.15, y: 1.9, w: 7.0, h: 4.8, barDir: 'col', barGrouping: 'clustered', chartColors: [H.gray, H.rust], valAxisMinVal: 0, valAxisMaxVal: 1, valAxisMajorUnit: 0.2, dataLabelFormatCode: '0.000', dataLabelPosition: 'outEnd', showLegend: true, legendPos: 'b', title: 'Akurasi keputusan mata per frame', barGapWidthPct: 60, valAxisLabelFormatCode: '0.0', dataLabelFontSize: 10 }));
  const x2 = X0 + 7.6, w2 = WC - 7.6;
  stat(s, x2, 1.8, w2, 1.5, '0,832 → 0,877', `akurasi pada ${E['semua|v1'].n.toLocaleString('id-ID')} frame dua subjek uji`, null, { size: 28 });
  stat(s, x2, 3.5, w2, 1.5, 'χ² = 27,4 · p < 0,001', `uji McNemar: ${m.c} frame hanya benar di model final, ${m.b} hanya di v1`, null, { size: 24 });
  stat(s, x2, 5.2, w2, 1.6, '−9,5 poin', 'akurasi pengguna berkacamata dibanding tanpa kacamata (model final)', null, { size: 28, kind: 'peach' });
}

// ================================================================= 10 performa
{
  const s = slide('Hasil model', 'Hasil percobaan penggunaan program', 'Program desktop diuji saat berjalan',
    'Aplikasi desktop lengkap berjalan 10,8 FPS, di atas target 10. Dari kejadian sampai saran tampil rata-rata 0,75 detik. Beban CPU 36 persen karena inferensi memakai GPU Apple; tanpa GPU kecepatannya mirip tetapi CPU 152 persen. Ada 216 tes otomatis yang semuanya lulus. Tabel di bawah adalah skenario yang kami coba langsung, termasuk webcam dicabut, dan aplikasi tidak crash.');
  const w = 2.83, gap = 0.27;
  [['10,8 FPS', 'kecepatan aplikasi lengkap', 'target ≥ 10 ✓'], ['0,75 detik', 'dari kejadian sampai saran tampil', 'target < 1 ✓'], ['36% CPU', 'beban CPU dengan GPU Apple', 'target < 40% ✓'], ['216 tes', 'pengujian otomatis pytest + Node.js', 'semua lulus ✓']]
    .forEach(([a, b, c], i) => stat(s, X0 + i * (w + gap), 1.8, w, 1.8, a, b, c));
  const sk = [['Mata dipejam 3–5 detik', 'PERCLOS naik, Buddy mengantuk'], ['Menguap 3 kali', '3 kejadian menguap tercatat'], ['Berbicara 30 detik', 'Tidak dihitung menguap'], ['Tangan di dahi', 'Skor stres naik'], ['Pergi dari kursi', 'Terdeteksi pergi setelah 10 detik'], ['Webcam dicabut', 'Dicoba ulang tiap 5 detik, tidak crash']];
  table(s, [[th('Skenario'), th('Hasil')], ...sk.map(([a, b]) => [a, b])], { x: X0, y: 3.9, w: 8.6, colW: [3.4, 5.2], rowH: 0.38, fontSize: 13 });
  cat(s, 'curious', 10.95, 5.05, 2.1);
  note(s, 'Diukur di Mac M4 dengan model final, 736 frame NTHU. Tanpa GPU: 11,1 FPS, tetapi CPU 152%.', 6.75);
}

// ================================================================= 11 versi web
{
  const s = slide('Uji pengguna', 'Versi web dan uji kesetaraan', 'Satu tautan, logika analisis yang sama',
    'Supaya responden tidak perlu memasang Python, kami membuat versi web. Model YOLO diekspor ke ONNX, MediaPipe memakai versi web, dan semua aturan analisis ditulis ulang baris per baris ke JavaScript dengan parameter dari berkas konfigurasi yang sama. Video tetap diproses di browser; yang dikirim ke Google Sheet hanya jawaban kuesioner dan ringkasan angka. Untuk membuktikan kesetaraan, rekaman yang sama diputar ke versi Python dan JavaScript: level sama di 599 dari 599 detik, dan selisih skor maksimum 0,005 hanya karena pembulatan.');
  const iw = 6.55, ih = iw * 1922 / 2822;
  card(s, X0, 1.8, iw + 0.3, ih + 0.3, 'white');
  s.addImage({ path: IMG('web_tampilan.png'), x: X0 + 0.15, y: 1.95, w: iw, h: ih, altText: 'Tampilan versi web: persetujuan, kalibrasi, coba bebas, kuesioner' });
  T(s, 'widiandickha.github.io/project-kt_BUDDY', { x: X0, y: 1.8 + ih + 0.42, w: iw + 0.3, h: 0.32, fontSize: 13, bold: true, color: C.text2, align: 'center' });
  const x2 = X0 + iw + 0.6, w2 = 12.733 - x2;
  card(s, x2, 1.8, w2, 2.7, 'white');
  HD(s, 'Cara kerja', { x: x2 + 0.25, y: 1.95, w: w2 - 0.5 });
  bullets(s, ['Model YOLO diekspor ke ONNX; MediaPipe versi web.', 'analysis.js = salinan 1:1 aturan Python, parameter dari config.yaml.', 'Video tidak pernah dikirim; hanya jawaban dan ringkasan angka.'], { x: x2 + 0.25, y: 2.45, w: w2 - 0.5, h: 2.0, fontSize: 13 });
  const sw = (w2 - 0.25) / 2;
  stat(s, x2, 4.7, sw, 2.1, '599/599', 'detik dengan level sama (Python vs JavaScript)', 'uji otomatis ✓', { kind: 'peach', size: 28 });
  stat(s, x2 + sw + 0.25, 4.7, sw, 2.1, '0,005', 'selisih skor maksimum, hanya dari pembulatan', null, { kind: 'peach', size: 28 });
}

// ================================================================= 12 responden
{
  const D = U.demografi;
  const s = slide('Uji pengguna', 'Hasil uji pengguna', 'Siapa yang mencoba Stress Buddy',
    `Uji dilakukan jarak jauh pada 13 dan 14 Desember 2026. Responden membuka tautan di perangkat masing-masing dan melewati empat langkah: persetujuan dan data diri, kalibrasi 20 detik, coba bebas, lalu kuesioner. Dari ${U.n_isian} isian, dua dikeluarkan karena berasal dari anggota tim kami sendiri, sehingga ${U.n_analisis} isian dianalisis. Sebagian besar mahasiswa, hampir setengahnya berkacamata, dan dua pertiga mencoba dari laptop. Median lama mencoba sekitar dua menit.`);
  const steps = ['Persetujuan & data diri', 'Kalibrasi 20 detik', 'Coba bebas', 'Kuesioner 20 butir'];
  const w = 2.75, gap = 0.38;
  steps.forEach((t, i) => {
    const x = X0 + i * (w + gap);
    card(s, x, 1.8, w, 0.8, i === 3 ? 'peach' : 'white');
    numDot(s, i + 1, x + 0.2, 1.99, 0.42);
    T(s, t, { x: x + 0.75, y: 1.8, w: w - 0.85, h: 0.8, fontSize: 15, fontFace: HEAD, valign: 'middle' });
    if (i < 3) arrow(s, x + w + 0.04, 2.2, x + w + gap - 0.04, 2.2);
  });
  card(s, X0, 2.95, 3.6, 3.45, 'white');
  T(s, String(U.n_isian), { x: X0 + 0.3, y: 3.1, w: 1.4, h: 0.8, fontSize: 40, fontFace: HEAD, color: C.accent6 });
  T(s, 'isian masuk', { x: X0 + 1.45, y: 3.1, w: 1.9, h: 0.8, fontSize: 14, color: C.accent6, valign: 'middle' });
  T(s, '− 2 dikeluarkan', { x: X0 + 0.3, y: 3.95, w: 3.0, h: 0.35, fontSize: 15, bold: true, color: C.text2 });
  T(s, 'isian anggota tim pengembang, bukan responden independen', { x: X0 + 0.3, y: 4.33, w: 3.05, h: 0.95, fontSize: 12, color: C.accent6 });
  T(s, String(U.n_analisis), { x: X0 + 0.3, y: 5.3, w: 1.4, h: 0.85, fontSize: 44, fontFace: HEAD, color: C.text2 });
  T(s, 'isian dianalisis', { x: X0 + 1.45, y: 5.3, w: 1.9, h: 0.85, fontSize: 14, bold: true, valign: 'middle' });
  const tiles = [
    [`${D.status.Mahasiswa} · ${D.status.Pekerja}`, 'mahasiswa · pekerja'], [`${D.jenis_kelamin['Laki-laki']} · ${D.jenis_kelamin.Perempuan}`, 'laki-laki · perempuan'], [`${U.usia.min}–${U.usia.max}`, `tahun usia (rata-rata ${n(U.usia.mean)})`],
    [String(D.kacamata.Ya), 'responden berkacamata'], [`${U.n_laptop} · ${U.n_hp}`, 'mencoba dari laptop · HP'], [`${Math.round(U.durasi_demo.median)} dtk`, 'median lama mencoba'],
  ];
  const tx = X0 + 3.9, tw = (12.733 - tx - 0.5) / 3;
  tiles.forEach(([a, b], i) => {
    const x = tx + (i % 3) * (tw + 0.25), y = 2.95 + Math.floor(i / 3) * 1.85;
    stat(s, x, y, tw, 1.6, a, b, null, { size: 30, kind: i === 3 ? 'peach' : 'white' });
  });
}

// ================================================================= 13 SUS
{
  const s = slide('Uji pengguna', 'Hasil uji pengguna', `Skor SUS ${n(S.mean)}: nilai ${S.grade}`,
    `Skor System Usability Scale rata-rata ${n(S.mean)} dari ${S.n} responden. Pada skala Sauro dan Lewis ini nilai ${S.grade}, dengan kata sifat Good. Angka ini di atas acuan 68, tetapi selisihnya belum signifikan. Konsistensi jawaban tinggi, Cronbach alfa ${n(S.alpha, 2)}. Grafik menunjukkan ${susBin.A + susBin.B} dari ${S.n} responden memberi skor setara B atau A. Skor di laptop lebih tinggi daripada di HP, tetapi perbedaannya tidak signifikan. Kalau isian anggota tim ikut dihitung, rata-ratanya ${n(U.sus_semua.mean)}. Mengeluarkan jawaban yang asal tidak menurunkan rata-rata.`);
  card(s, X0, 1.8, 4.3, 5.0, 'peach');
  T(s, n(S.mean), { x: X0 + 0.35, y: 1.95, w: 3.6, h: 1.3, fontSize: 72, fontFace: HEAD, color: C.text2, valign: 'middle' });
  T(s, `rata-rata SUS (n = ${S.n})`, { x: X0 + 0.35, y: 3.25, w: 3.6, h: 0.35, fontSize: 15 });
  bullets(s, [
    `Nilai ${S.grade} (Good) · IK 95% ${n(S.ci95[0])}–${n(S.ci95[1])}`,
    `Vs acuan 68: belum signifikan (t = ${n(S.uji_t_vs_68.t, 2)}; p = ${n(S.uji_t_vs_68.p, 3)})`,
    `Cronbach α = ${n(S.alpha, 2)}`,
    `Laptop ${n(U.sus_laptop.mean)} vs HP ${n(U.sus_hp.mean)} (p = ${n(U.sus_laptop_vs_hp_p, 3)}, tidak signifikan)`,
  ], { x: X0 + 0.35, y: 3.8, w: 3.65, h: 2.0, fontSize: 14 });
  cat(s, 'celebrate', X0 + 3.45, 6.05, 1.15, false);
  card(s, X0 + 4.6, 1.8, WC - 4.6, 5.0, 'white');
  s.addChart(pres.charts.BAR, [{ name: 'Responden', labels: ['F (< 51,7)', 'D (51,7–62,6)', 'C (62,7–71,0)', 'B (71,1–80,7)', 'A (≥ 80,8)'], values: ['F', 'D', 'C', 'B', 'A'].map((k) => susBin[k]) }],
    Object.assign({}, AX, { x: X0 + 4.75, y: 1.9, w: WC - 4.9, h: 4.8, barDir: 'col', chartColors: [H.gray, H.gray, 'E8A87C', H.orange, H.rust], valAxisMinVal: 0, valAxisMajorUnit: 2, dataLabelFormatCode: '0', dataLabelPosition: 'outEnd', showLegend: false, title: 'Jumlah responden per nilai huruf SUS (skala Sauro–Lewis)', barGapWidthPct: 45, dataLabelFontSize: 13 }));
}

// ================================================================= 14 butir
{
  const order = ['kelucuan', 'kejelasan_saran', 'respons_deteksi', 'rasa_aman_privasi', 'ingin_memakai_lagi', 'kepercayaan_saran', 'kesesuaian_level', 'gangguan'];
  const lab = { kelucuan: 'Buddy lucu dan menyenangkan', kejelasan_saran: 'Saran jelas dan mudah dipahami', respons_deteksi: 'Bereaksi tepat saat pejam/menguap/dahi', rasa_aman_privasi: 'Merasa aman, video di perangkat', ingin_memakai_lagi: 'Mau memakai saat belajar/bekerja', kepercayaan_saran: 'Percaya saran Buddy', kesesuaian_level: 'Level sesuai yang dirasakan', gangguan: 'Buddy mengganggu (pernyataan negatif)' };
  const s = slide('Uji pengguna', 'Hasil uji pengguna', 'Buddy disukai dan tidak mengganggu',
    `Delapan butir tambahan memakai skala setuju 1 sampai 5. Nilai tertinggi untuk karakter Buddy yang lucu dan saran yang jelas. Butir gangguan adalah pernyataan negatif, jadi nilai rendah ${n(B.gangguan.mean, 2)} berarti baik: ${B.gangguan.tidak_setuju_pct} persen tidak merasa terganggu. Yang paling lemah adalah kesesuaian level dengan perasaan responden: hanya ${B.kesesuaian_level.setuju_pct} persen setuju. Penyebabnya, level sengaja lambat berubah, sedangkan responden hanya mencoba sekitar dua menit, sehingga ${U.level_akhir.rendah} dari ${U.n_analisis} responden mengakhiri sesi di level rendah.`);
  card(s, X0, 1.8, 7.9, 5.0, 'white');
  s.addChart(pres.charts.BAR, [{ name: 'Rata-rata', labels: order.map((k) => lab[k]), values: order.map((k) => B[k].mean) }],
    Object.assign({}, AX, { x: X0 + 0.15, y: 1.9, w: 7.6, h: 4.8, barDir: 'bar', catAxisOrientation: 'maxMin', chartColors: order.map((k) => (k === 'gangguan' ? H.gray : k === 'kesesuaian_level' ? H.orange : H.rust)), valAxisMinVal: 1, valAxisMaxVal: 5, valAxisMajorUnit: 1, dataLabelFormatCode: '0.00', dataLabelPosition: 'outEnd', showLegend: false, title: `Rata-rata butir pengalaman (1 = sangat tidak setuju, 5 = sangat setuju; n = ${U.n_analisis})`, barGapWidthPct: 45, catAxisLabelFontSize: 12, titleFontSize: 13 }));
  const x2 = X0 + 8.2, w2 = WC - 8.2;
  stat(s, x2, 1.8, w2, 1.5, `${B.gangguan.tidak_setuju_pct}%`, 'tidak merasa terganggu oleh Buddy', null, { size: 32 });
  stat(s, x2, 3.5, w2, 1.5, `${B.kelucuan.setuju_pct}%`, 'setuju Buddy lucu dan menyenangkan', null, { size: 32 });
  card(s, x2, 5.2, w2, 1.6, 'peach');
  T(s, `Perlu diperbaiki: ${B.kesesuaian_level.setuju_pct}%`, { x: x2 + 0.25, y: 5.32, w: w2 - 0.5, h: 0.4, fontSize: 16, fontFace: HEAD, color: C.text2 });
  T(s, `yang merasa level sesuai. Level naik setelah 20 detik, sedangkan sesi rata-rata ±2 menit; ${U.level_akhir.rendah} dari ${U.n_analisis} berakhir di level rendah.`, { x: x2 + 0.25, y: 5.75, w: w2 - 0.5, h: 1.0, fontSize: 13 });
}

// ================================================================= 15 skor vs lelah
{
  const kr = K['skor_rata~lelah_sebelum'], kp = K['perclos_rata~lelah_sebelum'], kl = K['skor_rata~kesesuaian_level'];
  const s = slide('Uji pengguna', 'Hasil uji pengguna', 'Skor sesi mengikuti rasa lelah responden',
    `Sebelum mencoba, responden menilai rasa lelahnya dari 1, segar banget, sampai 5, lelah banget. Makin lelah yang dilaporkan, makin tinggi skor rata-rata sesi. Korelasi Spearman-nya ${n(kr.rho, 2)}, terutama dari PERCLOS. Ini bukti awal bahwa skor mengukur hal yang benar, tetapi sebagian gerakan diperagakan, rasa lelah hanya satu pertanyaan, dan sesinya singkat. Rasa lelah juga turun setelah mencoba, tetapi karena tidak ada kelompok kontrol, kami tidak menyimpulkan itu efek aplikasi.`);
  card(s, X0, 1.8, 7.3, 5.0, 'white');
  const tn = ['Segar banget', 'Segar', 'Biasa', 'Lelah', 'Lelah banget'];
  s.addChart(pres.charts.BAR, [{ name: 'Skor rata-rata sesi', labels: byTired.map((b, i) => `${b.lv} · ${tn[i]} (n=${b.n})`), values: byTired.map((b) => +b.m.toFixed(1)) }],
    Object.assign({}, AX, { x: X0 + 0.15, y: 1.9, w: 7.0, h: 4.8, barDir: 'col', chartColors: [H.rust], valAxisMinVal: 0, valAxisMaxVal: 60, valAxisMajorUnit: 10, dataLabelFormatCode: '0.0', dataLabelPosition: 'outEnd', showLegend: false, title: 'Skor rata-rata sesi menurut rasa lelah sebelum mencoba', barGapWidthPct: 50, catAxisLabelFontSize: 11 }));
  const x2 = X0 + 7.6, w2 = WC - 7.6;
  stat(s, x2, 1.8, w2, 1.5, `ρ = ${n(kr.rho, 2)}`, `Spearman skor rata-rata vs rasa lelah (p < 0,001); PERCLOS ρ = ${n(kp.rho, 2)}`, null, { size: 32 });
  stat(s, x2, 3.5, w2, 1.5, `${n(U.lelah_sebelum.mean, 2)} → ${n(U.lelah_sesudah.mean, 2)}`, `rasa lelah sebelum → sesudah (Wilcoxon p = ${n(U.lelah_wilcoxon.p, 3)})`, null, { size: 28 });
  card(s, x2, 5.2, w2, 1.6, 'peach');
  T(s, 'Dibaca hati-hati', { x: x2 + 0.25, y: 5.32, w: w2 - 0.5, h: 0.4, fontSize: 16, fontFace: HEAD, color: C.text2 });
  T(s, `Gerakan sebagian diperagakan dan tanpa kelompok kontrol. Skor tidak berkorelasi dengan butir kesesuaian level (ρ = ${n(kl.rho, 2)}).`, { x: x2 + 0.25, y: 5.75, w: w2 - 0.5, h: 1.0, fontSize: 13 });
}

// ================================================================= 16 perangkat & komentar
{
  const dt = U.deteksi;
  const s = slide('Uji pengguna', 'Hasil uji pengguna', 'Perangkat dan suara responden',
    `Di laptop, versi web berjalan rata-rata ${n(U.fps_laptop.mean)} FPS dan ${U.n_laptop - U.fps_di_bawah_10.laptop} dari ${U.n_laptop} laptop di atas 10 FPS. Di HP hanya ${n(U.fps_hp.mean)} FPS. Gerakan tangan ke dahi jarang terdeteksi di HP karena kamera HP biasanya hanya menangkap wajah. Dua kalibrasi yang gagal sama-sama dari responden berkacamata. Komentar responden kebanyakan memuji Buddy yang lucu; masukannya soal kacamata, laptop yang berat, notifikasi suara, dan mode gelap.`);
  stat(s, X0, 1.8, 2.95, 1.6, `${n(U.fps_laptop.mean)} FPS`, `laptop (n = ${U.n_laptop}); ${U.n_laptop - U.fps_di_bawah_10.laptop} dari ${U.n_laptop} ≥ 10 FPS`, null, { size: 28 });
  stat(s, X0 + 3.2, 1.8, 2.95, 1.6, `${n(U.fps_hp.mean)} FPS`, `HP (n = ${U.n_hp}); semua di bawah 10 FPS`, null, { size: 28, kind: 'peach' });
  card(s, X0, 3.6, 6.15, 3.2, 'white');
  const lb = ['Pejam lama', 'Menguap', 'Tangan di dahi'];
  s.addChart(pres.charts.BAR, [
    { name: 'Laptop', labels: lb, values: ['pejam', 'menguap', 'dahi'].map((k) => pct(dt[k].laptop, U.n_laptop)) },
    { name: 'HP', labels: lb, values: ['pejam', 'menguap', 'dahi'].map((k) => pct(dt[k].hp, U.n_hp)) },
  ], Object.assign({}, AX, { x: X0 + 0.1, y: 3.68, w: 5.95, h: 3.05, barDir: 'col', barGrouping: 'clustered', chartColors: [H.rust, H.orange], valAxisMinVal: 0, valAxisMaxVal: 100, valAxisMajorUnit: 25, dataLabelFormatCode: '0"%"', valAxisLabelFormatCode: '0"%"', dataLabelPosition: 'outEnd', showLegend: true, legendPos: 'r', title: 'Responden yang gerakannya terdeteksi', barGapWidthPct: 60, titleFontSize: 13 }));
  const x2 = X0 + 6.45, w2 = WC - 6.45;
  HD(s, 'Kata responden', { x: x2, y: 1.8, w: w2 });
  const pick = ['R30', 'R24', 'R28', 'R10', 'R14', 'R16'];
  const kom = Object.fromEntries(U.komentar.map((c) => [c.kode, c.teks]));
  pick.forEach((k, i) => {
    const y = 2.3 + i * 0.75;
    card(s, x2, y, w2, 0.65, i < 3 ? 'white' : 'peach', 'kartu komentar');
    T(s, [{ text: `“${kom[k]}”`, options: { italic: true } }, { text: `  ${k}`, options: { fontSize: 11, color: C.accent6, bold: true } }], { x: x2 + 0.2, y, w: w2 - 0.4, h: 0.65, fontSize: 13, valign: 'middle' });
  });
}

// ================================================================= 17 implementasi & keterbatasan
{
  const s = slide('Penutup', 'Hasil implementasi, privasi, dan keterbatasan', 'Hasil implementasi aplikasi',
    'Aplikasi desktop punya Virtual Buddy dengan 12 ekspresi, dashboard harian, dan riwayat yang hanya berisi angka. Privasi dijaga di kedua versi: frame hanya ada di memori dan tidak pernah dikirim; 89 persen responden merasa aman. Keterbatasan yang masih ada: label dataset belum dikoreksi manual, kacamata menurunkan akurasi dan bisa menggagalkan kalibrasi, level terasa lambat di sesi singkat, HP belum mencapai 10 FPS, dan uji pengguna masih satu sesi tanpa kelompok kontrol. Aplikasi ini juga bukan alat diagnosis medis.');
  const ih = 3.0, iw = ih * 1628 / 1275;
  card(s, X0, 1.8, iw + 2.75, ih + 0.3, 'white');
  s.addImage({ path: IMG('dashboard_demo.png'), x: X0 + 0.15, y: 1.95, w: iw, h: ih, altText: 'Dashboard ringkasan harian (data demonstrasi)' });
  ['happy', 'eye_care', 'stretch', 'sleepy'].forEach((k, i) => cat(s, k, X0 + iw + 0.85 + (i % 2) * 1.2, 2.55 + Math.floor(i / 2) * 1.35, 1.1, false));
  const x2 = X0 + iw + 3.05, w2 = 12.733 - x2;
  card(s, x2, 1.8, w2, ih + 0.3, 'peach');
  HD(s, 'Privasi', { x: x2 + 0.25, y: 1.95, w: w2 - 0.5 });
  bullets(s, ['Frame hanya di memori, tidak disimpan', 'Database dan Sheet hanya berisi angka', 'Desktop berjalan tanpa internet', `${B.rasa_aman_privasi.setuju_pct}% responden merasa aman`], { x: x2 + 0.25, y: 2.45, w: w2 - 0.45, h: 2.6, fontSize: 14 });
  card(s, X0, 5.35, WC, 1.45, 'white');
  T(s, 'Keterbatasan', { x: X0 + 0.3, y: 5.47, w: 3, h: 0.35, fontSize: 16, fontFace: HEAD });
  bullets(s, ['Label dataset masih hasil pra-anotasi otomatis', 'Kacamata: akurasi −9,5 poin, 2 kalibrasi gagal', 'Level lambat berubah, terasa kurang sesuai di sesi singkat'], { x: X0 + 0.3, y: 5.85, w: 5.8, h: 0.95, fontSize: 13, paraSpaceAfter: 2 });
  bullets(s, ['HP belum mencapai 10 FPS', `Uji pengguna: ${U.n_analisis} orang, satu sesi, tanpa kontrol`, 'Bukan alat diagnosis medis'], { x: X0 + 6.35, y: 5.85, w: 5.6, h: 0.95, fontSize: 13 });
}

// ================================================================= 18 kesimpulan
{
  const s = slide('Penutup', 'Kesimpulan, saran, dan demonstrasi', 'Kesimpulan dan langkah selanjutnya',
    'Kesimpulannya: detektor mencapai mAP50 0,956 dan model final signifikan lebih akurat dari model awal; aplikasi memenuhi target real-time; versi web terbukti setara; dan uji pengguna memberi SUS 72,7 dengan Buddy yang disukai serta skor yang sejalan dengan rasa lelah. Langkah selanjutnya: mengoreksi label dan menambah data kacamata, studi lapangan beberapa hari dengan aplikasi desktop, membuat level lebih mudah dipahami di awal sesi, dan mode ringan untuk HP. Setelah ini kami tunjukkan demo langsung.');
  const y = 1.8, h = 5.0;
  card(s, X0, y, 4.55, h, 'white');
  HD(s, 'Kesimpulan', { x: X0 + 0.3, y: y + 0.25, w: 4 });
  bullets(s, [
    'mAP50 0,956; model final lebih akurat dari v1 (0,832 → 0,877, p < 0,001).',
    'Memenuhi target real-time: 10,8 FPS, 0,75 detik, CPU 36%.',
    'Versi web setara dengan versi Python (599/599 detik).',
    `SUS ${n(S.mean)} (nilai ${S.grade}); Buddy disukai dan skor sejalan dengan rasa lelah (ρ = ${n(K['skor_rata~lelah_sebelum'].rho, 2)}).`,
  ], { x: X0 + 0.3, y: y + 0.8, w: 3.95, h: 4.1, fontSize: 16, paraSpaceAfter: 12 });
  const x2 = X0 + 4.85;
  card(s, x2, y, 4.25, h, 'white');
  HD(s, 'Saran pengembangan', { x: x2 + 0.3, y: y + 0.25, w: 3.8 });
  bullets(s, [
    'Koreksi label manual; tambah data kacamata dan kerutan dahi.',
    'Studi lapangan beberapa hari dengan aplikasi desktop dan kelompok pembanding.',
    'Level lebih responsif dan dijelaskan di awal sesi.',
    'Mode ringan untuk HP, notifikasi suara, dan mode gelap.',
  ], { x: x2 + 0.3, y: y + 0.8, w: 3.65, h: 4.1, fontSize: 16, paraSpaceAfter: 12 });
  const x3 = x2 + 4.55, w3 = 12.733 - x3;
  card(s, x3, y, w3, h, 'peach');
  cat(s, 'celebrate', x3 + w3 / 2, y + 1.45, 2.0, false);
  T(s, 'Live demo', { x: x3 + 0.2, y: y + 2.65, w: w3 - 0.4, h: 0.45, fontSize: 22, fontFace: HEAD, color: C.text2, align: 'center' });
  T(s, 'Aplikasi desktop: kamera, Virtual Buddy, dashboard. Versi web: satu tautan untuk dicoba.', { x: x3 + 0.25, y: y + 3.15, w: w3 - 0.5, h: 1.0, fontSize: 14, align: 'center' });
  T(s, [{ text: 'widiandickha.github.io/', options: { breakLine: true } }, { text: 'project-kt_BUDDY' }], { x: x3 + 0.15, y: y + 4.2, w: w3 - 0.3, h: 0.6, fontSize: 13, bold: true, color: C.text2, align: 'center' });
}

// ---------------------------------------------------------------- tulis + warna tema
(async () => {
  await pres.writeFile({ fileName: OUT });
  const JSZip = require(require.resolve('jszip', { paths: [require.resolve('pptxgenjs')] }));
  const zip = await JSZip.loadAsync(fs.readFileSync(OUT));
  const SL = ['dk1', 'lt1', 'dk2', 'lt2', 'accent1', 'accent2', 'accent3', 'accent4', 'accent5', 'accent6', 'hlink', 'folHlink'];
  const scheme = `<a:clrScheme name="${THEME.name}">` + SL.map((k) => `<a:${k}><a:srgbClr val="${THEME.colors[k]}"/></a:${k}>`).join('') + '</a:clrScheme>';
  const tp = 'ppt/theme/theme1.xml';
  zip.file(tp, (await zip.file(tp).async('string')).replace(/<a:clrScheme\b[\s\S]*?<\/a:clrScheme>/, () => scheme).replace(/(<a:(?:theme|fontScheme)\b[^>]*?\bname=")[^"]*"/g, (_, h) => `${h}${THEME.name}"`));
  for (const name of Object.keys(zip.files)) {
    if (zip.files[name].dir) { delete zip.files[name]; continue; }
    if (!name.endsWith('.xml')) continue;
    let xml = await zip.file(name).async('string');
    const bad = xml.match(/<a:srgbClr val="((?![0-9A-Fa-f]{6}")[^"]*)"/);
    if (bad) throw new Error(`${name}: warna bukan hex (${bad[1]})`);
    if (xml.includes('<c:crossesAt val="autoZero"/>')) zip.file(name, xml.replaceAll('<c:crossesAt val="autoZero"/>', '<c:crosses val="autoZero"/>'));
  }
  fs.writeFileSync(OUT, await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
  console.log('ok', OUT, 'slide', pres.slides.length);
})();
