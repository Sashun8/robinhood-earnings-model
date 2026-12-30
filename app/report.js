'use strict';
const data = window.HOOD;
const rows = data.rows.map(Model.enrich);
const latest = rows.at(-1);
const presets = Model.cases(rows);
const state = {quarter:rows.length-1, range:12, from:rows.length-2, to:rows.length-1,
  scenario:'Base', assumptions:{...presets.Base}, horizon:1, metric:'revenue'};
const $ = id => document.getElementById(id);
const number = (n, digits=3) => Math.abs(n).toLocaleString('en-US',{maximumFractionDigits:digits});
const sign = n => n < 0 ? '−' : n > 0 ? '+' : '';
const money = (n, signed=false) => (signed ? sign(n) : n<0?'−':'')+'$'+number(n)+'m';
const amount = (n,signed=false) => n==null?'—':(signed ? sign(n) : n<0?'−':'')+number(n);
const percent = n => n==null?'—':(n<0?'−':'')+Math.abs(n).toFixed(1)+'%';
const cell = (r,k) => k==='margin' ? percent(r[k]) : amount(r[k]);
function change(r,prev,k) {
  if (!prev || r[k]==null || prev[k]==null) return '—';
  const points = k==='margin';
  const n = points ? r[k]-prev[k] : Model.pct(r[k],prev[k]);
  return n==null?'NM':sign(n)+Math.abs(n).toFixed(1)+(points?' pp':'%');
}
const opts = (values,selected) => values.map(([v,label]) =>
  `<option value="${v}" ${v===selected?'selected':''}>${label}</option>`).join('');
const quarters = (id,label) => `<select aria-label="${label}" id="${id}">${opts(rows.map((r,i)=>[i,r.period]).reverse(),state[id])}</select>`;
const segments = (id,values,selected,label) => `<div class="segments" role="group" aria-label="${label}" id="${id}">${values.map(v=>
  `<button aria-pressed="${v===selected}" data-choice="${v}">${v}</button>`).join('')}</div>`;
