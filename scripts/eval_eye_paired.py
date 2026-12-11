"""Keputusan mata per frame model v1 (best.prev.pt) vs final (best.pt) pada nthu-002 & nthu-006.
Pakai: .venv/bin/python scripts/eval_eye_paired.py docs/eval/eye_rows.json  lalu  python3 scripts/eval_eye_stats.py"""
import sys, json, glob, os, cv2, numpy as np
from ultralytics import YOLO
sets = {'nthu-002':'val','nthu-006':'test'}
rows=[]
models={'v1':YOLO('models/best.prev.pt'),'final':YOLO('models/best.pt')}
for subj,sp in sets.items():
    for img in sorted(glob.glob(f'data/dataset/images/{sp}/{subj}__*.jpg')):
        lab=img.replace('/images/','/labels/').rsplit('.',1)[0]+'.txt'
        cls=[int(l.split()[0]) for l in open(lab)] if os.path.exists(lab) else []
        eye=[c for c in cls if c in (0,1)]
        g=cv2.cvtColor(cv2.cvtColor(cv2.imread(img),cv2.COLOR_BGR2GRAY),cv2.COLOR_GRAY2BGR)
        r={'subj':subj,'file':os.path.basename(img),'gt':eye[0] if eye else None,'glasses':'__glasses__' in img,'yawn':2 in cls}
        for k,m in models.items():
            res=m.predict(g,imgsz=640,conf=0.001,verbose=False,device='mps')[0]
            best=None
            for c,cf in zip(res.boxes.cls.tolist(),res.boxes.conf.tolist()):
                if int(c) in (0,1) and (best is None or cf>best[1]): best=(int(c),cf)
            r[k]=best
        rows.append(r)
json.dump(rows,open(sys.argv[1],'w'))
print(len(rows), sum(r['gt'] is not None for r in rows))
