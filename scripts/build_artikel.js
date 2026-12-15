// Membuat docs/Artikel_Jurnal_Stress_Buddy.docx (gaya artikel jurnal, sitasi IEEE).
// Angka uji pengguna dibaca dari docs/eval/uji_pengguna.json (scripts/analyze_user_test.py).
//   node scripts/build_artikel.js [keluaran.docx]      (butuh paket npm docx@9)
const fs = require('fs');
const path = require('path');
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle,
  ImageRun, Footer, PageNumber, LevelFormat, TabStopType, VerticalAlign, HeadingLevel } = require('docx');

const REPO = path.resolve(__dirname, '..');
const OUT = process.argv[2] || path.join(REPO, 'docs/Artikel_Jurnal_Stress_Buddy.docx');
const U = JSON.parse(fs.readFileSync(path.join(REPO, 'docs/eval/uji_pengguna.json'), 'utf8'));
const S = U.sus, B = U.butir_tambahan, K = U.korelasi;
const n = (x, d = 1) => Number(x).toFixed(d).replace('.', ',');
const pv = (p) => (p < 0.001 ? 'p < 0,001' : `p = ${n(p, 3)}`);
const MARG = 1418; // 2,5 cm
const TW = 11906 - 2 * MARG;
const FONT = 'Times New Roman';
const A = (p) => path.join(REPO, p);

// ---------------- referensi (IEEE, urut kemunculan) ----------------
const REF = {
  sheppard: 'A. L. Sheppard dan J. S. Wolffsohn, "Digital eye strain: prevalence, measurement and amelioration," *BMJ Open Ophthalmology*, vol. 3, no. 1, e000146, 2018.',
  kaur: 'K. Kaur dkk., "Digital eye strain – a comprehensive review," *Ophthalmology and Therapy*, vol. 11, no. 5, hlm. 1655–1680, 2022, doi: 10.1007/s40123-022-00540-9.',
  rosenfield: 'M. Rosenfield, "Computer vision syndrome: a review of ocular causes and potential treatments," *Ophthalmic and Physiological Optics*, vol. 31, no. 5, hlm. 502–515, 2011.',
  maslach: 'C. Maslach dan M. P. Leiter, "Understanding the burnout experience: recent research and its implications for psychiatry," *World Psychiatry*, vol. 15, no. 2, hlm. 103–111, 2016.',
  sikander: 'G. Sikander dan S. Anwar, "Driver fatigue detection systems: a review," *IEEE Transactions on Intelligent Transportation Systems*, vol. 20, no. 6, hlm. 2339–2352, 2019.',
  ramzan: 'M. Ramzan dkk., "A survey on state-of-the-art drowsiness detection techniques," *IEEE Access*, vol. 7, hlm. 61904–61919, 2019, doi: 10.1109/ACCESS.2019.2914373.',
  albadawi: 'Y. Albadawi, M. Takruri, dan M. Awad, "A review of recent developments in driver drowsiness detection systems," *Sensors*, vol. 22, no. 5, 2069, 2022.',
  giannakakis17: 'G. Giannakakis dkk., "Stress and anxiety detection using facial cues from videos," *Biomedical Signal Processing and Control*, vol. 31, hlm. 89–101, 2017.',
  giannakakis22: 'G. Giannakakis, D. Grigoriadis, K. Giannakaki, O. Simantiraki, A. Roniotis, dan M. Tsiknakis, "Review on psychological stress detection using biosignals," *IEEE Transactions on Affective Computing*, vol. 13, no. 1, hlm. 440–460, 2022, doi: 10.1109/TAFFC.2019.2927337.',
  koldijk: 'S. Koldijk, M. A. Neerincx, dan W. Kraaij, "Detecting work stress in offices by combining unobtrusive sensors," *IEEE Transactions on Affective Computing*, vol. 9, no. 2, hlm. 227–239, 2018.',
  schmidt: 'P. Schmidt, A. Reiss, R. Duerichen, C. Marberger, dan K. Van Laerhoven, "Introducing WESAD, a multimodal dataset for wearable stress and affect detection," dalam *Proc. 20th ACM International Conference on Multimodal Interaction (ICMI)*, 2018, hlm. 400–408.',
  cavoukian: 'A. Cavoukian, *Privacy by Design: The 7 Foundational Principles*. Toronto: Information and Privacy Commissioner of Ontario, 2009.',
  soukupova: 'T. Soukupová dan J. Čech, "Real-time eye blink detection using facial landmarks," dalam *21st Computer Vision Winter Workshop (CVWW)*, Rimske Toplice, 2016.',
  dinges: 'D. F. Dinges dan R. Grace, "PERCLOS: A valid psychophysiological measure of alertness as assessed by psychomotor vigilance," Federal Highway Administration, Tech. Brief FHWA-MCRT-98-006, 1998.',
  maior: 'C. B. S. Maior, M. J. das C. Moura, J. M. M. Santana, dan I. D. Lins, "Real-time classification for autonomous drowsiness detection using eye aspect ratio," *Expert Systems with Applications*, vol. 158, 113505, 2020, doi: 10.1016/j.eswa.2020.113505.',
  reddy: 'B. Reddy, Y.-H. Kim, S. Yun, C. Seo, dan J. Jang, "Real-time driver drowsiness detection for embedded system using model compression of deep neural networks," dalam *Proc. IEEE Conference on Computer Vision and Pattern Recognition Workshops (CVPRW)*, 2017.',
  dua: 'M. Dua, Shakshi, R. Singla, S. Raj, dan A. Jangra, "Deep CNN models-based ensemble approach to driver drowsiness detection," *Neural Computing and Applications*, vol. 33, no. 8, hlm. 3155–3168, 2021.',
  redmon: 'J. Redmon, S. Divvala, R. Girshick, dan A. Farhadi, "You only look once: unified, real-time object detection," dalam *Proc. IEEE Conference on Computer Vision and Pattern Recognition (CVPR)*, 2016, hlm. 779–788.',
  terven: 'J. Terven, D.-M. Córdova-Esparza, dan J.-A. Romero-González, "A comprehensive review of YOLO architectures in computer vision: from YOLOv1 to YOLOv8 and YOLO-NAS," *Machine Learning and Knowledge Extraction*, vol. 5, no. 4, hlm. 1680–1716, 2023, doi: 10.3390/make5040083.',
  jocher: 'G. Jocher, A. Chaurasia, dan J. Qiu, *Ultralytics YOLOv8*, versi 8.0.0, 2023. [Daring]. Tersedia: https://github.com/ultralytics/ultralytics',
  lin: 'T.-Y. Lin dkk., "Microsoft COCO: common objects in context," dalam *Proc. European Conference on Computer Vision (ECCV)*, 2014, hlm. 740–755.',
  lugaresi: 'C. Lugaresi dkk., "MediaPipe: a framework for building perception pipelines," arXiv:1906.08172, 2019.',
  kartynnik: 'Y. Kartynnik, A. Ablavatski, I. Grishchenko, dan M. Grundmann, "Real-time facial surface geometry from monocular video on mobile GPUs," arXiv:1907.06724, 2019.',
  weng: 'C.-H. Weng, Y.-H. Lai, dan S.-H. Lai, "Driver drowsiness detection via a hierarchical temporal deep belief network," dalam *Asian Conference on Computer Vision (ACCV) Workshops*, 2016, hlm. 117–133.',
  ghoddoosian: 'R. Ghoddoosian, M. Galib, dan V. Athitsos, "A realistic dataset and baseline temporal model for early drowsiness detection," dalam *Proc. IEEE/CVF Conference on Computer Vision and Pattern Recognition Workshops (CVPRW)*, 2019.',
  abtahi: 'S. Abtahi, M. Omidyeganeh, S. Shirmohammadi, dan B. Hariri, "YawDD: a yawning detection dataset," dalam *Proc. 5th ACM Multimedia Systems Conference (MMSys)*, 2014, hlm. 24–28, doi: 10.1145/2557642.2563678.',
  ekman: 'P. Ekman dan W. V. Friesen, *Facial Action Coding System: A Technique for the Measurement of Facial Movement*. Palo Alto, CA: Consulting Psychologists Press, 1978.',
  mavadati: 'S. M. Mavadati, M. H. Mahoor, K. Bartlett, P. Trinh, dan J. F. Cohn, "DISFA: a spontaneous facial action intensity database," *IEEE Transactions on Affective Computing*, vol. 4, no. 2, hlm. 151–160, 2013.',
  lucey: 'P. Lucey, J. F. Cohn, T. Kanade, J. Saragih, Z. Ambadar, dan I. Matthews, "The extended Cohn-Kanade dataset (CK+): a complete dataset for action unit and emotion-specified expression," dalam *Proc. IEEE CVPR Workshops*, 2010, hlm. 94–101.',
  mcnemar: 'Q. McNemar, "Note on the sampling error of the difference between correlated proportions or percentages," *Psychometrika*, vol. 12, no. 2, hlm. 153–157, 1947.',
  dietterich: 'T. G. Dietterich, "Approximate statistical tests for comparing supervised classification learning algorithms," *Neural Computation*, vol. 10, no. 7, hlm. 1895–1923, 1998.',
  brooke: 'J. Brooke, "SUS: A \'quick and dirty\' usability scale," dalam *Usability Evaluation in Industry*, P. W. Jordan, B. Thomas, B. A. Weerdmeester, dan I. L. McClelland, Ed. London: Taylor & Francis, 1996, hlm. 189–194.',
  bangor08: 'A. Bangor, P. T. Kortum, dan J. T. Miller, "An empirical evaluation of the System Usability Scale," *International Journal of Human–Computer Interaction*, vol. 24, no. 6, hlm. 574–594, 2008, doi: 10.1080/10447310802205776.',
  bangor09: 'A. Bangor, P. Kortum, dan J. Miller, "Determining what individual SUS scores mean: adding an adjective rating scale," *Journal of Usability Studies*, vol. 4, no. 3, hlm. 114–123, 2009.',
  sauro: 'J. Sauro dan J. R. Lewis, *Quantifying the User Experience: Practical Statistics for User Research*, ed. ke-2. Cambridge, MA: Morgan Kaufmann, 2016.',
  lewis18: 'J. R. Lewis, "The System Usability Scale: past, present, and future," *International Journal of Human–Computer Interaction*, vol. 34, no. 7, hlm. 577–590, 2018, doi: 10.1080/10447318.2018.1455307.',
  sharfina: 'Z. Sharfina dan H. B. Santoso, "An Indonesian adaptation of the System Usability Scale (SUS)," dalam *Proc. International Conference on Advanced Computer Science and Information Systems (ICACSIS)*, 2016, hlm. 145–148.',
  cronbach: 'L. J. Cronbach, "Coefficient alpha and the internal structure of tests," *Psychometrika*, vol. 16, no. 3, hlm. 297–334, 1951.',
  onnx: 'ONNX Runtime developers, *ONNX Runtime*, 2021. [Daring]. Tersedia: https://onnxruntime.ai',
  wilson: 'E. B. Wilson, "Probable inference, the law of succession, and statistical inference," *Journal of the American Statistical Association*, vol. 22, no. 158, hlm. 209–212, 1927.',
};
const order = [];
function citeNums(keys) {
  return keys.split(',').map(k => k.trim()).map(k => {
    if (!REF[k]) throw new Error('ref ' + k);
    if (!order.includes(k)) order.push(k);
    return order.indexOf(k) + 1;
  });
}
function cite(s) {
  return s.replace(/\{c:([^}]+)\}/g, (_, keys) => {
    const n = citeNums(keys).sort((a, b) => a - b);
    // gabungkan rentang
    const parts = []; let i = 0;
    while (i < n.length) { let j = i; while (j + 1 < n.length && n[j + 1] === n[j] + 1) j++; parts.push(j - i >= 2 ? `[${n[i]}]–[${n[j]}]` : n.slice(i, j + 1).map(x => `[${x}]`).join(', ')); i = j + 1; }
    return parts.join(', ');
  });
}

