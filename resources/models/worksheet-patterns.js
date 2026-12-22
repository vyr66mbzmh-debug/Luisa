import {graph} from './worksheet-algebra.js';

function shapes(i){
 const commands=i===8?['u=Sequence(Circle((j,0),0.45),j,0,@0)','v=Sequence(Circle((0,-j),0.45),j,1,@0)']:
  i===9?['u=Sequence(Circle((j,1),0.27),j,0,@0)','v=Sequence(Circle((j+0.5,0.5),0.27),j,0,@0-1)','w=Sequence(Circle((j,0),0.27),j,0,@0)']:
  ['j,0','j/2,j*sqrt(3)/2','@0-j/2,j*sqrt(3)/2'].map((pair,k)=>{
   const [x,y]=pair.split(','),start=k?1:0,end=k===2?'@0-1':'@0';
   return 'uvw'[k]+'=Sequence(Polygon(('+x+','+y+'),('+x+'+1,'+y+'),('+x+'+0.5,'+y+'+sqrt(3)/2)),j,'+start+','+end+')';
  });
 return {kind:'construction',desc:i===10?'Triangular pattern':'Dot pattern',params:[['Pattern number',2,1,5,1]],commands,
  bounds:i===8?[-1,6,-6,1]:i===9?[-1,6,-1,2]:[-1,7,-1,6],readouts:[['Count',['2*@0+1','3*@0+2','3*@0'][i-8]]],
  note:'Compare the first three patterns before extending them. Which parts grow at each step?'};
}

function terms(i){
 const rows=[
  ['a',2,'@0+2*x'],['ab',2,'@0+@1*x'],['c',3,'@0+5*(x-1)'],
  ['a',2,'@0+5-2*(x-1)'],['bc',8,'@0-@1*x'],['d',3,'@0-3*(x-1)']
 ];
 const [letters,a,rule]=rows[i];
 const params=[...letters].map((v,j)=>[v,j?2:a,-10,10,1]);
 const count=i>=4?3:4;
 const commands=Array.from({length:count},(_,j)=>'P_'+(j+1)+'=('+(j+1)+','+rule.replace('x',String(j+1))+')');
 params.push(['Term number',1,1,8,1]);
 const n='@'+letters.length;
 commands.push('u: x='+n);
 return {kind:'construction',desc:'Sequences with letters',params,axes:true,independentAxes:true,bounds:[-1,9,-22,42],commands,
  features:['f(x)='+rule,'Q=('+n+',f('+n+'))'],readouts:[['Common difference','y(P_2)-y(P_1)'],['Selected term','f('+n+')']],
  note:'Change each letter and compare the first few terms. Which part of the rule fixes the common difference?'};
}

function membership([rule,target,n,l,r]){
 return {kind:'construction',desc:'Test a term number',axes:true,independentAxes:true,params:[['n',1,1,n,1]],
  commands:['f(x)='+rule,'P=(@0,f(@0))','u: y='+target],bounds:[-1,n+2,l,r],
  readouts:[['Term','f(@0)'],['Term minus target','f(@0)-'+target]],
  note:'Move through positive integer positions. Compare each term with the target line.'};
}

function sum(i){
 if(i<2){
  const [start,end,a,d]=i?[21,50,10,2.5]:[11,30,5,3];
  return {kind:'construction',desc:'Sum over an interval',params:[['First index',start,1,25,1],['Last index',end,25,60,1]],
   axes:true,independentAxes:true,bounds:[-1,62,-4,170],commands:['f(x)='+a+'+(x-1)*'+d,'A=(@0,f(@0))','B=(@1,f(@1))'],
   features:['u=Sequence((j,f(j)),j,@0,@1)'],readouts:[['Terms included','@1-@0+1'],['Sum','(@1-@0+1)*(f(@0)+f(@1))/2']],
   note:'The two markers show the first and last terms to include. How many positions lie between the endpoints, counting both?'};
 }
 if(i===7){
  const m=graph('2k+1+9((3k-1)-(2k+1))=k^2+7');
  m.params[0][4]=.1;m.bounds=[-3,12,-30,110];
  m.readouts.push(['Sum of first 20','10*(2*(2*@0+1)+19*((3*@0-1)-(2*@0+1)))']);
  m.note='Use k horizontally. Compare the tenth term obtained by continuing the sequence with k² + 7, then test the sum.';return m;
 }
 const [u,v,results]=[
  ['x+3*y=27','x+9*y=15',[['Sum of first 25','25*(2*@0+24*@1)/2']]],
  ['x+7*y=39','10*(2*x+19*y)=1030',[['Term 18','@0+17*@1']]],
  ['5*(2*x+9*y)=92.5','15*(2*x+29*y)=427.5',[['Term 1','@0'],['Term 2','@0+@1'],['Term 3','@0+2*@1']]],
  ['x+16*y=3*(x+5*y)','5*(2*x+9*y)=200',[['Sum of first 20','10*(2*@0+19*@1)']]],
  ['25*(2*x+24*y)/2=10*16*(2*x+15*y)/2','x+2*y=-14',[['Term 5','@0+4*@1']]]
 ][i-2];
 return {kind:'construction',axes:true,independentAxes:true,desc:'Two constraints on a series',params:[['Trial a',1,-25,40,.1],['Trial d',1,-10,10,.1]],
  commands:['u: '+u,'v: '+v,'P=(@0,@1)'],readouts:results,bounds:[-26,42,-8,11],
  note:'Plot the first term horizontally and the common difference vertically. Move P to satisfy both constraints before checking the requested terms or sum.'};
}

