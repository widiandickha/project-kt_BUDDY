// Membuat docs/Laporan_Akhir_Stress_Buddy.docx dari isi repositori.
// Angka uji pengguna dibaca dari docs/eval/uji_pengguna.json dan uji_pengguna_anon.csv
// (keduanya dibuat oleh scripts/analyze_user_test.py), jadi jalankan skrip itu dulu bila data berubah.
//
//   npm install docx@9          (sekali, di folder mana saja; set NODE_PATH bila perlu)
//   node scripts/build_laporan.js [keluaran.docx]
//
// Daftar isi, daftar tabel, dan daftar gambar adalah field Word: perbarui di Word
// (References > Update Table) atau lewat scripts/export_pdf.applescript.

const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle,
  ShadingType, ImageRun, Footer, PageNumber, NumberFormat, LevelFormat, TabStopType, VerticalAlign, HeadingLevel,
  TableOfContents, SimpleField,
} = require('docx');

const REPO = path.resolve(__dirname, '..');
const OUT = process.argv[2] || path.join(REPO, 'docs/Laporan_Akhir_Stress_Buddy.docx');
const A = (p) => path.join(REPO, p);
const U = JSON.parse(fs.readFileSync(A('docs/eval/uji_pengguna.json'), 'utf8'));
const TW = 7937; // lebar teks (dxa): A4 21 cm − kiri 4 cm − kanan 3 cm
const FONT = 'Times New Roman';
const HL = { highlight: 'yellow' };

// ---------- angka ----------
const n = (x, d = 1) => Number(x).toFixed(d).replace('.', ',');
const pv = (p) => (p < 0.001 ? 'p < 0,001' : `p = ${n(p, 3)}`);
const nn = (x, d = 1) => (x === '' || x == null ? '–' : n(x, d)); // sel kosong di CSV
const pct = (a, b) => `${Math.round((100 * a) / b)}%`;

// ---------- CSV anonim (untuk Lampiran B dan ringkasan per perangkat) ----------
function parseCSV(txt) {
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (q) { if (c === '"' && txt[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else if (c !== '\r') cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  const [h, ...body] = rows;
  return body.filter((r) => r.length === h.length).map((r) => Object.fromEntries(h.map((k, i) => [k, r[i]])));
}
const RESP = parseCSV(fs.readFileSync(A('docs/eval/uji_pengguna_anon.csv'), 'utf8'));
const EXCL = Object.fromEntries(U.eksklusi.map((e) => [e.kode, e.alasan_eksklusi]));
const CLEAN = RESP.filter((r) => !EXCL[r.kode]);
const isHP = (r) => ['iPhone', 'Android'].includes(r.perangkat);
const median = (a) => { const v = [...a].sort((x, y) => x - y); const m = v.length >> 1; return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; };
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;

// ---------- sitasi IEEE: [@kunci] diberi nomor menurut urutan kemunculan ----------
const REFS = {
  tsubota: 'K. Tsubota dan K. Nakamori, "Dry eyes and video display terminals," *New England Journal of Medicine*, vol. 328, no. 8, hlm. 584, 1993, doi: 10.1056/NEJM199302253280817.',
  rosenfield: 'M. Rosenfield, "Computer vision syndrome: a review of ocular causes and potential treatments," *Ophthalmic and Physiological Optics*, vol. 31, no. 5, hlm. 502–515, 2011, doi: 10.1111/j.1475-1313.2011.00834.x.',
  soukupova: 'T. Soukupová dan J. Čech, "Real-time eye blink detection using facial landmarks," dalam *Proc. 21st Computer Vision Winter Workshop*, Rimske Toplice, 2016.',
  dinges: 'D. F. Dinges dan R. Grace, "PERCLOS: A valid psychophysiological measure of alertness as assessed by psychomotor vigilance," Federal Highway Administration, Washington, DC, Tech. Brief FHWA-MCRT-98-006, 1998.',
  redmon: 'J. Redmon, S. Divvala, R. Girshick, dan A. Farhadi, "You only look once: Unified, real-time object detection," dalam *Proc. IEEE Conf. Computer Vision and Pattern Recognition (CVPR)*, 2016, hlm. 779–788.',
  jocher: 'G. Jocher, A. Chaurasia, dan J. Qiu, *Ultralytics YOLOv8*, versi 8.0.0, 2023. [Daring]. Tersedia: https://github.com/ultralytics/ultralytics',
  lin: 'T.-Y. Lin dkk., "Microsoft COCO: Common objects in context," dalam *Proc. European Conf. Computer Vision (ECCV)*, 2014, hlm. 740–755.',
  lugaresi: 'C. Lugaresi dkk., "MediaPipe: A framework for building perception pipelines," arXiv:1906.08172, 2019.',
  kartynnik: 'Y. Kartynnik, A. Ablavatski, I. Grishchenko, dan M. Grundmann, "Real-time facial surface geometry from monocular video on mobile GPUs," arXiv:1907.06724, 2019.',
  weng: 'C.-H. Weng, Y.-H. Lai, dan S.-H. Lai, "Driver drowsiness detection via a hierarchical temporal deep belief network," dalam *Asian Conf. Computer Vision (ACCV) Workshops*, 2016, hlm. 117–133.',
  ghoddoosian: 'R. Ghoddoosian, M. Galib, dan V. Athitsos, "A realistic dataset and baseline temporal model for early drowsiness detection," dalam *Proc. IEEE/CVF CVPR Workshops*, 2019.',
  brooke: 'J. Brooke, "SUS: A \'quick and dirty\' usability scale," dalam *Usability Evaluation in Industry*, P. W. Jordan, B. Thomas, B. A. Weerdmeester, dan I. L. McClelland, Ed. London: Taylor & Francis, 1996, hlm. 189–194.',
  bangor08: 'A. Bangor, P. T. Kortum, dan J. T. Miller, "An empirical evaluation of the System Usability Scale," *International Journal of Human–Computer Interaction*, vol. 24, no. 6, hlm. 574–594, 2008, doi: 10.1080/10447310802205776.',
  bangor09: 'A. Bangor, P. Kortum, dan J. Miller, "Determining what individual SUS scores mean: Adding an adjective rating scale," *Journal of Usability Studies*, vol. 4, no. 3, hlm. 114–123, 2009.',
  sauro: 'J. Sauro dan J. R. Lewis, *Quantifying the User Experience: Practical Statistics for User Research*, ed. ke-2. Cambridge, MA: Morgan Kaufmann, 2016.',
  lewis18: 'J. R. Lewis, "The System Usability Scale: Past, present, and future," *International Journal of Human–Computer Interaction*, vol. 34, no. 7, hlm. 577–590, 2018, doi: 10.1080/10447318.2018.1455307.',
  sharfina: 'Z. Sharfina dan H. B. Santoso, "An Indonesian adaptation of the System Usability Scale (SUS)," dalam *Proc. Int. Conf. Advanced Computer Science and Information Systems (ICACSIS)*, 2016, hlm. 145–148.',
  cronbach: 'L. J. Cronbach, "Coefficient alpha and the internal structure of tests," *Psychometrika*, vol. 16, no. 3, hlm. 297–334, 1951.',
  onnx: 'ONNX Runtime developers, *ONNX Runtime*, 2021. [Daring]. Tersedia: https://onnxruntime.ai',
};
const order = [];
function cite(t) {
  return t.replace(/\[@([^\]]+)\]/g, (_, g) => g.split(/;\s*/).map((k) => {
    k = k.replace(/^@/, '');
    if (!REFS[k]) throw new Error('referensi tidak dikenal: ' + k);
    if (!order.includes(k)) order.push(k);
    return `[${order.indexOf(k) + 1}]`;
  }).join(', '));
}

// ---------- markup sebaris: **tebal** (boleh berisi *miring*), *miring*, `kode` ----------
function runs(text, base = {}) {
  text = cite(text);
  const out = [];
  const re = /\*\*((?:[^*]|\*[^*]+\*)+)\*\*|\*([^*]+)\*|`([^`]+)`/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(new TextRun({ text: text.slice(last, m.index), ...base }));
    if (m[1] != null) out.push(...runs(m[1], { ...base, bold: true }));
    else if (m[2] != null) out.push(new TextRun({ text: m[2], ...base, italics: true }));
    else out.push(new TextRun({ text: m[3], ...base, font: 'Courier New', size: (base.size || 24) - 2 }));
    last = re.lastIndex;
  }
  if (last < text.length) out.push(new TextRun({ text: text.slice(last), ...base }));
  return out;
}

// ---------- blok ----------
let body = [];
const P = (t, o = {}) => body.push(new Paragraph({ children: runs(t), alignment: AlignmentType.JUSTIFIED, spacing: { after: 120 }, ...o }));
const H2 = (t) => body.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: runs(t) }));
const H3 = (t) => body.push(new Paragraph({ heading: HeadingLevel.HEADING_3, children: runs(t) }));
let chap = 0;
const LBL = {}; // label tabel/gambar yang dirujuk dari bab lain
function CH(roman, title, num) {
  chap = num;
  body.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(`BAB ${roman}`), new TextRun({ text: title, break: 1 })] }));
}
const FRONT = (t) => body.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(t)] }));

let numCount = 0; const numRefs = [];
function OL(items) {
  const ref = 'num' + (++numCount); numRefs.push(ref);
  items.forEach((t) => body.push(new Paragraph({ children: runs(t), numbering: { reference: ref, level: 0 }, alignment: AlignmentType.JUSTIFIED, spacing: { after: 60 } })));
}
const UL = (items) => items.forEach((t) => body.push(new Paragraph({ children: runs(t), numbering: { reference: 'bullet', level: 0 }, alignment: AlignmentType.JUSTIFIED, spacing: { after: 60 } })));

const tabNo = {}, figNo = {}, kodeNo = {};
const nextTab = () => `Tabel ${chap}.${(tabNo[chap] || 0) + 1}`;
const nextFig = () => `Gambar ${chap}.${(figNo[chap] || 0) + 1}`;
// Daftar tabel/gambar memakai field TC (\f t / \f g) agar tidak bergantung pada pemisah daftar locale Word.
const plain = (t) => cite(t).replace(/[*`]/g, '').replace(/"/g, "'");
const TC = (text, id) => new SimpleField(`TC "${text}" \\f ${id} \\l 1`);
function capTable(t) {
  tabNo[chap] = (tabNo[chap] || 0) + 1;
  const label = `Tabel ${chap}.${tabNo[chap]}`;
  body.push(new Paragraph({ style: 'KeteranganTabel', keepNext: true, children: [TC(`${label} ${plain(t)}`, 't'), new TextRun({ text: label + ' ', bold: true }), ...runs(t)] }));
}
function capFig(t) {
  figNo[chap] = (figNo[chap] || 0) + 1;
  const label = `Gambar ${chap}.${figNo[chap]}`;
  body.push(new Paragraph({ style: 'KeteranganGambar', children: [TC(`${label} ${plain(t)}`, 'g'), new TextRun({ text: label + ' ', bold: true }), ...runs(t)] }));
}

const gray = { style: BorderStyle.SINGLE, size: 4, color: '808080' };
const borders = { top: gray, bottom: gray, left: gray, right: gray };
function TABLE(caption, widths, header, rows, opts = {}) {
  capTable(caption);
  const size = opts.size || 20;
  const sum = widths.reduce((a, b) => a + b, 0);
  const w = widths.map((x) => Math.round((x / sum) * TW));
  w[w.length - 1] += TW - w.reduce((a, b) => a + b, 0);
  const mk = (txt, i, isHead, bold, keep) => new TableCell({
    width: { size: w[i], type: WidthType.DXA }, borders,
    shading: isHead ? { type: ShadingType.CLEAR, color: 'auto', fill: 'D9D9D9' } : bold ? { type: ShadingType.CLEAR, color: 'auto', fill: 'F2F2F2' } : undefined,
    margins: { top: 40, bottom: 40, left: 80, right: 80 }, verticalAlign: VerticalAlign.CENTER,
    children: String(txt).split('\n').map((line) => new Paragraph({
      spacing: { line: 240, after: 0 }, keepNext: !!keep,
      alignment: isHead || (opts.center || []).includes(i) ? AlignmentType.CENTER : AlignmentType.LEFT,
      children: runs(line, { size, ...(isHead || bold ? { bold: true } : {}) }),
    })),
  });
  const trs = [new TableRow({ tableHeader: true, cantSplit: true, children: header.map((h, i) => mk(h, i, true, false, true)) })];
  // tabel pendek (≤ 10 baris) dijaga utuh; pada tabel panjang hanya baris terakhir yang ikut baris "Sumber"
  const keepAll = rows.length <= 10;
  rows.forEach((r, ri) => trs.push(new TableRow({ cantSplit: true, children: r.map((c, i) => mk(c, i, false, opts.boldLast && ri === rows.length - 1,
    keepAll ? ri < rows.length - 1 || !!opts.source : ri === rows.length - 1 && !!opts.source)) })));
  body.push(new Table({ width: { size: TW, type: WidthType.DXA }, columnWidths: w, alignment: AlignmentType.CENTER, rows: trs }));
  body.push(new Paragraph({ alignment: opts.source ? AlignmentType.LEFT : AlignmentType.CENTER, spacing: { before: 40, after: 200, line: 240 },
    children: opts.source ? runs('Sumber: ' + opts.source, { size: 20, italics: false }) : [] }));
}

function pngSize(p) { const b = fs.readFileSync(p); return [b.readUInt32BE(16), b.readUInt32BE(20)]; }
function FIG(file, caption, maxW = 529) {
  const [w, h] = pngSize(file);
  const W = Math.min(maxW, 529), H = Math.round((h * W) / w);
  body.push(new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 120, after: 0, line: 240 },
    children: [new ImageRun({ type: 'png', data: fs.readFileSync(file), transformation: { width: W, height: H } })] }));
  capFig(caption);
}
function EQ(expr, no) {
  body.push(new Paragraph({ tabStops: [{ type: TabStopType.CENTER, position: Math.round(TW / 2) }, { type: TabStopType.RIGHT, position: TW }],
    spacing: { before: 60, after: 120 }, children: [new TextRun('\t'), ...runs(expr), new TextRun(`\t(${no})`)] }));
}
function CODE(caption, lines) {
  kodeNo[chap] = (kodeNo[chap] || 0) + 1;
  body.push(new Paragraph({ style: 'KeteranganTabel', keepNext: true, children: [new TextRun({ text: `Kode ${chap}.${kodeNo[chap]} `, bold: true }), new TextRun(caption)] }));
  body.push(new Table({ width: { size: TW, type: WidthType.DXA }, columnWidths: [TW], alignment: AlignmentType.CENTER, rows: [new TableRow({ children: [new TableCell({
    width: { size: TW, type: WidthType.DXA }, borders, shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'F2F2F2' },
    margins: { top: 80, bottom: 80, left: 140, right: 140 },
    children: lines.map((l) => new Paragraph({ spacing: { line: 240, after: 0 }, children: [new TextRun({ text: l || ' ', font: 'Courier New', size: 18 })] })) })] })] }));
  body.push(new Paragraph({ spacing: { after: 120, line: 240 }, children: [] }));
}

