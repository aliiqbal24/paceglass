'use strict';
function scene(g,w,h,points,quality,inspect=-1) {
 const mark=quality==='good'?'#d7fb70':quality==='warn'?'#ffbb85':'#d8ccff';
 const mobile=w<460,L=mobile?48:66,R=w-(mobile?39:56),top=41,bottom=h-38;
 let seed=237;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function disc(x,y,r,c){
  g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=c;g.fill()
 }
 function line(x,y,x1,y1,c,d=1){
  g.beginPath();g.moveTo(x,y);g.lineTo(x1,y1);g.lineWidth=d;g.strokeStyle=c;g.stroke()
 }
 function gradient(x,y,x1,y1,colors){
  const z=g.createLinearGradient(x,y,x1,y1);colors.forEach((c,i)=>z.addColorStop(i/(colors.length-1),c));return z
 }
 function text(s,x,y,c,align='left',sz=12,weight=550){
  g.fillStyle=c;g.font=weight+' '+sz+'px Space,sans-serif';g.textAlign=align;g.shadowColor='#120b29';g.shadowBlur=3;g.fillText(s,x,y);g.shadowBlur=0
 }
 const {gap,number,time}=Pace;
 const at=points.at(-1),gaps=points.map(gap),max=Math.max(1,...gaps);
 g.fillStyle=gradient(0,0,0,h,['#201933','#4a3268','#9967a3','#362151']);g.fillRect(0,0,w,h);
 for(let i=0;i<w*.28;i++)disc(rand()*w,rand()*h*.64,rand()*1.1,'#e7dfff70');
 const sun=w*.765,sy=h*.44,glow=g.createRadialGradient(sun,sy,0,sun,sy,h*.85);
 glow.addColorStop(0,'#fbb4b85a');glow.addColorStop(1,'#d66f9300');disc(sun,sy,h*.85,glow);
 disc(sun,sy,h*.115,gradient(0,sy-h*.115,0,sy+h*.115,['#ffdbbd','#f2a295']));
 for(let j=0;j<4;j++){
  const ground=g.createLinearGradient(0,h*.3,0,h);
  ground.addColorStop(0,['#9477ac','#76569d','#4c3576','#31264b'][j]);ground.addColorStop(1,['#c79eb2','#8b69a9','#493365','#221a37'][j]);
  g.beginPath();g.moveTo(-1,h);
  let rough=0;const data=[];
  for(let x=-1;x<=w+3;x+=3){
    rough=rough*.85+(rand()-.5)*4
    const u=x/w;
    const y=h*(.345+.125*j+.285*Math.sin(Math.PI*u)+.066*Math.sin(12*u+j*1.65)+.033*Math.sin(24*u+j*.4))+rough;
    data.push([x,y]);g.lineTo(x,y);
  }
  g.lineTo(w,h);g.closePath();g.fillStyle=ground;g.fill();
  if(j===3)for(const [x,y] of data){
   if(x>w*.3&&x<w*.72)continue;
   const a=3+rand()*13;
   g.beginPath();g.moveTo(x-3,y+2);g.lineTo(x,y-a);g.lineTo(x+3,y+2);g.fillStyle='#33264f';g.fill()
  }
 }
 g.fillStyle=gradient(0,h*.75,0,h,['#221a3700','#221a37']);g.fillRect(0,h*.75,w,h*.25)
 const xOf=s=>L+(R-L)*(s-(points[0]?.sec||0))/Math.max(1,(at?.sec||0)-(points[0]?.sec||0));
 const yOf=v=>bottom-(bottom-top)*(v/max);
 if(!points.length){
   text('Waiting for the first height pair',w/2,h*.49,'#fff','center',mobile?15:19,600);return
 }
 const compact=n=>n>=1e6?(n/1e6).toFixed(1)+'m':n>=1e4?(n/1e3).toFixed(1)+'k':number(n)
 for(const n of [...new Set([max,Math.round(max*.5),0])]){
  const y=yOf(n);line(L,y,R,y,'#f5dcff38');text(compact(n),L-9,y+4,'#f4ebff','right',11);
 }
 text('GAP',L-9,top-19,'#b9a9d3','right',10)
 text(time(points[0].sec),L,bottom+25,'#ddd3f9','center',12)
 if(points.length>1)text(time(at.sec),R,bottom+25,'#ddd3f9','center',12);
 if(w>440&&at.sec-points[0].sec>=3)text('Elapsed  /  min:sec',w*.5,bottom+25,'#ddcfee','center',11);
 if(points.length>1){
  g.lineWidth=3;g.strokeStyle=mark;g.beginPath();points.forEach((p,i)=>{if(i)g.lineTo(xOf(p.sec),yOf(gap(p)));else g.moveTo(xOf(p.sec),yOf(gap(p)))});
  g.shadowColor='#1b112be3';g.shadowBlur=4;g.shadowOffsetY=2;g.lineJoin='round';g.stroke();g.shadowBlur=0;g.shadowOffsetY=0;
 }
 for(let i=0;i<points.length;i++){
  const p=points[i],x=xOf(p.sec),y=yOf(gap(p));
  disc(x,y,points.length>30?2:5,mark);disc(x,y,points.length>30?1:2.4,'#261943')
 }
 const focus=points[inspect]||at;
 const x=xOf(focus.sec),y=yOf(gap(focus));
 if(inspect!==-1)line(x,y,x,bottom,'#f9f6ff70');
 disc(x,y,14,mark+'4a');disc(x,y,7,mark);disc(x,y,3.3,'#251e32')
 const sz=mobile?11:13,tag=inspect===-1?compact(gap(at)):time(focus.sec)+'  •  '+number(gap(focus));
 g.font='700 '+sz+'px Space,sans-serif';
 const tw=g.measureText(tag).width+17;
 const tx=Math.max(tw/2+4,Math.min(w-tw/2-4,x));g.fillStyle=mark;g.beginPath();g.roundRect(tx-tw/2,y-36,tw,22,7);g.fill();
 text(tag,tx,y-21,'#251e32','center',sz,700);
}
function card(session){
 const c=document.createElement('canvas');c.width=1400;c.height=900;
 const g=c.getContext('2d');g.fillStyle='#201933';g.fillRect(0,0,c.width,c.height);
 const pts=session.points, v=Pace.estimate(pts);
 const text=(s,x,y,size,color='#fff',a='left',weight=600)=>{g.fillStyle=color;g.font=weight+' '+size+'px Space,sans-serif';g.textAlign=a;g.fillText(s,x,y,y===730?282:y===177?760:y===168?480:1250)}
 text('Paceglass   /   Tari Universe'+(session.version?'   v'+session.version:''),64,72,33,'#efe7ff');
 text((session.sample?'EXAMPLE  •  ':'')+session.stage.toUpperCase()+' SYNC',1336,69,26,'#d7ccf0','right');
 text(v.status,64,177,83,v.quality==='warn'?'#ffbb85':'#d7fb70');
 text(Pace.number(v.gap)+' behind',1336,168,44,'#f1ebff','right');
 g.save();g.translate(0,209);g.scale(2,2);scene(g,700,195,pts,v.quality);g.restore();
 const t=Pace.time(pts.at(-1).sec-pts[0].sec);
 const captions=['OBSERVATIONS','NET PER MINUTE','TIME LEFT','ELAPSED'];
 const results=[pts.length,Pace.rate(v.pace),Pace.eta(v),t];
 for(let i=0;i<4;i++){text(captions[i],64+i*333,672,21,'#c8b8dd');text(String(results[i]),64+i*333,730,42)}
 const note=v.quality==='warn'?'No ETA. Check whether the stage or connection changed.':v.reset?'A height fell. Analysis restarted at the new baseline.':'Manual readings. Estimates describe this stage at the recent pace.';
 text(note,64,818,29,'#f2ecfb','left',480);text('No raw heights, clock times, logs or device details   •   Independent of Tari',64,864,23,'#c8b8dd','left',460);
 return c
}
