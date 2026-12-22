// Match the mathematics within this prompt. Page-local question numbers can
// repeat, so a label alone cannot identify an equation or its companion parts.
import {arithmetic} from './worksheet-algebra.js';
import {integer,model,plot,variable} from './year-two-tools.js';

function compare(f,g,bounds=[-8,8,-10,12],opts={}){
 return plot(opts.desc||'Compare both sides',f,bounds,{...opts,extra:['g(x)='+g,...(opts.extra||[])],
  readouts:[['Second value','g(@0)'],['Difference','f(@0)-g(@0)'],...(opts.readouts||[])],
  note:opts.note||'Trace both graphs at the same input. Check where they have the same height.'});
}
function quadratics(t){
 if(t.includes('2w^2-11w+5')&&t.includes('3w^2-2w-8'))return [
  ['2*x^2-11*x+5',[-2,7,-14,12]],['9*x^2-16',[-3,3,-20,22]],['3*x^2-2*x-8',[-4,4,-12,18]]
 ].map(([f,b])=>plot('Factorise and solve',f,b,{name:'w',start:0,note:'Read w on the horizontal axis. Test each proposed factor by comparing its zero with an intercept.'}));
 if(t.includes('(w+1)(w+2)=13'))return compare('(x+1)*(x+2)','13',[-8,5,-5,28],{name:'w'});
 if(t.includes('(x-3)^2+17'))return plot('Minimum of a square plus 17','(x-3)^2+17',[-4,10,-2,40]);
 if(t.includes('x^2+4x-1=6'))return compare('x^2+4*x-1','6',[-7,4,-7,14]);
 if(t.includes('4x^2+x-10=0'))return plot('Quadratic formula','4*x^2+x-10',[-4,4,-14,20]);
 if(t.includes('6w^2+11w+4=0'))return compare('6*x^2+11*x+4','(@1*x+@2)*((6/@1)*x+4/@2)',[-3,1,-3,8],
  {name:'w',start:0,params:[integer('Leading factor',1,1,6),integer('Constant factor',1,1,4)],
   note:'Choose factors of 6 and 4. Compare the cross terms to fit both curves.',readouts:[['Linear coefficient','4*@1/@2+6*@2/@1']]});
 if(t.includes('(2x+3)(x+1)'))return compare('(2*x+3)*(x+1)','2*x^2+7*x+3');
}
function system(a,b,bounds=[-9,9,-9,9],x=1,y=1,features=[],readouts=[]){
 const at=s=>s.replace(/\bx\b/g,'@0').replace(/\by\b/g,'@1').split('=').map(v=>'('+v+')').join('-');
 return model('Simultaneous equations',[variable('Trial x',x,bounds[0],bounds[1],.01),variable('Trial y',y,bounds[2],bounds[3],.01)],
  ['u: '+a,'v: '+b,'P=(@0,@1)'],bounds,
  'Move P to a crossing. Both differences must be zero for a solution. Check for other crossings.',
  [['First difference',at(a)],['Second difference',at(b)],...readouts],features);
}
function inequalities(){
 return [['(x-3)*(x-4)','<',[-2,8,-4,10]],['(x+2)*(x+7)','≥',[-10,2,-8,15]],['x*(x-6)','>',[-3,9,-12,15]]].map(([f,op,b])=>
  plot('Quadratic inequality '+op+' 0',f,b,{name:'w',note:'Read w on the horizontal axis. Compare the sign on each interval, including the status of its endpoints.'}));
}
function simultaneous(t){
 if(t.includes('2x+3y=4')&&t.includes('x=5y-1'))return system('2*x+3*y=4','x=5*y-1');
 if(t.includes('y=-x+7'))return system('y=-x+7','y=2*x-4');
 if(t.includes('3+2x')&&t.includes('7+x'))return compare('3+2*x','7+x',[-1,10,-1,20],{name:'Miles'});
 if(t.includes('y=3x+1')&&t.includes('y=x+5'))return compare('3*x+1','x+5',[-1,8,-1,19],{name:'Miles'});
 if(t.includes('y=k')&&t.includes('y=(x-1)^2'))return compare('(x-1)^2','@1',[-4,6,-4,12],{params:[variable('k',2)]});
 if(t.includes('y^2+x^2=2x+16'))return system('y^2+x^2=2*x+16','y=x+2');
 if(t.includes('y^2-x^2=xy+1'))return system('y^2-x^2=x*y+1','x=2*y+4',[-12,12,-10,10]);
 if(t.includes('y=x+2')&&t.includes('y=x^2'))return system('y=x+2','y=x^2');
 if(t.includes('y=4')&&t.includes('fiveunits'))return system('y=4','x^2+y^2=25');
 if(t.includes('y=5')&&t.includes('x^2+y^2=25'))return system('y=5','x^2+y^2=25');
 if(t.includes('x-y=1'))return system('x^2+y^2=25','x-y=1');
 if(t.includes('2x+y=3'))return system('x^2+y^2=26','2*x+y=3');
 if(t.includes('x^2+2y+7=0'))return system('x^2+2*y+7=0','y=x-5',[-9,9,-12,6]);
 if(t.includes('(w-3)(w-4)<0'))return [...inequalities(),system('y=2*x^2','y=-7*x-3',[-7,4,-4,25])];
 if(t.includes('2y+x=9'))return system('2*y+x=9','y^2-x=10',[-4,25,-9,9]);
 if(t.includes('x+3y=-1'))return system('x+3*y=-1','x^2+y^2=53',[-9,9,-9,9],1,1,
  ['A=Intersect(u,v,1)','B=Intersect(u,v,2)','s=Segment(A,B)'],[['Chord length','Distance(A,B)']]);
 if(t.includes('y=x+1'))return system('y=x+1',t.includes('x^2+y^2=25')?'x^2+y^2=25':'x^2+y^2=5');
}
function slope(f,start=1,bounds=[-6,6,-12,15],opts={}){
 return plot(opts.desc||'Gradient and tangent',f,bounds,{start,...opts,features:['A=(@0,f(@0))','v=Tangent(A,f)',...(opts.features||[])],
  readouts:[['Estimated gradient','(f(@0+0.00001)-f(@0-0.00001))/0.00002'],...(opts.readouts||[])],
  note:opts.note||'Predict the gradient at the selected input. Reveal the tangent and compare it with your derivative.'});
}
function calculus(t){
 if(t.includes('voltage'))return;
 if(t.includes('5t^3-18t^2'))return slope('5*x^3-18*x^2',1,[0,5,-45,90],{name:'Seconds',desc:'Particle displacement',
  features:['g(x)=15*x^2-36*x','h(x)=30*x-36'],readouts:[['Velocity','g(@0)'],['Acceleration','h(@0)']],
  note:'Compare displacement with the velocity and acceleration on reveal. Check whether a maximum velocity exists without a time limit.'});
 if(t.includes('x=108'))return [slope('x^3',108,[0,125,-50000,1600000]),slope('x^3',1,[-9,9,-400,400],{readouts:[['Target gradient','108']]})];
 if(t.includes('y=x^2+4')&&t.includes('g(x)=x^{-1}'))return ['x^2+4','2*x^5','x*(6-x)','1/x+1/x^3'].map(f=>slope(f));
 if(t.includes('y=-x^2+6x+19'))return slope('-x^2+6*x+19',0,[-5,11,-10,35]);
 if(t.includes('y=-x^3+3x^2+24x+3'))return slope('-x^3+3*x^2+24*x+3',0,[-6,9,-45,100]);
 if(t.includes('y=9x+7-1/x'))return slope('9*x+7-1/x',1,[-5,5,-35,45]);
 if(t.includes('4t+t^3'))return slope('4*x+x^3',3,[0,6,-5,150],{name:'Seconds',desc:'Resistance (Ω)'});
 if(t.includes('t^2-24t'))return slope('x^2-24*x',7,[0,25,-155,40],{name:'Hours',desc:'Profit (£ thousands)'});
 if(t.includes('t^2-4t'))return slope('x^2-4*x',1,[0,7,-5,24],{name:'Seconds',readouts:[['Next one-second move','f(@0+1)-f(@0)']]});
 if(t.includes('t^2+3t'))return slope('x^2+3*x',2,[0,5,-5,45],{name:'Seconds',lo:.01,readouts:[['Mean velocity','f(@0)/@0']]});
 if(t.includes('x^2+8x+23'))return slope(t.includes('y=-x^2')?'-x^2+8*x+23':'x^2+8*x+23',0,[-10,10,-20,50]);
 if(t.includes('x^2+3)(2x+4'))return slope('(x^2+3)*(2*x+4)',0,[-4,3,-30,50]);
 if(t.includes('x^3(x^2+4)'))return slope('x^3*(x^2+4)',1,[-3,3,-40,40]);
 if(t.includes('(x^2+1)x'))return slope('(x^2+1)*x',0,[-3,3,-15,15],{readouts:[['Target gradient','4']]});
 if(t.includes('gradient12'))return slope('x^3',1,[-4,4,-20,20],{readouts:[['Target gradient','12']]});
 if(t.includes('y=x^4'))return slope('x^4',2,[-3,3,-2,40]);
 if(t.includes('f(x)=x^5'))return slope('x^5',2,[-3,3,-55,55]);
 if(t.includes('bothsides'))return ['x^2','-x^2','x^3'].map(f=>slope(f,0));
 if(t.includes('x+h')&&t.includes('sevenbrackets'))return slope('(x+@1)^@2',1,[-2,2,-4,8],{params:[variable('h',.1,.001,1,.001),integer('n',7,1,10)],
  extra:['g(x)=x^@2'],readouts:[['Difference divided by h','(f(@0)-g(@0))/@1']]});
 if(t.includes('chords')||t.includes('x+h')||t.includes('derivativeofx^2')){
  const reciprocal=t.includes('1/x');
  return slope(reciprocal?'1/x':'x^2',reciprocal?1:2,[-2,5,-3,12],{params:[variable('h',1,.001,2,.001)],
   extra:['B=(@0,f(@0))','C=(@0+@1,f(@0+@1))','s=Line(B,C)'],readouts:[['Secant gradient','(f(@0+@1)-f(@0))/@1']]});
 }
}