// =====================================================================
// HALAMAN SAMPUL
// =====================================================================
const cover = [];
const C = (children, o = {}) => cover.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { line: 276, after: 0 }, ...o, children }));
C([new TextRun({ text: 'LAPORAN AKHIR PROYEK', bold: true, size: 28 })], { spacing: { before: 600, after: 480 } });
C([new TextRun({ text: 'STRESS BUDDY', bold: true, size: 36 })], { spacing: { after: 200 } });
C([new TextRun({ text: 'DETEKSI DINI KELELAHAN DAN STRES SERTA EVALUASI KEBIASAAN PENGGUNA KOMPUTER BERBASIS WEBCAM DENGAN YOLOv8, MEDIAPIPE, DAN VIRTUAL BUDDY', bold: true, size: 28 })], { spacing: { line: 300, after: 480 } });
C([new TextRun({ text: 'Disusun untuk memenuhi tugas mata kuliah ', size: 24 }), new TextRun({ text: '[Nama Mata Kuliah]', size: 24, ...HL })], { spacing: { after: 720 } });
C([new TextRun({ text: '[Logo Universitas]', size: 24, ...HL })], { spacing: { before: 600, after: 1000 } });
C([new TextRun({ text: 'Disusun oleh:', size: 24 })], { spacing: { after: 120 } });
['Kadek Pande Satya Mandala – 2505551067', 'Putu Widi Andika – 2505551069', 'Adrian Ghasi Laksmana – 2505551144'].forEach((t) => C([new TextRun({ text: t, size: 24 })], { spacing: { after: 60 } }));
C([new TextRun({ text: 'Dosen pengampu: ', size: 24 }), new TextRun({ text: '[Nama Dosen]', size: 24, ...HL })], { spacing: { before: 240, after: 1000 } });
['PROGRAM STUDI TEKNOLOGI INFORMASI', 'FAKULTAS TEKNIK', 'UNIVERSITAS UDAYANA'].forEach((t) => C([new TextRun({ text: t, bold: true, size: 26, ...HL })]));
C([new TextRun({ text: '2026', bold: true, size: 26 })], { spacing: { before: 120 } });

// =====================================================================
// ABSTRAK, ABSTRACT, DAFTAR
// =====================================================================
const S = U.sus, B = U.butir_tambahan, K = U.korelasi;
FRONT('ABSTRAK');
P(`Mahasiswa dan pekerja menghabiskan banyak waktu di depan layar, sementara tanda kelelahan seperti mata yang sering terpejam, menguap, dan tangan yang memegangi dahi kerap tidak disadari. Proyek ini membangun Stress Buddy, aplikasi desktop yang mendeteksi tanda visual tersebut dari *webcam* dan memberi umpan balik melalui karakter kucing *Virtual Buddy*. Detektor YOLOv8n tiga kelas (mata tertutup, mata terbuka, menguap) dipadukan dengan *landmark* MediaPipe dan YOLOv8n-pose, lalu lima indikator digabung menjadi skor 0–100 dengan *sliding window* 60 detik, *Exponential Moving Average*, dan *hysteresis*. Seluruh pemrosesan berjalan di perangkat dan frame video tidak disimpan. Detektor dilatih dari 10.671 gambar 17 sumber subjek dan mencapai mAP50 0,956 pada subjek uji, dengan catatan label masih berupa pra-anotasi otomatis. Di Apple M4 sistem berjalan 10,8–11,1 FPS dengan pemakaian CPU 36% (MPS) dan latensi rata-rata ±0,75 detik. Untuk uji pengguna, logika analisis dipindahkan ke versi web yang menghasilkan level dan statistik identik dengan versi Python pada uji kesetaraan. Sebanyak ${U.n_isian} responden mencoba versi web; ${U.n_analisis} isian valid memberi skor *System Usability Scale* (SUS) ${n(S.mean)} (IK 95% ${n(S.ci95[0])}–${n(S.ci95[1])}; nilai ${S.grade}), di atas acuan 68 tetapi belum signifikan (${pv(S.uji_t_vs_68.p)}). Responden menilai saran Buddy jelas (${B.kejelasan_saran.setuju_pct}% setuju) dan tidak mengganggu (${B.gangguan.tidak_setuju_pct}% tidak setuju bahwa Buddy mengganggu). Skor rata-rata sesi berkorelasi dengan rasa lelah yang dilaporkan sebelum mencoba (ρ = ${n(K['skor_rata~lelah_sebelum'].rho, 2)}), tetapi hanya ${B.kesesuaian_level.setuju_pct}% responden merasa level yang ditampilkan sesuai dengan perasaannya. Stress Buddy adalah alat bantu kesadaran diri, bukan alat diagnosis medis.`);
P('**Kata kunci:** deteksi kelelahan, YOLOv8, MediaPipe, *System Usability Scale*, *privacy by design*, *virtual buddy*', { alignment: AlignmentType.LEFT });

FRONT('ABSTRACT');
const EN = (t) => body.push(new Paragraph({ children: runs(t, { italics: true }), alignment: AlignmentType.JUSTIFIED, spacing: { after: 120 } }));
EN(`Students and office workers spend long hours in front of screens, and signs of fatigue such as frequent eye closure, yawning, and resting a hand on the forehead often go unnoticed. This project builds Stress Buddy, a desktop application that detects these visual signs from a webcam and gives feedback through a cat character, the Virtual Buddy. A three-class YOLOv8n detector (eyes closed, eyes open, yawn) is combined with MediaPipe facial landmarks and YOLOv8n-pose, and five indicators are merged into a 0–100 score using a 60-second sliding window, an exponential moving average, and hysteresis. All processing runs on the device and video frames are never stored. The detector was trained on 10,671 images from 17 subject sources and reached an mAP50 of 0.956 on a held-out subject, measured against automatically pre-annotated labels. On an Apple M4 the system runs at 10.8–11.1 FPS with 36% CPU usage (MPS) and an average latency of about 0.75 s. For user testing, the analysis logic was ported to a web version that produced identical levels and statistics to the Python version in an equivalence test. ${U.n_isian} participants tried the web version; the ${U.n_analisis} valid responses gave a System Usability Scale (SUS) score of ${S.mean.toFixed(1)} (95% CI ${S.ci95[0].toFixed(1)}–${S.ci95[1].toFixed(1)}; grade ${S.grade}), above the benchmark of 68 but not significantly (p = ${S.uji_t_vs_68.p.toFixed(3)}). Participants rated the advice as clear (${B.kejelasan_saran.setuju_pct}% agreed) and the Buddy as not disruptive (${B.gangguan.tidak_setuju_pct}% disagreed that it was disruptive). The mean session score correlated with self-reported fatigue before the session (ρ = ${K['skor_rata~lelah_sebelum'].rho.toFixed(2)}), but only ${B.kesesuaian_level.setuju_pct}% of participants felt that the displayed level matched how they felt. Stress Buddy is a self-awareness aid, not a medical diagnostic tool.`);
body.push(new Paragraph({ alignment: AlignmentType.LEFT, spacing: { after: 120 }, children: [new TextRun({ text: 'Keywords: ', bold: true, italics: true }), new TextRun({ text: 'fatigue detection, YOLOv8, MediaPipe, System Usability Scale, privacy by design, virtual buddy', italics: true })] }));

FRONT('DAFTAR ISI');
body.push(new TableOfContents('Daftar Isi', { hyperlink: true, headingStyleRange: '1-3' }));
FRONT('DAFTAR TABEL');
body.push(new TableOfContents('Daftar Tabel', { hyperlink: true, tcFieldIdentifier: 't' }));
FRONT('DAFTAR GAMBAR');
body.push(new TableOfContents('Daftar Gambar', { hyperlink: true, tcFieldIdentifier: 'g' }));
const front = body; body = [];

// =====================================================================
// BAB I
// =====================================================================
CH('I', 'PENDAHULUAN', 1);
H2('1.1 Latar Belakang');
P('Pekerja kantoran, mahasiswa, dan pekerja kreatif kini menghabiskan sebagian besar harinya di depan layar komputer. Kebiasaan ini memunculkan tanda kelelahan yang sering tidak disadari. Saat menatap layar, laju kedip turun jauh dibandingkan saat rileks sehingga mata terasa kering dan lelah [@tsubota; @rosenfield]. Tanda lain berupa kantuk yang terlihat dari mata terpejam lebih lama dan menguap berulang, tangan yang sering memegangi dahi, postur membungkuk, wajah yang terlalu dekat ke layar, serta jam kerja panjang tanpa jeda. Bila dibiarkan menumpuk dari hari ke hari, kondisi tersebut dapat berkembang menjadi kelelahan kronis atau *burnout*.');
P('Sebagian besar tanda tersebut dapat diamati secara visual. Hampir setiap laptop sudah memiliki *webcam*, dan teknik visi komputer modern seperti deteksi objek YOLOv8 dan *landmark* wajah MediaPipe mampu berjalan secara *real-time* di laptop. Tantangannya ada pada dua hal. Pertama, pemantauan berbasis kamera menimbulkan kekhawatiran privasi bila video dikirim atau disimpan di server. Kedua, peringatan berupa alarm justru dapat mengganggu pekerjaan yang sedang berlangsung.');
P('Karena itu, proyek ini membangun **Stress Buddy**, aplikasi desktop yang memantau tanda visual kelelahan dan stres melalui *webcam*, menggabungkannya menjadi skor yang stabil, lalu memberi umpan balik secara ramah melalui karakter kucing *Virtual Buddy* yang duduk di tepi bawah layar. Seluruh pemrosesan berjalan di perangkat pengguna, frame video tidak pernah disimpan, dan riwayat yang dicatat hanya berupa angka untuk evaluasi kebiasaan kerja harian melalui *dashboard*. Agar penerimaan pengguna dapat diukur tanpa meminta responden memasang Python, logika analisis yang sama juga dijalankan dalam versi web, lalu diuji oleh 30 responden. Sistem ini diposisikan sebagai alat bantu kesadaran diri, **bukan alat diagnosis medis**.');
H2('1.2 Rumusan Masalah');
OL([
  'Bagaimana mendeteksi indikator visual kelelahan dan stres (mata tertutup, kedipan, menguap, tangan ke dahi, postur, dan jarak ke layar) secara *real-time* dari *webcam* menggunakan YOLOv8 dan *landmark* wajah?',
  'Bagaimana menggabungkan indikator-indikator tersebut menjadi skor stres yang stabil dan tidak berfluktuasi?',
  'Bagaimana menyampaikan umpan balik dan saran kepada pengguna melalui *Virtual Buddy* tanpa mengganggu pekerjaan?',
  'Bagaimana kinerja sistem dari sisi akurasi detektor dan performa komputasi?',
  'Bagaimana penerimaan pengguna terhadap sistem, dilihat dari kegunaan, pengalaman berinteraksi dengan *Virtual Buddy*, dan kesesuaian skor dengan rasa lelah yang dirasakan?',
]);
H2('1.3 Tujuan');
OL([
  'Membangun detektor wajah YOLOv8 tiga kelas (mata_tertutup, mata_terbuka, menguap) yang dipadukan dengan *landmark* MediaPipe dan YOLOv8-pose untuk mengekstrak fitur per frame.',
  'Merancang skor stres berbasis aturan dengan *sliding window*, *Exponential Moving Average* (EMA), dan *hysteresis*, dilengkapi tren *burnout* dan evaluasi kebiasaan kerja.',
  'Membangun *Virtual Buddy* dengan 12 ekspresi, *state machine*, pengendali frekuensi saran, dan *Quest* interaktif, serta *dashboard* ringkasan harian.',
  'Mengukur kinerja sistem terhadap target spesifikasi: mAP50 ≥ 0,80 per kelas, ≥ 10 FPS, latensi < 1 detik, dan pemakaian CPU < 40%.',
  'Mengukur penerimaan pengguna melalui uji coba versi web dengan kuesioner *System Usability Scale* (SUS) dan butir pengalaman tambahan, serta melihat keterkaitan skor sistem dengan rasa lelah yang dilaporkan responden.',
]);
H2('1.4 Ruang Lingkup');
UL([
  'Sistem ditujukan untuk satu pengguna di depan satu *webcam*. Bila terdapat beberapa orang, estimasi pose memakai orang dengan ukuran terbesar.',
  'Detektor wajah mengenali tiga kelas: mata_tertutup, mata_terbuka, dan menguap. Indikator kerutan dahi tidak disertakan pada versi final karena tidak tersedia dataset terbuka yang sesuai (Subbab 5.1).',
  'Skor stres adalah indikator perilaku visual di depan layar, bukan ukuran klinis stres.',
  'Platform uji utama aplikasi desktop adalah macOS (Apple Silicon); aplikasi juga dirancang untuk Windows. Deteksi aplikasi *fullscreen* bersifat *best-effort*.',
  'Aplikasi desktop memproses seluruh data secara lokal tanpa pengiriman data ke server. Versi web juga memproses video di browser; yang dikirim hanya jawaban kuesioner dan ringkasan angka sesi (Subbab 4.10).',
  'Uji pengguna memakai versi web dalam satu sesi singkat, bukan pemakaian aplikasi desktop selama berhari-hari.',
]);
H2('1.5 Manfaat');
P('Bagi pengguna, sistem membantu menyadari kebiasaan kerja dan tanda lelah sejak dini, lengkap dengan saran sederhana seperti istirahat, minum, peregangan, dan istirahat mata. Bagi bidang keilmuan, proyek ini menjadi contoh penerapan deteksi objek dan *landmark* wajah untuk pemantauan kesejahteraan dengan desain yang mengutamakan privasi (*privacy by design*), sekaligus contoh cara menguji penerimaan pengguna aplikasi visi komputer lewat browser tanpa mengirim video.');