// ---------------- markup inline ----------------
function runs(text, base = {}) {
  text = cite(text);
  const out = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\^[^^]+\^|~[^~]+~)/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(new TextRun({ text: text.slice(last, m.index), ...base }));
    const t = m[0];
    if (t.startsWith('**')) out.push(new TextRun({ text: t.slice(2, -2), ...base, bold: true }));
    else if (t.startsWith('`')) out.push(new TextRun({ text: t.slice(1, -1), ...base, font: 'Courier New', size: (base.size || 24) - 2 }));
    else if (t.startsWith('^')) out.push(new TextRun({ text: t.slice(1, -1), ...base, superScript: true }));
    else if (t.startsWith('~')) out.push(new TextRun({ text: t.slice(1, -1), ...base, subScript: true }));
    else out.push(new TextRun({ text: t.slice(1, -1), ...base, italics: !base.italics }));
    last = m.index + t.length;
  }
  if (last < text.length) out.push(new TextRun({ text: text.slice(last), ...base }));
  return out;
}

const body = [];
const P = (t, o = {}) => body.push(new Paragraph({ children: runs(t), alignment: AlignmentType.JUSTIFIED, spacing: { after: 120 }, indent: { firstLine: 567 }, ...o }));
const H1 = (t) => body.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(t.toUpperCase())] }));
const H2 = (t) => body.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: runs(t) }));

let numCount = 0; const numRefs = [];
function OL(items) {
  const ref = 'num' + (++numCount); numRefs.push(ref);
  items.forEach(t => body.push(new Paragraph({ children: runs(t), numbering: { reference: ref, level: 0 }, alignment: AlignmentType.JUSTIFIED, spacing: { after: 60 } })));
}
function UL(items) {
  items.forEach(t => body.push(new Paragraph({ children: runs(t), numbering: { reference: 'bullet', level: 0 }, alignment: AlignmentType.JUSTIFIED, spacing: { after: 60 } })));
}

// penomoran global
let nTab = 0, nFig = 0, nEq = 0;
const T = () => `Tabel ${nTab + 1}`; // tabel berikutnya
const F = () => `Gambar ${nFig + 1}`;

// tabel tiga garis
const NONE = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const THICK = { style: BorderStyle.SINGLE, size: 12, color: '000000' };
const THIN = { style: BorderStyle.SINGLE, size: 4, color: '000000' };
function TABLE(caption, widths, header, rows, opts = {}) {
  nTab++;
  body.push(new Paragraph({ keepNext: true, alignment: AlignmentType.CENTER, spacing: { before: 160, after: 80, line: 240 },
    children: [new TextRun({ text: `Tabel ${nTab}. `, bold: true, size: 20 }), ...runs(caption, { size: 20 })] }));
  const sum = widths.reduce((a, b) => a + b, 0);
  const w = widths.map(x => Math.round(x / sum * TW));
  w[w.length - 1] += TW - w.reduce((a, b) => a + b, 0);
  const center = opts.center || [];
  const keepAll = rows.length <= 10; // tabel pendek tidak dipotong di pergantian halaman
  const cell = (txt, i, kind, last) => new TableCell({
    width: { size: w[i], type: WidthType.DXA },
    borders: { left: NONE, right: NONE, top: kind === 'head' ? THICK : NONE, bottom: kind === 'head' ? THIN : (last ? THICK : NONE) },
    margins: { top: 40, bottom: 40, left: 80, right: 80 }, verticalAlign: VerticalAlign.CENTER,
    children: String(txt).split('\n').map(line => new Paragraph({ spacing: { line: 240, after: 0 }, keepNext: keepAll && (!last || !!opts.note),
      alignment: center.includes(i) ? AlignmentType.CENTER : AlignmentType.LEFT,
      children: runs(line, { size: 20, ...(kind === 'head' || (opts.boldLast && last) ? { bold: true } : {}) }) })),
  });
  const trs = [new TableRow({ tableHeader: true, children: header.map((h, i) => cell(h, i, 'head', false)) })];
  rows.forEach((r, ri) => trs.push(new TableRow({ cantSplit: true, children: r.map((c, i) => cell(c, i, 'body', ri === rows.length - 1)) })));
  body.push(new Table({ width: { size: TW, type: WidthType.DXA }, columnWidths: w, alignment: AlignmentType.CENTER, rows: trs,
    borders: { top: NONE, bottom: NONE, left: NONE, right: NONE, insideHorizontal: NONE, insideVertical: NONE } }));
  body.push(new Paragraph({ spacing: { before: 40, after: 160, line: 240 }, alignment: AlignmentType.LEFT,
    children: opts.note ? runs(opts.note, { size: 18, italics: false }) : [] }));
}

function pngSize(p) { const b = fs.readFileSync(p); return [b.readUInt32BE(16), b.readUInt32BE(20)]; }
function FIG(file, caption, maxW = 560) {
  nFig++;
  const [w, h] = pngSize(file);
  const W = Math.min(maxW, 600); const H = Math.round(h * W / w);
  body.push(new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 160, after: 0, line: 240 },
    children: [new ImageRun({ type: 'png', data: fs.readFileSync(file), transformation: { width: W, height: H } })] }));
  body.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 80, after: 200, line: 240 },
    children: [new TextRun({ text: `Gambar ${nFig}. `, bold: true, size: 20 }), ...runs(caption, { size: 20 })] }));
}
function EQ(expr) {
  nEq++;
  body.push(new Paragraph({ tabStops: [{ type: TabStopType.CENTER, position: Math.round(TW / 2) }, { type: TabStopType.RIGHT, position: TW }],
    spacing: { before: 60, after: 120 }, children: [new TextRun('\t'), ...runs(expr), new TextRun(`\t(${nEq})`)] }));
  return nEq;
}

// =====================================================================
// JUDUL, PENULIS, ABSTRAK
// =====================================================================
const HL = { highlight: 'yellow' };
body.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 240, line: 276 }, children: [new TextRun({ text: 'Pemantauan Indikator Visual Kelelahan Pengguna Komputer secara Real-Time melalui Fusi YOLOv8 dan Landmark Wajah dengan Umpan Balik Virtual Buddy yang Menjaga Privasi', bold: true, size: 32 })] }));
body.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 60, line: 276 }, children: [
  new TextRun({ text: '[Nama Penulis 1]', size: 24, ...HL }), new TextRun({ text: '1', superScript: true, size: 24 }), new TextRun({ text: ', ', size: 24 }),
  new TextRun({ text: '[Nama Penulis 2]', size: 24, ...HL }), new TextRun({ text: '1', superScript: true, size: 24 }), new TextRun({ text: ', ', size: 24 }),
  new TextRun({ text: '[Nama Penulis 3]', size: 24, ...HL }), new TextRun({ text: '1,*', superScript: true, size: 24 }) ] }));
