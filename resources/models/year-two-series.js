import {model,plot,integer,variable} from './year-two-tools.js';

function sequence(desc,term,top=40,options={}){
 const {n=5,max=20,lo=0,first=1,params=[],target,extra=[],factor=1,note,metrics=[]}=options;
 const law=j=>term.replace(/\bj\b/g,j),sum='Sum(Sequence('+law('j')+',j,'+first+',@0))';
 const commands=['u=Sequence((j,'+factor+'*('+term+')),j,'+first+',@0)','v: x=@0',...extra];
 if(target!==undefined)commands.push('w: y='+target);
 return model(desc,[integer('Last index',n,first,max),...params],commands,[first-1,max+1,lo-.06*(top-lo),top*1.1],
  note||'Trace the terms in index order. Compare the final term with the partial sum.',
  [['Final term',law('@0')],['Partial sum',sum],...metrics],[],true);
}
function geometric(a,r,top,options){
 return sequence('Geometric progression','('+a+')*('+r+')^(j-1)',top,options);
}
function partial(a,r,top,n=5,max=24,target){
 return sequence('Geometric series',a+'*('+r+')^(j-1)',top,{n,max,
  extra:target?['w: y='+target]:[],note:'Trace the terms. Compare the sum of the first n terms with the final term.'+(target?' The horizontal line marks the target sum.':'')});
}
const parameter=(k='p',x=1)=>variable(k,x,-5,5,.05);
function ratios(){
 return [geometric(1,2,36,{n:6}),geometric(27,'2/3',30),geometric(10,.5,12),geometric(5,-1,6,{lo:-6}),
  geometric('@1','-2*@1',10,{n:3,lo:-10,params:[parameter('x')]}),geometric(1,'@1',20,{n:4,lo:-20,params:[parameter('p',2)]}),
  geometric(4,-.25,5,{lo:-2,n:4})];
}
function convergence(){
 return [geometric(1,2,40),sequence('Alternating integers','(-1)^(j-1)*j',20,{lo:-20}),
  geometric(1,.5,1.1),sequence('Harmonic series','1/j',1.1),sequence('Reciprocal squares','1/j^2',1.1)];
}
function sums(){
 return [geometric(1,.5,1.1),geometric(27,'-1/3',30,{lo:-12}),geometric('@1','@1',1.1,{lo:-1.1,params:[variable('p',.5,-.95,.95,.05)]}),
  geometric('@1','1/@1',5,{lo:-5,params:[parameter('p',2)],note:'Use a non-zero p. Compare terms as the index increases and decide when the series converges.'})];
}
function subset(list,q){
 return q?list[q-1]:list;
}
function arithmetic(a,d,n,top,options={}){
 return sequence('Arithmetic progression',a+'+(j-1)*('+d+')',top,{n,max:Math.max(30,n),...options});
}
function conditions(u,v,metrics=[]){
 return model('First term and difference',[variable('Trial a',1,-30,30,.05),variable('Trial d',1,-20,20,.05)],
  ['u: '+u,'v: '+v,'P=(@0,@1)'],[-10,20,-10,10],
  'Each condition gives a line with first term on the horizontal axis and difference on the vertical axis. Move P to test a pair.',metrics);
}
export function series(n,q){
 switch(n){
 case 12:return [arithmetic(2,3,4,45,{max:15}),
  ...['exp(x)','sqrt(1+x)'].map((f,i)=>plot('Compare partial expansions',f,[-1,1,-1,3],{start:.2,features:[i?'g(x)=1+x/2-x^2/8+x^3/16':'g(x)=1+x+x^2/2+x^3/6']})),
  sequence('Harmonic partial sums','1/j',1.2,{n:3})];
 case 59:return model('Quadratic recurrence',[variable('Trial k',1,-3,3,.01)],['f(x)=x^2-@0*x','A=(1,1)','B=(2,f(1))','C=(3,f(f(1)))','u: y=1'],
  [0,5,-3,5],'Test which choices make the third term equal to the first. Check whether the two-term block then repeats.',
  [['Term 2','y(B)'],['Term 3','y(C)'],['50 pairs if repeating','50*(1+y(B))']]);
 case 60:return sequence('Linear recurrence','If(abs(@1-1)<0.5,1+5*(j-1),@1^(j-1)+5*(@1^(j-1)-1)/(@1-1))',60,{n:3,max:6,params:[integer('Trial a',2,-12,12)],lo:-20,extra:['A=(3,41)']});
 case 6:return [sequence('Linear term an + b','@1*j+@2',25,{n:8,max:12,lo:-5,params:[parameter('a'),parameter('b')],
  extra:['A=(3,5)','B=(8,20)'],note:'Fit both observations by changing the coefficient and the constant.'}),
  model('Equal gaps',[variable('Trial x',2,-2,10,.01)],['A=(1,-8)','B=(2,@0^2)','C=(3,17*@0)','s=Line(A,C)'],[0,4,-40,170],
   'Move x until B is the midpoint of AC. Check for a second value.',[['First gap','@0^2+8'],['Second gap','17*@0-@0^2']],[],true)];
 case 7:return arithmetic('@1','@2+1',14,140,{max:14,params:[integer('A (minutes)',30,14,60),variable('d',2,1,6)],
  extra:['w=Sequence((j,@1-13+(j-1)*(2*@2-1)),j,1,@0)'],note:'Compare Xin and Yi over the same training days. Look for the same running time on day 14.',
  metrics:[['Yi on last day','@1-13+(@0-1)*(2*@2-1)'],['Xin on last day','@1+(@0-1)*(@2+1)']]});
 case 10:return arithmetic('@1^2','@1',5,70,{max:10,params:[variable('Trial k',2,.001,8,.001)],extra:['A=(5,41)']});
 case 14:return arithmetic('@1','@2',8,45,{max:18,lo:-15,params:[parameter('First term',3),parameter('Difference',2)],
  extra:['w=Sequence((j,@1+(@0-j)*@2),j,1,@0)'],metrics:[['Pair sum','2*@1+(@0-1)*@2']],
  note:'Compare the terms forwards and backwards. What is the total of each pair at the same index?'});
 case 16:return arithmetic('@1','2*@2',10,40000,{max:10,lo:10000,params:[variable('P (£)',20000,10000,30000,50),variable('T (£)',500,0,1000,10)],
  extra:['w=Sequence((j,@1+1800+(j-1)*@2),j,1,@0)','A=(10,29850)'],
  note:'Compare the total pay after ten years, then match the last salary under scheme 2 with A.',
  metrics:[['Scheme 2 total','@0*(@1+1800+(@0-1)*@2/2)'],['Scheme 2 last salary','@1+1800+(@0-1)*@2']]});
 case 20:return q===8?model('First 2n natural numbers',[integer('n',4,1,20)],['u=Sequence((j,j),j,1,2*@0)'],[0,42,0,42],
  'Compare the sum with the printed formula as n changes.',[['Sum','Sum(Sequence(j,j,1,2*@0))'],['Comparison','@0*(2*@0+1)']]):
  sequence('First n odd numbers','2*j-1',41,{metrics:[['n squared','@0^2']]});
 case 22:return sequence('Terms ending at 303','j*@1+2*j-1',320,{n:5,max:50,params:[integer('Trial k',10,1,40)],target:303,metrics:[['Sum minus 2568','@0*(@1+(@0-1)*(@1+2)/2+1)-2568']]});
 case 24:return series(23,2);
 case 31:return [geometric('@1','@2',100,{n:5,max:20,extra:['A=(3,20)','B=(5,80)'],params:[variable('a',4,.1,15),variable('r',1.5,.1,4)]}),
  model('Terms 2 to 4',[variable('Trial x',3,-5,12,.01)],['A=(2,@0)','B=(3,@0+6)','C=(4,5*@0-6)'],[1,5,-20,55],
   'Look for equal ratios. Then check the sign of the common ratio.',[['First ratio','(@0+6)/@0'],['Second ratio','(5*@0-6)/(@0+6)'],['Trial first term','@0^2/(@0+6)']],[],true)];
 case 32:return model('Three geometric terms',[variable('Trial x',2,-9,9,.001)],['A=(1,3)','B=(2,@0)','C=(3,9)','D=(4,81/@0)'],[0,5,-22,22],
  'Match both ratios, considering both signs. D continues the second ratio.',[['First ratio','@0/3'],['Second ratio','9/@0'],['Trial fourth term','81/@0']],[],true);
 case 34:return geometric('8-@1','2*@1/(8-@1)',50,{n:3,max:20,params:[variable('Trial x',3,.01,10,.01)],extra:['A=(3,@1^2)'],
  note:'Fit the third term to A using the ratio of the first two terms. Compare later terms with 4096.',metrics:[['Term minus 4096','(8-@1)*(2*@1/(8-@1))^(@0-1)-4096']]});
 case 42:return [partial(25,'3/5',65,5,22,61),model('Pairs of powers of two',[integer('Pairs n',3,1,10)],
  ['u=Sequence((2*j-1,2^(j-1)),j,1,@0)','v=Sequence((2*j,2^(1-j)),j,1,@0)'],[0,21,-2,35],
  'Each pair has a power of two and its reciprocal. Compare the sum with each proposed expression.',
  [['Sum','Sum(Sequence(2^(j-1)+2^(1-j),j,1,@0))']],[],true)];
 case 46:return [geometric('@1','@2',8,{n:7,max:25,lo:-3,params:[variable('a',3,.1,10),variable('r',.8,-.99,.99,.01)],
  extra:['A=(4,1.08)','B=(7,0.23328)'],metrics:[['Term 4','@1*@2^3'],['Term 7','@1*@2^6'],['Limiting sum','@1/(1-@2)']]}),
  geometric('@1','@2',25,{n:4,lo:-15,params:[variable('a',10,1,30),variable('r',.7,-.99,.99,.01)],metrics:[['S₄ minus 15','@1*(1-@2^4)/(1-@2)-15'],['Limit minus 16','@1/(1-@2)-16']]})];
 case 49:return geometric('@1',q===4?'2/3':'-1/3',32,{lo:-12,params:[variable('Trial a',5,0,30,.001)],
  metrics:[['Limit minus target',q===4?'@1/(1-2/3)-60':'@1/(1+1/3)-10']]});
 case 61:
  if(q===3)return series(62);
  if(q===2)return model('Divisibility recurrence',[integer('n',6,1,6000)],['f(x)=2*floor(x/2)+3*floor(x/3)-floor(x/6)','A=(@0,f(@0))'],
   [0,6100,0,11800],'Count the multiples of 2 and 3, accounting for the overlap at each multiple of 6.',
   [['F(n)','f(@0)'],['Latest change','f(@0)-f(@0-1)']],[],true);
  return [sequence('Alternating factors','@1*@2^floor(j/2)*@3^floor((j-1)/2)',25,{n:6,params:[parameter('k',3),parameter('p',2),parameter('q',.5)],lo:-20}),
   sequence('Integer parts','6*(4/3)^floor(j/2)*(3/5)^floor((j-1)/2)',10,{n:6,max:70})];
 case 69:return snowflake();
 case 9:if(q===8)return model('Three consecutive terms',[variable('Trial p',2,-5,10,.05)],
  ['A=(1,5*@0)','B=(2,20)','C=(3,3*@0)','u=Line(A,C)'],[0,4,-2,55],
  'Adjust p until the two successive changes are equal.',[['First gap','20-5*@0'],['Second gap','3*@0-20'],['Trial term 20','5*@0+19*(20-5*@0)']],[],true);break;
 case 15:{
  const list=[arithmetic(2,3,30,95),arithmetic(100,-2,30,105),arithmetic('@1','@1',30,65,{params:[parameter()],lo:-30}),
   arithmetic(4,5,5,165,{max:35,metrics:[['Sum minus 2000','@0*(8+5*(@0-1))/2-2000']]})];
  return q===3?list.slice(2):subset(list,q);
 }
 case 19:if(q===6)return conditions('x+(x+y)+(x+2*y)=12','x+19*y=-32',[['Trial sum','3*@0+3*@1'],['Term 20','@0+19*@1']]);break;
 case 23:
  if(!q)return sequence('Sum the digits','floor(j/10)+j-10*floor(j/10)',19,{n:10,max:99,note:'The height is the sum of the tens and units digits. Extend to 99 and compare blocks of ten.'});
  if(q===2){
   const m=conditions('@2*(2*x+(@2-1)*y)/2=@3','@3*(2*x+(@3-1)*y)/2=@2',[['Sum to p + q','(@2+@3)*(2*@0+(@2+@3-1)*@1)/2']]);
   m.params.push(integer('p',3),integer('q',5));m.note+=' Use distinct p and q.';return m;
  }
  if(q===3)return sequence('Lower bound at n = 1','1^(j^2)+j',105,{max:100,n:4,note:'Test the smallest permitted n. Extend the partial sum one term at a time. How does increasing n affect each term?'});
  break;
 case 25:return subset([arithmetic(2,3,5,25),geometric(3,2,50)],q);
 case 26:return subset(ratios(),q);
 case 27:return subset([geometric(3,2,1600,{n:10}),geometric(40,-.5,44,{n:10,lo:-23})],q);
 case 29:return model('Equate consecutive ratios',[variable('Trial x',3,.1,15,.1)],['A=(1,3)','B=(2,@0)','C=(3,@0+6)'],[0,4,0,22],
  'Try x in the positive sequence 3, x, x + 6. Test both ratios before extending to the tenth term.',
  [['First ratio','@0/3'],['Second ratio','(@0+6)/@0'],['Trial term 10','3*(@0/3)^9']],[],true);
 case 30:return geometric(3,2,1800000,{n:4,max:24,target:1000000,note:'Start with 3, 6, 12, 24. Compare the term heights with one million.'});
 case 33:if(q===5)return sequence("Powers of five","2*5^j",6500,{n:5,max:8});
  if(q===6)return model('Two known geometric terms',[variable('Trial first term',2,-5,5),variable('Trial ratio',1,-4,4)],
  ['A=(3,4)','B=(6,32)','u=Sequence((j,@0*@1^(j-1)),j,1,6)'],[0,7,-5,40],
  'Fit the third and sixth terms simultaneously.',[['Term 3','@0*@1^2'],['Term 6','@0*@1^5']],[],true);break;
 case 35:return q===9?geometric(200,'@1',220,{n:6,params:[variable('Trial p',.5,.001,1.5,.001)],extra:['A=(6,40)'],metrics:[['Logarithmic check','(5*ln(@1)+ln(5))/ln(10)']]}):
  geometric(9,4,650000,{n:3,max:11,target:383616});
 case 36:return [arithmetic('@1','@2',5,25,{params:[parameter('a'),parameter('d',2)]}),
  geometric('@1','@2',45,{params:[parameter('a'),parameter('r',2)],metrics:[['Sum multiplied by r','@2*Sum(Sequence(@1*@2^(j-1),j,1,@0))']]})];
 case 37:return subset([partial(3,2,1600,10),partial(4,.5,5,10)],q);
 case 38:return partial(1,2,2200000,4,24,2000000);
 case 40:return q===4?plot('Sum of three terms','8+8*x+8*x^2',[-4,4,-2,80],{name:'Trial r',extra:['v: y=30.5']}):partial(3,2,1800000,4,23,1500000);
 case 43:return q===3?convergence().slice(2,4):subset(convergence(),q);
 case 45:return subset(sums(),q);
 case 50:return geometric(.23,.01,.25,{n:2,max:8,note:'Each two-digit block begins two places later. Watch how the partial sums approach the recurring decimal.'});
 case 51:return q===1?geometric('sin(@1)','sin(@1)',1.1,{params:[variable('x (rad)',.5,0,6.28,.01)],lo:-1.1,max:80,
  metrics:[['Sum minus 2','Sum(Sequence(sin(@1)^j,j,1,@0))-2']],note:'Check convergence before comparing the sum with 2. Explore one full turn.'}):
  q===2?geometric('1/6','(5/6)^2',.2,{max:50,note:'Each point gives the chance of the first player winning on that turn. Check how the probability accumulates.'}):
   sequence('Weighted geometric terms','j/2^(j-1)',1.1,{max:50});
 case 56:return q===6?sequence('Even integers','2*j',42,{metrics:[['n + n²','@0+@0^2']]}):
  sequence('Even and odd terms','2*j',42,{extra:['w=Sequence((j,2*j-1),j,1,@0)'],metrics:[['Difference of sums','Sum(Sequence(2*j,j,1,@0))-Sum(Sequence(2*j-1,j,1,@0))']]});
 case 57:if(q===10)return sequence("Terms of the sum","8+3*j",72,{metrics:[["Sum minus 377","@0*(16+3*(@0+1))/2-377"]]});
  if(q===9)return sequence('Geometric tail','200*(1/4)^j',2.1,{n:22,first:20,max:34,factor:1e10,
  note:'The vertical scale is multiplied by 10¹⁰ so the tiny terms are visible. Start at index 20.',
  metrics:[['Scaled partial sum','10^10*Sum(Sequence(200*(1/4)^j,j,20,@0))']]});break;
 case 58:return [sequence('Direct formula','2*j^2+3',80),sequence('Double and add four','(@1+4)*2^(j-1)-4',135,{params:[parameter('Initial term',3)],note:'Double a term and add four. Compare the sequence with a different initial value.'})];
 case 62:return sequence('Reciprocals of previous sums','If(j<1,1,1/2^(j-1))',1.2,{first:0,n:6,max:30,note:'Begin at index zero. Each denominator after the first is the sum of all preceding denominators.'});
 case 63:return [arithmetic(7,3,5,70),sequence('Repeated squaring','(1/2)^(2^(j-1))',.6,{max:10}),sequence('Quarter turn recurrence','sin(90*j°)',1.2,{first:0,lo:-1.2,note:'The plotted index n corresponds to u at position n + 1. Look for the shortest repeating block.'})];
 }
}

