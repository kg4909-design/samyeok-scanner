import json,sys,statistics as st
for p in sys.argv[1:]:
    d=json.load(open(p)); buckets={}
    for s in d['stocks']:
        c=[x[4] for x in s['bars']]; n=len(c); last=-999
        for i in range(200,n-120):
            m=sum(c[i-199:i+1])/200; x=c[i]/m
            k='<1.3' if x<1.3 else '1.3-1.7' if x<1.7 else '1.7-2.2' if x<2.2 else '2.2+'
            if k!='<1.3' and i-last<20: continue   # 겹침 줄이기: 같은 종목 20일 간격
            if k!='<1.3': last=i
            elif i%20: continue
            f=[c[i+h]/c[i]-1 for h in (20,60,120)]
            dd=min(c[i:i+121])/c[i]-1
            buckets.setdefault(k,[]).append(f+[dd])
    print('==',p)
    for k in ['<1.3','1.3-1.7','1.7-2.2','2.2+']:
        v=buckets.get(k,[]);
        if not v: continue
        print(f"200일선 대비 {k:8s} n={len(v):5d}  20일 {st.median(a[0] for a in v)*100:+5.1f}%  60일 {st.median(a[1] for a in v)*100:+5.1f}%  120일 중앙 {st.median(a[2] for a in v)*100:+5.1f}% 평균 {st.mean(a[2] for a in v)*100:+5.1f}%  120일 내 최대하락 중앙 {st.median(a[3] for a in v)*100:+5.1f}%  120일 후 손실확률 {sum(a[2]<0 for a in v)/len(v)*100:3.0f}%")
