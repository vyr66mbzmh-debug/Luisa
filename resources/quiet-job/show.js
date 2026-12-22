'use strict';
const frame=$('#lesson'), slider=$('input'), play=$('#play'), stage=$('main');
const lengthSec=23;
const sceneTime=seconds=>Math.min(seconds,20);
let time=0, last, playing=false, sound=true, ac, raf, prize, W,H,scale,left,offsetY,base,px,py,pw,ph,signY;
function findPrize(){
 const doc=frame.contentDocument;
 const it=doc.createTreeWalker(doc.body,4);
 let node;
 while(node=it.nextNode()){
  let index=node.data.indexOf('US$1 million');
  if(index<0||!node.parentElement.closest('.lesson-image-prose'))continue;
  const mid=node.splitText(index);mid.splitText(12);
  prize=doc.createElement('span');prize.style.cssText='display:inline-block;white-space:nowrap';
  mid.replaceWith(prize);prize.append(mid);
  let style=doc.createElement('style');style.textContent='#automatic-offline-status{display:none!important}';
  doc.head.append(style);return true
 }
}
function size(){
 W=stage.clientWidth;H=stage.clientHeight;base=min(W/1080,H/656,1);
 frame.style.width=W/base+'px';frame.style.height=H/base+'px';
 scale=min(W/1440,H/810);left=(W-scale*1440)/2;offsetY=(H-scale*810)/2;
 let dpr=min(window.devicePixelRatio||1,2);canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
 c.setTransform(dpr,0,0,dpr,0,0);c.lineJoin='round';c.lineCap='round';
 if(prize){measure();draw();requestAnimationFrame(()=>{measure();draw()})}
}
function measure(){
 let r=prize.getBoundingClientRect();px=(r.left+r.width/2)*base;py=(r.top+r.height/2)*base;pw=r.width*base;ph=r.height*base;
 let bottom=Math.max(...Array.from(frame.contentDocument.querySelectorAll('.lesson-image-prose'),a=>a.getBoundingClientRect().bottom*base));
 signY=Math.min(H-W*.048,Math.max(bottom+W*.067,H*.78))
}
function draw(){
 if(!prize)return;
 let t=sceneTime(time),zoom=ease(t,.42,1.91)*(1-ease(t,17.75,19.48)),fog=ease(t,.94,1.85)*(1-ease(t,17.8,19.39));
 let cx=mix(px,W/2,zoom),cy=mix(py,offsetY+300*scale,zoom),w=mix(pw,458*scale,zoom),z=w/pw;
 frame.style.transform='translate('+(cx-z*px)+'px,'+(cy-z*py)+'px) scale('+z*base+')';
 prize.style.opacity=t>1.84?'0':'1';
 c.clearRect(0,0,W,H);
 if(t<.95){begin(cx,cy);box(-w*.52,-ph*z*.56,w*1.04,ph*z*1.12,7,'rgba(255,190,40,'+(.3*ease(t,0,.32))+')');end()}
 begin(left,offsetY,0,scale);
 if(t<.46){
 c.globalAlpha=1-ease(t,0,.46);
 let room=(H-Math.max(0, ...Array.from(frame.contentDocument.querySelectorAll('.lesson-image-prose'),a=>a.getBoundingClientRect().bottom*base)))/scale;
 let f=min(.98,room/349);
 if(f>.26){begin(720,(H-offsetY)/scale+ease(t,0,.46)*295,0,f);
 for(let i=0;i<3;i++)agent(i,(i-1)*426,i===1?-153:-131,i===1?1.06:.89,(i-1)*-.16,2.1,i,0,0,i===2?-1:1);
 end()}
 }
 if(fog>0){
 c.globalAlpha=fog;spotlight(t);
 if(t>=1&&t<12.8){
 let p=ease(t,1.14,1.96)*(1-ease(t,12,12.8));
 begin(720,300,0,p||.0001);c.translate(-720,-300);safe(t);end();
 crew(t)
 }
 concrete(t)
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
 if(!stampBox.hidden)finishArt(finishSeconds);
}
function tone(freq,until,duration=.11,type='sine',vol=.05){
 if(!ac||!sound||ac.state!=='running')return;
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
function stamp(n){return '0:'+String(Math.floor(n)).padStart(2,'0')}
function seek(seconds){
 time=max(0,min(seconds,lengthSec));if(time<lengthSec&&!stampBox.hidden)clearStamp();slider.value=time;$('#elapsed').textContent=stamp(time);
 play.textContent=playing?'Ⅱ Pause':time>=lengthSec?'↻ Replay':time>0?'▶ Resume':'▶ Play';draw()
}
// Transport shared by the animation, sound effects and lesson cue.
// The packaged cue is the 23-second passage starting at 20.5s in the supplied track.
let buffer=null,source=null,mixBus=null,clockStart=0;
function stopMusic(){
 if(source){source.stop();source.disconnect();source=null}
 if(mixBus){mixBus.disconnect();mixBus=null}
}
async function loadMusic(){
 try{
  const response=await fetch('cue.mp3');
  if(!response.ok)throw Error('Cue unavailable');
  buffer=await new OfflineAudioContext(1,1,44100).decodeAudioData(await response.arrayBuffer());
 } catch {
  $('#failure').textContent='Music unavailable. The animation can still play.';
 }
 play.disabled=false;play.focus();
}
function startMusic(){
 stopMusic();
 if(!ac)return;
 clockStart=ac.currentTime-time;
 mixBus=ac.createGain();mixBus.gain.value=.20;mixBus.connect(ac.destination);
 if(!buffer)return;
 const g=ac.createGain(),now=ac.currentTime,remain=lengthSec-time;
 g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(.85,now+min(.045,remain*.25));
 g.gain.setValueAtTime(.85,now+max(remain-.72,remain*.25));g.gain.linearRampToValueAtTime(0,now+remain);
 source=ac.createBufferSource();source.buffer=buffer;source.connect(g);g.connect(ac.destination);
 source.start(now,time,remain)
}
function pause(){playing=false;cancelAnimationFrame(raf);stopMusic();seek(time)}
function tick(now){
 const running=sound&&source&&ac?.state==='running';
 let n=min(lengthSec,running?max(time,ac.currentTime-clockStart):time+max(0,now-last)/1000);last=now;
 fx(sceneTime(time),sceneTime(n));playing=n<lengthSec;seek(n);
 if(playing)raf=requestAnimationFrame(tick);else {stopMusic();pressStamp()}
}
function enableAudio(){if(sound&&window.AudioContext){ac??=new AudioContext();ac.resume().catch(()=>{})}}
play.onclick=()=>{
 if(playing)return pause();enableAudio();if(time>=lengthSec){clearStamp();time=0;}playing=true;
 if(sound)startMusic();last=performance.now();raf=requestAnimationFrame(tick)
};
// After the music, draw in a local coordinate system at the foot of the slide.
const stampBox=$('#imprint');
let stampStart=0,stampFrame=0,finishSeconds=0,finishBus=null;
const signatureImage=$('#imprint img');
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
function finishArt(s){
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
function silenceFinish(){
 if(finishBus){finishBus.disconnect();finishBus=null}
}
function finishSound(){
 if(!sound||!ac)return;
 finishBus=ac.createGain();finishBus.connect(ac.destination);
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
function clearStamp(){
 cancelAnimationFrame(stampFrame);stampBox.hidden=true;finishSeconds=0;silenceFinish()
}
function pressStamp(){
 clearStamp();stampBox.hidden=false;stampStart=performance.now();
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){finishSeconds=3;draw();return}
 finishSound();
 function animate(now){
  finishSeconds=(now-stampStart)/1000;draw();
  if(finishSeconds<2.7)stampFrame=requestAnimationFrame(animate);
  else silenceFinish()
 }
 stampFrame=requestAnimationFrame(animate)
}
$('#audio').onclick=()=>{sound=!sound;$('#audio').textContent='Sound '+(sound?'on':'off');enableAudio();if(!sound){stopMusic();silenceFinish()}else if(playing)startMusic()};
$('#reset').onclick=()=>{pause();seek(0)};
slider.oninput=()=>{const n=+slider.value;pause();seek(n);if(time===lengthSec){enableAudio();pressStamp()}};

function dismiss(move=0){
 pause();clearStamp();parent.postMessage({quietJob:'close',move},location.origin);
}
$('#return').onclick=()=>dismiss();
document.onkeydown=e=>{
 if(e.code==='Space'&&!e.repeat&&e.target.tagName!=='BUTTON'){e.preventDefault();play.click()}
 if(e.key==='Escape')dismiss();
 if(e.target!==slider&&['ArrowLeft','ArrowRight'].includes(e.key))dismiss(e.key==='ArrowLeft'?-1:1);
};
window.addEventListener('pagehide',()=>{pause();clearStamp();ac?.close()});
window.onresize=size;size();seek(0);
let tries=0,check=setInterval(async()=>{
 if(++tries>220){clearInterval(check);$('#status').textContent='Could not load slide 50. Return to the lesson and try again.';return}
 if(findPrize()){
 clearInterval(check);await frame.contentDocument.fonts.ready;size();$('#status').hidden=true;await signatureImage.decode();preparePrint();await loadMusic();
 new ResizeObserver(()=>{measure();draw()}).observe(prize)
 }
},75);
