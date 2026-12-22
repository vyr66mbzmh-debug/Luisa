// Scanned exercises use the printed reference within the named booklet.
// All formulae here are authored, including data read from the diagrams.
import {model,graph,knob,sym} from './dynamics-tools.js';
const plane=(...args)=>({...model(...args),axes:true});
const vary=(name,v=1,r=10)=>knob(name,v,r,-r,.05);
const integer=(name,v,max,min=1)=>knob(name,v,max,min,1);
const measure=(name,v,max)=>knob(name,v,max,.1,.05);
const trace=(desc,f,v=1,xmax=5,ymax=10,min=-xmax)=>graph(desc,[knob('Input',v,xmax,min,.01)],
 [min,xmax,-ymax,ymax],['f(x)='+f,'P=(@0,f(@0))'],[['Value','y(P)']]);
function binomial(a,b,n,k,two=false){
 const power=n+'-@0',coef='nCr('+n+',@0)*('+a+')^('+power+')*('+b+')^@0';
 return graph('Binomial terms',[integer('Index of second factor',k,n,0)],[-1,n+1,-1,n+1],
  ['terms=Sequence((j,'+n+'-j),j,0,'+n+')','P=(@0,'+power+')'],
  [[two?'Power of a':'Power of x',power],...(two?[['Power of b','@0']]:[]),['Coefficient',coef]],
  'The horizontal coordinate counts copies of the second term. The vertical coordinate counts copies of the first.');
}
function comparison(expr1,expr2,v='x',r=12,op='=='){
 return graph('Compare the two sides',[knob('Trial '+v,1,r,-r,.05)],[-r,r,-5*r,5*r],['f(x)='+expr1,'g(x)='+expr2,'x=@0'],
  [['First side','f(@0)'],['Second side','g(@0)'],['Condition met','If(f(@0)'+op+'g(@0),1,0)']],
  'The horizontal coordinate represents '+v+'. One indicates that the condition holds.');
}
function surds(n){
 if(n===5)return plane('Rectangle with integer area',[integer('Trial area',4,14)],[-1,6,-1,5],
  ['A=(0,0)','B=(1+sqrt(7),0)','C=(x(B),@0/x(B))','D=(0,y(C))','p=Polygon(A,B,C,D)'],
  [['Width','y(C)'],['Area','Area(p)']],'Choose a whole number for the area. Express the width exactly using the given length.');
 const groups={
  2:['(1+sqrt(x))+(3-2*sqrt(x))','(5*sqrt(x)-2*sqrt(3))-(sqrt(x)+3*sqrt(3))','2*(sqrt(5)-3*sqrt(3))+3*(2*sqrt(5)+sqrt(3))','sqrt(18)+sqrt(72)-sqrt(98)'],
  3:['(1+sqrt(x))*(3-sqrt(x))','(2-sqrt(x))*(3+2*sqrt(x))','(3-2*sqrt(x))*(1-3*sqrt(x))','(sqrt(x)+2*sqrt(3))*(5*sqrt(x)-sqrt(3))','(sqrt(x)+sqrt(2))*(sqrt(x)-sqrt(2))','(3-sqrt(x))^2'],
  4:['3/sqrt(x)','1/sqrt(x)','(1+sqrt(x))/sqrt(x)','1/(sqrt(x)+1)','sqrt(x)/(2-sqrt(x))','(1-sqrt(x))/(2-sqrt(x))','(1+2*sqrt(x))/(3-sqrt(x))','(1+sqrt(x))/(sqrt(3)+sqrt(x))','(sqrt(x)+sqrt(3))/(sqrt(x)-sqrt(3))']
 };
 if(!groups[n])return;
 const radicands={2:[2,2,5,18],3:[2,3,5,2,7,2],4:[3,5,2,3,2,3,5,2,6]}[n];
 return groups[n].map((f,j)=>{
  const v=radicands[j];
  if(n===2&&j===2)f=f.replaceAll('sqrt(5)','sqrt(x)');
  if(n===2&&j===3)f=f.replace('sqrt(18)','sqrt(x)');
  const item=trace('Surd expression',f,v,v*1.6,n===3?45:12,.1);
  item.params[0][0]='Radicand';
  item.note='At reset, x is the number under the first square root. Repeated copies of this radicand vary together.';
  return item;
 });
}
function algebra(ref){
 switch(ref){
 case 'E22.3':return graph('Equal ratios with whole numbers',[integer('Trial x',2,36),integer('Trial y',2,12)],[-1,38,-1,14],
  ['f(x)=2*sqrt(x)','P=(@0,@1)','g(x)=x'],[['x divided by y','@0/@1'],['y divided by 4','@1/4'],['Difference x − y','@0-@1']],
  'Seek integer points on the ratio curve above, below and on the diagonal.');
 case 'E23.2':return [binomial(1,1,10,6),binomial(-1,1,7,3)];
 case 'E23.3':return [binomial(3,2,5,2),binomial(-2,3,6,3)];
 case 'E23.5':return binomial(3,-2,7,5,true);
 case 'E07.4':return [trace('First quotient','2^5*x^(1/2)/2',4,6,45,.1),trace('Product of powers','(3^5)^(3/2)*x^(-7/4)',9,15,180,.1),trace('Root of a quotient','sqrt(x^(4/3)/(x^(1/3)*x^(8/3)))',1,5,8,.1)];
 case 'E07.5':return [trace('Quotient of powers','16*x^(1/2)/(2^3*x^(-1/2))',1,5,12,.1),trace('Fourth root denominator','x^(5/4)*x^(-1)/(x^3)^(1/4)',1,5,4,.1)];
 case 'E07.7':return [trace('Powers of two','(x^(5/2)-x^(3/2))/x^(1/2)',2,4,14,.1),trace('Squared quotient','((x^(7/4)-x^(3/4)+x*x^(7/4))/x^(1/4))^2',1,2,65,.1),
  graph('Fourth power of a difference',[measure('x',1,3),measure('y',2,3)],[.05,3,-1,30],['f(x)=(@1^(1/2)/x^(3/4)-x^(5/4)/@1^(3/2))^4','P=(@0,f(@0))'],[['Value','y(P)']])];
 case 'E01.3':case 'E01.4':{
  const first=ref==='E01.3';
  return graph('Match the two quadratic forms',[...(first?'pqr':'bca')].map((v,i)=>vary(v,i+2,32)),[-7,7,-100,40],
   first?['f(x)=6-12*x-3*x^2','g(x)=@0-@1*(x+@2)^2']:['f(x)=8+@0*x-4*x^2','g(x)=@1-@2*(x-2)^2'],
   [0,1,2].map(x=>['Difference at '+x,'f('+x+')-g('+x+')']),'Vary the constants so both curves coincide for all x.');
 }
 case 'E03.1':return graph('Read the exponential graph',[integer('x',0,4,-4)],[-4.5,4.5,-1,18],['f(x)=2^x','x=@0'],
  [['Value','f(@0)']],'Use the curve traced from the printed grid. Read the values for 0, 1 and 2 before testing other inputs.',['P=(@0,f(@0))']);
 case 'E03.2':return [['3^x','4^x'],['2^x','2^x-1'],['3^x','3^(-x)']].map(([f,g])=>graph('Compare both exponentials',[vary('x',1,3)],[-3,3,-2,17],['f(x)='+f,'g(x)='+g,'x=@0'],[['First value','f(@0)'],['Second value','g(@0)']]));
 case 'E03.5':return graph('Fit an exponential curve',[measure('Trial a',10,24),measure('Trial b',2,4),vary('Trial c',1,5)],[-2,6,-200,4100],
  ['A=(-1,5)','B=(5,3645)','C=(@2,135)','f(x)=@0*@1^x'],[['First residual','f(-1)-5'],['Second residual','f(5)-3645'],['Third residual','f(@2)-135']]);
 case 'E03.7':return [324,1345].map(v=>graph('Pressure above sea level',[integer('Metres',v,2000,0)],[-100,2100,750,1050],
  ['f(x)=1013*0.88^(x/1000)','x=@0'],[['Millibars','f(@0)']],'',['P=(@0,f(@0))']));
 case 'E03.8':return graph('Exponential model in hours',[knob('Hours',0,120,0,.1)],[-5,120,-500,13500],
  ['f(x)=100*3^(x/24)','x=@0','y=10000'],[['Population','f(@0)'],['Days','@0/24']],'Compare the starting value, the value at 48 hours and the target line.',['P=(@0,f(@0))']);
 case 'E08.8':return graph('Can the sequence reach 1000?',[integer('n',15,40)],[0,42,-40,1740],
  ['terms=Sequence((k,k^2+2*k-5),k,1,40)','y=1000','P=(@0,@0^2+2*@0-5)'],[['Term','y(P)'],['Difference from target','y(P)-1000']]);
 case 'E04.1':return [['2*x-3','8','x'],['3*x+2','x-5','y'],['3-2*x','3*x-1','a'],['3*(x-3)','2*(2*x+1)','p'],['2*(1-x)+3*(x+3)','4*x+1','z'],['(2*x+1)/5','(3-x)/4','b']].map(row=>comparison(...row));
 case 'E06.1':return [['2*x+3','10','<'],['5*x+3','2*x-9','≥'],['4*x+1','6*x-7','≤'],['5*(x-3)','2*(2*x+3)','≤'],['4*(2*x+5)','3*(3*x-1)','≥'],['(2*x+1)/3','(x-4)/2','>']].map(([f,g,op],i)=>comparison(f,g,'x',i<3?10:28,op));
 case 'E04.9':return graph('Area beneath the line',[knob('a',1.1,2.5,0,.01)],[-.5,3,-1,6],
  ['f(x)=5-2*x','x=@0','p=Polygon((0,0),(@0,0),(@0,f(@0)),(0,5))'],[['Area','Area(p)'],['Difference from 3','Area(p)-3']]);
 case 'E08.1':return graph('Parity of the difference',[integer('n',3,10)],[0,11,-.3,1.3],['pts=Sequence((k,k^3-k^2-2*floor((k^3-k^2)/2)),k,1,@0)'],
  [['Difference','@0^3-@0^2'],['Quotient by two','(@0^3-@0^2)/2']],'The vertical coordinate shows the remainder on division by two. Test examples before proving the statement.');
 }
}
const refs={
 'fm-10-21':['E22.3','E23.2','E23.3','E23.5'],'fm-10-41':['E07.4','E07.5','E07.7','E01.3','E01.4','E03.1','E03.2','E03.5','E03.7','E03.8'],
 'fm-10-55':['E08.8'],'fm-10-7':['E04.1','E06.1'],'fm-11-13':['E04.9'],'fm-11-43':['E08.1']
};
export function bookFurther(ref,label,text,code){
 if(!text?.startsWith('\\item')||!ref)return [];
 const n=Number(ref.split('.')[1]);
 const result=refs[code]?.includes(ref)?algebra(ref):code==='fm-10-33'?surds(n):null;
 if(!result)return [];
 return [result].flat().map((entry,i,list)=>({...entry,label:list.length===1?label:label+' · '+(i+1)}));
}
