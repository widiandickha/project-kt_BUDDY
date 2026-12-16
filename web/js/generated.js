// Dibuat otomatis oleh scripts/export_web.py dari config.yaml dan advice_id.yaml. Jangan diedit manual.
export const CONFIG = {
 "det": {
  "model": "models/best.pt",
  "conf": 0.4,
  "conf_eye": 0.5,
  "iou": 0.5,
  "grayscale": true,
  "landmark_classes": []
 },
 "pose": {
  "enabled": false,
  "model": "models/yolov8n-pose.pt",
  "min_kp_conf": 0.5
 },
 "ear": {
  "closed_threshold": 0.21,
  "blink_min_ms": 80,
  "microsleep_ms": 400,
  "long_closure_ms": 1000,
  "fusion_w_ear": 0.6,
  "fusion_w_yolo": 0.4,
  "fusion_threshold": 0.5
 },
 "ear_adaptive": {
  "enabled": true,
  "window_sec": 60,
  "percentile": 75,
  "min_sec": 10,
  "floor_ratio": 0.8
 },
 "landmark": {
  "model": "models/face_landmarker.task",
  "mar_yawn": 0.45
 },
 "calibration": {
  "total_sec": 20,
  "closed_sec": 5,
  "min_samples": 15,
  "default_open_ear": 0.3,
  "default_closed_ear": 0.12,
  "min_open_ear": 0.15,
  "min_gap": 0.03
 },
 "window": {
  "short_sec": 60,
  "long_sec": 1800,
  "yawn_min_sec": 1.0,
  "yawn_debounce_sec": 10
 },
 "score": {
  "weights": {
   "perclos": 0.44,
   "yawn": 0.31,
   "blink": 0.19,
   "motion": 0.06
  },
  "thresholds": {
   "low": 35,
   "high": 65
  },
  "norm": {
   "perclos": 0.3,
   "yawn": 3,
   "blink": 15,
   "motion": 0.05
  },
  "blink_normal": [
   15,
   20
  ],
  "ema_alpha": 0.3,
  "up_hold_sec": 20,
  "down_hold_sec": 30,
  "down_margin": 5,
  "min_window_sec": 20
 },
 "habit": {
  "work_break_min": 50,
  "away_min_sec": 300,
  "slouch_drop": 0.15,
  "too_close_ratio": 1.3,
  "low_blink": 8,
  "late_hour": 23,
  "away_after_sec": 10,
  "posture_hold_min": 3,
  "close_hold_min": 2,
  "blink_hold_min": 3,
  "good_break_max_min": 15,
  "long_work_min": 30,
  "great_hours": 2
 },
 "buddy": {
  "scale": 1.0,
  "monitor": 0,
  "bubble_sec": 8,
  "cooldown_key_min": 15,
  "cooldown_global_min": 3,
  "max_per_hour": 8,
  "away_sleep_sec": 120,
  "fps_anim": 10,
  "canvas_size": 512,
  "overlays_enabled": true,
  "anim_fps": 60,
  "idle_fps": 30,
  "base_px": 160,
  "position": "right",
  "margin_px": 8,
  "calm_sec": 60,
  "sleepy_component": 0.5,
  "celebrate_breaks": 4,
  "snooze_min": 10,
  "pause_min": 30,
  "escalate_after": 2,
  "max_chars": 90,
  "mask_hz": 10,
  "fullscreen_poll_sec": 2
 },
 "inference": {
  "imgsz": 480,
  "target_fps": 12,
  "performance_mode": false,
  "device": "auto"
 },
 "web": {
  "pose_imgsz": 320
 }
};
export const ADVICE = {
 "stress_sedang": {
  "expression": "worried",
  "severity": 2,
  "lembut": [
   "Kelihatannya kamu mulai tegang. Tarik napas dalam tiga kali, yuk.",
   "Santai sebentar ya. Lemaskan bahu dan rahangmu.",
   "Ada tanda lelah nih. Pandang jauh 20 detik biar mata rileks.",
   "Pelan-pelan saja. Minum air dulu, kerjaannya nggak ke mana-mana."
  ],
  "tegas": [
   "Tanda lelahmu terus muncul. Berhenti 2 menit dan atur napas, ya.",
   "Sudah beberapa kali lho. Ambil jeda singkat sekarang, yuk."
  ]
 },
 "stress_tinggi": {
  "expression": "alert",
  "severity": 3,
  "lembut": [
   "Kamu tampak sangat lelah. Istirahat 5 menit, yuk.",
   "Tanda lelahmu tinggi. Berdiri dan regangkan badan sebentar ya.",
   "Matamu sering terpejam. Cuci muka atau jalan sebentar, yuk.",
   "Waktunya jeda. Tinggalkan layar beberapa menit dulu ya."
  ],
  "tegas": [
   "Lelahmu sudah tinggi cukup lama. Tolong istirahat sekarang, ya.",
   "Aku khawatir. Berhenti dulu 5 menit sebelum lanjut, ya."
  ]
 },
 "burnout_risk": {
  "expression": "concerned",
  "severity": 3,
  "lembut": [
   "Beberapa jam ini kamu terus tegang. Jangan lupa jaga diri, ya.",
   "Tren lelahmu naik terus. Mungkin saatnya istirahat lebih panjang.",
   "Kamu sudah bekerja keras. Coba atur ulang jadwal hari ini, yuk.",
   "Stresmu tinggi beberapa jam. Ngobrol atau jalan sebentar, yuk."
  ],
  "tegas": [
   "Tanda burnout makin jelas. Tolong ambil istirahat panjang hari ini.",
   "Ini sudah berjam-jam. Prioritaskan istirahatmu sekarang, ya."
  ]
 },
 "need_break": {
  "expression": "alert",
  "severity": 3,
  "lembut": [
   "Sudah 50 menit nih. Berdiri sebentar yuk, regangkan badan!",
   "Matamu butuh istirahat. Pandang jauh 20 detik ya!",
   "Waktunya jalan sebentar. Ambil minum sekalian, yuk.",
   "Duduk lama bikin pegal. Berdiri dan putar bahu sebentar ya."
  ],
  "tegas": [
   "Kamu belum istirahat lama sekali. Berdiri sekarang, ya.",
   "Sudah lewat waktunya. Tinggalkan kursi 5 menit dulu, yuk."
  ]
 },
 "bad_posture": {
  "expression": "worried",
  "severity": 2,
  "lembut": [
   "Punggungmu mulai bungkuk, coba duduk tegak lagi ya.",
   "Yuk, tegakkan badan dan sandarkan punggung ke kursi.",
   "Kepalamu agak turun. Angkat sedikit dan rilekskan leher, ya.",
   "Posisi duduk yang tegak bikin nggak cepat pegal. Coba lagi, yuk."
  ],
  "tegas": [
   "Postur bungkukmu bertahan lama. Tolong duduk tegak sekarang.",
   "Lehermu bisa sakit nanti. Perbaiki posisi duduk dulu, ya."
  ]
 },
 "too_close": {
  "expression": "curious",
  "severity": 2,
  "lembut": [
   "Kamu terlalu dekat dengan layar. Mundur sedikit, yuk.",
   "Jarak ideal sekitar satu lengan. Geser kursi sedikit ke belakang, ya.",
   "Wajahmu dekat sekali ke layar. Mundur biar mata nggak cepat capek.",
   "Coba perbesar huruf di layar daripada mendekat, ya."
  ],
  "tegas": [
   "Masih terlalu dekat dengan layar. Tolong mundur sekarang, ya.",
   "Matamu bisa tegang. Jauhkan wajah dari layar dulu."
  ]
 },
 "dry_eyes": {
  "expression": "eye_care",
  "severity": 2,
  "lembut": [
   "Kamu jarang berkedip. Kedipkan mata pelan beberapa kali, yuk.",
   "Mata kering bikin lelah. Pejamkan mata 10 detik, ya.",
   "Ingat aturan 20-20-20: tiap 20 menit, lihat jauh 20 detik.",
   "Kedipkan mata pelan-pelan, lalu pandang ke luar jendela sebentar."
  ],
  "tegas": [
   "Kedipanmu masih jarang sekali. Istirahatkan mata sekarang, ya.",
   "Matamu butuh jeda. Pejamkan mata 20 detik dulu."
  ]
 },
 "sleepy": {
  "expression": "sleepy",
  "severity": 2,
  "lembut": [
   "Kamu menguap beberapa kali. Minum air dan tarik napas dalam yuk.",
   "Kelihatannya mengantuk. Cuci muka atau jalan sebentar, ya.",
   "Matamu mulai berat. Berdiri dan gerakkan badan sebentar, yuk.",
   "Ngantuk ya? Buka jendela atau cari udara segar sebentar."
  ],
  "tegas": [
   "Kantukmu terus muncul. Istirahat sebentar sebelum lanjut, ya.",
   "Kamu terlihat sangat mengantuk. Tolong jeda dulu sekarang."
  ]
 },
 "late_night": {
  "expression": "concerned",
  "severity": 3,
  "lembut": [
   "Sudah larut malam. Jangan lupa tidur cukup, ya.",
   "Malam sudah larut. Simpan pekerjaan dan istirahat, yuk.",
   "Tidur cukup bikin besok lebih segar. Pertimbangkan berhenti ya.",
   "Sudah lewat jam 11 malam. Waktunya bersiap tidur, yuk."
  ],
  "tegas": [
   "Sudah sangat larut. Tolong segera istirahat, ya.",
   "Tubuhmu butuh tidur. Lanjutkan besok saja, ya."
  ]
 },
 "good_break": {
  "expression": "happy",
  "severity": 1,
  "lembut": [
   "Istirahat yang bagus! Selamat lanjut bekerja.",
   "Mantap, kamu ambil jeda. Badan pasti lebih segar sekarang.",
   "Jeda yang pas! Semangat lagi, ya.",
   "Keren, kamu ingat istirahat. Aku senang!"
  ]
 },
 "doing_great": {
  "expression": "happy",
  "severity": 1,
  "lembut": [
   "Dua jam kerja dengan tenang. Hebat!",
   "Kamu bekerja dengan santai dan fokus. Pertahankan, ya!",
   "Ritme kerjamu bagus hari ini. Keren!",
   "Tenang dan produktif. Aku bangga padamu!"
  ]
 },
 "user_returned": {
  "expression": "wake_greet",
  "severity": 1,
  "lembut": [
   "Selamat datang kembali!",
   "Hai, kamu kembali! Siap lanjut?",
   "Halo lagi! Semoga istirahatnya menyenangkan.",
   "Yay, kamu sudah kembali!"
  ]
 },
 "celebrate": {
  "expression": "celebrate",
  "severity": 1,
  "lembut": [
   "Hari ini kamu istirahat dengan baik berkali-kali. Hebat!",
   "Kebiasaan istirahatmu keren hari ini. Rayakan!",
   "Empat jeda bagus hari ini. Kamu juara!",
   "Pola kerja sehat tercapai hari ini. Selamat!"
  ]
 },
 "click": {
  "expression": "happy",
  "severity": 1,
  "lembut": [
   "Meong!",
   "Meong~ semangat ya!",
   "Prr... aku menemanimu.",
   "Meong! Jangan lupa istirahat."
  ]
 }
};
