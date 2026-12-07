/* Fit intentionally held handwriting in visible CSS pixels, not perfect traces. */
(function(root){
'use strict';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function segment(p,a,b){const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);}
function simplify(p,t){
 if(p.length<3)return p;
 let far=0,index=0;for(let i=1;i<p.length-1;i++){const d=segment(p[i],p[0],p.at(-1));if(d>far){far=d;index=i;}}
 return far>t?[...simplify(p.slice(0,index+1),t).slice(0,-1),...simplify(p.slice(index),t)]:[p[0],p.at(-1)];
}
// Fit the sketched corners by retaining the base and adjusting the opposite vertex.
function tidyTriangle(vertices) {
 const sides = vertices.map((p,i)=>distance(p,vertices[(i+1)%3]));
 const nearlyRegular = Math.min(...sides) / Math.max(...sides) >= .90;
 let best, leastMovement = Infinity;
 for (let i=0;i<3;i++) {
  const first=vertices[i], last=vertices[(i+1)%3], tip=vertices[(i+2)%3];
  const length=distance(first,last), ux=(last.x-first.x)/length, uy=(last.y-first.y)/length;
  const mid={x:(first.x+last.x)/2,y:(first.y+last.y)/2};
  const along=(tip.x-mid.x)*ux+(tip.y-mid.y)*uy;
  const height=-(tip.x-mid.x)*uy+(tip.y-mid.y)*ux;
  function candidate(offset, altitude) {
   const adjusted={x:mid.x+offset*ux-altitude*uy,y:mid.y+offset*uy+altitude*ux};
   const movement=distance(tip,adjusted);
   if(movement<leastMovement){best=[first,last,adjusted];leastMovement=movement;}
  }
  if(nearlyRegular) candidate(0,Math.sign(height)*length*Math.sqrt(3)/2);
  else {
   candidate(0,height); // Apex on the perpendicular bisector.
   const radius=Math.hypot(along,height);
   if(radius>0) candidate(along*length/(2*radius),height*length/(2*radius)); // Thales' circle.
  }
 }
 return best;
}

function recognise(input,assistance=75){
 const level=Math.max(0,Math.min(100,Number.isFinite(Number(assistance))?Number(assistance):75));
 if(level===0)return null;
 const a=level/100;
 const p=[];for(const v of input)if(!p.length||distance(v,p.at(-1))>1)p.push(v);
 if(p.length<2||p.length>8000)return null;
 const xs=p.map(v=>v.x),ys=p.map(v=>v.y),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y,diag=Math.hypot(w,h);
 if(diag<30)return null;
 const length=p.slice(1).reduce((s,v,i)=>s+distance(p[i],v),0),ends=distance(p[0],p.at(-1));
 // Wobble is expected. Fit a line rather than requiring almost exact path length.
 const deviations=p.map(v=>segment(v,p[0],p.at(-1)));
 if(ends/Math.max(1,length)>(.85-.3*a)&&Math.max(...deviations)<diag*(.05+.1*a)&&deviations.reduce((a,b)=>a+b,0)/p.length<diag*(.02+.04*a))return{kind:'line',points:[p[0],p.at(-1)]};
 if(p.length<8||ends>diag*(.24+.16*a)||Math.min(w,h)<25||length>diag*4.5)return null;
 const tolerance=diag*.075;
 let poly=simplify([...p,p[0]],tolerance).slice(0,-1);
 // Starting halfway along an edge is normal; do not count that seam as a corner.
 for(let changed=true;changed&&poly.length>3;){changed=false;for(let i=0;i<poly.length;i++){if(segment(poly[i],poly[(i+poly.length-1)%poly.length],poly[(i+1)%poly.length])<tolerance){poly.splice(i,1);changed=true;break;}}}
 const edgeError=points=>p.reduce((sum,v)=>sum+Math.min(...points.map((a,i)=>segment(v,a,points[(i+1)%points.length]))),0)/p.length;
 if(poly.length===3){const[first,second,third]=poly,area=Math.abs((second.x-first.x)*(third.y-first.y)-(second.y-first.y)*(third.x-first.x))/2;if(area>w*h*(.2-.1*a)&&edgeError(poly)<diag*(.04+.06*a))return{kind:'triangle',points:tidyTriangle(poly)};}
 if(poly.length===4){
  const[origin,b,,d]=poly,u={x:b.x-origin.x,y:b.y-origin.y},v={x:d.x-origin.x,y:d.y-origin.y},lu=Math.hypot(u.x,u.y),lv=Math.hypot(v.x,v.y);
  const corners=poly.map((q,i)=>{const prev=poly[(i+3)%4],next=poly[(i+1)%4],ax=prev.x-q.x,ay=prev.y-q.y,bx=next.x-q.x,by=next.y-q.y;return Math.abs(ax*bx+ay*by)/(Math.hypot(ax,ay)*Math.hypot(bx,by)||1);});
  if(lu>=15&&lv>=15&&Math.max(...corners)<(.4+.4*a)&&corners.reduce((a,b)=>a+b,0)/4<(.22+.26*a)&&edgeError(poly)<diag*(.04+.06*a)){
   // Fit all points to a rotated rectangular frame, straightening uneven corners.
   const ex={x:u.x/lu,y:u.y/lu},ey={x:-ex.y,y:ex.x};
   const us=p.map(q=>q.x*ex.x+q.y*ex.y),vs=p.map(q=>q.x*ey.x+q.y*ey.y),left=Math.min(...us),right=Math.max(...us),top=Math.min(...vs),bottom=Math.max(...vs);
   const point=(u,v)=>({x:ex.x*u+ey.x*v,y:ex.y*u+ey.y*v});
   const fitted=[point(left,top),point(right,top),point(right,bottom),point(left,bottom)];
   // Confidence must describe the fitted result, not merely its source polygon.
   // Deliberate trapeziums and parallelograms must remain freehand.
   if(edgeError(fitted)<diag*(.035+.04*a)){
    const centre=point((left+right)/2,(top+bottom)/2);
    const horizontal=Math.abs(ex.x)>=Math.abs(ex.y);
    const hw=(horizontal?right-left:bottom-top)/2, hh=(horizontal?bottom-top:right-left)/2;
    return {kind:'rectangle',points:[[-hw,-hh],[hw,-hh],[hw,hh],[-hw,hh]].map(([dx,dy])=>({x:centre.x+dx,y:centre.y+dy}))};
   }
  }
 }
 if(poly.length>=5&&w/h>(.75-.4*a)&&w/h<(1.4+.8*a)){
  const cx=x+w/2,cy=y+h/2,rx=w/2,ry=h/2,error=p.reduce((sum,v)=>sum+Math.abs(Math.hypot((v.x-cx)/rx,(v.y-cy)/ry)-1),0)/p.length;
  if(error<(.09+.2*a))return{kind:'circle',x:cx,y:cy,r:(w+h)/4};
 }
 return null;
}
const api={recognise,distance};if(typeof module==='object'&&module.exports)module.exports=api;else root.LuisaInkGeometry=api;
})(typeof window==='undefined'?globalThis:window);
