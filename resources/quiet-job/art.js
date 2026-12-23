'use strict';
const canvas=document.createElement('canvas'), c=canvas.getContext('2d');
const ink='#142238', gold='#ffca50', paper='#fff9e6', pink='#ff4472', mint='#39dfc7';
const {sin,cos,PI,max,min,abs}=Math, clamp=x=>max(0,min(1,x)), mix=(a,b,p)=>a+(b-a)*p, progress=(t,a,b)=>clamp((t-a)/(b-a)), smooth=x=>x*x*(3-2*x), ease=(t,a,b)=>smooth(progress(t,a,b)), spring=x=>1-Math.pow(1-x,3)*cos(x*7);
function begin(x=0,y=0,r=0,s=1,h=s){c.save();c.translate(x,y);c.rotate(r);c.scale(s,h)}
function end(){c.restore()}
function paint(f,b,w=4){if(f){c.fillStyle=f;c.fill()}if(b){c.strokeStyle=b;c.lineWidth=w;c.stroke()}}
function oval(x,y,w,h,f,b,l){c.beginPath();c.ellipse(x,y,w,h,0,0,2*PI);paint(f,b,l)}
function box(x,y,w,h,r,f,b,l){c.beginPath();c.roundRect(x,y,w,h,r);paint(f,b,l)}
function line(p,b,w,f){c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);if(f)c.closePath();paint(f,b,w)}
function path(p,f,b,w=4){let q=new Path2D(p);if(f){c.fillStyle=f;c.fill(q)}if(b){c.strokeStyle=b;c.lineWidth=w;c.stroke(q)}}
function label(s,x,y,size,color,font='900',family='Arial',stroke,l=4){c.font=font+' '+size+'px '+family;c.textAlign='center';c.textBaseline='middle';if(stroke){c.lineWidth=l;c.strokeStyle=stroke;c.strokeText(s,x,y)}c.fillStyle=color;c.fillText(s,x,y)}
function gradient(y,h,...colors){let g=c.createLinearGradient(0,y,0,y+h);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function star(x,y,r,f,n=5,b=null){let p=[];for(let i=0;i<n*2;i++){let a=i*PI/n-PI/2,d=i%2?r*.53:r;p.push(x+cos(a)*d,y+sin(a)*d)}line(p,b,3,f)}
function burst(x,y,s,r,color,z=1){
 begin(x,y,r,z);let w=22*s.length+43;begin(0,0,0,w/100,.87);star(0,0,106,color,13,ink);end();
 label(s,0,3,50,paper,'italic 1000','"Arial Black",Arial',ink,10);end()
}
function tool(k,t,hit){
 if(k===0){
  box(-7,-112,14,136,5,'#d58f48',ink);box(-15,20,30,19,7,'#57daca',ink);
  path('M-33 -101 L-30 -139 Q-28 -154 0 -171 Q30 -157 32 -136 L34 -101 Z','#a5bed3',ink);
  line([0,-106,0,-148],paper,5);
 }else if(k===1){
  box(-9,-101,18,131,6,'#ff9a38',ink);box(-13,-32,26,60,7,'#786291',ink);
  box(-61,-140,122,66,12,'#3f556f',ink);box(-66,-144,21,75,7,'#a6bfd1',ink);box(45,-144,21,75,7,'#a6bfd1',ink);
  star(0,-107,20,gold);
 }else if(k===2){
  begin(hit*4*sin(125*t),0);box(-9,-3,34,50,6,'#53647e',ink);
  box(30,-31,75,10,4,'#a2c1d7',ink,3);for(let i=0;i<5;i++)line([62+8*i,-31,67+8*i,-21],ink,3);
  box(30,-45,29,38,7,'#607594',ink);box(-31,-58,74,61,13,gradient(-58,61,'#90d5ff','#247abd'),ink);
  for(let i=0;i<3;i++)line([-17+i*9,-45,-13+i*9,-28],ink,4);end()
 }else{
  box(-16,-52,32,18,4,'#253345',ink);box(-24,-44,48,87,10,k===3?black:mint,ink);
  box(-8,-62,21,12,3,'#ddd',ink,3);star(0,-15,13,crimson)
 }
}
// Articulated characters redrawn for the animation from the supplied group portrait.
const tags=['claude-165','claude-762','claude-617'];
const outline='#190f19', scarlet='#e50d2d', ruby='#9c1028', skin='#ffd2b8', sole='#ffbd24';
function cap(i,t,run){
 begin(-7,-99,[-.14,.025,.105][i]+.05*run*sin(22*t));
 path('M-41 18 C-54 -7 -39 -31 -10 -33 Q11 -35 23 -17 L32 2 Q-5 -6 -41 18Z', gradient(-35,46,'#50ca2e','#119c19','#057018'),outline,3);
 path('M-39 9 Q-44 -14 -23 -26 Q-31 -7 -25 3Z','#056b21');
 path('M-12 -32 Q-24 -28 -24 -5',null,'#074b1a',1.7);
 path('M-41 17 Q-17 -12 19 -8 C38 -13 60 -37 73 -29 Q87 -16 62 0 Q54 6 34 7 Q19 -3 -5 1 Q-22 3 -41 17Z','#15971a',outline,2.7);
 path('M3 -4 C29 -8 56 -37 71 -28 C53 -28 41 -4 24 0Z','#4cca2a');
 path('M-37 12 Q-11 -9 19 1',null,'#074b1a',1.8);end()
}
function face(i,t,hit,run){
 const blink=(t*1.07+i*.56)%3.4<.095;
 begin(-3,-14,.049*sin(t*5+i)+hit*.03*sin(t*57)+[-.045,.06,-.09][i],[.96,1.05,1][i],[1.03,.96,1][i]);
 path('M-40 -63 Q-54 -85 -39 -100 Q-12 -120 18 -102 C38 -89 47 -61 46 -36 Q62 -15 43 0 C24 17 -15 14 -31 -1 Q-48 -15 -44 -53Z',gradient(-85,98,skin,'#ffcaae','#ea9074'),outline,3);
 path('M-42 -81 Q-56 -60 -41 -30 Q-32 -19 -26 -47 L-28 -78Z',outline);
 path('M-34 -67 C-56 -84 -65 -59 -51 -51 Q-37 -40 -34 -55',skin,outline,2.6);
 path('M-51 -61 Q-47 -70 -40 -60',null,'#bd6546',2.4);
 path('M-35 -73 L-11 -79 Q-2 -111 18 -89 Q39 -109 45 -71 L48 -62 Q43 -48 25 -57 Q12 -60 2 -51 Q-13 -42 -20 -61 L-35 -64Z','#0d0c14',outline,2);
 for(let j=0;j<2;j++){
  begin(j?33:6,j?-75:-72,j?-.12:.23);
  if(blink){path('M-7 2 Q0 -4 7 1',null,'white',2.7)}
  else{
   path('M-8 -14 Q-9 -21 1 -10 L8 -3 C10 17 -9 24 -8 -14Z','white');
   oval(3+1.6*sin(t*5),5,3.9,9,outline)
  }end()
 }
 path('M-13 -89 Q-2 -103 13 -80 M22 -81 Q33 -101 39 -94',null,outline,4);
 path('M-24 -39 C-17 -58 3 -46 19 -50 C27 -60 50 -63 57 -58 C73 -44 57 -25 44 -20 Q14 -6 -12 -27Z','#ffdbc2');
 path('M-26 -37 Q-18 -54 2 -48 Q14 -46 26 -53 M60 -52 Q66 -37 47 -27',null,outline,2);
 begin(54,-56,-.52);oval(0,0,17,12,'#0c0d14',outline,2);oval(3,-5,6,3,'white');end();
 path('M-13 -39 Q9 -9 49 -31 L40 -10 Q6 11 -13 -39Z','white',outline,2.8);
 path('M-19 -34 Q-15 -42 -7 -39 M47 -33 L51 -29',null,outline,2.4);
 path('M5 -25 L10 -11 M23 -23 L23 -5 M37 -26 L35 -9',null,'#78413d',1.3);
 // Five o'clock shadow follows each jaw. Keep the teeth and muzzle clear.
 path('M-41 -35 Q-31 -28 -20 -36 Q-3 13 41 -9 L50 -20 Q52 -7 39 1 C19 15 -10 12 -29 -2 Q-40 -13 -41 -35Z','#4b414950');
 const bristle=randomPaint(235+i*17);
 for(const [x,y] of [[-37,-30],[-30,-32],[-23,-30],[-34,-23],[-26,-23],[-18,-23],[-31,-16],[-23,-16],[-14,-16],[-26,-9],[-17,-9],[-9,-10],[-3,-6],[-12,-3],[-21,-3],[-4,1],[4,0],[11,3],[18,1],[25,1],[33,-2],[39,-5],[45,-11]]){
  const lean=x*.058+bristle()*1.8-1;
  line([x,y,x+lean,y+2.4+bristle()*1.6],'#281f26',1.55+bristle()*.6)
 }
 cap(i,t,run);end()
}
function glove(flip=1){
 begin(0,0,0,flip,1);
 path('M-24 -10 Q-32 -12 -31 5 Q-31 23 -21 20 L-12 15 L-12 -6Z','#e1effb',outline,2.6);
 path('M-21 4 Q-20 -11 -11 -14 L11 -15 C21 -15 21 -7 18 -5 Q26 -2 21 6 Q24 15 17 17 Q12 26 -5 22 Q-20 20 -21 4Z',gradient(-12,35,'white','#fff','#b9d7ec'),outline,2.8);
 path('M18 -5 Q10 -6 6 -4 M21 6 Q12 4 7 6 M17 16 Q11 13 6 15',null,outline,1.7);
 path('M-18 -5 Q-6 -24 6 -17 Q14 -11 3 -6 L-3 -2', 'white',outline,2.2);end()
}
function boot(side,b,run){
 begin(side*29,62,side*(-.29+run*b*1.02));
 path('M-28 -8 Q-34 12 -24 29 Q-27 41 -19 46 L17 47 Q26 39 20 31 Q36 6 26 -14Z',gradient(-5,49,'#153eb6','#1766ff','#164fe8'),outline,3);
 path('M-22 30 Q-12 38 2 37 M20 31 L12 34',null,'#0b288e',2.6);
 begin(0,44,side*.24-run*b*side*.85,side<0&&run<.55?-1:1,1);
 path('M-20 -1 Q-9 -8 11 -3 C17 -1 19 8 31 6 Q56 3 56 19 C55 32 20 29 0 26 L-21 21Z',gradient(-1,26,'#e28c0d',sole,'#ffdb65'),outline,2.8);
 path('M-21 17 Q22 31 55 18 Q59 36 -22 23Z',paper,outline,2);
 path('M10 3 L18 1 M15 8 L24 5',null,'#9b5716',2);
 end();end()
}
function agent(i,x,y,s,r,t,k=i,hit=0,run=0,dir=1){
 const b=sin(t*20+i*2),width=[.96,1.07,1][i];
 begin(x,y-abs(b)*10*run,r,s*dir*width,s);
 boot(-1,b,run);boot(1,b,run);
 oval(0,58,62,29,'#1253ea',outline,3);
 path('M-63 44 Q-58 78 58 64 L60 49Z',sole,outline,3);
 path('M-48 -22 Q-6 -40 41 -21 Q68 -14 69 29 Q75 43 62 48 L62 58 Q-1 80 -62 55 L-61 48 Q-77 33 -69 6Z',gradient(-23,90,'#fa1634',scarlet,'#c30724'),outline,3.4);
 path('M-59 46 Q-17 66 62 47 L60 57 Q-4 78 -60 54Z',ruby,outline,2);
 path('M-50 -17 Q-11 9 41 -13 L46 -20 Q-13 -7 -44 -26Z',ruby,outline,2.5);
 begin(-48,-8,run*b*.33);
 path('M-4 -12 C-32 -11 -59 15 -53 31 Q-51 47 -28 54 L2 42 L-8 20 L-22 16 Q-11 11 -8 6',scarlet,outline,3);
 path('M-51 21 Q-50 36 -27 36 L-24 50 Q-48 43 -51 21',ruby);
 path('M-28 12 L-21 17 L-29 19',null,outline,2);
 begin(-26,33,.56);glove();end();end();
 const swing=k===1?.72+.90*hit:k===0?.44+hit*.94:k===2?-.16:.24;
 const hx=91+run*b*9,hy=21-run*b*19;
 let sleeve='M45 -21 Q67 -27 '+(hx-5)+' '+(hy-17)+' L'+(hx+1)+' '+(hy+13)+' Q65 '+(hy+23)+' 51 13';
 path(sleeve,scarlet,outline,3);
 path('M53 11 Q65 '+(hy+11)+' '+(hx-3)+' '+(hy-7)+' L'+(hx-1)+' '+(hy+12)+' Q66 '+(hy+18)+' 52 12',ruby);
 face(i,t,hit,run);
 // Reverse the local reflection on the badge alone so lettering never mirrors.
 begin(0,20,.044,dir,1);box(-46,-14,92,28,2,'#ffcd48',outline,2.6);
 c.font='bold 18px Arial';c.textAlign='center';c.textBaseline='middle';c.fillStyle=outline;c.fillText(tags[i],0,1,86);end();
 begin(hx,hy,swing);
 if(k>=0)tool(k,t,hit);begin(0,10,-.2);glove();end();end();end()
}
function bag(x,y,s,r){
 begin(x,y,r,s);oval(0,109,122,14,'#09162144');
 path('M-32 -72 L-60 -124 Q-35 -144 -10 -122 Q30 -149 51 -123 L25 -72 C148 48 101 110 59 110 L-62 110 C-135 97 -105 -9 -32 -72Z',gradient(-135,245,'#ffa72b','#ffe175','#eda425'),ink,7);
 path('M-66 45 Q-78 3 -36 -34',null,'#fff4a4',11);
 box(-40,-84,77,22,10,'#b95736',ink);line([24,-72,53,-50,62,-23],ink,6);
 label('$1M',0,37,61,ink,'1000','"Arial Black", Arial',paper,6);end()
}
function safe(t){
 let op=ease(t,8.15,9), shake=t>4.55&&t<8.05?4:0;
 begin(720+shake*sin(t*100),386+shake*cos(t*67));
 oval(0,246,365,32,'#0006');
 for(let j of [-1,1])box(222*j-40,197,80,54,11,'#4b6379',ink,6);
 box(-324,-225,648,452,46,gradient(-225,452,'#aec5d5','#556b81','#273951'),ink,9);
 box(-300,-202,600,402,28,'#172437',ink,5);
 for(let i=0;i<24;i++){let a=i*PI/12;line([0,30,cos(a)*180,30+sin(a)*119],'#ffb93044',9)}
 for(let j of [-1,1])for(let n of [-1,1]){oval(j*293,n*192,11,11,'#8ea1b4',ink,3);line([j*293-5,n*192+5,j*293+5,n*192-5],ink,3)}
 if(op>0&&t<9.01)bag(0,42,.9,0);
 begin(-270,0,0,1-1.47*op,1);
 box(-3,-179,546,358,24,gradient(-180,360,'#597996','#364e69'),ink,6);
 box(15,-160,510,320,18,null,'#8eaec1',3);
 if(op<.66){
 box(36,-133,468,89,12,gold,ink,5);label('US$1 million',270,-82,58,ink,'bold','Georgia');
 begin(270,63,t<4?0:(t-4)**2*1.36);
 oval(0,0,75,75,'#223950',ink,6);oval(0,0,62,62,null,'#b5cee4',11);
 for(let j=0;j<6;j++){begin(0,0,j*PI/3);line([0,0,0,-70],ink,15);line([0,0,0,-70],gold,8);oval(0,-74,10,10,gold,ink,3);end()}
 oval(0,0,20,20,gold,ink);end();
 for(let j=0;j<3;j++)oval(72+34*j,67,10,10,t>5+j*1.3?mint:pink,ink);
 for(let i=0;i<4;i++)box(392,30+i*19,82,10,4,ink)
 }
 end();for(let j of [-1,1])box(-297,j*96-40,48,80,12,'#8a9fb3',ink);end()
}
function glitter(x,y,t,n=26,range=1){
 for(let i=0;i<n;i++){let p=(i*.413+t*1.9)%1,a=i*33.36,r=p*(100+i%5*33)*range;
 begin(x+r*cos(a),y+r*sin(a)+p*p*75,p*10);star(0,0,(1-p)*13+2,[gold,paper,pink,mint][i%4],4);end()}
}
// Cut each glyph separately. Gaps in the black leave the stencil counters attached.
const glyphs={
 Z:'M0 0H65V19L27 80H65V100H0V81L39 20H0Z',
 E:'M0 0H62V19H23V40H55V59H23V81H63V100H0Z',
 R:'M0 0H22V100H0Z M27 0H42Q65 0 65 28Q65 49 51 55L68 100H43L28 57V42Q43 43 43 31Q43 17 27 18Z',
 O:'M30 0Q0 1 0 30V70Q0 99 30 100V82Q22 82 22 70V30Q22 18 30 18Z M36 0Q66 1 66 30V70Q66 99 36 100V82Q44 82 44 70V30Q44 18 36 18Z',
 C:'M65 35H43V26Q43 17 33 17Q22 17 22 29V71Q22 83 33 83Q43 83 43 74V64H65V75Q65 100 33 100Q0 100 0 72V28Q0 0 33 0Q65 0 65 26Z',
 L:'M0 0H23V80H60V100H0Z',
 A:'M0 100L18 0H30V38L23 100Z M36 0H48L67 100H44L42 83H30L32 66H40L36 38Z',
 U:'M0 0H23V72Q23 82 33 82Q43 82 43 72V0H66V72Q66 100 33 100Q0 100 0 72Z',
 D:'M0 0H22V100H0Z M28 0H35Q66 0 66 29V71Q66 100 35 100H28V82Q43 82 43 70V30Q43 18 28 18Z',
 // Separate plates for the permanent and washable parts of the A.
 I:'M0 0H22V100H0Z',
 J:'M34 0H50L69 100H45L42 82H27L29 65H39Z',
 W:'M0 0H17L22 65L27 0H40L45 65L50 0H67L57 100H37L33 59L29 100H9Z',
 S:'M63 32H42Q43 16 32 17Q14 20 34 37L52 50C74 66 70 100 33 100Q0 100 0 68H22Q22 87 36 82Q49 77 29 63L10 48C-9 32 -1 0 34 0Q64 0 63 32Z',
 H:'M0 0H23V39H43V0H66V100H43V59H23V100H0Z'
};
const black='#141414', crimson='#ce1422';
function randomPaint(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
function texture(w,h,draw){
 const el=document.createElement('canvas');el.width=w;el.height=h;const p=el.getContext('2d');draw(p,randomPaint(w));return el
}
function fleck(p,x,y,r){p.beginPath();p.arc(x,y,r,0,PI*2);p.fill()}
function stencil(word){
 const big=word==='ZERO', advance=77;
 let width=word.length*advance-11-(word.split(' ').length-1)*44;
 return texture((width+58)*3,500,(p,rnd)=>{
  p.scale(3,3);p.translate(28,21);
  let x=0;
  for(let l of word){
   if(l===' '){x+=33;continue}
   p.save();p.translate(x,rnd()*3);p.rotate((rnd()-.5)*.04);
   let shape=new Path2D(glyphs[l]);p.fillStyle=black;
   p.shadowColor='#090909ae';p.shadowBlur=6;p.fill(shape);p.shadowBlur=0;
   p.globalAlpha=.65;
   for(let n=0;n<650;n++)fleck(p,rnd()*(l==='I'?32:84)-6,rnd()*116-8,.07+rnd()**5*.8);
   p.globalAlpha=1;
   p.globalCompositeOperation='destination-out';
   for(let n=0;n<560;n++)fleck(p,rnd()*68,rnd()*106,.12+rnd()**5*.95);
   p.restore();x+=advance
  }
  p.fillStyle=black;
  if(big){
   for(let [xx,hh] of [[8,26],[12,9],[96,14],[163,8],[213,28],[242,13]]){
    p.fillRect(xx,97,1.45,hh);fleck(p,xx+.7,96+hh,1.35)
   }
  }
  for(let n=0;n<(word==='I'?0:160);n++){p.globalAlpha=rnd()*.7;fleck(p,rnd()*(width+30)-15,rnd()*127-12,.22+rnd()**5*1.8)}
 })
}
const zeroPrint=stencil('ZERO');
const wall=texture(1690,970,(p,rnd)=>{
 p.fillStyle='#e7e4dc';p.fillRect(0,0,1690,970);
 for(let n=0;n<3800;n++){
  p.fillStyle=n%2?'#67615606':'#ffffff12';fleck(p,rnd()*1690,rnd()*970,3+rnd()*51)
 }
 for(let n=0;n<80000;n++){
  p.fillStyle=n%2?'#4e453424':'#ffffff5a';fleck(p,rnd()*1690,rnd()*970,rnd()**5*1.6+.24)
 }
 for(let x of [198,1485]){
  p.fillStyle='#524c4027';p.fillRect(x,0,2,970);p.fillStyle='#ffffff8c';p.fillRect(x+2,0,2,970);
  for(let y of [180,790]){p.fillStyle='#fff9';fleck(p,x+25,y+2,8);p.fillStyle='#44453f6a';fleck(p,x+25,y,8)}
 }
});
function tag(x,y,w,p=1,stretch=1){
 if(!p)return;
 begin(x,y,-.045*stretch,w/475,w*stretch/475);
 c.beginPath();c.rect(-250,-150,505*p,300);c.clip();
 c.drawImage(zeroPrint,-247,-108,494,252);
 end()
}
// Each cutout is painted separately. The surviving stem of the A is the I.
const namePrint=stencil('CLAUDE'), tailPrint=stencil('S HERE');
const stemPrint=stencil('I'), washPrint=stencil('WJ');
const redWash=texture(washPrint.width,washPrint.height,p=>{
 p.drawImage(washPrint,0,0);
 p.globalCompositeOperation='source-in';
 const dye=p.createLinearGradient(0,63,0,365);
 dye.addColorStop(0,'#510811');dye.addColorStop(.55,'#ac101d');dye.addColorStop(1,'#ce101b');
 p.fillStyle=dye;p.fillRect(0,0,p.canvas.width,p.canvas.height)
});
function signature(x,y,w,p,seconds,bottom){
 if(!p)return;
 // Work directly in stencil units and keep the whole line centred as it tightens.
 const unit=w/1112,settle=ease(seconds,1.68,2.55);
 begin(x,y,-.043,unit);
 if(p<1){c.beginPath();c.rect(-570,-110,1140*p,220);c.clip()}
 function print(img,x){c.drawImage(img,x-28,-71,img.width/3,img.height/3)}
 print(namePrint,-528+60*settle);
 print(tailPrint,121-59*settle);
 begin(44-17*settle,0);
 // The left leg straightens as the crossbar drains off.
 c.transform(1,0,-.125*(1-settle),1,6.25*(1-settle),0);
 print(stemPrint,0);end();
 if(seconds<1.85){
  begin(-33,0);
  // The uneven lower edge fills with red, then drains from the top.
  function edge(h){
   c.moveTo(-30,h);
   for(let u=-30;u<=175;u+=1.5)c.lineTo(u,h+sin(u*.41)*3+sin(u*.16)*6+sin(u*.87)*2);
   c.lineTo(175,101);c.lineTo(-30,101);c.closePath()
  }
  c.beginPath();edge(mix(-81,80,ease(seconds,.68,1.84)));c.clip();
  print(washPrint,0);
  c.beginPath();edge(mix(78,-80,ease(seconds,0,.79)));c.clip();
  print(redWash,0);end()
 }
 // Let the trails separate from the letters and run completely off the page.
 if(seconds>0&&seconds<2.81){
  const trails=[[15,.19,2.31,4.4],[24,.39,2.66,2.2],[46,.41,2.19,2.6],
    [55,.12,2.54,5.1],[115,.61,2.46,2.3],[130,.25,2.74,4.9],[141,.38,2.24,2.2]];
  for(const [pos,delay,finish,r] of trails){
   if(seconds<=delay||seconds>=finish)continue;
   const u=pos-33,room=(bottom-y)/unit+u*sin(.043)-44;
   const run=progress(seconds,delay,finish),bead=ease(run,0,.14);
   const len=(room+22)*run**1.8;
   const cut=(room+22)*progress(seconds,1.54+delay*.47,finish)**1.43;
   begin(u,48,.043);
   const curve=Math.sin(pos)*min(len/60,1)*3;
   const wet=c.createLinearGradient(-r,0,r,0);
   wet.addColorStop(0,'#790816');wet.addColorStop(.42,'#de1925');wet.addColorStop(1,'#840914');
   c.globalAlpha=bead;
   c.beginPath();c.moveTo(0,cut);c.bezierCurveTo(0,mix(cut,len,.35),curve,mix(cut,len,.55),curve,len);
   c.lineWidth=r*1.65;c.strokeStyle=wet;c.stroke();
   if(!cut)oval(0,1,1.7*r,2*r,'#bc101d');
   begin(curve,len);c.scale(r,r);
   path('M-.83 -5 C-.8 -2 -1.85 -1.6 -1.85 .4 C-1.8 3.2 1.8 3.2 1.85 .4 C1.85 -1.5 .75 -2 .83 -5Z',wet);
   oval(-.7,.12,.31,.75,'#ff9088');end();end()
  }
 }
 end()
}
function concrete(t){
 if(t<=12.06)return;
 begin();c.globalAlpha*=ease(t,12.06,12.85);
 const g=gradient(-200,1260,'#d7d3cc','#e9e5de','#dfdcd5');
 box(-3000,-3000,6000,6000,0,g);
 let pattern=c.createPattern(wall,'repeat');c.translate(-125,-80);c.fillStyle=pattern;c.fillRect(-3000,-3000,6000,6000);end()
}
function spotlight(t){
 let g=c.createRadialGradient(720,364,45,720,364,905);g.addColorStop(0,'#357390');g.addColorStop(1,'#0a1832');
 box(-2000,-2000,4000,4000,0,g);
 begin(720,365,.045*t);for(let j=0;j<32;j++){begin(0,0,j*PI/16);line([0,0,3000,-115,3000,150],null,0,'#ffffff0b');end()}end();
 for(let j of [-1,1])line([720+j*630,-180,720-j*(200+sin(t*3)*385),965],'#faffca15',115)
}
function crew(t){
 const punch=sin(t*9),attack=ease(t,4.25,4.9)*(1-ease(t,7.85,8.14));
 const actors=[[245,497,.98],[718,120,.73],[1190,490,1]];
 actors.forEach(([x,y,s],i)=>{
 if(t<2.27||t>=12.53)return;
 let d=i===2?-1:1,drop=ease(t,8.38,9.79);
 let xx=x,yy=y;
 let a=attack*(i===2?1:.5+.5*punch);
 if(i===1){xx+=mix(0,-124,ease(t,4.22,5));yy+=a*15}
 xx=mix(xx,[414,1210,957][i],drop);yy=mix(yy,546+i*26,drop)+sin(drop*PI)*(i===1?-170:42);
 let exit=1700*ease(t,10.28,12.53);
 if(t>9.76&&i!==0&&exit<1450)line([764+1700*ease(t,10.28,12.53),559,xx+exit-45,yy+15],gold,8);
 agent(i,xx+exit,yy,s,d*.12*a+.06*sin(t*7+i),t,t<8.6?i:-1,a,drop,drop>.5?1:d)
 });
 if(attack>.52){glitter(1041,458,t,16,.65);if(punch>.6){glitter(420,445,t,11,.48);glitter(744,184,t,12,.42)}}
 if(t>3.28&&t<4.51)burst(1090,168,'SHHH!',.13,gold,spring(progress(t,3.28,3.6))*.84);
 if(t>4.8&&t<6.14)burst(1170,245,'BZZZT!',.14,mint,1+.06*punch);
 if(t>6.11&&t<7.81)burst(272,209,'CLONK!',-.17,gold,1+.08*punch);
 if(t>8&&t<9.37)burst(305,157,'click!',.08,pink,spring(progress(t,8,8.34)));
 if(t>=9&&t<12.55){
 let p=ease(t,9,9.86),x=720+1700*ease(t,10.28,12.53),y=428+156*p-sin(PI*p)*167-abs(sin(t*15))*13*p;
 if(t<10.52)glitter(x,y,t,36,1.5);
 bag(x,y,.9+.38*p,.1*sin(t*13)*p);
 }
}

// Draw the same three actors continuously, in front of the transition to the safe.
function approach(t,targetX,targetY,w,bottom){
 const open=ease(t,1.14,1.96);
 const landing=ease(t,1.92,2.27);
 for(const i of [0,2,1]){
  const side=i-1, dir=i===2?-1:1;
  const start=[.04,0,.085][i];
  const rise=progress(t,start,.53+start);
  const dash=ease(t,.32+start,1.18+start);
  const stride=(1-landing)*ease(t,start,.28);
  // Rise from completely out of frame, then converge just under the moving amount.
  const floor=bottom+165-336*(1-(1-rise)**2);
  const nearX=targetX+side*(w*.5+(i===2?196:157));
  const nearY=targetY+(side?94:185);
  let x=mix(720+side*490,nearX,dash);
  let y=mix(floor,nearY,dash);
  let s=mix(.87,side?.76:.71,dash);
  let tilt=dir*(.16+.08*sin(13*t+i))*(1-open);
  if(side){
   // Flank the expanding door and spring into position on either side.
   const flank=ease(t,i===0?1.04:1.14,i===0?1.61:1.96);
   x=mix(x,i===0?245:1190,flank)+side*42*sin(PI*flank);
   y=mix(y,i===0?497:490,open)-64*sin(PI*open)+19*sin(PI*landing);
   s=mix(s,i===0?.98:1,open);
   tilt+=side*.37*sin(PI*open);
  }else{
   // Vault around the left edge of the lettering and land above the safe.
   const leap=ease(t,1.06,1.94);
   x=mix(x,718,leap)-204*sin(PI*leap);
   y=mix(y,120,leap)-103*sin(PI*leap)+17*sin(PI*landing);
   tilt-=2*PI*leap;
   s=mix(s,.73,leap)
  }
  agent(i,x,y,s,tilt+.06*sin(t*7+i),t,i,0,stride,dir);
 }
}

export {canvas,c,begin,end,box,label,safe,crew,approach,concrete,spotlight,tag,signature,
        agent,burst,oval,line,path,glove,star,texture,randomPaint,fleck,progress,ease,mix,
        ink,gold,paper,mint,black,crimson,outline};
