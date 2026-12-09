const E = require('/home/claude/engine.js'), fs = require('fs');
const cfg = Object.assign({}, E.DEFAULT_CFG, { costKR: 0.25, costUS: 0.1 });
const S = E.strat('pro|minervini');
const RULES = {
  'A 4/4만 (지금)': e => e.score === 4 ? 2 : null,
  'B 4/4 + 넓은 횡보 돌파(≤15%)': e => e.score === 4 ? 2 : (e.score === 3 && !e.conds[3] && e.x.close > e.x.pivot && e.x.volRatio >= 1.4 && e.x.depth <= 15) ? 1 : null,
  'C 4/4 + 넓은 횡보 돌파(≤20%)': e => e.score === 4 ? 2 : (e.score === 3 && !e.conds[3] && e.x.close > e.x.pivot && e.x.volRatio >= 1.4 && e.x.depth <= 20) ? 1 : null,
  'D 4/4 + 넓은 횡보 돌파(제한 없음)': e => e.score === 4 ? 2 : (e.score === 3 && !e.conds[3] && e.x.close > e.x.pivot && e.x.volRatio >= 1.4) ? 1 : null,
  'E 4/4 + 3/4 전부': e => e.score === 4 ? 2 : e.score === 3 ? 1 : null,
  'F 4/4 + RS 60~70': e => e.score === 4 ? 2 : (e.score === 3 && !e.conds[2] && e.x.rs >= 60) ? 1 : null,
  'G 4/4 + 거래량 1.2~1.4배': e => e.score === 4 ? 2 : (e.score === 3 && !e.conds[3] && e.x.close > e.x.pivot && e.x.depth <= 10 && e.x.volRatio >= 1.2) ? 1 : null,
};
for (const M of ['KR', 'US']) {
  const d = JSON.parse(fs.readFileSync('/home/claude/' + M + '.json'));
  const stocks = d.stocks.filter(s => s.bars.length > 300 && !(M === 'KR' && !String(s.symbol).endsWith('0'))).map(s => ({ symbol: String(s.symbol), market: M, bars: s.bars }));
  E.attachRS(stocks, d.index && d.index.bars);
  console.log('\n== ' + M);
  for (const [name, rule] of Object.entries(RULES)) {
    const L = [];
    for (const s of stocks) {
      const ind = E.compute(s.bars); ind._mk = M; const n = ind.c.length;
      for (let i = 253; i < n - 1; i++) {
        const e = E.evaluate(ind, i, 'pro|minervini', cfg); if (!e.ready) continue;
        const pr = rule(e); if (pr == null) continue;
        const tr = E._h.simCustom(ind, i, S, M, cfg); if (!tr || tr.skipped || tr.open) continue;
        tr.symbol = s.symbol; tr.entryDate = ind.dates[tr.entryIdx]; tr.exitDate = ind.dates[tr.exitIdx]; tr.score = pr * 1000 + ind.v[i] / (ind.volAvg20[i - 1] || 1); tr.pr = pr;
        L.push(tr); i = tr.exitIdx;
      }
    }
    const P = E.portfolio(L, { seed: 1e6, riskPct: 1, capPct: 30, maxPos: 3, fractional: M === 'US' });
    const dates = L.map(t => t.entryDate).sort(), mid = dates[Math.floor(dates.length * 0.5)];
    const h1 = E.portfolio(L.filter(t => t.entryDate < mid), { seed: 1e6, riskPct: 1, capPct: 30, maxPos: 3, fractional: M === 'US' });
    const h2 = E.portfolio(L.filter(t => t.entryDate >= mid), { seed: 1e6, riskPct: 1, capPct: 30, maxPos: 3, fractional: M === 'US' });
    const add = L.filter(t => t.pr === 1), mr = a => a.length ? (a.reduce((x, t) => x + t.r, 0) / a.length).toFixed(2) : '-';
    console.log(name.padEnd(30), '거래', String(L.length).padStart(5), '(추가분', String(add.length).padStart(4), '평균R', mr(add) + ')', ' 계좌 CAGR', (P.cagr * 100).toFixed(1).padStart(5) + '%', 'MDD', (P.mdd * 100).toFixed(1).padStart(5) + '%', '실제 산 횟수', P.taken, '| 앞절반', (h1.cagr * 100).toFixed(1) + '%', '뒤절반', (h2.cagr * 100).toFixed(1) + '%', ' 기간', P.first, '~');
  }
}
