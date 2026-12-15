# Aset Laporan

Dibuat otomatis oleh `scripts/make_report_assets.py`. Jalankan ulang setelah ada data baru.

## Tersedia

- `architecture.png`
- `workflow.png`
- `score_timeline.png`
- `buddy_expressions.png`
- `model_metrics.png`
- `performance.png`

## Menunggu data

- `events.png` ← events.json (scripts/eval_events.py dari sesi berskenario)
- `stress_correlation.png` ← stress_correlation_data.csv (analyze_questionnaire.py stress, >= 10 partisipan)
- `ux.png` ← ux_summary.csv (analyze_questionnaire.py ux)

## Dari skrip atau sumber lain

- `uji_sus.png`, `uji_butir.png`, `uji_skor_lelah.png`, `uji_perangkat.png` ← `scripts/analyze_user_test.py` (uji pengguna, data anonim)
- `web_architecture_bw.png` ← `scripts/make_web_diagram.py`
- `web_intro.png`, `web_kalibrasi.png`, `web_coba.png`, `web_kuesioner.png`, `web_selesai.png`, `web_tampilan.png` ← tangkapan layar versi web (wajah dikaburkan)
- `architecture_bw.png`, `eye_acc_subgroup.png`, `v1_vs_final.png`, `dashboard_demo.png`, `performance_target.png` ← dipakai sejak laporan dan artikel versi pertama (data: `docs/eval/`)