const heading = (title,meta,tools='') => `<div class="heading"><div><h1>${title}</h1><p class="meta">${meta}</p></div>${tools}</div>`;
const lead = (eyebrow,title,copy,meta,tools) => `<div class="heading lead"><div class="row"><div class="eyebrow">${eyebrow}</div>${tools}</div><h1>${title}</h1><p class="deck">${copy}</p><p class="meta">${meta}</p></div>`;
const table = (heads,body,cls='') => `<div class="scroll" tabindex="0" role="region" aria-label="${heads[0]} table"><table class="${cls}"><thead><tr>${heads.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
function tr(label,values,cls='',highlight=-1) {
  return `<tr class="${cls}"><th scope="row">${label}</th>${values.map((v,i)=>`<td class="${i===highlight?'current':''}">${v}</td>`).join('')}</tr>`;
}

function kpis(i) {
  const r=rows[i];
  return '<div class="kpis">'+['revenue','opex','net','margin'].map(k=>{
    const delta = (lag,label) => {
      const diff=change(r,rows[i-lag],k);
      return `<span><b class="${diff.startsWith('+')?'up':''}">${diff}</b> ${label}</span>`;
    };
    return `<div class="kpi"><h3>${Model.lines[k]}</h3><div class="big">${k==='margin'?percent(r[k]):money(r[k])}</div>
      <div class="numbers">${delta(1,'QoQ')}${delta(4,'YoY')}</div></div>`;
  }).join('')+'</div>';
}

function plot(series,mini=false) {
  const n=series.length;
  const values=series.flatMap(r=>mini?[r.net]:[r.revenue,r.opex]);
  const rawStep=(Math.max(0,...values)-Math.min(0,...values))/4;
  const power=10**Math.floor(Math.log10(rawStep||1));
  const step=([1,1.5,2,2.5,3,4,5,6,8,10].find(x=>x*power>=rawStep)||10)*power;
  const low=Math.floor(Math.min(...values,0)/step)*step;
  const high=Math.ceil(Math.max(...values,0)/step)*step;
  const y=v=>100*(high-v)/(high-low||1);
  let html='';
  for(let tick=low;tick<=high;tick+=step) {
    if(mini && tick!==0) continue;
    html+=`<div class="gridline ${tick===0?'zero':''}" style="top:${y(tick)}%">${mini?'':'<span>'+number(tick)+'</span>'}</div>`;
  }
  if (!mini) {
    const points=series.map((r,i)=>[100*(i+.5)/n,y(r.opex)].join(',')).join(' ');
    html+=`<svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="${points}" stroke="currentColor" fill="none" style="color:var(--ink)" stroke-width="2.2" vector-effect="non-scaling-stroke"/></svg>`;
  }
  html+=series.map((r,i)=>{
    const v=mini?r.net:r.revenue, last=i===n-1;
    const text=mini?'Net income '+money(v):'Revenue '+money(v)+'<br>Operating expenses '+money(r.opex);
    const label=r.period.slice(0,2)+' ’'+r.period.slice(-2);
    const skip=n>12?2:1, back=n-1-i;
    let tick='';
    if(mini ? (i===0||last) : back%skip===0) {
      const cls=back%2?'sparse':back%4?'thin':n>12&&back%8?'wide':'';
      tick=`<span class="tick ${n>6?cls:''}" ${mini&&i===0&&!last?'style="left:0;transform:none"':''}>${mini?r.period:label}</span>`;
    }
    return `<div role="img" tabindex="${last?0:-1}" class="col ${i>=n/2?'right':''}" style="left:${100*i/n}%;width:${100/n}%" aria-label="${r.period}, ${text.replace('<br>',', ')}">
      <div class="bar" style="height:${Math.abs(y(0)-y(v))}%;top:${Math.min(y(0),y(v))}%"></div>
      ${mini?'':`<i class="dot" style="top:${y(r.opex)}%"></i>`}
      ${last&&!mini?`<span class="value" style="bottom:${100-y(v)}%">${number(v,1)}</span>`:''}
      ${tick}<div class="tip"><b>${r.period}</b><br>${text}</div></div>`;
  }).join('');
  return `<div class="plot ${mini?'mini':''}" role="group" aria-label="${mini?'Net income':'Revenue and operating expenses'} by quarter. Left and right arrow keys move between quarters.">${html}</div>`;
}

// Headlines use whole millions. The tables keep the filed precision.
const whole=n=>money(Math.round(n));
const verb=n=>!Math.round(n)?'was flat':(n>0?'rose ':'fell ')+whole(Math.abs(n));
const noted=(a,b)=>a?.period===NOTES.from&&b.period===NOTES.to;
// The first line of the page: what happened, in one sentence.
function finding(i) {
  const r=rows[i],prev=rows[i-1];
  if(!prev) return `Net income was ${whole(r.net)} on revenue of ${whole(r.revenue)} in ${r.period}.`;
  if(noted(prev,r)) return NOTES.headline;
  const net=Model.clean(r.net-prev.net),revenue=Model.clean(r.revenue-prev.revenue);
  return `Net income ${verb(net)} to ${whole(r.net)} in ${r.period}, ${net*revenue<0?'while':'and'} revenue ${verb(revenue)}.`;
}
function deck(i) {
  const r=rows[i],prev=rows[i-1];
  if(!prev) return 'This is the first quarter in the data, so there is nothing earlier to compare it with.';
  let text=`Revenue less operating expenses went from ${whole(prev.operating)} to ${whole(r.operating)}. Other nonoperating income went from ${whole(prev.other)} to ${whole(r.other)}.`;
  if(noted(prev,r)) text+=' Most of that swing came from Robinhood’s listed venture funds. It stopped controlling the first one in June.';
  return text;
}
function trendAside(i) {
  const r=rows[i],year=rows[i-4];
  return `<aside><h2>Net income</h2><p>${money(r.net)}, or ${percent(r.margin)} of revenue${year?`. A year earlier it was ${money(year.net)}, or ${percent(year.margin)}`:''}.</p>
    ${plot(rows.slice(Math.max(0,i-11),i+1),true)}</aside>`;
}
// Beside the bridge: the filing's own split where it has been read, otherwise the largest step.
function why(a,b,steps) {
  if(!noted(a,b)) {
    const largest=[...steps].sort((x,y)=>Math.abs(y.value)-Math.abs(x.value))[0];
    if(!largest?.value) return '<div class="eyebrow">Largest step</div><h3>No change between these quarters.</h3>';
    return `<div class="eyebrow">Largest step</div><h3>${largest.label}: ${money(largest.value,true)}</h3>
      <p>The SEC facts file gives the amount but not the reason. The Q2 to Q3 2026 comparison adds the explanation from the filings.</p>`;
  }
  const totals=[a.other,b.other];
  const rest=[1,2].map(k=>Model.clean(totals[k-1]-Model.sum(NOTES.other.map(r=>r[k]))));
  const clean=[a,b].map((r,k)=>Model.clean(r.operating+r.other-Model.sum(NOTES.other.map(n=>n[k+1]))));
  const line=(label,x,y,cls='')=>`<tr class="${cls}"><th scope="row">${label}</th><td>${x?amount(x,true):'—'}</td><td>${y?amount(y,true):'—'}</td></tr>`;
  return `<div class="eyebrow">From the filings</div><h3>Why other income swung by ${money(Math.abs(b.other-a.other))}</h3>
    <table class="split-table"><thead><tr><th scope="col">USD millions</th><th scope="col">${a.period.slice(0,2)}</th><th scope="col">${b.period.slice(0,2)}</th></tr></thead><tbody>
    ${NOTES.other.map(r=>line(...r)).join('')}${line('Everything else, by subtraction',...rest)}${line('Other nonoperating income',...totals,'total')}</tbody></table>
    <p>Leave out the first two lines and income before tax would have risen from ${money(clean[0])} to ${money(clean[1])}. That is my arithmetic. Robinhood’s own adjusted EBITDA, which leaves them out along with other items, rose from ${money(NOTES.adjustedEbitda[0])} to ${money(NOTES.adjustedEbitda[1])}.</p>
    <p>Transaction-based revenue rose from ${money(NOTES.transactions[0])} to ${money(NOTES.transactions[1])}, about all of the gain in remaining revenue.</p>
    <p class="note">Sources: ${NOTES.filings.map(([name,,url])=>`<a href="${url}">${name}</a>`).join(', ')}, adjusted EBITDA tables, revenue tables and Note 4.</p>`;
}

function waterfall() {
  const a=rows[state.from],b=rows[state.to],steps=Model.bridge(a,b);
  const bars=[{label:a.period,start:0,end:a.net,value:a.net,total:true},...steps,
    {label:b.period,start:0,end:b.net,value:b.net,total:true}];
  const low=Math.min(0,...bars.map(r=>r.end)),high=Math.max(0,...bars.map(r=>r.end));
  const x=v=>2+96*(v-low)/(high-low||1);
  $('bridge').innerHTML=`<p class="note">Net income moved from ${money(a.net)} to ${money(b.net)} (${money(Model.clean(b.net-a.net),true)}). Each bar shows the impact on earnings.</p>
    <div class="waterfall">${bars.map((s,i)=>{
      const pos=x(Math.min(s.start,s.end)),width=Math.abs(x(s.start)-x(s.end));
      return `<div class="step ${s.total?'total':''}"><span>${s.label}</span>
        <div class="track"><i style="left:${x(0)}%"></i><b class="${s.total?'':s.value>0?'gain':'loss'}" style="left:${pos}%;width:${width}%;min-width:${s.value?2:0}px"></b>
        ${i===bars.length-1?'':`<em style="left:${x(s.end)}%"></em>`}</div>
        <span class="${s.total||!s.value?'':s.value>0?'blue':'red'}">${amount(s.value,!s.total)}</span></div>`;
    }).join('')}</div>`;
  $('why').innerHTML=why(a,b,steps);
}
const historyKeys=['revenue','interest','balance','contracts','opex','brokerage','marketing','admin','otherCost','residual','sbc','operating','other','tax','nci','recon','net','margin'];
function statement(i) {
  const r=rows[i],p=rows[i-1],y=rows[i-4],share=r.interest/r.revenue*100;
  const lines=historyKeys.filter(k=>[r,p,y].some(a=>a && a[k]!=null && (k!=='recon'||a[k])));
  return `<section><div class="row"><h2>Quarterly detail</h2><small>${r.period} · USD millions</small></div>
    <div class="mix"><div style="width:${share}%"></div></div>
    <div class="row note"><span class="blue">Net interest ${percent(share)}</span><span>Remaining revenue ${percent(100-share)}</span></div>
    ${table(['USD millions',r.period,p?.period||'Prior quarter','QoQ',y?.period||'Prior year','YoY'],lines.map(k=>{
      const cls=['revenue','opex','operating','net'].includes(k)?'total':['sbc','contracts'].includes(k)?'memo':'sub';
      return tr(Model.lines[k],[cell(r,k),cell(p||{},k),change(r,p,k),cell(y||{},k),change(r,y,k)],cls,0);
    }).join(''))}
    <p class="note">¹ Memo items are already included in totals. Remaining amounts are calculated by subtraction. A dash means unavailable. NM means the comparison base was zero or negative. Margin changes are in percentage points.</p></section>`;
}
function overview() {
  const i=state.quarter,r=rows[i],src=data.sources[r.refs.revenue[0][0]];
  $('main').innerHTML=lead(`Quarterly earnings · ${r.period}`,finding(i),deck(i),
    `${src.form} filed ${src.filed}${r.refs.revenue.length>1?' · Derived quarter':''} · Dollar amounts in millions`,quarters('quarter','Reporting quarter'))+
    kpis(i)+`<section><div class="row"><h2>What moved net income</h2><div class="controls">
        <label class="control">From ${quarters('from','Bridge start')}</label><label class="control">To ${quarters('to','Bridge end')}</label></div></div>
        <div class="split explain"><div id="bridge" aria-live="polite"></div><aside id="why"></aside></div></section>
      <section class="split"><div><div class="row"><h2>Revenue and expenses</h2>${segments('range',['8Q','12Q','20Q'],state.range+'Q','Quarters shown')}</div>
      <div class="legend"><span>Revenue</span><span>Operating expenses</span><small>USD millions</small></div><div id="trend"></div></div>${trendAside(i)}</section>`+statement(i);
  const trend=()=>{ $('trend').innerHTML=plot(rows.slice(Math.max(0,i-state.range+1),i+1)); };
  trend();
  waterfall();
  $('quarter').onchange=e=>{
    state.quarter=state.to=Number(e.target.value);
    state.from=Math.max(0,state.to-1);
    overview();
    $('quarter').focus({preventScroll:true});
  };
  for(const id of ['from','to']) $(id).onchange=e=>{state[id]=Number(e.target.value);waterfall();};
  $('range').onclick=e=>{
    if(!e.target.dataset.choice) return;
    state.range=parseInt(e.target.dataset.choice,10);
    for (const b of $('range').children) b.setAttribute('aria-pressed',b===e.target);
    trend();
  };
}

const forwardKeys=['revenue','interest','balance','opex','operating','adjustments','net','margin'];
const future=()=>Model.forecast(latest,latest.period,state.assumptions);
function totals(path) {
  const total={};
  for (const k of forwardKeys.slice(0,-1)) total[k]=Model.sum(path.map(r=>r[k]));
  total.margin=total.revenue?total.net/total.revenue*100:null;
  return total;
}
function projections() {
  const path=future(),total=totals(path);
  const next=path[0], moves=k=>money(Model.clean(next[k]-latest[k]),true);
  for(const k of Object.keys(Model.drivers)) {
    $('input-'+k).value=state.assumptions[k];
    $('value-'+k).textContent=money(state.assumptions[k],true);
  }
  for(const b of $('cases').children) b.setAttribute('aria-pressed',b.dataset.choice===state.scenario);
  const oneOff=Math.abs(next.adjustments-latest.adjustments)>Math.abs(next.operating-latest.operating)
    ? ` Most of this change is assumed, not operating: net adjustments were <span class="nw">${money(latest.adjustments)}</span> in ${latest.period} and this case uses <span class="nw">${money(next.adjustments)}</span>.` : '';
  $('projection').innerHTML=`<div class="row"><h2>${state.scenario} case</h2><small>USD millions · E = estimate</small></div>
    ${table(['Income model',...path.map(r=>r.period+'E'),'Next 4Q'],forwardKeys.map(k=>
      tr(Model.lines[k],[...path,total].map(r=>cell(r,k)),['revenue','net'].includes(k)?'total':'',4)).join(''))}
    <p class="note"><b>${next.period} vs ${latest.period}</b> · Revenue less OpEx ${moves('operating')} and net adjustments ${moves('adjustments')} bring the change in net income to ${moves('net')}.${oneOff}</p>
    <p class="note">Net adjustments combine all effects between revenue less expenses and net income. The model holds this dollar amount constant each quarter.</p>`;
}
function scores() {
  const {mae,flat,scores}=Model.backtest(data,state.horizon,state.metric);
  const diff=mae-flat;
  $('results').innerHTML=`<p class="meta">Across ${scores.length} forecasts, mean absolute error was <b>${money(Math.round(mae*10)/10)}</b> for the base case and <b>${money(Math.round(flat*10)/10)}</b> for a flat forecast. ${diff===0?'The two tied.':diff>0?'Holding the last quarter flat was more accurate.':'The base case was more accurate.'}</p>
    <div id="scores">${table(['Target quarter','Forecast from','Base estimate','Actual','Error','Flat error'],scores.reverse().map(r=>
      tr(r.period,[r.origin,amount(r.estimate),amount(r.actual),amount(r.error,true),amount(r.flatError,true)],'',3)).join(''))}</div>
    <p class="note">Error = estimate minus actual, in USD millions. A positive error means the estimate was too high. Each test recalculates the base case using facts available at that filing date. Slider edits affect only future estimates.</p>`;
}
const metrics=['revenue','opex','net'];
function verdict() {
  const grid=metrics.map(k=>[k,[1,2,3,4].map(h=>Model.backtest(data,h,k))]);
  const wins=grid.flatMap(g=>g[1]).filter(r=>r.mae<r.flat).length;
  const body=grid.map(([k,list])=>tr(Model.lines[k],list.map(r=>{
    const good=r.mae<r.flat;
    return `<span class="${good?'blue':'red'}"><b>${good?'Better':'Worse'}</b></span><small>${number(r.mae,0)} vs ${number(r.flat,0)}</small>`;
  }))).join('');
  return {wins,html:table(['Average miss, $m',...[1,2,3,4].map(h=>h+'Q ahead')],body,'verdict')};
}
function forecastPage() {
  const record=verdict();
  $('main').innerHTML=heading('Four-quarter forecast',`Use this to test assumptions, not to predict. In past quarters the base case beat “no change” in ${record.wins} of 12 tests, and lost on revenue one and two quarters ahead.`,
    segments('cases',['Low','Base','High'],state.scenario,'Forecast case'))+
    `<section class="split forecast"><div><h2>Assumptions</h2>
      <p class="note">From ${latest.period} actuals. Quarterly changes in dollars, except for the final adjustment. Select a case to restore its assumptions.</p>
      <div class="sliders">${Object.entries(Model.drivers).map(([k,label])=>{
        const bound=Math.max(...Object.values(presets).map(s=>Math.abs(s[k])))*2;
        return `<label class="slider"><span class="row"><span>${label}</span><output for="input-${k}" id="value-${k}"></output></span>
          <input aria-label="${label}" type="range" min="${-bound}" max="${bound}" step="0.25" id="input-${k}"></label>`;
      }).join('')}</div></div><div id="projection"></div></section>
      <section><h2>Track record against “no change”</h2>
      <p class="note">Each cell shows the base case’s average miss, then the average miss from repeating the last quarter. Samples are small: 15 to 18 forecasts each.</p>
      ${record.html}</section>
      <section><div class="row"><h2>Every past forecast</h2><div class="controls">
        <select id="metric" aria-label="Backtest metric">${opts(metrics.map(k=>[k,Model.lines[k]]),state.metric)}</select>
        <select id="horizon" aria-label="Forecast horizon">${opts([1,2,3,4].map(h=>[h,h+' quarter'+(h===1?'':'s')+' ahead']),state.horizon)}</select></div></div>
      <div id="results" aria-live="polite"></div></section>`;
  projections();
  scores();
  $('cases').onclick=e=>{
    const name=e.target.dataset.choice;
    if(!name) return;
    state.scenario=name;
    state.assumptions={...presets[name]};
    projections();
  };
  for(const k of Object.keys(Model.drivers)) $('input-'+k).oninput=e=>{
    state.assumptions[k]=Number(e.target.value);
    state.scenario='Custom';
    projections();
  };
  $('metric').onchange=e=>{state.metric=e.target.value;scores();};
  $('horizon').onchange=e=>{state.horizon=Number(e.target.value);scores();};
}

function references(r) {
  return Object.entries(r.refs).flatMap(([k,parts])=>parts.map(([accn,v],i)=>{
    const src=data.sources[accn];
    const span=parts.length===1?r.period:r.period.startsWith('Q4')?['FY','− 9M'][i]:['H1','− Q2'][i];
    return [Model.lines[k].replace('¹',''),v,span,src.form,src.filed,accn,data.tags[k]];
  }));
}
const refHeads=['Line','USD m','Period','Form','Filed','Accession','US GAAP tag'];
function sources() {
  const r=rows[state.quarter];
  $('main').innerHTML=heading('Sources & method',`SEC Company Facts · ${data.company} · CIK ${String(data.cik).padStart(10,'0')}`)+
    `<section class="method">
      <div><h3>Coverage</h3><p>Every figure in the tables, charts and forecast comes from the December 29, 2026 snapshot of hood-companyfacts.json. The only exception is the Q2 to Q3 2026 explanation, read by hand from the two 10-Qs linked beside it. The snapshot provides ${rows.length} consecutive quarters from ${rows[0].period} through ${latest.period}. All monetary figures use USD millions.</p></div>
      <div><h3>Filing selection</h3><p>For each US GAAP tag and exact date span, use the latest filing, including amendments and later comparatives. Accession breaks date ties. Q4 equals full year less nine months. Q1 2020 equals six months less Q2. Filed standalone 2021 quarters sum to $1m above annual amounts for both tax and other nonoperating income.</p></div>
      <div><h3>Revenue and costs</h3><p>Remaining revenue equals total less net interest. The file lacks a consistent quarterly split by transaction type, including options and crypto. Customer contracts appear only where available. Remaining expenses equal total less the four displayed cost lines. A separate quarterly technology line is unavailable. Expensed share-based compensation excludes capitalized amounts and is already in expenses.</p></div>
      <div><h3>Earnings bridge</h3><p>Net income uses NetIncomeLoss. Net margin divides it by revenue. The bridge adds changes in revenue and other income and subtracts changes in expenses, tax and noncontrolling interest where tagged. Unclassified impact is the remaining difference. If either attribution tag is missing, the bridge combines attribution and the residual.</p></div>
      <div><h3>Assumptions and scenarios</h3><p>From five actual quarters, calculate four sequential dollar changes for net interest, remaining revenue and operating expenses. The base case repeats each median change, flooring projected levels at zero. Net adjustments use the median of the last four quarterly levels of net income minus revenue plus expenses.</p></div>
      <div><h3>What the range means</h3><p>Low uses the 25th percentile for revenue changes and net adjustments, and the 75th for expense changes. High reverses those choices. Percentiles interpolate between sorted observations. These are stress cases. Four changes cannot establish probabilities or capture seasonality, market shocks or unusual tax benefits.</p></div>
      <div><h3>Historical tests</h3><p>Starting with Q1 2022, refit at each quarter’s first revenue filing using only values filed by then. Compare each available horizon with the latest filed outcome. The flat benchmark repeats the last known value. Mean absolute error averages the size of misses without offsetting their signs. Longer horizons have fewer observations.</p></div>
      <div><h3>Export and precision</h3><p>Overview exports the full quarterly history. Forecast exports the active assumptions, projections and selected backtest. This page exports the selected quarter’s filing references. CSV monetary values are in millions. Margins are percentages. Blank fields indicate unavailable or inapplicable values. Changes use unrounded amounts.</p></div>
    </section>
    <section><div class="row"><h2>Filing references</h2>${quarters('quarter','Reference quarter')}</div>
      <p class="note">${r.period} · Source amounts before subtraction. The minus sign in the period column identifies the amount to subtract.</p>
      ${table(refHeads,references(r).map(([label,v,...rest])=>tr(label,[amount(v),...rest])).join(''),'trace')}</section>`;
  $('quarter').onchange=e=>{
    state.quarter=state.to=Number(e.target.value);
    state.from=Math.max(0,state.to-1);
    sources();
    $('quarter').focus({preventScroll:true});
  };
}

function page() {
  return ['#forecast','#sources'].includes(location.hash)?location.hash.slice(1):'overview';
}
function csvRows(view) {
  const labels=keys=>keys.map(k=>k==='margin'?'Net margin (%)':Model.lines[k].replace('¹','')+' (USD m)');
  const values=(r,keys)=>keys.map(k=>r[k]==null?'':Model.clean(r[k]));
  if(view==='sources') return [['Quarter',...refHeads],...references(rows[state.quarter]).map(r=>[rows[state.quarter].period,...r])];
  if(view==='forecast') {
    const a=state.assumptions;
    const headers=['Case','Origin','Target','Horizon (quarters)','Interest change (USD m)','Remaining revenue change (USD m)','OpEx change (USD m)',...labels(forwardKeys),'Test metric','Estimate (USD m)','Actual (USD m)','Error (USD m)','Flat error (USD m)','Origin filing'];
    const estimates=future().map((r,i)=>[state.scenario,latest.period,r.period,i+1,a.interest,a.balance,a.opex,...values(r,forwardKeys),'','','','','',data.windows.at(-1).filed]);
    const tests=Model.backtest(data,state.horizon,state.metric).scores.map(r=>['Base backtest',r.origin,r.period,state.horizon,'','','',...forwardKeys.map(()=>''),Model.lines[state.metric],r.estimate,r.actual,r.error,r.flatError,r.filed]);
    return [headers,...estimates,...tests];
  }
  return [['Quarter',...labels(historyKeys)],...rows.map(r=>[r.period,...values(r,historyKeys)])];
}
function download() {
  const text=csvRows(page()).map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');
  const url=URL.createObjectURL(new Blob(['\uFEFF',text,'\r\n'],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');
  a.href=url;
  a.download='HOOD-'+page()+'-'+(page()==='forecast'?state.scenario:rows[state.quarter].period.replace(' ','-'))+'.csv';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function render() {
  const view=page();
  for (const a of document.querySelectorAll('nav a')) {
    if(a.hash==='#'+view) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  document.title={overview:'Quarterly earnings',forecast:'Forecast',sources:'Sources & method'}[view]+' · Robinhood Markets';
  $('export').title={overview:'All actual quarters',forecast:'Current forecast and selected backtest',sources:'Selected quarter references'}[view];
  ({overview,forecast:forecastPage,sources})[view]();
}
$('export').onclick=download;
$('skip').onclick=e=>{e.preventDefault();$('main').focus();};
// Each chart is one tab stop. Arrow keys, Home and End move between its quarters.
$('main').onkeydown=e=>{
  const col=e.target.closest?.('.col');
  if(!col) return;
  const cols=[...col.parentNode.querySelectorAll('.col')],i=cols.indexOf(col);
  const next={ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:cols.length-1}[e.key];
  if(next===undefined) return;
  e.preventDefault();
  const target=cols[Math.min(cols.length-1,Math.max(0,next))];
  col.tabIndex=-1; target.tabIndex=0; target.focus();
};
window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0);});
render();
