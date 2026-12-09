import json,sys,statistics as st
def ma(c,i,n): return sum(c[i-n+1:i+1])/n
for p in sys.argv[1:]:
    d=json.load(open(p)); R={}
    for s in d['stocks']:
        c=[x[4] for x in s['bars']]; n=len(c); last=-999
        for i in range(200,n-250):
            if c[i]/ma(c,i,200)<2.0 or i-last<60: continue
            last=i; P=c[i]; end=i+250
            def ex(rule):
                pk=P
                for t in range(i+1,end+1):
                    pk=max(pk,c[t])
                    if rule(t,pk): return c[t]/P-1
                return c[end]/P-1
            rs={'계속 보유(1년)':ex(lambda t,pk:False),
                '20일선 이탈':ex(lambda t,pk:c[t]<ma(c,t,20)),
                '50일선 이탈':ex(lambda t,pk:c[t]<ma(c,t,50)),
                '고점 -15%':ex(lambda t,pk:c[t]<pk*.85),
                '고점 -25%':ex(lambda t,pk:c[t]<pk*.75),
                '200일선 이탈':ex(lambda t,pk:c[t]<ma(c,t,200))}
            rs['지금 전량 매도']=0.0
            rs['절반 매도+나머지 20일선']=0.5*rs['20일선 이탈']
            rs['절반 매도+나머지 고점-15%']=0.5*rs['고점 -15%']
            for k,v in rs.items(): R.setdefault(k,[]).append(v)
    N=len(R['계속 보유(1년)']); print('==',p,'200일선의 2배 이상인 날(60일 간격)',N,'건')
    for k,v in R.items():
        s2=sorted(v); print(f"{k:18s} 평균 {st.mean(v)*100:+6.1f}%  중앙 {st.median(v)*100:+6.1f}%  최악10% {s2[len(s2)//10]*100:+6.1f}%  손실확률 {sum(x<0 for x in v)/N*100:3.0f}%")