// =====================================================================
// BAB II
// =====================================================================
CH('II', 'LANDASAN TEORI', 2);
P(`Bab ini menjelaskan teori yang menjadi dasar setiap komponen sistem. ${nextTab()} memetakan setiap topik ke komponen proyek yang memakainya.`);
TABLE('Topik landasan teori dan keterkaitannya dengan sistem', [2.2, 3.4, 2.4], ['Topik', 'Isi', 'Dipakai di'], [
  ['*Eye Aspect Ratio* (EAR)', 'Rasio jarak vertikal dan horizontal enam titik mata; turun mendekati nol saat mata terpejam', 'Deteksi kedip dan mata tertutup'],
  ['PERCLOS', 'Persentase waktu mata tertutup dalam satu jendela waktu', 'Indikator berbobot terbesar (0,35)'],
  ['*Mouth Aspect Ratio* (MAR)', 'Rasio bukaan bibir dalam terhadap lebar mulut', 'Deteksi menguap tanpa YOLO'],
  ['YOLOv8', 'Detektor objek satu tahap, *anchor-free*', 'Detektor wajah 3 kelas'],
  ['YOLOv8-pose', 'Estimasi 17 *keypoint* tubuh (format COCO)', 'Postur, tangan ke dahi, kehadiran'],
  ['MediaPipe Face Landmarker', '478 *landmark* wajah 3D secara *real-time*', 'EAR dan MAR'],
  ['EMA dan *hysteresis*', 'Penghalusan sinyal dan pencegahan perpindahan level berulang', 'Skor stres'],
  ['*System Usability Scale* (SUS)', 'Kuesioner 10 butir untuk mengukur kegunaan', 'Uji pengguna'],
  ['Inferensi di browser', 'Model ONNX dijalankan dengan WebGPU atau WebAssembly', 'Versi web'],
  ['*Privacy by design*', 'Pemrosesan lokal dan minimisasi data', 'Seluruh arsitektur'],
]);
H2('2.1 Eye Aspect Ratio dan PERCLOS');
P('Soukupová dan Čech [@soukupova] memperkenalkan *Eye Aspect Ratio* (EAR) sebagai ukuran keterbukaan mata dari enam titik *landmark* p1–p6, dengan p1 dan p4 sebagai sudut mata. Nilai EAR relatif konstan saat mata terbuka dan turun tajam mendekati nol saat mata terpejam, sehingga cocok untuk mendeteksi kedipan tanpa perlu melatih model khusus.');
EQ('EAR = ( |p2 − p6| + |p3 − p5| ) / ( 2 · |p1 − p4| )', '2.1');
P('dengan |pᵢ − pⱼ| adalah jarak Euclid antara dua titik *landmark* mata.');
P('PERCLOS (*percentage of eyelid closure*) adalah proporsi waktu mata tertutup dalam suatu jendela waktu. Dinges dan Grace [@dinges] menunjukkan PERCLOS sebagai ukuran kewaspadaan yang valid, sehingga indikator ini diberi bobot terbesar pada skor stres. Selain lama mata terpejam, laju kedip juga diamati: saat bekerja di depan layar laju kedip turun jauh dibandingkan saat rileks [@tsubota; @rosenfield], sehingga laju kedip yang terlalu rendah maupun terlalu tinggi dihitung sebagai kedip abnormal.');
H2('2.2 Mouth Aspect Ratio');
P('*Mouth Aspect Ratio* (MAR) dihitung dengan cara serupa EAR, yaitu bukaan vertikal bibir bagian dalam dibagi lebar mulut. Menguap ditandai dengan MAR yang tinggi dan bertahan cukup lama, sedangkan bicara hanya menghasilkan bukaan singkat. Pada sistem ini MAR dipakai sebagai cadangan deteksi menguap bila model YOLO wajah tidak tersedia, sekaligus sebagai dasar pra-anotasi dataset.');
H2('2.3 YOLOv8 dan YOLOv8-pose');
P('YOLO (*You Only Look Once*) [@redmon] adalah keluarga detektor objek satu tahap yang memprediksi kotak pembatas (*bounding box*) dan kelas dalam satu kali proses jaringan. YOLOv8 dari Ultralytics [@jocher] bersifat *anchor-free* dan tersedia dalam beberapa ukuran; varian terkecil, YOLOv8n, dipilih agar dapat berjalan di laptop. Kinerja detektor diukur dengan *precision*, *recall*, serta *mean Average Precision* pada IoU 0,5 (mAP50) dan rata-rata IoU 0,5–0,95 (mAP50-95) sebagaimana didefinisikan pada benchmark COCO [@lin]. Varian YOLOv8-pose memperkirakan 17 *keypoint* tubuh dalam format COCO, yang dipakai untuk menghitung postur, posisi tangan terhadap wajah, dan kehadiran pengguna.');
H2('2.4 MediaPipe Face Landmarker');
P('MediaPipe [@lugaresi] adalah kerangka kerja *pipeline* persepsi dari Google. Komponen Face Landmarker menghasilkan 478 titik *landmark* wajah 3D dari satu kamera secara *real-time* [@kartynnik]. Titik-titik di sekitar mata dan bibir dipakai untuk menghitung EAR dan MAR.');
H2('2.5 Exponential Moving Average dan Hysteresis');
P('Skor yang dihitung tiap detik cenderung naik-turun karena derau deteksi. *Exponential Moving Average* (EMA) menghaluskan sinyal dengan memberi bobot α pada nilai terbaru dan (1 − α) pada nilai sebelumnya. *Hysteresis* mencegah perpindahan level yang berulang-ulang dengan mensyaratkan skor bertahan di atas (atau di bawah) ambang selama waktu tertentu sebelum level benar-benar berubah.');
H2('2.6 Dataset Kantuk Publik');
P('Dataset NTHU-DDD [@weng] berisi video wajah pengemudi dengan label perilaku seperti menguap, kedip lambat, dan normal, direkam dengan dan tanpa kacamata. UTA-RLDD [@ghoddoosian] berisi video *webcam* realistis dari banyak partisipan pada kondisi waspada hingga mengantuk. Kedua dataset tidak menyediakan *bounding box*, sehingga proses anotasi tetap diperlukan.');
H2('2.7 System Usability Scale');
P('*System Usability Scale* (SUS) adalah kuesioner kegunaan sepuluh butir yang diperkenalkan Brooke [@brooke]. Setiap butir dijawab dengan skala 1 (sangat tidak setuju) sampai 5 (sangat setuju). Butir bernomor ganjil berisi pernyataan positif dan butir genap berisi pernyataan negatif, sehingga skornya dihitung sebagai berikut.');
EQ('SUS = 2,5 · [ Σ_ganjil (xᵢ − 1) + Σ_genap (5 − xᵢ) ]', '2.2');
P('dengan xᵢ adalah jawaban butir ke-i. Hasilnya berada pada rentang 0–100 tetapi bukan persentase. Bangor dkk. [@bangor08] menunjukkan SUS andal untuk berbagai jenis antarmuka, lalu memetakan skor ke kata sifat seperti *OK*, *Good*, dan *Excellent* [@bangor09]. Sauro dan Lewis [@sauro] menetapkan rata-rata acuan 68 dari ratusan studi dan membuat skala nilai huruf yang ditunjukkan pada ' + nextTab() + '. Kuesioner ini juga telah diadaptasi ke bahasa Indonesia [@sharfina]. Konsistensi internal jawaban diukur dengan koefisien Cronbach α [@cronbach]; nilai di atas 0,70 umumnya dianggap memadai dan SUS biasanya mencapai sekitar 0,9 [@lewis18].');
TABLE('Skala nilai huruf SUS', [1, 2, 1, 2], ['Nilai', 'Rentang skor', 'Nilai', 'Rentang skor'], [
  ['A+', '84,1–100', 'C+', '71,1–72,5'],
  ['A', '80,8–84,0', 'C', '65,0–71,0'],
  ['A−', '78,9–80,7', 'C−', '62,7–64,9'],
  ['B+', '77,2–78,8', 'D', '51,7–62,6'],
  ['B', '74,1–77,1', 'F', '0–51,6'],
  ['B−', '72,6–74,0', '', ''],
], { center: [0, 1, 2, 3], source: 'Sauro dan Lewis [@sauro]' });
H2('2.8 Inferensi Model di Browser');
P('Model YOLOv8 dapat diekspor ke format ONNX (*Open Neural Network Exchange*) lalu dijalankan di browser dengan ONNX Runtime Web [@onnx]. Pustaka ini memakai WebGPU bila tersedia agar perhitungan berjalan di GPU, dan beralih ke WebAssembly (WASM) di CPU bila tidak. MediaPipe juga menyediakan Face Landmarker untuk web yang berjalan di WASM. Dengan cara ini model cukup diunduh sekali saat halaman dibuka, sedangkan setiap frame kamera diproses di perangkat pengguna dan tidak perlu dikirim ke server.');

// =====================================================================
// BAB III
// =====================================================================
CH('III', 'TOOLS DAN TEKNOLOGI', 3);
H2('3.1 Teknologi yang Digunakan');
P(`Aplikasi desktop dibangun dengan Python dan berjalan sepenuhnya di laptop, sedangkan versi web untuk uji pengguna dibangun dengan JavaScript. Daftar teknologi beserta fungsinya dapat dilihat pada ${nextTab()}.`);
TABLE('Teknologi yang digunakan', [2.5, 5.5], ['Teknologi', 'Fungsi dalam proyek'], [
  ['Python 3.11 + uv', 'Bahasa pemrograman utama; uv mengelola versi Python dan lingkungan virtual'],
  ['Ultralytics YOLOv8 8.4', 'Training dan inferensi detektor wajah (YOLOv8n) serta estimasi pose (YOLOv8n-pose)'],
  ['PyTorch 2.15', '*Backend* jaringan saraf; memilih CUDA → MPS (Apple Silicon) → CPU secara otomatis'],
  ['MediaPipe 1.2', 'Face Landmarker 478 titik untuk EAR dan MAR'],
  ['OpenCV 5.0', 'Membaca frame *webcam*, konversi *grayscale*, dan pengolahan citra dataset'],
  ['PySide6 (Qt 6)', 'Jendela kucing transparan, *speech bubble*, *tray*, *dashboard*, wizard kalibrasi, pengaturan'],
  ['SQLite (mode WAL)', 'Basis data lokal untuk log skor, event, saran, dan ringkasan harian'],
  ['NumPy, pandas, matplotlib, SciPy', 'Statistik jendela, ekspor CSV, grafik, dan uji statistik hasil uji pengguna'],
  ['psutil', 'Mengukur pemakaian CPU dan RAM saat *benchmark*'],
  ['pytest + Node.js', 'Pengujian otomatis (216 test), termasuk uji kesetaraan logika JavaScript dan Python'],
  ['ONNX Runtime Web 1.20', 'Menjalankan YOLOv8n wajah dan YOLOv8n-pose (format ONNX) di browser dengan WebGPU atau WASM'],
  ['MediaPipe Tasks Vision 0.10', 'Face Landmarker versi web'],
  ['HTML, CSS, JavaScript', 'Halaman uji: persetujuan, kalibrasi, coba bebas, dan kuesioner'],
  ['GitHub Pages', 'Menyajikan halaman uji dan berkas model melalui satu tautan'],
  ['Google Apps Script + Google Sheets', 'Menerima jawaban kuesioner dan ringkasan angka sesi'],
  ['CVAT / Roboflow', 'Pemeriksaan anotasi dan sumber dataset tambahan'],
  ['NVIDIA RTX 3050', 'GPU untuk training model final'],
]);
H2('3.2 Sumber Data');
P(`Detektor wajah dilatih dari gabungan beberapa dataset publik. Keputusan pemakaian setiap sumber ditunjukkan ${nextTab()}.`);
TABLE('Sumber data dan keputusan pemakaiannya', [2, 3, 3.6], ['Dataset', 'Isi', 'Keputusan'], [
  ['NTHU-DDD (Kaggle, *multi-class*)', 'Frame wajah *grayscale*/IR berlabel *yawning*, *slow blink*, *notdrowsy*', 'Dipakai untuk ketiga kelas. Kotak berwarna yang tercetak pada frame versi Kaggle dihapus dengan *inpainting*.'],
  ['UTA-RLDD', 'Video *webcam* banyak partisipan', 'Dipakai; frame diekstrak tiap 2 detik, maksimal 150 per video. 12 orang masuk dataset final.'],
  ['Roboflow *driver-yawn* (CC BY 4.0)', 'Frame menguap pengemudi (YawDD), berisi banyak orang', 'Dipakai untuk menambah kelas menguap; dihitung sebagai satu sumber subjek'],
  ['MRL Eye', 'Potongan satu mata inframerah', 'Tidak dipakai karena domainnya berbeda dari frame wajah penuh'],
]);
P('Dataset berisi wajah orang tidak diunggah ke GitHub dan hanya dipakai untuk keperluan training proyek. Data uji pengguna disimpan dalam bentuk anonim dengan kode R01–R30 (Subbab 4.11).');