body.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0, line: 276 }, children: [new TextRun({ text: '1', superScript: true, size: 20 }), new TextRun({ text: 'Program Studi Teknologi Informasi, Fakultas Teknik, Universitas Udayana, Bali, Indonesia', italics: true, size: 20, ...HL })] }));
body.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 360, line: 276 }, children: [new TextRun({ text: '*Penulis korespondensi: ', size: 20 }), new TextRun({ text: '[email penulis korespondensi]', size: 20, ...HL })] }));

const absPara = (label, text) => new Paragraph({ alignment: AlignmentType.JUSTIFIED, indent: { left: 567, right: 567 }, spacing: { after: 120, line: 240 }, children: [new TextRun({ text: label, bold: true, size: 22 }), ...runs(text, { size: 22 })] });
body.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 120, line: 240 }, children: [new TextRun({ text: 'Abstrak', bold: true, size: 22 })] }));
body.push(absPara('', `Penggunaan komputer dalam waktu lama memunculkan tanda kelelahan yang dapat diamati secara visual, seperti mata terpejam lebih lama, frekuensi kedip abnormal, dan menguap. Sebagian besar penelitian deteksi kantuk berbasis visi komputer berfokus pada pengemudi, sedangkan sistem untuk pekerja komputer umumnya bergantung pada sensor tambahan atau pemrosesan di server. Penelitian ini mengusulkan Stress Buddy, sistem yang memantau indikator visual kelelahan melalui *webcam* dan berjalan sepenuhnya di perangkat pengguna tanpa menyimpan frame video. Sistem memadukan detektor YOLOv8n tiga kelas, *landmark* wajah MediaPipe, dan YOLOv8n-pose; lima indikator digabung menjadi skor 0–100 yang distabilkan dengan *exponential moving average* dan *hysteresis*, lalu disampaikan melalui karakter *Virtual Buddy* dengan pengendali frekuensi saran. Terhadap label hasil pra-anotasi otomatis, detektor mencapai mAP50 0,956 pada subjek uji yang tidak dilatih, dan akurasi keputusan mata per frame meningkat dari 0,832 menjadi 0,877 dibandingkan model awal (uji McNemar p < 0,001). Sistem berjalan pada 10,8–11,1 FPS dengan latensi umpan balik rata-rata 0,75 detik. Logika analisis juga dipindahkan ke versi web yang terbukti setara dengan versi Python, lalu dicoba oleh ${U.n_isian} responden. Setelah dua isian anggota tim dikeluarkan, ${U.n_analisis} isian dianalisis; skor *System Usability Scale* mencapai ${n(S.mean)} (IK 95% ${n(S.ci95[0])}–${n(S.ci95[1])}), di atas acuan 68 tetapi belum signifikan; ${B.gangguan.tidak_setuju_pct}% responden menilai Buddy tidak mengganggu, dan skor rata-rata sesi berkorelasi dengan rasa lelah yang dilaporkan (ρ = ${n(K['skor_rata~lelah_sebelum'].rho, 2)}). Namun, hanya ${B.kesesuaian_level.setuju_pct}% responden merasa level yang ditampilkan sesuai dengan perasaannya. Hasil ini menunjukkan bahwa pemantauan kelelahan berbasis *webcam* yang menjaga privasi dapat berjalan *real-time* dan diterima pengguna, meskipun validasi skor dalam pemakaian jangka panjang masih diperlukan.`));
body.push(new Paragraph({ alignment: AlignmentType.JUSTIFIED, indent: { left: 567, right: 567 }, spacing: { after: 240, line: 240 }, children: [new TextRun({ text: 'Kata kunci: ', bold: true, size: 22 }), new TextRun({ text: 'deteksi kelelahan; YOLOv8; MediaPipe; System Usability Scale; privacy by design; kesejahteraan digital', italics: true, size: 22 })] }));
body.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 120, after: 160, line: 260 }, indent: { left: 567, right: 567 }, children: [new TextRun({ text: 'Real-Time Monitoring of Visual Fatigue Indicators in Computer Users through YOLOv8 and Facial Landmark Fusion with Privacy-Preserving Virtual Buddy Feedback', bold: true, italics: true, size: 24 })] }));
body.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 120, line: 240 }, children: [new TextRun({ text: 'Abstract', bold: true, italics: true, size: 22 })] }));
body.push(new Paragraph({ alignment: AlignmentType.JUSTIFIED, indent: { left: 567, right: 567 }, spacing: { after: 120, line: 240 }, children: [new TextRun({ text: `Prolonged computer use produces visually observable signs of fatigue, such as longer eye closures, abnormal blink rates, and yawning. Most vision-based drowsiness studies target drivers, while systems for computer workers usually rely on extra sensors or server-side processing. This study proposes Stress Buddy, a system that monitors visual fatigue indicators through a webcam and runs entirely on the user's device without storing video frames. It combines a three-class YOLOv8n detector, MediaPipe facial landmarks, and YOLOv8n-pose; five indicators are merged into a 0–100 score stabilised with an exponential moving average and hysteresis, and feedback is delivered by a Virtual Buddy character with rate-limited advice. Against automatically pre-annotated labels, the detector reached an mAP50 of 0.956 on an unseen subject, and per-frame eye-state accuracy rose from 0.832 to 0.877 compared with the initial model (McNemar p < 0.001). The system runs at 10.8–11.1 FPS with a mean feedback latency of 0.75 s. The analysis logic was also ported to a web version shown to be equivalent to the Python version, which ${U.n_isian} participants then tried. After excluding two team members, ${U.n_analisis} responses were analysed; the System Usability Scale score was ${S.mean.toFixed(1)} (95% CI ${S.ci95[0].toFixed(1)}–${S.ci95[1].toFixed(1)}), above the benchmark of 68 but not significantly; ${B.gangguan.tidak_setuju_pct}% of participants found the Buddy not disruptive, and the mean session score correlated with self-reported fatigue (ρ = ${K['skor_rata~lelah_sebelum'].rho.toFixed(2)}). However, only ${B.kesesuaian_level.setuju_pct}% felt that the displayed level matched how they felt. These results show that privacy-preserving webcam-based fatigue monitoring can run in real time and be accepted by users, although long-term validation of the score is still needed.`, italics: true, size: 22 })] }));
body.push(new Paragraph({ alignment: AlignmentType.JUSTIFIED, indent: { left: 567, right: 567 }, spacing: { after: 360, line: 240 }, children: [new TextRun({ text: 'Keywords: ', bold: true, italics: true, size: 22 }), new TextRun({ text: 'fatigue detection; YOLOv8; MediaPipe; System Usability Scale; privacy by design; digital well-being', italics: true, size: 22 })] }));

// =====================================================================
H1('1. Pendahuluan');
P('Pekerja kantor dan pelajar kini menghabiskan sebagian besar harinya di depan layar. Survei yang dirangkum Sheppard dan Wolffsohn melaporkan bahwa 65% dari lebih 10.000 orang dewasa di Amerika Serikat mengalami gejala ketegangan mata digital {c:sheppard}, dan kajian yang lebih baru mencatat prevalensi 5–65% sebelum pandemi yang kemudian meningkat selama pembelajaran jarak jauh {c:kaur}. Gejala tersebut berkaitan dengan frekuensi kedip yang menurun, mata kering, dan postur kerja yang buruk {c:rosenfield}. Bila kelelahan kerja terus menumpuk tanpa jeda yang cukup, risikonya dapat berkembang menjadi *burnout* {c:maslach}.');
P('Banyak tanda kelelahan tersebut dapat diamati secara visual. Penelitian deteksi kantuk berbasis kamera sudah matang, tetapi hampir seluruhnya berfokus pada pengemudi {c:sikander,ramzan,albadawi}. Di sisi lain, penelitian deteksi stres pada pekerja kantor banyak memakai sensor fisiologis, *wearable*, atau gabungan beberapa sensor {c:giannakakis22,koldijk,schmidt}, yang sulit diterapkan sehari-hari karena membutuhkan perangkat tambahan. Sistem yang hanya memakai *webcam* bawaan laptop menawarkan hambatan adopsi yang jauh lebih rendah, tetapi memunculkan dua persoalan lain: privasi, karena video wajah bersifat sensitif, dan cara penyampaian umpan balik, karena peringatan yang terlalu sering justru mengganggu pekerjaan.');
P('Berdasarkan celah tersebut, penelitian ini membangun Stress Buddy, sistem desktop yang memantau indikator visual kelelahan pengguna komputer secara *real-time* melalui *webcam*, dengan seluruh pemrosesan berjalan di perangkat pengguna sesuai prinsip *privacy by design* {c:cavoukian}. Kontribusi penelitian ini adalah sebagai berikut.');
OL([
  'Arsitektur pemantauan kelelahan untuk pekerja komputer yang memadukan detektor YOLOv8n tiga kelas, *landmark* wajah MediaPipe, dan YOLOv8n-pose melalui fusi keputusan mata, serta berjalan lokal tanpa menyimpan frame video.',
  'Skor kelelahan 0–100 berbasis aturan dari lima indikator yang distabilkan dengan *exponential moving average* (EMA) dan *hysteresis*, dilengkapi deteksi tren *burnout* dan evaluasi kebiasaan kerja yang dikalibrasi per pengguna.',
  'Mekanisme umpan balik melalui karakter *Virtual Buddy* dengan pengendali frekuensi saran agar sistem tidak mengganggu pekerjaan.',
  'Evaluasi kuantitatif pada subjek yang tidak dilatih, mencakup metrik deteksi, uji signifikansi McNemar antara dua versi model, analisis pengaruh kacamata, dan pengukuran performa komputasi.',
  'Uji penerimaan pengguna melalui versi web yang menjalankan logika analisis yang sama (diverifikasi dengan uji kesetaraan otomatis), memakai *System Usability Scale* (SUS), butir pengalaman, dan perbandingan skor dengan rasa lelah yang dilaporkan.',
]);
P('Bagian selanjutnya disusun sebagai berikut. Bagian 2 mengulas penelitian terkait. Bagian 3 menjelaskan metode yang diusulkan. Bagian 4 menyajikan hasil dan pembahasan, dan Bagian 5 menyimpulkan penelitian.');

