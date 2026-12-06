/* Pure geometry; coordinates are visible CSS pixels. */
(function(root){
'use strict';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function simplify(p,t){
 if(p.length<3)return p;
 const a=p[0],b=p.at(-1),dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy;let far=0,index=0;
 for(let i=1;i<p.length-1;i++){const q=p[i],u=len?Math.max(0,Math.min(1,((q.x-a.x)*dx+(q.y-a.y)*dy)/len)):0,d=Math.hypot(q.x-a.x-u*dx,q.y-a.y-u*dy);if(d>far){far=d;index=i;}}
 return far>t?[...simplify(p.slice(0,index+1),t).slice(0,-1),...simplify(p.slice(index),t)]:[a,b];
}
function recognise(p){
 // Discard tiny sampling jitter, especially while a Pencil remains held.
 const sampled=[];for(const v of p)if(!sampled.length||distance(v,sampled.at(-1))>1)sampled.push(v);p=sampled;
 if(p.length<2||p.length>4000)return null;
 const xs=p.map(v=>v.x),ys=p.map(v=>v.y),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y,diag=Math.hypot(w,h);
 if(diag<30)return null;
 const length=p.slice(1).reduce((s,v,i)=>s+distance(p[i],v),0),ends=distance(p[0],p.at(-1));
 if(ends/Math.max(1,length)>.96)return{kind:'line',points:[p[0],p.at(-1)]};
 if(p.length<8||ends>diag*.18||Math.min(w,h)<25||length>diag*4)return null;
 let poly=simplify([...p,p[0]],diag*.045).slice(0,-1);
 // A closed polygon may begin halfway along an edge: remove that seam.
 for(let changed=true;changed&&poly.length>3;){changed=false;for(let i=0;i<poly.length;i++){const a=poly[(i+poly.length-1)%poly.length],b=poly[i],c=poly[(i+1)%poly.length];const deviation=Math.abs((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x))/Math.max(1,distance(a,c));if(deviation<diag*.045){poly.splice(i,1);changed=true;break;}}}
 if(poly.length===3){const[a,b,c]=poly,area=Math.abs((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x))/2;return area>w*h*.2?{kind:'triangle',points:poly}:null;}
 if(poly.length===4){
  const[a,b,c,d]=poly,u={x:b.x-a.x,y:b.y-a.y},v={x:d.x-a.x,y:d.y-a.y},lu=Math.hypot(u.x,u.y),lv=Math.hypot(v.x,v.y);
  if(lu<15||lv<15||Math.abs(u.x*v.x+u.y*v.y)/(lu*lv)>.22||distance({x:a.x+u.x+v.x,y:a.y+u.y+v.y},c)>diag*.15)return null;
  const ex={x:u.x/lu,y:u.y/lu},ey={x:-ex.y,y:ex.x},height=v.x*ey.x+v.y*ey.y;
  return{kind:'rectangle',points:[a,b,{x:b.x+ey.x*height,y:b.y+ey.y*height},{x:a.x+ey.x*height,y:a.y+ey.y*height}]};
 }
 if(poly.length>=6&&w/h>.78&&w/h<1.28){const cx=x+w/2,cy=y+h/2,r=(w+h)/4,error=p.reduce((sum,v)=>sum+Math.abs(Math.hypot(v.x-cx,v.y-cy)-r),0)/p.length/r;if(error<.1)return{kind:'circle',x:cx,y:cy,r};}
 return null;
}
const api={recognise,distance};if(typeof module==='object'&&module.exports)module.exports=api;else root.LuisaInkGeometry=api;
})(typeof window==='undefined'?globalThis:window);