// =====================================================================
// BAB IV
// =====================================================================
CH('IV', 'PERANCANGAN SISTEM', 4);
H2('4.1 Arsitektur Sistem');
P(`Arsitektur aplikasi desktop ditunjukkan pada ${nextFig()}. Sistem berjalan dalam tiga jalur eksekusi agar pembacaan kamera, inferensi model, dan antarmuka tidak saling menghambat.`);
FIG(A('docs/report_assets/architecture_bw.png'), 'Arsitektur *runtime* aplikasi desktop Stress Buddy');
UL([
  '**Thread A (CaptureThread)** membaca frame *webcam* 640×480 ke antrean berkapasitas 2 frame yang membuang frame lama, sehingga inferensi selalu memproses frame terbaru.',
  '**Thread B (InferenceThread)** menjalankan MediaPipe Face Landmarker, YOLOv8n-pose, dan detektor YOLO wajah, dibatasi 12 inferensi per detik. Hasilnya berupa objek FrameFeatures.',
  '**Thread utama (QTimer 1 detik)** menjalankan analisis (*sliding window*, skor, *burnout*, *habit*), *Virtual Buddy*, penulisan basis data, dan *dashboard*.',
]);
P('Sistem juga dirancang tahan gangguan: kamera yang hilang dicoba ulang tiap 5 detik, model dimuat ulang setelah 5 *error* inferensi berturut-turut, dan *thread* inferensi yang mati dijalankan ulang oleh *watchdog*. Bila FPS turun di bawah 8, pose dijalankan tiap 2–3 frame dan deteksi YOLO tiap 2 frame (*frame skip* adaptif).');
H2('4.2 Struktur Kode');
P(`Kode dibagi ke dalam paket sesuai tanggung jawabnya (${nextTab()}). Seluruh ambang, bobot, dan parameter disimpan di satu berkas, config.yaml, sehingga perilaku sistem dapat disetel tanpa mengubah kode. Versi web membaca parameter yang sama melalui berkas yang dibuat otomatis dari config.yaml.`);
TABLE('Paket kode dan tanggung jawabnya', [1.3, 3.3, 3.4], ['Paket', 'Modul utama', 'Tanggung jawab'], [
  ['core', 'config, device, events, pipeline', 'Memuat dan memvalidasi config, memilih device, kontrak data dan EventBus, orkestrasi *thread*'],
  ['capture', 'camera', 'CaptureThread serta sumber video/folder untuk pengujian'],
  ['detection', 'ear_calculator, pose_estimator, face_detector', 'EAR, MAR, YOLOv8-pose, detektor YOLO 3 kelas'],
  ['analysis', 'feature_extractor, sliding_window, stress_scorer, burnout_trend, habit_evaluator, calibration, replay', 'Fitur per frame, statistik jendela, skor, tren, *habit*, kalibrasi, *replay*'],
  ['buddy', 'buddy_window, sprite_player, buddy_state, advice_engine, speech_bubble, quests, controller', 'Jendela kucing, animasi, *state machine*, saran, *Quest*'],
  ['storage', 'db, repository, daily_summary', 'SQLite, penulis antrean, ringkasan harian'],
  ['ui', 'tray, dashboard, preview_window, calibration_wizard, settings_dialog', '*Tray*, *dashboard*, pratinjau kamera, kalibrasi, pengaturan'],
  ['training', 'split_dataset, augment, train, evaluate', '*Pipeline* dataset dan training YOLOv8'],
  ['web', 'index.html, detect.js, analysis.js, app.js, generated.js', 'Versi browser untuk uji pengguna; generated.js dibuat oleh scripts/export_web.py'],
]);
H2('4.3 Ekstraksi Fitur per Frame');
P('Setiap frame diubah menjadi satu objek FrameFeatures yang hanya berisi angka. Fitur utama dan cara perhitungannya adalah sebagai berikut.');
UL([
  '**Status mata.** EAR dihitung dengan Persamaan (2.1). Mata dianggap tertutup bila EAR < 0,21 (disesuaikan oleh kalibrasi). Bila detektor YOLO aktif, keputusan mata merupakan fusi 0,6 × sinyal EAR + 0,4 × *confidence* YOLO yang dibandingkan dengan ambang 0,5. Kedipan dihitung bila mata tertutup minimal 80 ms, dan penutupan ≥ 400 ms dicatat sebagai *microsleep*.',
  '**Menguap.** Diambil dari kelas menguap pada YOLO, atau dari MAR > 0,45 bila model tidak tersedia. Satu episode dihitung bila mulut terbuka ≥ 1 detik, dengan jeda *debounce* 10 detik agar tidak terhitung ganda. Bicara tidak terhitung karena bukaan mulutnya singkat.',
  '**Tangan ke dahi.** Dari YOLOv8n-pose: jarak pergelangan tangan ke wajah < 0,45 × ukuran wajah selama ≥ 5 frame.',
  '**Postur dan jarak.** Indeks membungkuk = (rata-rata y bahu − y hidung) / lebar bahu; rasio ukuran wajah dipakai sebagai proksi jarak ke layar; posisi hidung dipakai untuk menghitung gerak kepala.',
]);
H2('4.4 Skor Stres');
P(`Fitur dikumpulkan dalam jendela pendek 60 detik. Setiap 1 detik, lima indikator dinormalisasi ke rentang 0–1 dengan cara dibagi pembaginya lalu dibatasi (*clamp*), kemudian dijumlahkan dengan bobot pada ${nextTab()} dan dihaluskan dengan EMA:`);
EQ('skor_mentah = 100 · Σ wᵢ · clamp( xᵢ / normᵢ , 0 , 1 )', '4.1');
EQ('skor_t = α · skor_mentah + (1 − α) · skor_(t−1),  α = 0,3', '4.2');
P('dengan xᵢ adalah nilai indikator ke-i, wᵢ bobotnya, normᵢ pembagi normalisasinya, dan skor_t skor yang ditampilkan pada detik ke-t.');
LBL.bobot = nextTab();
TABLE('Indikator, bobot, dan pembagi normalisasi skor stres', [1.8, 4, 1, 1.2], ['Indikator', 'Definisi xᵢ', 'Bobot wᵢ', 'Pembagi normᵢ'], [
  ['PERCLOS', 'Proporsi waktu mata tertutup dalam jendela', '0,35', '0,30'],
  ['Menguap', 'Jumlah episode menguap dalam jendela', '0,25', '3'],
  ['Tangan ke dahi', 'Jumlah kejadian tangan ke dahi', '0,20', '4'],
  ['Kedip abnormal', 'Jarak laju kedip di luar rentang 15–20 kedip/menit yang dipakai sebagai nilai normal awal', '0,15', '15'],
  ['Gerak kepala', 'Simpangan posisi hidung ternormalisasi', '0,05', '0,05'],
  ['Total', '', '1,00', ''],
], { center: [2, 3], boldLast: true, source: 'config.yaml (score.weights, score.norm)' });
P('Skor dibagi menjadi tiga level: rendah (< 35), sedang (35–65), dan tinggi (> 65). Naik level mensyaratkan skor di atas ambang selama 20 detik, sedangkan turun level mensyaratkan skor di bawah ambang − 5 selama 30 detik. Skor baru dihitung setelah jendela berisi ≥ 20 detik data dan tidak dihitung saat pengguna tidak terlihat. Mekanisme ini sengaja membuat sistem tidak bereaksi seketika agar Buddy tidak mengganggu. Potongan konfigurasinya ditunjukkan Kode 4.1.');
CODE('Konfigurasi skor stres pada config.yaml', [
  'score:',
  '  weights: {perclos: 0.35, yawn: 0.25, hand: 0.20, blink: 0.15, motion: 0.05}',
  '  thresholds: {low: 35, high: 65}',
  '  norm: {perclos: 0.30, yawn: 3, hand: 4, blink: 15, motion: 0.05}',
  '  blink_normal: [15, 20]    # kedipan per menit normal',
  '  ema_alpha: 0.3',
  '  up_hold_sec: 20',
  '  down_hold_sec: 30',
  '  down_margin: 5',
  '  min_window_sec: 20',
]);
H2('4.5 Tren Burnout dan Evaluasi Kebiasaan');
P('**Tren *burnout*.** Rata-rata skor per menit dihaluskan dengan rata-rata bergerak 30 menit, lalu regresi linier atas 4 jam terakhir memberi kemiringan dalam poin per jam. Risiko *burnout* ditandai bila kemiringan ≥ 0,5 poin/jam, rata-rata ≥ 55, dan kondisi tersebut bertahan ≥ 120 menit.');
P(`**Evaluasi kebiasaan.** Evaluasi kebiasaan berjalan terpisah dari skor stres dan menghasilkan event seperti pada ${nextTab()}. Ambang postur dan jarak diukur relatif terhadap *baseline* hasil kalibrasi masing-masing pengguna.`);
TABLE('Aturan evaluasi kebiasaan kerja', [2, 4, 2], ['Kebiasaan', 'Aturan', 'Event'], [
  ['Duduk terlalu lama', 'Tidak ada jeda ≥ 5 menit selama 50 menit kerja', 'need_break'],
  ['Membungkuk', 'Indeks membungkuk < *baseline* × (1 − 0,15) selama 3 menit', 'bad_posture'],
  ['Terlalu dekat layar', 'Rasio ukuran wajah > *baseline* × 1,3 selama 2 menit', 'too_close'],
  ['Jarang berkedip', 'Laju kedip < 8/menit selama 3 menit', 'dry_eyes'],
  ['Kerja larut malam', 'Aktif pada pukul ≥ 23.00 (sekali per malam)', 'late_night'],
  ['Jeda yang baik', 'Pergi 5–15 menit setelah kerja ≥ 30 menit', 'good_break'],
  ['Kondisi baik', '2 jam berturut-turut di level rendah', 'doing_great'],
  ['Kehadiran', 'Tidak ada wajah/orang > 10 detik; terlihat kembali', 'user_away / user_returned'],
], { source: 'config.yaml (habit); src/analysis/habit_evaluator.py' });
H2('4.6 Kalibrasi Personal');
P('Saat pertama kali dijalankan, aplikasi menampilkan *disclaimer* lalu wizard kalibrasi 20 detik. Pengguna diminta duduk tegak dengan mata terbuka normal selama 15 detik, kemudian memejam selama 5 detik. Dari minimal 15 sampel, sistem menyimpan *baseline* EAR terbuka dan tertutup (bawaan 0,30 dan 0,12), indeks postur, dan ukuran wajah. *Baseline* ini dipakai oleh ambang mata, postur, dan jarak layar sehingga sistem menyesuaikan diri dengan bentuk mata dan posisi duduk tiap orang. Kalibrasi dapat dilewati dan diulang dari menu pengaturan.');
H2('4.7 Virtual Buddy');
P(`*Virtual Buddy* berupa kucing oranye bergaris yang duduk di tepi bawah layar, di atas *taskbar* atau *dock*. Dua belas ekspresinya (${nextFig()}) digambar sebagai ilustrasi vektor orisinal dengan QPainter, sehingga bebas dari masalah hak cipta.`);
FIG(A('docs/report_assets/buddy_expressions.png'), 'Dua belas ekspresi *Virtual Buddy*', 430);
P(`Buddy dimodelkan sebagai *state machine* dengan 12 *state* dan tabel transisi (*state*, pemicu) → *state*, seperti pada ${nextTab()}.`);
TABLE('*State Virtual Buddy* dan pemicunya', [2, 6], ['*State*', 'Kapan muncul'], [
  ['IDLE', 'Kondisi normal; kembali ke sini setelah stres rendah selama 60 detik'],
  ['HAPPY', 'Reaksi singkat: diklik pengguna, saran diikuti, atau kembali setelah jeda'],
  ['SLEEPY', 'Indikator PERCLOS atau menguap ternormalisasi ≥ 0,5'],
  ['WORRIED', 'Level stres naik ke sedang atau postur buruk'],
  ['ALERT', 'Level stres tinggi (animasi singkat 1,5 detik)'],
  ['CONCERNED', 'Risiko *burnout* terdeteksi'],
  ['STRETCH', 'Pengguna menekan Oke pada saran istirahat'],
  ['CURIOUS', 'Wajah terlalu dekat dengan layar'],
  ['EYE_CARE', 'Jarang berkedip (dry_eyes)'],
  ['SLEEPING', 'Pengguna pergi ≥ 120 detik atau kamera tidak tersedia'],
  ['WAKE_GREET', 'Pengguna kembali ke depan kamera'],
  ['CELEBRATE', 'Empat good_break dalam sehari'],
], { source: 'src/buddy/buddy_state.py' });
P('**Pengendali frekuensi saran.** Agar tidak mengganggu, saran dibatasi dengan *cooldown* 15 menit per jenis saran, *cooldown* global 3 menit, maksimal 8 *bubble* per jam, dan *bubble* tampil 8 detik. Tombol **Nanti** menunda jenis saran itu 10 menit, **Jangan hari ini** membisukannya sampai tengah malam, dan menu **Diam hari ini** membisukan semua saran. Saran yang diabaikan dua kali membuat nada kalimat lebih tegas. Saat aplikasi lain berjalan *fullscreen*, kucing bersembunyi dan saran ditahan. Bank saran berbahasa Indonesia disimpan di berkas advice_id.yaml.');
P(`**Quest interaktif.** Dari *bubble* saran atau menu klik kanan, pengguna dapat memulai *Quest* berwaktu (${nextTab()}). Selama *Quest* berjalan, *banner* di atas kucing menampilkan hitung mundur dan *progress bar*, kucing memakai ekspresi yang sesuai, lalu merayakan saat waktunya habis.`);
TABLE('Daftar *Quest* interaktif', [3.2, 1.3, 2.5], ['*Quest*', 'Durasi', 'Ekspresi kucing'], [
  ['Tidur / Rehat 5 Menit', '5 menit', 'sleeping'],
  ['Minum Air Putih', '45 detik', 'happy'],
  ['Istirahat Mata 20 Detik (aturan 20-20-20)', '20 detik', 'eye_care'],
  ['Peregangan Badan', '1 menit', 'stretch'],
  ['Napas Relaksasi', '1 menit', 'eye_care'],
  ['Duduk Tegak & Atur Jarak', '30 detik', 'idle'],
], { center: [1], source: 'src/buddy/quests.py' });
H2('4.8 Penyimpanan Data dan Ringkasan Harian');
P(`Riwayat disimpan di basis data SQLite lokal dengan skema pada ${nextTab()}. Penulisan dilakukan oleh *thread* terpisah yang mem-*flush* antrean tiap 10 detik dan saat aplikasi ditutup, sehingga antarmuka tidak tersendat. Data disimpan maksimal 90 hari.`);
TABLE('Skema basis data SQLite', [2, 4, 2.2], ['Tabel', 'Kolom utama', 'Isi'], [
  ['sessions', 'id, start_ts, end_ts', 'Satu baris per sesi aplikasi'],
  ['stress_log', 'ts, session_id, score, level, perclos, blink_rate, yawn_count, hand_count, user_present', 'Ditulis tiap 10 detik'],
  ['events', 'ts, session_id, type, severity, detail', 'Event *habit*, kehadiran, menguap'],
  ['advice_log', 'ts, message_key, expression, response', 'Saran yang tampil dan respons pengguna'],
  ['daily_summary', 'date, work_minutes, avg_stress, peak_stress, peak_time, yawn_total, break_count, longest_stretch_min, bad_posture_minutes, advice_count, advice_followed, burnout_flag, health_score', 'Ringkasan per hari'],
  ['user_calibration', 'key, value, updated_ts', '*Baseline* kalibrasi'],
  ['app_state', 'key, value, updated_ts', 'Status aplikasi'],
], { source: 'src/storage/db.py. Kolom furrow_ratio masih ada di stress_log dari rancangan awal tetapi tidak lagi diisi.' });
P('Ringkasan harian menghasilkan *health score* yang dibatasi ke rentang 0–100:');
EQ('health = 100 − 0,5 · rata2_stres − 5 · J − 2 · B + min(3 · G, 15)', '4.3');
P('dengan J adalah jumlah jam kerja melebihi 50 menit tanpa jeda, B adalah jumlah blok 10 menit postur buruk, dan G adalah jumlah good_break dalam sehari.');
H2('4.9 Privasi dan Etika');
UL([
  'Aplikasi desktop memproses semua data di perangkat dan tidak melakukan panggilan jaringan saat berjalan. Unduhan hanya terjadi untuk bobot model resmi saat pertama kali.',
  'Frame video tidak pernah ditulis ke disk. Opsi privacy.save_frames dikunci false oleh validasi konfigurasi, dan basis data hanya berisi angka dan event.',
  'Pratinjau kamera hanya menampilkan gambar di memori selama jendelanya terbuka, ditandai label "LIVE · tidak disimpan", tanpa tombol *screenshot* maupun rekam.',
  'Kamera dapat dijeda kapan saja dan ikon *tray* menunjukkan saat kamera aktif. Tombol "Hapus semua data" tersedia.',
  'Versi web juga memproses video di browser dan tidak mengirimnya. Yang dikirim sekali di akhir sesi hanya data diri singkat, jawaban kuesioner, dan ringkasan angka sesi. Responden menyetujui ketentuan ini di halaman awal dan dapat berhenti kapan saja dengan menutup halaman.',
  'Nama responden hanya dipakai untuk catatan peneliti. Data yang dianalisis, dilampirkan, dan disimpan di repositori memakai kode R01–R30 tanpa nama.',
]);
H2('4.10 Versi Web untuk Uji Pengguna');
P(`Aplikasi desktop membutuhkan Python, PyTorch, dan pemasangan model, sehingga sulit dicoba oleh responden umum. Karena itu dibuat versi web yang dapat dibuka dari satu tautan di laptop maupun HP. Arsitekturnya ditunjukkan pada ${nextFig()}.`);
FIG(A('docs/report_assets/web_architecture_bw.png'), 'Arsitektur versi web Stress Buddy');
P(`Detektor wajah final dan YOLOv8n-pose diekspor ke ONNX (masing-masing ±12 MB dan ±13 MB), lalu dijalankan dengan ONNX Runtime Web bersama MediaPipe Face Landmarker. Aturan analisis dari src/analysis dan src/buddy ditulis ulang baris per baris ke analysis.js: fusi status mata, *sliding window*, skor dengan EMA dan *hysteresis*, kalibrasi, evaluasi kebiasaan, *state machine* Buddy, dan pengendali saran. Seluruh parameter dibaca dari generated.js yang dibuat otomatis dari config.yaml, sehingga kedua versi memakai angka yang sama. Kesetaraan keduanya diuji otomatis (Subbab 6.5). Perbedaan yang tersisa dirangkum pada ${nextTab()}.`);
TABLE('Perbedaan aplikasi desktop dan versi web', [1.6, 3.2, 3.2], ['Aspek', 'Aplikasi desktop', 'Versi web'], [
  ['*Runtime*', 'Python, PyTorch, Ultralytics', 'JavaScript, ONNX Runtime Web (WebGPU atau WASM)'],
  ['Detektor wajah', 'YOLOv8n final (best.pt), imgsz 480', 'Model yang sama dalam format ONNX, imgsz 480'],
  ['Pose', 'YOLOv8n-pose, imgsz 480', 'YOLOv8n-pose ONNX, imgsz 320, dijalankan tiap 2 frame'],
  ['Laju inferensi', 'Dibatasi 12 FPS', 'Tidak dibatasi; mengikuti kemampuan perangkat'],
  ['Aturan analisis', 'src/analysis, src/buddy', 'analysis.js (port 1:1), parameter dari generated.js'],
  ['Kalibrasi', '20 detik (15 detik terbuka, 5 detik terpejam)', 'Sama; dapat dilewati'],
  ['Buddy', 'Jendela kucing di tepi layar, saran, *Quest*', 'Kucing di halaman dengan ekspresi dan saran yang sama; tanpa *Quest*'],
  ['Penyimpanan', 'SQLite lokal dan *dashboard*', 'Tidak ada; ringkasan angka dikirim sekali di akhir sesi'],
]);
P(`Halaman uji terdiri atas empat langkah (${nextFig()}): persetujuan dan data diri, kalibrasi 20 detik, coba bebas, dan kuesioner. Pada langkah coba bebas, responden melihat video kamera dengan kotak deteksi, skor dan level, rincian lima indikator, serta reaksi dan saran Buddy. Tidak ada durasi minimal; responden diajak, tetapi tidak diwajibkan, mencoba tiga gerakan: memejamkan mata agak lama, menguap, dan menempelkan tangan ke dahi. Kuesioner ditampilkan satu pertanyaan per layar dan dapat dijawab dengan tombol 1–5 di *keyboard*.`);
FIG(A('docs/report_assets/web_tampilan.png'), 'Alur halaman uji versi web');
H2('4.11 Rancangan Uji Pengguna');
P(`Uji pengguna dirancang sebagai studi satu sesi tanpa kelompok kontrol yang dilakukan jarak jauh. Tautan dibagikan kepada mahasiswa dan pekerja melalui pesan berantai pada ${'13–14 Desember 2026'} (WITA), dan setiap responden mencoba di perangkat masing-masing tanpa didampingi. Struktur data yang dikumpulkan ditunjukkan ${nextTab()}.`);
TABLE('Struktur kuesioner uji pengguna', [2.2, 1, 1.6, 3.2], ['Bagian', 'Butir', 'Skala', 'Isi'], [
  ['Data diri (sebelum mencoba)', '6', 'Pilihan', 'Usia, jenis kelamin, status, kacamata, waktu di depan laptop per hari, dan kondisi saat itu (1 = segar banget sampai 5 = lelah banget)'],
  ['Kegunaan (SUS)', '10', '1–5 setuju', 'Sepuluh butir SUS berbahasa Indonesia'],
  ['Pengalaman dengan Buddy', '8', '1–5 setuju', 'Kesesuaian level, respons deteksi, kejelasan dan kesesuaian saran, gangguan (butir negatif), kesenangan, rasa aman, dan niat memakai'],
  ['Kondisi setelah mencoba', '1', '1–5', 'Sama dengan butir kondisi sebelum mencoba'],
  ['Komentar', '1', 'Teks bebas', 'Kritik dan saran (boleh kosong)'],
], { center: [1], source: 'web/js/app.js; daftar lengkap butir ada di Lampiran A' });
P('Selain jawaban, halaman mencatat ringkasan angka sesi: status kalibrasi dan nilai EAR, durasi mencoba, skor rata-rata dan maksimum, persentase waktu di tiap level, PERCLOS dan laju kedip rata-rata, jumlah menguap, tangan ke dahi, dan pejam lama, gerakan yang terdeteksi, saran yang tampil dan tombol Oke yang ditekan, FPS rata-rata, serta jenis perangkat dan browser.');
P('Isian dari anggota tim pengembang dikeluarkan karena mereka bukan responden independen. Isian lain tetap dianalisis. Dua tanda kualitas rendah diperiksa sebagai analisis sensitivitas: (1) kesepuluh butir SUS dijawab sama (*straight-lining*), padahal butir ganjil dan genap berlawanan arah sehingga jawaban yang seragam tidak konsisten; dan (2) durasi mencoba kurang dari 20 detik, karena skor baru dihitung setelah jendela berisi 20 detik data (score.min_window_sec).');
P('Skor SUS dilaporkan sebagai rata-rata, simpangan baku, median, dan interval kepercayaan 95% berbasis distribusi t, lalu dibandingkan dengan rata-rata acuan 68 memakai uji t satu sampel. Konsistensi internal diukur dengan Cronbach α. Butir tambahan dilaporkan sebagai rata-rata dan persentase setuju (4–5) serta tidak setuju (1–2). Perubahan rasa lelah sebelum dan sesudah mencoba diuji dengan uji peringkat bertanda Wilcoxon, keterkaitan antarvariabel dengan korelasi Spearman (ρ), dan perbedaan laptop dengan HP dengan uji Mann-Whitney. Taraf signifikansi yang dipakai 0,05. Seluruh perhitungan dijalankan oleh scripts/analyze_user_test.py dari data anonim docs/eval/uji_pengguna_anon.csv.');

