const assert = require('node:assert/strict');
const m = require('./model.js');
const d = require('./data.json');
const rows = d.rows.map(m.enrich);
const last = rows.at(-1);
const notes = require('./notes.js');
for (const a of rows) {
  assert.equal(m.sum([a.interest,a.balance]),a.revenue);
  assert.equal(m.sum([a.brokerage,a.marketing,a.admin,a.otherCost,a.residual]),a.opex);
  assert.equal(m.sum([a.operating,a.other,-a.tax,-(a.nci??0),a.recon]),a.net);
  for (const b of rows) {
    const steps=m.bridge(a,b);
    assert.equal(steps.at(-1).end,b.net);
    assert.equal(m.sum([a.net,...steps.map(s=>s.value)]),b.net);
  }
}
assert.deepEqual(m.bridge(rows.at(-2),last).map(s=>s.value),[26,90,-5,-195,-13,4]);
assert.equal(m.pct(10,-1),null);
const c=m.cases(rows);
assert.deepEqual(c.Base,{interest:-9.5,balance:72,opex:14,adjustments:-53});
const [low,base,high]=[c.Low,c.Base,c.High].map(a=>m.forecast(last,last.period,a));
assert.deepEqual(base.map(r=>r.period),['Q4 2026','Q1 2027','Q2 2027','Q3 2027']);
assert.deepEqual(base.map(r=>r.net),[680.5,729,777.5,826]);
base.forEach((r,i)=>assert.ok(low[i].net<=r.net && r.net<=high[i].net));
for (const k of ['revenue','opex','net']) for (const h of [1,2,3,4]) {
  const {scores,mae}=m.backtest(d,h,k);
  assert.equal(scores.length,19-h);
  assert.equal(scores.at(-1).actual,last[k]);
  assert.ok(Math.abs(mae-scores.reduce((n,r)=>n+Math.abs(r.estimate-r.actual),0)/scores.length)<1e-8);
  // Alter the outcome and confirm the forecast for it is unchanged.
  const copy=structuredClone(d);
  copy.rows.at(-1)[k]+=100;
  assert.equal(m.backtest(copy,h,k).scores.at(-1).estimate,scores.at(-1).estimate);
}
// The hand-read filing note must agree with the extracted facts it explains.
const [q2,q3]=[notes.from,notes.to].map(p=>rows.find(r=>r.period===p));
assert.equal(m.clean(q3.operating-q2.operating),111);
assert.equal(m.clean(q3.net-q2.net),-93);
[q2,q3].forEach((r,k)=>{
  const rest=m.clean(r.other-m.sum(notes.other.map(n=>n[k+1])));
  assert.ok(Math.abs(rest)<10,'Most of other income should be explained');
  assert.ok(notes.transactions[k]<r.balance);
  assert.equal(r.refs.other[0][0],notes.filings[k][1]);
});
console.log('Passed the filing note, 729 bridges, historical rollups, case ordering, base path and 12 backtest series.');
