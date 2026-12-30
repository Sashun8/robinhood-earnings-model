// Monetary amounts are USD millions. Round floating point noise only.
const Model = (() => {
  const clean = n => Math.round(n * 1e8) / 1e8;
  const sum = values => clean(values.reduce((a,b) => a+b, 0));
  const pct = (a,b) => b > 0 ? (a / b - 1) * 100 : null;
  const lines = {
    revenue:'Revenue', interest:'Net interest revenue', balance:'Remaining revenue',
    contracts:'Customer contracts¹', opex:'Operating expenses', brokerage:'Brokerage, exchange & clearing',
    marketing:'Marketing', admin:'General & administrative', otherCost:'Other operating costs',
    residual:'Remaining expenses', sbc:'Share-based compensation¹', operating:'Revenue less OpEx',
    other:'Other nonoperating income', tax:'Income tax expense', nci:'Redeemable noncontrolling interest',
    recon:'Unclassified impact', net:'Net income', margin:'Net margin', adjustments:'Net adjustments'
  };
  function enrich(r) {
    const operating = clean(r.revenue - r.opex);
    const adjustments = clean(r.net - operating);
    return {...r, operating, adjustments, balance:clean(r.revenue - r.interest),
      residual:clean(r.opex - r.brokerage - r.marketing - r.admin - r.otherCost),
      recon:clean(adjustments - r.other + r.tax + (r.nci ?? 0)),
      margin:r.net / r.revenue * 100};
  }
  function bridge(a,b) {
    const delta = k => clean(b[k] - a[k]);
    // Combine attribution with the residual if either period lacks an NCI tag.
    const parts = [
      ['Net interest',delta('interest')], ['Remaining revenue',delta('balance')],
      ['Operating expenses',-delta('opex')], ['Other nonoperating',delta('other')],
      ['Income tax',-delta('tax')]
    ];
    if (a.nci != null && b.nci != null) {
      parts.push(['Noncontrolling interest',-delta('nci')]);
    }
    const rest = clean(delta('net') - sum(parts.map(p => p[1])));
    if (rest) parts.push(['Other & attribution',rest]);
    let level = a.net;
    return parts.map(([label,value]) => {
      const start = level;
      level = clean(start + value);
      return {label,value,start,end:level};
    });
  }
  const drivers = {
    interest:'Net interest', balance:'Remaining revenue', opex:'Operating expenses',
    adjustments:'Net adjustments'
  };
  function quantile(values,p) {
    const sorted = [...values].sort((a,b) => a-b);
    const pos = (values.length-1)*p, left = Math.floor(pos);
    return clean(sorted[left]+(sorted[Math.ceil(pos)]-sorted[left])*(pos-left));
  }
  function cases(sample) {
    const levels = sample.slice(-5).map(r => ({...r, balance:r.revenue-r.interest,
      adjustments:r.net-r.revenue+r.opex}));
    const result = {Low:{}, Base:{}, High:{}};
    for (const k of Object.keys(drivers)) {
      const series = levels.slice(1).map((r,i) => k === 'adjustments' ? r[k] : r[k]-levels[i][k]);
      result.Base[k] = quantile(series,0.5);
      result.Low[k] = quantile(series,k === 'opex' ? 0.75 : 0.25);
      result.High[k] = quantile(series,k === 'opex' ? 0.25 : 0.75);
    }
    return result;
  }
  function forecast(start, period, assumptions) {
    const q = Number(period[1]), year = Number(period.slice(-4));
    return [1,2,3,4].map(h => {
      const level = (v,k) => Math.max(0,clean(v + h*assumptions[k]));
      const interest = level(start.interest,'interest');
      const balance = level(start.revenue-start.interest,'balance');
      const opex = level(start.opex,'opex');
      const revenue = clean(interest+balance), operating = clean(revenue-opex);
      const adjustments = assumptions.adjustments, net = clean(operating+adjustments);
      return {period:'Q'+((q+h-1)%4+1)+' '+(year+Math.floor((q+h-1)/4)),
        revenue,interest,balance,opex,operating,adjustments,net,margin:revenue ? net/revenue*100 : null};
    });
  }
  function backtest(data,horizon,metric) {
    const scores = data.windows.filter(w => w.index+horizon<data.rows.length).map(w => {
      const start = w.sample.at(-1), origin = data.rows[w.index].period;
      const target = data.rows[w.index+horizon];
      const estimate = forecast(start, origin, cases(w.sample).Base)[horizon-1][metric];
      const actual = target[metric];
      return {origin, filed:w.filed, period:target.period, estimate, actual,
        error:clean(estimate-actual), flatError:clean(start[metric]-actual)};
    });
    const mae = k => sum(scores.map(r => Math.abs(r[k])))/scores.length;
    return {scores, mae:mae('error'), flat:mae('flatError')};
  }
  return {enrich,lines,drivers,bridge,cases,forecast,backtest,sum,pct,clean};
})();
if (typeof module !== 'undefined') module.exports = Model;
