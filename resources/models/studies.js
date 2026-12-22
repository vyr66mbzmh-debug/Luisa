// Each study declares the variables that can be varied. Only numeric
// parameters enter commands. A caption or a worksheet is never executed.
const studies={
 bounds:['Rounding interval','Vary the recorded value and the rounding unit. Compare the two end points.',['Recorded value',12,0,50,1],['Rounding unit',1,.1,2,.1]],
 rectangle:['Area and perimeter','How do the area and perimeter respond to a change of width?',['Width',6,1,15,.5],['Height',4,1,15,.5]],
 polygon:['Regular polygon','Compare the angles as you change the number of sides.',['Sides',6,3,16,1]],
 root:['Square roots','Compare the side of the square with its area.',['Area',8,1,100,1]],
 factors:['Factor pairs','Each point is a rectangle with integer sides and the same area.',['Area',12,1,300,1]],
 points:['Plot the coordinates','Vary the coordinates and compare the horizontal and vertical distances.'],
 vectors:['Vectors','How does each component change the end point?',['Horizontal',4],['Vertical',3]],
 complex:['Argand diagram','Follow the modulus as you move the point.',['Real part',3],['Imaginary part',4]],
 ratio:['Sharing in a ratio','Keep the total fixed and vary one part.',['First part',3,1,20,1],['Second part',2,1,20,1],['Total',100,1,500,1]],
 percent:['Percentage of a quantity','What happens at 100%?',['Percentage',35,0,200,1],['Quantity',80,1,500,1]],
 fraction:['Parts of a whole','Compare a fraction with one whole.',['Numerator',3,0,24,1],['Denominator',5,1,24,1]],
 sequence:['Arithmetic sequence','Compare the gap between consecutive terms and the slope.',['First term',3],['Difference',2],['Number of terms',8,2,20,1]],
 events:['Two independent events','The two cuts represent probabilities. Which area describes both events?',['P(A)',.6,0,1,.01],['P(B)',.4,0,1,.01]],
 sets:['Two sets','Vary the distance between the centres. When are the sets disjoint?',['Centre distance',3,0,7,.1],['Radius of B',2,1,4,.1]],
 sector:['Sector of a circle','Compare the angle as a fraction of a turn with the fraction of the area.',['Radius',4,.1,16,.1],['Angle (°)',90,1,359,1]],
 bearing:['Three-figure bearing','Measure clockwise from north.',['Bearing (°)',65,0,359,1],['Distance',5,.1,16,.1]],
 tangent:['Gradient of a curve','Move the point along y = x². What happens at the turning point?',['x',2,-5,5,.1]],
 integral:['Area under a curve','Move the upper limit along y = x².',['Upper limit',2,.1,5,.1]],
 motion:['Velocity and time','Compare the gradient and the signed area.',['Initial speed',6,0,50,.5],['Acceleration',-2],['Time',4,.5,20,.5]],
 projectile:['Projectile motion','Vary the launch angle at fixed speed. Ignore air resistance.',['Speed (m/s)',20,1,60,.5],['Angle (°)',35,1,89,1]],
 forces:['Resolving a force','Compare each component with the original force.',['Magnitude (N)',10,1,100,1],['Direction (°)',35,0,360,1]],
 data:['Mean and range','Change one value. Which measures change?',['First value',4],['Second value',6],['Third value',8],['Fourth value',10]],
 turn:['Angles at a point','What is the size of the remaining angle?',['Reflex angle (°)',205,181,265,1],['Second angle (°)',90,10,90,1]],
 arithmetic:['Signed numbers','Move the first number, then add the second number. Which way does a negative step move you?',['Start',3,-10,10,1],['Change',-5,-10,10,1]],
 bag:['Two draws','Move the replacement switch between 0 (keep the first counter out) and 1 (put it back). Read each path from left to right.',['Red',4,1,25,1],['Green',2,1,25,1],['Replacement',0,0,1,1]],
 index:['Equating powers','Write both sides as powers of the same base. Move x until the exponents match.',['x',0,-6,7,1/12]],
 powers:['Powers','Compare successive powers. What does a negative index do?',['Base',2,1,5,.1],['Index',3,-4,5,1]],
 scale:['Similar triangles','How do side lengths and areas change together?',['Scale factor',2,.1,5,.1],['Base',4,1,10,1],['Height',3,1,10,1]],
 direct:['Direct proportion','Which ratio stays fixed along the line?',['Constant',2,.1,10,.1],['Input',3,.1,10,.1]],
 inverse:['Inverse proportion','Which product stays fixed along the curve?',['Constant',8,.1,50,.1],['Input',2,.5,10,.1]],
 polar:['Polar curve','Follow the radius as the angle changes.',['Constant',1,0,3,.1],['Amplitude',2,.1,4,.1],['Angle (°)',45,0,360,1]],
 parametric:['Parametric curve','Follow the point (cos t, sin t) as t increases.',['t (radians)',1,-6.28,6.28,.01]],
 exponential:['Exponential change','Compare successive equal steps along the x-axis.',['Rate',.5,-2,2,.05],['Initial value',1,.5,5,.5]],
 hyperbolic:['Hyperbolic functions','Compare sinh x and cosh x.',['x',1,-3,3,.05]],
 spring:['Elastic string','How does the tension change as you stretch the string?',['Modulus (N)',25,1,80,1],['Natural length (m)',2,1,8,.1],['Extension (m)',1,.1,6,.1]],
 moments:['Moment of a force','The force is vertical. Vary the perpendicular distance to the pivot.',['Force (N)',6,1,20,1],['Distance (m)',3,.1,10,.1]],
 regression:['Scatter and trend','Move the last observation. How does the fitted line change?',['Last height',4,-4,10,.25]],
};
export function study(type,values,more={}){
 const [desc,note,...controls]=studies[type];
 return {kind:'study',type,desc,note,values:values||controls.map(c=>c[1]),...more};
}
export function initStudy(demo,control,controls){
 const specs=studies[demo.type].slice(2);
 demo.values.forEach((v,i)=>{
  const [title,,lo=-15,hi=15,step=.5]=specs[i]||[(demo.labels||'ABCDEFGH')[i>>1]+' · '+(i%2?'y':'x')];
  const scale=demo.type==='direct'&&v>0&&(v<lo||v>hi);
  control(demo.controls?.[i]||title,v,scale?v/20:Math.min(v,lo),scale?v*2:Math.max(v,hi),scale?v/20:step,n=>demo.values[i]=n);
  if(demo.concealed){controls.lastElementChild.dataset.derived='';controls.lastElementChild.hidden=true}
 });
}
export function plotStudy(demo,{api,obj,pt,stats,fmt,sea,berry,navy,gold,show}){
 const v=demo.values,[a,b,c]=v,t=demo.type,rad=Math.PI/180;
 const box=(w,h=w)=>api.setCoordSystem(-w,w,-h,h);
 const line=(name,x,y,u,w,col=sea)=>obj(name,'Segment(('+x+','+y+'),('+u+','+w+'))',col);
 const poly=(name,xy,col)=>obj(name,'Polygon('+xy.map(p=>'('+p.join(',')+')').join(',')+')',col,3,.3);
 const panel=rows=>{if(show)stats(rows.map(([k,n])=>[k,typeof n==='number'?fmt(n,4):n]))};
 const arrow=(x,y)=>{pt('P',[x,y],berry);if(x||y)obj('arrow','Vector((0,0),P)',sea)};
 if(t==='bounds'){
  const mid=Math.round(a/b)*b;
  api.setCoordSystem(mid-2*b,mid+2*b,-1,1);
  line('interval',mid-b/2,0,mid+b/2,0);
  pt('L',[mid-b/2,0],sea);pt('U',[mid+b/2,0],berry);api.setPointStyle('U',2);
  panel([['Rounded value',mid],['Lower bound',mid-b/2],['Upper bound',mid+b/2]]);
 }else if(t==='rectangle'||t==='root'){
  const w=t==='root'?Math.sqrt(a):a,h=t==='root'?w:b;
  api.setCoordSystem(-1,w+1,-1,h+1);poly('rect',[[0,0],[w,0],[w,h],[0,h]],sea);
  panel([['Width',w],['Perimeter',2*(w+h)],['Area',w*h]]);
 }else if(t==='polygon'){
  box(5);poly('regular',Array.from({length:a},(_,i)=>[4*Math.cos(i*2*Math.PI/a),4*Math.sin(i*2*Math.PI/a)]),sea);
  panel([['Interior angle (°)',180-360/a],['Exterior angle (°)',360/a],['Interior sum (°)',180*(a-2)]])
 }else if(t==='factors'){
  api.setCoordSystem(-1,a+2,-1,a+2);obj('f',a+'/x',sea);
  const pairs=[];
  for(let i=1;i*i<=a;i++)if(a%i===0){
   obj('A'+i,'('+i+','+a/i+')',berry);pairs.push(i+' × '+a/i)
  }
  panel([['Factor pairs',pairs.join(', ')]]);
 }else if(t==='points'){
  box(Math.max(5,...v.map(Math.abs))+2);
  const rows=[];
  for(let i=0;i<v.length;i+=2){
   const n=(demo.labels||'ABCDEFGH')[i/2];pt(n,[v[i],v[i+1]],sea);rows.push([n,'('+v[i]+', '+v[i+1]+')'])
  }
  panel(rows);
 }else if(t==='vectors'||t==='complex'||t==='bearing'||t==='forces'){
  const angle=(t==='bearing'?90-a:b)*rad,r=t==='bearing'?b:a;
  const [x,y]=['bearing','forces'].includes(t)?[r*Math.cos(angle),r*Math.sin(angle)]:[a,b];
  box(Math.max(3,Math.abs(x),Math.abs(y))*1.4);
  if(t==='bearing')pt('N',[0,b*1.1],navy);
  arrow(x,y);
  if(x&&y){line('run',0,0,x,0,gold);line('rise',x,0,x,y,navy)}
  panel([['Horizontal',x],['Vertical',y],[t==='complex'?'Modulus':'Magnitude',Math.hypot(x,y)]]);
 }else if(['ratio','percent','fraction','events'].includes(t)){
  const u=t==='events'?a:t==='ratio'?a/(a+b):t==='percent'?a/100:a/b,h=t==='events'?b:1;
  api.setCoordSystem(-.2,Math.max(u,1)+.2,-.4,1.4);
  poly('whole',[[0,0],[1,0],[1,1],[0,1]],navy);
  if(u*h>0)poly('part',[[0,0],[u,0],[u,h],[0,h]],sea);
  if(t==='events'){line('cut',0,h,1,h,berry);line('split',u,0,u,1,gold)}
  if(t==='fraction')for(let i=1;i<b;i++)line('tick'+i,i/b,0,i/b,1,navy);
  panel(t==='ratio'?[['First',c*u],['Second',c*(1-u)]]:[[t==='events'?'P(A and B)':'Value',u*h*(t==='percent'?b:1)]]);
 }else if(t==='sets'){
  api.setCoordSystem(-4,12,-6,6);obj('leftset','Circle((0,0),2)',sea,4,.25);obj('rightset','Circle(('+a+',0),'+b+')',berry,4,.25);
  panel([['Common points',a>2+b?'None':a===2+b?'One':'Overlapping regions']])
 }else if(t==='sector'){
  box(a*1.3);obj('rim','Circle((0,0),'+a+')',navy);
  obj('part','CircularSector((0,0),('+a+',0),('+a*Math.cos(b*rad)+','+a*Math.sin(b*rad)+'))',sea,4,.3);
  panel([['Arc length',a*b*rad],['Area',a*a*b*rad/2]]);
 }else if(t==='sequence'||t==='data'||t==='regression'){
  const ys=t==='sequence'?Array.from({length:c},(_,i)=>a+i*b):t==='data'?v:[1,3,2,4,5,a];
  const sum=ys.reduce((s,y)=>s+y,0),mean=sum/ys.length;
  api.setCoordSystem(-1,ys.length+1,Math.min(0,...ys)-2,Math.max(0,...ys)+2);
  ys.forEach((y,i)=>obj('P'+i,'('+(i+1)+','+y+')',sea));
  if(t==='regression')obj('trend','FitLine({P0,P1,P2,P3,P4,P5})',berry);
  if(t==='data'&&show)line('meanline',0,mean,5,mean,berry);
  panel(t==='sequence'?[['Last term',ys.at(-1)],['Sum',sum]]:[['Mean height',mean],['Range',Math.max(...ys)-Math.min(...ys)]]);
 }else if(t==='scale'){
  api.setCoordSystem(-b*1.25,a*b*1.25,-1,Math.max(c,a*c)*1.25);
  poly('original',[[-b,0],[0,0],[-b,c]],navy);poly('image',[[0,0],[a*b,0],[0,a*c]],sea);
  panel([['Area multiplier',a*a],['New area',a*a*b*c/2]]);
 }else if(t==='tangent'||t==='integral'){
  api.setCoordSystem(-6,6,-3,30);obj('f','x^2',sea);pt('P',[a,a*a],berry);
  if(t==='tangent')obj('slope','Tangent(P,f)',gold);
  else obj('area','Integral(f,0,'+a+')',gold,3,.3);
  panel(t==='tangent'?[['Gradient',2*a]]:[['Area',a**3/3]]);
 }else if(t==='motion'||t==='spring'){
  const u=t==='motion'?a:0,m=t==='motion'?b:a/b,y=u+m*c;
  api.setCoordSystem(-1,c+1,Math.min(0,y)-2,Math.max(y,u)+2);
  line('change',0,u,c,y);pt('P',[c,y],berry);
  panel(t==='motion'?[['Final velocity',y],['Displacement',c*(u+y)/2]]:[['Tension (N)',y],['Energy (J)',y*c/2]]);
 }else if(t==='moments'){
  box(Math.max(a,b)+2);line('arm',0,0,b,0);pt('O',[0,0]);obj('force','Vector(('+b+',0),('+b+','+(-a)+'))',berry);
  panel([['Clockwise moment (Nm)',a*b]])
 }else if(t==='projectile'){
  const x=a*Math.cos(b*rad),y=a*Math.sin(b*rad),range=2*x*y/9.8,height=y*y/19.6;
  api.setCoordSystem(-range*.1,range*1.1,-height*.15,height*1.25);
  obj('flight','Function('+(y/x)+' x - '+(4.9/(x*x))+' x^2,0,'+range+')',sea);
  panel([['Range (m)',range],['Greatest height (m)',height]]);
 }else if(t==='turn'){
  box(5);
  for(const [i,k] of [0,-b,360-b-a].entries())line('ray'+i,0,0,4*Math.cos(k*rad),4*Math.sin(k*rad),i===2?berry:sea);
  panel([['Remaining angle (°)',360-b-a]]);
 }else if(t==='arithmetic'){
  api.setCoordSystem(-22,22,-4,4);
  pt('A',[a,0],navy);
  if(b){obj('stepvec','Vector(('+a+',0),('+(a+b)+',0))',sea);pt('B',[a+b,0],berry)}
  panel([['Sum',a+b],['Product',a*b]]);
 }else if(t==='bag'){
  const n=a+b,k=n-1+c;
  api.setCoordSystem(-1,11,-5,5);
  const rows=[];
  const [first,second]=demo.outcomes||'RG';
  for(const [j,x,y,u,w,colour,count,total] of [
   [1,0,0,4,2,'R',a,n],[2,0,0,4,-2,'G',b,n],
   [3,5,2,9,3.5,'R',a-1+c,k],[4,5,2,9,.5,'G',b,k],
   [5,5,-2,9,-.5,'R',a,k],[6,5,-2,9,-3.5,'G',b-1+c,k]
  ]){
   const outcome=colour==='R'?first:second;
   const col=colour==='R'?berry:sea;
   const mx=(x+u)/2,my=(y+w)/2;
   if(show){
    // Leave a gap for the stacked fraction centred on the stem.
    line('stem'+j,x,y,mx-.18*(u-x),my-.18*(w-y),col);
    line('tip'+j,mx+.18*(u-x),my+.18*(w-y),u,w,col);
    obj('prob'+j,'Text("\\frac{'+count+'}{'+total+'}",('+mx+','+my+'),false,true,0,0)',navy);
   }else line('stem'+j,x,y,u,w,col);
   obj('end'+j,'Text("'+outcome+'",('+(u+.5)+','+w+'),false,false,0,0)',col);
   if(j>2)rows.push([(j<=4?first:second)+outcome,(j<=4?a:b)*count/(n*k)]);
  }
  panel(rows);
 }else if(t==='index'){
  const {base,target,factor,offset,reciprocal,negative}=demo;
  // Compare indices instead of asking the engine to evaluate a negative
  // base at arbitrary real powers. Check the real root after solving.
  const goal=Math.log(Math.abs(target))/Math.log(Math.abs(base));
  const answer=reciprocal?factor/(goal-offset):(goal-offset)/factor;
  const fun=reciprocal?factor+'/x':factor+'*x';
  box(8,Math.max(6,Math.abs(goal)+2));
  obj('leftIndex',fun+'+('+offset+')',sea);
  if(!reciprocal||Math.abs(a)>1e-8)pt('P',[a,(reciprocal?factor/a:factor*a)+offset],sea);
  if(show){
   obj('rightIndex','Line((0,'+goal+'),(1,'+goal+'))',berry);
   pt('Q',[answer,goal],gold);
   panel([['Required index',goal],['x',answer],...(negative?[['Check',base===-8?'∛(−8) = −2':'(−2)⁵ = −32']]:[])]);
  }
 }else if(t==='powers'){
  api.setCoordSystem(-5,6,-.5,Math.max(3,a**b*1.3));obj('f',a+'^x',sea);pt('P',[b,a**b],berry);panel([['Value',a**b]]);
 }else if(t==='polar'||t==='parametric'){
  const theta=t==='polar'?c*rad:a,r=t==='polar'?a+b*Math.sin(theta):1;
  box(t==='polar'?a+b+1:1.5);
  const s=t==='polar'?'('+a+'+'+b+' sin(t))':'1';
  obj('pathcurve','Curve('+s+' cos(t),'+s+' sin(t),t,0,2pi)',sea);arrow(r*Math.cos(theta),r*Math.sin(theta));
  panel([['Radius',r],['x',r*Math.cos(theta)],['y',r*Math.sin(theta)]]);
 }else if(t==='hyperbolic'){
  box(4,11);obj('f','sinh(x)',sea);obj('g','cosh(x)',berry);pt('P',[a,Math.sinh(a)],sea);pt('Q',[a,Math.cosh(a)],berry);
  panel([['sinh x',Math.sinh(a)],['cosh x',Math.cosh(a)]])
 }else if(t==='exponential'){
  box(5,10);obj('f',b+' exp('+a+' x)',sea);panel([['At x = 1',b*Math.exp(a)]]);
 }else{
  const y=t==='inverse'?a/b:a*b;
  box(Math.max(b,.001)*1.4,Math.max(y,.000001)*1.4);obj('f',a+(t==='inverse'?'/':'*')+'x',sea);pt('P',[b,y],berry);panel([['Output',y]]);
 }
}
