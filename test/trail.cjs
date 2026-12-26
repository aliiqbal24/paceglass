const {test}=require('node:test');
const a=require('node:assert/strict');
const Pace=require('../web/core.js'),Trail=require('../web/trail.js');
test('Offsets recover the estimate without either absolute height',()=>{
 for(let n=0;n<1000;n++){
  let first=n*13, seed=n+22;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  let points=Array.from({length:15},(_,i)=>({sec:first+i*54,local:80154320+Math.floor(rnd()*5)+14*i,tip:80156489+Math.floor(rnd()*5)+i}));
  if(n%3===0)points.slice(8).forEach(p=>p.local-=133);
  const data={stage:n%2?'Header':'Block',version:'1.6.24',sample:n%3===0,points};
  const link=Trail.encode(data), rebuilt=Trail.decode(link);
  a.equal(rebuilt.stage,data.stage);a.equal(rebuilt.sample,data.sample);
  a.equal(rebuilt.points.length,12);a.equal(rebuilt.points[0].sec,0);
  a.ok(!link.includes(data.version));a.ok(!link.includes('80154'));a.ok(!link.includes('80156'));
  a.deepEqual(Pace.estimate(rebuilt.points),Pace.estimate(points.slice(-12)));
  a.equal(Trail.encode(rebuilt),link)
 }
});
test('Invalid replays are rejected and cannot switch a demo into a real session',()=>{
 for(const s of ['#','<iframe>','#gap1-BM-0.3.0_01.2.1','#gap1-HE-0.3.0_0.7.7','#gap1-HE-0.3.0_1.7.9999999999','#gap1-HE-0.3.0_1.7.7\n','#gap1-BM-0.1.0_1.7.7_EXTRA','X'.repeat(4021)]){
 a.throws(()=>Trail.decode(s))}
 a.equal(Trail.decode(Trail.encode(Pace.demo('stall'))).sample,true)
});