// =====================================================================
H1('2. Penelitian Terkait');
H2('2.1 Deteksi Kantuk Berbasis Visual');
P('Soukupová dan Čech memperkenalkan *eye aspect ratio* (EAR) yang dihitung dari enam *landmark* mata dan menunjukkan bahwa kedipan dapat dideteksi tanpa melatih model mata khusus {c:soukupova}. PERCLOS, yaitu proporsi waktu mata tertutup dalam suatu jendela waktu, telah divalidasi sebagai ukuran kewaspadaan {c:dinges} dan menjadi indikator kantuk yang paling banyak dipakai {c:sikander,ramzan}. Maior dkk. memakai EAR dari *webcam* sebagai fitur klasifikasi kantuk secara *real-time* {c:maior}. Pendekatan berbasis pembelajaran mendalam juga berkembang, misalnya model terkompresi untuk sistem tertanam {c:reddy} dan gabungan empat CNN yang mencapai akurasi 85% {c:dua}. Seluruh studi tersebut berada pada domain pengemudi, dengan dataset seperti NTHU-DDD {c:weng}, UTA-RLDD {c:ghoddoosian}, dan YawDD {c:abtahi}.');
H2('2.2 Deteksi Stres pada Pekerja Komputer');
P('Giannakakis dkk. menunjukkan bahwa isyarat wajah semi-sadar seperti aktivitas mata, mulut, dan gerak kepala dari video dapat membedakan kondisi stres dan netral {c:giannakakis17}. Koldijk dkk. menggabungkan log komputer, ekspresi wajah, postur, dan sinyal fisiologis pada dataset SWELL-KW, dan melaporkan akurasi sekitar 90% untuk membedakan kondisi kerja netral dan penuh tekanan; postur menjadi sumber informasi terpenting, diikuti ekspresi wajah {c:koldijk}. Kajian lain menekankan sensor fisiologis dan *wearable* {c:giannakakis22,schmidt}. Temuan Koldijk dkk. mendukung pemakaian postur dan wajah sebagai sinyal, tetapi pendekatan multisensor sulit dipakai di luar laboratorium.');
P(`${T()} merangkum posisi penelitian ini terhadap studi terkait. Perbedaan utamanya terletak pada domain (pekerja komputer, bukan pengemudi), sumber data tunggal berupa *webcam* bawaan, pemrosesan yang sepenuhnya lokal, dan keluaran yang tidak berhenti pada klasifikasi tetapi berlanjut ke umpan balik yang dikendalikan frekuensinya.`);
TABLE('Perbandingan penelitian terkait dengan penelitian ini', [1.6, 1.5, 2, 2.4, 2], ['Studi', 'Domain', 'Masukan', 'Metode', 'Keluaran'], [
  ['Soukupová dan Čech {c:soukupova}', 'Kedip umum', 'Video wajah', '*Landmark* + EAR + SVM', 'Kejadian kedip'],
  ['Maior dkk. {c:maior}', 'Pengemudi', '*Webcam*', 'EAR + klasifier ML', 'Status kantuk'],
  ['Reddy dkk. {c:reddy}', 'Pengemudi', 'Kamera', 'CNN terkompresi', 'Status kantuk'],
  ['Dua dkk. {c:dua}', 'Pengemudi', 'Video RGB', 'Gabungan 4 CNN', 'Kantuk/tidak (akurasi 85%)'],
  ['Giannakakis dkk. {c:giannakakis17}', 'Stres', 'Video wajah', 'Isyarat mata, mulut, kepala + ML', 'Stres/netral'],
  ['Koldijk dkk. {c:koldijk}', 'Pekerja kantor', 'Log komputer, wajah, postur, fisiologis', 'SVM dan klasifier lain', 'Kondisi kerja (akurasi ±90%)'],
  ['**Penelitian ini**', 'Pekerja komputer', '*Webcam* bawaan', 'YOLOv8 + *landmark* + pose, skor aturan', 'Skor 0–100, level, kebiasaan, umpan balik'],
]);

// =====================================================================
H2('2.3 Pengukuran Kegunaan');
P('*System Usability Scale* (SUS) adalah kuesioner sepuluh butir dengan skala lima poin yang menghasilkan skor 0–100 {c:brooke}. SUS terbukti andal pada berbagai jenis antarmuka {c:bangor08,lewis18} dan dapat ditafsirkan melalui kata sifat seperti *OK*, *Good*, dan *Excellent* {c:bangor09} atau melalui skala nilai huruf dengan rata-rata acuan 68 {c:sauro}. Kuesioner ini telah diadaptasi ke bahasa Indonesia {c:sharfina}. Sepengetahuan penulis, studi pemantauan kelelahan berbasis kamera yang dirangkum pada Tabel 1 belum melaporkan penerimaan pengguna dengan instrumen terstandar seperti SUS.');

H1('3. Metode');
H2('3.1 Arsitektur Sistem');
P(`Arsitektur sistem ditunjukkan pada ${F()}. Sistem berjalan dalam tiga jalur eksekusi. *Thread* pengambilan citra membaca frame *webcam* 640×480 ke antrean berkapasitas dua frame yang membuang frame lama, sehingga inferensi selalu memproses frame terbaru. *Thread* inferensi menjalankan MediaPipe Face Landmarker, YOLOv8n-pose, dan detektor wajah YOLOv8n, dibatasi 12 inferensi per detik, dan menghasilkan vektor fitur numerik per frame. *Thread* utama menjalankan analisis setiap 1 detik, *Virtual Buddy*, penulisan basis data SQLite, dan antarmuka. Frame video hanya berada di memori dan tidak pernah ditulis ke disk; basis data hanya menyimpan angka dan kejadian.`);
FIG(A('docs/report_assets/architecture_bw.png'), 'Arsitektur *runtime* sistem yang diusulkan. Seluruh komponen berjalan di perangkat pengguna.');
P('Untuk menjaga ketersediaan, kamera yang terputus dicoba ulang setiap 5 detik, model dimuat ulang setelah lima galat inferensi berturut-turut, dan *thread* inferensi yang berhenti dijalankan ulang oleh *watchdog*. Bila laju turun di bawah 8 FPS, estimasi pose dijalankan setiap 2–3 frame dan deteksi wajah setiap 2 frame.');

H2('3.2 Dataset dan Anotasi');
P(`Detektor dilatih dari gabungan dataset publik NTHU-DDD {c:weng}, UTA-RLDD {c:ghoddoosian}, dan frame menguap dari YawDD {c:abtahi} yang tersedia di Roboflow dengan lisensi CC BY 4.0. Frame NTHU-DDD versi Kaggle memuat kotak berwarna yang tercetak di gambar, sehingga piksel berwarna tersebut dihapus dengan *inpainting*. Dari UTA-RLDD diambil satu frame setiap 2 detik, maksimal 150 frame per video. Karena tidak ada dataset yang menyediakan *bounding box* untuk kelas yang dibutuhkan, anotasi dibuat melalui pra-anotasi dari *landmark* MediaPipe: EAR < 0,18 menjadi mata tertutup, EAR > 0,24 menjadi mata terbuka, dan *mouth aspect ratio* (MAR) > 0,45 menjadi menguap. Satu kotak mencakup kedua mata, karena kotak satu mata pada jarak 90 cm hanya sekitar 20 piksel. Seluruh citra dikonversi menjadi *grayscale* tiga kanal, baik saat pelatihan maupun inferensi, untuk menyamakan domain NTHU-DDD yang *grayscale* dengan *webcam* berwarna.`);
P(`Data dibagi per sumber subjek sehingga tidak ada orang yang muncul di lebih dari satu *split* (${T()}). Dari 17 sumber subjek, 16 adalah satu orang dan satu (YawDD) berisi banyak orang sehingga seluruhnya ditempatkan di *split* latih. *Split* latih ditambah salinan hasil augmentasi *offline* berupa perubahan kecerahan dan kontras ±25%, *blur*, rotasi ±10°, dan *flip* horizontal.`);
TABLE('Komposisi dataset per *split*', [0.9, 3.4, 1.1, 1.3, 1.3, 1.1], ['*Split*', 'Subjek', 'Citra', 'Mata tertutup', 'Mata terbuka', 'Menguap'], [
  ['Latih', 'nthu-001, YawDD (Roboflow), 11 subjek UTA-RLDD', '7.394', '765', '6.629', '534'],
  ['Validasi', 'nthu-005, nthu-006, uta-8', '2.045', '1.060', '985', '155'],
  ['Uji', 'nthu-002', '1.232', '459', '773', '164'],
  ['Total', '17 sumber subjek', '10.671', '2.284', '8.387', '853'],
], { center: [2, 3, 4, 5], boldLast: true });
P('Kelas kerutan dahi semula direncanakan sebagai kelas keempat karena berkaitan dengan *action unit* 4 pada *Facial Action Coding System* {c:ekman}. Namun, dataset berlabel AU4 seperti DISFA {c:mavadati} dan CK+ {c:lucey} hanya tersedia melalui perjanjian penggunaan, sedangkan dataset kerutan yang terbuka berisi kerutan permanen, bukan ekspresi. Kelas ini karenanya dikeluarkan dari sistem final.');

