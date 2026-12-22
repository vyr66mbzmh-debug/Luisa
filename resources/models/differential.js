import {graph,knob} from './dynamics-tools.js';

const adjustable=(name,value=1,r=6)=>knob(name,value,r,-r,.01);
const positive=(name,value=1,max=6)=>knob(name,value,max,.05,.01);
const C=value=>adjustable('Constant C',value);
const slope='(f(@0+0.00001)-f(@0-0.00001))/0.00002';
const tangent='tangent=Line(P,(@0+1,f(@0)+'+slope+'))';
function curve(desc,law,range,params=[],x0=0,note='',extras=[],measures=[],features=[tangent],variable='x'){
 const [a,b,l,h]=range;
 return graph(desc,[knob(variable,x0,b,a,(b-a)/800),...params],[a-.04*(b-a),b+.04*(b-a),l,h],
  ['f(x)='+law,'P=(@0,f(@0))',...extras],
  [['Value','f(@0)'],['Estimated gradient',slope],...measures],
  note||'Change the parameter and compare the resulting curves. Reveal the tangent at the marked point.',features);
}
function first(n){
 const family=(...args)=>curve('First-order family',...args);
 const interval=[-3,3,-6,6];
 switch(n){
 case 2:return [
  curve('Excess temperature','@1*exp(-@2*x)',[0,8,-1,7],[positive('Initial excess',4),positive('Rate',.5)]),
  curve('Population','@2/(1+(@2/@1-1)*exp(-@3*x))',[0,10,-1,10],[positive('Initial population'),positive('Limit',6,10),positive('Rate',.5)]),
  curve('Economic growth','@1*exp(@2*x)',[0,8,-1,25],[positive('Initial output'),positive('Rate',.4)])];
 case 3:return graph('Separation of variables',[adjustable('Trial value of f',1),adjustable('Trial value of g',2)],[-6,6,-8,8],
  ['f(x)=@0*x','P=(@1,f(@1))'],[['Product','@0*@1'],['After division','f(@1)/@1']],
  'The axes show the value of g and the resulting derivative. Check what happens when g is zero.');
 case 4:return [family('2*x+@1',interval,[C(1)]),
  graph('Circular solution branches',[positive('Radius',2,5),adjustable('x',1,5)],[-6,6,-6,6],
   ['f(x)=sqrt(@0^2-x^2)','g(x)=-f(x)','x=@1'],[['Upper gradient','-@1/f(@1)'],['Lower gradient','-@1/g(@1)']],
   'Compare the two branches away from y = 0.')];
 case 5:return [family('@1*exp(x^2/2)-1',interval,[C(1)]),family('@1/x',interval,[C(2)],1)];
 case 6:return family('(@1-cos(x))/x^3',[-4,4,-5,5],[C(1)],1,'Use either side of x = 0 separately.');
 case 8:return family('@1*exp(4*x)-exp(x)/3',[-2,1,-5,9],[C(1)]);
 case 9:return family('@2/@1+@3*exp(-@1*x)',[-2,4,-6,7],[positive('Trial constant P'),adjustable('Trial constant Q',2),adjustable('C',1)],0,
  'Explore the constant-coefficient case of the integrating factor identity.');
 case 10:return family('cos(x)^2*(sin(x)+@1)',[-5,5,-4,4],[C(1)]);
 case 11:return family('(4*ln(x)-1)/(16*x)+@1/x^5',[.15,6,-2,3],[C(1)],1);
 case 12:return family('(x+@1)*exp(-x^2)',[-4,4,-4,4],[C(1)]);
 case 13:return family('(exp(x)*(x-1)+@1)/x^2',[.15,3,-2,10],[C(0)],1,'Fit the curve to the point (1, 1).',['A=(1,1)']);
 case 14:return family('@1*x-1/(3*x^2)',[.15,4,-4,8],[C(1)],1,'Fit the curve to the point (1, 1).',['A=(1,1)']);
 case 15:case 16:return family('(x^2+1)^2/3+@1/(x^2+1)',[-2.5,2.5,-4,12],[C(1)],1,
  n===15?'Compare the curves on each side of x = 0.':'Fit the curve to the given condition.',n===16?['A=(1,1)']:[]);
 case 17:case 18:return family('1+@1*cos(x)/(1+sin(x))',[-1.56,1.56,-4,8],[C(.5)],0,
  'Use the interval between −π/2 and π/2.',n===18?['A=(0,2)']:[]);
 case 19:return family('2*cosh(x^2/2+@1)',[-2.5,2.5,-10,10],[knob('C',1,4)],0,
  'The other branch is shown where its hyperbolic argument is non-negative. Both constant solutions are marked.',
  ['g(x)=If(x^2/2<=@1,-2*cosh(@1-x^2/2))','y=2','y=-2']);
 case 20:return family('@1*exp(sinh(x))',[-2,2,-1,12],[C(1)],0,'Match the specified initial value.',['A=(0,exp(1))']);
 case 21:case 22:return family('sinh(x+@1)',interval,[C(0)],0,'Compare the shifts of the solution.',n===22?['g(x)=sinh(x+@1-1)','h(x)=sinh(x+@1+1)']:[]);
 case 23:case 24:return family('sin(x)+@1*cos(x)',[-2,7,-5,5],[C(1)],n===24?Math.PI:0,
  'Check the common points by varying the constant.',n===24?['A=(pi,3)','B=(pi/2,1)','D=(3*pi/2,-1)']:[]);
 case 25:return family('@3*exp(-@2*x/@1)',[-3,3,-2,8],[adjustable('a',2),adjustable('b',1),adjustable('C',2)],0,'Use a non-zero leading coefficient.');
 }
}
// Solve a y″ + b y′ + c y = F. Subtract a particular integral p(x)
// and match the remaining initial values with the two homogeneous modes.
// Real exponentials are kept separate to avoid cancellation in decaying modes.
function modes(a,b,c,u,v){
 const r=-b/(2*a),d=b*b-4*a*c;
 const z='(('+v+')-('+r+')*('+u+'))';
 if(d===0)return 'exp(('+r+')*x)*(('+u+')+'+z+'*x)';
 const w=Math.sqrt(Math.abs(d))/(2*a);
 if(d<0)return 'exp(('+r+')*x)*(('+u+')*cos('+w+'*x)+'+z+'*sin('+w+'*x)/'+w+')';
 return '((('+u+')+'+z+'/'+w+')*exp(('+(r+w)+')*x)+(('+u+')-'+z+'/'+w+')*exp(('+(r-w)+')*x))/2';
}
function second(a,b,c,p='0',p0=0,p1=0,initial=null,options={}){
 const [u,v]=initial||[1,.5],known=initial?'':'Trial ';
 const r=-b/(2*a),d=b*b-4*a*c;
 const roots=r+Math.sqrt(Math.max(0,d))/(2*a);
 const end=options.end??(roots>0?Math.min(6,3.6/roots):6),height=options.height??(roots>0?14:5);
 const law=modes(a,b,c,'@1-('+p0+')','@2-('+p1+')')+'+('+p+')';
 const params=[adjustable(known+'initial value',u,Math.max(6,2*Math.abs(u))),adjustable(known+'initial slope',v,Math.max(8,2*Math.abs(v))),...(options.params||[])];
 const note=options.note||'Compare solution curves as you vary the initial value and slope. Reveal the tangent at the marker.';
 return curve('Second-order solution',law,[0,end,-height,height],params,options.start||0,note,options.extras||[],
  [['Auxiliary discriminant',String(d)]],[tangent],options.variable||'x');
}
function damping(k){
 // The three expressions meet continuously at k = ±3.
 const w='sqrt(abs(9-@1^2))',v='(@3+@1*@2)';
 const osc='@2*cos('+w+'*x)+'+v+'*sin('+w+'*x)/'+w;
 const real='@2*cosh('+w+'*x)+'+v+'*sinh('+w+'*x)/'+w;
 return curve('Damping regimes','exp(-@1*x)*If(@1^2<9,'+osc+',If(@1^2>9,'+real+',@2+'+v+'*x))',
  [0,5,-3,3],[knob('k',k,5,-5,.05),adjustable('Trial initial displacement',1),adjustable('Trial initial velocity',0)],0,
  'Test k on either side of −3 and 3. Compare the damping and the roots.',[],[['Discriminant','4*@1^2-36']],[tangent],'Time');
}
function equations(n){
 if(n<=25)return first(n);
 const standard=(p,p0,p1)=>second(1,-5,6,p,p0,p1);
 switch(n){
 case 26:return damping(1);
 case 27:return curve('Auxiliary equation','@1*x^2+@2*x+@3',[-6,6,-8,12],
  [adjustable('a',1),adjustable('b',2),adjustable('c',-3)],0,'Compare the roots of the auxiliary equation. Keep a non-zero.',
  [],[['Discriminant','@2^2-4*@1*@3']]);
 case 28:return second(2,5,3);
 case 29:return second(1,-6,9);
 case 30:return second(1,0,16);
 case 31:return second(1,-6,34);
 case 32:return [[6,8],[0,-1],[-2,1],[0,4],[10,25],[-12,45],[0,10],[2,5]].map(([b,c])=>second(1,b,c));
 case 33:case 34:return damping(n===33?3:2);
 case 35:return graph('Linear differential operator',
  [positive('a'),adjustable('b',2),adjustable('c',3),adjustable('Trial value',1),adjustable('Trial slope',1),adjustable('Trial forcing',3)],
  [-8,8,-6,10],['f(x)=@0*x+@1*@4+@2*@3','y=@5'],
  [['Homogeneous second derivative','-(@1*@4+@2*@3)/@0'],['Forced second derivative','(@5-@1*@4-@2*@3)/@0']],
  'Hold the value and first derivative fixed. The horizontal axis represents the second derivative. Compare zero forcing with the chosen forcing.');
 case 42:return curve('Trial trigonometric integral','@1*cos(@3*x)+@2*sin(@3*x)',[-6,6,-7,7],
  [adjustable('Cosine coefficient',2),adjustable('Sine coefficient',1),positive('Frequency')]);
 case 36:return standard('1/2',.5,0);
 case 37:return standard('x/3+5/18','5/18','1/3');
 case 38:return standard('x^2/2+5*x/6+19/36','19/36','5/6');
 case 39:return [standard('exp(x)/2',.5,.5),standard('(5*cos(3*x)-sin(3*x))/6','5/6',-.5)];
 case 40:return standard('-x*exp(2*x)',0,-1);
 case 41:return second(1,-2,0,'-3*x/2',0,-1.5);
 case 43:case 56:return second(1,0,25,'0.3*x*sin(5*x)',0,0,n===56?[0,5]:null,{end:Math.PI,height:2.5});
 case 44:return second(1,5,6,'(3*cos(x)+sin(x))/10',.3,.1,null,{variable:'Time'});
 case 45:case 46:return second(1,-5,4,'x^2/4-x/8+7/32','7/32',-.125);
 case 47:case 48:return second(1,-6,0,'-x^3/9+x^2/36-17*x/108',0,'-17/108');
 case 49:return second(1,4,0,'2*x^3-1.5*x^2+0.75*x',0,.75,null,{end:2,height:15});
 case 50:case 51:case 52:return second(1,-2,1,'x^2*exp(x)/2',0,0,null,{end:2,height:24});
 case 53:case 54:return second(1,4,3,'@3*x/3+5/3-4*@3/9','5/3-4*@3/9','@3/3',null,
  {params:[adjustable('k',n===54?6:1,10)],variable:'Time',height:16});
 case 55:return second(1,0,-1,'x*exp(x)',0,1,[0,0],{end:2});
 case 57:case 58:return second(1,5,6,'exp(x)',1,1,n===58?[1,0]:null,{end:2,height:9});
 case 59:case 60:return second(1,2,0,'1.5*exp(2*x)',1.5,3,n===60?[2,6]:null,{end:1.25,height:24});
 case 61:return second(1,-1,-42,'-1/3','-1/3',0,[0,1/6]);
 case 62:case 63:return second(1,0,9,'2*sin(x)',0,2,n===63?[1,8]:null);
 case 64:case 65:return second(4,4,5,'sin(x)',0,1,n===65?[0,0]:null);
 case 66:return second(1,-3,2,'x',0,1,null,{variable:'Time'});
 case 67:return curve('Two boundary values','x+@1*exp(x)+(@2-1-@1*exp(1))*(exp(2*x)-exp(x))/(exp(2)-exp(1))',
  [0,2,-6,6],[adjustable('Value at zero',1),adjustable('Value at one',2)],0,
  'The curve must pass through both marked points. Compare its initial gradient as either value changes.',
  ['A=(0,@1)','B=(1,@2)'],[],[tangent],'Time');
 case 68:return second(1,0,-9,'-sin(x)',0,-1,[2,-1],{variable:'Time'});
 case 69:case 70:case 71:return second(1,-4,4,'x^3*exp(2*x)/2',0,0,n===71?[0,1]:null,{end:1,variable:'Time'});
 case 72:return second(25,0,36,'.5',.5,0,[1,.6],{variable:'Time',end:12,height:2});
 case 73:case 74:return second(1,-2,2,'x^2+2*x+1',1,2,n===74?[1,3]:null,{variable:'Time'});
 case 75:case 76:return second(1,-3,2,'3*x*exp(2*x)',0,3,n===76?[0,0]:null,{end:1.1,height:20});
 case 77:return second(1,0,9,'-x*cos(3*x)/6',0,'-1/6',[0,0],{height:1.5});
 case 78:case 79:return second(1,5,6,'exp(-x)',1,-1,[0,2],{end:5,height:.6,variable:'Time'});
 }
}
export function differentialModels(slide,label,source){
 if(!slide.id.startsWith('core-pure-2-')||!source.trim())return [];
 const n=Number(slide.sourceSlide),c=Number(slide.chapter);
 const value=c===7?equations(n):c===8?applied(n,source):null;
 if(!value)return [];
 const list=[value].flat();
 return list.map((m,i)=>({...m,label:list.length===1?label:label+' · '+(i+1)}));
}

