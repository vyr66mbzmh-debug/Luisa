import {chart,control} from './stat-tools.js';

const sum=a=>a.reduce((u,v)=>u+v,0);
const clean=x=>Number(x.toPrecision(10));
const sequence=(n,a=0)=>Array.from({length:n},(_,i)=>i+a);
function scale(xs){
 const a=Math.min(...xs),b=Math.max(...xs),d=b-a||1;
 return [a-d*.1,b+d*.1];
}
function moments(x,f){
 const total=sum(f),s=sum(x.map((v,i)=>v*f[i])),ss=sum(x.map((v,i)=>v*v*f[i]));
 return [total,s,ss];
}
function read([n,s,ss]){
 const variance='('+ss+')/'+n+'-(('+s+')/'+n+')^2';
 return [['Count',String(n)],['Mean','('+s+')/'+n],['Variance',variance],['Standard deviation','sqrt('+variance+')']];
}
export function data(x,f=null){
 if(!f){
  const counts=new Map();
  for(const v of x)counts.set(v,(counts.get(v)||0)+1);
  x=[...counts.keys()].sort((a,b)=>a-b);
  f=x.map(v=>counts.get(v));
 }
 const h=Math.max(...f),[l,r]=scale(x),width=Math.min(...x.slice(1).map((v,i)=>v-x[i]))*.7;
 const summary=moments(x,f);
 return chart('Frequency distribution',[control('Trial centre',x[0],l,r,(r-l)/300)],[l-width/2,r+width/2,-.08*h,1.25*h],
  ['counts=BarChart({'+x.join(',')+'},{'+f.join(',')+'},'+clean(width)+')','x=@0'],read(summary),
  'Compare the trial centre with the balance point of the frequencies.',['x='+summary[1]+'/'+summary[0]]);
}
// Bounds are continuous class boundaries, including half-unit adjustments
// for observations recorded to the nearest whole unit.
export function grouped(bounds,f,mode='cumulative',missing=[]){
 const [l,r]=scale(bounds),total=sum(f),start=bounds[0],end=bounds.at(-1),step=(end-start)/500;
 const density=f.map((v,i)=>clean(v/(bounds[i+1]-bounds[i])));
 const h=Math.max(...density),commands=[],features=[];
 let a=0;
 const vertices=['('+start+',0)'];
 const mids=f.map((_,i)=>(bounds[i]+bounds[i+1])/2);
 for(const [i,v] of f.entries()){
  const x=bounds[i],y=bounds[i+1],d=density[i];
  if(mode==='histogram'&&d){
   const out=missing.includes(i)?features:commands;
   out.push('bar'+i+'=Polygon(('+x+',0),('+y+',0),('+y+','+d+'),('+x+','+d+'))');
  }
  a+=v;
  vertices.push('('+y+','+a+')');
 }
 const desc=mode==='histogram'?'Frequency density':'Cumulative frequency';
 const params=[control('Class value',start,start,end,step)];
 if(mode==='histogram'){
  commands.push('x=@0');
  features.push('midpoints=Polyline('+mids.map((v,i)=>'('+v+','+density[i]+')').join(',')+')');
 }else{
  params.push(control('Percentile',50,0,100,.5));
  commands.push('trace=Polyline('+vertices.join(',')+')','x=@0','y='+total+'*@1/100');
 }
 const top=mode==='histogram'?h:total;
 const readouts=read(moments(mids,f));
 const below=f.map((v,i)=>'If(@0>='+bounds[i+1]+','+v+',If(@0>'+bounds[i]+',(@0-('+bounds[i]+'))*'+density[i]+',0))').join('+');
 readouts.push(['Estimated count below',below]);
 return chart(desc,params,[l,r,-.08*top,1.2*top],commands,readouts,
  mode==='histogram'?'Compare the area of each bar with its frequency. Summary estimates use class midpoints.':
   'Adjust both guides to meet on the cumulative graph. Summary estimates use class midpoints.',features);
}
function box(...rows){
 const [l,r]=scale(rows.flat());
 const commands=[];
 rows.forEach(([a,b,c,d,e,...out],i)=>{
  const y=1+i*2;
  commands.push('box'+i+'=Polygon(('+b+','+(y-.5)+'),('+d+','+(y-.5)+'),('+d+','+(y+.5)+'),('+b+','+(y+.5)+'))',
   'median'+i+'=Segment(('+c+','+(y-.5)+'),('+c+','+(y+.5)+'))',
   'lower'+i+'=Segment(('+a+','+y+'),('+b+','+y+'))','upper'+i+'=Segment(('+d+','+y+'),('+e+','+y+'))');
  out.forEach((x,j)=>commands.push('out'+i+j+'=('+x+','+y+')'));
 });
 commands.push('x=@0');
 return chart('Compare quartiles',[control('Guide',l,l,r,(r-l)/500)],[l,r,-.3,rows.length*2+.4],commands,
  rows.map((x,i)=>['Interquartile range '+(i+1),x[3]+'-'+x[1]]),'Position the guide over a quartile or a whisker.');
}
function summary(n,s,ss,scaleFactor=1,shift=0){
 const m=s/n,d=Math.sqrt(ss/n-m*m);
 return chart('Summary statistics',[control('Trial centre',m-d,m-3*d,m+3*d,d/100)], [m-3*d,m+3*d,-1,3],
  ['axis=Segment(('+(m-3*d)+',0),('+(m+3*d)+',0))','x=@0'],[
   ...read([n,s,ss]),['Converted mean','('+s+'/'+n+')*'+scaleFactor+'+('+shift+')'],['Converted spread','sqrt('+ss+'/'+n+'-('+s+'/'+n+')^2)*'+scaleFactor]],
  'Reveal the mean and the interval one standard deviation either side.',
  ['centre=('+s+'/'+n+',0)','span=Segment(('+(m-d)+',1),('+(m+d)+',1))']);
}
function position(n){
 return chart('Positions in an ordered list',[control('Percentile',50,0,100,1)],[0,n+1,-1,2],
  ['items=Sequence((j,0),j,1,'+n+')','x='+n+'*@0/100'],[['Fraction of list',n+'*@0/100']],
  'Check how to choose the item or pair of items when the position is an integer.');
}
function coding(a,b,mean,sd){
 const d=Math.max(sd*3,1);
 return chart('Linear coding',[control('Input',mean,mean-d,mean+d,d/100)],[mean-d,mean+d,(mean-d)*a+b,(mean+d)*a+b],
  ['f(x)='+a+'*x+('+b+')','P=(@0,f(@0))'],[['Transformed mean','f('+mean+')'],['Transformed spread',a+'*'+sd]],
  'Move P to compare original and coded values.');
}
const houses=[[0,20,40,60,100,200,300,500],[36,92,74,39,14,27,18]];
const cafe=[[0,30,60,90,120,240,360],[15,31,32,23,17,2]];
const examiners=[[40.5,45.5,50.5,60.5,70.5,90.5,150.5],[4,19,53,37,15,6]];
const distance=[[-.5,9.5,19.5,29.5,39.5,49.5,59.5,69.5,79.5,89.5],[10,19,43,25,8,6,5,3,1]];
const plants=[[0,5,10,15,25,35],[16,24,14,12,4]];
const examTime=[[10.5,20.5,25.5,30.5,35.5,45.5,60.5],[62,88,16,13,11,10]];
const start=s=>Number(s.match(/^(\d+)\./)?.[1]);

