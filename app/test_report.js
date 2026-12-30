// Exercise the actual event handlers and CSV generation without a browser.
const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const nodes={};
function get(id) {
  assert.ok(nodes[id], 'Missing element '+id);
  return nodes[id];
}
function register(id) {
  nodes[id]={children:[],focus(){}, set innerHTML(s) {
    this.html=s;
    assert.doesNotMatch(s,/NaN|undefined|Infinity/);
    for(const match of s.matchAll(/ id="([^"]+)"/g)) register(match[1]);
    for(const match of s.matchAll(/id="(range|cases)">([\s\S]*?)<\/div>/g)) {
      get(match[1]).children=Array.from(match[2].matchAll(/data-choice="([^"]+)"/g),
        m=>({dataset:{choice:m[1]},setAttribute(k,v){this[k]=v;}}));
    }
  }};
}
const read=name=>fs.readFileSync(__dirname+'/'+name,'utf8');
const html=read('index.html');
assert.doesNotMatch(html,/https?:\/\//);
for(const match of html.matchAll(/ id="([^"]+)"/g)) register(match[1]);
let saved;
const ctx=vm.createContext({document:{getElementById:get,querySelectorAll:()=>[],
  createElement:()=>({click(){saved.name=this.download;}})},location:{hash:''},
  window:{addEventListener(){},scrollTo(){}}, Blob,URL:{createObjectURL(blob){saved={blob};return 'blob:test';}},setTimeout(){}});
const run=code=>vm.runInContext(code,ctx);
for(const match of html.matchAll(/src="([^"]+)"/g)) run(read(match[1]));
const change=(id,value)=>get(id).onchange({target:{value}});
const click=(id,pos)=>get(id).onclick({target:get(id).children[pos]});
function checkCSV(view,length) {
  const csv=run('csvRows("'+view+'")');
  assert.equal(csv.length,length);
  assert.ok(csv.every(r=>r.length===csv[0].length));
  get('export').onclick();
  assert.ok(saved.blob.size>100 && saved.name.endsWith('.csv'));
  return csv;
}
assert.match(get('main').html,/earned \$111m more in Q3 2026, but net income fell \$93m/);
assert.match(get('why').html,/from \$580m to \$692m/);
change('from',22);
assert.doesNotMatch(get('why').html,/Ventures/);
change('from',25);
assert.match(get('bridge').html,/−195/);
checkCSV('overview',28);
for(let i=0;i<27;i++) {
  change('quarter',i);
  click('range',2);
  change('from',26-i);
  change('to',i);
  assert.ok(get('trend').html.includes('polyline'));
}
run("location.hash='#forecast';render()");
for(let j=0;j<3;j++) click('cases',j);
get('input-interest').oninput({target:{value:'15'}});
assert.match(get('projection').html,/Custom case/);
assert.match(get('main').html,/beat “no change” in 6 of 12 tests/);
for(const metric of ['revenue','net','opex']) for(let h=1;h<=4;h++) {
  change('metric',metric);
  change('horizon',h);
  assert.equal(checkCSV('forecast',24-h)[1][4],15);
}
click('cases',1);
assert.match(get('projection').html,/680.5/);
run("location.hash='#sources';render()");
for(let i=0;i<27;i++) {
  change('quarter',i);
  const count=run('references(rows[state.quarter]).length');
  checkCSV('sources',1+count);
}
console.log('Passed report markup, selector and slider handlers, and CSV shape/download checks in a Node DOM stub.');