// Each new square contributes three exposed sides. The unused portions of
// its parent edge remain on the boundary but are never subdivided again.
function snowflake(){
 const commands=[],features=[];
 function edge([x,y],[X,Y],stage){
  const u=(X-x)/3,v=(Y-y)/3;
  const a=[x+u,y+v],b=[x+u+v,y+v-u],c=[x+2*u+v,y+2*v-u],d=[x+2*u,y+2*v];
  square([a,b,c,d],stage);
 }
 function square(points,stage){
  const coords=points.map(([x,y])=>'(@0*('+x+'/27),@0*('+y+'/27))');
  (stage===4?features:commands).push('Polygon('+coords.join(',')+')');
  if(stage<4)for(let j=0;j<(stage===1?4:3);j++)edge(points[j],points[(j+1)%4],stage+1);
 }
 square([[0,0],[27,0],[27,27],[0,27]],1);
 const m=model('Square snowflake',[variable('Side a',1,.2,1.4,.05)],commands,[-.9,2.2,-.9,2.2],
  'The first three stages are superimposed. Identify the exposed sides of the newest squares. Reveal stage four to test your prediction.',
  [['First perimeter','4*@0'],['Second perimeter','4*@0+4*2*@0/3'],['Third perimeter','4*@0+4*2*@0/3+12*2*@0/9']],features);
 m.axes=false;return m;
}
