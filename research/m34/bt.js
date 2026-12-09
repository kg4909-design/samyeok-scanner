const E = require('/home/claude/engine.js'), fs = require('fs');
const cfg = Object.assign({}, E.DEFAULT_CFG, { costKR: 0.25, costUS: 0.1 });
const S = E.strat('pro|minervini');
for (const M of ['KR', 'US']) {
  const d = JSON.parse(fs.readFileSync('/home/claude/' + M + '.json'));
  let stocks = d.stocks.filter(s => s.bars.length > 300 && !(M === 'KR' && !String(s.symbol).endsWith('0'))).map(s => ({ symbol: String(s.symbol), market: M, bars: s.bars }));
  E.attachRS(stocks, d.index && d.index.bars);
  const G = {}; const add = (k, tr) => (G[k] = G[k] || []).push(tr);
  for (const s of stocks) {
    const ind = E.compute(s.bars); ind._mk = M; const n = ind.c.length;
    const nextFree = {};
    for (let i = 253; i < n - 1; i++) {
      const e = E.evaluate(ind, i, 'pro|minervini', cfg); if (!e.ready) continue;
      const c = e.conds, sc = e.score; let keys = [];
      if (sc === 4) keys.push('4/4 (지금 규칙)');
      else if (sc === 3) {
        const miss = c.indexOf(false); keys.push('3/4 전체');
        if (miss === 3) { const x = e.x, bo = x.close > x.pivot, tight = x.depth <= 10, vol = x.volRatio >= 1.4;
          keys.push(bo && tight && !vol ? '3/4: 거래량만 부족(돌파·좁은 횡보 O)' : bo && vol && !tight ? '3/4: 횡보가 넓음(돌파·거래량 O)' : bo ? '3/4: 돌파했지만 횡보 넓고 거래량 부족' : '3/4: 돌파 안 함(추세만 좋음)'); }
        else keys.push(['3/4: 이평선 정배열 부족', '3/4: 52주 위치 부족', '3/4: 상대강도 70 미만'][miss]);
      } else continue;
      for (const k of keys) {
        if ((nextFree[k] || 0) > i) continue;
        const tr = E._h.simCustom(ind, i, S, M, cfg); if (!tr || tr.skipped || tr.open) continue;
        tr.symbol = s.symbol; tr.entryDate = ind.dates[tr.entryIdx]; tr.exitDate = ind.dates[tr.exitIdx]; tr.score = ind.v[i] / (ind.volAvg20[i - 1] || 1);
        tr.ret = tr.pnl / tr.entry - (M === 'KR' ? cfg.costKR : cfg.costUS) / 100;
        add(k, tr); nextFree[k] = tr.exitIdx + 1;
      }
    }
  }
  console.log('\n== ' + M + ' (' + stocks.length + '종목, 손절 −10%·+15% 본전·50일선 종가 이탈 동일)');
  const order = Object.keys(G).sort();
  for (const k of order) {
    const L = G[k], n = L.length, mr = L.reduce((a, t) => a + t.r, 0) / n, wr = L.filter(t => t.r > 0).length / n, mret = L.reduce((a, t) => a + t.ret, 0) / n;
    const pf = (() => { const g = L.filter(t => t.r > 0).reduce((a, t) => a + t.r, 0), l = -L.filter(t => t.r <= 0).reduce((a, t) => a + t.r, 0); return l ? g / l : 99; })();
    const hold = L.reduce((a, t) => a + t.hold, 0) / n;
    const P = E.portfolio(L, { seed: 1e6, riskPct: 1, capPct: 30, maxPos: 3, fractional: M === 'US' });
    console.log(k.padEnd(34), 'n', String(n).padStart(5), ' 평균R', mr.toFixed(2).padStart(6), ' 승률', (wr * 100).toFixed(0).padStart(3) + '%', ' 평균수익', (mret * 100).toFixed(1).padStart(5) + '%', ' PF', pf.toFixed(2), ' 보유', hold.toFixed(0) + '일', '| 3종목 계좌 CAGR', (P.cagr * 100).toFixed(1) + '%', 'MDD', (P.mdd * 100).toFixed(1) + '%');
  }
  global['G' + M] = G;
  fs.writeFileSync('/home/claude/m34/' + M + '.json', JSON.stringify(Object.fromEntries(Object.entries(G).map(([k, L]) => [k, L.map(t => ({ e: t.entryDate, x: t.exitDate, r: t.r, s: t.symbol, R: t.R, entry: t.entry, score: t.score }))]))));
}
