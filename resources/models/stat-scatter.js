import {chart,control} from './stat-tools.js';

const round=x=>Number(x.toPrecision(11));
function range(a){
 const l=Math.min(...a),r=Math.max(...a),margin=(r-l)*.17;
 return [l-margin,r+margin];
}
function scatter(xs,ys,logX=false,logY=false,note=''){
 const x=xs.map(v=>logX?Math.log10(v):v),y=ys.map(v=>logY?Math.log10(v):v);
 const avg=vals=>vals.reduce((a,b)=>a+b,0)/vals.length;
 const mx=avg(x),my=avg(y);
 const co=(x,y)=>avg(x.map((t,i)=>(t-avg(x))*(y[i]-avg(y))));
 const b=co(x,y)/co(x,x),a=my-b*mx,r=co(x,y)/Math.sqrt(co(x,x)*co(y,y));
 const [l,u]=range(x),[lo,hi]=range(y);
 const commands=x.map((v,i)=>'dot'+i+'=('+round(v)+','+round(y[i])+')');
 commands.push('x=@0');
 const title=logX?'log y against log x':logY?'log y against x':'Scatter diagram';
 return chart(title,[control('Input',x[0],l,u,(u-l)/300)],[l,u,lo,hi],commands,
  [['Correlation',String(round(r))],['Gradient',String(round(b))],['Intercept',String(round(a))]],
  note||'Reveal the regression of the vertical variable on the horizontal variable.',
  ['f(x)='+round(a)+'+('+round(b)+')*x','P=(@0,f(@0))']);
}
function line(a,b,l,r,desc='Regression line'){
 return chart(desc,[control('Input',l,l,r,(r-l)/250)],[...range([l,r]),...range([a+b*l,a+b*r])],
  ['f(x)='+a+'+('+b+')*x','P=(@0,f(@0))'],[['Prediction','f(@0)']],'Move P to test the fitted equation.');
}
function marks(n){
 return scatter([25,18,32,27,21,35,28,30],[16,11,20,17,15,26,n===6?22:32,20]);
}
function first(n,s){
 switch(n){
 case 2:return [scatter([6,7,7,8,9,9,10],[9,7,6,7,5,4,5]),line(.34,-3.21,-5,5,'Straight line')];
 case 3:return line(7.23,1.82,0,20);
 case 4:return [
  [[32,40,41,58,65,66,68,75,86,90,99],[45,55,92,67,57,72,80,78,75,100,97],'English score and maths score'],
  [[7,10,12,20,30,32,40,44,62,78],[14,15,13,16,20,8,6,10,3,4],'Age and weekly hours online'],
  [[5,7,9,10,17,26,32,56,65,100,120],[2.4,3.3,4.3,5,9,13.4,17,29,34.5,47,63.4],'Distance in kilometres and train fare'],
  [[8000,9700,15800,21500,23000,23200,32000,41200,50700,52700,54500],[13,18,28,15,11,3,34,28,16,14,11],'Name count and crime rate']
 ].map(([x,y,title])=>scatter(x,y,false,false,title+'. Coordinates read from the source grid are approximate.'));
 case 6:return marks(n);
 case 7:return scatter([5.2,5.5,5.8,6,6.8,8.3,9.3,13,13.6,16],[300,310,270,200,230,205,208,235,175,180]);
 case 8:return scatter([0,6.8,.9,4.8,0,21.7,1.7,4.9,.1,2.2,.1],[8.4,4.9,10.2,4.5,3.3,3.9,5.4,1.8,9.7,1,4.6]);
 case 11:return line(20,3,0,25);
 case 12:return scatter([14,13,13,9,18,18,7,15,10,14,11,9,8,10,7],[33,37,29,23,43,38,17,30,28,29,29,23,21,28,20]);
 case 13:return line(8.91,.624,30,42);
 case 14:return scatter([94,95,92,80,97,94,93,90,87,95,93,92,91,98],[2600,2900,3900,4300,2800,2400,2700,3500,3000,2200,2200,3300,2800,2200]);
 case 15:return s.startsWith('6.')?line(44,.2,0,150):scatter([2,3,3,4,5,5,6,7,8,8,8,9,11,13],[11,14,16,16,19,21,23,25,24,27,28,30,35,42]);
 }
}
function critical(n,r){
 return chart('Correlation test · n = '+n,[control('Trial critical value',.25,0,1,.001)],[-1.2,1.2,-1,1],
  ['scale=Segment((-1,0),(1,0))','R=('+r+',0)','x=@0','x=-@0'],[],
  'Use the significance level and sample size to test the appropriate critical value.');
}
function second(n,s){
 switch(n){
 case 6:return scatter([3,5,6,8,9,11],[1.04,1.49,1.79,2.58,3.1,4.46],false,true);
 case 7:return line(2,.3,0,10,'Log population against time');
 case 8:case 9:return scatter([1,2,3,4,5,6,7,8],[10115,26790,60306,180386,1119801,8300000,21900000,57500000],true,true);
 case 10:return scatter([0,23],[172,109],false,false,'Use the two printed points on the line of log y against log x.');
 case 11:return line(-.301,.6,0,6,'Log time against log input');
 case 12:return line(-.41,1.31,0,5,'Log rate against log units');
 case 13:return line(.0023,1.8,0,3,'Log mass against log height');
 case 15:return scatter([1,2,3,4],[3,6,5,8]);
 case 16:return scatter([4,4,8,7,12,12,3,10],[13,12,19,23,33,37,10,23],false,false,'Days 8 and 9 have no gust measurement. Use the eight complete pairs.');
 case 17:return scatter([1,2,4,5,7],[231,41,17,7,2],false,true);
 case 18:return scatter([3,4,6,8,11],[23,40,80,147,265],true,true);
 case 19:return s.includes('Perth')?scatter([18,16.4,15.3,15,13.7,10.2,12],[3,13,4.6,32,28,63,22]):
  scatter([2.2,0,1.4,4.4,0,.2,.6],[5.2,7.7,5.6,.3,5.1,.1,8.9],false,false,'This comparison treats both trace amounts as zero.');
 case 20:return [false,true].map(log=>scatter([3.1,5.6,7.1,8.6,9.4,10.7],[3.2,4.8,5.7,6.5,6.9,7.6],log,true));
 case 21:case 22:case 23:return [
  scatter([63.9,55.24,58.8,59.65,66.44,59.53,57.43,58.33,67.43,63.11],[70.13,65.99,80.18,57.16,72.76,79.82,71.48,60.56,69.56,87.13]),
  scatter([60.22,62.25,61.3,60.61,55.31,57.13,57.16,58.96,56.3,63.23],[74.64,79.15,75.29,71.35,74.05,89.73,70.41,60.31,71.95,69.95])];
 case 24:return critical(30,-.45);
 case 25:return scatter([31,28,38,37,18,17,21,29],[99,94,87,80,80,89,84,86]);
 case 26:return scatter([5,9,7,11,20,4,6,17,12,10,15,16],[6,8,9,13,20,9,8,17,14,8,17,18]);
 case 27:return marks(n);
 case 28:return s.includes('researcher')?critical(15,-.43):scatter([92,93,91,82,91,100],[2500,1500,2700,2900,2200,1000]);
 }
}
export function scatterModels(group,n,s){
 if(group==='a4')return first(n,s);
 if(group==='b1')return second(n,s);
}