export function linkedAlgebra(code,source,label){
 const handler={'10-41':quadratics,'11-15':simultaneous,'11-23':calculus,'11-36':functions,'11-38':transformations,'11-56':revision,
  '10-48':lines,'10-52':linear,'11-43':proof,'11-47':proof,'11-28':secants,'11-16':other,'10-11':other,'10-33':other,'10-7':other,'11-11':other,'10-21':other}[code];
 if(!handler)return [];
 const t=source.replace(/<svg\b[\s\S]*?<\/svg>/g,'').replace(/[\s$]/g,'');
 const result=handler(t);
 return [result].flat().filter(Boolean).map((m,i,list)=>({...m,label:list.length===1?label:label+' · '+(i+1)}));
}

function composite(f,g,x,self=false){
 const a=self?'f(f(@0))':'f(g(@0))',b=self?'g(g(@0))':'g(f(@0))';
 return model('Order of composition',[variable('Input',x,-10,10,.1)],['f(x)='+f,'g(x)='+g,'u: x=@0','P=(@0,0)'],
  [-10,10,-15,35],'Follow the input through each function. Read compositions from right to left.',
  [['f','f(@0)'],['g','g(@0)'],[self?'ff':'fg',a],[self?'gg':'gf',b]],['A=(@0,f(@0))','B=(@0,g(@0))'],true);
}
function functions(t){
 if(t.includes('x^2+3x+1'))return plot('Substitute three inputs','x^2+3*x+1',[-6,6,-4,34],{
  start:4,extra:['B=(-2,0)','C=(0,0)'],readouts:[['At 4','f(4)'],['At −2','f(-2)'],['At zero','f(0)']]});
 if(t.includes('to3-4x'))return plot('Inputs of g','3-4*x',[-8,6,-15,34],{start:-2,name:'Input a',extra:['v: y=21'],
  readouts:[['g(2a)','f(2*@0)'],['g(a + 2)','f(@0+2)'],['g(a − 2)','f(@0-2)']]});
 if(t.includes('g(x)=3x+2'))return composite('x^2','3*x+2',4);
 if(t.includes('g(x)=5x+8'))return composite('2*x-3','5*x+8',4);
 if(t.includes('to1-3x'))return composite('x^2','1-3*x',4,true);
 if(t.includes('f(x)=x+3'))return composite('x+3','2*x',1);
 if(t.includes('g(x)=x+3'))return composite('2*x','x+3',1);
 if(t.includes('g(x)=5-'))return [composite('10-2*x','5-x/2',1),
  compare('10-2*x','x',[-3,10,-3,14]),compare('5-x/2','3',[-3,10,-3,14])];
 if(t.includes('f(x)=3x^2+k'))return plot('Fit the constant','3*x^2+@1',[-5,18,-10,100],{
  start:-2,params:[integer('Trial k',1,-10,15)],extra:['A=(-2,19)'],readouts:[['At 17','f(17)']]});
 if(t.includes('2x}{x+3}'))return compare('2*x/(x+3)','x+12',[-13,8,-12,18],{features:['h(x)=2*x/(2-x)','v: y=x'],
  note:'Locate the excluded input. Compare with the line and predict the inverse before revealing the reflection.'});
 if(t.includes('x^2+6x+1'))return plot('Minimum and range','x^2+6*x+1',[-9,4,-10,20]);
 if(t.includes('mustbeexcluded'))return ['sqrt(x)','sqrt(x+2)','sqrt(x)+2'].map(f=>plot('Permitted inputs',f,[-4,4,-1,5],
  {lo:-3,hi:2,step:1,extra:['v=Sequence((j,0),j,-3,2)']}));
 if(t.includes('1,2,3,4'))return [[1,4],[-2,2]].map(([a,b])=>plot('Finite domain','x^2',[-3,5,-1,18],
  {lo:a,hi:b,step:1,extra:['v=Sequence((j,j^2),j,'+a+','+b+')']}));
 if(t.includes('Squaretheinputs'))return plot('Restricted domain','If(x>=-2,If(x<3,x^2))',[-3,4,-1,11],{lo:-2,hi:3});
 if(t.includes('3x-6'))return compare('3*x-6','1/(3*x-6)',[-7,8,-8,10],{extra:['v: y=x'],features:['h(x)=(x+6)/3']});
 if(t.includes('3x+5')||t.includes('4x-7'))return plot('Function and inverse',t.includes('3x+5')?'3*x+5':'4*x-7',[-10,10,-10,10],
  {extra:['v: y=x'],features:[t.includes('3x+5')?'g(x)=(x-5)/3':'g(x)=(x+7)/4','A=(@0,f(@0))','B=(f(@0),@0)']});
}
function transformations(t){
 if(t.includes('sin(x+30'))return [compare('sin((x+30)°)','sin(x°)',[-360,360,-2,2],{name:'Angle (°)',start:0,step:1}),
  compare('sin(x°)+1','sin(x°)',[-360,360,-2,3],{name:'Angle (°)',start:0,step:1})];
 if(t.includes('2\\cosx'))return ['2*cos(x°)','cos(x°/2)'].map(f=>compare(f,'cos(x°)',[-360,720,-3,3],{name:'Angle (°)',start:0,step:1}));
 if(t.includes('translate6down'))return ['x^3-6','(x+6)^3','6*x^3'].map(f=>compare('x^3',f,[-10,5,-18,18],{
  note:'Compare the original cubic with the transformed curve. Track a point on each side of the origin.'}));
 if(t.includes('x^{2}+5'))return compare('x^2','x^2+5',[-5,5,-1,20],{start:0});
 if(t.includes('y=2x+k'))return compare('x^2','2*x+@1',[-5,6,-4,14],{params:[variable('k',2)]});
 if(t.includes('-x^{3}+3x-1'))return compare('-x^3+3*x-1',t.includes('=x-2')?'x-2':'1',[-4,4,-6,5]);
 if(t.includes('450'))return model('Rotation about the origin',[integer('Angle (°)',450,0,720)],
  ['O=(0,0)','A=(2,0)','P=(2*cos(@0°),2*sin(@0°))','c=Circle(O,2)','u=Segment(O,P)'],[-3,3,-3,3],
  'Trace P anticlockwise from A. Compare positions one complete turn apart.',[['x','x(P)'],['y','y(P)']]);
 if(t.includes('3-2s'))return compare('sin(x°)','3-2*sin(x°)',[0,360,-2,6],{name:'Angle (°)',start:0,step:1});
 if(t.includes('2\\sinx')&&t.includes('90'))return compare('2*sin(x°)','sin(2*x°)',[0,360,-3,3],{name:'Angle (°)',start:90,step:1});
 if(t.includes('Mirr')||t.includes('reflectionfixes'))return model('Mirror points',[variable('x',2),variable('y',3)],
  ['P=(@0,@1)','A=(@0,-@1)','B=(-@0,@1)'],[-8,8,-8,8],'Move P onto either axis. Which image is fixed?');
 const rows=[['(3,5)',3,5,2,'@0-@2','@1'],['(2,-6)',2,-6,3,'@0-@2','@1'],['(-1,6)',-1,6,-4,'@0-@2','@1'],
  ['f(2x)',6,5,2,'@0/@2','@1'],['2f(x)',6,5,2,'@0','@1*@2']];
 for(const [token,x,y,k,a,b] of rows){
  if(!t.includes(token))continue;
  const stretch=t.includes('(6,5)');
  return model('Transform a point',[variable('Initial x',x),variable('Initial y',y),variable(stretch?'Scale factor':'Inside shift',k,stretch?.1:-6,6)],
   ['A=(@0,@1)'],[-12,13,-14,14],'Compare how the printed transformation affects each coordinate. Predict the image of A before revealing it.',
   [['Image x',a],['Image y',b]],['B=('+a+','+b+')','u=Vector(A,B)']);
 }
}
function revision(t){
 const rows=[['5x-3','5*x-3','x^2+1',-2],['-2x+4','-2*x+4','x^2-3',3],['2x+1','2*x+1','x^2+3',2],['3x+1','3*x+1','x^2+2',1]];
 for(const [token,f,g,x]of rows)if(t.includes('f(x)='+token))return composite(f,g,x);
 for(const [token,f,b]of [['-x^2+10x-22','-x^2+10*x-22',[-2,12,-27,6]],['4x^2+24x+34','4*x^2+24*x+34',[-8,2,-6,45]],
  ['x^2-4x+7','x^2-4*x+7',[-4,8,-2,16]],['x^2+4x+8','x^2+4*x+8',[-8,4,-2,16]]])if(t.includes(token))return slope(f,0,b);
}

