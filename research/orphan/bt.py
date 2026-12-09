import json,sys,statistics as st
H=250  # 판정 후 최대 1년 관찰
def ma(c,i,n): return sum(c[i-n+1:i+1])/n if i>=n-1 else None
def atr(b,i,n=22):
    if i<n: return None
    s=0
    for k in range(i-n+1,i+1):
        h,l,pc=b[k][2],b[k][3],b[k-1][4]; s+=max(h-l,abs(h-pc),abs(l-pc))
    return s/n
def run(path):
    d=json.load(open(path)); R={}
    for s in d['stocks']:
        b=s['bars']; c=[x[4] for x in b]; n=len(c)
        if n<400: continue
        used=-1
        for e in range(200,n-60,21):   # 매달 하나씩 '샀다'고 가정
            t0=None
            for t in range(e+20,min(n,e+500)):
                if c[t]>=c[e]*1.5: t0=t;break
            if t0 is None or t0<=used or t0>n-H: continue
            used=t0
            P=c[t0]; end=min(n-1,t0+H)
            def ex(rule):
                pk=P
                for t in range(t0+1,end+1):
                    pk=max(pk,c[t])
                    if rule(t,pk): return c[t]/P-1,t-t0
                return c[end]/P-1,end-t0
            rules={
             '계속 보유(1년)':lambda t,pk:False,
             '20일선 종가 이탈':lambda t,pk:c[t]<ma(c,t,20),
             '50일선 종가 이탈':lambda t,pk:c[t]<ma(c,t,50),
             '50일선 2일 연속 이탈':lambda t,pk:c[t]<ma(c,t,50) and c[t-1]<ma(c,t-1,50),
             '200일선 이탈':lambda t,pk:c[t]<ma(c,t,200),
             '고점 -15%':lambda t,pk:c[t]<pk*0.85,
             '고점 -20%':lambda t,pk:c[t]<pk*0.80,
             '고점 -25%':lambda t,pk:c[t]<pk*0.75,
             '고점-3×ATR':lambda t,pk:c[t]<pk-3*atr(b,t),
            }
            for k,f in rules.items():
                r,dd=ex(f); R.setdefault(k,[]).append((r,dd))
            # 절반 익절 + 나머지 50일선
            r,dd=ex(rules['50일선 종가 이탈']); R.setdefault('절반 익절+나머지 50일선',[]).append((0.5*r,dd))
            # 최대 상승여력/손실 참고
            seg=c[t0:end+1]; R.setdefault('_maxup',[]).append((max(seg)/P-1,0)); R.setdefault('_maxdn',[]).append((min(seg)/P-1,0))
    return R
for p in sys.argv[1:]:
    R=run(p); N=len(R['계속 보유(1년)'])
    print(f'== {p}  사건 {N}개 (매수 후 +50% 도달 시점부터 측정)')
    print(f"   이후 1년 내 최고 평균 {st.mean(x for x,_ in R['_maxup'])*100:+.1f}%, 최저 평균 {st.mean(x for x,_ in R['_maxdn'])*100:+.1f}%")
    for k,v in R.items():
        if k.startswith('_'): continue
        rs=[x for x,_ in v]; ds=[y for _,y in v]
        rs2=sorted(rs); p10=rs2[len(rs2)//10]
        print(f'{k:16s} 평균 {st.mean(rs)*100:+6.1f}%  중앙 {st.median(rs)*100:+6.1f}%  이익비율 {sum(r>0 for r in rs)/len(rs)*100:4.0f}%  최악10% {p10*100:+6.1f}%  보유 {st.mean(ds):4.0f}일')