H2('3.3 Pelatihan Detektor');
P('Detektor wajah memakai YOLOv8n {c:redmon,terven,jocher}, varian terkecil YOLOv8, yang diinisialisasi dari bobot COCO {c:lin}. Pelatihan memakai 100 *epoch*, ukuran citra 640, *batch* 16, *early stopping* dengan *patience* 20, dan *seed* 42. Augmentasi warna HSV dimatikan karena masukan sudah *grayscale*. Pelatihan model final dilakukan pada GPU NVIDIA RTX 3050 selama 156,5 menit dengan *epoch* terbaik ke-35. Sebagai pembanding, model awal (v1) dilatih dengan konfigurasi yang sama dari dua subjek NTHU-DDD (4.067 citra) dan mencapai *epoch* terbaik ke-10.');

H2('3.4 Ekstraksi Fitur dan Fusi Keputusan Mata');
P('Untuk enam *landmark* mata p~1~–p~6~ dari MediaPipe Face Landmarker {c:lugaresi,kartynnik}, EAR dihitung sebagai berikut {c:soukupova}:');
const eqEAR = EQ('EAR = ( ‖p~2~ − p~6~‖ + ‖p~3~ − p~5~‖ ) / ( 2 ‖p~1~ − p~4~‖ )');
P(`Mata dianggap tertutup oleh *landmark* bila EAR berada di bawah ambang hasil kalibrasi (bawaan 0,21). Bila detektor YOLO aktif, keputusan akhir merupakan fusi kedua sumber:`);
const eqFus = EQ('s~mata~ = 0,6 · s~EAR~ + 0,4 · c~YOLO~ ,   mata tertutup ⇔ s~mata~ ≥ 0,5');
P(`dengan s~EAR~ ∈ {0, 1} keputusan biner dari EAR dan c~YOLO~ *confidence* kelas mata tertutup. Kedipan dihitung bila mata tertutup minimal 80 ms, dan penutupan ≥ 400 ms dicatat sebagai *microsleep*. Menguap diambil dari kelas menguap YOLO, atau dari MAR > 0,45 bila model tidak tersedia, dengan durasi minimal 1 detik dan jeda *debounce* 10 detik agar bicara tidak terhitung. Dari YOLOv8n-pose diperoleh kejadian tangan ke dahi (pergelangan tangan berjarak < 0,45 × ukuran wajah selama ≥ 5 frame), indeks postur, rasio ukuran wajah sebagai proksi jarak ke layar, dan posisi hidung untuk gerak kepala.`);

H2('3.5 Skor Kelelahan');
P(`Fitur dikumpulkan dalam jendela geser 60 detik. Setiap detik, lima indikator x~i~ dinormalisasi ke rentang [0, 1] lalu digabung dengan bobot w~i~ (${T()}), kemudian dihaluskan dengan EMA:`);
const eqRaw = EQ('S~mentah~ = 100 · Σ~i~ w~i~ · min( max( x~i~ / n~i~ , 0 ), 1 )');
const eqEma = EQ('S~t~ = α · S~mentah~ + (1 − α) · S~t−1~ ,   α = 0,3');
TABLE('Indikator, bobot, dan pembagi normalisasi skor kelelahan', [1.8, 4.4, 1, 1.2], ['Indikator', 'Definisi x~i~', 'Bobot w~i~', 'Pembagi n~i~'], [
  ['PERCLOS', 'Proporsi waktu mata tertutup dalam jendela', '0,35', '0,30'],
  ['Menguap', 'Jumlah episode menguap dalam jendela', '0,25', '3'],
  ['Tangan ke dahi', 'Jumlah kejadian tangan ke dahi', '0,20', '4'],
  ['Kedip abnormal', 'Jarak laju kedip di luar rentang 15–20 kedip/menit', '0,15', '15'],
  ['Gerak kepala', 'Simpangan posisi hidung ternormalisasi', '0,05', '0,05'],
], { center: [2, 3] });
P(`Bobot ditetapkan secara heuristik dengan memberi PERCLOS bobot terbesar karena validitasnya paling kuat {c:dinges,sikander}. Skor dipetakan ke tiga level: rendah (< 35), sedang (35–65), dan tinggi (> 65). Untuk mencegah perpindahan level yang berulang, diterapkan *hysteresis*: naik level mensyaratkan skor di atas ambang selama 20 detik, sedangkan turun level mensyaratkan skor di bawah ambang dikurangi 5 selama 30 detik. Skor tidak dihitung sebelum jendela berisi 20 detik data atau ketika pengguna tidak terlihat.`);
P('Di atas skor sesaat, sistem menghitung tren *burnout* dengan regresi linier atas rata-rata bergerak 30 menit dalam 4 jam terakhir; risiko ditandai bila kemiringan ≥ 0,5 poin/jam, rata-rata ≥ 55, dan kondisi bertahan ≥ 120 menit. Evaluasi kebiasaan berjalan terpisah dan menghasilkan kejadian seperti kerja 50 menit tanpa jeda, postur membungkuk 3 menit, wajah terlalu dekat 2 menit, dan laju kedip < 8/menit selama 3 menit. Ambang postur dan jarak dihitung relatif terhadap *baseline* dari kalibrasi personal 20 detik yang dijalankan saat pertama kali aplikasi dipakai.');

H2('3.6 Virtual Buddy dan Pengendalian Umpan Balik');
P(`Umpan balik disampaikan melalui karakter kucing yang duduk di tepi bawah layar dengan dua belas ekspresi (${F()}), dimodelkan sebagai *state machine* yang dipicu oleh level skor, kejadian kebiasaan, dan kehadiran pengguna. Untuk mencegah gangguan, saran dibatasi dengan *cooldown* 15 menit per jenis saran, *cooldown* global 3 menit, dan maksimal 8 saran per jam. Pengguna dapat menunda atau membisukan saran, dan saran ditahan saat aplikasi lain berjalan *fullscreen*. Saran dapat dilanjutkan menjadi aktivitas berwaktu, misalnya istirahat mata 20 detik sesuai aturan 20-20-20 {c:kaur} atau peregangan 1 menit. Ringkasan harian, termasuk *health score* 0–100, disajikan melalui *dashboard*.`);
FIG(A('docs/report_assets/buddy_expressions.png'), 'Dua belas ekspresi *Virtual Buddy* yang dipetakan dari *state* sistem.', 400);

H2('3.7 Protokol Evaluasi');
P('Detektor dievaluasi pada subjek uji nthu-002 dengan *precision*, *recall*, mAP50, dan mAP50-95 sesuai definisi COCO {c:lin}. Karena aplikasi memutuskan status mata per frame, kedua versi model juga dibandingkan pada tingkat frame menggunakan aturan aplikasi: mata dinyatakan tertutup bila kelas mata dengan *confidence* tertinggi adalah mata tertutup dengan *confidence* ≥ 0,5. Frame tanpa deteksi mata dihitung sebagai salah. Perbandingan dilakukan pada 1.510 frame dari dua subjek yang tidak dipakai dalam pembaruan bobot kedua model (nthu-002 dan nthu-006), dengan masukan *grayscale* dan ukuran 640 pada Apple MPS.');
P('Perbedaan akurasi berpasangan diuji dengan uji McNemar dengan koreksi kontinuitas {c:mcnemar}, yang direkomendasikan untuk membandingkan dua klasifier pada data uji yang sama {c:dietterich}:');
const eqMc = EQ('χ² = ( |b − c| − 1 )² / ( b + c )');
P('dengan b jumlah frame yang benar hanya pada model v1 dan c jumlah frame yang benar hanya pada model final. Interval kepercayaan 95% untuk akurasi dihitung dengan metode skor Wilson {c:wilson}. Analisis subkelompok membandingkan frame dengan dan tanpa kacamata berdasarkan metadata NTHU-DDD. Performa komputasi diukur pada Mac Apple M4 dengan 736 frame 640×480 selama 30 detik, mencakup FPS, latensi inferensi, pemakaian CPU per proses (100% = satu inti penuh), memori, dan latensi dari kejadian hingga umpan balik.');

