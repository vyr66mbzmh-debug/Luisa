import {graph,arithmetic} from './worksheet-algebra.js';
import {study} from './studies.js';

const rationalise=[
 '(5+√3)/(2-√3)=a+b√3','(8-√2)/(2+√2)=a+b√2','(4√2-1)/(3+√8)=a√2+b','(2+√20)/(3-√5)*3√5=a+b√5',
 '(2+2√7)^2/(3-√7)=a+b√7','√8*(4-3√2)/(√2+1)+5*(4-√2)=a+b√2','(a+√12)/(2-√3)=b+10√3','a/(1+√3)^2+(a√3)^3=2+b√3'
];
const expressions={
 '1.1.23':['72/81',null,'3/7*91',null,null,null,'2.50/8','1500*7/25','20*(1-3/10-3/8)',null,'80/(2*1000)','(1/5+3/8)/2'],
 '1.1.25':['32/80','3/7*63','5/11*26.4','26/3',null,'5/6*x=65','45/(45+75)','(2+4/7)+3/4','5/12*4',
  '(4+7/12)-(2+1/4)','(4+1/5)/(1+3/7)','(7+4/5)+(2+6/7)','(2+5/8)/(1+1/6)=(2+1/4)','(5+1/2)-(3+5/6)/(1+2/3)=(3+1/5)'],
 '1.12.01':['√2.6244/5','6.3^2-0.2^3','7/12+2/15','2*π^4','√6/2.8^3','(4+2/7)*1.82',null,null,
  null,'(2+3/8)*(3+1/4)*4.2','√(3.5^2-2.2^2)','7+51/60','3√2*4.7^2/4.52+7.2^(1/3)/0.6^3','π-6.1*(-2.1)^5/135^(1/4)'],
 '1.6.01':{11:'125^(1/3)',13:'512^(1/3)',15:'8^(1/3)',17:'64^(1/3)',19:'729^(1/3)',20:'x^2-y^2=35',23:'(√64)^3',24:'x^2=2x^3'},
 '1.6.24':['27^(1/3)','3^5-√441','5^0','y^5*y^4','(x^(-3))^5','2^12/2^3','(3a^2*b^4)^3','a^5*a^2/a^(-3)','2√2',
  '(4/9)^(3/2)','8^(-4/3)','4^10*4^x/4^6=4^(-1)','2^10/64=2^n','1/4^(1/3)','4^a=16*8^(2a)','9^x=(27^a)^(1/2)*3^b'],
 '1.8.04':['√17','√9','√7*√3','√39/√3','(√5)^2','√18/√2','√7*√3*√2','√12*√6/√2','√40=2√10','√75=5√3','√96=4√6','√245=7√5'],
 '1.8.09':['√54=3√6','√75=5√3','√160=k√10','√98=k√2','5√8=k√2','3√20','8√12','10√24=k√6','√8*2√5=k√10','√15*√5=k√3',
  '√200/√5','√(12a)*√(5a)/√10'],
 '1.8.14':['(5-√12)*(2+√3)=a+√b','(6+√2)*(√8-4)=a√2+b','√3*(√12-2)^2=a√3+b','(5+√5)*(√20-2)*(3-√5)=a√5+b',
  '(1+√8)^3=p+√q','(a+√6)*(10-√6)=24+b√6','(5-√8)*(3-a√2)=b-21√2','(p+2√q)^2=40+16√q',
  '(6+√3)*(a-2√3)*(4-√12)=b-76√3','(p+√q)*(p-3√q)=13-14√q'],
 '1.8.15':['(3+√a)*(4+√a)=17+b√a','(5-√x)^2=y-10√2','(c-√d)^2=39-12√d',null,null,
  '√(25a^2)+2a*b*√75/√(3b^2)','√2*(c√8-d√50)','5√d/(2+√d)','(2e+√f)/(e-√f)',
  '3√3=√3*x+2','3x-√5=√5*x+1','x^2-2√3*x+3=0','2x^2+√7*x-7=0','3x^2+5√5*x=10'],
 '1.8.20':rationalise,'7.1.03':rationalise,
 '1.8.21':['√108=k√3','√45+√20=k√5','√96-√24=k√6','√2*(5+√8)','(7+√3)*(4-√3)','(5+2√2)*(6-√2)','(5+3√2)^2',
  '15/√18','(5+4√3)/√3','(√3+√27)/√2','(√3+5)/(2-√3)','(4+√a)*(7-√a)=23+k√a'],
 '2.1.41':{0:'(8+1/2)-(3+2/3)=(4+5/6)',1:'√80=k√5',3:'(3+5/8)/(1+5/6)=(1+43/44)',6:'(7-5√3)^2=a+b√3'}
};

