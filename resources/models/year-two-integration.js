import {model,plot,variable,integer} from './year-two-tools.js';
import {track} from './year-two-parametric.js';

const pi=Math.PI;
const positive=(k,x,h=12)=>variable('Trial '+k,x,.01,h,.01);
function definite(f,a,b,param,bounds,target){
 return model('Definite integral',[param],['f(x)='+f,'u: x='+a,'v: x='+b],bounds,
  'Locate the limits and predict the signed area. Reveal the integral and compare it with the required value.',
  [['Integral','s'],...(target?[['Target',target]]:[])],['s=Integral(f,'+a+','+b+')'],true);
}
function fixed(f,a,b,bounds){
 const m=definite(f,'@0','@1',variable('Lower limit',a,a-2,a+2,.01),bounds);
 m.params.push(variable('Upper limit',b,b-2,b+2,.01));
 m.note='Check which parts lie above or below the axis. Compare the signed integral as the limits move.';return m;
}
function indefinite(f){
 return plot('Integrand',f,[-4,5,-5,8],{start:.8,extra:['v: x=0.5'],features:['s=Integral(f,0.5,@0)'],readouts:[['Signed integral from 0.5','s']],
  note:'Consider how the accumulated integral changes as you move the upper limit. Stay on a continuous branch containing 0.5.'});
}
function summary(n,q){
 const rows={
  114:['sin(x)','cos(x)','tan(x)','sin(x)^2','cos(x)^2','tan(x)^2','1/sin(x)','1/cos(x)','1/tan(x)'],
  115:['1/sin(x)^2','1/cos(x)^2','1/tan(x)^2','sin(2*x)*cos(2*x)','1/x','ln(x)','x/(x+1)','1/(x*(x+1))'],
  116:['4*x/(x^2+1)','x/(x^2+1)^2',['exp(2*x+1)','1/(1-3*x)'],'x*sqrt(2*x+1)','sin(x)^5*cos(x)']
 }[n];
 return (q?[rows[q-1]]:rows).flat().map(indefinite);
}
const partials={
 52:['(4-2*x)/((2*x+1)*(x+1)*(x+3))','@2/(2*x+1)+@3/(x+1)+@4/(x+3)',0,2],
 55:['4/((2*x+1)*(1-2*x))','@2/(2*x+1)+@3/(1-2*x)',1,2],
 56:['(17-5*x)/((3+2*x)*(2-x)^2)','@2/(3+2*x)+@3/(2-x)+@4/(2-x)^2',0,1],
 57:['(9*x^2+4)/(9*x^2-4)','@2+@3/(3*x-2)+@4/(3*x+2)',-1/3,1/3],
 58:['(6+3*x-x^2)/(x^3+2*x^2)','@2/x+@3/x^2+@4/(x+2)',2,4],
 59:['(32*x^2+4)/((4*x+1)*(4*x-1))','@2+@3/(4*x+1)+@4/(4*x-1)',1,2]
};
function split([f,g,a,b]){
 const m=fixed(f,a,b,[-2,5,-5,6]);
 m.params.push(...[...'ABC'].slice(0,g.includes('@4')?3:2).map(k=>variable('Trial '+k)));
 m.commands.push('g(x)='+g);m.note='Adjust the partial fractions to align both curves. Check the signed integral between the given limits.';return m;
}
function strips(n){
 const [f,a,b,k,h]=[
  ['x^2',1,3,4,10],['x/sqrt(1+x)',1,1.5,5,1.1],['1/cos(x)',0,pi/3,2,2.2],['(2-x)*exp(2*x)',0,2,4,11],
  ['sqrt(1+tan(x))',0,pi/3,4,2],['cos(5*x/2)',-pi/5,pi/5,4,1.2],
  ['1/sqrt(exp(x)+1)',0,2,4,1],['x*sqrt(2-x)',0,2,4,1.3],['exp(sqrt(2*x+1))',0,3,6,16]
 ][n-70];
 const x='('+a+'+j*('+b+'-('+a+'))/@0)';
 return model('Trapezium rule',[integer('Strips',k,2,12),integer('Table index',n===71?3:1,0,12)],
  ['f(x)='+f,'s=Sequence(Segment(('+x+',0),('+x+',f('+x+'))),j,0,@0)','p=PolyLine(Sequence(('+x+',f('+x+')),j,0,@0))','A=('+x.replace('j','((@1+@0-abs(@1-@0))/2)')+',0)'],
  [a-.2,b+.2,-.15*h,h],'Read the table from index 0 up to the strip count. Compare the straight tops with the curve. The approximation uses unrounded heights.',
  [['Selected input','x(A)'],['Height','f(x(A))'],['Trapezium estimate','('+b+'-('+a+'))/@0*((f('+a+')+f('+b+'))/2+Sum(Sequence(f('+x+'),j,1,@0-1)))'],['Integral','z']],
  ['z=Integral(f,'+a+','+b+')'],true);
}
function parametricAreas(n){
 switch(n){
 case 79:return track('t^2','t+1',0,2,[-.5,4,-.5,4],{extra:['u: x=3'],readouts:[['Area integrand','2*@0*y(P)']]});
 case 80:return track('t*(1+t)','1/(1+t)',0,2,[-.3,3,-.2,1.3],{extra:['u: x=2'],readouts:[['Area integrand','(1+2*@0)*y(P)']]});
 case 81:return track('1-t/2','2^t-1',-1,5,[-1.5,1.8,-1,18],{scale:true,extra:['u: x=-1','A=(0,3)'],readouts:[['Area integrand','-y(P)/2']]});
 case 82:return track('t^3','t^2',0,2,[-1,8,-1,5],{extra:['u: x=4']});
 case 83:return track('sin(t)','sin(2*t)',0,pi/2,[-.2,1.2,-.2,1.2],{note:'Follow the interval in the diagram and the printed correction. Compare vertical heights with changes in x.'});
 case 84:return track('(t+1)^2','t^3/2+3',-1,3,[-1,18,-1,12],{start:2,extra:['u: x=1'],features:['v=Line(P,(x(P)-3*@0^2/2,y(P)+2*(@0+1)))']});
 case 85:return track('3*t^2','sin(2*t)',0,2,[-1,12,-1,1.5],{scale:true});
 case 86:return track('5*cos(t)','4*sin(t)',0,2*pi,[-6,9,-5,6],{start:pi/4,name:'θ',features:['v=Line(P,(x(P)-5*sin(@0),y(P)+4*cos(@0)))'],readouts:[['Gradient','-4*cos(@0)/(5*sin(@0))']]});
 case 87:return track('1-t^2','2*t-t^3',-2,2,[-4,3,-3,3],{features:['v=Line(P,(x(P)+2-3*@0^2,y(P)+2*@0))']});
 case 88:return track('t-2*sin(t)','1-2*cos(t)',0,2*pi,[-2,8,-2,4],{readouts:[['Area integrand','y(P)*(1-2*cos(@0))']]});
 }
}
function family(f,point,bounds=[-5,5,-6,10],c=1,extra=[]){
 return plot('Solution family',f,bounds,{params:[variable('Trial constant',c,-15,15,.05)],extra:[...(point?['A='+point]:[]),...extra],
  note:'Vary the constant of integration. Check the domain, any given point and any constant branches lost during division.'});
}
function differential(n,q){
 switch(n){
 case 89:return family('@1*exp(x^2/2+x)');
 case 90:return family('asin(@1*sqrt(1+x^2))',null,[-5,5,-4,5],.2,['g(x)=pi-f(x)']);
 case 92:return family('sqrt(6*tan(x)+@1)','(pi/4,2)',[-1.4,1.56,-1,6]);
 case 98:return [indefinite('(8*x-18)/((3*x-8)*(x-2))'),
  plot('Solution family','If(x>=3,@1*(x-2)*(3*x-8)^(5/3))',[2.9,4,-3,35],{start:3,lo:3,params:[variable('Trial constant',1)],extra:['A=(3,8)']})];
 case 99:return family('1/(x+2)+@1','(8,3.1)',[-7,11,-6,7],1,['g(x)=f(x)+2','h(x)=f(x)-2']);
 case 100:return model('Three solution curves',[integer('Trial C',25,1,100)],['c: x^2+y^2=@0','d: x^2+y^2=@0/2','h: x^2+y^2=2*@0','A=(0,7)'],
  [-10,10,-10,10],'Try different constants. Look for a curve through the marked point. Check where the differential equation itself is undefined.',
  [['Squared radius of first circle','@0']]);
 case 101:return ['x*sqrt(4+2*ln(x))','x*sqrt(@1*x^2-1)','x*sqrt(@1*x^2-2*x)'].map((law,i)=>plot('Positive branch',law,[0,3,-1,10],{
  lo:.01,params:i?[positive('C',4)]:[],extra:['A=(1,2)'],note:'Check the branch in the first quadrant. Compare the chosen curve to A at x = 1.'}));
 case 93:return !q||q===1?plot('Combine logarithms','2*ln(abs(x+1))-ln(abs(x))',[-5,5,-6,8],{features:['g(x)=ln((x+1)^2/abs(x))']}):
  family('asin(@1*sqrt(1+x^2))',null,[-5,5,-4,5],.2);
 case 94:return q===4?family('sqrt(1-@1/(1+x))','(0,0)',[-4,5,-3,3],.5,['g(x)=-f(x)']):family('ln(exp(@1-(x+1)*exp(-x))-2)',null,[-3,5,-4,4],2);
 case 95:return q===6?family('@1/(1-x)','(0.5,6)'):family('(@1*(1+x^2)-1)/(@1*(1+x^2)+1)','(0,2)',[-4,4,-5,5],-2);
 case 96:return q===8?family('ln(x^2/2+@1)','(4,ln(2))',[-6,6,-4,5]):family('atan(x+sin(2*x)/2+@1)','(pi/4,pi/4)');
 case 97:return [family('@1*exp(sin(x)-x*cos(x))','(pi/2,1)'),indefinite('(3*x+4)/x'),
  family('If(3*x+4*ln(x)+@1>=0,((3*x+4*ln(x)+@1)/2)^2)','(1,16)',[0,4,0,35])];
 }
}
function application(n){
 const [desc,f,t,hi,top,extra,params=[],step=.01,unit='Time']={
  103:['Water depth (m)','If(@1-@2*x>=0,(@1-@2*x)^(3/2))',0,25,40,['A=(0,27)','B=(10,8)','v: y=1'],[positive('P',8),positive('Q',.4,1)],.01,'Minutes'],
  104:['Liquid volume (cm³)','20*(1-exp(-@1*x))/@1',5,16,240,['A=(0,0)'],[variable('Trial k',.1,.001,.5,.001)],.1,'Seconds'],
  105:['Rabbit population','200*exp(@1*x)',0,1.4,5500,['A=(0,200)','v: y=4000'],[variable('Growth rate',3,.1,6)]],
  106:['Leaf mass','1/(1+exp(-x))',0,7,1.2,['A=(0,0.5)','v: x=ln(2)']],
  107:['Ice thickness (cm)','(7*x/20+1)^(1/3)',20,90,4,['A=(0,1)','B=(20,2)','v: y=3'],[],.1,'Days'],
  108:['Cooling tea (°C)','25+(85-25)*exp(-@1*x)',15,45,100,['A=(0,85)','B=(10,55)','v: y=25'],[variable('Trial k',.05,.001,.25,.001)],.1,'Minutes'],
  109:['Oil surface area','(1/(20*x)+1-1/20)^(-2)',1,12,1.2,['A=(1,1)','v: y=400/361']],
  110:['Depth in the bath','12000/500+(6-12000/500)*exp(-500*x/6000)',0,50,30,['A=(0,6)','v: y=10']],
  111:['Deer population','10000/(1+(10000/2500-1)*exp(-10000*x/200))',0,.2,11000,['A=(0,2500)'],[],.0001,'Years'],
  112:['Leaking container','40*4+(5000-40*4)*exp(-x/4)',0,30,5200,['A=(0,5000)']],
  113:['Carbon remaining','100*exp(-@1*x)',5730,26000,110,['A=(5730,50)','v: y=10'],[variable('Trial k',.0001,.000001,.0005,.000001)],1,'Years']
 }[n];
 const m=plot(desc,f,[-hi/20,hi,-top*.05,top],{name:unit,start:t,lo:n===109?.01:0,step,extra,params,
  note:n===113?'Read carbon remaining as a percentage of the initial amount. Match the half-life before checking the 10% line.':'Check the initial value and the printed conditions. Inspect the change over time.'});
 if(n===104)m.readouts.push(['Inflow minus leakage (cm³/s)','20-@1*f(@0)']);
 if(n===103)m.readouts.push(['Volume (m³)','100*pi*f(@0)']);
 return m;
}
export function integration(n,q){
 if(n>=114&&n<=116)return summary(n,q);
 if(n>=103&&n<=113)return application(n);
 if(n>=89&&n<=101)return differential(n,q);
 if(n>=79&&n<=88)return parametricAreas(n);
 if(n>=70&&n<=78)return strips(n);
 if(partials[n])return split(partials[n]);
 switch(n){
 case 2:return ['1/cos(x)^2','x*sqrt(2*x+5)','(x-5)*sqrt(x)/4','cos(4*x)','sin(x)^3*cos(x)','x*cos(x)','sin(x)'].map(indefinite);
 case 3:return [indefinite('(3*x+5)/((x+1)*(x+2))'),plot('Volume decay','@1*exp(-@2*x)',[-1,8,-1,10],{name:'Time',lo:0,params:[positive('A',5),positive('k',.5)]})];
 case 4:{
  const m=indefinite('x^@1');m.params.push(integer('n',2,-5,5));
  return [m,...['exp(x)','1/x','cos(x)','sin(x)','1/cos(x)^2','cos(x)/sin(x)^2','1/sin(x)^2','tan(x)/cos(x)'].map(indefinite)];
 }
 case 5:case 6:case 7:return [
  ['tan(x)/cos(x)','sin(x)','1/sin(x)^2','-cos(x)'],
  ['1/cos(x)^2','cos(x)/sin(x)^2','1/x','-sin(x)'],
  ['1/sin(x)^2','sin(x)','tan(x)/cos(x)','cos(x)']
 ][n-5].map(indefinite);
 case 11:if(q===7)return fixed('(10*x+11)^12',-1.15,-1,[-1.25,-.95,-.1,2]);break;
 case 13:return ['sin(2*x+1)','4*exp(x+5)','1/sin(3*x)^2','tan(4*x)/cos(4*x)','3*sin(x/2+1)','cos(2*x)/sin(2*x)^2',
  'exp(2*x)-sin(2*x-1)/2','(exp(x)+1)^2','(1+sin(2*x))/cos(2*x)^2','(3-2*cos(x/2))/sin(x/2)^2','exp(3-x)+sin(3-x)+cos(3-x)',
  '1/(2*x+1)','1/(2*x+1)^2','(2*x+1)^2','3/(4*x-1)','3/(1-4*x)^2','3/(1-2*x)^3','5/(3-2*x)','3*sin(2*x+1)+4/(2*x+1)',
  '1/sin(2*x)^2+1/(1+2*x)+1/(1+2*x)^2'].map((f,i)=>{
   const a=[3,8,16].includes(i)?.1:.5;
   const m=fixed(f,a,a+.1,[-1,2,-3,({1:1500,7:14,8:16,9:70,10:20,13:22})[i]||9]);
   m.desc='Integrand '+['1a','1c','1e','1f','1g','1h','2a','2b','2c','2d','2e','3a','3b','3c','3d','3f','3h','3j','4a','4c'][i];
   return m;
  });
 case 16:{
  const m=definite('1/(@0*x+@1)','5','11',integer('Trial a',2,1,9),[4,12,-.05,.2],'ln(41/17)/@0');
  m.params.push(integer('Trial b',1,-25,25));return m;
 }
 case 22:return ['x^2/(x^3+1)','x*exp(x^2+1)'].map(indefinite);
 case 23:return ['4*x^3/(x^4-1)','cos(x)/(sin(x)+2)','cos(x)*exp(sin(x))','cos(x)*(sin(x)-5)^7','x^2*(x^3+5)^7','x/(x^2+5)^3']
  .map((f,i)=>fixed(f,.5,.8,[-1,2,...({3:[-90000,5000],4:[-5000,170000],5:[-.001,.008]})[i]||[-5,8]]));
 case 25:return ['sin(x)*(cos(x)+1)^5','1/(cos(2*x)^2*(tan(2*x)+1))','1/(sin(x)^2*(2+1/tan(x))^3)','x*(x^2+2)^3','5*tan(x)/cos(x)^2']
  .map((f,i)=>fixed(f,.3,.5,[-1,2,-2,[24,8,1,20,10][i]]));
 case 27:return [indefinite('1/tan(x)'),indefinite('tan(x)'),
  ...['tan(x)^@0/cos(x)^2','tan(x)/cos(x)^@0'].map(f=>definite(f,'0','pi/4',integer('n',2,1,8),[-.2,1,-.3,4])),
  ...['x*tan(x)/cos(x)^4','x^2*tan(x)/cos(x)^2'].map(f=>fixed(f,0,pi/4,[-.2,1,-.3,4]))];
 case 29:return ['cos(x)*sqrt(1+sin(x))','6*x*exp(x^2)','x*exp(x)/(1+x)','exp((1-x)/(1+x))'].map(indefinite);
 case 34:return [fixed('x^3*ln(x^2+2)',0,Math.sqrt(2),[-.5,2,-.5,5]),fixed('(x-2)*ln(x)/2',2,4,[1,5,-.5,2])];
 case 49:return [indefinite('asin(x)'),indefinite('ln(2-x)'),fixed('ln(abs(x^2-4))',0,1,[-3,3,-3,2]),
  fixed('abs(ln(abs(x^2-4)))',-1.9,1.9,[-3,3,-.2,3]),...['tan(x)','1/tan(x)','1/cos(x)','1/sin(x)'].map(indefinite)];
 case 63:return fixed('3/sqrt(1+4*x)',0,2,[-.2,3,-.5,4]);
 case 9:return q===4?definite('(3*x-1)/x','@0','2*@0',positive('a',1),[0,7,-1,4],'6+ln(1/2)'):
  definite('exp(x)+exp(-x)','ln(1)','ln(@0)',positive('a',3),[-.5,3,-1,11],'48/7');
 case 10:return fixed('x^(3/2)/8-4/x',1,4,[0,6,-6,3]);
 case 14:return q===6?definite('(2*x-6)^2','3','@0',positive('b',5),[0,8,-2,60],'36'):
  definite('1/(@0*x)','exp(2)','exp(8)',positive('k',10,50),[-5,3100,-.001,.01],'1/4');
 case 15:return definite('1-pi*sin(@0*x)','pi/(4*@0)','pi/(3*@0)',positive('k',.5),[-1,15,-3,2],'pi*(7-6*sqrt(2))');
 case 19:return [fixed('sin(x)^2',pi/4,pi/2,[0,3,-.2,1.5]),indefinite('sin(3*x)*cos(2*x)')];
 case 20:return [fixed('5*sin(x)^2+7*cos(x)^2',0,pi/4,[-1,3,-1,8]),indefinite('cos(x)^4')];
 case 26:return q===4?definite('@0*x^2*exp(x^3)','0','@0',positive('k',1,2.5),[-.1,2.2,-4,9000],'2*(exp(8)-1)/3'):
  definite('4*sin(2*x)*cos(2*x)^4','0','@0',positive('θ',1,3.14),[0,3.2,-2,2],'4/5');
 case 35:return q===5?fixed('8*x/sqrt(4*x+1)',6,20,[0,23,-1,22]):fixed('exp(4*x)/(exp(x)-2)',Math.log(3),Math.log(4),[.6,1.8,-10,200]);
 case 36:return q===7?plot('Derivative of arccos','acos(x)+@1',[-1,1,-5,5],{params:[variable('C',0)],start:.3,extra:['g(x)=-1/sqrt(1-x^2)'],features:['A=(@0,f(@0))','v=Tangent(A,f)']}):
  fixed('sin(x)^3*cos(x)^2',0,pi/3,[0,2,-.1,.3]);
 case 37:return fixed('x^2*sqrt(1-x^2)',.5,Math.sqrt(3)/2,[0,1.1,-.05,.5]);
 case 60:return fixed('1/(x+x^3)',1,2,[0,3,-.1,1]);
 case 64:return fixed('(4*x+3)/((x+2)*(2*x-1))',1,2,[.5,4,-.5,5]);
 case 65:return fixed('exp(0.5*x)+1/x',2,4,[0,5,-1,12]);
 case 66:return fixed('x*sin(x)',0,2*pi,[-.5,7,-6,4]);
 case 67:return fixed('3*cos(x)*sqrt(sin(x)+1)',-pi/2,3*pi/2,[-2,5,-5,5]);
 case 68:return plot('Areas between curves','2*cos(x)+2',[-2,6,-1,7],{extra:['g(x)=-2*cos(x)+4'],features:['a=Integral(f,g,-pi/3,pi/3)','b=Integral(g,f,pi/3,5*pi/3)']});
 }
}
