// 계좌 결과의 운(같은 날 어떤 종목이 자리를 차지하나)을 줄이려고: 같은 날 후보 순서를 무작위로 300번 섞어 중앙값, 자리 3·5개
const E = require('/home/claude/engine.js'), fs = require('fs');
const cfg = Object.assign({}, E.DEFAULT_CFG, { costKR: 0.25, costUS: 0.1 });
const S = E.strat('pro|minervini');
const RULES = {
  'A 4/4만 (지금)': e => e.score === 4 ? 2 : null,
  'B 4/4 + 넓은 횡보 돌파(≤15%)': e => e.score === 4 ? 2 : (e.score === 3 && !e.conds[3] && e.x.close > e.x.pivot && e.x.volRatio >= 1.4 && e.x.depth <= 15) ? 1 : null,
  'C 4/4 + 넓은 횡보 돌파(≤20%)': e => e.score === 4 ? 2 : (e.score === 3 && !e.conds[3] && e.x.close > e.x.pivot && e.x.volRatio >= 1.4 && e.x.depth <= 20) ? 1 : null,
  'E 4/4 + 3/4 전부': e => e.score === 4 ? 2 : e.score === 3 ? 1 : null,
  'F 4/4 + RS 60~70': e => e.score === 4 ? 2 : (e.score === 3 && !e.conds[2] && e.x.rs >= 60) ? 1 : null,
};
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const q = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(p * (s.length - 1))]; };
for (const M of ['KR', 'US']) {
  const d = JSON.parse(fs.readFileSync('/home/claude/' + M + '.json'));
  const stocks = d.stocks.filter(s => s.bars.length > 300 && !(M === 'KR' && !String(s.symbol).endsWith('0'))).map(s => ({ symbol: String(s.symbol), market: M, bars: s.bars }));
  E.attachRS(stocks, d.index && d.index.bars);
  console.log('\n== ' + M + '  (300번 섞기: CAGR 중앙값 [하위10%~상위10%], MDD 중앙값)');
  for (const [name, rule] of Object.entries(RULES)) {
    const L = [];
    for (const s of stocks) {
      const ind = E.compute(s.bars); ind._mk = M; const n = ind.c.length;
      for (let i = 253; i < n - 1; i++) {
        const e = E.evaluate(ind, i, 'pro|minervini', cfg); if (!e.ready) continue;
        const pr = rule(e); if (pr == null) continue;
        const tr = E._h.simCustom(ind, i, S, M, cfg); if (!tr || tr.skipped || tr.open) continue;
        tr.symbol = s.symbol; tr.entryDate = ind.dates[tr.entryIdx]; tr.exitDate = ind.dates[tr.exitIdx]; tr.pr = pr; L.push(tr); i = tr.exitIdx;
      }
    }
    const out = [];
    for (const mp of [3, 5]) {
      const cg = [], md = [];
      for (let k = 0; k < 300; k++) { for (const t of L) t.score = t.pr * 1000 + rnd(); const P = E.portfolio(L, { seed: 1e6, riskPct: 1, capPct: mp === 3 ? 30 : 20, maxPos: mp, fractional: M === 'US' }); cg.push(P.cagr); md.push(P.mdd); }
      out.push('자리' + mp + ': ' + (q(cg, .5) * 100).toFixed(1) + '% [' + (q(cg, .1) * 100).toFixed(1) + '~' + (q(cg, .9) * 100).toFixed(1) + '] MDD ' + (q(md, .5) * 100).toFixed(1) + '%');
    }
    // 연도별 거래당 평균 수익(%)
    const yr = {}; for (const t of L) { const y = t.entryDate.slice(0, 4); (yr[y] = yr[y] || []).push(t.r * 10); }
    console.log(name.padEnd(28), out.join(' | '), '| 연도별 거래당 평균%', Object.keys(yr).sort().map(y => y.slice(2) + ':' + (yr[y].reduce((a, b) => a + b, 0) / yr[y].length).toFixed(1)).join(' '));
  }
}
