import {model} from './book-geometry.js';
import {charts} from './book-data.js';

// Non-uniform scales are deliberate for statistical plots. Plot in a fixed
// rectangle and keep the original horizontal measurements on the controls.
const segment=(name,x,y,u,v)=>name+'=Segment(('+x+','+y+'),('+u+','+v+'))';
const fixed=x=>Number(x.toPrecision(10));
const frame=[-2,13,-1.3,8.5];
const axis=[segment('axisX',0,0,12,0),segment('axisY',0,0,0,7)];
const txt=(name,t,x,y)=>name+'=Text("'+t+'",('+x+','+y+'))';
function bar(name,x,y,w){
 return name+'=Polygon(('+x+',0),('+w+',0),('+w+','+y+'),('+x+','+y+'))';
}
export function plotData(id){
 if(!charts[id])return;
 const [kind,rows]=charts[id];
 if(kind==='curve'){
  const x0=rows[0][0],x1=rows.at(-1)[0],y1=rows.at(-1)[1];
  const X=x=>fixed((x-x0)*12/(x1-x0)),Y=y=>fixed(y*7/y1);
  const cmds=[...axis,txt('start',x0,0,-.5),txt('end',x1,12,-.5),txt('total',y1,-1,7)];
  // Interpolate only between control points on the printed curve.
  for(let i=1;i<rows.length;i++){
   const [x,y]=rows[i-1],[u,v]=rows[i];
   cmds.push(segment('curve'+i,X(x),Y(y),X(u),Y(v)));
  }
  cmds.push(segment('level',0,'7*@0/'+y1,12,'7*@0/'+y1),segment('reader','12*(@1-'+x0+')/'+(x1-x0),0,'12*(@1-'+x0+')/'+(x1-x0),7));
  return model('Cumulative frequency',[['Frequency',0,0,y1,1],['Reading',x0,x0,x1,.1]],frame,cmds,[],
   'Move the two guides to read the graph. Straight segments join the printed curve’s sample points.');
 }
 if(kind==='density'||kind==='shape'){
  // Several printed histograms leave the density scale unnumbered. Never
  // treat an arbitrary graphical height in those as an observed density.
  const min=id==='B03-1-28'?5:rows[0][0],max=rows.at(-1)[1],peak=Math.max(...rows.map(z=>z[2]));
  const X=t=>fixed((t-min)*12/(max-min));
  const cmds=[...axis,txt('start',min,0,-.6)];
  if(kind==='density')cmds.push(txt('peak',peak,-1,7));
  for(const [i,[l,r,h]] of rows.entries()){
   if(i===0&&l!==min)cmds.push(txt('left',l,X(l),-.6));
   cmds.push(bar('bar'+i,X(l),fixed(7*h/peak),X(r)),txt('edge'+i,r,X(r),-.6));
  }
  cmds.push(segment('cursor','12*(@0-'+min+')/'+(max-min),0,'12*(@0-'+min+')/'+(max-min),7),
   segment('level',0,'7*@1/100',12,'7*@1/100'));
  return model('Histogram',[['Horizontal reading',min,min,max,(max-min)/200],['Height (% of tallest bar)',0,0,100,.5]],frame,cmds,[],
   kind==='shape'?'Use the given information to calibrate the unnumbered density scale.':'Use the guides to compare the widths and heights of the bars.');
 }
 const discrete=kind==='discrete',cf=kind==='cf',nums=rows.map(r=>r.at(-1)),unknown=nums.includes(null);
 const max=Math.max(...nums)*(unknown?1.75:1.15);
 const width=12/rows.length;
 const params=[],cmds=[...axis],features=[];
 for(const [i,row] of rows.entries()){
  const label=discrete?String(row[0]):cf?'≤ '+row[1]:row[0]+' to '+row[1];
  const val=row.at(-1);
  params.push([val===null?'Trial x':label,val??0,0,Math.ceil(max),1]);
  const height='7*@'+i+'/'+fixed(max);
  cmds.push(bar('bar'+i,fixed((i+.15)*width),height,fixed((i+.85)*width)),
   txt('tick'+i,discrete?row[0]:row[1],fixed((i+.35)*width),-.65));
 }
 // Keep class counts distinct from the histogram or cumulative plot
 // requested as the student's answer.
 const title=cf?'Cumulative counts':'Frequency by group';
 return model(title,params,frame,cmds,features,discrete?'The horizontal labels give the number of mice. Vary the missing frequency.':
  'The labels show upper class limits. Compare the '+(cf?'cumulative counts.':'frequencies, using equal bar widths.'));
}
export function statistics(n){
 const lists={
  16:[2,3,3,4,5,6,6,8,9,10,11,13,14,15,18],
  17:[4,0,21,32,51,6,102,69,17,9,42],
  18:[18,5,7,12,11,18,15,16,17,13,14],
  19:[18,18,19,20,24,25,25,26,28,28,29,29,29,30,30],
  20:[45,41,35,44,38,47,47,39,37,43,42],
  22:[23,20,14,23,17,24,24,18,16,22,21],
  42:[2,3,4,6,21,26,27,32,34,61,72],
  44:[1,1,2,4,6,8,8,9,11,12,15]
 };
 if(lists[n]){
  const list=lists[n],rows={},max=Math.max(...list);
  const commands=[segment('axis',0,0,12,0)];
  for(let i=0;i<list.length;i++){
   const y=rows[list[i]]=(rows[list[i]]||0)+1;
   commands.push('dot'+i+'=Circle(('+12*list[i]/max+','+y+'),0.12)');
  }
  commands.push(segment('position','12*@0/'+max,0,'12*@0/'+max,5));
  return model('Frequency dot plot',[['Reading',0,0,max,.1]],frame,commands,[],
   'Each circle represents one observation. Move the vertical line to locate the middle and quarter positions.');
 }
 const cases={
  1:['aabc',7,'Mode 7, median 8.5 and mean 9. Keep a < b < c.'],
  2:['abcde',5,'Total 45, median 8, mode 5 and range 10.'],
  3:['abcde',7,'Median 7, mode 8 and range 5.'],
  4:['47xTyy',9,'4, 7, x, 10, y, y. Median 9 and mean 11.'],
  13:['aabF',30,'a, a, b, 40. Range 14 and median 30.'],
  14:['xxyQ',12,'x, x, y, 15. Median 12.5 and range 4.'],
  23:['xTy',10,'x, 10, y. Mean 11 and range 7.'],
  24:['abcd',15,'Mean 15, sum of the first three 39 and range 10.'],
  39:['x5yzTW',8,'x, 5, y, z, 10, 12. Range 9, median 8 and mode 10.']
 };
 if(cases[n]){
  const [list,seed,condition]=cases[n];
  const vars=[...new Set(list.match(/[a-z]/g))],max=seed*2.5+10;
  const params=vars.map(k=>['Trial '+k,seed,0,Math.ceil(max),1]);
  const commands=[...list].map((k,i)=>{
   const h=vars.includes(k)?'@'+vars.indexOf(k):({T:10,F:40,Q:15,W:12})[k]||k;
   return 'v'+i+'=Segment((0,'+i+'),(12*'+h+'/'+max+','+i+'))';
  });
  return model('Test the ordered values',params,frame,commands,[],condition+' Read from bottom to top.');
 }
 if(n===15)return model('Compare the two tests',[['Science median',27],['Science IQR',18],['Maths median',24.5],['Maths IQR',11]],
  [-5,55,-3,29],[segment('science',0,18,'@0',18),segment('spreadS',0,14,'@1',14),
   segment('maths',0,7,'@2',7),segment('spreadM',0,3,'@3',3)],[],'The top pair represents Science. In each pair compare the median first, then the interquartile range.');
}

