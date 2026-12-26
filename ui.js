'use strict';
const get=id=>document.getElementById(id), put=(id,value)=>get(id).textContent=value;
let data=Pace.demo('steady'),base=null,current='steady',clock=0,timeout;
let playback=null,tick=null;
const preview=()=>data.sample||!!playback;
const publicURL='https://aliiqbal24.github.io/paceglass/';
const timer=()=>Math.floor((performance.now()-clock)/1000);
function resetTime(){ clock=performance.now()-(data.points.at(-1)?.sec||0)*1000 }
function toast(message){
 get('toast').hidden=false;put('toast',message);clearTimeout(timeout);
 timeout=setTimeout(()=>{get('toast').hidden=true},3100);
}
function dialog(id,title){
 for(const k of ['help','begin','importer','text','share']) get(k).hidden=k!==id;
 put('caption',title);put('error',''); get('modal').showModal();
}
const closeModal=()=>get('modal').close();
get('close').onclick=closeModal;
get('why').onclick=()=>dialog('help','How Paceglass works');
let release={tag_name:'v1.6.24',published_at:'2026-12-09T21:24:30Z',cached:true};
function printRelease(){
 const a=document.createElement('a'),version=release.tag_name;
 a.href='https://github.com/tari-project/universe/releases/tag/'+version;
 a.target='_blank';a.rel='noreferrer';a.textContent=version+' ↗';
 const date=new Date(release.published_at).toLocaleString('en-US',{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'});
 get('release').replaceChildren(a,'   ·   '+date);
 put('releaseNote',(release.cached?'Bundled snapshot. Refresh checks GitHub.':'Latest stable tag from GitHub.')+(data.version&&data.version!==version.slice(1)?' Session uses v'+data.version+'.':''));
}
get('update').onclick=async()=>{
 const btn=get('update');btn.disabled=true;put('releaseNote','Checking GitHub’s public release list…');
 try{
  const result=await fetch('https://api.github.com/repos/tari-project/universe/releases/latest',{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(7000)});
  if(!result.ok)throw Error();
  const v=await result.json();
  if(!/^v\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(v.tag_name)||!Number.isFinite(Date.parse(v.published_at))||v.prerelease||v.draft)throw Error();
  release={tag_name:v.tag_name,published_at:v.published_at};printRelease();
 }catch{ put('releaseNote','GitHub unavailable. Showing the last known release. Your readings are unaffected.'); }
 finally{btn.disabled=false}
};
function setSample(k){
 if(!preview()&&data.points.length&&!confirm('Discard the current readings and view the example?'))return;
 current=k;data=Pace.demo(k==='stall'?k:'steady');
 if(k==='done'){
  for(const p of data.points)p.local+=754;
 }
 get('pair').value='';put('hint','');refresh()
}
for(const k of ['steady','stall','done'])get(k).onclick=()=>setSample(k);
get('example').onclick=()=>setSample('steady');
get('clear').onclick=()=>{
 if(playback){haltPlayback();playback=null;data=Pace.demo("steady");stripFragment();setSample('steady');return}
 if(!preview()&&(base||data.points.length)&&!confirm('Remove this session and the pinned comparison?'))return;
 base=null;data={sample:false,version:'',stage:'Block',points:[]};get('pair').value='';get('summary').value='';get('series').value='';get('build').value='';put('hint','');refresh()
};
get('start').onclick=()=>{
 get('stage').value=data.stage;get('build').value='';
 put('warning',!preview()&&data.points.length?'This replaces the current readings. A pinned pace stays until you clear it.':'Readings stay in this tab and disappear when you reload.');
 dialog('begin','New session');
};
get('begin').onsubmit=e=>{
 e.preventDefault();const version=get('build').value.trim().replace(/^v/,'');
 if(version&&!/^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(version)){put('error','Use a release number like 1.6.24, or leave it blank.');return}
 if(playback){haltPlayback();playback=null;stripFragment()}
 data={sample:false,version,stage:get('stage').value,points:[]};put('hint','');get('pair').value='';closeModal();refresh();get('pair').focus()
};
get('add').onsubmit=e=>{
 e.preventDefault();if(preview())return;
 try{
  const pair=Pace.parsePair(get('pair').value);
  const sec=data.points.length?timer():0;
  if(data.points.length&&sec<=data.points.at(-1).sec)throw Error('Wait a moment before your next reading.');
  data.points=Pace.verify([...data.points,{sec,...pair}]);
  if(data.points.length===1)resetTime();
  get('pair').value='';put('hint','');refresh();get('pair').focus()
 }catch(err){put('hint',err.message)}
};
get('undo').onclick=()=>{if(preview())return;data.points.pop();put('hint','');refresh()};
get('batch').onclick=()=>{get('series').value='';dialog('importer','Paste '+data.stage.toLowerCase()+' readings');get('series').focus()};
get('importer').onsubmit=e=>{
 e.preventDefault();if(preview())return;
 try{data.points=Pace.parseBatch(get('series').value);get('series').value='';get('pair').value='';put('hint','');resetTime();closeModal();refresh()}
 catch(err){put('error',err.message)}
};
get('pin').onclick=()=>{
 if(preview())return;
 if(base)base=null;
 else {
   const v=Pace.estimate(data.points);
   if(!v.eta)return;
   base={pace:v.pace,stage:data.stage,version:data.version};
 }
 refresh();
};
function compare(v){
 get('compare').closest('.pane').hidden=!!playback;
 if(playback)return;
 const pin=get('pin');
 const ref=preview()?{stage:'Block',version:'1.6.23',pace:Pace.estimate(Pace.demo('old').points).pace}:base;
 pin.hidden=preview();pin.disabled=!base&&!v.eta;pin.textContent=base?'Unpin':'Pin pace';
 put('compare',ref?(ref.version?'v'+ref.version:'Baseline')+' · '+Pace.rate(ref.pace)+' '+ref.stage.toLowerCase()+'s/min':'Pin a steady pace to begin');
 let note='Compare the same stage across two runs in one tab. Pinning stores only stage, release and pace.';
 if(ref){
  note=ref.stage!==data.stage?'The stages differ. Compare two '+ref.stage.toLowerCase()+' runs.':'Measure a steady pace to compare with the previous run.';
  if(ref.stage===data.stage&&v.eta){
   const delta=Math.round(100*(v.pace/ref.pace-1));
   note=(delta?Math.abs(delta)+'% '+(delta>0?'faster':'slower'):'Similar pace')+' in this window. '+(preview()?'Both runs are examples, not release benchmarks.':'Conditions vary. A version change alone may not explain the difference.');
  }
 }
 put('compareNote',note);
}
let inspecting=-1;
function graph(){
 const c=get('graph'),d=Math.min(devicePixelRatio||1,2),w=c.clientWidth,h=c.clientHeight;
 c.width=Math.round(w*d);c.height=Math.round(h*d);const g=c.getContext('2d');g.scale(d,d);
 scene(g,w,h,data.points,Pace.estimate(data.points).quality,inspecting)
}
new ResizeObserver(graph).observe(get('graph'));document.fonts.ready.then(graph);
function timerText(){if(!preview())put('elapsed',data.points.length?Pace.time(timer())+' elapsed':'Clock starts on first entry')}
setInterval(timerText,1000);
function refresh(){
 inspecting=-1;
 const {stage,version,points}=data,v=Pace.estimate(points),sample=preview();
 const unit=stage.toLowerCase()+'s',first=points.at(-v.used),last=points.at(-1);
 put('mode',playback?(data.sample?'SIMULATED':'SHARED')+' REPLAY  /  '+stage.toUpperCase()+' SYNC':sample?'EXAMPLE SESSION  /  SIMULATED DATA':stage.toUpperCase()+' SYNC  /  MANUAL READINGS');
 get('add').hidden=get('example').hidden=sample;
 get('samples').hidden=!sample||!!playback;
 get('scrub').hidden=!playback;
 get('note').hidden=sample||points.length<3;
 get('clear').textContent=playback?'Leave replay':'Clear session';
 document.querySelector('.extras').hidden=!!playback;
 get('outgoing').hidden=!!playback;
 get('replay').hidden=!!playback||points.length<2;
 put('privateNote',playback?'Read-only replay. Values show changes since the first shared reading. No raw heights or session start time are included.':'The card and summary leave out raw heights, times of day, logs and device details.');
 const ths=document.querySelectorAll('thead th');
 ths[1].textContent=playback?'Δ Local':'Local';
 ths[2].textContent=playback?'Δ Tip':'Tip';
 if(playback){
   put('stepLabel',points.length+' / '+playback.points.length);
   get('step').value=points.length;
   get('step').setAttribute('aria-valuetext','Reading '+points.length+' at '+Pace.time(last.sec));
   put('sourceLabel',data.sample?'EXAMPLE   /   SIMULATED READINGS':'MANUAL READINGS   /   UNVERIFIED');
 }
 for(const k of ['steady','stall','done'])get(k).setAttribute('aria-pressed',k===current);
 get('undo').hidden=sample||!points.length;
 get('image').disabled=get('copy').disabled=!points.length;
 put('state',v.status);get('state').className=v.quality;
 put('gap',points.length?Pace.number(v.gap)+' '+unit+' behind':'No readings yet');
 put('eta',Pace.eta(v));
 put('legend',stage+' sync  /  '+(playback?'Replay':sample?'Example':'Local'));
 put('version',version?'Tari Universe '+version:'Tari Universe');
 put('pace',Pace.rate(v.pace)+(v.pace===null?'':'/min'));
 put('advance',last?'+'+Pace.number(last.local-first.local):'—');
 put('drift',last?'+'+Pace.number(last.tip-first.tip):'—');
 put('window',last?Pace.time(v.seconds):'—');
 put('advice',v.note+(v.reset&&v.status!=='New baseline'?' A height decreased. Analysis restarted at that point.':''));
 put('count',points.length);get('empty').hidden=!!points.length;
 const body=get('rows');body.replaceChildren();
 for(const p of points.slice().reverse()){
   const tr=document.createElement('tr');
   for(const text of [Pace.time(p.sec),Pace.number(p.local-(playback?points[0].local:0)),Pace.number(p.tip-(playback?points[0].tip:0)),Pace.number(Pace.gap(p))]){
     const td=document.createElement('td');td.textContent=text;tr.append(td)
   }
   body.append(tr)
 }
 body.parentNode.parentNode.scrollTop=0;graph();compare(v);printRelease();timerText()
}
get('copy').onclick=async()=>{
 const s=Pace.report(data);
 try{await navigator.clipboard.writeText(s);toast('Support summary copied')}
 catch{get('summary').value=s;dialog('text','Copy the summary');get('summary').select()}
};
get('image').onclick=async()=>{
 await document.fonts.ready;
 const c=card(data),sample=preview();
 c.toBlob(b=>{
   if(!b){toast('Image unavailable. Copy the summary instead.');return}
   const a=document.createElement('a');a.download='paceglass-'+(sample?'example':'support')+'.png';a.href=URL.createObjectURL(b);
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);toast('Support card prepared')
 })
};
function haltPlayback(){
 clearInterval(tick);tick=null;put('play','Play changes');
}
function seek(n){
 data={...playback,points:playback.points.slice(0,n)};
 refresh();
 if(n===playback.points.length)haltPlayback();
}
get('step').oninput=()=>{haltPlayback();seek(+get('step').value)};
get('play').onclick=()=>{
 if(tick){haltPlayback();return}
 if(data.points.length===playback.points.length)seek(1);
 put('play','Pause');
 tick=setInterval(()=>seek(data.points.length+1),1100);
};
get('replay').onclick=()=>{
 const hash=Trail.encode(data),n=Math.min(12,data.points.length);
 const link=publicURL+hash;
 get('trailLink').value=link;
 get('linkPreview').href=location.href.split('#')[0].split('?')[0]+hash;
 put('scope',data.stage+' sync · '+(data.sample?'Example':'Manual')+' · Last '+n+' readings. The link contains only the stage, example flag, elapsed seconds, gaps and changes in tip height.');
 dialog('share','Share a replay');
};
get('linkCopy').onclick=async()=>{
 try{await navigator.clipboard.writeText(get('trailLink').value);put('linkCopy','Copied');setTimeout(()=>put('linkCopy','Copy link'),1600)}
 catch{get('trailLink').select();put('error','Link selected. Use your device’s copy command.')}
};
function stripFragment(){
 try{history.replaceState(null,'',location.href.split('#')[0])}
 catch{location.hash=''}
}
function loadTrail(){
 if(!location.hash.startsWith('#gap1-'))return false;
 try{playback=Trail.decode(location.hash);get('step').max=playback.points.length;seek(playback.points.length);return true}
 catch{playback=null;toast('Invalid replay. Showing a simulated example.');return false}
}
if(!loadTrail())refresh();
window.addEventListener('hashchange',()=>{
 if(!preview()&&data.points.length){toast('Open the replay in another tab to keep this session.');return}
 haltPlayback();playback=null;
 if(!loadTrail())setSample('steady')
});

function mark(i){
 if(i===inspecting)return;
 inspecting=i;
 for(const row of get('rows').children)row.classList.remove('highlight');
 if(i>=0)get('rows').children[data.points.length-1-i]?.classList.add('highlight');
 graph()
}
get('graph').onpointermove=e=>{
 const pts=data.points;
 if(pts.length<2)return;
 const width=get('graph').clientWidth;
 const left=width<460?48:66,right=width-(width<460?39:56);
 const t=pts[0].sec+(e.offsetX-left)*(pts.at(-1).sec-pts[0].sec)/(right-left);
 const near=pts.reduce((best,p,i)=>Math.abs(p.sec-t)<Math.abs(pts[best].sec-t)?i:best,0);
 mark(near)
}
get('graph').onpointerleave=()=>mark(-1);
get('rows').onpointerover=e=>{
 const row=e.target.closest('tr'); if(row)mark(data.points.length-1-row.sectionRowIndex)
};
get('rows').onpointerleave=()=>mark(-1);
