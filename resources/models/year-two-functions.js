import {model,plot,variable,integer} from './year-two-tools.js';

const trial=(k,x=1)=>variable('Trial '+k,x,-20,20,.05);
function compare(f,g,params=[],bounds=[-12,12,-8,20],extra=[]){
 return plot('Compare the graphs',f,bounds,{params,extra:['g(x)='+g,...extra],readouts:[['Other value','g(@0)']],
  note:'Compare the two heights at the same input. Check how often the graphs meet.'});
}
function compose(f,g,x,other='x',bounds=[-8,8,-10,18]){
 return model('Compose the functions',[variable('Input',x,bounds[0],bounds[1],.01)],
  ['f(x)='+f,'g(x)='+g,'u: x=@0','v: y='+other],bounds,
  'Apply the inner function first. Compare both possible orders with the target line.',
  [['Inner g','g(@0)'],['fg','f(g(@0))'],['gf','g(f(@0))']],['h(x)=f(g(x))'],true);
}
function transform(f,bounds,targets,extra=[]){
 return targets.map(([expr,x])=>plot('Transform the curve',f,bounds,{extra,features:['g(x)='+expr,'Q=('+x+',g('+x+'))'],
  readouts:[['Image x','x(Q)'],['Image y','y(Q)']],note:'Trace the original input. Predict the effect of '+expr+' before revealing its graph.'}));
}
const modulus=[['abs(f(x))','@0'],['f(abs(x))','abs(@0)']];
// Ordinate samples at half-unit spacing in the two supplied SVGs. Include
// every labelled extremum and axis crossing in the source and both images.
const samples={
 44:[-10,[10,6.469,3.75,1.656,0,-1.363,-2.469,-3.34,-4,-4.473,-4.781,-4.949,-5,-4.5,-3.25,-1.625,0,1.312,2.25,2.812,3,2.688,2,1.313,1,1.657,3.5,6.344,10,14,18],[-8,-4,-2,0,2]],
 45:[-12,[12,8.438,5.5,2.812,0,-3.094,-6,-8.156,-9,-8.68,-7.778,-6.375,-4.555,-2.403,0,2.124,3,2,0,-1.685,-2.815,-3.5,-3.852,-3.981,-4,-3.938,-3.75,-3.438,-3,-2.437,-1.75,-.937,0,1.188,2.75,4.688,7,9.5,12],[-10,-8,-5,-4,-3,0,4]]
};
function traced(n){
 const [left,ys,marks]=samples[n],right=left+(ys.length-1)/2;
 const at=x=>ys[2*(x-left)],path=(name,points)=>name+'=PolyLine({'+points.map(([x,y])=>'('+x+','+y+')').join(',')+'})';
 const points=ys.map((y,i)=>[left+i/2,y]);
 return [true,false].map(output=>{
  const image=output?points.map(([x,y])=>[x,Math.abs(y)]):points.slice(-2*right-1).map(([x,y])=>[-x,y]).reverse().concat(points.slice(-2*right));
  return model(output?'Absolute output':'Absolute input',[variable('Input',0,output?left:-right,right,.5)],
   [path('u',points),...marks.map((x,i)=>'ABCDEFG'[i]+'=('+x+','+at(x)+')'),'w: x=@0'],[left-1,right+1,-11,14],
   'The trace follows the supplied grid at half-unit intervals. Compare the labelled points before revealing the transformed trace.',
   [['Image height',(output?'abs(':'')+'Element({'+ys.join(',')+'},2*('+(output?'@0':'abs(@0)')+'+'+(-left)+')+1)'+(output?')':'')]],
   [path('v',image)],true);
 });
}
function inverse(f,inverse,bounds,start){
 return plot('Function and inverse',f,bounds,{start,extra:['l: y=x'],features:['g(x)='+inverse,'B=(f(@0),@0)'],
  note:'Check the permitted inputs and endpoints. Reflect a point in y = x to locate the corresponding point on the inverse.'});
}
const range=['x^2','1/x','ln(x)','exp(x)','x^2+2*x+9','If(x>=-1,If(x<=4,x^2))'];
export function functions(n,q){
 switch(n){
 case 2:
  if(q===1)return compare('abs(3*x-5)','2-x/2');
  if(q===2)return [plot('Range','x^2-4*x+3'),compose('2*x+1','x^2',1)];
  if(q===4)return inverse('(x+1)/(2*x-1)','(x+1)/(2*x-1)',[-6,6,-6,6],2);
  if(q===5)return model('Modulus and a point',[variable('Input',2),variable('Output',-3)],
   ['P=(@0,@1)'],[-8,8,-6,6],'Test an arbitrary input and output. Compare the absolute output with the two images of a non-negative input.',
   [],['Q=(@0,abs(@1))','R=If(@0>=0,(-@0,@1))']);
  break;
 case 3:return [6,-7.1].map(start=>plot('Modulus','abs(x)',[-10,10,-2,10],{start}));
 case 4:return [5,-2,1].map(start=>plot('Evaluate f','abs(2*x-3)+1',[-6,6,-1,16],{start}));
 case 15:return [plot('Range of f','exp(x)+2'),plot('Range of g','If(x>=0,If(x<=5,x^2-4*x+1))')];
 case 22:return compose('x+1','2*x',1);
 case 23:return [compose('x^2+1','4*x-2',2,'38',[-5,5,-5,50]),compare('4*(x^2+1)-2','38',[],[-5,5,-5,60]),plot('Repeated f','(x^2+1)^2+1')];
 case 29:return [
  compare('(-1)^@1*(x+@2)+@3','8-x',[integer('Applications of T',1,0,8),integer('S before T',1,0,12),integer('S after T',1,0,12)]),
  compare('2*(2*(x+@1)+@2)+@3','4*x+4*@4',['k','j','i','m'].map(k=>integer(k,1,0,12)))];
 case 30:return inverse('2*x+1','(x-1)/2',[-6,6,-6,6],1);
 case 31:return q===2?inverse('(x+2)/(2*x-1)','(x+2)/(2*x-1)',[-6,6,-6,6],1):q===1?
  inverse('3-4*x','(3-x)/4',[-6,6,-6,6],1):inverse('2*x+1','(x-1)/2',[-6,6,-6,6],1);
 case 33:return inverse('sqrt(x-2)','If(x>=0,x^2+2)',[-2,9,-2,9],3);
 case 34:return inverse('If(x>=0,x^2-3)','sqrt(x+3)',[-4,7,-4,7],2);
 case 35:return inverse('exp(x)+2','ln(x-2)',[-4,9,-4,9],1);
 case 38:return plot('One-to-one restriction','If(x>@1,x^2+4*x+9)',[-7,5,-1,26],{extra:['v: y=@2'],start:2,params:[trial('a',-3),trial('Height',6)]});
 case 40:return inverse('If(x>4,3*(x+2)/(x^2+x-20)-2/(x-4))','If(x>0,If(x<1/9,1/x-5))',[-1,10,-1,10],5);
 case 43:return transform('If(abs(x)<=2*pi,sin(x))',[-6.5,6.5,-1.5,1.5],modulus);
 case 49:return model('Transform labelled points',[variable('A x',2),variable('A y',-1),variable('B x',6),variable('B y',4)],
  ['A=(@0,@1)','B=(@2,@3)'],[-8,8,-6,6],'Compare the two images of A and B in the printed order.',
  [],['C=(@0/2,-@1)','D=(@2/2,-@3)','E=(-@0,abs(@1))','F=(-@2,abs(@3))']);
 case 56:return compare('3*abs(x-1)-2','x/2+3');
 case 57:return compare('2-abs(x+1)','x/2');
 case 7:return [compare('abs(x+1)','2*x+5'),compare('abs(4*x-1)','2*x')];
 case 8:return q===5?compare('abs(4-3*x/2)','5'):q===8?compare('abs(3*x-5)','11-x'):compare('abs(6-x)','x/2-5');
 case 9:return q===12?compare('abs(2*x+9)','14-x',[],[-26,10,-2,48]):compare('abs(6-x)','x/2+@1',[trial('k')]);
 case 10:return [model('Mapping arrows',[integer('Arrow',1,1,4)],
  ['A=(0,0)','B=(0,2)','C=(0,3.1)','D=(6,4.4)','E=(6,7.2)','F=(6,1)','u=Vector((0,Element({0,0,2,3.1},@0)),(6,Element({4.4,7.2,1,7.2},@0)))'],
  [-1,7,-1,8],'Compare the four arrows. The two columns use height to indicate the input and output.'),
  plot('Double the input','2*x',[-2,3,-3,5],{start:1.7,extra:['A=(-1,-2)','B=(0,0)','C=(1.7,3.4)','D=(2,4)']})];
 case 16:return plot('Two branches','If(x<0,x^2-6,10-x)',[-9,12,-9,50],{extra:['v: y=43','w: y=x']});
 case 17:return plot('Two restricted branches','If(x>=-5,If(x<0,exp(-x),If(x<=4,x^3+4)))',[-5,4,-5,155],{extra:['v: y=50']});
 case 18:return plot('Piecewise linear h','If(x>=-10,If(x<-4,-2*x-6,If(x<=6,2+2.5*(x+4))))',[-10,6,-2,30],{extra:['v: y=12']});
 case 19:return q===11?plot('Fit the cubic','@1*x^3+@2*x-5',[-4,4,-15,16],{params:[trial('a'),trial('b')],extra:['A=(1,-4)','B=(2,9)']}):
  plot('Restrict the quadratic','If(x>=@1,x^2-6*x+20)',[-4,10,0,42],{extra:['v: y=@2'],params:[trial('a'),trial('Height',16)]});
 case 20:{
  const make=f=>plot('Domain and range',f,[-6,6,-6,20],{extra:['v: y=@1'],params:[trial('Height',2)],note:'Move the horizontal line to test which outputs are possible.'});
  return q?make(range[q-1]):range.map(make);
 }
 case 24:return compose('abs(2*x-8)','(x+1)/2',3);
 case 25:return [compose('2*abs(x)+3','3-4*x',1),plot('Repeated g','3-4*(3-4*x)+(3-4*x)^2',[-3,4,-5,25]),compose('exp(x)+2','ln(x)',1)];
 case 26:return q===3?compare('3*x^2-2','(3*x-2)^2'):compare('3/(x-2)+4','16');
 case 27:return compose('abs(9-4*x)','(3*x-2)/2',6,'x',[-5,9,-3,32]);
 case 28:{
  const g='If(x>=-5,If(x<0,4*x+12,If(x<=14,12-x/2)))';
  return [compose(g,g,0,'x',[-5,14,-10,15]),compose(g,'(2*x-5)/(10-x)',7,'x',[-5,14,-10,15])];
 }
 case 36:return inverse('If(x>0,4-x)','If(x<4,4-x)',[-6,10,-6,10],2);
 case 37:return inverse('If(x>=5,x^2-6*x+5)','If(x>=0,3+sqrt(x+4))',[-2,16,-2,16],6);
 case 39:return inverse('If(x<0,2*x^2-3)','If(x>-3,-sqrt((x+3)/2))',[-5,6,-5,6],-1);
 case 42:return transform('40*x^3/27+5',[-2.4,2.4,-6,14],modulus,['A=(-1.5,0)','B=(0,5)']);
 case 44:case 45:return traced(n);
 case 46:return transform('If(x>=-5,If(x<-1,-2*x-6,If(x<=2,(x+1)^2)))',[-6,5,-5,10],modulus);
 case 47:return model('Nested modulus boundary',[variable('Trial x',2,-6,6),variable('Trial y',2,-6,6)],
  ['P=(@0,@1)','f(x)=If(abs(x)<=6,6-abs(abs(x)-2))','g(x)=-f(x)','h(x)=If(abs(x)>=4,If(abs(x)<=6,abs(x)-4))','k(x)=-h(x)'],[-8,8,-8,8],
  'Test the printed inequality at P. Follow the edges of the polygon and compare the quadrants.',
  [['Left side','abs(abs(@0)-2)+abs(abs(@1)-2)']]);
 case 50:return transform('If(x<4,-1.5*(x-4)-3,0.5*(x-4)-3)',[-9,13,-7,11],[['2*f(x+4)','@0-4'],['abs(f(-x))','-@0']],['R=(4,-3)']);
 case 52:return transform('2/(2-x)',[-8,8,-7,7],[['3*f(x)-1','@0'],['f(x+2)+4','@0-2'],['-f(2*x)','@0/2'],['f(abs(x))','abs(@0)']],['A=(0,1)','v: x=2']);
 case 53:return transform('(x-2)^2-9',[-8,12,-20,16],[['2*f(x-4)','@0+4'],['f(2*x)','@0/2'],...modulus]);
 case 55:return plot('Range of f','3*abs(x-1)-2');
 case 58:return compare('-2*x+@1','3*abs(x-4)+6',[trial('k',10)]);
 case 59:return compare('-10-x','2*abs(x+@1)-8',[trial('b')],[-14,10,-15,15]);
 case 60:return compare('2*abs(x-1)/3-7','2*x/3+@1',[trial('k')],[-12,13,-10,10],['v: y=-6']);
 case 61:return compare('@1-2*abs(x+3)','x/3+6',[trial('a')],[-12,8,-10,14],['A=(0,4)']);
 case 62:return compare('-4*abs(x+3)+7','3*x/5+2',[trial('k')],[-11,5,-12,12],['v: y=@1']);
 case 63:return compare('abs(x)+abs(x-1)','0');
 }
}