function lines(t){
 if(t.includes('plottheline')&&t.includes('frac12x+1'))return model('Complete the table',[integer('Input x',0,-2,4)],
  ['f(x)=x/2+1','v: x=@0','A=(-1,0.5)','B=(2,2)','C=(4,3)'],[-3,5,-2,4],
  'Start from the three filled table entries and move to each missing input.',[['y','f(@0)']],['u=Sequence((j,f(j)),j,-2,4)']);
 if(t.includes('y=2x+4')&&t.includes('2x+6y=12'))return [system('y=2*x+4','y=x/2'),system('2*x+6*y=12','y=3*x-7')];
 if(t.includes('(-1,6)')&&t.includes('(11,0)'))return model('Perpendicular bisector',
  [integer('A horizontal',-1,-4,10),integer('A vertical',6,-4,10),integer('B horizontal',11,1,14),integer('B vertical',0,-4,10)],
  ['A=(@0,@1)','B=(@2,@3)','s=Segment(A,B)'],[-4,15,-4,11],
  'Locate the midpoint. Check equal distances from the ends and compare the gradients.',
  [['Length','Distance(A,B)'],['Midpoint x','x(M)'],['Midpoint y','y(M)'],['Gradient','(@3-@1)/(@2-@0)']],
  ['M=Midpoint(A,B)','u=Line(A,B)','v=PerpendicularBisector(A,B)']);
 if(t.includes('(-1,5)')&&t.includes('(3,13)'))return model('Line through two points',
  [variable('Trial gradient',1),variable('Trial intercept',2)],['A=(-1,5)','B=(3,13)','f(x)=@0*x+@1'],[-5,7,-3,18],
  'Move the trial line through both A and B.',[['Gap at A','f(-1)-5'],['Gap at B','f(3)-13']]);
 if(t.includes('gradient6')&&t.includes('(2,19)'))return plot('Known gradient','6*x+@1',[-4,6,-8,28],
  {start:2,params:[variable('Trial intercept',1)],extra:['A=(2,19)']});
 for(const [token,f,x,y]of [['y=4x-6','4*x-6',2,14],['y=3x-5','3*x-5',2,19],['y=-2x-5','-2*x-5',4,3]]){
  if(!t.includes(token)||!t.includes('('+x+','+y+')'))continue;
  return plot('Lines through a given point',f,[-7,12,-10,30],{start:x,extra:['A=('+x+','+y+')','l: y='+f,'g(x)=@1*(x-'+x+')+'+y],
   params:[variable('Trial gradient',1,-8,8,.05)],features:['p=Line(A,l)',...(y===14?['w=PerpendicularLine(A,l)']:[])],
   note:'Turn the trial line about A. Compare its slope with the given line and check the requested relationships.'});
 }
 if(t.includes('3x+y=6'))return system('y=-3*x','3*x+y=6');
 if(t.includes('frac14x+5'))return system('y=x/4+5','y=-4*x');
 if(t.includes('2y=6x-8'))return system('2*y=6*x-8','y=3*x+1');
}
function linear(t){
 if(t.includes('y=3x-4')&&t.includes('x-y=10'))return system('y=3*x-4','x-y=10',[-10,6,-18,4]);
 if(t.includes('m+d+14=91')){
  const m=system('x=y+8','x+y+14=91',[0,80,0,80],35,25);
  m.params[0][0]='Mavis now';m.params[1][0]='Dave now';
  m.note='Compare the age difference today with the sum of their ages seven years from now.';return m;
 }
 if(t.includes('y=3x-12'))return system('y=3*x-12','y=8-2*x',[-5,10,-12,12]);
 if(t.includes('y=3x+6'))return system('y=3*x+6','y=x+12',[-5,10,-4,24]);
 if(t.includes('y=x+1')&&t.includes('y=-x+3'))return system('y=x+1','y=-x+3');
 if(t.includes('y=x')&&t.includes('y=4-x'))return system('y=x','y=4-x');
 if(t.includes('(2,5)')&&t.includes('y=2x+1'))return system('y=2*x+1','y=8-x',[-9,9,-9,9],2,5);
}
function integerTest(f,divisors,bounds){
 return plot('Test integer inputs',f,bounds,{name:'n',step:1,start:1,
  extra:['v=Sequence((j,f(j)),j,-10,10)'],readouts:divisors.map(n=>['Remainder modulo '+n,'f(@0)-'+n+'*floor(f(@0)/'+n+')']),
  note:'Only the integer positions are relevant. Test positive and negative inputs, then explain the pattern algebraically.'});
}
function proof(t){
 if(t.includes('n^2+6n+17'))return integerTest('x^2+6*x+17',[2,4,8],[-10,10,0,130]);
 if(t.includes('n^3-n'))return integerTest('x^3-x',[6],[-8,8,-150,150]);
 for(const [token,f,n]of [['(n+12)^2','(x+12)^2-(x+4)^2',8],['(n+7)^2','(x+7)^2-(x+3)^2',4],
  ['(n+5)^2-(n-4)^2','(x+5)^2-(x-4)^2',9],['(n+5)^2-(n+2)^2','(x+5)^2-(x+2)^2',3]]){
  if(t.includes(token))return integerTest(f,[n],[-10,10,-180,300]);
 }
}
function other(t){
 if(t.includes('15}}{\\sqrt5}'))return ['√15/√5','√18','√3*5*√6','3*√2+√18-√2','(√2)^5'].map(arithmetic);
 if(t.includes('2.666666'))return [
  model('Recurring decimal',[integer('Decimal places',3,1,10)],['A=(2+Sum(Sequence(6/10^j,j,1,@0)),0)'],[2.58,2.72,-.04,.04],
   'Add a repeated digit at each step. Compare the number and ten times the number.',
   [['Value so far','x(A)'],['Ten times the value','10*x(A)'],['Difference','9*x(A)']]),arithmetic('√6')];
 if(t.includes('4x<x+12'))return plot('Double inequality','4*x',[-6,8,-30,65],{
  extra:['g(x)=x+12','h(x)=7*x+21'],readouts:[['Middle','g(@0)'],['Right','h(@0)']],
  note:'Seek inputs where the middle graph lies strictly above the first and at or below the third. Check integer positions.'});
 if(t.includes('10w-22<33'))return compare('10*x-22','33',[-2,10,-40,80],{name:'w',note:'Check where the line lies below 33. Count positive integer inputs satisfying this condition.'});
 if(t.includes('1-2x<9x+34'))return [compare('-3*x','18',[-10,6,-20,35],{note:'Compare −3x with 18, including equality.'}),
  compare('1-2*x','9*x+34',[-8,3,-20,45],{note:'Count negative integer inputs where the first graph lies strictly below the second.'})];

 if(t.includes('481-9z^2'))return [compare('x^2+3*x','10',[-8,5,-5,22],{name:'w'}),
  compare('(x+5)*(x-3)','-16',[-8,6,-22,25],{name:'w'}),compare('(x+5)*(x-3)','4*x',[-8,8,-25,38],{name:'w'}),
  compare('(x+3)*(x-3)','481-9*x^2',[-10,10,-35,520],{name:'z'})];
 if(t.includes('z-w=2g^2'))return [compare('7*x+4','-8',[-5,3,-18,18],{name:'t'}),
  compare('2*x^2','@1-@2',[-5,5,-4,25],{name:'g',params:[variable('z',4.5),variable('w',-8)]})];
 if(t.includes('40N')&&t.includes('44Pa'))return plot('Pressure and area','@1/x',[0,5,0,90],{name:'Area (m²)',start:2.5,lo:.01,
  params:[integer('Force (N)',40,1,100),integer('Target pressure (Pa)',44,1,100)],extra:['v: y=@2'],readouts:[['Area at target (m²)','@1/@2']]});
 if(t.includes('x+y\\ge0')&&t.includes('2y+4x<5'))return model('Three inequality boundaries',
  [variable('Trial x',1,-6,6),variable('Trial y',1,-6,6)],
  ['u: x+y=0','v: y=3*x','w: 2*y+4*x=5','P=(@0,@1)'],[-6,6,-6,6],
  'Check each inequality at P. Decide which boundary is included before revealing the common region.',
  [['x + y','@0+@1'],['y − 3x','@1-3*@0'],['2y + 4x','2*@1+4*@0']],['s: (x+y>=0)&&(y<3*x)&&(2*y+4*x<5)']);
}

