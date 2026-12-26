const {test}=require('node:test');
const a=require('node:assert/strict');
const p=require('../web/core.js');
const E=list=>p.estimate(list.map(([local,tip],i)=>({sec:60*i,local,tip})));
test('Manual entry accepts exactly local / tip',()=>{
 a.deepEqual(p.parsePair(' 80410 / 80600 '),{local:80410,tip:80600});
 for(const x of ['80%','10000000000 / 20000000000','100/99','9000/0','1.8/2','peer 1/42','<src>1/2','1/2 secret','-2/7'])a.throws(()=>p.parsePair(x))
});
test('Paste rejects private log lines, duplicate seconds and oversized batches',()=>{
 a.throws(()=>p.parseBatch('0, 1 / 25\n[08:00] full logs'));
 a.throws(()=>p.parseBatch('0, 1 / 25\n0, 2 / 25'));
 a.throws(()=>p.parseBatch(Array.from({length:121},(_,i)=>i+', 0 / 50').join('\n')));
 a.throws(()=>p.parseBatch('604801, 1 / 2'));
});
test('Rates account for a moving tip and unequal sample spacing',()=>{
 const v=p.estimate(p.parseBatch('0, 100 / 300\n15, 112 / 302\n90, 172 / 312'));
 a.equal(v.pace,40);a.equal(v.gap,140);a.equal(p.eta(v),'3–4 min');
});
test('Sparse readings suppress estimates',()=>{
 a.equal(p.estimate([]).status,'Ready to log');
 a.equal(E([[1,100],[4,110]]).pace,null);
 a.equal(p.estimate(p.parseBatch('0, 100 / 300\n7, 110 / 302\n18, 142 / 312')).eta,null)
});
test('No projection on flat tail, receding tip or sudden rate swing',()=>{
 a.equal(p.estimate(p.demo('stall').points).status,'No local change');
 a.equal(E([[1,99],[2,100],[3,101]]).status,'Not closing');
 a.equal(E([[10,300],[11,300],[220,300]]).status,'Uneven pace');
});
test('No ETA for complete stage',()=>{
 const v=E([[20,20]]);a.equal(v.status,'At the tip');a.equal(p.eta(v),'Complete');
});
test('Decrease in either counter resets the trend',()=>{
 for(const pair of [[5,100],[40,99]]){
   const v=E([[20,100],[30,100],pair]);a.equal(v.pace,null);a.equal(v.used,1);a.equal(v.status,'New baseline');
 }
 const v=E([[20,100],[30,100],[5,100],[15,100],[25,100]]);
 a.equal(v.reset,2);a.equal(v.pace,10)
});
test('Only the last six observations affect the estimate',()=>{
 const v=E([[0,1000],...[500,510,520,530,540,550].map(i=>[i,1000])]);
 a.equal(v.pace,10);a.equal(v.seconds,300);a.equal(v.used,6);
});
test('Report never serializes raw heights, pasted fields or clock times',()=>{
 const x=p.demo('steady');x.secret='DO_NOT_PRINT';
 const out=p.report(x);a.match(out,/EXAMPLE/);a.doesNotMatch(out,/DO_NOT_PRINT|429,515|428,761|429515|428761/);
 x.version='1.6.24 + private data';a.throws(()=>p.report(x))
});
test('One thousand synthetic trajectories recover the exact positive closing speed',()=>{
 for(let n=1;n<=1000;n++){
   const step=30+n%18,v=p.estimate(Array.from({length:6},(_,i)=>({local:200000+(n+1)*step*i,tip:500000+i*step,sec:i*step})));
   a.equal(v.pace,n*60);a(v.eta&&v.eta[0]<=v.eta[1])
 }
});
