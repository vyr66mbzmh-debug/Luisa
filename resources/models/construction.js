// Only authored tools and arithmetic are executable. Prompt text stays in the
// separate source panel. No scripts, commands supplied via URLs or file access.
const primitives=new Set(('Median Quartile1 Quartile3 Min Max Mean Q1 Q3 Element LCM GCD Segment Polygon Circle Center Vector Line Angle Ray Semicircle Rotate Text Midpoint Point AngleBisector PerpendicularBisector PerpendicularLine ParallelLine Intersect Tangent Ellipse Arc CircularArc CircularSector Curve Function If Polyline PolyLine Spline Integral Sum Sequence BarChart Histogram BinomialDist Normal Poisson Distance Length Area sin cos tan asin acos atan atan2 sinh cosh tanh sqrt abs exp ln log log10 floor ceil round min max nCr nPr x y').split(' '));
export function validCommand(s){
 if(typeof s!=='string'||s.length>4800||/[^a-zA-Z0-9 ._+,=@:*/^(){}π°!<>≤≥≠|&"\-]/.test(s))return false;
 const body=s.replace(/"[^"]*"/g,'');
 if(body.includes('"'))return false;
 for(const [,fn] of body.matchAll(/([A-Za-z][A-Za-z_0-9]*)\s*\(/g))
  if(!primitives.has(fn)&&!/^([a-zA-Z]|[fgh]\d+)$/.test(fn))return false;
 return true;
}
function substitute(s,params){
 if(!validCommand(s))throw Error('Invalid construction expression');
 return s.replace(/@(\d+)/g,(_,i)=>{
  const n=params[i]?.[1];
  if(!Number.isFinite(n))throw Error('Missing parameter');
  return '('+n+')';
 });
}
export function setup(d,control){
 for(const row of d.params||[]){
  const [label,x,min,max,step]=row;
  if(![x,min,max,step].every(Number.isFinite)||x<min||x>max||step<=0)throw Error('Invalid range for '+label);
  control(label,x,min,max,step,v=>row[1]=v);
 }
}
export function construct(d,{api,colour,show,stats,fmt,sea,navy,berry,gold}){
 if(d.collisionMasses){
  const [light,heavy]=d.collisionMasses;
  const scale=Math.sqrt(heavy/light),theta=Math.atan(1/scale);
  const count=Math.min(Math.round(d.params[0][1]),Math.ceil(Math.PI/theta)-1);
  const turn=2*Math.ceil(count/2)*theta;
  const state={u0:((-1)**count)*scale*Math.sin(turn),v0:-scale*Math.cos(turn)};
  d={...d,commands:['n0='+count,...d.commands.map(c=>{
   const key=c.split('=')[0];
   return Object.hasOwn(state,key)?key+'='+state[key].toFixed(12):c;
  })]};
 }
 const bounds=d.bounds;
 if(!bounds?.every(Number.isFinite)||bounds[1]<=bounds[0]||bounds[3]<=bounds[2])throw Error('Invalid window');
 // Keep equal units on both axes so circles and angles retain their geometry.
 const [l,r,b,t]=bounds,w=Math.max(r-l,1.5*(t-b))/2,h=w/1.5;
 if(d.independentAxes)api.setCoordSystem(l,r,b,t);else api.setCoordSystem((l+r)/2-w,(l+r)/2+w,(t+b)/2-h,(t+b)/2+h);
 let i=0;
 const draw=(cmd,revealed=false)=>{
  const expr=substitute(cmd,d.params);
  const names=api.evalCommandGetLabels(expr);
  if(!names)throw Error('Invalid geometry '+expr);
  for(const name of names.split(',')){
   const type=api.getObjectType(name);
   const vertex=type==='point',fill=type==='polygon';
   const hue=revealed?berry:vertex?navy:fill?sea:[sea,navy,gold,berry][i++%4];
   api.setLabelVisible(name,vertex&&/^[A-Z](?:_?\d)?$/.test(name));
   api.setFixed(name,true,false);
   colour(name,hue,4,fill?.13:undefined);
   if(vertex)api.setPointSize(name,4);
  }
 };
 for(const cmd of d.commands)draw(cmd);
 if(show){
  for(const cmd of d.features||[])draw(cmd,true);
  if(d.readouts?.length)stats(d.readouts.map(([label,expr],j)=>{
   const id='measure'+j;
   if(!api.evalCommand(id+'='+substitute(expr,d.params)))throw Error('Invalid measure '+expr);
   api.setVisible(id,false);
   const v=api.getValue(id);return [label,Number.isFinite(v)?fmt(v,6):'Undefined'];
  }));
 }
}
