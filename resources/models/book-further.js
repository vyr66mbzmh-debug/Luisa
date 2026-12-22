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
  'Order the two terms with the variable of interest first. The horizontal coordinate counts copies of the other term.');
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
  const item=trace('Surd expression',f,v,v*1.6,n===3?45:18,.1);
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
 case 'E07.8':return [
  graph('Equation with a square root',[knob('x',1,36,0,.05)],[-1,37,-2,16],['f(x)=x-8*sqrt(x)+15','P=(@0,f(@0))'],[['Residual','y(P)']]),
  graph('Equation in reciprocal powers',[knob('x',1,3,-3,.01)],[-3,3,-4,8],['f(x)=1/x^2-1/x-2','P=(@0,f(@0))'],[['Residual','y(P)']],'Exclude zero from the domain.')];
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
 case 'E08.2':return graph('Product of consecutive integers',[integer('First integer',1,10,-10)],[-11,13,-1,4],
  ['A=(@0,1)','B=(@0+1,2)','C=(@0+2,3)','s=Segment((0,1),A)','t=Segment((0,2),B)','u=Segment((0,3),C)'],
  [['Product','@0*(@0+1)*(@0+2)'],['Quotient by six','@0*(@0+1)*(@0+2)/6']],
  'Look for a factor of two and a factor of three among the three integers.');
 case 'E08.1':return graph('Parity of the difference',[integer('n',3,10)],[0,11,-.3,1.3],['pts=Sequence((k,k^3-k^2-2*floor((k^3-k^2)/2)),k,1,@0)'],
  [['Difference','@0^3-@0^2'],['Quotient by two','(@0^3-@0^2)/2']],'The vertical coordinate shows the remainder on division by two. Test examples before proving the statement.');
 }
}
const refs={
 'fm-10-21':['E22.3','E23.2','E23.3','E23.5'],'fm-10-41':['E07.4','E07.5','E07.7','E07.8','E01.3','E01.4','E03.1','E03.2','E03.5','E03.7','E03.8'],
 'fm-10-55':['E08.8'],'fm-10-7':['E04.1','E06.1'],'fm-11-13':['E04.9'],'fm-11-43':['E08.1','E08.2']
};
export function bookFurther(ref,label,text,code){
 if(code==='fm-10-41'&&text?.includes('then $y=4$'))return [{...graph('Two intervals',[knob('Input',1,3,0,.01)],[-.5,3.5,-.5,5],
  ['f(x)=If(x>=0 && x<2,x)','g(x)=If(x>=2 && x<=3,4)','A=(0,0)','B=(2,4)','C=(3,4)','v: x=@0'],
  [['Value','If(@0<2,@0,4)']],'The first interval excludes x = 2. The second includes it.',['P=(@0,If(@0<2,@0,4))']),label}];
 if(code==='fm-10-41'&&text?.includes('and $y=5-x$'))return [{...plane('Switch formula at one',[vary('Input',0,5)],[-3,6,-4,6],
  ['f(x)=If(x<1,2*x,5-x)','P=(@0,f(@0))'],[['Value','f(@0)'],['At zero','f(0)'],['At one','f(1)']],'',['A=(0,f(0))','B=(1,f(1))']),label}];
 if(code==='fm-10-55'&&text){
  const data=text.includes('180,176,172')?[180,-4,-1000,320]:text.includes('7,13,19')?[7,6,100,20]:text.includes('8,13,18')?[8,5,null,15]:null;
  if(data){
   const [a,d,target,end]=data;
   return [{...graph('Step from the first term',[integer('Position',1,end)],[0,end+1,Math.min(-5,a+d*end),Math.max(a+20,a+d*end)],
    ['u=Sequence((j,'+a+'+(j-1)*('+d+')),j,1,'+end+')','P=(@0,'+a+'+(@0-1)*('+d+'))',...(target?['l: y='+target]:[])],
    [['Jumps','@0-1'],['Term','y(P)'],...(target?[['Target gap','y(P)-('+target+')'],['Position required','1+('+target+'-'+a+')/('+d+')']]:[])],
    'Only positive integer positions belong to the sequence.'),label}];
  }
 }
 if(!text?.startsWith('\\item')||!ref)return [];
 const n=Number(ref.split('.')[1]);
 const handler={
  'fm-10-33':surds,'fm-10-48':coordinates,'fm-10-62':circles,
  'fm-11-23':ref.startsWith('E09.')?differentiate:stationary,
  'fm-11-18':ref.startsWith('E19.')?transform:null
 }[code];
 const result=refs[code]?.includes(ref)?algebra(ref):
  ['fm-10-9','fm-11-28','fm-11-9'].includes(code)?concrete(ref):
  ['fm-11-15','fm-11-36','fm-11-38','fm-11-44'].includes(code)?functions(ref):handler?.(n);
 if(!result)return [];
 return [result].flat().map((entry,i,list)=>({...entry,label:list.length===1?label:label+' · '+(i+1)}));
}

