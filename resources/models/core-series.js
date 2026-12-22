import {graph,knob,model,sym} from './dynamics-tools.js';
const integer=(name='n',v=5,max=15,min=1,step=1)=>knob(name,v,max,min,step);
const coefficient=name=>integer(name,1,10,-10);
function summation(f,start,end,p,range,extra=[],note=''){
 const sum='Sum(Sequence('+f+',k,'+start+','+end+'))';
 return graph('Terms in the sum',p,range,['terms=Sequence((k,'+f+'),k,'+start+','+end+')'],[['Sum',sum],...extra],
  note||'Each point represents a term. Check the first and last indices as the upper limit moves.');
}
function sums(n){
 const p=[integer()];
 if(n===7)return summation('k','@0','3*@0',p,[0,47,-1,47],[['Claimed expression','2*@0*(2*@0+1)']]);
 if(n===11)return summation('k',1,'@0',[integer('k',6,20)],[0,21,-1,21],[['Half of the full sum','Sum(Sequence(k,k,1,20))/2']]);
 if(n===12)return [1,'@0+1'].map(start=>summation('k',start,'2*@0-1',[integer('n',6,12,2)],[0,25,-1,25],
  start===1?[]:[['Claimed expression','3*@0*(@0-1)/2']]));
 if(n===13)return summation('k','@0-1','2*@0',p,[-1,31,-1,31],[['Claimed expression','(@0+2)*(3*@0-1)/2']]);
 if(n===14)return summation('4*k-5',1,'@0',[integer('k',25,60)],[0,62,-5,245],[['Claimed expression','2*@0^2-3*@0'],['Excess over 4850','2*@0^2-3*@0-4850']]);
 if(n===15||n===18)return summation('@1*k+@2',1,'@0',[integer('n',6,10),coefficient('a'),coefficient('b')],[0,11,-115,115],
  n===15?[['Target sum','@0*(7*@0+1)/2']]:[['Sum to 4 minus 36','10*@1+4*@2-36'],['Sum to 6 minus 78','21*@1+6*@2-78']],'Vary the trial coefficients and test the constraints.');
 if(n===31)return summation('(-1)^(k+1)*k^2',1,'@0',[integer('Even n',8,16,2,2)],[0,17,-270,270]);
}
function symmetric(n,label,source){
 if(n===21)return model('A conjugate pair and a real root',[knob('Real part',1,4,-4),knob('Imaginary part',2,4,-4),knob('Real root',3,4,-4)],sym(5),
  ['A=(@0,@1)','B=(@0,-@1)','C=(@2,0)'],[['Sum','2*@0+@2'],['Pair sum','@0^2+@1^2+2*@0*@2'],['Product','(@0^2+@1^2)*@2']],
  'The imaginary parts cancel. Set the imaginary part to zero for coincident real roots.',[],true);
 if(n===30)return graph('Shift each cubic root',[knob('Shift',3,5,-5)],[-5,5,-70,100],
  ['f(x)=x^3+3*x^2-5*x+4','P=(@0,f(@0))'],[['Shifted product','f(@0)']],
  'The coefficients come from the sum, pair sum and product of the roots.');
 if(n<29||n>36||(n>=31&&n<=35&&!source.includes('Notation')&&!(n===32&&label==='Question 12')))return;
 const count=n===29?2:n<34?3:4,p=['α','β','γ','δ'].slice(0,count).map((l,i)=>knob(l,i-2,3,-3,.1));
 const roots=p.map((_,i)=>'@'+i),terms=Array.from({length:count},()=>[]);
 for(let mask=1;mask<2**count;mask++){
  const factors=roots.filter((r,i)=>mask&(1<<i));
  terms[factors.length-1].push(factors.join('*'));
 }
 const read=terms.map((set,i)=>['S'+(i+1),set.join('+')]);
 if(n===29||n===36)read.push(['Sum of squares',roots.map(x=>x+'^2').join('+')],['From S1 and S2','('+read[0][1]+')^2-2*('+read[1][1]+')']);
 if(n===29)read.push(['Sum of reciprocals','1/@0+1/@1']);
 if(n===32&&label==='Question 12')read.push(['Sum of cubes','@0^3+@1^3+@2^3'],['From symmetric sums','('+read[0][1]+')^3-3*('+read[0][1]+')*('+read[1][1]+')+3*@0*@1*@2']);
 return graph('Symmetric sums of trial real roots',p,[-4,4,-15,15],
  ['f(x)='+roots.map(x=>'(x-'+x+')').join('*'),...roots.map((x,i)=>'P_'+i+'=('+x+',0)')],read,
  'Move the roots of the monic polynomial. Numerical checks illustrate the identity but do not prove it.');
}
function induction(n){
 if(n===3)return graph('Add two at each step',[integer()],[0,17,0,35],
  ['sequenceList=Sequence((k,3+2*(k-1)),k,1,@0)','P=(@0,3+2*(@0-1))'],[['Next term','y(P)+2'],['Remainder on division by two','y(P)-2*floor(y(P)/2)']]);
 if(n===17)return summation('(-1)^k*k^2',1,'@0',[integer('n',7,12)],[0,13,-150,150],[['Claimed expression','(-1)^@0*@0*(@0+1)/2']]);
 const row={19:['3^(2*x)+11','4'],23:['13^x-6^x','7'],24:['5^(2*x)-6*x+8','9']}[n];
 if(!row)return;
 const [f,d]=row;
 return graph('Test successive terms for divisibility',[integer('k',2,7)],[0,9,-.4,Number(d)+.4],
  ['pts=Sequence((xv,('+f.replaceAll('x','xv')+')-'+d+'*floor(('+f.replaceAll('x','xv')+')/'+d+')),xv,1,@0+1)'],
  [['Term at k','f(@0)'],['Next term','f(@0+1)'],['Next remainder','f(@0+1)-'+d+'*floor(f(@0+1)/'+d+')']],
  'The vertical coordinate is the remainder after division by '+d+'. Test examples, then justify the inductive step.', ['f(x)='+f]);
}
function expansion(desc,f,g){
 return graph(desc,[knob('x',.35,.9,-.9)],[-1,1,-2,5],['f(x)='+f,'P=(@0,f(@0))'],[['Function','f(@0)'],['Approximation','g(@0)'],['Error','f(@0)-g(@0)']],
  'Move x towards zero to compare the function and polynomial.',['g(x)='+g,'Q=(@0,g(@0))','s=Segment(P,Q)']);
}
function series(n,label){
 if(n===3){
  const first=label==='Question 1',term=first?'((k-1)/k)':'(1-1/k^2)';
  return graph('Telescoping product',[integer('n',5,16,2)],[1,17,0,1.1],['terms=Sequence((k,'+term+'),k,2,@0)'],
   [['Product','exp(Sum(Sequence(ln('+term+'),k,2,@0)))']],'The points show successive factors. Reveal the running product.',
   ['products=Sequence((j,exp(Sum(Sequence(ln('+term+'),k,2,j)))),j,2,@0)']);
 }
 if(n===13)return summation('k/((k+1)!)',1,'@0',[integer('n',5,10)],[0,11,-.05,.6],[['Telescoped sum','1-1/((@0+1)!)']]);
 if(n===18)return summation('1/(k*(k+2))',1,'@0',[integer(),coefficient('a'),coefficient('b')],[0,16,-.03,.4],[['Trial expression','3/4-(@1*@0+@2)/(2*(@0+1)*(@0+2))']]);
 if(n>=25&&n<=28)return graph('Cubic Maclaurin coefficients',['a','b','c','d'].map((l,i)=>knob(l,i===1?2:1,3,-3)),[-2,2,-8,8],
  ['f(x)=@0+@1*x+@2*x^2+@3*x^3','P=(0,@0)'],[['Value at zero','@0'],['First derivative','@1'],['Second derivative','2*@2'],['Third derivative','6*@3']],
  'Vary the coefficients and compare the successive derivatives at zero.',['g(x)=@1+2*@2*x+3*@3*x^2','h(x)=2*@2+6*@3*x','j(x)=6*@3']);
 if(n===32)return [expansion('Geometric expansion','1/(1-x)','1+x+x^2+x^3+x^4+x^5'),expansion('Square-root expansion','sqrt(1+x)','1+x/2-x^2/8+x^3/16')];
 if(n===44)return [expansion('Difference of exponentials','exp(2*x)-exp(-x)','3*x+3*x^2/2'),expansion('Trigonometric expansion','3*x*sin(2*x)-cos(3*x)','-1+21*x^2/2-59*x^4/8'),
  expansion('Limit at zero','(3*x*sin(2*x)-cos(3*x)+1)/x^2','21/2-59*x^2/8')].map((entry,i)=>i===2?{...entry,bounds:[-1,1,2,12]}:entry);
}
export function sequences(group,n,label,source){
 return {a3:sums,a4:symmetric,a8:induction,b2:series}[group](n,label,source);
}
