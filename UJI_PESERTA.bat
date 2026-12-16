@cd /d "%~dp0" & (if exist .venv\Scripts\python.exe (.venv\Scripts\python.exe -x "%~f0") else (echo SALAH TEMPAT: file ini harus ada di folder utama project-kt_BUDDY)) & pause & exit /b
"""UJI PESERTA - Stress Buddy. Klik dua kali file ini.

Menu:
  1  Uji kejadian (sekitar 4 menit): menguap 3x dan pejam lama 3x sesuai instruksi di layar.
  2  Sesi kerja dengan KSS (default 20 menit): bekerja biasa, isi skala kantuk sebelum dan sesudah.
  3  Lihat hasil semua peserta.
Hanya angka yang disimpan, tidak ada foto atau video. Pakai kode, bukan nama.
"""

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PY = sys.executable
EVENT_DIR = Path("docs/eval/sesi_v2")
KSS_DIR = Path("docs/eval/kss")


def run(*args: str) -> int:
    return subprocess.call([PY, *args], cwd=ROOT)


def next_code(folder: Path, prefix: str) -> str:
    used = {p.name.split("_")[0] for p in (ROOT / folder).glob(f"{prefix}*_features.jsonl")}
    i = 1
    while f"{prefix}{i:02d}" in used:
        i += 1
    return f"{prefix}{i:02d}"


def ask_code(folder: Path, prefix: str) -> str:
    sug = next_code(folder, prefix)
    code = input(f"Kode peserta [Enter = {sug}]: ").strip() or sug
    return code


def event_test() -> None:
    code = ask_code(EVENT_DIR, "e")
    print("\nSebelum mulai: ruangan terang, wajah menghadap kamera 50-70 cm, tutup aplikasi berat lain.")
    print("Peserta mengikuti instruksi di jendela kamera begitu muncul. Tekan q di jendela untuk membatalkan.\n")
    if run("scripts/scenario_session.py", "--peserta", code, "--out", str(EVENT_DIR)) != 0:
        return
    run("scripts/eval_events.py", "--features", str(EVENT_DIR / f"{code}_features.jsonl"),
        "--labels", str(EVENT_DIR / f"{code}_labels.csv"), "--name", f"{code} (prospektif, pejam lama 1 s)")
    run("scripts/ringkas_uji_kejadian.py", "--dir", str(EVENT_DIR))


def kss_session() -> None:
    code = ask_code(KSS_DIR, "k")
    menit = input("Lama sesi dalam menit [Enter = 20]: ").strip() or "20"
    run("scripts/sesi_kerja_kss.py", "--peserta", code, "--menit", menit, "--out", str(KSS_DIR))


def results() -> None:
    if (ROOT / EVENT_DIR).exists():
        run("scripts/ringkas_uji_kejadian.py", "--dir", str(EVENT_DIR))
    else:
        print("Belum ada uji kejadian.")
    print()
    if (ROOT / KSS_DIR / "sesi.csv").exists():
        run("scripts/analisis_kss.py", "--dir", str(KSS_DIR))
    else:
        print("Belum ada sesi kerja KSS.")


def main() -> None:
    while True:
        print("\n=== UJI PESERTA - Stress Buddy ===")
        print("  1  Uji kejadian (4 menit)")
        print("  2  Sesi kerja dengan KSS (20 menit)")
        print("  3  Lihat hasil semua peserta")
        print("  0  Keluar")
        pick = input("Pilih: ").strip()
        if pick == "1":
            event_test()
        elif pick == "2":
            kss_session()
        elif pick == "3":
            results()
        elif pick == "0":
            return


main()
