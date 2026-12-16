#!/usr/bin/env python3
"""Sesi kerja nyata dengan Karolinska Sleepiness Scale (KSS) sebelum dan sesudah.

Peserta bekerja atau belajar seperti biasa di depan laptop selama --menit menit. Tidak ada instruksi
untuk memejam atau menguap. Skrip memakai model yang sama dengan aplikasi (default_models), menjalankan
kalibrasi pribadi 20 detik seperti wizard aplikasi, lalu hanya menyimpan angka (fitur per frame).
Tidak ada foto atau video yang ditulis ke disk.

    .venv\\Scripts\\python.exe scripts\\sesi_kerja_kss.py --peserta k01 --menit 20

Keluaran di docs/eval/kss/:
  k01_features.jsonl   fitur per frame (angka saja)
  sesi.csv             satu baris per sesi: KSS awal/akhir, durasi, FPS, ambang EAR, kalibrasi
Analisis: python scripts/analisis_kss.py
"""

from __future__ import annotations

import argparse
import csv
import json
import sys
import time
from dataclasses import asdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

import cv2  # noqa: E402
import numpy as np  # noqa: E402

from src.analysis.calibration import Calibration, CalibrationSession  # noqa: E402
from src.analysis.feature_extractor import FeatureExtractor  # noqa: E402
from src.analysis.replay import compact  # noqa: E402
from src.core.config import load_config, resolve_path  # noqa: E402
from scripts.pratinjau_kamera import Pratinjau, framing_check, scaled  # noqa: E402

KSS_TEXT = """Karolinska Sleepiness Scale - pilih angka yang paling sesuai dengan keadaan Anda SEKARANG:
  1  sangat waspada
  2  (antara 1 dan 3)
  3  waspada
  4  (antara 3 dan 5)
  5  tidak waspada dan tidak mengantuk
  6  (antara 5 dan 7)
  7  mengantuk, tapi tidak sulit tetap terjaga
  8  (antara 7 dan 9)
  9  sangat mengantuk, harus berusaha keras tetap terjaga"""

SESI_FIELDS = ["peserta", "mulai", "menit_rencana", "durasi_detik", "frame", "fps", "kss_awal", "kss_akhir",
               "kacamata", "kalibrasi", "open_ear", "closed_ear", "ear_threshold", "kegiatan", "catatan"]


def ask_kss(prompt: str, reader=input) -> int:
    """Ask until the answer is an integer 1-9."""
    while True:
        ans = reader(prompt).strip()
        if ans.isdigit() and 1 <= int(ans) <= 9:
            return int(ans)
        print("Masukkan angka 1 sampai 9.")


def status_image(lines: list[str], width: int = 560) -> np.ndarray:
    """Text strip shown above the small camera preview."""
    img = np.full((28 + 26 * len(lines), width, 3), 30, np.uint8)
    for i, line in enumerate(lines):
        cv2.putText(img, line, (12, 30 + 26 * i), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (235, 235, 235), 1, cv2.LINE_AA)
    return img


def append_row(path: Path, row: dict) -> None:
    """Append one session row, writing the header for a new file."""
    new = not path.exists()
    with path.open("a", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=SESI_FIELDS)
        if new:
            w.writeheader()
        w.writerow({k: row.get(k, "") for k in SESI_FIELDS})


