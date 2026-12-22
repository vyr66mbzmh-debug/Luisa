import {graph} from './worksheet-algebra.js';
const groups=[
 [14,'2+3*4','(2+3)*4'],[49,'5+2*7','(5+2)*7'],[12,'6*3-1','(6*3)-1','6*(3-1)'],[1,'9-2*4','(9-2)*4'],
 [6,'6+3-2+1','(6+3)-2+1','6+3-(2+1)'],[11,'21/3+4','21/(3+4)'],[51,'30-12*2+15','30-12*(2+15)','(30-12)*2+15'],
 [3,'6+9/3+2','(6+9)/3+2','(6+9)/(3+2)','6+9/(3+2)'],[40,'5+2^2-9*1','(5+2)^2-9*1','5+(2^2-9)*1'],
 [17,'30/6+4*3','30/(6+4)*3','(30/6+4)*3'],[-40,'4*2-3+5*6','4*(2-3)+5*6','4*2-(3+5)*6','(4*2-3+5)*6'],
 [103,'3+5*2^2','3+(5*2)^2','(3+5)*2^2'],[8,'11-3^2/4+4','(11-3)^2/4+4','11-3^2/(4+4)','(11-3)^2/(4+4)'],
 [65,'2*(-(6^2))-2+5','2*(-6)^2-2+5','2*(-6)^2-(2+5)','(2*(-6))^2-2+5'],
 [17,'-4+8*3^2-5+1','(-4+8)*3^2-5+1','(-4+8)*(3^2-5)+1','-4+8*(3^2-5)+1'],
 [24,'10/2-3^3*4-1','(10/2-3)^3*4-1','(10/2-3)^3*(4-1)','10/2-3^3*(4-1)'],
 [null,'20-3+5^2-4/2','(20-3+5)^2-4/2','(20-3+5^2-4)/2','20-(3+5)^2-4/2','20-(3+5^2)-4/2','20-(3+5^2-4)/2','20-(3+5^2-4/2)',
  '20-3+(5^2-4)/2','20-(3+(5^2-4)/2)','(20-3+5)^2-(4/2)','(20-(3+5)^2-4)/2','20-((3+5)^2-4)/2'],
 [53,'5+6-2^2*3','(5+6-2)^2*3','5+(6-2)^2*3','(5+6-2^2)*3'],
 [8,'(8*0.5^2-(-8))/(-5+2*(-1))','((8*0.5)^2-(-8))/(-5+2*(-1))','(8*0.5^2-(-8))/((-5+2)*(-1))','((8*0.5)^2-(-8))/((-5+2)*(-1))']
];
function permutations(values){
 return values.length?values.flatMap(v=>permutations(values.filter(u=>u!==v)).map(rest=>[v,...rest])):[[]];
}
function trial([target,...expressions]){
 const choose=values=>values.map((v,i)=>'If(abs(@0-'+(i+1)+')<.5,('+v+'),0)').join('+');
 const shown=expressions.map((e,i)=>'If(abs(@0-'+(i+1)+')<.5,"'+e+'","")').join('+');
 const commands=['t=Text('+shown+',(-5,1))','P=(@0,0)','s=Segment((1,0),('+expressions.length+',0))'];
 const readouts=[['Trial result',choose(expressions)]];
 if(target!=null)readouts.push(['Target',String(target)]);
 return {kind:'construction',desc:'Compare calculations',params:[['Trial',1,1,expressions.length,1]],commands,readouts,
  bounds:[-6,Math.max(14,expressions.length+2),-3,4],
  note:'Change the trial to compare arrangements. Evaluate each displayed expression before checking. The asterisk means multiply and the slash means divide.'};
}
function ordering(idx){
 if(idx<10){
  const x=[-2,-5,-13,-8][idx-6],dir=idx%2?1:-1;
  return {kind:'construction',desc:'One step',axes:true,params:[['Starting number',x,-16,0,1]],
   commands:['A=(@0,0)'],features:['B=(@0+('+dir+'),0)','s=Vector(A,B)'],readouts:[['Destination','@0+('+dir+')']],
   bounds:[x-5,x+5,-2,2],note:'Compare the requested move with the neighbouring integers.'};
 }
 const values=[[-7,-2,null,1,5],[-9,null,-6,-3,2],[-17,-15,-14,null,-10],[-23,null,-20,null,-16]][idx-18];
 const params=[],commands=values.map((v,i)=>{
  if(v==null){v='@'+params.length;params.push(['Trial '+(params.length+1),values[0]-params.length-1,values[0]-2,values.at(-1)+2,1]);}
  return 'ABCDE'[i]+'=('+v+',0)';
 });
 return {kind:'construction',desc:'Missing integers',axes:true,params,commands,bounds:[values[0]-3,values.at(-1)+3,-2,2],
  note:'Move the trial values until A, B, C, D and E occur in that order from left to right.'};
}
function multiples(idx){
 const values=[[8,6],[4,3],[15,20,8]][idx-16],max=[50,30,160][idx-16];
 const labels=[['Cheese','Buns'],['Fred','Debbie'],['Peter','Paul','Mary']][idx-16];
 const params=[[idx===16?'Trial total':'Elapsed minutes',1,1,max,1]],commands=['v:x=@0'],readouts=[];
 values.forEach((v,i)=>{
  const h=i+1;
  for(let j=v;j<=max;j+=v)commands.push('node'+h+'_'+j+'=('+j+','+h+')');
  readouts.push([labels[i], '@0/'+v]);
 });
 return {kind:'construction',desc:'Common multiples',params,commands,readouts,axes:true,independentAxes:true,bounds:[-1,max+1,0,values.length+1],
  note:'The rows, from bottom to top, represent '+labels.join(', ')+'. Find the first positive position that lines up in every row.'};
}
export function worksheetOperations(id,idx){
 if(id==='1.11.06')return trial(groups[idx]);
 if(id==='1.11.04'&&idx>=12){
  if(idx<14)return trial(groups[idx+5]);
  const big=idx===14;
  return trial([null,...permutations(big?[1,4,5,8]:[2,3,5,10]).map(([a,b,c,d])=>big?'('+a+'+'+b+')*'+c+'^2-'+d:a+'-'+b+'*'+c+'^2+'+d)]);
 }
 if(id==='1.10.01'&&(idx>=18||idx>=6&&idx<10))return ordering(idx);
 if(id==='1.10.04'&&idx>=35)return graph(['-4+x=-9','x-(-6)=10','2-5+x=-7'][idx-35]);
 if(id==='1.10.09'&&idx>=40)return graph(['-5*x*(-8)=240','-128/x=16','2^2*x-4=-16'][idx-40]);
 if(id==='1.4.24'&&idx>=16)return multiples(idx);
 if(id==='1.3.01'&&idx>=28)return {kind:'construction',desc:'Consecutive changes',axes:true,
  params:[['First increase (%)',idx===29?25:10,1,50,1],[idx===30?'Decrease (%)':'Second increase (%)',10,1,50,1],['Trial start',1,.1,4,.1]],
  commands:['f(x)=x*(1+@0/100)','g(x)=f(x)*(1'+(idx===30?'-':'+')+'@1/100)','A=(@2,f(@2))','B=(@2,g(@2))'],
  readouts:[['Combined multiplier','g(@2)/@2']],bounds:[-1,5,-1,5],note:'Compare the first change at A with both changes at B. Start with one unit to read the multiplier.'};
}
