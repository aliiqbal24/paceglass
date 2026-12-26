'use strict';
const Pace = (() => {
 const limit = 120, maximum = 9999999999;
 const number = n=>n.toLocaleString('en-US');
 const median = nums=>{const a=nums.slice().sort((x,y)=>x-y),j=Math.floor(a.length/2);return a.length%2?a[j]:(a[j-1]+a[j])/2};
 const gap = p=>p.tip-p.local;
 const parsePair = text=>{
   const match=text.trim().match(/^(\d{1,10})\s*\/\s*(\d{1,10})$/);
   if(!match)throw Error('Enter only two whole heights separated by a slash, e.g. 80410 / 80600.');
   const [local,tip]=match.slice(1).map(Number);
   if(!tip||local>tip)throw Error('Check the heights. Use a positive tip at least as high as local.');
   return {local,tip};
 };
 function verify(points) {
   if(points.length>limit)throw Error('Keep the last 120 readings or begin a new session.');
   let prev=-1;
   for (const p of points){
     if(![p.sec,p.local,p.tip].every(Number.isSafeInteger)||p.sec<0||p.sec>604800||p.sec<=prev)throw Error('Use increasing whole seconds from 0 to 604800.');
     if(p.tip<1||p.tip>maximum||p.local<0||p.local>p.tip)throw Error('Check local and tip heights.');
     prev=p.sec;
   }
   return points;
 }
 function parseBatch(text){
   if(text.length>6000)throw Error('Too much text. Only paste your numbered height readings.');
   const lines=text.trim().split(/\r?\n/);
   return verify(lines.map((s,i)=>{
    const m=s.trim().match(/^(\d{1,6})\s*,\s*(.+)$/);
    if(!m)throw Error('Row '+(i+1)+' needs seconds, local / tip.');
    return {sec:+m[1],...parsePair(m[2])};
   }));
 }
 function estimate(points) {
   verify(points);
   let reset=0;
   for(let i=1;i<points.length;i++)if(points[i].local<points[i-1].local||points[i].tip<points[i-1].tip)reset=i;
   const rows=points.slice(reset).slice(-6),last=rows.at(-1);
   const out={gap:null,pace:null,eta:null,reset,used:rows.length,status:'Ready',seconds:0,quality:'neutral'};
   function say(status,note,quality='neutral'){return {...out,status,note,quality}}
   if(!last)return say('Ready to log','In Tari Universe, copy the two heights for one sync stage. Keep that stage for this session.');
   out.gap=gap(last);out.seconds=last.sec-rows[0].sec;
   if(!out.gap)return say('At the tip','The two heights match. A finished header stage can still be followed by block sync.','good');
   if(reset&&rows.length<3)return say('New baseline','A height went down. Only readings since that change count. Check that you’re still on the same stage.');
   if(rows.length<3||out.seconds<30)return say('Measuring','Take at least three readings over 30 seconds or more. Leave a minute between readings if you can.');
   const rates=[];
   for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++)rates.push(60*(gap(rows[i])-gap(rows[j]))/(rows[j].sec-rows[i].sec));
   const pace=median(rates);
   out.pace=pace;
   const tail=rows.slice(-3),before=tail[0];
   if(last.local===before.local){
     out.pace=null;
     return say('No local change','The last three readings show the same local height. Check the stage and connection, then take another reading.','warn')
   }
   if(gap(last)>=gap(before)){
     out.pace=null;
     return say('Not closing','The tip has kept up with local progress across the last three readings. An arrival time would be misleading.','warn');
   }
   if(pace<=0){
     out.pace=null;
     return say('Picking up','The last two intervals gained ground. Keep measuring until the recent trend confirms it.');
   }
   const ordered=rates.slice().sort((a,b)=>a-b);
   const slow=ordered[Math.floor((rates.length-1)*.25)],fast=ordered[Math.ceil((rates.length-1)*.75)];
   if(slow<=0||fast>slow*3)return say('Uneven pace','The pace varies too much to project an arrival. Keep logging this stage.','warn');
   out.eta=[out.gap/fast,out.gap/slow];
   return say('Catching up','The gap is shrinking even after accounting for the moving tip. Estimate applies to this stage only.','good');
 }
 function rate(n){return n===null?'—':n>0&&n<.1?'<0.1':number(Math.round(n*10)/10)}
 function time(sec){return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')}
 function eta(v){
   if(!v.eta)return v.gap===0?'Complete':'—';
   const [lo,hi]=v.eta;
   if(hi<1)return '<1 min';
   if(hi>=1440)return lo>=1440?'Over a day':'Up to '+Math.ceil(hi/1440)+'d';
   const hours=hi>=90,div=hours?60:1,unit=hours?' hr':' min';
   const a=Math.floor(lo/div),b=Math.ceil(hi/div);if(!a)return '<'+b+unit;
   return (a===b?'~'+a:a+'–'+b)+unit;
 }
 function report(session){
   const {stage,version,points,sample}=session;
   if(!/^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(version)&&version!=='')throw Error('Use a release number such as 1.6.24.');
   if(!['Block','Header'].includes(stage))throw Error('Check sync stage.');
   const v=estimate(points);
   if(!points.length)throw Error('Add a reading first.');
   const n=v.used;
   return [
    (sample?'EXAMPLE • ':'')+'Tari Universe'+(version?' v'+version:'')+' · '+stage+' sync',
    v.status+' · '+number(v.gap)+' behind at last reading',
    points.length+' readings · '+time(points.at(-1).sec-points[0].sec)+' elapsed (min:sec)',
    'Recent gaps · '+points.slice(-n).map(gap).map(number).join(' → '),
    v.reset?'A height decreased. Only the new segment is used.':'',
    v.pace!==null?'Net pace · '+rate(v.pace)+' '+stage.toLowerCase()+'s/min':'',
    v.eta?'Rough time left · '+eta(v)+' at this pace':'',
    'Paceglass · manual readings · independent of Tari'
   ].filter(Boolean).join('\n');
 }
 const profiles={
  steady:[1800,1650,1502,1340,1195,1043,897,754],
  stall:[1800,1650,1502,1340,1195,1043,1044,1045],
  moving:[1800,1650,1502,1340,1195,1196,1197,1198],
  old:[1800,1700,1605,1498,1401,1299,1198,1100],
 };
 function demo(key){
  return {version:key==='old'?'1.6.23':'1.6.24',stage:'Block',sample:true,points:profiles[key].map((g,i)=>{
    const tip=429508+i;return {sec:60*i,local:tip-g,tip}
  })};
 }
 return {gap,verify,parsePair,parseBatch,estimate,rate,time,number,eta,report,demo};
})();
if(typeof module!=='undefined')module.exports=Pace;