def main(argv: list[str] | None = None) -> int:
    """Entry point."""
    from src.core.pipeline import default_models

    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--peserta", required=True, help="kode peserta, misalnya k01 (tanpa nama asli)")
    ap.add_argument("--menit", type=float, default=20.0, help="lama sesi kerja (default 20)")
    ap.add_argument("--out", type=Path, default=Path("docs/eval/kss"))
    ap.add_argument("--camera", type=int, default=None)
    ap.add_argument("--consent", action="store_true", help="lewati pertanyaan persetujuan")
    args = ap.parse_args(argv)

    if not args.consent and input(f"Peserta {args.peserta} sudah setuju ikut (lisan/tertulis)? ketik 'ya': ").strip().lower() != "ya":
        print("Dibatalkan.")
        return 1
    out_dir = resolve_path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)
    feat_path = out_dir / f"{args.peserta}_features.jsonl"
    if feat_path.exists():
        print(f"{feat_path.name} sudah ada. Pakai kode peserta lain.")
        return 1

    kacamata = input("Peserta memakai kacamata? (ya/tidak): ").strip().lower()
    kegiatan = input("Kegiatan selama sesi (misal: mengetik tugas, membaca, coding): ").strip()
    print("\n" + KSS_TEXT)
    kss_awal = ask_kss("KSS sebelum sesi (1-9): ")

    cfg = load_config()
    models = default_models(cfg)
    print(f"Model: landmark MediaPipe, detektor YOLO {'aktif' if models.face is not None else 'mati'}, "
          f"pose {'aktif' if models.pose is not None else 'mati'}")
    cam = cfg["camera"]
    index = args.camera if args.camera is not None else int(cam["index"])
    cap = cv2.VideoCapture(index, cv2.CAP_AVFOUNDATION if sys.platform == "darwin" else cv2.CAP_ANY)
    cap.set(cv2.CAP_PROP_FRAME_WIDTH, int(cam["width"]))
    cap.set(cv2.CAP_PROP_FRAME_HEIGHT, int(cam["height"]))
    if not cap.isOpened():
        print("Kamera tidak bisa dibuka.")
        return 1

    def frame_features(extractor: FeatureExtractor, frame, now: float):
        lm = models.ear.process(frame, time.monotonic())
        faces = models.face.predict(frame) if models.face is not None else None
        pose = models.pose.process(frame) if models.pose is not None else None
        return extractor.extract(now, lm, faces, pose), lm, faces

    view = Pratinjau(cfg)

    def checker(calibration: Calibration):
        ext = FeatureExtractor(cfg, calibration)  # terpisah: frame cek posisi tidak direkam
        return lambda frame, now: frame_features(ext, frame, now)

    win = "Stress Buddy - sesi kerja (q = berhenti)"
    try:
        # 1) personal calibration, same rule as the application wizard
        print("\nAtur posisi di jendela kamera sampai bar bawah HIJAU, lalu tekan Enter di jendela itu.\n"
              "Kalibrasi 20 detik: lihat layar dengan mata terbuka biasa; saat diminta, pejamkan mata 5 detik.")
        if not framing_check(cap, checker(Calibration.default(cfg)), view, Calibration.default(cfg), win,
                             "Cek posisi, lalu ENTER untuk kalibrasi"):
            print("Dibatalkan sebelum mulai; tidak ada data yang disimpan.")
            return 1
        session = CalibrationSession(cfg, time.time())
        extractor = FeatureExtractor(cfg, Calibration.default(cfg))
        while True:
            ok, frame = cap.read()
            if not ok:
                continue
            now = time.time()
            ph = session.phase(now)
            if ph == "done":
                break
            frame = cv2.flip(frame, 1)
            f, lm, faces = frame_features(extractor, frame, now)
            session.add(f)
            view.tick()
            text = "Mata terbuka biasa, lihat layar" if ph == "open" else "PEJAMKAN MATA sekarang"
            img, _ = view.render(frame, f, lm, faces, Calibration.default(cfg),
                                 [f"Kalibrasi: {text}  ({session.progress(now) * 100:3.0f}%)"], highlight=ph != "open")
            cv2.imshow(win, img)
            cv2.waitKey(1)
        calib = session.result()
        calib_ok = calib is not None
        if calib is None:
            print("Kalibrasi gagal (wajah kurang terbaca); memakai ambang bawaan.")
            calib = Calibration.default(cfg)
        print(f"Ambang EAR: {calib.ear_threshold:.3f}")

        # 2) work session at the application's frame-rate cap
        print(f"\nSesi kerja {args.menit:g} menit. Bekerjalah seperti biasa; tidak perlu memejam atau menguap dengan sengaja.\n"
              "Jendela kecil menampilkan sisa waktu dan posisi wajah. Tekan Enter di jendela kamera untuk mulai.")
        if not framing_check(cap, checker(calib), view, calib, win, "Kalibrasi selesai - ENTER untuk mulai sesi"):
            print("Dibatalkan sebelum sesi kerja; tidak ada data yang disimpan.")
            return 1
        extractor = FeatureExtractor(cfg, calib)
        min_dt = 1.0 / float(cfg["inference"]["target_fps"])
        total = args.menit * 60.0
        start = time.time()
        frames, last, stopped = 0, 0.0, False
        with feat_path.open("w", encoding="utf-8") as fh:
            while time.time() - start < total:
                ok, frame = cap.read()
                now = time.time()
                if not ok or now - last < min_dt:
                    continue
                last = now
                frame = cv2.flip(frame, 1)
                f, lm, faces = frame_features(extractor, frame, now)
                view.tick()
                fh.write(json.dumps(compact(f.to_dict()), separators=(",", ":")) + "\n")
                frames += 1
                if frames % 6 == 0:
                    left = total - (now - start)
                    img, _ = view.render(frame, f, lm, faces, calib,
                                         [f"Sesi kerja berjalan - sisa {int(left // 60):02d}:{int(left % 60):02d}",
                                          "Bekerja seperti biasa. Kamera hanya menyimpan angka."])
                    cv2.imshow(win, scaled(img, 0.6))  # kecil supaya tidak menutupi pekerjaan
                if cv2.waitKey(1) & 0xFF == ord("q"):
                    stopped = True
                    break
        duration = time.time() - start
    finally:
        cap.release()
        cv2.destroyAllWindows()
        models.ear.close()

    print("\nSesi selesai." if not stopped else "\nSesi dihentikan lebih awal.")
    print(KSS_TEXT)
    kss_akhir = ask_kss("KSS setelah sesi (1-9): ")
    catatan = input("Catatan (opsional, misal: sering menoleh, cahaya redup): ").strip()
    c = asdict(calib)
    row = {"peserta": args.peserta, "mulai": time.strftime("%Y-%m-%d %H:%M", time.localtime(start)),
           "menit_rencana": args.menit, "durasi_detik": round(duration, 1), "frame": frames,
           "fps": round(frames / max(duration, 1e-6), 2), "kss_awal": kss_awal, "kss_akhir": kss_akhir,
           "kacamata": kacamata, "kalibrasi": "ya" if calib_ok else "gagal",
           "open_ear": round(c["open_ear"], 4), "closed_ear": round(c["closed_ear"], 4),
           "ear_threshold": round(c["ear_threshold"], 4), "kegiatan": kegiatan,
           "catatan": catatan + (" (dihentikan lebih awal)" if stopped else "")}
    append_row(out_dir / "sesi.csv", row)
    print(f"Tersimpan: {feat_path} dan {out_dir / 'sesi.csv'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