const comparisons={
 '1.1.23':{1:['5/8','5/9'],3:['8/11','5/7'],4:['5/6','2/3','13/18','5/9'],5:['11/15','17/20'],9:['7/9','73/100','0.7','18/25']},
 '1.1.25':{4:['7/12','3/4','15/24','2/3']},
 '1.8.15':{3:['sqrt(2)','sqrt(8)','sqrt(18)','sqrt(32)'],4:['20','17+sqrt(5)','14+sqrt(20)','11+sqrt(45)']}
};
function positions(id,row){
 const sequence=id==='1.8.15';
 const commands=row.map((e,i)=>'P_'+(i+1)+'=('+(sequence?(i+1)+','+e:e+','+(row.length-i))+')');
 commands.push('u: x=@0');
 return {kind:'construction',desc:sequence?'Surd sequence':'Compare the fractions',commands,axes:true,independentAxes:true,
  params:[sequence?['Term number',1,1,4,1]:['Trial fraction',.5,0,1,.01]],bounds:sequence?[0,5,-1,22]:[-.05,1.05,0,row.length+1],
  readouts:row.map((e,i)=>[(sequence?'Term ':'Value ')+(i+1),e]),
  note:sequence?'Compare the positions of the four terms. What changes regularly in the surds?':'Use the vertical line to compare the printed numbers. Read the rows from top to bottom.'};
}

function powers(idx){
 if(idx===21)return {kind:'construction',desc:'Cube interval',params:[['Trial number',1,1,12,.1]],axes:true,independentAxes:true,
  bounds:[0,12,-20,700],commands:['f(x)=x^3','u: y=400','v: y=600','P=(@0,f(@0))'],readouts:[['Cube','f(@0)']],
  note:'Change the input. Where does its cube lie between the two horizontal lines?'};
 if(idx===22)return {kind:'construction',desc:'Squares and cubes',params:[['First base',2,1,12,1],['Second base',5,1,12,1],['Cube base',2,1,6,1]],
  commands:['A=(@0^2,0)','B=(@1^2,0)','C=(@2^3,0)','s=Segment(A,B)'],axes:true,bounds:[-2,65,-5,5],
  readouts:[['First square','@0^2'],['Second square','@1^2'],['Cube','@2^3']],note:'Move the cube C. Count how many cubes fit strictly between A and B.'};
 if(idx===25)return {kind:'construction',desc:'Adding successive odd numbers',params:[['Number of terms',4,1,12,1]],
  commands:['s=Polygon((0,0),(@0,0),(@0,@0),(0,@0))','u=Segment((0,@0-1),(@0-1,@0-1))','v=Segment((@0-1,0),(@0-1,@0-1))'],
  axes:true,bounds:[-1,8,-1,8],readouts:[['Latest odd number','2*@0-1'],['Total','@0^2']],
  note:'Compare the outer strip with the previous square. How many new unit squares appear at each step?'};
}

export function worksheetRevision(id,idx){
 if(id==='1.12.01'&&idx===8)return study('conversion',[5.35],{scale:60,controls:['Hours'],to:'Minutes',desc:'Time in minutes'});
 if(id==='1.6.01'&&[21,22,25].includes(idx))return powers(idx);
 const row=comparisons[id]?.[idx];if(row)return positions(id,row);
 const src=expressions[id]?.[idx];if(!src)return;
 if(/[a-zA-Z]/.test(src)){
  const model=graph(src);
  if(model&&['1.8.14','1.8.20','7.1.03','2.1.41'].includes(id)){
   for(const p of model.params){p[1]=1;p[2]=-200;p[3]=p[0]==='Trial q'?1200:200;p[4]=1}
  }
  return model;
 }
 const [left,right]=src.split('='),m=arithmetic(left);
 if(m&&right){
  const target=arithmetic(right);if(!target)return;
  const expr=target.readouts[0][1].replace(/@(\d+)/g,(_,i)=>'('+target.params[i][1]+')');
  m.commands.push('v: y='+expr);m.readouts.push(['Printed target',expr]);
  m.note+=' Check the horizontal line against the other side of the printed equality.';
 }
 return m;
}