// =====================================================================
// BAB V
// =====================================================================
CH('V', 'DATASET DAN PELATIHAN MODEL', 5);
H2('5.1 Penyusunan Dataset');
P('Karena tidak ada dataset publik yang memiliki *bounding box* untuk kelas yang dibutuhkan, anotasi dibuat melalui pra-anotasi otomatis dari *landmark* MediaPipe: EAR < 0,18 menjadi mata_tertutup, EAR > 0,24 menjadi mata_terbuka (nilai di antaranya ditandai ragu), dan MAR > 0,45 menjadi menguap. Konvensi kotaknya adalah satu kotak untuk kedua mata (kotak satu mata pada jarak 90 cm hanya ±20 piksel, terlalu kecil untuk YOLOv8n) dan area wajah bawah dari pangkal hidung sampai dagu untuk menguap.');
P(`Dataset dibagi per sumber subjek sehingga tidak ada orang yang muncul di dua *split*. Komposisi dataset final ditunjukkan ${nextTab()}. Dari 17 sumber subjek, 16 adalah satu orang dan satu (Roboflow *driver-yawn*) berisi banyak orang yang tidak dapat dipisahkan, sehingga seluruhnya ditempatkan di *split* train. *Split* train kemudian ditambah salinan hasil augmentasi *offline* (kecerahan dan kontras ±25%, *blur*, rotasi ±10°, dan *flip* horizontal). Semua gambar diubah ke *grayscale* 3 kanal, baik saat training maupun inferensi, agar domain NTHU yang *grayscale* sama dengan *webcam* berwarna.`);
TABLE('Komposisi dataset final per *split*', [1, 3.4, 1.1, 1.3, 1.3, 1.1], ['*Split*', 'Sumber subjek', 'Gambar', 'mata_ tertutup', 'mata_ terbuka', 'menguap'], [
  ['train', 'nthu-001, rf-driver-yawn (banyak orang), 11 orang UTA', '7.394', '765', '6.629', '534'],
  ['val', 'nthu-005, nthu-006, uta-8', '2.045', '1.060', '985', '155'],
  ['test', 'nthu-002', '1.232', '459', '773', '164'],
  ['Total', '17 sumber subjek', '10.671', '2.284', '8.387', '853'],
], { center: [2, 3, 4, 5], boldLast: true, source: 'docs/dataset_report.md (26 November 2026)' });
P('Kelas kerutan_dahi semula direncanakan sebagai kelas keempat. Namun, tidak ada dataset terbuka yang berisi dahi yang sedang dikerutkan dengan *bounding box*: dataset berlabel *Action Unit* 4 seperti DISFA dan CK+ hanya dapat diminta melalui perjanjian peneliti, sedangkan dataset kerutan terbuka di Roboflow berisi kerutan permanen orang lanjut usia, bukan ekspresi. Karena itu kelas ini dikeluarkan dari sistem final, dan bobotnya dibagi ulang ke lima indikator lain (' + LBL.bobot + ').');
H2('5.2 Konfigurasi Training');
P('Model dilatih dari bobot awal yolov8n.pt dengan *hyperparameter* spesifikasi: 100 *epoch*, imgsz 640, *batch* 16, *patience* 20, dan *seed* 42 agar hasilnya dapat direproduksi. Augmentasi warna HSV dimatikan karena input sudah *grayscale*. Training model final dijalankan di GPU NVIDIA RTX 3050 selama 156,5 menit, dengan *epoch* terbaik ke-35. Sebelumnya telah dilatih model v1 dari 2 subjek NTHU (4.067 gambar, *epoch* terbaik ke-10, 53 menit), yang kemudian digantikan oleh model final.');
H2('5.3 Hasil Evaluasi Detektor');
P(`Evaluasi dilakukan pada *split* test, yaitu subjek nthu-002 yang tidak dipakai saat training maupun validasi model final. Hasil per kelas ditunjukkan ${nextTab()}. Label yang dipakai masih berupa label draf hasil pra-anotasi *landmark* yang belum dikoreksi manual (status "draf" pada docs/eval/metrics.json), sehingga angka ini mengukur kesesuaian model dengan aturan *landmark*, belum dengan penilaian manusia.`);
TABLE('Metrik detektor per kelas pada *split* test (nthu-002, label draf)', [2.2, 1.2, 1.2, 1.1, 1.1, 1.3, 1.2], ['Kelas', '*Instance*', '*Precision*', '*Recall*', 'mAP50', 'mAP50-95', 'mAP50 ≥ 0,80'], [
  ['mata_tertutup', '459', '0,868', '0,842', '0,929', '0,790', 'Ya'],
  ['mata_terbuka', '773', '0,864', '0,978', '0,953', '0,853', 'Ya'],
  ['menguap', '164', '0,957', '0,933', '0,987', '0,863', 'Ya'],
  ['Semua kelas', '1.396', '0,896', '0,918', '0,956', '0,835', 'Ya'],
], { center: [1, 2, 3, 4, 5, 6], boldLast: true, source: 'docs/eval/metrics.json (dievaluasi 26 November 2026)' });
P('Ketiga kelas melampaui target mAP50 ≥ 0,80 terhadap label draf. Kelas menguap mencapai mAP50 tertinggi (0,987), sedangkan mata_tertutup paling rendah (0,929), karena kelopak yang setengah terpejam mirip dengan mata terbuka. Waktu proses per gambar adalah 1,1 ms praproses, 3,8 ms inferensi, dan 1,0 ms pascaproses di GPU.');
P(`*Confusion matrix* pada ${nextFig()} menunjukkan bahwa 95% mata terbuka dan seluruh kotak menguap terklasifikasi benar. Kesalahan terbesar adalah 19% mata tertutup yang terbaca terbuka. Baris dan kolom kerutan_dahi kosong karena kelas tersebut tidak memiliki data. Kurva *precision–recall* dan kurva *loss* selama training ditunjukkan pada Gambar 5.2 dan Gambar 5.3.`);
FIG(A('docs/eval/confusion_matrix_normalized.png'), '*Confusion matrix* ternormalisasi model final pada *split* test (label draf)', 400);
FIG(A('docs/eval/BoxPR_curve.png'), 'Kurva *precision–recall* per kelas model final', 400);
FIG(A('docs/eval/train_results.png'), 'Kurva *loss* dan metrik selama training model final');
H2('5.4 Perbandingan Model v1 dan Model Final');
P(`Kedua model dievaluasi ulang pada mesin yang sama dengan gambar dan label yang sama, memakai dua subjek NTHU yang tidak pernah dipakai untuk memperbarui bobot kedua model. Namun, masing-masing subjek pernah menjadi data validasi salah satu model untuk memilih *epoch* terbaik: nthu-002 untuk v1 dan nthu-006 untuk model final. Artinya v1 sedikit diuntungkan di nthu-002 dan model final sedikit diuntungkan di nthu-006. Hasilnya ditunjukkan ${nextFig()}.`);
FIG(A('docs/report_assets/v1_vs_final.png'), 'Perbandingan mAP50 model v1 dan model final pada dua subjek uji (label draf)');
P(`Model final unggul di kedua subjek. Perbandingan yang paling adil ada di nthu-002, karena subjek ini justru menguntungkan v1: mAP50 tetap naik dari 0,923 menjadi 0,956 dan mAP50-95 dari 0,703 menjadi 0,835, yang menunjukkan posisi kotak jauh lebih tepat. Di nthu-006 mAP50 naik dari 0,853 menjadi 0,951, tetapi sebagian kenaikan ini dapat berasal dari pemakaian nthu-006 sebagai data validasi model final. Karena aplikasi memutuskan status mata per frame, keputusan ini juga dibandingkan pada ambang aplikasi conf_eye 0,5 (${nextTab()}).`);
TABLE('Keputusan status mata per frame (ambang 0,5, label draf)', [1.3, 2.4, 2.4, 2.2], ['Model', 'Terbuka terbaca tertutup', 'Tertutup terbaca terbuka', 'Benar'], [
  ['v1', '186 dari 957 (19,4%)', '59 dari 545 (10,8%)', '1.246 dari 1.521 (81,9%)'],
  ['Final', '86 dari 957 (9,0%)', '92 dari 545 (16,9%)', '1.322 dari 1.521 (86,9%)'],
], { center: [1, 2, 3], source: 'docs/eval/perbandingan_model.md' });
P('Masalah utama model v1, yaitu mata terbuka yang sering dianggap terpejam terutama pada orang berkacamata, turun lebih dari setengahnya. Sebagai gantinya, model final lebih sering melewatkan mata yang terpejam. Di aplikasi, efek ini diredam oleh fusi 0,6 EAR + 0,4 YOLO, sehingga kedipan panjang tetap terbaca dari EAR. Atas dasar ini model final dipakai sebagai models/best.pt.');

