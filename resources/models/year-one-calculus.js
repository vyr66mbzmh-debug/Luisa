import {plot,build,knob} from './year-one-tools.js';
const slide=(desc,expr,field='x',x=1,bounds=[-6,6,-10,10],min=-6,max=6)=>plot(desc,expr,[knob(field,x,min,max)],bounds,[],['l=Tangent(P,f)']);
function log(b,y){
 return plot('Base '+(b===Math.E?'e':b)+' · target '+y,'@1^x',[knob('Exponent',0),knob('Base',b,.1,12,.01)],[-6,7,-2,Math.max(3,1.4*y)],['l: y='+y],['p=Text(ln('+y+')/ln(@1),(1,1))']);
}
export function rates(c,n,q,t){
 if(c===12){
  if(n===11||n===13)return plot('Difference quotient','@2*x^2',[knob('x',1),knob('h',1,-2,2,.01),knob('a',1)],[-4,4,-4,10],['Q=(@0+@1,f(@0+@1))','s=Line(P,Q)'],['l=Tangent(P,f)']);
  if(n===27)return plot('Differentiation and degree','(48*(2*x-1)^2*(1-x)^5-80*(2*x-1)^3*(1-x)^4+20*(2*x-1)^4*(1-x)^3)+(8*(2*x+1)^3*(3*x^2-2)^2+12*x*(2*x+1)^4*(3*x^2-2))',[knob('x',0)],[-2,2,-400,400]);
  if(n===41&&q===4)return plot('Increasing on the interval','x^2+@1*x',[knob('x',0,-1,1),knob('p',0)],[-3,3,-4,5],['a: x=-1','b: x=1'],['l=Tangent(P,f)']);
  if(n===50||n===51)return ['x^3','x^2','-x^2'].map(f=>slide('Local gradient',f));
  if(n===70)return [slide('A4 volume','x*(21-2*x)*(29.7-2*x)','Cut h',1,[0,11,0,1300],0,10.5),slide('Enclosure area','x*(50-x-pi*x/2)/2+pi*x^2/8','Diameter',1,[0,20,0,210],0,19.4)];
  if(n===71)return slide('Constant inflow','20*x','Seconds',1,[0,10,0,210],0,10);
  if(n===75)return slide('Closed cylinder','300*pi*x-pi*x^3','Radius',4,[0,18,0,6900],.1,17.3);
  if(n===76)return slide('Rectangular base and semicircle','40*x-2*x^2-pi*x^2/2','Radius',2,[0,9,0,125],0,7.7);
 }
 if(c===13){
  if(n===7&&q===5)return plot('Given derivative','3*x^(-2)+6*sqrt(x)+x-4',[knob('x',1,.1,7)],[-1,8,-2,26],[],['a=Integral(f,1,@0)']);
  if(n===14&&q===14)return plot('Compare with the given primitive','@1/(2*x^2)+@1*@2',[knob('x',1),knob('p',1),knob('q',1)],[-5,5,-20,20],['g(x)=2/x+10*x'],['h(x)=-2/x^2+10']);
  if(n===21)return plot('Area between 1 and 5','2*@0*x+7',[knob('P',1)],[-1,6,-15,95],[],['a=Integral(f,1,5)','l: y=4*@0^2']);
  if(n===22)return plot('Area between 1 and 4','6*sqrt(x)-@0',[knob('A',1)],[-1,6,-10,20],[],['a=Integral(f,1,4)','l: y=@0^2']);
  if(n===24)return plot('Variable upper limit','1/sqrt(x)',[knob('k',2,1,10,.01)],[-1,11,-1,4],[],['a=Integral(f,1,@0)']);
  if(n===27||n===28)return plot('Small change in radius',n===27?'pi*x^2':'4*pi*x^3/3',[knob('Radius',1,0,5),knob('Change',.5,.01,2,.01)],[0,5,0,n===27?90:550],['Q=(@0+@1,f(@0+@1))','s=Line(P,Q)'],['l=Tangent(P,f)']);
  if(n===32)return build('Integrals over adjacent intervals',[knob('First integral',0),knob('Second integral',0)],['a: 3*x+2*y=7','b: x+2*y=1','P=(@0,@1)'],[-5,5,-5,5],['Q=Intersect(a,b)'],[['Sum','x(Q)+y(Q)']],true);
 }
 if(c===14){
  if(n===16)return plot('Compound £1','(1+1/x)^x',[knob('Instalments',1,1,10000,1)],[0,30,1.9,2.8]);
  if(n===23)return [...[[5,25],[3,81],[4,1],[2,32],[4,4],[2,.5],[3,1/27],[2,1/16],[4,-1],[10,1000]].map(v=>log(...v)),plot('Variable base','ln(x^3)/ln(x)',[knob('Base',2,.1,10)])];
  if(n===24)return [[3,7],[5,.3],[Math.E,10],[Math.E,Math.E],[10,100]].map(v=>log(...v));
  if(n===25)return log(2,50);
  if(n===28||n===30)return plot('Logarithm laws',n===28?'ln(x*@1)/ln(@2)':'ln(x+@1)/ln(@2)',[knob('u',2,.1,10),knob('v',3,.1,10),knob('Base',2,1.1,10)],[0,10,-3,7],['g(x)=(ln(x)+ln(@1))/ln(@2)']);
  if(n===29)return [[3,6*7],[2,15/3],[5,3**2*2**3],[10,3/(.5**4)]].map(v=>log(...v)).concat(['x^2*@1*@2^3','x/@1^3','x*sqrt(@1)/@2','x/@3^4'].map(expr=>plot('Logarithm of '+expr,'ln('+expr+')/ln(@3)',[knob('x',2,.1,10),knob('y',3,.1,10),knob('z',4,.1,10),knob('a',2,1.1,10)])));
  if(n===31)return plot('Logarithmic equation','(ln(4)+2*ln(x))/ln(10)',[knob('x',1,.1,12)],[0,12,-2,4],['g: y=2']);
  if(n===46)return plot('Doubling every two years','2^(x/2)',[knob('Years',2,0,16)],[0,16,0,275]);
  if(n===47)return plot('Amplitude scale','ln(10*x)/ln(10)',[knob('Amplitude',1,.01,100)],[-1,20,-3,4],['g(x)=ln(x)/ln(10)']);
  if(n===49)return plot('Power-law model','@1*x^@2',[knob('x',1,.1,10),knob('a',1,.1,10),knob('n',2)],[-1,10,-10,60],['g(x)=ln(@1)+@2*x']);
 }
}
