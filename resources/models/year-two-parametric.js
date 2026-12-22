import {model,plot,variable} from './year-two-tools.js';

const pi=Math.PI,half=pi/2,full=pi*2;
export function track(x,y,a,b,bounds,opts={}){
 const {desc='Parametric curve',params=[],extra=[],features=[],scale=false,readouts=[],name='t',note}=opts;
 const marker=expr=>expr.replace(/\bt\b/g,'@0');
 const commands=['c=Curve('+x+','+y+',t,'+a+','+b+')','P=('+marker(x)+','+marker(y)+')',...extra];
 return model(desc,[variable(name,opts.start??a,a,b,(b-a)/1200),...params],commands,bounds,
  note||'Follow P as the parameter increases. Use both coordinates to check the Cartesian equation and its domain. The window shows a finite part of any unbounded curve.',
  [['x','x(P)'],['y','y(P)'],...readouts],features,scale);
}
const trial=(k,n=1)=>variable('Trial '+k,n,-8,8,.05);
const meet=()=>track('t^2','4*t',-4,4,[-4,16,-14,14],{extra:['l: x+y+4=0']});
function starter(q){
 if(q===1)return ['4*x-@1*x','3*x^2','2-4*ln(x)','1+2*exp(-3*x)'].map((f,i)=>plot('Make t the subject',f,[-4,5,-7,17],{
  name:'t',params:i?[]:[trial('k')],lo:i===2?.01:-4,note:'Read the output vertically. Reverse the process to recover t and check for multiple possibilities.'}));
 if(q===2)return ['4+3*sin(x)^2','sin(2*x)','cos(x)/sin(x)','2*cos(x)+cos(2*x)'].map(f=>plot('Use cosine',f,[-7,7,-5,9]));
 if(q===3)return [['ln(x+1)',.01,10,'0'],['2*sin(x)',.01,3.14,'0'],['x^2+4*x-2',-3.99,.99,'-4'],['1/(2*x+5)',-1.99,8,'-2']].map(([f,l,r,lower])=>
  plot('Restricted domain','If(x>'+lower+','
   +(r===3.14?'If(x<pi,'+f+')':r===.99?'If(x<1,'+f+')':f)+')',[l-1,r+1,-7,6],{start:l,lo:l,hi:r}));
 if(q===4)return model('Circle and line',[variable('Trial x')],['A=(0,4)','c=Circle(A,5)','u: 2*y-x-10=0','P=(@0,(@0+10)/2)'],
  [-8,8,-3,11],'Follow the point along the line. When is its distance from the centre equal to the radius?',[['Distance','Distance(P,A)']]);
}
export function parametric(n,q){
 switch(n){
 case 2:return starter(q);
 case 3:return [
  track('2*cos(t)+1','3*sin(t)',0,full,[-4,6,-4,4]),track('2*t','5/t',-5,5,[-12,12,-12,12],{note:'Trace the two branches separately. The curve is undefined at zero.'}),
  meet(),track('@1*cos(@2)*t','@1*sin(@2)*t',0,5,[-4,24,-4,24],{params:[variable('Speed',4,1,6),variable('Angle (rad)',.5,0,1.57,.01)]})];
 case 4:return [plot('Cartesian relation','sqrt(x^2-5)',[-6,6,-6,6],{start:3,extra:['g(x)=-sqrt(x^2-5)']}),
  track('sin(t)','t^2',-4,4,[-2,2,-1,17],{scale:true})];
 case 6:return track('ln(t+3)','1/(t+5)',-1.999,10,[-.3,3,-.1,.4],{scale:true});
 case 7:return q===1?track('ln(t+2)','1/(t+1)',-.99,10,[-.2,3,-1,8],{scale:true}):track('ln(t)','t^2-2',.01,4,[-5,2,-3,15],{scale:true});
 case 8:return track('3*sqrt(t)','t^3-2*t',0,2,[-1,5,-2,5]);
 case 9:return track('t^3-t','4-t^2',-3,3,[-8,8,-2,5]);
 case 12:return track('8*cos(t)','1/(4*cos(t)^2)',-half+.005,half-.005,[-1,9,-1,10],{note:'Approach the two ends separately. The secant expression is undefined at the printed endpoints.'});
 case 13:return track('3/tan(2*t)^2','3*sin(2*t)^2',.005,pi/4,[-1,16,-.5,4],{scale:true});
 case 14:return track('sin(t)/3','sin(3*t)',.0001,half-.0001,[-.03,.4,-1.2,1.2],{scale:true});
 case 15:return track('tan(t)^2+5','5*sin(t)',.0001,half-.005,[4,25,-1,6],{scale:true});
 case 16:return track('tan(t)','3*sin(t-pi)',.0001,half-.005,[-1,10,-4,1]);
 case 19:return track('2*t','t^2',-1,5,[-4,12,-2,27]);
 case 20:return [track('1-t','t^2-4',-5,5,[-5,7,-5,15]),track('2*t^2','1/t',-3,3,[-1,12,-5,5]),
  track('2*cos(t)+sin(t)','cos(t)-2*sin(t)',0,full,[-3,3,-3,3],{name:'θ'})];
 case 21:return track('t^2','t^3',-3,3,[-2,11,-30,30],{scale:true});
 case 22:return track('3-t','t^2-2',-2,3,[-1,6,-3,8]);
 case 23:return track('9*cos(t)-2','9*sin(t)+1',-pi/6,half,[-4,10,-5,11],{readouts:[['Arc so far','9*(@0+pi/6)']]});
 case 24:return track('@1*t^2+t','@1*(t^3+8)',-4,4,[-8,10,-12,12],{params:[trial('a')],extra:['A=(-4,0)'],note:'Use a non-zero a. Fit the marked point, then check both crossings of the vertical axis.'});
 case 25:return [meet(),track('cos(t)+sin(t)','(t-pi/6)^2',-half+.001,4*pi/3-.001,[-2,2,-1,15],{scale:true,extra:['u: y=pi^2']})];
 case 26:return track('1-t/2','2^t-1',-4,4,[-2,4,-2,8]);
 case 27:return track('4*@1*t^2','@1*(2*t-1)',-2,2,[-1,11,-9,9],{params:[trial('a')],extra:['A=(4,0)']});
 case 28:return track('@1*(2*t-3)','@1*(1-t^2)',-2,3,[-10,10,-10,8],{params:[trial('b')],extra:['A=(0,-5)']});
 case 29:return track('3*t+2','1-t',-3,3,[-8,12,-6,6],{extra:['u: x+y=2']});
 case 30:return track('6*cos(t)','4*sin(2*t)+2',-half+.0001,half-.0001,[-1,7,-3,7],{extra:['u: y=4']});
 case 31:return track('2*t','4*t*(t-1)',-2,3,[-5,7,-8,12],{extra:['u: y=2*x-5']});
 case 32:return track('sin(t)','cos(2*t)+1',0,full,[-2,2,-1,3],{params:[trial('k')],extra:['u: y=@1']});
 case 34:return track('8*cos(20*t)','12*sin(10*t-pi/3)',0,1.2,[-10,10,-14,14],{desc:'Skater',name:'Minutes',note:'Follow the path from the starting position. Check where the same point occurs at different times.'});
 case 35:return track('0.9*t','-3.2*t',0,95,[-8,97,-310,15],{name:'Seconds',desc:'River crossing',extra:['u: x=75'],note:'Read eastwards distance horizontally and northwards distance vertically. The line marks the opposite bank. The scale differs on the two axes.',scale:true});
 case 36:return track('80*t','-9.1*t+3000',0,330,[-1000,28000,-200,3250],{name:'Minutes',desc:'Plane descent',scale:true,
  extra:['A=(80*329,3000-9.1*329)'],note:'A marks the printed upper bound, 329 minutes. The last part extends the descent to test when the height reaches zero.'});
 case 37:return track('10*sqrt(3)*t','-4.9*t^2+10*t',0,10/4.9,[-1,37,-1,7],{name:'Seconds',desc:'Flight of the ball',extra:['u: y=1.5','v: y=2.5'],scale:true,
  note:'Follow the ball on its descent and compare its height with the two horizontal lines.'});
 case 38:return track('2*t','-4.9*t^2+10*t',0,10/4.9,[-1,5,-1,6],{name:'Seconds',desc:'Dolphin jump'});
 case 39:return track('12*sin(t)','12-12*cos(t)',0,8,[-16,16,-2,26],{name:'Minutes',desc:'Ferris wheel',note:'Watch for the highest point and the first return to the ground. Use the distance travelled to check the average speed.'});
 case 40:return track('t-4*sin(t)','1-2*cos(t)',-half,half,[-3,3,-2,2],{desc:'Bowl cross-section',extra:['u: y=1'],note:'Compare the rim endpoints and the lowest point as you follow the cross-section.'});
 case 41:return model('Implicit curve',[variable('Trial x',1,-5,5,.01),variable('Trial y',1,-5,5,.01)],
  ['c: sin(sin(x)+cos(y))=cos(sin(x*y)+cos(x))','P=(@0,@1)'],[-5,5,-5,5],
  'Compare both sides at P. Where do they agree?',[['Left side','sin(sin(@0)+cos(@1))'],['Right side','cos(sin(@0*@1)+cos(@0))']]);
 }
}
