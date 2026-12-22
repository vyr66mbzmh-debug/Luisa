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
 case 33:if(q===6)return model('Two known geometric terms',[variable('Trial first term',2,-5,5),variable('Trial ratio',1,-4,4)],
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
 case 57:if(q===9)return sequence('Geometric tail','200*(1/4)^j',2.1,{n:22,first:20,max:34,factor:1e10,
  note:'The vertical scale is multiplied by 10¹⁰ so the tiny terms are visible. Start at index 20.',
  metrics:[['Scaled partial sum','10^10*Sum(Sequence(200*(1/4)^j,j,20,@0))']]});break;
 case 58:return [sequence('Direct formula','2*j^2+3',80),sequence('Double and add four','(@1+4)*2^(j-1)-4',135,{params:[parameter('Initial term',3)],note:'Double a term and add four. Compare the sequence with a different initial value.'})];
 case 62:return sequence('Reciprocals of previous sums','If(j<1,1,1/2^(j-1))',1.2,{first:0,n:6,max:30,note:'Begin at index zero. Each denominator after the first is the sum of all preceding denominators.'});
 case 63:return [arithmetic(7,3,5,70),sequence('Repeated squaring','(1/2)^(2^(j-1))',.6,{max:10}),sequence('Quarter turn recurrence','sin(90*j°)',1.2,{first:0,lo:-1.2,note:'The plotted index n corresponds to u at position n + 1. Look for the shortest repeating block.'})];
 }
}
