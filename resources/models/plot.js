import {fmt,round,expression,ink,emerald,wine,amber} from './parser.js';
function geometry(q,abc,show,N){
 const items=[],dots=[],stats=[];
 const add=(name,cmd,color=emerald,weight=6)=>items.push({name,cmd,color,weight});
 const point=(x,y,color)=>{dots.push([x,y,color]);add('P'+dots.length,'('+x+','+y+')',color)};
 if(q.special){
  let sum=0;
  for(let n=1;n<=N;n++){sum+=1/(n*n);point(n,sum,emerald)}
  if(show)add('f','0x+pi^2/6',amber,4);
  return {items,dots,stats:[['Partial sum',fmt(sum)],['Limit π²/6',fmt(Math.PI**2/6)]],box:[-1,Math.max(11,N+1),0.85,1.8],equation:'1 + 1/2² + … + 1/'+N+'²',curves:show?[{fn:x=>Math.PI**2/6,color:amber}]:[]};
 }
 const [a,b,c]=abc,fn=x=>a*x*x+b*x+c;
 const D=round(b*b-4*a*c),h=a?-b/(2*a):0,k=fn(h);
 const roots=a?(D<0?[]:D===0?[h]:[h-Math.sqrt(D)/Math.abs(2*a),h+Math.sqrt(D)/Math.abs(2*a)]):b?[-c/b]:[];
 const valid=x=>!q.domain||x>=q.domain[0]&&x<=q.domain[1];
 const drawnRoots=roots.filter(x=>valid(x)&&(!q.discrete||Number.isInteger(x)));
 let x0=Math.min(-1,h,...roots),x1=Math.max(1,h,...roots);
 let pad=Math.max(.8,(x1-x0)*.2);
 x0-=pad;x1+=pad;
 if(a&&roots.length===2&&Math.abs(roots[0]-roots[1])<1&&Math.abs(h)<2){x0=Math.min(h-1.25,-.25);x1=Math.max(.25,h+1.25)}
 if(q.domain){const [l,r]=q.domain;x0=l-.09*(r-l);x1=r+.09*(r-l)}
 if(q.points){x0=Math.min(x0,q.points[0][0]-1);x1=Math.max(x1,q.points.at(-1)[0]+1)}
 if(q.capacity){x0=-2;drawnRoots.unshift(0)}
 if(q.family){x0=Math.min(x0,-4);x1=Math.max(x1,5)}
 if(q.compare){x0=Math.min(x0,-6);x1=Math.max(x1,6)}
 const ys=[0,fn(q.domain?.[0]??(x0+.09*(x1-x0))),fn(q.domain?.[1]??(x1-.09*(x1-x0))),...q.points?.map(p=>p[1])||[]];
 if(valid(h))ys.push(k);if(valid(0))ys.push(c);
 const lo=Math.min(...ys),hi=Math.max(...ys),gap=Math.max(.7,(hi-lo)*.14);
 const box=[x0,x1,lo-gap,hi+gap];
 const curves=[],equation=q.capacity?'r = 25,000p for £0 ≤ p ≤ £15. For £15 ≤ p ≤ £40, r = '+expression(abc,'p'):(q.from?'g':q.discrete?'Value':'y')+' = '+expression(abc,q.axis||q.v);
 let cmd='('+a+')*x^2+('+b+')*x+('+c+')';
 if(q.discrete){
  for(let x=q.domain[0];x<=q.domain[1];x++)point(x,fn(x),emerald);
 }else{
  if(q.domain)cmd='Function('+cmd+','+q.domain.join(',')+')';
  add('f',cmd);curves.push({fn,color:emerald,domain:q.domain});
 }
 if(q.capacity){add('g','Function(25000x,0,15)',ink,4);curves.push({fn:x=>25000*x,color:ink,domain:[0,15]})}
 if(q.family)q.family.forEach(([u,v,w],i)=>{
  const color=i?amber:ink;add(i?'g':'h','('+u+')*x^2+('+v+')*x+('+w+')',color,3);curves.push({fn:x=>u*x*x+v*x+w,color})
 });
 if(q.compare){add('g',q.compare,ink,4);curves.push({fn:x=>x+5,color:ink})}
 if(show){
  if(q.level||q.from||q.compare){
   const m=q.compare?1:0,level=q.level||(q.compare?5:fn(q.from)+1);
   if(!q.compare){add('l','0x+('+level+')',ink,3);curves.push({fn:()=>level,color:ink})}
   const delta=(b-m)**2-4*a*(c-level);
   const xx=a?(delta<0?[]:[(m-b-Math.sqrt(delta))/(2*a),(m-b+Math.sqrt(delta))/(2*a)]):b!==m?[(level-c)/(b-m)]:[];
   const contacts=[...new Set(xx.filter(valid))].sort((u,v)=>u-v);
   for(const x of contacts)point(x,fn(x),ink);
   stats.push([q.level?'At 32.5 mpg':q.from?'Yield + 1':'Intersections',contacts.map(x=>fmt(x,3)).join(', ')||'None',ink]);
   if(q.level)stats.push(['At 120 mph',fmt(fn(120))+' mpg']);
   if(q.from)stats.push(['At 20 kg/ha',fmt(fn(20))+' t/ha']);
  }
  if(a){
   if(valid(h)&&!q.discrete){add('axisline','Line(('+h+',0),('+h+',1))',amber,2);point(h,k,amber)}
   if(!q.domain||valid(h)&&!q.discrete)stats.push([a>0?'Minimum':'Maximum','('+fmt(h)+', '+fmt(k)+')',amber]);
   if(!q.capacity)stats.push(['Discriminant',fmt(D)]);
  }
  for(const r of drawnRoots)point(r,0,wine);
  stats.push([q.domain?'Roots in context':'Real roots',!a&&!b?(c?'None':'All inputs'):drawnRoots.map(r=>fmt(r)).join(', ')||(roots.length?'Outside domain':'None'),wine]);
  if(a&&!D&&!q.domain)stats.at(-1)[1]+=' (repeated)';
  if(q.points)for(const [x,y] of q.points)point(x,fn(x),ink);
  if(valid(0)&&!q.discrete&&!q.level&&!q.from){stats.push(['Vertical intercept',fmt(c),ink]);if(c)point(0,c,ink)}
 }
 return {box,curves,dots,items,stats,equation,axis:show&&a&&valid(h)&&!q.discrete?h:null};
}
let perspective;
// Rebuilding the entire applet for every slider movement resets the camera
// and accumulates delayed layout work in Classic. Keep the current view.
export function clearPlot(api,view){
 if(perspective!==view){
  api.newConstruction();api.setPerspective(view);perspective=view;
 }else{
  for(const name of api.getAllObjectNames().reverse())if(api.exists(name))api.deleteObject(name);
 }
}
function plot(api,m){
 api.setRepaintingActive(false);
 try{
  clearPlot(api,'G');api.setAxesVisible(true,true);api.setGridVisible(true);api.setCoordSystem(...m.box);
  for(const {name,cmd,color,weight} of m.items){
   if(!api.evalCommand(name+'='+cmd)||!api.exists(name)||!api.isDefined(name))throw Error('Unable to draw '+name);
   api.setColor(name,...color.slice(1).match(/../g).map(c=>parseInt(c,16)));api.setFixed(name,true,false);api.setLabelVisible(name,false);
   if(name.startsWith('P'))api.setPointSize(name,6);else api.setLineThickness(name,weight);
   if(name==='axisline')api.setLineStyle(name,1);
  }
 }finally{api.setRepaintingActive(true)}
}
function preview(m){
 const [x0,x1,y0,y1]=m.box,X=x=>960*(x-x0)/(x1-x0),Y=y=>640*(y1-y)/(y1-y0);
 const axis=(a,b)=>{const step=10**Math.floor(Math.log10((b-a)/6)),d=[1,2,5,10].find(i=>i*step>=(b-a)/10)*step;
 return Array.from({length:Math.min(16,Math.ceil((b-a)/d)+1)},(_,i)=>round((Math.ceil(a/d)+i)*d)).filter(v=>v<=b)};
 let s='<svg viewBox="0 0 960 640" xmlns="http://www.w3.org/2000/svg" style="font:16px system-ui;fill:#38556b">';
 for(const v of axis(x0,x1))s+='<path d="M'+X(v)+' 0v640" stroke="'+(v?'#dde7ed':ink)+'"/><text x="'+(X(v)+5)+'" y="627">'+fmt(v)+'</text>';
 for(const v of axis(y0,y1))s+='<path d="M0 '+Y(v)+'h960" stroke="'+(v?'#dde7ed':ink)+'"/><text x="6" y="'+(Y(v)-5)+'">'+fmt(v)+'</text>';
 if(m.axis!=null)s+='<path d="M'+X(m.axis)+' 0v640" stroke="'+amber+'" stroke-width="2" stroke-dasharray="8 5"/>';
 for(const {fn,color,domain} of m.curves){
  let [l,r]=domain||[x0,x1],path='';
  for(let i=0;i<=480;i++){const x=l+i*(r-l)/480;path+=(i?'L':'M')+X(x)+' '+Y(fn(x))}
  s+='<path fill="none" stroke="'+color+'" stroke-width="4" d="'+path+'"/>';
 }
 for(const [x,y,color] of m.dots)s+='<circle cx="'+X(x)+'" cy="'+Y(y)+'" r="6" fill="'+color+'"/>';
 return s+'</svg>';
}

export {geometry,plot,preview};