function secants(t){
 if(t.includes('sizeofanglem')&&t.includes('sizeofanglen'))return model('Angles on the same chord',
  [integer('Given angle (°)',40,10,70),integer('Position of M (°)',200,150,230)],
  ['O=(0,0)','c=Circle(O,4)','P=(4,0)','T=Rotate(P,2*@0°,O)','M=Rotate(P,@1°,O)','G=Rotate(P,242°,O)',
   'u=Segment(M,T)','v=Segment(M,P)','w=Segment(G,T)','s=Segment(G,P)','d=Segment(P,T)','l: x=4','a=Angle(P,G,T)'],
  [-5,6,-5,5],'Compare the angle at M and the angle between PT and the upward tangent at P. Move M along the same segment.',
  [['m (°)','acos((Distance(M,P)^2+Distance(M,T)^2-Distance(P,T)^2)/(2*Distance(M,P)*Distance(M,T)))*180/pi'],
   ['n (°)','acos(y(T)/Distance(P,T))*180/pi']],['b=Angle(P,M,T)','h=Angle((4,2),P,T)']);
 if(t.includes('p^{2}+14p-480=0'))return [
  model('Two external secants',[variable('Trial p (cm)',12,5,24,.1),integer('Upper chord (cm)',14,5,25),
   integer('Lower external length (cm)',15,5,25),integer('Lower chord (cm)',17,5,25)],
   ['P=(0,0)','A=(@0*cos(170°),@0*sin(170°))','B=((@0+@1)*cos(170°),(@0+@1)*sin(170°))',
    'C=(@2*cos(240°),@2*sin(240°))','D=((@2+@3)*cos(240°),(@2+@3)*sin(240°))',
    'u=Segment(P,B)','v=Segment(P,D)','O=Intersect(PerpendicularBisector(A,B),PerpendicularBisector(C,D))','c=Circle(O,A)'],
   [-46,4,-34,10],'The upper pair lies on the circle. Adjust p so both lower marks also lie on it. Compare external length times whole length on the two secants.',
   [['Upper product','@0*(@0+@1)'],['Lower product','@2*(@2+@3)']]),
  plot('Quadratic for p','x^2+14*x-480',[-36,24,-610,310],{name:'p (cm)',start:12,note:'Test both intercepts against the fact that p is a length.'})];
}
