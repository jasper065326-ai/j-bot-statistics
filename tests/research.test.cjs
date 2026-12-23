const fs=require('fs'),assert=require('assert'),vm=require('vm');
const html=fs.readFileSync(__dirname+'/../research.html','utf8'),sand={module:{exports:{}}};
const scripts=[...html.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g)];for(const [,script] of scripts)new vm.Script(script);
vm.runInNewContext(html.match(/<script id="research-engine">([\s\S]*?)<\/script>/)[1],sand);
const J=sand.module.exports;
const m=JSON.parse(html.match(/const JB_MACRO = (.*?);<\/script>/)[1]);
const rows=m.dates.map((date,i)=>({date,v:Object.fromEntries(m.ids.map(k=>[k,m.series[k][i]]))}));
assert.equal(rows.length,131);assert.equal(m.ids.length,5);
for(let i=0;i<rows.length;i++){const dt=new Date(Date.UTC(2016,i,1));assert.equal(rows[i].date,dt.toISOString().slice(0,7))}
assert.equal(rows.filter(r=>r.v.UNRATE===null).length,1);assert.equal(rows.filter(r=>r.v.CPIAUCSL===null).length,1);
assert.equal(rows.at(-1).date,'2026-11');assert.equal(rows.at(-1).v.CPIAUCSL,337.196);
const result=m.ids.map(t=>{const r=J.research(rows,t,m.ids,true);assert(r.validationIndices.length>=20&&r.testIndices.length>=20);assert(r.board.every(x=>Number.isFinite(x.validation)&&Number.isFinite(x.test)));assert.equal(r.detail.length,r.testIndices.length);assert(r.detail.every(x=>Number.isFinite(x.actual)&&Number.isFinite(x.baseline)&&Number.isFinite(x.chosen)));assert(Math.abs(r.detail.reduce((sum,x)=>sum+x.error,0)/r.detail.length-r.selected.test)<1e-10);
 const modified=rows.map((row,i)=>({date:row.date,v:{...row.v,[t]:i>=r.late&&Number.isFinite(row.v[t])?row.v[t]*3:row.v[t]}}));assert.equal(J.research(modified,t,m.ids,true).selected.id,r.selected.id);
 return {target:t,selected:r.selected.name,validation:r.selected.validation,baseline:r.board[0].test,test:r.selected.test,improvement:(1-r.selected.test/r.board[0].test)*100,segment:r.stability,verified:r.verified,n:r.testIndices.length,features:r.candidateFit?.features,forecast:r.estimate?.prediction}});
assert.equal(result.filter(r=>r.verified).length,2); // fixed 2026-12-23 benchmark snapshot
const md=JSON.parse(html.match(/const JB_DATA = (.*?);<\/script>/)[1]);let r2=J.research(Array.from({length:7},(_,i)=>({date:String(2019+i),v:Object.fromEntries(Object.entries(md).map(([k,a])=>[k,a[i]]))})),'總療程',Object.keys(md),true);assert(!r2.verified);assert.equal(r2.estimate.prediction,35204030);
assert.throws(()=>J.parseCSV('date,a\n2020,1\n2021,1\n2021,2\n2023,1'));
let lines=['date,target,leading,noise'];for(let i=0;i<100;i++){const x=20+12*Math.sin(i*1.17)+i*.12,y=i?200+4*(20+12*Math.sin((i-1)*1.17)+(i-1)*.12):200;lines.push([String(1900+i),y,x,Math.cos(i*.43)].join(','))}
const d=J.parseCSV(lines.join('\n')),r=J.research(d.rows,'target',d.cols,false);assert(r.verified);assert(r.candidateFit.features.includes('leading'));
console.log(JSON.stringify(result,null,2));console.log('PASS: source data shape, complete holdout comparisons, selection isolation, old medical data, CSV model and invalid input, script syntax');