// =====================================================================
// BAB VI
// =====================================================================
CH('VI', 'HASIL IMPLEMENTASI DAN PENGUJIAN', 6);
H2('6.1 Tampilan Aplikasi');
P('Aplikasi dijalankan dengan perintah `python -m src.main`. Setelah kalibrasi, kucing muncul di tepi bawah layar dan ikon *tray* menunjukkan status kamera. Klik kanan pada kucing membuka menu Jeda 30 menit, Diam hari ini, *Quest*, *Dashboard*, Pratinjau kamera, Pengaturan, dan Keluar.');
P(`*Dashboard* (${nextFig()}) menampilkan kesimpulan hari itu bersama ekspresi kucing yang sesuai, *health score* dalam bentuk cincin, enam kartu statistik (durasi kerja, stres puncak, jumlah istirahat, duduk terlalu lama, saran diikuti, dan menguap), tren stres per jam dengan warna zona level, frekuensi istirahat 7 hari, perbandingan stres dan kesehatan 7 hari, serta catatan detail. Data dapat diekspor ke CSV.`);
FIG(A('docs/report_assets/dashboard_demo.png'), 'Halaman *Dashboard* dan Kesimpulan Harian (data demo 7 hari)');
H2('6.2 Perilaku Skor Stres');
P(`Logika skor diuji dengan fitur *replay* yang memutar ulang rekaman fitur angka tanpa gambar. ${nextFig()} menunjukkan skor dari skenario sintetis berurutan: normal, mengantuk, menguap, tangan ke dahi, lelah, pergi, lalu kembali.`);
FIG(A('docs/report_assets/score_timeline.png'), 'Linimasa skor stres (EMA) dari *replay* skenario sintetis');
P('Skor tetap rendah pada kondisi normal, naik bertahap ke zona sedang saat mengantuk dan menguap, lalu masuk zona tinggi ketika indikator lelah muncul bersamaan. Saat pengguna pergi (user_away) skor berhenti dihitung, dan setelah pengguna kembali skor turun secara halus. Kurva yang mulus tanpa lonjakan tajam menunjukkan bahwa EMA dan *hysteresis* bekerja sesuai rancangan.');
H2('6.3 Pengujian Performa');
P(`Performa diukur dengan \`scripts/benchmark_fps.py --pipeline\` di Mac Apple M4 memakai 736 frame NTHU 640×480 selama 30 detik, dengan inferensi dibatasi 12 FPS seperti di aplikasi. Pengukuran dilakukan dua kali: sebelum detektor wajah tersedia dan setelah model final aktif (${nextTab()}).`);
TABLE('Hasil *benchmark* performa *pipeline* aplikasi desktop', [1.7, 1.1, 0.9, 1.4, 1, 1, 1.9], ['Konfigurasi', 'Device', 'FPS', 'Latensi p50/p95 (ms)', 'CPU %', 'RAM (MB)', 'Event→*bubble* rata-rata / maks (ms)'], [
  ['Tanpa YOLO wajah', 'CPU', '10,9', '27 / 38', '63', '329', '727 / 1.238'],
  ['Tanpa YOLO wajah', 'MPS', '10,7', '38 / 47', '24', '441', '738 / 1.247'],
  ['Model final aktif', 'CPU', '11,1', '62 / 65', '152', '526', '762 / 1.265'],
  ['Model final aktif', 'MPS', '10,8', '47 / 69', '36', '674', '747 / 1.269'],
], { center: [1, 2, 3, 4, 5, 6], source: 'docs/eval/performance.md' });
FIG(A('docs/report_assets/performance_target.png'), 'Perbandingan FPS dan pemakaian CPU terhadap target');
P('Target ≥ 10 FPS terpenuhi pada semua konfigurasi. Dengan model final aktif, pemakaian CPU di Apple Silicon (MPS) sebesar 36% sehingga memenuhi target < 40%. Pada mode CPU saja, pemakaian naik ke 152% karena detektor wajah ikut berjalan; untuk laptop tanpa GPU tersedia mode hemat (inference.performance_mode) yang menjalankan pose tiap 3 frame dan deteksi tiap 2 frame. Latensi dari event sampai *bubble* rata-rata ±0,75 detik (< 1 detik). Kasus terburuknya ±1,27 detik karena analisis berjalan per *tick* 1 detik.');
P('Pembatasan 12 FPS terbukti penting: tanpa batas, mode CPU mencapai 15,2 FPS tetapi pemakaian CPU naik menjadi 182%, padahal analisis tidak membutuhkan FPS setinggi itu. Uji ketahanan 10 menit dengan aplikasi penuh menunjukkan RSS stabil ±600 MB tanpa kebocoran memori, CPU 15–26%, dan 0 *error*. Uji ketahanan 1 jam dengan pemakaian nyata belum dilakukan.');
H2('6.4 Pengujian Fungsional');
P(`Perilaku sistem diuji dengan 216 test otomatis pytest (antarmuka Qt dijalankan *offscreen*), dan seluruhnya lulus pada pengujian tanggal 15 Desember 2026. Daftar skenario kondisi nyata beserta cakupan pengujiannya ditunjukkan ${nextTab()}. Skenario bertanda "Otomatis" dicek oleh test dengan data sintetis atau sumber video tiruan; skenario yang memerlukan perangkat keras, tampilan OS, atau pengamatan langsung belum diuji dengan aplikasi asli.`);
TABLE('Skenario uji fungsional dan cakupan pengujiannya', [0.5, 2.2, 3.6, 1.9], ['No', 'Skenario', 'Hasil yang diharapkan', 'Cakupan'], [
  ['1', 'Pejam mata lama', 'PERCLOS naik; Buddy SLEEPY atau WORRIED; saran mengantuk', 'Otomatis, lulus'],
  ['2', 'Menguap 3 kali', '3 event yawn tercatat; Buddy SLEEPY', 'Otomatis, lulus'],
  ['3', 'Bicara 30 detik', 'Tidak terhitung menguap (bukaan < 1 detik)', 'Otomatis, lulus'],
  ['4', 'Tangan ke dahi 4 kali', 'Event hand_to_forehead; skor naik', 'Otomatis, lulus'],
  ['5', 'Membungkuk 3 menit', 'bad_posture; Buddy WORRIED dan saran postur', 'Otomatis, lulus'],
  ['6', 'Terlalu dekat 2 menit', 'too_close; Buddy CURIOUS', 'Otomatis, lulus'],
  ['7', 'Pergi dari kursi', 'user_away setelah 10 detik; Buddy tidur setelah 2 menit', 'Otomatis, lulus'],
  ['8', 'Kembali setelah 5–15 menit', 'good_break; Buddy WAKE_GREET lalu HAPPY', 'Otomatis, lulus'],
  ['9', 'Kamera hilang', '*Tray* memberi tahu; dicoba ulang tiap 5 detik', 'Otomatis, lulus'],
  ['10', 'Jeda kamera', 'Kamera dilepas; tidak ada user_away palsu', 'Otomatis, lulus'],
  ['11', 'Pratinjau kamera', 'Tidak ada penulisan gambar ke disk', 'Otomatis, lulus'],
  ['12', 'Hapus semua data', '*Dashboard* kosong', 'Otomatis, lulus'],
  ['13', 'Berjalan lama', 'Tidak *crash*; RAM stabil', 'Sebagian: 10 menit lulus; 1 jam belum'],
  ['14', 'Banyak orang di depan kamera', 'Pose memakai orang terbesar; tidak *crash*', 'Sebagian otomatis'],
  ['15', 'Aplikasi lain *fullscreen*', 'Kucing sembunyi; saran ditahan', 'Sebagian otomatis'],
  ['16', 'Memakai masker', 'Mata tetap terbaca bila *landmark* terdeteksi', 'Belum diuji'],
  ['17', 'Multi-monitor dan skala DPI', 'Kucing di monitor terpilih, tidak buram', 'Belum diuji'],
  ['18', 'Klik tembus dan fokus', 'Klik sampai ke aplikasi di bawah; ketikan tidak terputus', 'Belum diuji'],
  ['19', 'Cahaya redup / *backlight*', 'Penurunan deteksi tercatat', 'Belum diuji'],
  ['20', 'Kacamata', 'Penurunan deteksi tercatat', 'Belum di desktop; lihat uji pengguna (6.6)'],
], { center: [0], source: 'tests/; docs/eval/failure_tests.md' });
H2('6.5 Pengujian Kesetaraan Versi Web');
P(`Agar hasil uji pengguna mencerminkan logika aplikasi desktop, analysis.js dibandingkan dengan kode Python melalui test tests/test_web_parity.py. Test ini membuat rekaman fitur sintetis 10 menit pada 12 FPS yang berisi kondisi normal, mengantuk, menguap dan tangan ke dahi yang bertumpuk, pergi, lalu kembali. Rekaman yang sama diputar ke SlidingWindow dan StressScorer versi Python dan versi JavaScript (dijalankan dengan Node.js), lalu hasilnya dibandingkan setiap detik. Test juga memeriksa bahwa parameter di generated.js sama dengan config.yaml. Hasilnya ditunjukkan ${nextTab()}.`);
TABLE('Hasil uji kesetaraan logika JavaScript dan Python', [2, 1.2, 2.3, 1.5, 1.4], ['Mode deteksi', 'Detik dibandingkan', 'PERCLOS, laju kedip, gerak, jumlah menguap dan tangan', 'Selisih skor maksimum', 'Level sama'], [
  ['*Landmark* saja', '599', 'Identik', '0,005', '599 dari 599'],
  ['Fusi *landmark* + YOLO', '599', 'Identik', '0,005', '599 dari 599'],
], { center: [1, 2, 3, 4], source: 'tests/test_web_parity.py (15 Desember 2026)' });
P('Skenario uji melewati ketiga level (rendah, sedang, dan tinggi). Selisih skor sebesar 0,005 hanya berasal dari pembulatan dua desimal pada versi Python, sehingga kedua implementasi dapat dianggap setara.');

// ---------- 6.6 Uji Pengguna ----------
H2('6.6 Hasil Uji Pengguna');
const D = U.demografi, ex = U.eksklusi.map((e) => `${e.kode} (${e.alasan_eksklusi})`).join('; ');
H3('6.6.1 Responden');
P(`Selama ${'13–14 Desember 2026'} masuk ${U.n_isian} isian. Dua isian dikeluarkan sesuai kriteria pada Subbab 4.11, yaitu ${ex}, sehingga ${U.n_analisis} isian dianalisis. Karakteristik responden ditunjukkan ${nextTab()}.`);
const lap = D.perangkat.Windows + D.perangkat.macOS, hp = D.perangkat.iPhone + D.perangkat.Android;
TABLE(`Karakteristik responden (n = ${U.n_analisis})`, [2.6, 4, 1.4], ['Karakteristik', 'Kategori', 'Jumlah'], [
  ['Jenis kelamin', 'Laki-laki / perempuan', `${D.jenis_kelamin['Laki-laki']} / ${D.jenis_kelamin.Perempuan}`],
  ['Status', 'Mahasiswa / pekerja', `${D.status.Mahasiswa} / ${D.status.Pekerja}`],
  ['Usia', `${U.usia.min}–${U.usia.max} tahun (rata-rata ${n(U.usia.mean)}, median ${U.usia.median})`, String(U.usia.n)],
  ['Memakai kacamata', 'Ya / tidak', `${D.kacamata.Ya} / ${D.kacamata.Tidak}`],
  ['Waktu di depan laptop per hari', '< 2 jam / 2–4 / 4–6 / 6–8 / > 8 jam', ['< 2 jam', '2–4 jam', '4–6 jam', '6–8 jam', '> 8 jam'].map((k) => D.jam_laptop[k] || 0).join(' / ')],
  ['Perangkat', `Laptop: Windows ${D.perangkat.Windows}, macOS ${D.perangkat.macOS}`, String(lap)],
  ['', `HP: iPhone ${D.perangkat.iPhone}, Android ${D.perangkat.Android}`, String(hp)],
], { center: [2] });
P(`Responden didominasi mahasiswa berusia sekitar 20 tahun, dan ${(D.jam_laptop['6–8 jam'] || 0) + (D.jam_laptop['> 8 jam'] || 0)} dari ${U.n_analisis} orang menghabiskan lebih dari 6 jam per hari di depan laptop. Meskipun halaman awal menyarankan laptop dengan *webcam*, ${hp} responden mencoba dari HP.`);

H3('6.6.2 Kegunaan (SUS)');
P(`Sebaran skor SUS ditunjukkan pada ${nextFig()} dan ringkasannya pada ${nextTab()}. Rata-rata skor SUS adalah ${n(S.mean)} (SD ${n(S.sd)}; median ${n(S.median)}; IK 95% ${n(S.ci95[0])}–${n(S.ci95[1])}), yang masuk nilai ${S.grade} pada skala Sauro dan Lewis dan berada di antara kata sifat *Good* dan *Excellent* pada skala Bangor dkk. [@bangor09]. Rata-rata ini lebih tinggi dari acuan 68, tetapi selisihnya belum signifikan (uji t satu sampel: t = ${n(S.uji_t_vs_68.t, 2)}, ${pv(S.uji_t_vs_68.p)}) dan IK 95% masih mencakup 68. Sebanyak ${S.di_atas_68} dari ${S.n} responden memberi skor di atas 68 dan hanya ${S.di_bawah_50} responden di bawah 50. Konsistensi internal jawaban tinggi (Cronbach α = ${n(S.alpha, 2)}).`);
FIG(A('docs/report_assets/uji_sus.png'), `Sebaran skor SUS responden (n = ${S.n})`);
const sg = (lab, s, g) => [lab, String(s.n), n(s.mean), n(s.sd), n(s.median), `${n(s.ci95[0])}–${n(s.ci95[1])}`, g];
TABLE('Ringkasan skor SUS', [2, 0.7, 1.2, 0.9, 1, 1.5, 1.2], ['Kelompok', 'n', 'Rata-rata', 'SD', 'Median', 'IK 95%', 'Nilai'], [
  sg('Dianalisis', S, `${S.grade} (*Good*)`),
  sg('Semua isian', U.sus_semua, U.sus_semua.grade),
  sg('Laptop', U.sus_laptop, 'B+'),
  sg('HP', U.sus_hp, 'C'),
], { center: [1, 2, 3, 4, 5, 6], source: 'docs/eval/uji_pengguna.json' });
P(`Bila kedua isian anggota tim tetap dihitung, rata-rata menjadi ${n(U.sus_semua.mean)} (${U.sus_semua.grade}). Mengeluarkan jawaban *straight-lining* (${U.sensitivitas.tanpa_straight_lining.kode.join(', ')}) memberi ${n(U.sensitivitas.tanpa_straight_lining.mean)}, dan mengeluarkan isian yang mencoba kurang dari 20 detik (${U.sensitivitas.tanpa_mencoba_singkat.kode.join(', ')}) memberi ${n(U.sensitivitas.tanpa_mencoba_singkat.mean)}, sehingga isian berkualitas rendah tidak menaikkan rata-rata. Responden yang mencoba dari laptop memberi skor lebih tinggi (${n(U.sus_laptop.mean)}) daripada responden HP (${n(U.sus_hp.mean)}), tetapi perbedaannya tidak signifikan (Mann-Whitney ${pv(U.sus_laptop_vs_hp_p)}) dengan jumlah responden HP yang kecil. Skor responden berkacamata (${n(U.sus_kacamata.Ya)}) dan tanpa kacamata (${n(U.sus_kacamata.Tidak)}) hampir sama.`);

H3('6.6.3 Pengalaman dengan Buddy');
P(`Jawaban delapan butir tambahan ditunjukkan pada ${nextFig()} dan ${nextTab()}. Butir gangguan adalah pernyataan negatif, sehingga nilai yang rendah berarti baik.`);
FIG(A('docs/report_assets/uji_butir.png'), 'Sebaran jawaban butir pengalaman dengan Buddy');
const order8 = ['kelucuan', 'kejelasan_saran', 'respons_deteksi', 'rasa_aman_privasi', 'ingin_memakai_lagi', 'kepercayaan_saran', 'kesesuaian_level', 'gangguan'];
TABLE('Ringkasan butir pengalaman (skala 1–5)', [4, 1.1, 0.8, 1.1, 1.2], ['Butir', 'Rata-rata', 'SD', 'Setuju (4–5)', 'Tidak setuju (1–2)'],
  order8.map((k) => [B[k].teks, n(B[k].mean, 2), n(B[k].sd, 2), `${B[k].setuju_pct}%`, `${B[k].tidak_setuju_pct}%`]),
  { center: [1, 2, 3, 4], source: 'docs/eval/uji_pengguna.json' });
P(`Penilaian tertinggi diberikan pada karakter Buddy yang menyenangkan (${n(B.kelucuan.mean, 2)}; ${B.kelucuan.setuju_pct}% setuju) dan saran yang jelas (${n(B.kejelasan_saran.mean, 2)}; ${B.kejelasan_saran.setuju_pct}%). Sebanyak ${B.gangguan.tidak_setuju_pct}% responden tidak setuju bahwa Buddy mengganggu pekerjaan (rata-rata ${n(B.gangguan.mean, 2)}), dan ${B.rasa_aman_privasi.setuju_pct}% merasa aman karena video diproses di perangkat sendiri. Penilaian terendah ada pada kesesuaian level dengan perasaan responden (${n(B.kesesuaian_level.mean, 2)}): hanya ${B.kesesuaian_level.setuju_pct}% setuju, ${B.kesesuaian_level.tidak_setuju_pct}% tidak setuju, dan sisanya netral. Niat memakai aplikasi berkorelasi dengan skor SUS (ρ = ${n(K['sus_skor~ingin_memakai_lagi'].rho, 2)}, ${pv(K['sus_skor~ingin_memakai_lagi'].p)}).`);