export function sequences(n){
 // Fit the two given arithmetic-series conditions. Points represent
 // actual terms or partial sums. Nothing is rounded inside a condition.
 const U=(n,k)=>'@0+('+n+'-1)*@1-('+k+')';
 const S=(n,k)=>'('+n+')*(2*@0+('+n+'-1)*@1)/2-('+k+')';
 const params=[['Trial a',0,-100,120,.1],['Trial d',1,-15,20,.05]];
 const comparisons={
  8:['(8*@0+2)-(2*@0+23)','(20*@0-52)-(8*@0+2)'],
  10:[S('2*@2','4*('+S('@2',0)+')')],
  11:[S(80,470),U(75,14.5),S('@2',171)],13:[U(6,39),U(19,7.8)],14:[U(1,-6),S(30,2865)],
  15:[U(3,19),S(10,290)],16:[U(10,66),S(20,1290)],17:[U(25,44.5),S(30,765)],18:[U(4,17),U(10,35)],
  19:[S(48,'4*('+S(36,0)+')')],23:[U(4,6),S(11,'('+U(6,0)+')^2+18')],24:[U(8,45),S(10,'4*('+S(5,0)+')')],
  25:[S('@2',39),S('2*@2',320)],26:['20*(2*8+(2*@0-21)*11)/2-10170'],
  27:['2*@0+1+(@1-1)*3-(14*@0-5)']
 };
 if(n===12||n===20){
  const lo=n===12?1:41,hi=n===12?333:100;
  return {...model(n===12?'Multiples of 3 below 1000':'Terms 41 to 100',[['Term',lo,lo,hi,1]],frame,
   ['P=(12*(@0-'+lo+')/'+(hi-lo)+',6*('+(n===12?'3*@0':'1+4*(@0-1)')+')/'+(n===12?1000:397)+')'],[],
   'Move through the requested interval of terms.'),readouts:[['Term',n===12?'3*@0':'1+4*(@0-1)']]};
 }
 const expressions=comparisons[n];
 if(!expressions)return;
 if(n===8)params.splice(0,2,['Trial x',0,-6,10,.1]);
 if([10,11,25].includes(n))params.push([n===25?'Trial m':'Trial n',1,1,100,1]);
 if(n===26)params.splice(0,2,['Trial k',22,22,120,1]);
 if(n===27)params.splice(0,2,['Trial t',1,.25,15,.25],['Trial n',1,1,60,1]);
 if(n===25)params[1]=['Trial d (prime)',2,2,31,1];
 if(n===23)params[1]=['Trial d',1,0,2,.05];
 const checks=n===8?['('+expressions[0]+')-('+expressions[1]+')']:expressions;
 const cmds=[segment('centre',0,0,0,4)];
 checks.forEach((s,i)=>cmds.push('P_'+i+'=(5*('+s+')/(1+abs('+s+')),'+(i+1)+')'));
 return {...model('Arithmetic sequence',params,[-7,7,-2,6],cmds,[],
  'Each point tests one stated condition. Vary the trial values until all points are on the central line. Distances use a compressed scale.'),
  readouts:checks.map((e,i)=>['Difference '+(i+1),e])};
}