function measures(n,s){
 if(/^‹#›\s*(Exercise|Supplementary exercises?\s*$)/i.test(s)||s.trim()==='‹#›')return;
 const q=start(s);
 if([5,6,7,8].includes(n))return data([162,178,150,160,160,170]);
 if([11,13,14,15].includes(n))return data(sequence(6),[6,8,14,9,2,1]);
 if([26,41].includes(n))return [[1,4,7,9,10],[4,9,10,15],[2,4,5,7,8,9,11],[1,2,3,5,6,9,9,10,11,12]].map(x=>data(x));
 if([29,30,31].includes(n))return grouped([.55,.6,.65,.7,.75,.8],[55,45,30,15,5]);
 if([40,68,69,70].includes(n))return grouped(...examTime);
 if([57,58,59].includes(n))return data([30,34,35,39]);
 switch(n){
 case 9:return data([2.2,2.5,2.6,2.65,2.9]);
 case 10:return chart('Missing egg frequency',[control('Trial p',1,0,25)],[0,4,-1,26],
  ['counts=BarChart({1,2,3},{7,@0,2},0.7)','x=1.5'],[['Mean','(7+2*@0+6)/(9+@0)']],'Compare the mean with 1.5.');
 case 12:return data(sequence(5,1),[3,1,0,6,7]);
 case 16:return data(sequence(6,10),[1,3,4,11,7,4]);
 case 17:return grouped([5,6,8,10,12],[8,12,15,5]);
 case 18:return grouped([0,30,60,70,80,100,150],[2,10,17,25,25,6]);
 case 19:return grouped([0,10,20,50,100],[7,3,8,12]);
 case 20:return q===2?grouped([64.5,69.5,74.5,79.5,84.5,89.5,94.5,99.5],[1,4,6,6,8,4,1]):grouped([6,8,10,12,14,16,18],[3,7,9,7,3,2]);
 case 21:return [[5,16,14,22,26,14],[4,12,10,28,25,13]].map(f=>grouped([15.5,25.5,35.5,45.5,55.5,65.5,75.5],f));
 case 22:{
  const m=grouped([0,10,20],[8,60]);
  m.params=[control('Height (cm)',5,0,20,.1)];
  m.commands=[m.commands[0],'x=@0'];
  const below=m.readouts.at(-1)[1];
  m.readouts=[['Estimated count below',below],['Estimated count above','68-('+below+')']];
  m.features=['P=(@0,'+below+')','s=Segment((0,y(P)),P)'];
  m.note='Move the guide to the specified heights. Compare the cumulative count with the total for both classes.';
  return m;
 }
 case 23:return grouped([0,20,40,50],[12,8,20]);
 case 27:return grouped([80,90,100,120,200],[7,5,3,2]);
 case 28:{
  const spec={3:[[10,20,30],[12,5]],4:[[150,200,400],[3,7]],6:[[150,200,400],[15,6]],8:[[0,100,200,300],[5,6,2]]}[q];
  if(spec)return grouped(...spec);
  if(q)return position(({1:11,2:24,5:60,7:35,9:18})[q]);
  break;
 }
 case 32:if(q)return q===1?grouped([1.5,3,4,6],[10,8,14]):grouped([8,10,12,14],[4,3,13]);break;
 case 33:return grouped([9.5,12.5,15.5,18.5,20.5],[7,2,9,4]);
 case 35:return grouped(...distance);
 case 37:return grouped([9.5,12.5,14.5,18.5,22.5],[5,15,7,3]);
 case 38:return grouped([-.5,1.5,3.5,5.5],[18,7,1]);
 case 39:return q===1?grouped([9.5,19.5,29.5,34.5,39.5,44.5,49.5,69.5],[2,18,24,30,27,14,5]):grouped(...(q===2?houses:cafe));
 case 44:return [grouped([-.5,1000.5,1500.5,1700.5,2000.5],[24,29,12,35]),grouped([40,100,300,600,1000],[17,5,8,11])];
 case 45:return grouped([20,30,40,50,60,70],[6,10,18,13,2]);
 case 46:return chart('Open final class',[control('Percentile',80,0,100)],[.7,3.5,-5,106],
  ['trace=Polyline((1,0),(1.5,4),(2,24),(2.5,61),(3,89))','y=@0'],[],'The remaining 11 wingspans are at least 3 m. Their upper boundary is unspecified.');
 case 47:return grouped([900,1000,1100,1200,1300],[3,24,28,15]);
 case 48:return grouped([14.5,16.5,18.5,20.5,22.5],[5,10,35,10]);
 case 49:return data([14.3,12.7,12.4,10.9,9.4,13.2,12.1,10.3,10.3,10.6]);
 case 50:return [grouped(...examTime),grouped(...examiners)];
 case 51:if(q)return grouped(...({3:houses,4:cafe,5:distance}[q]));break;
 case 55:return [data([2,3,3,5,7]),data([3,11])];
 case 56:return [data([2,4,6]),data([1,2,3,4,5])];
 case 60:return data([6.1,8.3,8.3,8.4,8.5,8.7]);
 case 61:return summary(8,86.8,985.88);
 case 62:return summary(20,374,7600);
 case 42:{
  const m=position(43);
  m.params[0][1]=57;
  m.note='Use the unrounded position for grouped observations.';
  return m;
 }
 case 64:return chart('Compare spreads',[control('Number of deviations',1,.1,3,.1)],[0,140,-1,2],
  ['x=70','spanA=Segment((70-5*@0,0),(70+5*@0,0))','spanB=Segment((70-20*@0,1),(70+20*@0,1))'],
  [['Width for X','10*@0'],['Width for Y','40*@0']],'Compare the widths at the same number of standard deviations from 70.');
 case 65:return grouped([0,5,8,11,12,14],[12,6,8,3,2]);
 case 71:return grouped(...plants);
 case 72:return summary(20+30,1200+2100,75000+160000);
 case 73:return summary(15,5*60+10*70,5*(60**2+6**2)+10*(70**2+7**2));
 case 74:return summary(14,9*69+5*83,9*(69**2+15.4**2)+5*(83**2+7.8**2));
 case 76:return q===2?summary(10,241,5905):summary(25,50+86,310+568);
 case 77:return data([8,9,10,11,12,14],[8,28,15,20,3,2]);
 case 78:return q===6?data([0,1,2,3,4],[12,20,10,7,5]):grouped([5,10,15,20,25,30],[5,14,23,6,2]);
 case 79:return summary(30,243,2317);
 case 83:return data([1010,1020,1030,1040,1050]);
 case 84:return [coding(1,-20,36,4),coding(.5,0,72,16),coding(3,-20,35,4),coding(2,0,20,1.5),coding(1/3,10/3,11,27),coding(5,100,40,5)];
 case 85:return [grouped(...examTime),grouped(examTime[0].map(x=>x-5),examTime[1])];
 case 86:return q===3?coding(200,65,1.5,0):summary(100,131,176.84,100,90);
 case 87:return q===7?summary(6,16.1,147.03,100,1000):summary(30,30*10.15,296.4+30*10.15**2,2,1000);
 case 88:return summary(28,28*52.8,7.3+28*52.8**2,1.25,-12);
 case 89:return [position(30),grouped([0,.5,1.2,1.5,2.5],[4,20,5,11])];
 case 90:return [data([1,2,3]),coding(1/3,10/3,11,2),coding(.25,1.25,15,8)];
 }
}
function display(n,s){
 const bins={
  20:[[15,20,50],[15,15]],21:[[15,20,50],[15,15]],23:[[0,10,15,35,45],[40,6,52,10]],
  28:[[.5,2.5,6.5,9.5],[4,3,3]],29:[[3.5,6.5,8.5,9.5,12.5,15.5,20.5],[6,14,21,45,9,5]],
  30:[[0,4,6],[8,9]],31:[[9.5,15.5,18.5],[15,9]],33:[[0,20,30,35,40,50,70],[4,10,15,25,7,6]],
  34:[[9.5,12.5,14.5,17.5,25.5],[6,24,18,12]],35:[[4,8,10,11,12,15,16],[4,8,6,7,5,1]],
  37:[[59.5,60.5,61.5,65.5,67.5,70.5,75.5,78.5,90.5],[12,14,16,24,33,20,9,12]],
  38:examiners,39:plants,40:[[5,10,14,18,25,40],[10,16,24,35,15]],
  41:[[0,200,240,320,400,600,800],[12,28,22,18,12,8]],42:[[.5,10.5,20.5,25.5,30.5,40.5,59.5],[6,15,11,13,8,3]],
  43:[[0,5.5,7.5,10.5,15.5,25.5,50.5],[20,16,18,25,15,10]]
 };
 if(bins[n])return grouped(...bins[n],'histogram',n===33?[2,3]:[]);
 if([25,26,27,32].includes(n))return grouped([10,15,20,30,35,40,45],[30,0,240,90,30,60],'histogram');
 switch(n){
 case 3:return box([3,15,17,22,27]);
 case 4:case 5:{
  // Interpolate against the two end ticks in the original drawing.
  const ticks=n===4?[222.37,321.24,351.48,449.76,684.99]:[219.2,438.4,468.7,566.9,657.7];
  const m=box(ticks.map(x=>(x-(n===4?162.48:166.3))*30/544.31));
  m.note='Positions are estimated from the drawing. Compare the widths on each side of the median.';
  return m;
 }
 case 24:return chart('Runners by time',[control('Time in seconds',14,9,18,.1)],[8,19,-.4,6],
  ['a=Polygon((9,0),(12,0),(12,5),(9,5))','b=Polygon((12,0),(18,0),(18,1.5),(12,1.5))','x=@0'],
  [['Total area','3*5+6*1.5'],['Runners per unit area','60/(3*5+6*1.5)'],['Above threshold','60*If(@0<12,(12-@0)*5+9,(18-@0)*1.5)/(3*5+6*1.5)']],
  'Use the 60 runners to scale the area to the right of the time marker.');
 case 6:return [data([2.2,2.5,2.7,2.7,2.8,3,3.1,3.1,3.2,4,4.7]),data([17,18,18,19,20,20,20,20,21,23,24,32])];
 case 7:return data([11,18,20,27,30,31,32,32,35,36,37,58,63,78,105]);
 case 8:return box([0,8,10,14,21,27]);
 case 9:return box([3,7,12,14,20,25]);
 case 11:return summary(9,92,1428);
 case 12:return box([300,400,550,575,620],[230,270,310,335,360,500]);
 case 13:return data([13,17,19,20,21,21,22,23,24,25,25,25,26,26,26,27,29,30,30,30,33,35,38,46,78]);
 case 14:case 15:return box([25,30,37,50,55],[20,25,30,37,50,53,57]);
 case 16:if(s.includes('Aeroplanes'))return box([5,12,17,28,45,63]);break;
 case 17:case 18:return grouped([9.6,9.7,9.9,10.05,10.2],[1,4,10,17]);
 case 19:return [[1,12,20,27,7,3],[5,17,32,12,4,0]].map(f=>grouped([2.5,3,3.5,4,4.5,5,5.5],f));
 case 36:return [data([100,98,100,100,100,100,100,100,94,100,91,100,100,89,100]),data([92,95,99,96,100,100,90,98,81,99,100,99,91,98,100])];
 }
}
export function dataModels(group,n,s){
 if(group==='a2')return measures(n,s);
 if(group==='a3')return display(n,s);
 if(group==='f2'&&n===35)return data(sequence(10),[2,8,13,17,15,11,7,4,2,1]);
 if(group==='f2'&&n===36)return data(sequence(8),[8,19,28,25,19,11,7,3]);
}