H2('3.8 Versi Web dan Uji Kesetaraan');
P('Agar penerimaan pengguna dapat diukur tanpa meminta responden memasang Python, sistem dibuatkan versi web yang dibuka dari satu tautan. Detektor final dan YOLOv8n-pose diekspor ke format ONNX dan dijalankan dengan ONNX Runtime Web {c:onnx} memakai WebGPU, atau WebAssembly bila WebGPU tidak tersedia, bersama MediaPipe Face Landmarker versi web. Aturan analisis (fusi mata, jendela geser, skor, EMA, *hysteresis*, kalibrasi, kebiasaan, *state machine* Buddy, dan pengendali saran) ditulis ulang baris per baris ke JavaScript, dengan seluruh parameter dibangkitkan otomatis dari berkas konfigurasi yang sama. Video tetap diproses di browser; yang dikirim ke Google Sheets hanya jawaban kuesioner dan ringkasan angka sesi. Berbeda dengan versi desktop, laju inferensi web tidak dibatasi 12 FPS, model pose memakai ukuran 320 dan dijalankan setiap dua frame, dan fitur *Quest* serta *dashboard* tidak disertakan.');
P('Kesetaraan kedua implementasi diuji otomatis dengan rekaman fitur sintetis 10 menit pada 12 FPS yang melewati kondisi normal, mengantuk, menguap dan tangan ke dahi yang bertumpuk, pergi, dan kembali. Rekaman yang sama diputar ke versi Python dan JavaScript (Node.js), lalu statistik jendela, skor, dan level dibandingkan setiap detik pada dua mode: *landmark* saja dan fusi *landmark* + YOLO.');

H2('3.9 Protokol Uji Pengguna');
P(`Uji pengguna dirancang sebagai studi satu sesi tanpa kelompok kontrol yang dilakukan jarak jauh pada 13–14 Desember 2026. Tautan dibagikan kepada mahasiswa dan pekerja, dan responden mencoba di perangkat masing-masing tanpa pendamping. Halaman uji terdiri atas empat langkah: (1) persetujuan dan data diri, termasuk rasa lelah saat itu pada skala 1 (segar) sampai 5 (lelah); (2) kalibrasi 20 detik yang dapat dilewati; (3) coba bebas tanpa durasi minimal, dengan ajakan opsional untuk memejamkan mata agak lama, menguap, dan menempelkan tangan ke dahi; dan (4) kuesioner satu pertanyaan per layar yang berisi sepuluh butir SUS berbahasa Indonesia, delapan butir pengalaman pada skala setuju 1–5, rasa lelah setelah mencoba, dan komentar bebas.`);
P('Isian dikeluarkan bila kesepuluh butir SUS dijawab sama (*straight-lining*) atau durasi mencoba kurang dari 20 detik, karena skor baru dihitung setelah jendela berisi 20 detik data. Skor SUS dilaporkan dengan interval kepercayaan 95% berbasis distribusi t dan dibandingkan dengan nilai 68 memakai uji t satu sampel. Konsistensi internal diukur dengan Cronbach α {c:cronbach}. Perubahan rasa lelah diuji dengan uji peringkat bertanda Wilcoxon, keterkaitan antarvariabel dengan korelasi Spearman, dan perbedaan laptop dengan HP dengan uji Mann-Whitney, pada taraf signifikansi 0,05.');

// =====================================================================
H1('4. Hasil dan Pembahasan');
H2('4.1 Kinerja Detektor');
P(`${T()} menunjukkan kinerja detektor final pada subjek uji. Ketiga kelas melampaui target mAP50 ≥ 0,80, dengan mAP50 keseluruhan 0,956 dan mAP50-95 0,835. Kelas menguap paling mudah dikenali (mAP50 0,987), sedangkan mata tertutup paling sulit (0,929). Waktu inferensi pada GPU adalah 3,8 ms per citra.`);
TABLE('Kinerja detektor final pada subjek uji nthu-002 (label hasil pra-anotasi)', [2.4, 1.3, 1.3, 1.2, 1.2, 1.3], ['Kelas', 'Instans', '*Precision*', '*Recall*', 'mAP50', 'mAP50-95'], [
  ['Mata tertutup', '459', '0,868', '0,842', '0,929', '0,790'],
  ['Mata terbuka', '773', '0,864', '0,978', '0,953', '0,853'],
  ['Menguap', '164', '0,957', '0,933', '0,987', '0,863'],
  ['Semua kelas', '1.396', '0,896', '0,918', '0,956', '0,835'],
], { center: [1, 2, 3, 4, 5], boldLast: true });
P(`*Confusion matrix* pada ${F()} menunjukkan bahwa 95% kotak mata terbuka dan seluruh kotak menguap terklasifikasi benar, sedangkan 19% kotak mata tertutup terbaca sebagai mata terbuka. Kesalahan ini wajar karena kelopak yang setengah terpejam secara visual berada di antara kedua kelas. Dalam aplikasi, kesalahan tersebut diredam oleh fusi pada Persamaan (${eqFus}), karena keputusan EAR tetap berkontribusi 60%.`);
FIG(A('docs/eval/confusion_matrix_normalized.png'), '*Confusion matrix* ternormalisasi detektor final pada subjek uji. Baris dan kolom kerutan_dahi kosong karena kelas tersebut tidak memiliki data.', 380);

H2('4.2 Perbandingan Model Awal dan Model Final');
P(`Model final dilatih dari 13 sumber subjek, sedangkan model v1 hanya dari 2 subjek. ${T()} membandingkan keduanya pada tingkat frame. Akurasi meningkat dari 0,832 (IK 95%: 0,813–0,850) menjadi 0,877 (IK 95%: 0,859–0,892). Dari frame yang hasilnya berbeda, 113 frame hanya benar pada model final dan 46 frame hanya benar pada model v1, sehingga uji McNemar menghasilkan χ² = 27,40 (p = 1,7 × 10⁻⁷). Peningkatan ini signifikan pada kedua subjek secara terpisah (nthu-002: p = 6,6 × 10⁻⁵; nthu-006: p = 1,9 × 10⁻⁴). Perbandingan pada nthu-002 paling konservatif, karena subjek ini dipakai model v1 untuk memilih *epoch* terbaik sehingga justru menguntungkan v1.`);
TABLE('Keputusan status mata per frame pada 1.510 frame dua subjek uji (kelas positif: mata tertutup)', [1.2, 2.2, 1.3, 1.3, 1.4, 1.2, 1.4], ['Model', 'Akurasi (IK 95%)', '*Recall*', '*Precision*', 'Spesifisitas', 'F1', 'Akurasi seimbang'], [
  ['v1', '0,832 (0,813–0,850)', '0,879', '0,719', '0,806', '0,791', '0,843'],
  ['Final', '0,877 (0,859–0,892)', '0,816', '0,838', '0,911', '0,827', '0,864'],
], { center: [1, 2, 3, 4, 5, 6], note: 'IK: interval kepercayaan (Wilson). Uji McNemar v1 vs final: b = 46, c = 113, χ² = 27,40, p < 0,001.' });
P('Pola kesalahannya bergeser. Model v1 sering menganggap mata terbuka sebagai tertutup (spesifisitas 0,806), terutama pada pengguna berkacamata, sehingga berisiko memberi peringatan palsu. Model final menurunkan kesalahan ini secara tajam (spesifisitas 0,911, *precision* 0,838), dengan konsekuensi *recall* mata tertutup turun dari 0,879 menjadi 0,816. Untuk aplikasi pemantauan yang harus tidak mengganggu, pertukaran ini menguntungkan: peringatan palsu lebih merusak kepercayaan pengguna, sementara penutupan mata yang lama tetap tertangkap oleh komponen EAR pada fusi. Temuan bahwa keragaman subjek lebih berpengaruh daripada lama pelatihan sejalan dengan kajian deteksi kantuk yang menyoroti variasi antarindividu {c:ramzan,albadawi}.');

H2('4.3 Pengaruh Kacamata');
P(`${F()} memperlihatkan akurasi per subkelompok. Kacamata menurunkan akurasi model final dari 0,933 menjadi 0,838, atau turun 9,5 poin persentase, akibat pantulan lensa dan bingkai yang menutupi kelopak mata. Model final tetap lebih baik daripada v1 pada kedua kondisi (berkacamata: p = 4,1 × 10⁻⁴; tanpa kacamata: p = 1,2 × 10⁻⁴). Subjek nthu-006, yang seluruh rekamannya berkacamata, memiliki akurasi terendah (0,813), yang menegaskan kacamata sebagai sumber kesalahan utama.`);
FIG(A('docs/report_assets/eye_acc_subgroup.png'), 'Akurasi keputusan mata per frame menurut subkelompok. Garis galat menunjukkan interval kepercayaan 95% (Wilson).');

H2('4.4 Perilaku Skor Kelelahan');
P(`Logika skor diuji dengan memutar ulang rekaman fitur numerik dari skenario sintetis berurutan: normal, mengantuk, menguap, tangan ke dahi, lelah, meninggalkan kursi, dan kembali (${F()}). Skor tetap rendah pada kondisi normal, naik bertahap ke zona sedang ketika indikator kantuk muncul, dan masuk zona tinggi ketika beberapa indikator muncul bersamaan. Saat pengguna pergi, skor berhenti dihitung, lalu turun secara halus setelah pengguna kembali. Kurva yang mulus tanpa lonjakan menunjukkan bahwa EMA dan *hysteresis* bekerja sesuai rancangan. Perilaku ini juga diperiksa oleh 216 uji otomatis yang mencakup skenario pejam lama, menguap, bicara, tangan ke dahi, postur, jarak ke layar, kehadiran, dan kamera terputus, dan seluruhnya lulus.`);
FIG(A('docs/report_assets/score_timeline.png'), 'Linimasa skor kelelahan (EMA) dari skenario sintetis. Latar hijau, krem, dan merah menandai level rendah, sedang, dan tinggi.');

