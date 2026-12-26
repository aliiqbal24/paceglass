'use strict';
/* A fragment carries relative times, gaps and signed changes in the network tip.
 * The arbitrary offset used for local calculations never appears in the UI. */
const Trail = (()=>{
 const engine=typeof module!=='undefined'?require('./core.js'):Pace;
 const MAX=9999999999;
 function check(ok){if(!ok)throw Error('This replay is incomplete or unsupported. Ask for a fresh link.')}
 function encode({stage,points,sample}){
   engine.verify(points);check(points.length>=2&&['Header','Block'].includes(stage));
   const rows=points.slice(-12),start=rows[0];
   const data=rows.map(p=>[p.sec-start.sec,engine.gap(p),p.tip-start.tip].join('.'));
   return '#gap1-'+stage[0]+(sample?'E':'M')+'-'+data.join('_');
 }
 function decode(hash){
   check(typeof hash==='string'&&hash.length<=410);
   const match=/^#gap1-([BH])([EM])-([.0-9_-]+)$/.exec(hash);
   check(match&&match[0]===hash);
   const words=match[3].split('_');
   check(words.length>=2&&words.length<=12);
   const rows=words.map(w=>{
     check(/^\d{1,6}\.\d{1,10}\.-?\d{1,10}$/.test(w));
     const [sec,g,change]=w.split('.').map(Number);
     return {sec,g,change};
   });
   check(rows[0].sec===0&&rows[0].change===0);
   const origin=Math.max(...rows.map(p=>Math.max(1,p.g)-p.change));
   check(rows.every(p=>p.change+origin<=MAX));
   const points=rows.map(p=>({sec:p.sec,local:origin+p.change-p.g,tip:origin+p.change}));
   const out={stage:match[1]==='H'?'Header':'Block',sample:match[2]==='E',points:engine.verify(points)};
   check(encode(out)===hash);
   return out;
 }
 return {encode,decode};
})();
if(typeof module!=='undefined')module.exports=Trail;