const position=(x,y,r=15)=>[vary('x',x,r),vary('y',y,r)];
function coordinates(n){
 switch(n){
 case 2:return plane('Division of PQ',[integer('First part',1,8),integer('Second part',3,8)],[-6,5,-3,10],
  ['P=(2,-1)','Q=(-4,8)','s=Segment(P,Q)','R=P+@0/(@0+@1)*(Q-P)'],[['Point x','x(R)'],['Point y','y(R)'],['Distance ratio','Distance(P,R)/Distance(R,Q)']],
  'Try the internal ratios 1 to 3 and 7 to 3. Equal parts give the midpoint.',['M=Midpoint(P,Q)']);
 case 4:return plane('Triangle PQR',position(10,2),[-1,13,-1,12],
  ['P=(2,1)','Q=(6,9)','R=(@0,@1)','t=Polygon(P,Q,R)'],[['PQ','Distance(P,Q)'],['PR','Distance(P,R)'],['QR','Distance(Q,R)'],['Area','Area(t)']]);
 case 5:return plane('Compare opposite sides',position(4,1),[-2,7,-3,7],['E=(2,-1)','F=(1,3)','G=(3,5)','H=(@0,@1)','p=Polygon(E,F,G,H)'],
  [['EF','Distance(E,F)'],['GH','Distance(G,H)'],['FG','Distance(F,G)'],['HE','Distance(H,E)'],['Diagonal midpoint separation','Distance(M,N)']],
  'Compare the two diagonal midpoints as H moves.',['a=Segment(E,G)','b=Segment(F,H)','M=Midpoint(E,G)','N=Midpoint(F,H)']);
 case 6:return [['4*x-1',2,3,false],['2*x+7',1,2,true],['(10-x)/3',4,-1,false],['(12-3*x)/4',-3,0,true],['(-8-x)/5',-1,-6,false]].map(([f,x,y,perp])=>
  plane(perp?'Construct the perpendicular':'Construct the parallel',position(x,y),sym(10),
   ['A=(@0,@1)','l=Line((0,'+f.replaceAll('x','0')+'),(1,'+f.replaceAll('x','1')+'))'],
   [['Gradient','y(T)-y(S)'],['Intercept','y(S)']],'Reveal the line through A and compare its gradient with the original.',
   ['m='+(perp?'PerpendicularLine':'Line')+'(A,l)','S=Intersect(m,yAxis)','T=Intersect(m,Line((1,0),(1,1)))']));
 case 8:return plane('Three medians',position(4,1),[-5,7,-5,8],
  ['E=(2,5)','F=(@0,@1)','G=(-2,-3)','t=Polygon(E,F,G)','P=(4/3,1)'],
  ['a','b','c'].map((l,i)=>['Distance to median '+(i+1),'Distance(P,'+l+')']),
  'Reveal the medians and test whether P lies on all three.',['A=Midpoint(E,F)','B=Midpoint(F,G)','C=Midpoint(G,E)','a=Line(G,A)','b=Line(E,B)','c=Line(F,C)']);
 case 9:return plane('Complete the parallelogram',[vary('A, x',3),vary('C, x',7)],[-2,11,0,23],
  ['l: y=4*x-3','m: y=2*x+1','A=(@0,4*@0-3)','C=(@1,2*@1+1)'],
  [['B, x','x(B)'],['B, y','y(B)'],['D, x','x(D)'],['D, y','y(D)']],'Reveal the two parallels through A and C.',
  ['B=Intersect(l,m)','p=Line(A,m)','q=Line(C,l)','D=Intersect(p,q)','shape=Polygon(A,B,C,D)']);
 }
}
const centre=(c,p)=>[['Centre x','x('+c+')'],['Centre y','y('+c+')'],['Radius squared','Distance('+c+','+p+')^2']];
function circleData(x,y,r,fromEquation){
 const size=Math.max(Math.abs(x)+r,Math.abs(y)+r)*1.24;
 return plane(fromEquation?'Recover the centre and radius':'Circle from centre and radius',[knob('Position on circle',40,360,0,1)],sym(size),
  ['c=Circle(('+x+','+y+'),'+r+')','P=('+x+'+'+r+'*cos(@0°),'+y+'+'+r+'*sin(@0°))'],
  [...centre('C','P'),['Radius','Distance(C,P)']],'The radius is constant as P moves around the circle.',['C=('+x+','+y+')','s=Segment(C,P)']);
}
function circles(n){
 switch(n){
 case 1:return [[0,0,6],[3,1,5],[-2,5,1],[0,-4,3]].map(([x,y,r])=>circleData(x,y,r,false));
 case 2:return [[0,0,10],[2,7,4],[-3,4,2],[-4,-5,Math.sqrt(20)]].map(([x,y,r])=>circleData(x,y,r,true));
 case 3:return [[0,0,2,5,-2],[-1,3,4,0,0]].map(([x,y,r,a,b])=>plane('Translate one circle onto the other',position(0,0),sym(9),
  ['A=('+x+','+y+')','B=('+a+','+b+')','C=(x(A)+@0,y(A)+@1)','c=Circle(C,'+r+')','d=Circle(B,'+r+')'],
  [['Remaining separation','Distance(B,C)']],'Adjust the translation vector until the centres coincide.',['v=Vector(A,C)']));
 case 4:return plane('Radius CA',position(6,3),[-4,12,-9,6],['C=(4,-2)','A=(@0,@1)','s=Segment(C,A)','c=Circle(C,A)'],centre('C','A'));
 case 5:return plane('Circle on diameter AB',position(6,4),[-2,10,-4,8],['A=(2,0)','B=(@0,@1)','s=Segment(A,B)'],
  centre('M','A'),'',['M=Midpoint(A,B)','c=Circle(M,A)']);
 case 6:return plane('Two circles through Q and R',[vary('Centre x',1,10)],[-14,14,-3,15],
  ['Q=(0,3)','R=(0,9)','m=PerpendicularBisector(Q,R)','M=(@0,6)','c=Circle(M,Q)'],
  [...centre('M','Q'),['Distance to axis minus radius','6-Distance(M,Q)']],
  'Move the centre on both sides of the y-axis. The gap must vanish at tangency.',['s=Segment(M,(@0,0))']);
 case 7:return [[-1,4,8],[.75,-25/4,25]].map(([m,b,r])=>plane('Line and circle tangency',[vary('Intercept',b)],sym(9),
  ['O=(0,0)','c=Circle(O,sqrt('+r+'))','l: y='+m+'*x+@0'],
  [['Squared distance to line','Distance(O,l)^2'],['Squared radius',String(r)]],'Compare the length of the perpendicular with the radius.',
  ['p=PerpendicularLine(O,l)','T=Intersect(l,p)','s=Segment(O,T)']));
 case 8:return plane('Length of chord PQ',[vary('Right-hand side',10,17)],sym(10),
  ['c=Circle((0,0),sqrt(65))','l: 2*y+x=@0'],[['Chord length','Distance(P,Q)']],'',['P=Intersect(c,l,1)','Q=Intersect(c,l,2)','s=Segment(P,Q)']);
 case 9:return plane('Right angle at R',position(5,7),[-6,10,-4,11],
  ['P=(-2,6)','Q=(6,0)','R=(@0,@1)','t=Polygon(P,Q,R)'],
  [['RP dot RQ','(-2-@0)*(6-@0)+(6-@1)*(-@1)'],...centre('M','P'),['MR','Distance(M,R)']],
  'Compare R with the circle on diameter PQ.',['M=Midpoint(P,Q)','c=Circle(M,P)']);
 case 10:return plane('Translate the centre along OC',[vary('Centre x',1,6)],sym(11),
  ['O=(0,0)','C=(2,2)','c=Circle(C,4)','l=Line(O,C)','M=(@0,@0)','d=Circle(M,4)'],
  [['Distance to x-axis','abs(@0)'],['Radius','4']],'Look for tangency above and below the x-axis.');
 case 11:return plane('Diameter AB and line AC',[vary('B, x',12,16)],[-1,16,-4,11],
  ['A=(2,3)','B=(@0,3)','M=Midpoint(A,B)','c=Circle(M,A)','l: 2*y-x=4','s=Segment(A,B)'],
  [['C, x','x(C)'],['C, y','y(C)']],'Use the right angle at C.',['m=PerpendicularLine(B,l)','C=Intersect(m,l)','t=Polygon(A,B,C)']);
 case 12:return plane('Perpendicular bisector of OA',[vary('Centre x',2,6)],sym(7),
  ['O=(0,0)','A=(3,1)','l: y=2','M=(@0,2)','c=Circle(M,O)'],[['MO','Distance(M,O)'],['MA','Distance(M,A)']],
  'Move M along the supplied line until the circle contains A.',['p=PerpendicularBisector(O,A)','C=Intersect(l,p)']);
 case 13:return plane('Meet the two tangents',[knob('Rotate B (degrees)',0,60,-60,1)],[-4,11,-4,10],
  ['C=(4,1)','c=Circle(C,sqrt(10))','A=(1,0)','B=Rotate((5,4),@0°,C)','s=Segment(C,A)','t=Segment(C,B)'],
  [['Intersection x','x(P)'],['Intersection y','y(P)'],['Gradient at A','(x(C)-x(A))/(y(A)-y(C))'],['Gradient at B','(x(C)-x(B))/(y(B)-y(C))']],
  'Use perpendiculars to the two radii.',['a=PerpendicularLine(A,Line(A,C))','b=PerpendicularLine(B,Line(B,C))','P=Intersect(a,b)']);
 case 14:return plane('Circle through three points',position(0,-4),sym(9),['A=(-2,2)','B=(6,2)','D=(@0,@1)','s=Segment(A,B)','t=Segment(B,D)'],
  centre('M','A'),'Find the centre at the intersection of the two perpendicular bisectors.',
  ['l=PerpendicularBisector(A,B)','m=PerpendicularBisector(B,D)','M=Intersect(l,m)','c=Circle(M,A)']);
 }
}