H2('4.5 Performa Komputasi');
P(`${T()} dan ${'Gambar ' + (nFig + 1)} menunjukkan performa *pipeline* lengkap. Target ≥ 10 FPS terpenuhi pada semua konfigurasi. Dengan detektor final aktif, pemakaian CPU pada akselerator Apple MPS adalah 36%, di bawah target 40%. Pada mode CPU saja, pemakaian naik menjadi 152% karena detektor wajah ikut berjalan; untuk perangkat tanpa akselerator disediakan mode hemat yang menjarangkan inferensi pose dan deteksi. Latensi rata-rata dari kejadian hingga umpan balik adalah 0,75 detik, sedangkan kasus terburuknya 1,27 detik karena analisis berjalan per detik. Uji ketahanan 10 menit menunjukkan memori stabil sekitar 600 MB tanpa galat.`);
TABLE('Performa *pipeline* pada Mac Apple M4 (inferensi dibatasi 12 FPS)', [2.1, 0.9, 0.8, 1.5, 0.9, 1, 1.9], ['Konfigurasi', 'Device', 'FPS', 'Latensi p50/p95 (ms)', 'CPU (%)', 'RAM (MB)', 'Kejadian→umpan balik rata-rata/maks (ms)'], [
  ['Tanpa detektor wajah', 'CPU', '10,9', '27/38', '63', '329', '727/1.238'],
  ['Tanpa detektor wajah', 'MPS', '10,7', '38/47', '24', '441', '738/1.247'],
  ['Detektor final aktif', 'CPU', '11,1', '62/65', '152', '526', '762/1.265'],
  ['Detektor final aktif', 'MPS', '10,8', '47/69', '36', '674', '747/1.269'],
], { center: [1, 2, 3, 4, 5, 6] });
FIG(A('docs/report_assets/performance_target.png'), 'FPS dan pemakaian CPU terhadap target. Garis putus-putus menandai target.');
P('Pembatasan laju inferensi terbukti penting. Tanpa batas, mode CPU mencapai 15,2 FPS tetapi memakai 182% CPU, padahal analisis hanya membutuhkan pembaruan per detik. Pembatasan pada 12 FPS memberi laju yang cukup untuk mendeteksi kedipan minimal 80 ms sekaligus menjaga beban perangkat.');

H2('4.6 Implementasi Antarmuka');
P(`${F()} menunjukkan *dashboard* yang merangkum kondisi harian pengguna: kesimpulan hari itu bersama ekspresi Buddy, *health score*, durasi kerja, stres puncak, jumlah istirahat, saran yang diikuti, tren skor per jam, dan perbandingan tujuh hari. Seluruh data berasal dari basis data lokal dan dapat diekspor ke CSV atau dihapus sepenuhnya oleh pengguna.`);
FIG(A('docs/report_assets/dashboard_demo.png'), 'Tampilan *dashboard* ringkasan harian (diisi data demonstrasi tujuh hari).', 520);

H2('4.7 Kesetaraan Versi Web');
P('Pada kedua mode deteksi, 599 detik hasil dibandingkan. PERCLOS, laju kedip, gerak kepala, jumlah menguap, dan jumlah tangan ke dahi identik, level sama pada seluruh 599 detik, dan selisih skor maksimum 0,005 yang hanya berasal dari pembulatan dua desimal pada versi Python. Skenario uji melewati ketiga level. Dengan demikian, hasil uji pengguna mencerminkan logika analisis aplikasi desktop, meskipun tidak mencakup antarmuka desktopnya.');

H2('4.8 Penerimaan Pengguna');
const D = U.demografi;
P(`Dari ${U.n_isian} isian, dua dari anggota tim pengembang dikeluarkan karena bukan responden independen, sehingga ${U.n_analisis} isian dianalisis. Responden terdiri atas ${D.status.Mahasiswa} mahasiswa dan ${D.status.Pekerja} pekerja (${D.jenis_kelamin['Laki-laki']} laki-laki, ${D.jenis_kelamin.Perempuan} perempuan) berusia ${U.usia.min}–${U.usia.max} tahun, dengan ${D.kacamata.Ya} orang berkacamata. Sebanyak ${U.n_laptop} responden mencoba dari laptop dan ${U.n_hp} dari HP. Median durasi mencoba adalah ${U.durasi_demo.median} detik. Kalibrasi berhasil pada ${U.kalibrasi_ok.ya} responden; dua kegagalan sama-sama berasal dari responden berkacamata.`);
P(`${T()} dan ${F()} merangkum skor SUS. Rata-rata ${n(S.mean)} (SD ${n(S.sd)}) masuk nilai ${S.grade} pada skala Sauro dan Lewis {c:sauro} dan berada di antara kata sifat *Good* dan *Excellent* {c:bangor09}, serta di atas acuan 68 meskipun belum signifikan (t = ${n(S.uji_t_vs_68.t, 2)}, ${pv(S.uji_t_vs_68.p)}). Konsistensi internal tinggi (α = ${n(S.alpha, 2)}). Bila isian anggota tim ikut dihitung, rata-rata menjadi ${n(U.sus_semua.mean)}; mengeluarkan jawaban *straight-lining* memberi ${n(U.sensitivitas.tanpa_straight_lining.mean)} dan mengeluarkan isian yang mencoba kurang dari 20 detik memberi ${n(U.sensitivitas.tanpa_mencoba_singkat.mean)}. Skor di laptop lebih tinggi daripada di HP, tetapi perbedaannya tidak signifikan (Mann-Whitney ${pv(U.sus_laptop_vs_hp_p)}).`);
const sg = (lab, x) => [lab, String(x.n), n(x.mean), n(x.sd), n(x.median), `${n(x.ci95[0])}–${n(x.ci95[1])}`];
TABLE('Skor SUS responden', [2.2, 0.8, 1.3, 1, 1.1, 1.6], ['Kelompok', 'n', 'Rata-rata', 'SD', 'Median', 'IK 95%'], [
  sg('Dianalisis', S), sg('Semua isian', U.sus_semua), sg('Laptop', U.sus_laptop), sg('HP', U.sus_hp),
], { center: [1, 2, 3, 4, 5] });
FIG(A('docs/report_assets/uji_sus.png'), `Sebaran skor SUS (n = ${S.n}) terhadap skala nilai huruf dan rata-rata acuan 68.`, 470);
const o8 = ['kelucuan', 'kejelasan_saran', 'respons_deteksi', 'rasa_aman_privasi', 'ingin_memakai_lagi', 'kepercayaan_saran', 'kesesuaian_level', 'gangguan'];
P(`${T()} menunjukkan butir pengalaman. Penilaian tertinggi diberikan pada karakter Buddy yang menyenangkan (${n(B.kelucuan.mean, 2)}) dan kejelasan saran (${n(B.kejelasan_saran.mean, 2)}), sedangkan butir gangguan, yang merupakan pernyataan negatif, rendah (${n(B.gangguan.mean, 2)}). Penilaian terendah ada pada kesesuaian level dengan perasaan responden (${n(B.kesesuaian_level.mean, 2)}; ${B.kesesuaian_level.setuju_pct}% setuju).`);
TABLE(`Butir pengalaman dengan Buddy (skala 1–5, n = ${U.n_analisis})`, [4.6, 1.1, 0.8, 1.2, 1.3], ['Butir', 'Rata-rata', 'SD', 'Setuju (%)', 'Tidak setuju (%)'],
  o8.map((k) => [B[k].teks, n(B[k].mean, 2), n(B[k].sd, 2), String(B[k].setuju_pct), String(B[k].tidak_setuju_pct)]), { center: [1, 2, 3, 4] });
P(`Versi web berjalan rata-rata ${n(U.fps_laptop.mean)} FPS di laptop (${U.n_laptop - U.fps_di_bawah_10.laptop} dari ${U.n_laptop} laptop ≥ 10 FPS) dan ${n(U.fps_hp.mean)} FPS di HP (seluruhnya di bawah 10 FPS). Pejam lama terdeteksi pada ${U.deteksi.pejam.semua} responden, menguap pada ${U.deteksi.menguap.semua}, dan tangan di dahi pada ${U.deteksi.dahi.semua}; gerakan terakhir jarang terdeteksi di HP karena kamera umumnya hanya menangkap wajah.`);
P(`Rasa lelah turun dari ${n(U.lelah_sebelum.mean, 2)} sebelum mencoba menjadi ${n(U.lelah_sesudah.mean, 2)} sesudahnya (Wilcoxon ${pv(U.lelah_wilcoxon.p)}). Skor rata-rata sesi berkorelasi dengan rasa lelah sebelum mencoba (ρ = ${n(K['skor_rata~lelah_sebelum'].rho, 2)}, ${pv(K['skor_rata~lelah_sebelum'].p)}; ${F()}), terutama melalui PERCLOS (ρ = ${n(K['perclos_rata~lelah_sebelum'].rho, 2)}), tetapi tidak berkorelasi dengan butir kesesuaian level (ρ = ${n(K['skor_rata~kesesuaian_level'].rho, 2)}, ${pv(K['skor_rata~kesesuaian_level'].p)}).`);
FIG(A('docs/report_assets/uji_skor_lelah.png'), 'Skor rata-rata sesi terhadap rasa lelah yang dilaporkan sebelum mencoba.', 470);

