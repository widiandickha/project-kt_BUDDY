import json, math
R=json.load(open('docs/eval/eye_rows.json'))
def chi2sf1(x): return math.erfc(math.sqrt(x/2))
def binom2(b,n):
    k=min(b,n-b); p=sum(math.comb(n,i) for i in range(k+1))/2**n; return min(1,2*p)
def pred(b): return None if b is None else (0 if (b[0]==0 and b[1]>=0.5) else 1)
def wilson(k,n,z=1.96):
    p=k/n; d=1+z*z/n; c=(p+z*z/(2*n))/d; h=z*math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d; return c-h,c+h
def stats(rows,m):
    tp=fp=fn=tn=0
    for r in rows:
        p=pred(r[m]); g=r['gt']
        if p is None: p=1-g
        if g==0 and p==0: tp+=1
        elif g==0: fn+=1
        elif p==0: fp+=1
        else: tn+=1
    n=tp+fp+fn+tn; acc=(tp+tn)/n; rec=tp/(tp+fn); spec=tn/(tn+fp); prec=tp/(tp+fp) if tp+fp else 0
    f1=2*prec*rec/(prec+rec); bal=(rec+spec)/2
    return dict(n=n,tp=tp,fp=fp,fn=fn,tn=tn,acc=acc,ci=wilson(tp+tn,n),rec=rec,spec=spec,prec=prec,f1=f1,bal=bal)
groups={'semua':R,'nthu-002':[r for r in R if r['subj']=='nthu-002'],'nthu-006':[r for r in R if r['subj']=='nthu-006'],
 'berkacamata':[r for r in R if r['glasses']],'tanpa kacamata':[r for r in R if not r['glasses']]}
out={}
for g,rows in groups.items():
    for m in ('v1','final'):
        s=stats(rows,m); out[f'{g}|{m}']=s
        print(f"{g:15s} {m:5s} n={s['n']} acc={s['acc']:.3f} CI=({s['ci'][0]:.3f},{s['ci'][1]:.3f}) recC={s['rec']:.3f} specO={s['spec']:.3f} precC={s['prec']:.3f} F1={s['f1']:.3f} bal={s['bal']:.3f} tp{s['tp']} fp{s['fp']} fn{s['fn']} tn{s['tn']}")
    b=c=0
    for r in rows:
        ok=lambda m:(pred(r[m]) is not None and pred(r[m])==r['gt'])
        a1,a2=ok('v1'),ok('final')
        b+= a1 and not a2; c+= a2 and not a1
    x=(abs(b-c)-1)**2/(b+c) if b+c else 0
    print(f"   McNemar {g}: b={b} c={c} chi2={x:.2f} p={chi2sf1(x):.2e} exact={binom2(b,b+c):.2e}")
    out[f'{g}|mcnemar']=dict(b=b,c=c,chi2=x,p=chi2sf1(x),exact=binom2(b,b+c))
json.dump(out,open('docs/eval/eye_stats.json','w'),indent=1)