// Differentiate the coefficient rows explicitly so the tangent, normal,
// derivative curve and numerical diagnostics use the same polynomial.
const derivative=row=>row.slice(1).map((a,i)=>a*(i+1));
const expression=row=>row.map((a,i)=>'('+a+')'+(i?'*x^'+i:'')).join('+')||'0';
function calculus(row,start=1,bounds=[-4,4,-15,15],extra=[],read=[],note=''){
 const [left,right]=bounds;
 const f=expression(row),g=expression(derivative(row)),h=expression(derivative(derivative(row)));
 return graph('Gradient and tangent',[knob('x',start,right,left,.001)],bounds,['f(x)='+f,'P=(@0,f(@0))'],
  [['Value','f(@0)'],['Gradient','g(@0)'],['Second derivative',h.replaceAll('x','@0')],...read],
  note||'Move P to test the sign of the gradient. Reveal the tangent and the derivative curve.',
  ['g(x)='+g,'t: y=f(@0)+g(@0)*(x-@0)',...extra]);
}
function differentiate(n){
 switch(n){
 case 1:return [[1,2],[0,-5,0,1],[0,2,1]].map(a=>calculus(a));
 case 2:return [[1,-4,3],[-2,1,1],[0,0,0,0,0,0,-1,1]].map(a=>calculus(a));
 case 3:return calculus([0,3,-1,-3,0,2],-1,[-2,2,-25,25]);
 case 4:return calculus([-3,2,-3,2],2,[-1,3,-15,30]);
 case 5:return calculus([0,12,0,-1],0,[-4,4,-20,20]);
 case 6:return calculus([1,-1,0,0,1],1,[-2,2,-5,12],[],[['Tangent intercept','f(@0)-@0*g(@0)']]);
 case 7:return calculus([0,-1,1],3,[-2,36,-4,15],['m=PerpendicularLine(P,t)','Q=Intersect(m,xAxis)'],
  [['Normal intercept x','x(Q)'],['Check x + 5y at P','x(P)+5*y(P)']]);
 case 8:return calculus([0,0,2,1],1,[-4,3,-9,15],['y=4'],[],'Find where the derivative curve meets the line of height 4.');
 case 9:return graph('Compare two curves at P',[vary('x',1,2)],[-2,2,-8,10],
  ['f(x)=2*x^3','g(x)=3*x^2-1','P=(@0,f(@0))','Q=(@0,g(@0))'],
  [['First gradient','6*@0^2'],['Second gradient','6*@0'],['Point separation','Distance(P,Q)']],
  'Reveal both tangents and compare them at x = 1.',['s=Tangent(P,f)','t=Tangent(Q,g)']);
 case 10:return graph('Fit the cubic at x = 1',[vary('a'),vary('b')],[-2,2,-16,16],
  ['f(x)=@0*x^3+@1*x','A=(1,8)','P=(1,f(1))','l: y=8+12*(x-1)'],
  [['Value at 1','f(1)'],['Gradient at 1','3*@0+@1']],'Match the target point and tangent at the same time.',['t=Tangent(P,f)']);
 case 11:return calculus([2,1,0,1],1,[-2,20,-4,12],
  ['O=(0,0)','m=PerpendicularLine(P,t)','Q=Intersect(m,xAxis)','p=Polygon(O,P,Q)'],
  [['Tangent intercept','f(@0)-@0*g(@0)'],['Normal intercept x','x(Q)'],['Area OPQ','Area(p)']]);
 case 12:return calculus([0,0,1],3,[-1,6,-11,15],['A=Intersect(t,yAxis)'],[['Tangent intercept','y(A)']]);
 case 13:return plane('Intersect tangents and normals',[measure('Second root',4,5)],[-4,8,-11,3],
  ['f(x)=x^2-@0*x','O=(0,0)','C=(@0,0)','p=Tangent(O,f)','q=Tangent(C,f)','r=PerpendicularLine(O,p)','s=PerpendicularLine(C,q)'],
  [['Centre x','x(M)'],['Centre y','y(M)'],['Radius','Distance(M,O)'],['MB','Distance(M,B)']],
  'Compare the four distances from the midpoint of BD.',['D=Intersect(p,q)','B=Intersect(r,s)','M=Midpoint(B,D)','c=Circle(M,O)']);
 }
}
function stationary(n){
 switch(n){
 case 1:return calculus([0,9,6,1],-2,[-5,2,-10,12]);
 case 2:return calculus([0,2,1,-4],0,[-1.5,1.5,-5,5]);
 case 3:return calculus([6,0,-3,1],1,[-2,4,-4,12]);
 case 4:return calculus([-27,0,18,-8,1],1,[-2,5,-35,36]);
 case 5:return calculus([0,0,0,-2,1],1,[-1,3,-4,6]);
 case 6:return graph('Fit a minimum at (4, −11)',[vary('p',-4,10),vary('q',10,30),vary('x',1,6)],[-3,7,-30,45],
  ['f(x)=x^3+@0*x^2+@1','A=(4,-11)','P=(@2,f(@2))'],
  [['Value at 4','f(4)'],['Gradient at 4','g(4)'],['Gradient at P','g(@2)'],['Value at P','y(P)']],
  'Match the supplied value and zero gradient at x = 4, then locate the other turning point.',['g(x)=3*x^2+2*@0*x','t=Tangent(P,f)']);
 case 7:return graph('Stationary points at −1 and 3',[vary('a'),vary('b',-2,15),vary('c',1,20)],[-4,6,-22,32],
  ['f(x)=x^3+@0*x^2+@1*x+@2','P=(1,1)','x=-1','x=3'],[['Value at 1','f(1)'],['Gradient at −1','g(-1)'],['Gradient at 3','g(3)']],
  'Match the point P and the two gradient conditions.',['g(x)=3*x^2+2*@0*x+@1','A=(-1,f(-1))','B=(3,f(3))']);
 case 8:return calculus([4,3,-5,1],1,[-2,5,-8,15],['y=f(@0)'],[],'Move P to the local minimum. Compare the curve with the horizontal line through P.');
 case 9:return [calculus([0,54,-57,20],.95,[-.5,2.5,-10,50]),
  graph('Inspect the gradient near the flat section',[knob('x',.95,1.15,.75,.001)],[.75,1.15,-.3,2.4],
   ['g(x)=60*x^2-114*x+54','P=(@0,g(@0))'],[['Gradient','g(@0)'],['Second derivative','120*@0-114']],'Count the zeros of the derivative curve.')];
 case 10:return [[10,-3,-1],[0,0,-6,3],[0,-15,-1,2]].map(a=>calculus(a));
 case 11:return [1,3,-1].map(v=>calculus([-7,1,6,-2],v,[-2,4,-16,16]));
 }
}

