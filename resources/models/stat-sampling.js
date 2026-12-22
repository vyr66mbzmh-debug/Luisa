import {discussion} from './sampling-choices.js';
import {chart,control} from './stat-tools.js';
import {data,grouped} from './stat-data.js';

function strata(counts,size,note=''){
 const total=counts.reduce((a,b)=>a+b,0),indexes=counts.map((_,i)=>i+1);
 const share=counts.map(v=>v+'*@0/'+total);
 return chart('Stratified sampling',[control('Sample size',size,1,Math.min(total,2*size))],[0,counts.length+1,-.05*size,1.1*size],
  ['counts=BarChart({'+indexes.join(',')+'},{'+share.join(',')+'},0.75)'],
  share.map((v,i)=>['Stratum '+(i+1),v]),note||'Strata follow the printed order. Check the total after rounding.');
}
function systematic(pop,size){
 const step=Math.floor(pop/size);
 return chart('Systematic selection',[control('First index',1,1,step)],[-.05*pop,1.05*pop,-1,2],
  ['frame=Segment((1,0),('+pop+',0))','sample=Sequence((@0+j*'+step+',0),j,0,'+(size-1)+')'],
  [['Interval',String(step)],['Last index','@0+'+(size-1)+'*'+step]],'Vary the first index and keep the same interval.');
}
function weather(x,name,note=''){
 const d=data(x);
 d.desc=name;
 if(note)d.note=note;
 return d;
}
function ranges(values,name){
 const end=Math.max(...values.flat()),start=Math.min(...values.flat()),pad=(end-start)*.1;
 return chart(name,[control('Guide',start,start,end,.1)],[start-pad,end+pad,-1,values.length],
  ['x=@0',...values.map(([a,b],i)=>'r'+i+'=Segment(('+a+','+i+'),('+b+','+i+'))')],[],
  'Rows follow the table from bottom to top. Compare the interval widths.');
}
export function sampleModels(group,n,s){
 if(group!=='a1')return;
 const prompt=discussion(n,s);if(prompt)return prompt;
 switch(n){
 case 5:return data([0,1],[1,4]);
 case 7:return data([320,260,240,180]);
 case 11:return chart('Simple random sample',[control('Girls in the sample',7,0,15)],[-1,3,0,68],
  ['total=BarChart({1,2},{64,56},0.7)','sample=BarChart({1,2},{@0,15-@0},0.35)'],
  [['Individual inclusion probability','15/(64+56)']],'Test possible compositions of the 15 pupils. Each of the 120 has the same chance of inclusion.');
 case 12:return systematic(50000,100);
 case 13:return chart('Sampling fraction',[control('Trial stratum size',100,5,500,5)],[0,510,-5,110],
  ['f(x)=.2*x','P=(@0,f(@0))'],[['Allocation','f(@0)']],'Sample one fifth of each stratum.');
 case 14:return strata([15*15,15*15,75,75],40,'Compare boys and girls in the 15 classes, then boys and girls in the sixth form.');
 case 15:return s.startsWith('2.')?systematic(2000,100):chart('Membership numbers',[control('Final three digits',0,0,999)],[8000,102000,-1,1],
  ['sample=Sequence((1000*j+@0,0),j,10,99)'],[['Spacing','1000']],
  'Start at 000 and compare possible endings. The points show five-digit numbers, assuming no leading zero.');
 case 16:return s.startsWith('4.')?strata([70,85,50,75],40):systematic(480,30);
 case 17:return strata([121,145,104],30);
 case 20:return strata([1400,600,450],30);
 case 21:if(s.startsWith('1.'))return chart('Quota sampling',[control('First quota',20,0,40)],[-1,3,-2,45],
  ['quota=BarChart({1,2},{@0,40-@0},0.7)'],[],'Test two possible quotas for a total of 40 shoppers.');break;
 case 22:if(s.includes('hours per week'))return data([4,7,6,8,2]);break;
 case 23:return [data([75,80,90,85,82]),data([67,72,75,68,65])];
 case 24:{
  const x=[1.8,1.9,2.3,1.7,2.1,2,2.5,2.7,2.5,2.6,2.3,2.2,2.4,2.3,2.2,2.5,1.9,2,2.2,2.5];
  return [data(x.slice(0,5)),data(x.filter((_,i)=>i%4===1))];
 }
 case 27:if(s.includes('1.2'))return grouped([1.2,1.3,1.4,1.5,1.6],[8,28,32,22]);break;
 case 32:return [ranges([[10,20],[8,29],[6,24],[4,23],[4,19],[8,33],[15,31],[8,25]],'Temperature ranges'),
  ranges([[3,18],[3,19],[2,19],[3,17],[3,23],[2,9],[1,12],[4,14]],'Wind speed ranges')];
 case 33:return [ranges([[8,52],[0,60],[0,16],[0,8]],'UK gusts, rainfall, sunshine and cloud cover'),ranges([[988,1038]],'Pressure in hPa')];
 case 34:return chart('June gusts',[control('Trial date',1,1,20)],[0,21,-2,50],
  [...[19,22,25,17,33,46,27,19,19,null,18,null,15,18,25,25,27,24,33,17].flatMap((v,i)=>v?['day'+i+'=('+(i+1)+','+v+')']:[]),'x=@0'],
  [],'Each point shows the maximum gust in knots. Missing dates have no point.');
 case 35:return [weather([15.1,12.5,13.8,15.5,13.1],'First five maximum temperatures'),
  weather([0,3.7,5.6,.1,7.4,0,0],'Rainfall · 14 to 20 June','The trace on 19 June is represented by zero.')];
 case 36:case 37:{
  const sun=[weather([5.1,8.9,10,12.8,8.9,5.4,13.9,9.7,12.1,14.6],'Leeming sunshine'),
   weather([4.1,1.6,9.1,14.4,5.3,12.3,13.1,6.4,2.5,7.2],'Heathrow sunshine')];
  const rain=weather([.6,0,0,.8,0,0,0,0,0,0],'Heathrow rainfall','Trace amounts on 2, 5 and 8 June are represented by zero.');
  return n===36?[...sun,rain]:s.startsWith('3.')?sun:rain;
 }
 case 39:return s.startsWith('8.')?systematic(184,30):chart('Cloud cover',[control('Trial mean',9.3,0,10,.1)],[-1,11,-1,2],
  ['scale=Segment((0,0),(8,0))','P=(@0,0)'],[],'Compare the claimed mean with the allowable range of oktas.');
 }
}
