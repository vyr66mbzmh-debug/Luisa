// Candidate equations in page order, stored as A, B and C for Ax + By = C.
// Select a partner without preselecting the matching line.
const pairs={
 '2.10.26':[13,[[7,1,3],[-3,1,7],[21,7,7]],[[3,1,7],[7,1,-3],[-3,1,0]]],
 '2.10.29':[10,[[-2,3,-3],[-3,1,2],[2,1,3]],[[-1,2,3],[3,2,2],[1,3,-2]]],
 '2.10.30':[15,[[1,0,6],[1,1,5],[-8,1,-9],[-1,2,4],[2,1,9],[1,8,48],[-2,5,15],[-1,10,20],[0,1,-2],[10,1,33],[5,2,2],[-1,1,4]]]
};
function choose([start,rows,others],i){
 const [a,b,c]=rows[others?i-start:[0,1,2,3,6,7][i-start]];
 const lines=others||rows;
 const [h,k,r]=[0,1,2].map(j=>'Element({'+lines.map(row=>row[j]).join(',')+'},@0)');
 const note=others?'Number the right column from the top. Select the line to compare with the fixed line from the left column.':
  'Number the twelve equations across each row. Choose another line to compare with the fixed one.';
 return {kind:'construction',desc:'Match the lines',axes:true,params:[['Comparison line',others?1:4,1,lines.length,1]],
  commands:['u: '+a+'*x+('+b+')*y='+c,'v: '+h+'*x+'+k+'*y='+r],bounds:[-12,12,-10,12],
  readouts:[...(b?[['Fixed gradient',String(-a/b)]]:[]),['Trial gradient','-'+h+'/'+k]],note};
}

function coordinates(desc,params,commands,readouts,note,features=[]){
 return {kind:'construction',desc,params,commands,readouts,note,features,axes:true,bounds:[-11,12,-11,14]};
}
const gradient='(y(B)-y(A))/(x(B)-x(A))';
const trial=(k,n=1)=>['Trial '+k,n,-15,15,.1];
function through(a,b,c,d){
 return coordinates('Line through two points',[['A x',a,-12,12,.5],['A y',b,-12,12,.5],['B x',c,-12,12,.5],['B y',d,-12,12,.5]],
  ['A=(@0,@1)','B=(@2,@3)'],[['Gradient',gradient]],'Compare rise and run. What happens if one of them vanishes?',['u=Line(A,B)']);
}
export function worksheetLines(id,i){
 if(pairs[id]&&i>=pairs[id][0])return choose(pairs[id],i);
 if(id==='2.10.15'){
  if(i>=10&&i<=12){
   const [a,b,m]=[['(2,6)','(4,@0)','3'],['(5,5)','(@0,9)','-2'],['(@0,8)','(-1,5)','1/2']][i-10];
   return coordinates('Find the missing coordinate',[trial('abc'[i-10])],['A='+a,'B='+b,'u=Line(A,B)'],
    [['Trial gradient',gradient],['Required gradient',m]],'Change the unknown coordinate until the line has the stated gradient.');
  }
  if(i===13)return through(4,5,6,5);
  if(i===14)return through(9,-1,9,5);
  if(i===15)return coordinates('Restricted coordinates',[['a',1,1,3,1],['Prime position',1,1,4,1]],
   ['A=(4,6)','B=(@0,Element({2,3,5,7},@1))','u=Line(A,B)'],[['b','y(B)'],['Gradient',gradient]],
   'Try a positive integer below four and a prime below ten. Check for repeated gradients.');
 }
 if(id==='2.10.40'){
  if(i===12){
   const m=through(2,5,4,9);m.features.push('v=PerpendicularLine(B,u)');m.note='Check the gradient of AB, then construct the perpendicular through B.';return m;
  }
  if(i===13)return coordinates('Collinear points',[trial('t')],['A=(-4,7)','B=(6,-5)','C=(8,@0)','u=Line(A,B)'],
   [['Gradient AB',gradient],['Gradient BC','(y(C)-y(B))/(x(C)-x(B))']],'Move C until all three points lie on the same straight line.');
 }
 if(id==='2.10.41'){
  if(i===18||i===19){
   const left=i===18?'A':'D',right=i===18?'B':'C';
   return coordinates('Find the missing endpoint',[trial(right+' x'),trial(right+' y')],
    [i===18?'A=(3,4)':'D=(5,-1)',i===18?'M=(7,5)':'M=(-2,4)',right+'=(@0,@1)','u=Segment('+left+','+right+')'],
    [['Midpoint x','x(P)'],['Midpoint y','y(P)']],'Move the missing endpoint until the midpoint is M.',['P=Midpoint('+left+','+right+')']);
  }
  if(i===20)return {kind:'construction',desc:'Fixed distance from A',axes:true,bounds:[-5,21,-2,24],
   params:[['Direction (°)',0,0,360,1]],commands:['A=(8,11)','B=(8+10*cos(@0°),11+10*sin(@0°))','u=Segment(A,B)'],
   features:['c=Circle(A,10)'],readouts:[['B x','x(B)'],['B y','y(B)'],['Length','Distance(A,B)']],
   note:'Turn the segment while keeping its length fixed. Which positions can B occupy?'};
 }
 if(id==='2.10.46'){
  if(i===0)return through(4,2,-8,11);
  if(i===2){
   const m=through(-2,-6,5,8);m.commands.push('v: x+2*y-7=0','u=Line(A,B)');m.features=[];
   m.readouts.push(['Product of gradients','(-1/2)*'+gradient]);m.note='Compare the gradients of the two given lines.';return m;
  }
  if(i===5)return coordinates('Right angle at A',[trial('x coordinate of A')],
   ['u: 2*x+3*y=7','A=(@0,(7-2*@0)/3)','B=(-2,11/3)','C=(9,5)','s=Segment(A,C)','t=Segment(B,C)'],
   [['Gradient AC','(5-y(A))/(9-x(A))'],['Product of gradients','(-2/3)*(5-y(A))/(9-x(A))']],
   'B is one possible point on the line. Move A along the line until AC is perpendicular to AB.');
  const [commands,target]=i===1?[['u: 5*x-3*y=18','P=(4,0)'],'parallel']:i===3?
   [['A=(1,-1)','B=(5,9)','u=Line(A,B)','P=(2,4)'],'parallel']:[['u: 2*x-3*y=4','P=(1,2)'],'perpendicular'];
  return coordinates('Line through P',[['Trial rise',1,-10,10,1],['Trial run',1,1,10,1]],commands.concat('v: y-y(P)=(@0/@1)*(x-x(P))'),
   [['Gradient','@0/@1'],['Intercept','y(P)-@0*x(P)/@1'],...(i===4?[['x crossing','x(P)-y(P)*@1/@0']]:[])],
   'Adjust the rise and run until the line through P is '+target+' to the given line.');
 }
}
