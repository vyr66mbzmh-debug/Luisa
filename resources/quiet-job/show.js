import {canvas,c,begin,end,box,label,safe,crew,approach,concrete,spotlight,tag,signature,
        agent,burst,oval,line,path,glove,star,texture,randomPaint,fleck,progress,ease,mix,
        ink,gold,paper,mint,black,crimson,outline} from './art.js';
const {sin,PI,max,min}=Math;
const lengthSec=23;
const sceneTime=seconds=>Math.min(seconds,20);
const signatureImage=new Image();
signatureImage.src=new URL('stencil.png',import.meta.url);
const stencil=signatureImage.decode().then(preparePrint).catch(error=>console.warn('Stencil unavailable',error));
const ready=Promise.all([loadMusic(),stencil,document.fonts.ready]);

// Keep the real slide in place under the transparent top layer. The audio clock
// gives the music, action and final peel a shared pause and resume point.
export async function start({stage,prize,ac,signal}){
 const [buffer]=await ready;
 if(signal.aborted)return;
 const frame=document.body;
 const {transform,opacity}=frame.style;
 let time=0,finishSeconds=0,raf,W,H,scale,left,offsetY,px,py,pw,ph,signY;
function size(){
 if(signal.aborted)return;
 W=stage.clientWidth;H=stage.clientHeight;
 frame.style.transform='none';
 scale=min(W/1440,H/810);left=(W-scale*1440)/2;offsetY=(H-scale*810)/2;
 let dpr=min(window.devicePixelRatio||1,2);canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
 c.setTransform(dpr,0,0,dpr,0,0);c.lineJoin='round';c.lineCap='round';
 const r=prize.getBoundingClientRect();
 px=r.left+r.width/2;py=r.top+r.height/2;pw=r.width;ph=r.height;
 const bottom=Math.max(...Array.from(document.querySelectorAll('.lesson-image-prose'),a=>a.getBoundingClientRect().bottom));
 signY=Math.min(H-W*.048,Math.max(bottom+W*.067,H*.78));
 draw();
}
function draw(){
 let t=sceneTime(time),zoom=ease(t,.42,1.91)*(1-ease(t,17.75,19.48)),fog=ease(t,.94,1.85)*(1-ease(t,17.8,19.39));
 let cx=mix(px,W/2,zoom),cy=mix(py,offsetY+300*scale,zoom),w=mix(pw,458*scale,zoom),z=w/pw;
 frame.style.transform='translate('+(cx-z*px)+'px,'+(cy-z*py)+'px) scale('+z+')';
 const focus=ease(t,.58,1.10)*(1-ease(t,1.86,1.97));
 frame.style.opacity=1-focus;
 prize.style.opacity=t>1.30?'0':'1';
 c.clearRect(0,0,W,H);
 if(focus>0){
  c.save();c.globalAlpha=focus*(1-ease(t,1.18,1.45));
  box(cx-w*.56,cy-ph*z*.57,w*1.12,ph*z*1.14,7,'#ffdb80');
  label('US$1 million',cx,cy+1,w*.177,'#142238','normal','Lesson');c.restore();
 }
 if(t<.95){begin(cx,cy);box(-w*.52,-ph*z*.56,w*1.04,ph*z*1.12,7,'rgba(255,190,40,'+(.3*ease(t,0,.32))+')');end()}
 begin(left,offsetY,0,scale);
 if(fog>0){
 c.globalAlpha=fog;spotlight(t);
 if(t>=1&&t<12.8){
 let p=ease(t,1.14,1.96)*(1-ease(t,12,12.8));
 begin(720,300,0,p||.0001);c.translate(-720,-300);safe(t);end();
 crew(t)
 }
 concrete(t)
 }
 if(t<2.27){
  c.globalAlpha=1;
  approach(t,(cx-left)/scale,(cy-offsetY)/scale,w/scale,(H-offsetY)/scale);
 }
 end();
 if(t>=12){
 begin(cx,cy,0,w/475);
 if(t<15.11){
 let wipe=ease(t,13.77,15.1);c.globalAlpha=ease(t,12.25,12.83);
 c.beginPath();c.rect(-245,-66,490*(1-wipe),132);c.clip();
 box(-237,-53,474,106,14,gold,ink,6);label('US$1 million',0,3,65,ink,'bold','Georgia')
 }end();
 let spray=ease(t,15.14,16.43),signed=ease(t,16.77,17.58);
 begin();c.beginPath();let limit=mix(ph*.49,175*scale,zoom);
 c.rect(cx-w*.5,cy-limit,w,2*limit);c.clip();
 tag(cx,cy,w*.89,spray,mix(min(.78,ph*2.95/pw),1,zoom));end();
 const sx=mix(.746*W,W/2,zoom),sy=mix(min(signY,py+W*.29),offsetY+515*scale,zoom),sw=mix(W*.32,590*scale,zoom);
 signature(sx,sy,sw,signed,Math.max(0,time-20),H);
 begin(left,offsetY,0,scale);
 if(t<18.23){
 let inP=ease(t,12.64,13.76),out=ease(t,17.53,18.22),wipe=ease(t,13.77,15.1),a=sin(t*36);
 let x=mix(1675,1050,inP)-wipe*483+spray*440+out*680;
 x+=-450*ease(t,16.36,16.77)+569*ease(t,16.77,17.58);
 let y=372+(t<15.1?wipe*a*36:sin(t*29)*10)+ease(t,16.3,16.6)*223;
 if(t<15.11&&inP>.92){
 begin(x-97,y-50,.11*a);box(-44,-78,89,174,17,paper,ink,6);
 for(let j=-1;j<2;j++)line([23*j,-59,23*j,64],'#ffb65c',6);end()
 }
 if((t>15.1&&t<16.47)||(t>16.77&&t<17.58)){for(let j=0;j<48;j++){let q=(t*4+j*.712)%1;oval(x-85-74*q,y-34+sin(j*21)*(t<16.5?74:29)*q,2+j%4,2+j%4,black)}}
 agent(0,x,y,.98,.1*a*(1-inP)+.09*sin(t*9),t,t<15.1||out>0?-1:3,0,1-inP+out,out>.05?1:-1);
 if(t>13&&t<13.95)burst(1160,143,'Psst!',.12,gold,.74);
 if(t>17.5&&t<18.06)burst(1150,205,'TA-DA!',.12,mint,.66)
 }end()
 }
 if(time>=lengthSec)finishArt(finishSeconds,W,H);
}
function tone(freq,until,duration=.11,type='sine',vol=.05){
 if(ac.state!=='running')return;
 let now=ac.currentTime,osc=ac.createOscillator(),g=ac.createGain();
 osc.frequency.setValueAtTime(freq,now);osc.frequency.exponentialRampToValueAtTime(until,now+duration);
 osc.type=type;g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(vol,now+.007);g.gain.exponentialRampToValueAtTime(.0001,now+duration);
 osc.connect(g).connect(ac.destination);osc.start();osc.stop(now+duration)
}
function fx(old,t){
 let cue=(n,...args)=>{if(old<n&&t>=n)tone(...args)};
 cue(.45,224,720,.55);for(let i=0;i<3;i++){cue(1.7+i*.5,1000,150,.49,'triangle');cue(3.23+i*.39,245,48,.22,'sine',.12)}
 for(let i=0;i<40;i++){cue(4.6+i*.084,100+i%4*27,51,.076,'sawtooth',.018);if(i%7===0)cue(4.6+i*.084,760,235,.19,'triangle',.079)}
 cue(8,166,36,.54,'triangle',.21);
 for(let i=0;i<9;i++){let f=[523,659,784,1046,1318,1568,1318,1568,2093][i];cue(8.49+i*.127,f,f,.36)}
 for(let i=0;i<22;i++)cue(10.16+i*.09,100+i%2*110,60,.083,'triangle',.085);
 cue(12.94,350,980,.24);cue(13.22,980,530,.2);
 for(let i=0;i<7;i++)cue(13.8+i*.17,380,860,.14);
 for(let i=0;i<46;i++)cue(15.12+i*.028,3000+sin(i*33)*1400,770,.058,'sawtooth',.006);
 cue(16.61,453,245,.24);cue(17.37,880,880,.29);cue(17.51,1320,1320,.45);cue(17.76,550,116,.44);
 
}
function tick(){
 if(signal.aborted || stage.dataset.state!=='playing')return;
 const now=max(0,ac.currentTime-clockStart), next=min(lengthSec,now);
 fx(sceneTime(time),sceneTime(next));
 if(time<lengthSec && next===lengthSec)finishSound(ac);
 time=next;
 finishSeconds=max(0,now-lengthSec);
 draw();
 if(finishSeconds>=2.7){
  stage.dataset.state='finished';
  ac.suspend();
  return;
 }
 raf=requestAnimationFrame(tick);
}
stage.append(canvas);
document.documentElement.classList.add('quiet-job-active');
signal.addEventListener('abort',()=>{
 cancelAnimationFrame(raf);
 canvas.remove();canvas.width=0;
 document.documentElement.classList.remove('quiet-job-active');
 frame.style.transform=transform;frame.style.opacity=opacity;prize.style.opacity='';
},{once:true});
window.addEventListener('resize',size,{signal});
const observer=new ResizeObserver(size);
observer.observe(prize);
signal.addEventListener('abort',()=>observer.disconnect(),{once:true});
stage.addEventListener('playbackchange',()=>{
 cancelAnimationFrame(raf);
 tick();
},{signal});
size();
const clockStart=ac.currentTime;
if(buffer)startMusic(ac,buffer,clockStart);
tick();
}
async function loadMusic(){
 try{
  const response=await fetch(new URL('cue.mp3',import.meta.url));
  if(!response.ok)throw Error('Cue unavailable');
  return await new OfflineAudioContext(1,1,44100).decodeAudioData(await response.arrayBuffer());
 }catch(error){
  console.warn('Music unavailable. The animation can still play.',error);
 }
}
// The packaged cue is the 23-second passage starting at 20.5s in the supplied track.
function startMusic(ac,buffer,now){
 const g=ac.createGain();
 g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(.85,now+.045);
 g.gain.setValueAtTime(.85,now+lengthSec-.72);g.gain.linearRampToValueAtTime(0,now+lengthSec);
 const source=ac.createBufferSource();
 source.buffer=buffer;source.connect(g);g.connect(ac.destination);
 source.start(now,0,lengthSec);
}
// After the music, draw in a local coordinate system at the foot of the slide.
let paintMask,plate,inkMist;
function preparePrint(){
 // The actual source pixels define both the holes in the card and the ink below.
 paintMask=signatureImage;
 plate=texture(704,288,(p,rnd)=>{
  p.scale(2,2);
  const grad=p.createLinearGradient(0,0,352,144);
  grad.addColorStop(0,'#f2ddb1');grad.addColorStop(.53,'#ccb180');grad.addColorStop(1,'#e2c69b');
  p.fillStyle=grad;p.beginPath();p.roundRect(1,1,350,142,5);p.fill();
  p.strokeStyle='#806642';p.lineWidth=1.5;p.stroke();
  for(let i=0;i<5200;i++){p.fillStyle=i%2?'#fff7dc43':'#6d481c38';fleck(p,3+rnd()*346,3+rnd()*138,.12+rnd()*.65)}
  p.lineWidth=1.6;p.strokeStyle='#55432ead';
  for(const u of [12,340])for(const v of [12,132]){
   p.beginPath();p.moveTo(u,v);p.lineTo(u+(u>20?-10:10),v);p.moveTo(u,v);p.lineTo(u,v+(v>20?-10:10));p.stroke()
  }
  p.globalCompositeOperation='destination-out';p.drawImage(paintMask,31,17)
 });
 inkMist=texture(704,288,(p,rnd)=>{
  p.scale(2,2);
  for(let j=0;j<38;j++){
   const x=49+j*6.7,y=77+sin(j*.35)*7;
   const plume=p.createRadialGradient(x,y,9,x,y,51+rnd()*11);
   plume.addColorStop(0,'#090909');plume.addColorStop(.57,'#111111cb');plume.addColorStop(1,'#13131300');
   p.fillStyle=plume;p.fillRect(x-63,y-63,126,126)
  }
  for(let j=0;j<8500;j++){
   const x=36+rnd()*276,y=71+sin(x*.05)*6+(rnd()-.5)*110;
   p.globalAlpha=rnd()*.84;p.fillStyle='#0c0d0d';fleck(p,x,y,rnd()**4*1.9+.18)
  }
  p.globalAlpha=1;p.globalCompositeOperation='destination-in';p.drawImage(plate,0,0,352,144)
 })
}
function aerosol(s,amount){
 const fly=ease(s,.22,.57)*(1-ease(s,1.79,2.07));
 if(!fly)return;
 const x=-151+302*amount,y=sin(17*s)*18;
 const nx=x-63,ny=y+21+(1-fly)*172;
 if(s>.55&&s<1.81){
  begin(nx,ny,0,-1,1);const rnd=randomPaint(Math.floor(s*58)+5);
  const fan=c.createLinearGradient(0,0,-104,-42);
  fan.addColorStop(0,'#0a0b0be6');fan.addColorStop(.6,'#10111293');fan.addColorStop(1,'#13131300');
  path('M0 0 L-102 -80 Q-165 -51 -132 35Z',fan);
  for(let j=0;j<210;j++){
   const f=rnd();c.globalAlpha=(1-f)*.88;
   oval(-144*f,-24*f+(rnd()-.5)*f*102,.5+rnd()*1.8,.45+rnd()*1.55,black)
  }end()
 }
 begin(nx,ny,1.15+sin(s*16)*.04,-1.12,1.12);
 box(-2,-6,22,15,3,'#e7352c',outline,2);oval(0,0,3,4,ink);
 path('M-16 27 L-7 11 Q8 5 22 11 L33 27Z','#c5d4db',ink,3);
 box(-17,24,51,101,6,'#222a34',ink,3);box(-18,23,53,6,3,'#d0d6db',ink,2);
 box(-12,32,5,70,2,'#fff5');star(9,53,14,crimson);box(-18,117,53,7,3,'#a8b3ba',ink,2);
 begin(27,78,-.24,1.35);glove(-1);end();
 path('M33 34 Q29 14 13 6 Q4 1 10 -8 C19 -16 43 4 48 22 L49 51 Q34 54 33 34Z','white',outline,2.5);
 end()
}
function sheet(s,amount){
 c.save();c.shadowColor='#15110b61';c.shadowBlur=12;c.shadowOffsetY=5;
 box(-176,-72,352,144,5,"white");c.restore();
 c.drawImage(plate,-176,-72,352,144);
 if(amount>0){
  c.save();c.beginPath();c.moveTo(-176,-72);
  for(let v=-72;v<=72;v+=2)c.lineTo(-176+352*amount+sin(PI*amount)*(27-v*v*.009+sin(v*14)*4),v);
  c.lineTo(-176,72);c.closePath();c.clip();
  c.drawImage(inkMist,-176,-72,352,144);c.drawImage(paintMask,-145,-55);c.drawImage(paintMask,-145,-55);c.restore()
 }
}
function finishArt(s,W,H){
 if(!paintMask)return;
 const unit=min(max(146,W*.21),H*.34,392)/352;
 const x=W-max(16,W*.048)-unit*183, y=H-unit*87-max(6,H*.012);
 begin(x,y,0,unit);
 {
  const amount=progress(s,.55,1.81),lift=ease(s,2.02,2.56);
  if(amount>0){
   c.save();c.beginPath();c.moveTo(-176,-72);
  for(let v=-72;v<=72;v+=2)c.lineTo(-176+352*amount+sin(PI*amount)*(27-v*v*.009+sin(v*14)*4),v);
  c.lineTo(-176,72);c.closePath();c.clip();c.drawImage(paintMask,-145,-55);c.restore()
  }
  if(s<2.56){
   const enter=1-ease(s,.02,.37);
   if(lift>0){
    const fold=-176+lift*366;
    c.save();c.beginPath();c.rect(fold,-90,354,180);c.clip();sheet(s,1);c.restore();
    begin(fold,0);const curl=30*sin(PI*lift)**.5;
    const back=c.createLinearGradient(0,0,curl,0);back.addColorStop(0,'#806345');back.addColorStop(.4,'#fff2d4');back.addColorStop(1,'#b5946c');
    box(0,-72,curl,144,3,back,'#98714b',1);end()
   }else{
    begin(enter*56+lift*490,enter*240+lift*104,.19*enter+.28*lift,1+.09*sin(PI*lift));
    sheet(s,amount);end()
   }
   aerosol(s,amount);
  }
 }
 end()
}
function finishSound(ac){
 const finishBus=ac.createGain();finishBus.connect(ac.destination);
 const start=ac.currentTime;
 function note(at,high,low,span,level){
  const o=ac.createOscillator(),g=ac.createGain(),t=start+at;
  o.frequency.setValueAtTime(high,t);o.frequency.exponentialRampToValueAtTime(low,t+span);
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(level,t+.004);
  g.gain.exponentialRampToValueAtTime(.0001,t+span);
  o.connect(g).connect(finishBus);o.start(t);o.stop(t+span)
 }
 function hiss(at,len,center,volume){
  const src=ac.createBufferSource(),n=ac.createBuffer(1,Math.ceil(ac.sampleRate*len),ac.sampleRate);
  const samples=n.getChannelData(0),rnd=randomPaint(4822);
  for(let i=0;i<samples.length;i++)samples[i]=(rnd()*2-1)*(.83+.17*sin(i/ac.sampleRate*21));
  src.buffer=n;const f=ac.createBiquadFilter(),g=ac.createGain(),t=start+at;
  f.type='bandpass';f.frequency.value=center;f.Q.value=.69;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+.008);
  g.gain.setValueAtTime(volume,t+len*.9);g.gain.linearRampToValueAtTime(0,t+len);
  src.connect(f).connect(g).connect(finishBus);src.start(t)
 }
 hiss(.55,1.26,5260,.102);
 hiss(2.02,.46,1600,.09);
 const pop=2.46;
 note(pop,885,174,.132,.29);note(pop+.008,485,110,.17,.18);hiss(pop,.035,1780,.11)
}