function motion(law,end,height,params=[],start=0,note='',measures=[],extras=[]){
 return curve('Motion against time',law,[0,end,-height,height],params,start,note||'Move the time marker and compare the value and gradient.',extras,measures,[tangent],'Time');
}
function harmonic(omega2,x,v,t0=0){
 const w=Math.sqrt(omega2),height=1.45*Math.hypot(x,v/w);
 const law='@1*cos('+w+'*(x-'+t0+'))+@2*sin('+w+'*(x-'+t0+'))/'+w;
 return motion(law,Math.max(4*Math.PI/w,t0),height,
  [adjustable('Position at t = '+t0,x,Math.max(1,2*x)),adjustable('Velocity at t = '+t0,v,Math.max(4,2*v))],t0,
  'The curve shows displacement. Check velocity from its gradient and acceleration from the equation.',
  [['Acceleration','-'+omega2+'*f(@0)'],['Period','2*pi/'+w],['Amplitude','sqrt(@1^2+@2^2/'+omega2+')']]);
}
// For z′ = Mz + h each component satisfies the scalar equation formed
// from the trace and determinant. The constant forcing shifts equilibrium.
function coupled(a,b,c,d,p,q,x,y,end,lo,hi,names,trial=false){
 const det=a*d-b*c;
 const xeq=(b*q-d*p)/det,yeq=(c*p-a*q)/det;
 const dx='('+a+')*@1+('+b+')*@2+('+p+')',dy='('+c+')*@1+('+d+')*@2+('+q+')';
 const laws=[modes(1,-(a+d),det,'@1-('+xeq+')',dx)+'+('+xeq+')',modes(1,-(a+d),det,'@2-('+yeq+')',dy)+'+('+yeq+')'];
 const label=trial?'Trial initial ':'Initial ',max=Math.max(10,2*x,2*y);
 return graph('Coupled rates',[knob('Time',0,end),knob(label+'x',x,max),knob(label+'y',y,max)],
  [-.03*end,end*1.05,lo,hi],['f(x)='+laws[0],'g(x)='+laws[1],'P=(@0,f(@0))','Q=(@0,g(@0))'],
  [[names[0],'f(@0)'],[names[1],'g(@0)'],['Rate of x',dx.replaceAll('@1','f(@0)').replaceAll('@2','g(@0)')],
   ['Rate of y',dy.replaceAll('@1','f(@0)').replaceAll('@2','g(@0)')]],
  'P tracks '+names[0]+' and Q tracks '+names[1]+'. Compare the two rates at the same time.');
}
function applied(n,s){
 const k=positive('Trial k'),u=positive('Trial speed U',2);
 switch(n){
 case 3:return [motion('3-6/(x+2)',8,4,[],6,'The curve shows velocity.',[['Displacement','3*@0-6*ln((@0+2)/2)']]),
  motion('@1*x^3-x^2',4,18,[adjustable('Trial c',1)],2,'Use the initial condition at two seconds.',[],['A=(2,0)'])];
 case 4:return curve('Mass in the tank','@1*(1000+10*x)*(1-(100/(100+x))^4)',[0,10,-100,1700],
  [positive('Inflow concentration',4,8)],6,'Time is in hours. The volume increases by ten litres each hour.',[],
  [['Volume','1000+10*@0'],['Rate','40*@1-3*f(@0)/(100+@0)']],[tangent],'Hours');
 case 5:case 6:return motion('(@1+0.5)*exp(x^2)-0.5',n===5?2.1:4,n===5?115:15000000,
  [adjustable('Initial velocity',1)],n===5?2:4,'Compare the predicted velocity with plausible speeds.');
 case 7:case 8:return motion('9.8*((x+4)-4^5/(x+4)^4)/5',n===7?7:60,n===7?23:135,[],5,
  'The velocity starts at zero. Compare the long-term gradient with free fall.');
 case 9:case 10:return curve('Oxygen in the tank','@1*(500+30*x)*(1-(50/(50+3*x))^(5/3))',[0,12,-2,33],
  [knob('Oxygen fraction',.05,.1,0,.001)],4,'The vertical axis measures cubic centimetres. Time is in hours.',[],
  [['Total volume','500+30*@0'],['Oxygen rate','50*@1-2*f(@0)/(50+3*@0)']],[tangent],'Hours');
 case 12:return motion('@1*sin(@2*x+@3)',14,6,[positive('Amplitude',2),positive('Angular frequency'),adjustable('Phase',0,Math.PI)],0,
  'Vary the phase and check the relation between speed and displacement.',[['Squared velocity','(@1*@2*cos(@2*@0+@3))^2'],['From displacement','@2^2*(@1^2-f(@0)^2)']]);
 case 13:return s.includes('-25')?harmonic(25,.4,0):harmonic(4,1,4);
 case 14:case 15:return harmonic(9,2,3);
 case 16:return harmonic(16,5,2);
 case 17:return curve('Acceleration and displacement','-@1*x',[-3,3,-16,16],[positive('Trial k',3,8)],1,
  'Match the measured acceleration at displacement one.',['A=(1,-5)']);
 case 18:return harmonic(5,5,6);
 case 19:case 20:return harmonic(7/2,6,1);
 case 21:case 22:return harmonic(2.25,1.3,0,2);
 case 23:case 24:return harmonic(200,.3,0);
 case 25:return harmonic(100/.64,1,0);
 case 26:return harmonic(320,8,0);
 case 27:case 28:return harmonic(250/3,15,0);
 case 29:return damping(1);
 case 31:return second(1,8,16,'0',0,0,[1.5,4],{height:2.5,end:2,variable:'Time'});
 case 32:return [motion('@2*(5*exp(-@1*x)-exp(-5*@1*x))/4',6,4,[k,positive('Initial displacement',2)]),
  motion('@2*exp(-@1*x)*(cos(@1*x)+sin(@1*x))',10,4,[[...k],positive('Initial displacement',2)])];
 case 34:return motion('2*@2*(1-(1+@1*x)*exp(-@1*x))/@1',7,7,[k,u]);
 case 35:return second(1,2,6,'0',0,0,[1,0],{height:1.4,variable:'Time'});
 case 36:return motion('@2*x*exp(-2*@1*x)',4,1,[k,u]);
 case 37:case 38:return second(1,1,3,'0',0,0,[1,2],{start:2,height:2.5,variable:'Time'});
 case 39:return motion('@1*((cos(x)-cos(3*x))/8+sin(3*x)/15)',8,1,[adjustable('k',2)]);
 case 40:return motion('@2*(5-9*exp(-2*@1*x)+4*exp(-3*@1*x))/(6*@1)',4,3,[k,u],0,
  'Initially the extension is zero and the moving end starts at speed U while the particle is at rest.');
 case 41:case 42:return second(2,3,1,'30*sin(x)-10*cos(x)',-10,30,[0,0],{start:5,height:55,end:10,variable:'Time'});
 case 43:case 44:return coupled(.3,.1,-.1,.5,0,0,5,20,10,-80,2200,['bears','fish']);
 case 45:return coupled(-1/7,4/9,3/70,-4/9,5,0,0,0,60,-4,60,['barrel A','barrel B'],true);
 case 46:case 47:case 48:return coupled(.2,.2,-.5,.4,0,0,3,111,7,-200,660,['foxes','meerkats']);
 case 49:case 50:return coupled(-3,2,-2,1,0,0,1,2,8,-.2,2.6,['chemical X','chemical Y']);
 case 51:return coupled(0,-4,4,0,0,0,4,5,4,-8,8,['horizontal displacement','vertical displacement']);
 case 52:case 53:return coupled(-.03,.01,.01,-.03,50,0,0,0,230,-100,2200,['blood','organs'],true);
 case 54:case 55:return coupled(-2,1,4,1,1,2,0,0,2,-5,170,['roots','soil'],true);
 }
}