H2('4.9 Pembahasan');
P('Dibandingkan studi deteksi kantuk pengemudi {c:maior,reddy,dua}, sistem ini tidak bertujuan mengklasifikasikan kantuk secara biner, tetapi memantau kecenderungan kelelahan selama jam kerja dan mengubahnya menjadi umpan balik yang dapat ditindaklanjuti. Penggunaan EMA dan *hysteresis* membuat sistem sengaja tidak bereaksi seketika, berbeda dengan sistem pengemudi yang mengutamakan peringatan cepat. Untuk konteks kerja di depan komputer, kelambatan beberapa puluh detik dapat diterima, sedangkan peringatan berulang akan mengganggu.');
P(`Dibandingkan pendekatan multisensor pada pekerja kantor {c:koldijk,schmidt}, sistem ini hanya memerlukan *webcam* bawaan dan berjalan di laptop konsumen. Temuan Koldijk dkk. bahwa postur dan ekspresi wajah merupakan sinyal paling informatif {c:koldijk} mendukung pemilihan indikator visual dalam penelitian ini. Desain lokal tanpa penyimpanan frame juga menjawab kekhawatiran privasi yang melekat pada pemantauan berbasis video {c:cavoukian}; ${B.rasa_aman_privasi.setuju_pct}% responden uji pengguna merasa aman karena video diproses di perangkat sendiri.`);
P(`Hasil uji pengguna mendukung tujuan desain umpan balik yang ramah dan tidak mengganggu, tetapi juga memperlihatkan konsekuensi dari skor yang sengaja lambat. Level hanya berubah setelah skor bertahan 20 detik di atas ambang, sedangkan responden mencoba sekitar dua menit dan memperagakan gerakan dengan harapan reaksi langsung; ${U.level_akhir.rendah} dari ${U.n_analisis} responden mengakhiri sesi di level rendah. Hal ini menjelaskan mengapa respons per gerakan dinilai baik (${n(B.respons_deteksi.mean, 2)}) sementara kesesuaian level paling rendah. Korelasi kuat antara skor dan rasa lelah memberi bukti awal validitas konvergen, tetapi perlu dibaca hati-hati karena sebagian gerakan diperagakan, rasa lelah diukur dengan satu butir, dan sesinya singkat. Penurunan rasa lelah setelah mencoba juga tidak dapat dianggap efek aplikasi karena tidak ada kelompok kontrol.`);

H2('4.10 Keterbatasan dan Ancaman terhadap Validitas');
UL([
  '**Validitas label.** Label dataset dihasilkan dari aturan *landmark* dan belum dikoreksi manual secara menyeluruh. Metrik di atas mengukur kesesuaian model dengan aturan tersebut, bukan dengan penilaian manusia. Karena alasan yang sama, metode berbasis EAR saja tidak dibandingkan karena hasilnya akan bersifat melingkar.',
  '**Validitas eksternal.** Data uji berasal dari dua subjek NTHU-DDD yang direkam dalam konteks berkendara. Subjek nthu-006 dipakai sebagai data validasi untuk memilih *epoch* model final, sedangkan nthu-002 dipakai untuk tujuan yang sama pada model v1; keduanya tidak pernah dipakai memperbarui bobot, tetapi bias seleksi kecil tetap mungkin terjadi.',
  '**Validitas konstruk skor.** Skor merupakan indikator perilaku visual, bukan ukuran klinis stres. Bobot dan ambang ditetapkan secara heuristik. Korelasinya dengan rasa lelah subjektif baru diukur dalam sesi singkat versi web dengan gerakan yang sebagian diperagakan, sehingga belum menggambarkan pemakaian sehari-hari.',
  `**Sampel uji pengguna.** Responden berjumlah ${U.n_analisis} orang, sebagian besar mahasiswa yang direkrut lewat tautan berantai, tanpa kelompok kontrol. Uji memakai versi web, bukan aplikasi desktop yang dipakai berhari-hari, dan efek kebaruan dapat menaikkan penilaian.`,
  '**Cakupan indikator.** Kerutan dahi tidak dideteksi karena keterbatasan data terbuka, dan kondisi seperti cahaya redup, sudut kepala ekstrem, atau masker belum diukur secara kuantitatif.',
]);

// =====================================================================
H1('5. Kesimpulan');
P(`Penelitian ini mengusulkan sistem pemantauan indikator visual kelelahan bagi pengguna komputer yang hanya memakai *webcam* bawaan dan berjalan sepenuhnya di perangkat pengguna. Fusi detektor YOLOv8n tiga kelas, *landmark* wajah MediaPipe, dan YOLOv8n-pose menghasilkan lima indikator yang digabung menjadi skor kelelahan yang stabil, lalu disampaikan melalui *Virtual Buddy* dengan pengendali frekuensi saran. Terhadap label hasil pra-anotasi, detektor final mencapai mAP50 0,956 pada subjek yang tidak dilatih, dan penambahan keragaman subjek meningkatkan akurasi keputusan mata per frame secara signifikan dari 0,832 menjadi 0,877, terutama dengan mengurangi peringatan palsu. Sistem memenuhi target *real-time* dengan 10,8–11,1 FPS, latensi umpan balik rata-rata 0,75 detik, dan 36% CPU pada akselerator Apple MPS. Uji pengguna melalui versi web yang setara menghasilkan skor SUS ${n(S.mean)} (nilai ${S.grade}), di atas acuan 68 meskipun belum signifikan, dengan Buddy dinilai menyenangkan dan tidak mengganggu, serta skor yang berkorelasi dengan rasa lelah yang dilaporkan. Kacamata dan perangkat dengan daya komputasi rendah tetap menjadi sumber kesalahan utama.`);
P('Penelitian selanjutnya akan (i) mengoreksi label secara manual dan merekam relawan dengan *webcam* berwarna, termasuk pengguna berkacamata dan ekspresi kerutan dahi, (ii) melakukan studi lapangan beberapa hari dengan aplikasi desktop memakai skala kelelahan tervalidasi dan kelompok pembanding untuk menyetel ulang bobot dan kecepatan level, dan (iii) menyediakan mode ringan untuk perangkat bergerak serta mengevaluasi ketahanan terhadap variasi pencahayaan dan sudut kepala.');

// =====================================================================
const smallH = (t) => body.push(new Paragraph({ spacing: { before: 240, after: 60 }, keepNext: true, children: [new TextRun({ text: t, bold: true })] }));
smallH('Pernyataan Etika');
P('Pelatihan detektor hanya memakai dataset publik yang dirilis untuk keperluan riset (NTHU-DDD, UTA-RLDD, dan YawDD melalui Roboflow dengan lisensi CC BY 4.0), dan dataset yang memuat wajah tidak didistribusikan ulang. Uji pengguna melibatkan responden dewasa yang berpartisipasi secara sukarela setelah menyetujui penjelasan di halaman awal dan dapat berhenti kapan saja. Video tidak dikirim maupun disimpan, nama hanya dipakai untuk catatan peneliti, dan seluruh analisis memakai kode responden tanpa nama.', { indent: { firstLine: 0 } });
smallH('Ketersediaan Kode dan Data');
P('Kode sumber, konfigurasi, skrip evaluasi, dan versi web tersedia di https://github.com/widiandickha/project-kt_BUDDY. Dataset pelatihan tersedia dari penyedia aslinya sesuai lisensi masing-masing. Data uji pengguna dalam bentuk anonim tersedia dari penulis atas permintaan yang wajar.', { indent: { firstLine: 0 } });
smallH('Konflik Kepentingan');
P('Penulis menyatakan tidak ada konflik kepentingan.', { indent: { firstLine: 0 } });

// =====================================================================
body.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun('DAFTAR PUSTAKA')] }));
order.forEach((k, i) => body.push(new Paragraph({ alignment: AlignmentType.JUSTIFIED, indent: { left: 567, hanging: 567 }, spacing: { line: 240, after: 100 },
  tabStops: [{ type: TabStopType.LEFT, position: 567 }], children: [new TextRun({ text: `[${i + 1}]\t`, size: 22 }), ...runs(REF[k], { size: 22 })] })));
const unused = Object.keys(REF).filter(k => !order.includes(k));
if (unused.length) throw new Error('Referensi tidak dikutip: ' + unused.join(', '));

const numbering = { config: [
  { reference: 'bullet', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 567, hanging: 283 } } } }] },
  ...numRefs.map(ref => ({ reference: ref, levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1)', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 567, hanging: 340 } } } }] })),
] };

const doc = new Document({
  creator: 'Stress Buddy', title: 'Artikel Jurnal Stress Buddy',
  styles: {
    default: { document: { run: { font: FONT, size: 24 }, paragraph: { spacing: { line: 360 } } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 24, bold: true, color: '000000' }, paragraph: { spacing: { before: 360, after: 120 }, keepNext: true, keepLines: true, outlineLevel: 0 } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 24, bold: true, color: '000000' }, paragraph: { spacing: { before: 240, after: 60 }, keepNext: true, keepLines: true, outlineLevel: 1 } },
    ],
  },
  numbering,
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: MARG, right: MARG, bottom: MARG, left: MARG, header: 708, footer: 709 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], size: 20 })] })] }) },
    children: body,
  }],
});
Packer.toBuffer(doc).then(b => { fs.writeFileSync(OUT, b); console.log('ok', OUT, 'refs', order.length, 'fig', nFig, 'tab', nTab, 'eq', nEq); });
