// Match the mathematics within this prompt. Page-local question numbers can
// repeat, so a label alone cannot identify an equation or its companion parts.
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
 const handler={'10-41':quadratics,'11-15':simultaneous,'11-23':calculus}[code];
 if(!handler)return [];
 const t=source.replace(/<svg\b[\s\S]*?<\/svg>/g,'').replace(/[\s$]/g,'');
 const result=handler(t);
 return [result].flat().filter(Boolean).map((m,i,list)=>({...m,label:list.length===1?label:label+' ('+'abcdefghijk'[i]+')'}));
}