function transform(n){
 if(n===1)return [[-.5,0,0,-.5],[0,-1,-1,0]].map(m=>({kind:'matrix',m,shape:[[0,0],[1,0],[1,1],[0,1]],labels:'OABC',desc:'Image of the unit square'}));
 if(n===5)return plane('Transform a unit square',['a','b','c','d'].map((v,i)=>vary(v,i%3===0?1:0,3)),sym(4.5),
  ['p=Polygon((0,0),(1,0),(1,1),(0,1))','O=(0,0)','A=(@0,@2)','B=(@0+@1,@2+@3)','C=(@1,@3)','q=Polygon(O,A,B,C)'],
  [['Area','abs(@0*@3-@1*@2)'],['OA','Distance(O,A)'],['OC','Distance(O,C)'],['Dot product','@0*@1+@2*@3']],
  'The rows are (a, b) and (c, d). Seek two matrices giving a square with area 2.');
 if(n===6)return plane('Match the image of (1, −2)',[vary('a'),vary('k',2)],sym(8),
  ['P=(1,-2)','Q=(5*x(P)+2*y(P),4*x(P)+@0*y(P))','R=(@1,-2*@1)','l: y=-2*x'],
  [['Image x','x(Q)'],['Image y','y(Q)'],['Separation','Distance(Q,R)']],'Adjust a and k so the image Q and target R coincide.');
}
function concrete(ref){
 switch(ref){
 case 'E14.4':return model('Right triangle with a surd hypotenuse',[knob('Angle (degrees)',60,75,25,.5)],[-1,9,-1,8],
  ['A=(0,0)','B=(0,(sqrt(3)+sqrt(27))*cos(@0°))','C=((sqrt(3)+sqrt(27))*sin(@0°),0)','t=Polygon(A,B,C)'],
  [['Hypotenuse','Distance(B,C)'],['Missing side p','Distance(A,C)']],'Use the exact sine ratio before checking the length.');
 case 'E14.5':{
  const commands=['O=(0,0)','A=(-1,0)'];
  for(let i=1;i<=4;i++){
   const a=i+'*@0°',r='cos(@0°)^'+i,b='ABCDE'[i];
   commands.push(b+'=(-cos('+a+')/'+r+',-sin('+a+')/'+r+')','t'+i+'=Polygon(O,'+'ABCDE'[i-1]+','+b+')');
  }
  return model('Four similar right triangles',[knob('Repeated angle',30,35,15,.5)],[-1.6,2.7,-2.8,.6],commands,
   [...'BCDE'].map(b=>['O'+b,'Distance(O,'+b+')']),'The first length is one. Follow the radii from OA round to the final side OE.');
 }
 case 'E16.1':return model('Complementary angles',[measure('AB',10,18),knob('AC',26,32,19)],[-2,23,-2,34],
  ['A=(0,0)','B=(@0,0)','C=(@0,sqrt(@1^2-@0^2))','t=Polygon(A,B,C)'],
  [['BC','y(C)'],['sin A and cos C','y(C)/@1'],['cos A and sin C','@0/@1'],['tan A','y(C)/@0'],['tan C','@0/y(C)']]);
 case 'E16.6':return [['Sine',12,13,1],['Sine',7,25,-1],['Tangent',8,15,-1]].map(([name,y,l,sign])=>{
  const x=name==='Sine'?sign+'*sqrt(@1^2-@0^2)':'-@1';
  return plane(name+' in the '+(sign===1?'first':'second')+' quadrant',[integer('Opposite',y,l-1),integer(name==='Sine'?'Hypotenuse':'Horizontal length',l,l+5,l)],
   sym(l*1.4),['O=(0,0)','P=('+x+',@0)','A=(x(P),0)','t=Polygon(O,A,P)'],
   [['Sine','y(P)/Distance(O,P)'],['Cosine','x(P)/Distance(O,P)'],['Tangent','y(P)/x(P)']],'The angle is measured anticlockwise from the positive horizontal axis.');
 });
 case 'E13.3':return model('Triangle with sides 10 and 26',[measure('Vertical side',10,18),knob('Hypotenuse',26,32,19)],[-2,34,-2,21],
  ['A=(0,0)','B=(0,@0)','C=(sqrt(@1^2-@0^2),0)','t=Polygon(A,B,C)'],
  [['Perimeter','@0+@1+x(C)'],['Area','Area(t)']],'The drawing is interpreted as right-angled at the lower left.');
 case 'E13.6':return model('Three semicircles',[knob('AB',6,9,2,.1)],[-1,10,-3,6],
  ['A=(0,0)','B=(@0,0)','C=Midpoint(A,B)','large=Semicircle(B,A)','lower=Semicircle(A,C)','upper=Semicircle(B,C)'],
  [['Large area divided by π','@0^2/8'],['Small area divided by π','@0^2/32'],['Combined area divided by π','@0^2/8+@0^2/32-@0^2/32']],
  'Compare the area added below the diameter with the area removed above it.');
 case 'E17.1':return [{kind:'solid',name:'Cuboid',desc:'Cuboid and diagonals',dims:[10,7,5,'cm'],diagonal:true},
  model('Angles with the four planes',[measure('AB',10,13),measure('BC',7,10),measure('Height',5,9)],[-3,21,-3,16],
   ['A=(0,0)','B=(@0,0)','D=(@1*0.5,@1*0.4)','C=B+(D-A)','E=(0,@2)','F=B+(E-A)','G=C+(E-A)','H=D+(E-A)',
    'base=Polygon(A,B,C,D)','top=Polygon(E,F,G,H)','s=Segment(A,E)','t=Segment(B,F)','u=Segment(C,G)','v=Segment(D,H)','d=Segment(A,G)','b=Segment(B,H)'],
   [['AG to ABCD','atan(@2/sqrt(@0^2+@1^2))*180/pi'],['BH to ADHE','atan(@0/sqrt(@1^2+@2^2))*180/pi'],
    ['BCHE to ABCD','atan(@2/@0)*180/pi'],['BDG to ABCD','atan(@2*sqrt(@0^2+@1^2)/(@0*@1))*180/pi']],
   'The drawing is an oblique projection. The angles in degrees use the actual perpendicular distances.', ['p=Polygon(B,C,H,E)','q=Polygon(B,D,G)'])];
 case 'E17.4':return model('Greatest slope of FMH',[measure('Base edge',12,18),measure('Height',35,40)],[-5,32,-7,52],
  ['F=(0,0)','G=(@0*0.45,-@0*0.3)','I=(@0,@0*0.15)','H=G+(I-F)','J=(0,@1)','K=G+(J-F)','L=H+(J-F)','M=I+(J-F)',
   'base=Polygon(F,G,H,I)','top=Polygon(J,K,L,M)','s=Segment(F,J)','t=Segment(G,K)','u=Segment(H,L)','v=Segment(I,M)','triangle=Polygon(F,M,H)'],
  [['FM','sqrt(@0^2+@1^2)'],['Angle HFM (degrees)','acos(@0/sqrt(2*(@0^2+@1^2)))*180/pi'],['Greatest slope (degrees)','atan(@1*sqrt(2)/@0)*180/pi']],
  'M is directly above I. The line of greatest slope meets FH at its midpoint. Angles use the 3D lengths.',
  ['N=Midpoint(F,H)','a=Segment(N,I)','b=Segment(N,M)']);
 }
}
function functions(ref){
 switch(ref){
 case 'E01.5':case 'E01.6':{
  const one=ref==='E01.5';
  return graph('Solve for x at a given height',[knob('y',8,24,one?4:-25/3,.1)],[-7,8,-11,26],
   ['f(x)='+(one?'x^2-4*x+8':'3*x^2+8*x-3'),'y=@0'],
   [['Left input','x(A)'],['Right input','x(B)']],'Compare the two inverse branches at a selected height.',
   one?['A=(2-sqrt(@0-4),@0)','B=(2+sqrt(@0-4),@0)']:['A=((-4-sqrt(25+3*@0))/3,@0)','B=((-4+sqrt(25+3*@0))/3,@0)']);
 }
 case 'E02.1':return [['1-3*x'],['1-3*x',0],['x^2'],['x^2+1'],['x^2+1',1]].map(([f,b])=>graph('Domain and range',
  [knob('x',2,5,b===undefined?-5:b+.01,.01)],[-5,5,-15,27],
  ['f(x)='+(b===undefined?f:'If(x>'+b+','+f+')'),'P=(@0,f(@0))'],[['Output','y(P)']],
  b===undefined?'The input may be any real number.':'The input must be strictly greater than '+b+'.'));
 case 'E16.3':return [40,160].map(v=>graph('Equal sine values',[integer('Reference angle',v,180,0)], [80,550,-1.25,1.25],
  ['f(x)=If(x>=90&&x<=540,sin(x°))','y=sin(@0°)'],[['Target sine','sin(@0°)']],'Find all crossings between 90° and 540°.'));
 case 'E15.1':return ['sqrt(1-cos(x°)^2)/tan(x°)','sin(x°)/sqrt(1-sin(x°)^2)','cos(x°)^2/(1+sin(x°))'].map(f=>
  graph('Trigonometric simplification',[integer('Angle (degrees)',30,360,0)],[-10,370,-4,4],['f(x)='+f,'P=(@0,f(@0))'],
   [['Original value','f(@0)'],['Sine','sin(@0°)'],['Cosine','cos(@0°)']],'Take the non-negative square root and keep track of excluded angles.'));
 case 'E15.4':return [['sin','1/sqrt(2)'],['sin','-1/2'],['cos','sqrt(3)/2'],['cos','-1/sqrt(2)']].map(([fn,target])=>
  graph('Exact trigonometric values',[integer('Angle (degrees)',0,360,0)],[-10,370,-1.3,1.3],['f(x)='+fn+'(x°)','y='+target,'P=(@0,f(@0))'],
   [['Difference from target','f(@0)-('+target+')']],'Seek all crossings in one revolution.'));
 }
}
