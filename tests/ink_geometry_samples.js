'use strict';
const assert=require('node:assert/strict');
const geometry=require(process.argv[2]||'../slide-ink-geometry.js');
function edges(corners){const points=[];for(let j=1;j<corners.length;j++){const a=corners[j-1],b=corners[j],dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy);for(let i=0;i<24;i++){const t=i/24,bow=(6*Math.sin(3*Math.PI*t)+2*Math.sin(9*Math.PI*t))*Math.sin(Math.PI*t);points.push({x:a.x+t*dx-bow*dy/l,y:a.y+t*dy+bow*dx/l});}}points.push(corners.at(-1));return points;}
const samples={
 line:Array.from({length:100},(_,i)=>{const t=i/99;return{x:20+220*t,y:20+35*t+8*Math.sin(4*Math.PI*t)+2*Math.sin(17*Math.PI*t)};}),
 rectangle:edges([{x:20,y:20},{x:220,y:45},{x:190,y:170},{x:70,y:145},{x:27,y:25}]),
 triangle:edges([{x:50,y:12},{x:220,y:165},{x:5,y:145},{x:53,y:20}]),
 circle:Array.from({length:118},(_,i)=>{const a=2*Math.PI*i/120,r=75*(1+.1*Math.sin(3*a)+.04*Math.sin(7*a));return{x:140+1.18*r*Math.cos(a),y:130+.95*r*Math.sin(a)};})
};
for(const angle of [0,.33,1.1])for(const[kind,points]of Object.entries(samples)){
 const rotated=points.map(p=>({x:p.x*Math.cos(angle)-p.y*Math.sin(angle),y:p.x*Math.sin(angle)+p.y*Math.cos(angle)}));
 const result=geometry.recognise(rotated);assert.equal(result?.kind,kind,kind+' rough sample at '+angle);
 if(kind==='triangle'){
  const sides=result.points.map((vertex,i)=>geometry.distance(vertex,result.points[(i+1)%3])).sort((a,b)=>a-b);
  const [a,b,c]=sides;
  assert.ok(Math.min(b-a,c-b)<1e-6 || Math.abs(a*a+b*b-c*c)<1e-6);
 }
 if(kind==='rectangle'){assert.equal(result.points[0].y,result.points[1].y);assert.equal(result.points[1].x,result.points[2].x);const[a,b,c,d]=result.points,u={x:b.x-a.x,y:b.y-a.y},v={x:d.x-a.x,y:d.y-a.y};assert.ok(Math.abs(u.x*v.x+u.y*v.y)<1e-6);assert.ok(Math.hypot(c.x-(b.x+d.x-a.x),c.y-(b.y+d.y-a.y))<1e-6);}
}
const star=Array.from({length:11},(_,i)=>{const a=i*Math.PI/5,r=i%2?35:100;return{x:120+r*Math.cos(a),y:120+r*Math.sin(a)};});
for(const points of [edges([{x:0,y:0},{x:0,y:150},{x:100,y:150},{x:100,y:0}]),edges(star),edges([{x:0,y:0},{x:240,y:0},{x:150,y:160},{x:90,y:160},{x:0,y:0}]),edges([{x:0,y:0},{x:240,y:0},{x:330,y:160},{x:90,y:160},{x:0,y:0}]),[{x:0,y:0},{x:3,y:5}]])assert.equal(geometry.recognise(points),null,'uncertain/open/tiny marks remain freehand');
console.log('12 rotated uneven shape fits and 5 freehand rejection cases passed.');
const wavy=Array.from({length:100},(_,i)=>({x:i*2,y:15*Math.sin(i/99*4*Math.PI)}));
assert.equal(geometry.recognise(wavy,10),null,'precise setting preserves this wavy mark');
assert.equal(geometry.recognise(wavy,100)?.kind,'line','forgiving setting tidies the same trace');
assert.equal(geometry.recognise(samples.rectangle,0),null,'zero disables shape assistance');
console.log('Runtime assistance changes the same trace immediately; Off preserves freehand.');