export function worksheetPatterns(id,i){
 if(id==='2.7.01'){
  if(i>=8&&i<=10)return shapes(i);
  if(i===11)return {kind:'construction',desc:'Fibonacci recurrence',axes:true,independentAxes:true,params:[['a',1,-4,4,1],['b',2,-4,4,1]],
   bounds:[0,7,-12,26],commands:['A=(1,@0)','B=(2,@1)','C=(3,@0+@1)'],features:['D=(4,y(B)+y(C))','E=(5,y(C)+y(D))','F=(6,y(D)+y(E))'],
   readouts:[['Term 6','y(F)'],['3a + 5b','3*@0+5*@1']],note:'Add the two previous terms at every step. Check the proposed sixth term for different starting values.'};
 }
 if(id==='2.7.02'&&i>=20){
  const kind=['Arithmetic','Geometric','Quadratic'][i-20],params=[['Term number',2,1,5,1]];
  if(i===22)params.push(['Trial second difference',1,-4,6,1]);
  const rule=['2+(x-1)*(4-2)','2*(4/2)^(x-1)','2+(x-1)*(4-2)+(x-1)*(x-2)*@1/2'][i-20];
  return {kind:'construction',axes:true,independentAxes:true,desc:kind+' continuation',params,bounds:[0,6,-6,38],
   commands:['A=(1,2)','B=(2,4)','u: x=@0'],features:['f(x)='+rule,'P=(@0,f(@0))'],readouts:[['Term','f(@0)']],
   note:'Start from 2 and 4. Continue using a constant '+['difference.','ratio.','non-zero second difference. Is the continuation unique?'][i-20]};
 }
 if(id==='2.7.06'&&i>=24){
  if(i<26)return membership(i===24?['5*x+7',250,60,-10,310]:['150-8*x',0,25,-60,165]);
  return {kind:'construction',desc:'Common term',axes:true,independentAxes:true,params:[['First position',1,1,12,1],['Second position',1,1,5,1]],
   commands:['f(x)=2*x-9','g(x)=17-7*x','A=(@0,f(@0))','B=(@1,g(@1))','u: y=y(A)'],bounds:[0,13,-20,18],
   readouts:[['First value','y(A)'],['Second value','y(B)']],note:'Move the two term positions independently. Look for equal heights.'};
 }
 if(id==='2.7.09'&&i===28)return {kind:'construction',desc:'Fractional terms',axes:true,independentAxes:true,params:[['Term number',100,1,100,1]],
  commands:['A=(1,1/2)','B=(2,1)','C=(3,3/2)','D=(4,2)','u: x=@0'],features:['v=Line(A,B)','P=(@0,@0/2)'],
  bounds:[-2,105,-2,53],readouts:[['Selected term','y(P)']],note:'Check the constant increase between the first four plotted terms, then extend to the marked position.'};
 if(['2.7.12','2.7.14'].includes(id)&&i>=20)return terms(i-20+(id==='2.7.14'?3:0));
 if(id==='2.7.15'&&[6,7,10].includes(i))return membership({6:['3*x-2',95,40,-5,125],7:['5*x+3',118,30,-5,160],10:['5+4*(x-1)',200,60,-5,250]}[i]);
 if(id==='2.7.29')return sum(i);
 if(id==='2.8.01'&&i>=16)return {kind:'construction',desc:'Design a two-step function',axes:true,independentAxes:true,
  params:[['Multiplier',1,-10,10,.1],['Amount to add',1,-15,15,.1]],bounds:[-2,7,-5,23],
  commands:['f(x)=@0*x+@1',...(i===16?['A=(3,10)']:['A=(2,7)','B=(4,17)'])],
  readouts:i===16?[['Output at 3','f(3)']]:[['Output at 2','f(2)'],['Output at 4','f(4)']],
  note:'Multiply the input, then add a constant. Can the line pass through '+(i===16?'the given point in two different ways?':'both given points?')};
}
