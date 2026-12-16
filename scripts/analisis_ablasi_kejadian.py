#!/usr/bin/env python3
"""Perbandingan aturan kejadian pada sesi skenario prospektif docs/eval/sesi_v2 (Tabel 6 artikel).

    python scripts/analisis_ablasi_kejadian.py > docs/eval/ablasi_kejadian.md
"""
import copy, sys, statistics as st
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from scripts.eval_events import detect_events, match, read_labels, _runs
from scripts.scenario_session import DEFAULT_SCRIPT
from src.analysis.replay import read_features
from src.analysis.sliding_window import EarBaseline, eye_closed
from src.core.config import load_config
cfg = load_config()
def var(long_ms, adaptive):
    c = copy.deepcopy(cfg); c['ear']['long_closure_ms'] = long_ms; c['ear_adaptive']['enabled'] = adaptive; return c
S = sorted(p.name.split('_')[0] for p in Path('docs/eval/sesi_v2').glob('e*_features.jsonl'))
data = {s: (list(read_features(Path(f'docs/eval/sesi_v2/{s}_features.jsonl'))), read_labels(Path(f'docs/eval/sesi_v2/{s}_labels.csv'))) for s in S}
def pooled(kind, fn):
    tp = fp = fn_ = 0
    for s, (F, L) in data.items():
        d = fn(F)
        a, b, c = match(d[kind], L[kind], 2.0); tp += a; fp += b; fn_ += c
    p = tp / (tp + fp) if tp + fp else float('nan'); r = tp / (tp + fn_)
    return f'TP {tp:2d} FP {fp:2d} FN {fn_:2d} P {p:.2f} R {r:.2f} F1 {2*p*r/(p+r) if p+r else 0:.2f}'
print('PEJAM LAMA')
for name, c in [('0,4 s tetap', var(400, False)), ('1 s tetap', var(1000, False)), ('1 s adaptif (sekarang)', var(1000, True))]:
    print(f'  {name:24s}', pooled('eye_closed_long', lambda F, c=c: detect_events(F, c, 0.21)))
def det_only(F):
    G = [copy.copy(f) for f in F]
    for g in G: g.ear_mean = None
    return detect_events(G, var(1000, False), 0.21)
print(f'  {"detektor saja, 1 s":24s}', pooled('eye_closed_long', det_only))
print('MENGUAP')
print(f'  {"detektor (sekarang)":24s}', pooled('yawn', lambda F: detect_events(F, cfg, 0.21)))
def mar(F):
    G = [copy.copy(f) for f in F]
    for g in G: g.yawn = 1.0 if (g.mar or 0) > cfg['landmark']['mar_yawn'] else 0.0
    return detect_events(G, cfg, 0.21)
print(f'  {"MAR > 0,45 (landmark)":24s}', pooled('yawn', mar))
# where do false long closures happen (current config)?
seg = []; t = 0
for st_ in DEFAULT_SCRIPT: seg.append((t, t + st_.duration, st_.event or ('bicara' if 'BICARA' in st_.text else 'normal'))); t += st_.duration
where = {}; durs = []
for s, (F, L) in data.items():
    t0 = F[0].ts; times = [f.ts - t0 for f in F]
    b = EarBaseline(cfg, 0.21, None)
    closed = [bool(eye_closed(f, b.update(f), cfg)) if f.user_present else False for f in F]
    runs = [(a, d) for a, d in _runs(times, closed) if d >= 1.0]
    labs = L['eye_closed_long']
    for a, d in runs:
        if any(l - 2 <= a <= l + 2 for l in labs): continue
        k = next((g for x, y, g in seg if x <= a < y), 'akhir'); where[k] = where.get(k, 0) + 1; durs.append(d)
print('Alarm palsu per segmen:', where, ' durasi median', round(st.median(durs), 2), 'p75', round(sorted(durs)[int(.75*len(durs))], 2))