H3('6.6.4 Data Sesi Mencoba');
const cl = CLEAN, L = cl.filter((r) => !isHP(r)), Hh = cl.filter(isHP);
const med = (rs, k) => median(rs.map((r) => Number(r[k])));
const calOK = (rs) => rs.filter((r) => r.kalibrasi_ok === 'ya').length;
const det = U.deteksi;
TABLE('Ringkasan data sesi per perangkat', [3.2, 1.6, 1.6, 1.6], ['Ukuran', `Laptop (n = ${L.length})`, `HP (n = ${Hh.length})`, `Semua (n = ${cl.length})`], [
  ['Kalibrasi berhasil', `${calOK(L)}`, `${calOK(Hh)}`, `${calOK(cl)}`],
  ['Durasi mencoba, median (detik)', n(med(L, 'durasi_demo_detik'), 0), n(med(Hh, 'durasi_demo_detik'), 0), n(med(cl, 'durasi_demo_detik'), 0)],
  ['FPS rata-rata (median)', `${n(U.fps_laptop.mean)} (${n(U.fps_laptop.median)})`, `${n(U.fps_hp.mean)} (${n(U.fps_hp.median)})`, n(mean(cl.map((r) => Number(r.fps_rata))))],
  ['Responden dengan FPS < 10', `${U.fps_di_bawah_10.laptop}`, `${U.fps_di_bawah_10.hp}`, `${U.fps_di_bawah_10.laptop + U.fps_di_bawah_10.hp}`],
  ['Pejam lama terdeteksi', `${det.pejam.laptop}`, `${det.pejam.hp}`, `${det.pejam.semua}`],
  ['Menguap terdeteksi', `${det.menguap.laptop}`, `${det.menguap.hp}`, `${det.menguap.semua}`],
  ['Tangan di dahi terdeteksi', `${det.dahi.laptop} (${pct(det.dahi.laptop, L.length)})`, `${det.dahi.hp} (${pct(det.dahi.hp, Hh.length)})`, `${det.dahi.semua}`],
], { center: [1, 2, 3], source: 'docs/eval/uji_pengguna_anon.csv' });
P(`Responden mencoba selama median ${U.durasi_demo.median} detik (rentang ${U.durasi_demo.min}–${U.durasi_demo.max} detik). Kalibrasi berhasil pada ${U.kalibrasi_ok.ya} dari ${U.n_analisis} responden. Dua kalibrasi yang gagal (${U.kalibrasi_gagal.map((k) => k.kode).join(' dan ')}) sama-sama berasal dari responden berkacamata; keduanya melanjutkan dengan ambang bawaan. Nilai EAR mata terbuka hasil kalibrasi pada responden berkacamata rata-rata ${n(U.ear_terbuka_kacamata.Ya, 3)}, lebih rendah daripada responden tanpa kacamata (${n(U.ear_terbuka_kacamata.Tidak, 3)}) dan lebih dekat ke ambang 0,21.`);
LBL.perangkat = nextFig();
FIG(A('docs/report_assets/uji_perangkat.png'), 'FPS dan gerakan yang terdeteksi per jenis perangkat');
P(`${LBL.perangkat} memperlihatkan bahwa versi web berjalan rata-rata ${n(U.fps_laptop.mean)} FPS di laptop, dengan ${U.n_laptop - U.fps_di_bawah_10.laptop} dari ${U.n_laptop} laptop mencapai ≥ 10 FPS. Di HP, seluruh perangkat berada di bawah 10 FPS (rata-rata ${n(U.fps_hp.mean)}). Gerakan tangan di dahi paling jarang terdeteksi, terutama di HP, karena kamera HP umumnya hanya menangkap wajah sehingga pergelangan tangan jarang terlihat oleh model pose. Ketiga gerakan terdeteksi pada ${U.deteksi_ketiganya} responden.`);
P(`Skor rata-rata per responden adalah ${n(U.skor_rata.mean)} (SD ${n(U.skor_rata.sd)}) dan skor maksimum rata-rata ${n(U.skor_maks.mean)}. Sebanyak ${U.pernah_sedang_atau_tinggi} responden pernah berada di level sedang atau tinggi, tetapi hanya ${U.pernah_tinggi} yang pernah mencapai level tinggi, dan ${U.level_akhir.rendah} responden mengakhiri sesi di level rendah. Saran Buddy tampil ${U.saran.tampil} kali pada ${U.saran.peserta} responden dan tombol Oke ditekan ${U.saran.oke} kali. Sebanyak ${U.elus_buddy.pernah} responden mengklik (mengelus) Buddy setidaknya sekali.`);

H3('6.6.5 Rasa Lelah dan Skor Sistem');
const LS = U.lelah_sebelum, LA = U.lelah_sesudah, W = U.lelah_wilcoxon;
P(`Rasa lelah yang dilaporkan turun dari rata-rata ${n(LS.mean, 2)} sebelum mencoba menjadi ${n(LA.mean, 2)} sesudahnya (uji Wilcoxon ${pv(W.p)}): ${W.turun} responden merasa lebih segar, ${W.sama} tidak berubah, dan ${W.naik} merasa lebih lelah. Keterkaitan skor sistem dengan rasa lelah ditunjukkan pada ${nextFig()} dan ${nextTab()}.`);
FIG(A('docs/report_assets/uji_skor_lelah.png'), 'Skor rata-rata sesi terhadap rasa lelah sebelum mencoba');
const kr = (k, lab) => [lab, n(K[k].rho, 2), pv(K[k].p).replace('p = ', '').replace('p < ', '< '), String(K[k].n)];
TABLE('Korelasi Spearman antarvariabel uji pengguna', [4.6, 1, 1.4, 0.8], ['Pasangan variabel', 'ρ', 'p', 'n'], [
  kr('skor_rata~lelah_sebelum', 'Skor rata-rata sesi – rasa lelah sebelum'),
  kr('perclos_rata~lelah_sebelum', 'PERCLOS rata-rata – rasa lelah sebelum'),
  kr('skor_maks~lelah_sebelum', 'Skor maksimum – rasa lelah sebelum'),
  kr('skor_rata~lelah_sesudah', 'Skor rata-rata sesi – rasa lelah sesudah'),
  kr('skor_rata~kesesuaian_level', 'Skor rata-rata sesi – butir kesesuaian level'),
  kr('jam_laptop_n~lelah_sebelum', 'Waktu di depan laptop per hari – rasa lelah sebelum'),
  kr('durasi_demo_detik~skor_maks', 'Durasi mencoba – skor maksimum'),
], { center: [1, 2, 3], source: 'docs/eval/uji_pengguna.json' });
P(`Skor rata-rata sesi berkorelasi kuat dengan rasa lelah sebelum mencoba (ρ = ${n(K['skor_rata~lelah_sebelum'].rho, 2)}), dan korelasi ini terutama datang dari PERCLOS (ρ = ${n(K['perclos_rata~lelah_sebelum'].rho, 2)}). Sebaliknya, skor rata-rata tidak berkorelasi dengan penilaian responden tentang kesesuaian level (ρ = ${n(K['skor_rata~kesesuaian_level'].rho, 2)}), dan durasi mencoba tidak berkorelasi signifikan dengan skor maksimum. Makna dan keterbatasan temuan ini dibahas pada Subbab 7.3.`);

H3('6.6.6 Masukan Responden');
P(`Sebanyak ${U.komentar.length} responden menulis komentar. Komentar dikelompokkan menurut tema pada ${nextTab()}.`);
const kom = Object.fromEntries(U.komentar.map((k) => [k.kode, k.teks]));
TABLE('Tema komentar responden', [2.4, 1.6, 4], ['Tema', 'Responden', 'Contoh komentar'], [
  ['Karakter Buddy lucu dan menyenangkan', 'R03, R11, R29, R30', `"${kom.R30}" (R30)`],
  ['Apresiasi umum', 'R05, R06, R12, R18, R22', `"${kom.R22}" (R22)`],
  ['Deteksi bereaksi sesuai gerakan', 'R24', `"${kom.R24}" (R24)`],
  ['Cocok untuk konteks kerja', 'R28', `"${kom.R28}" (R28)`],
  ['Kacamata dan kalibrasi', 'R10, R25', `"${kom.R10}" (R10); "${kom.R25}" (R25)`],
  ['Performa perangkat', 'R14', `"${kom.R14}" (R14)`],
  ['Permintaan fitur', 'R09, R16', `"${kom.R09}" (R09); "${kom.R16}" (R16)`],
], { source: 'Kolom komentar docs/eval/uji_pengguna_anon.csv' });

H2('6.7 Capaian terhadap Target');
P(`Capaian sistem terhadap target spesifikasi dan acuan uji pengguna dirangkum pada ${nextTab()}.`);
TABLE('Capaian sistem terhadap target', [2.6, 3.4, 2], ['Target atau acuan', 'Capaian', 'Status'], [
  ['mAP50 ≥ 0,80 per kelas', '0,929 / 0,953 / 0,987 (rata-rata 0,956), label draf', 'Terpenuhi terhadap label draf'],
  ['≥ 10 FPS (desktop)', '10,8–11,1 FPS dengan model final', 'Terpenuhi'],
  ['Latensi < 1 detik', 'Rata-rata ±0,75 detik; terburuk ±1,27 detik', 'Terpenuhi untuk rata-rata'],
  ['CPU < 40%', '36% (MPS); 152% (CPU saja)', 'Terpenuhi di MPS; CPU memakai mode hemat'],
  ['Stabil tanpa kebocoran memori', 'RSS ±600 MB stabil selama 10 menit, 0 *error*', 'Terpenuhi untuk 10 menit; uji 1 jam belum'],
  ['Buddy 12 ekspresi dan pengendali saran', '12 *state*, *cooldown*, *Quest* interaktif', 'Terpenuhi'],
  ['*Dashboard* dan ringkasan harian', 'Kartu harian, grafik, *health score*, ekspor CSV', 'Terpenuhi'],
  ['Versi web setara dengan logika Python', '599 detik per mode; statistik identik; level sama; selisih skor ≤ 0,005', 'Terpenuhi'],
  ['Kegunaan di atas rata-rata acuan SUS 68', `${n(S.mean)} (nilai ${S.grade}); IK 95% ${n(S.ci95[0])}–${n(S.ci95[1])}`, 'Sebagian: rata-rata di atas 68, tetapi belum signifikan'],
  ['Versi web ≥ 10 FPS di perangkat responden', `Laptop rata-rata ${n(U.fps_laptop.mean)} (${U.n_laptop - U.fps_di_bawah_10.laptop} dari ${U.n_laptop}); HP ${n(U.fps_hp.mean)} (0 dari ${U.n_hp})`, 'Terpenuhi di laptop; belum di HP'],
], { center: [2] });

// =====================================================================
// BAB VII
// =====================================================================
CH('VII', 'PEMBAHASAN', 7);
H2('7.1 Keterbatasan');
UL([
  '**Bukan alat diagnosis.** Skor stres adalah indikator perilaku visual di depan layar, bukan ukuran klinis stres.',
  '**Label dataset.** Label dibuat oleh pra-anotasi *landmark* dan belum dikoreksi manual, sehingga mAP mengukur kesesuaian dengan aturan *landmark*, bukan dengan penilaian manusia.',
  '**Keragaman data.** Data latih berasal dari 17 sumber subjek dataset pengemudi; domain NTHU yang *grayscale*/IR berbeda dengan *webcam* berwarna. Konversi *grayscale* menutup sebagian kesenjangan ini.',
  '**Perbandingan model.** Subjek uji pada perbandingan v1 dan model final masing-masing pernah menjadi data validasi salah satu model, sehingga kenaikan di nthu-006 kemungkinan sedikit dilebih-lebihkan.',
  '**Kerutan dahi tidak dideteksi** karena tidak ada dataset terbuka yang sesuai.',
  '**Validasi skor masih awal.** Skor baru dibandingkan dengan rasa lelah subjektif dalam satu sesi singkat versi web. Rasa lelah diukur dengan satu butir laporan diri, sebagian gerakan diperagakan atas ajakan halaman uji, dan tidak ada kelompok kontrol. Bobot dan ambang skor belum disetel ulang dari data ini.',
  `**Sampel uji pengguna.** Responden berjumlah ${U.n_analisis} orang, sebagian besar mahasiswa berusia 19–30 tahun yang direkrut lewat tautan berantai, sehingga hasilnya belum dapat digeneralisasi ke pekerja kantoran atau kelompok usia lain. Efek kebaruan karena baru pertama kali mencoba juga dapat menaikkan penilaian.`,
  '**Versi web bukan aplikasi desktop.** Uji pengguna mengukur logika analisis dan Buddy yang sama, tetapi tidak mencakup jendela kucing di tepi layar, *Quest*, *dashboard*, maupun pemakaian berhari-hari.',
  '**Kacamata dan kondisi kamera.** Kalibrasi gagal pada dua responden berkacamata, dan EAR mata terbuka responden berkacamata lebih dekat ke ambang. Cahaya redup, *backlight*, sudut kepala, dan masker juga dapat menurunkan kualitas *landmark*.',
  '**Perangkat lemah.** Seluruh HP dan dua laptop menjalankan versi web di bawah 10 FPS.',
  '**Latensi keputusan.** *Tick* 1 detik ditambah *hysteresis* 20/30 detik membuat reaksi tidak seketika; hal ini disengaja agar Buddy tidak mengganggu.',
  '**Skenario manual dan ketahanan.** Tujuh skenario kondisi nyata dan uji 1 jam belum diuji dengan aplikasi asli. Deteksi *fullscreen* bersifat *best-effort* dan hanya berjalan di macOS dan Windows.',
]);
H2('7.2 Analisis Keputusan Desain');
P('**Fusi *landmark* dan YOLO.** Sistem tetap berjalan penuh tanpa detektor YOLO karena mata dan menguap dapat dihitung dari *landmark*. Detektor YOLO menambah ketahanan saat *landmark* kurang stabil, misalnya pada orang berkacamata. Fusi 0,6 EAR + 0,4 YOLO membuat kelemahan satu metode ditutup oleh metode lain, seperti terlihat pada kasus mata terpejam yang terlewat oleh model final.');
P('**Penambahan subjek lebih berpengaruh daripada lama training.** Model final dilatih dari 13 sumber subjek, jauh lebih banyak daripada 2 subjek pada model v1. Bukti yang paling adil datang dari nthu-002: meskipun subjek ini dipakai v1 untuk memilih *epoch* terbaik, model final tetap unggul pada mAP50 (0,923 menjadi 0,956) dan terutama mAP50-95 (0,703 menjadi 0,835). Hal ini menunjukkan kemampuan generalisasi ke orang baru meningkat.');
P('**Pertukaran performa.** Membatasi inferensi pada 12 FPS menurunkan beban CPU drastis tanpa mengurangi kebutuhan analisis, karena indikator dihitung per detik. Di perangkat dengan akselerator GPU (MPS/CUDA), sistem dengan model final tetap memenuhi target CPU < 40%.');
P('**Versi web sebagai sarana uji.** Memindahkan aturan analisis baris per baris dan mengujinya dengan test kesetaraan membuat hasil uji pengguna tetap mencerminkan logika aplikasi desktop, sementara responden cukup membuka satu tautan. Parameter dibaca dari berkas yang dibuat otomatis dari config.yaml, sehingga perubahan ambang di masa depan tidak membuat kedua versi berbeda tanpa terdeteksi test.');
H2('7.3 Pembahasan Hasil Uji Pengguna');
P(`**Kegunaan.** Skor SUS ${n(S.mean)} menunjukkan kegunaan yang baik, meskipun belum dapat dinyatakan berbeda nyata dari acuan 68, dengan jawaban yang konsisten (α = ${n(S.alpha, 2)}). Alur empat langkah dengan satu pertanyaan per layar tampaknya mudah diikuti tanpa pendamping. Skor yang lebih rendah di HP sejalan dengan FPS HP yang berada di bawah 10 dan dengan rancangan halaman yang menyarankan laptop, meskipun perbedaannya belum signifikan.`);
P(`**Buddy sebagai penyampai saran.** Tujuan desain agar umpan balik terasa ramah dan tidak mengganggu didukung oleh penilaian kesenangan (${n(B.kelucuan.mean, 2)}), kejelasan saran (${n(B.kejelasan_saran.mean, 2)}), dan butir gangguan yang rendah (${n(B.gangguan.mean, 2)}). Namun, sesi yang singkat membuat saran tampil rata-rata sekali per responden, sehingga efek *cooldown* dan batas 8 *bubble* per jam belum benar-benar diuji. Rasa tidak terganggu dalam dua menit belum tentu bertahan dalam delapan jam kerja.`);
P(`**Level yang terasa lambat.** Kesesuaian level adalah butir dengan penilaian terendah dan tidak berkorelasi dengan skor. Penjelasan yang paling mungkin adalah perbedaan harapan dan rancangan: level sengaja berubah lambat (EMA α = 0,3, naik ditahan 20 detik, turun 30 detik, skor baru muncul setelah 20 detik), sedangkan responden hanya mencoba sekitar dua menit dan mengharapkan reaksi langsung saat memperagakan gerakan. Hal ini terlihat dari ${U.level_akhir.rendah} dari ${U.n_analisis} responden yang mengakhiri sesi di level rendah. Respons per gerakan justru dinilai baik (${n(B.respons_deteksi.mean, 2)}), karena halaman langsung menampilkan tanda "Terdeteksi" untuk setiap gerakan. Ke depan, perbedaan antara reaksi gerakan yang cepat dan level yang sengaja lambat perlu dijelaskan di antarmuka, dan kecepatan level dapat disetel ulang dengan data pemakaian yang lebih panjang.`);
P(`**Skor dan rasa lelah.** Korelasi kuat antara skor rata-rata sesi dan rasa lelah sebelum mencoba (ρ = ${n(K['skor_rata~lelah_sebelum'].rho, 2)}) memberi bukti awal bahwa skor bergerak searah dengan kondisi yang dirasakan, terutama melalui PERCLOS. Bukti ini perlu dibaca hati-hati. Sebagian mata terpejam dan menguap diperagakan, sehingga responden yang merasa lelah mungkin juga memperagakan gerakan lebih lama. Rasa lelah hanya diukur dengan satu butir, sesinya pendek, dan jumlah responden ${U.n_analisis} orang. Penurunan rasa lelah setelah mencoba (${n(LS.mean, 2)} menjadi ${n(LA.mean, 2)}) juga tidak dapat dianggap sebagai efek aplikasi, karena tidak ada kelompok kontrol dan penurunan dapat berasal dari jeda singkat, suasana bermain, atau kecenderungan memberi jawaban yang menyenangkan.`);
P('**Kacamata dan perangkat.** Dua kegagalan kalibrasi, komentar R10 tentang deteksi yang terlambat, dan EAR mata terbuka yang lebih rendah menunjukkan bahwa pengguna berkacamata membutuhkan penanganan khusus, misalnya ambang yang menyesuaikan diri dari EAR terbuka atau bobot YOLO yang lebih besar saat EAR terbuka rendah. Masukan lain yang dapat ditindaklanjuti adalah mode gelap, notifikasi suara saat skor tinggi, dan mode ringan untuk laptop lambat.');

