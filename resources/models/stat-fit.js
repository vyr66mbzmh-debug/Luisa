import {chart,control} from './stat-tools.js';

const sum=a=>a.reduce((x,y)=>x+y,0);
const mean=(a,first=0)=>sum(a.map((v,i)=>v*(i+first)))/sum(a);
const relative=a=>a.map(x=>x/sum(a));
function compare(observed,probabilities,desc,note='',start=0){
 const expected=probabilities.map(p=>Number((p*sum(observed)).toPrecision(10)));
 const h=Math.max(...observed,...expected),support=observed.map((_,i)=>i+start);
 const plot=(name,dy,counts)=>name+'=BarChart({'+support.map(i=>i+dy).join(',')+'},{'+counts.join(',')+'},0.36)';
 const choose=values=>values.map((v,i)=>'If(@0=='+support[i]+','+v+',0)').join('+');
 const chisq=observed.map((v,i)=>(v-expected[i])**2/expected[i]);
 return chart(desc,[control('Selected class',start,start,support.at(-1))],[start-1,support.at(-1)+1,-.08*h,1.2*h],
  [plot('observed',-.2,observed),'x=@0'],[['Observed',choose(observed)],['Expected',choose(expected)],['Contribution before pooling',choose(chisq)]],
  'Observed bars are on the left. Reveal expected counts on the right. '+note,[plot('expected',.2,expected)]);
}
function categorical(obs,weights=obs.map(()=>1)){
 return compare(obs,relative(weights),'Goodness of fit','Classes follow the printed order.',1);
}
function independence(rows){
 const total=sum(rows.flat()),cols=rows[0].map((_,i)=>sum(rows.map(r=>r[i])));
 const probabilities=rows.flatMap(row=>cols.map(col=>sum(row)*col/(total*total)));
 return compare(rows.flat(),probabilities,'Test for association','Read cells by row, with '+cols.length+' cells in each row.',1);
}
function distribution(obs,kind,p){
 const n=obs.length-1;
 const series=[];
 if(kind==='binomial'){
  const b=p??mean(obs)/n;
  series.push((1-b)**n);
  for(let i=1;i<n;i++)series.push(series[i-1]*(n+1-i)*b/(i*(1-b)));
 }else if(kind==='Poisson'){
  const a=p??mean(obs);
  series.push(Math.exp(-a));
  for(let i=1;i<n;i++)series.push(series[i-1]*a/i);
 }else{
  const b=p??1/mean(obs,1);
  for(let i=0;i<n;i++)series.push(b*(1-b)**i);
 }
 series.push(1-sum(series));
 return compare(obs,series,'Fit a '+kind+' model',
  (p===undefined?'The model uses the sample mean. ':'')+(kind==='binomial'?'':'The last bar includes the upper tail. ')+'Check for small expected counts before testing.',kind==='geometric'?1:0);
}
export function fitModels(group,n){
 if(group!=='f6')return;
 if([3,6,7,8].includes(n))return categorical([23,15,25,18,21,18]);
 if(n>=28&&n<=32)return independence([[18,12,20],[26,12,32]]);
 const tables={
  33:[[14,11,9],[17,20,29]],34:[[17,28,18],[38,45,16],[12,12,14]],35:[[26,14],[30,10],[44,26]],
  36:[[46,80,40],[54,120,160]],37:[[74,20],[50,35]],38:[[15,4,8,7],[222,254,167,188]],
  39:[[4,69,23,5,3],[3,72,27,4,2],[2,68,32,5,4]]
 };
 if(tables[n])return independence(tables[n]);
 const fitted={
  16:[[12,28,28,17,7,4,2,2,0,0,0],'binomial',.2],17:[[13,18,38,20,10,1],'binomial'],
  19:[[6,16,20,23,17,10,8],'binomial'],20:[[8,19,26,13,7,5,1,1,0],'Poisson'],
  22:[[2,8,15,18,14,13,7,3,0],'Poisson'],23:[[50,24,12,9,5,0],'Poisson'],
  25:[[1,9,27,46,49,35,26,5,2],'binomial',.5],26:[[33,55,80,56,56,11,5,4],'Poisson',2.4],27:[[9,24,43,34,21,15,2,0],'Poisson',2.59],
  41:[[33,12,5,2],'geometric',.5],42:[[207,66,13,9,3,2],'geometric',.6],43:[[42,26,10,8,10,4],'geometric',.4],
  44:[[61,24,11,1,2,1],'geometric'],45:[[76,17,4,2,1],'geometric'],46:[[12,14,11,10,5,9,7,7],'geometric',5/26]
 };
 if(fitted[n])return distribution(...fitted[n]);
 switch(n){
 case 4:return [[12,15,22,41,33,21,16],[6,12,21,37,35,29,20]].map(obs=>compare(obs,relative([1,2,3,4,3,2,1]),'Spinner totals','The expected counts use two independent fair spinners.',2));
 case 5:return categorical([4,7,9],[.3,.2,.5]);
 case 9:return categorical([35,60,55]);
 case 10:return categorical([16,11,13,15,8,9]);
 case 11:return categorical([15,105],[2,8]);
 case 12:return categorical([4,73,23],[1,6,3]);
 case 13:return categorical([45,19,11,8,7,6,4],[55,20,10,7,4,3,1]);
 case 14:return categorical([7286,9304,32121,112535,244472,281942],[1.3,1.5,5,16.5,35.7,40]);
 case 18:return [distribution([3,2,5],'binomial'),distribution([4,1,5,10],'binomial')];
 case 21:return categorical([22,14,25,8,12],[4,3,5,1,2]);
 case 24:return categorical([56,49,35,47,63,58,44,52,51,50]);
 }
}