// =====================================================================
// BAB VIII
// =====================================================================
CH('VIII', 'KESIMPULAN DAN SARAN', 8);
H2('8.1 Kesimpulan');
OL([
  'Indikator visual kelelahan berhasil dideteksi secara *real-time* dari *webcam* dengan memadukan detektor YOLOv8n tiga kelas, MediaPipe Face Landmarker, dan YOLOv8n-pose. Terhadap label draf hasil pra-anotasi, detektor final mencapai mAP50 0,956 pada subjek uji dengan seluruh kelas di atas target 0,80.',
  'Lima indikator (PERCLOS, menguap, tangan ke dahi, kedip abnormal, dan gerak kepala) digabungkan menjadi skor stres 0–100 dengan *sliding window* 60 detik, EMA α = 0,3, dan *hysteresis* 20/30 detik, sehingga skor stabil dan tidak berfluktuasi. Sistem juga dilengkapi tren *burnout*, delapan aturan evaluasi kebiasaan, dan kalibrasi personal.',
  '*Virtual Buddy* menyampaikan umpan balik melalui 12 ekspresi kucing dan saran berbahasa Indonesia yang dibatasi *cooldown*, maksimal 8 *bubble* per jam, serta tombol tunda dan bisukan. *Quest* interaktif dan *dashboard* ringkasan harian membantu pengguna menindaklanjuti saran dan mengevaluasi kebiasaan kerjanya.',
  'Aplikasi desktop memenuhi target ≥ 10 FPS (10,8–11,1 FPS), latensi rata-rata < 1 detik (±0,75 detik), dan CPU < 40% di Apple Silicon (36%), stabil selama uji 10 menit, serta lulus 216 test otomatis. Seluruh pemrosesan berjalan lokal tanpa menyimpan frame video.',
  `Uji versi web dengan ${U.n_analisis} responden menghasilkan skor SUS ${n(S.mean)} (nilai ${S.grade}; IK 95% ${n(S.ci95[0])}–${n(S.ci95[1])}), sedikit di atas acuan 68 tetapi belum signifikan. Buddy dinilai menyenangkan dan tidak mengganggu, saran dinilai jelas, dan skor sistem berkorelasi dengan rasa lelah yang dilaporkan (ρ = ${n(K['skor_rata~lelah_sebelum'].rho, 2)}). Kesesuaian level dengan perasaan responden masih sedang (${n(B.kesesuaian_level.mean, 2)} dari 5), dan versi web belum lancar di HP.`,
]);
H2('8.2 Saran');
UL([
  'Mengoreksi label dataset secara manual di CVAT dan mengevaluasi ulang dengan label final agar metrik mencerminkan penilaian manusia.',
  'Merekam relawan dengan *webcam* berwarna (dengan persetujuan tertulis) untuk menambah keragaman data, termasuk pengguna berkacamata, dan menghidupkan kembali kelas kerutan_dahi.',
  'Melakukan uji lanjutan dengan aplikasi desktop selama beberapa hari pada pekerja kantoran, memakai skala kantuk atau kelelahan yang sudah tervalidasi dan kelompok pembanding, lalu menyetel ulang bobot dan kecepatan level skor.',
  'Memperbaiki penanganan kacamata pada kalibrasi dan menjelaskan di antarmuka perbedaan antara reaksi gerakan yang cepat dan level yang sengaja berubah lambat.',
  'Menyediakan mode ringan untuk HP dan laptop lambat (misalnya model yang lebih kecil atau pose yang lebih jarang), serta opsi mode gelap dan notifikasi suara sesuai masukan responden.',
  'Menjalankan skenario manual yang belum diuji dan uji ketahanan 1 jam, lalu mengemas aplikasi dengan PyInstaller agar dapat dipasang tanpa Python.',
]);

// =====================================================================
// DAFTAR PUSTAKA
// =====================================================================
body.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun('DAFTAR PUSTAKA')] }));
const unused = Object.keys(REFS).filter((k) => !order.includes(k));
if (unused.length) throw new Error('referensi tidak dikutip: ' + unused.join(', '));
order.forEach((k, i) => body.push(new Paragraph({ alignment: AlignmentType.LEFT, indent: { left: 567, hanging: 567 }, spacing: { line: 240, after: 160 },
  tabStops: [{ type: TabStopType.LEFT, position: 567 }], children: [new TextRun(`[${i + 1}]\t`), ...runs(REFS[k])] })));

// =====================================================================
// LAMPIRAN
// =====================================================================
body.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun('LAMPIRAN A'), new TextRun({ text: 'BUTIR KUESIONER UJI PENGGUNA', break: 1 })] }));
chap = 'A';
P('Butir berikut ditampilkan satu per layar setelah responden selesai mencoba. Butir SUS 1–10 dijawab dengan skala 1 (sangat tidak setuju) sampai 5 (sangat setuju); butir bernomor genap adalah pernyataan negatif.');
const SUSTXT = [
  'Saya rasa saya akan sering menggunakan aplikasi ini.',
  'Saya merasa aplikasi ini rumit tanpa perlu.',
  'Saya merasa aplikasi ini mudah digunakan.',
  'Saya rasa saya butuh bantuan orang yang paham teknis untuk bisa menggunakan aplikasi ini.',
  'Saya merasa fungsi-fungsi dalam aplikasi ini terpadu dengan baik.',
  'Saya merasa ada terlalu banyak hal yang tidak konsisten dalam aplikasi ini.',
  'Saya rasa kebanyakan orang akan cepat belajar menggunakan aplikasi ini.',
  'Saya merasa aplikasi ini sangat merepotkan untuk digunakan.',
  'Saya merasa sangat percaya diri saat menggunakan aplikasi ini.',
  'Saya perlu mempelajari banyak hal sebelum bisa menggunakan aplikasi ini.',
];
const EXTRATXT = [
  'Level stres/kelelahan yang ditampilkan sesuai dengan yang saya rasakan.',
  'Aplikasi bereaksi dengan tepat saat saya memejamkan mata, menguap, atau memegang dahi.',
  'Saran dari Buddy jelas dan mudah dipahami.',
  'Saran dari Buddy sesuai dengan kondisi saya saat itu.',
  'Kemunculan Buddy dan sarannya mengganggu pekerjaan saya.',
  'Buddy menyenangkan dan membuat saya mau memperhatikan sarannya.',
  'Saya merasa aman karena video diproses di perangkat saya sendiri.',
  'Saya mau memakai aplikasi ini saat belajar atau bekerja di depan laptop.',
];
TABLE('Butir kuesioner', [0.6, 1.8, 5, 1.4], ['No', 'Bagian', 'Pernyataan', 'Skala'], [
  ...SUSTXT.map((t, i) => [String(i + 1), 'Kegunaan (SUS)', t, '1–5 setuju']),
  ...EXTRATXT.map((t, i) => [String(i + 11), 'Pengalaman dengan Buddy', t, '1–5 setuju']),
  ['19', 'Kondisimu', 'Gimana kondisimu sekarang, setelah mencoba?', '1 segar banget – 5 lelah banget'],
  ['20', 'Terakhir', 'Ada kritik atau saran untuk Stress Buddy? (boleh dikosongkan)', 'Teks bebas'],
], { center: [0], size: 18, source: 'web/js/app.js' });

body.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun('LAMPIRAN B'), new TextRun({ text: 'RINGKASAN DATA PER RESPONDEN', break: 1 })] }));
chap = 'B';
P('Tabel berikut berisi ringkasan data setiap isian tanpa nama. Kolom lelah berisi rasa lelah sebelum dan sesudah mencoba (1 = segar banget, 5 = lelah banget). Isian bertanda "keluar" tidak dianalisis.');
TABLE('Ringkasan data per responden', [0.8, 1.2, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 1, 0.9, 1], ['Kode', 'Perangkat', 'Kaca- mata', 'Kali- brasi', 'Coba (s)', 'FPS', 'Skor rata-rata', 'Skor maks', 'Lelah', 'SUS', 'Status'],
  RESP.map((r) => [r.kode, r.perangkat, r.kacamata, r.kalibrasi_ok, r.durasi_demo_detik, nn(r.fps_rata), nn(r.skor_rata), nn(r.skor_maks), `${r.lelah_sebelum}→${r.lelah_sesudah}`, n(r.sus_skor), EXCL[r.kode] ? 'keluar' : 'analisis']),
  { center: [0, 2, 3, 4, 5, 6, 7, 8, 9, 10], size: 17, source: 'docs/eval/uji_pengguna_anon.csv' });

body.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun('LAMPIRAN C'), new TextRun({ text: 'PERINTAH UNTUK MEREPRODUKSI HASIL', break: 1 })] }));
chap = 'C';
P('Semua perintah dijalankan dari folder repositori dengan Python 3.11 di .venv.');
CODE('Perintah reproduksi', [
  '# aplikasi dan demo',
  '.venv/bin/python -m src.main',
  '.venv/bin/python -m src.ui.dashboard --demo-data',
  '.venv/bin/python -m src.analysis.replay --file data/samples/sample.jsonl',
  '# dataset, training, evaluasi',
  '.venv/bin/python training/split_dataset.py --src data/annotated',
  '.venv/bin/python training/train.py',
  '.venv/bin/python training/evaluate.py',
  '# performa dan test (termasuk kesetaraan web, butuh Node.js)',
  '.venv/bin/python scripts/benchmark_fps.py --pipeline --device mps',
  '.venv/bin/python -m pytest',
  '# versi web dan uji pengguna',
  '.venv/bin/python scripts/export_web.py',
  '.venv/bin/python scripts/analyze_user_test.py',
  'node scripts/build_laporan.js',
]);

// =====================================================================
// DOKUMEN
// =====================================================================
const numbering = { config: [
  { reference: 'bullet', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 567, hanging: 283 } } } }] },
  ...numRefs.map((ref) => ({ reference: ref, levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 567, hanging: 340 } } } }] })),
] };
const page = { size: { width: 11906, height: 16838 }, margin: { top: 1701, right: 1701, bottom: 1701, left: 2268, header: 708, footer: 709 } };
const footer = () => new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT] })] })] });
const doc = new Document({
  creator: 'Stress Buddy', title: 'Laporan Akhir Proyek Stress Buddy',
  styles: {
    default: { document: { run: { font: FONT, size: 24 }, paragraph: { spacing: { line: 360 } } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 28, bold: true, color: '000000' },
        paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 480, line: 360 }, keepNext: true, keepLines: true, pageBreakBefore: true, outlineLevel: 0 } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 24, bold: true, color: '000000' },
        paragraph: { spacing: { before: 240, after: 120 }, keepNext: true, keepLines: true, outlineLevel: 1 } },
      { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 24, bold: true, color: '000000' },
        paragraph: { spacing: { before: 200, after: 80 }, keepNext: true, keepLines: true, outlineLevel: 2 } },
      { id: 'KeteranganTabel', name: 'Keterangan Tabel', basedOn: 'Normal', next: 'Normal', run: { font: FONT, size: 22 },
        paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 160, after: 80, line: 240 }, keepNext: true } },
      { id: 'KeteranganGambar', name: 'Keterangan Gambar', basedOn: 'Normal', next: 'Normal', run: { font: FONT, size: 22 },
        paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 80, after: 240, line: 240 } } },
    ],
  },
  numbering,
  sections: [
    { properties: { page, titlePage: true }, children: cover },
    { properties: { page: { ...page, pageNumbers: { start: 2, formatType: NumberFormat.LOWER_ROMAN } } }, footers: { default: footer() }, children: front },
    { properties: { page: { ...page, pageNumbers: { start: 1, formatType: NumberFormat.DECIMAL } } }, footers: { default: footer() }, children: body },
  ],
});
Packer.toBuffer(doc).then((b) => { fs.writeFileSync(OUT, b); console.log('ok', OUT, `(${order.length} referensi)`); });
