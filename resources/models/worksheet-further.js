const circles=[['P',6,-2],['Q',2,1],['A',2,-5],['B',-3,-2],['R',-2,-3,1,2],['S',7,1,3,-2],['P',-2,8,-1,6],['A',-1,-3,3,-2]];
const divides=[[1,2,4,8,2,1],[3,1,11,5,3,1],[3,2,8,12,1,4],[2,-3,5,9,2,1],[6,-4,11,6,3,2],[-8,-7,12,3,2,3],
 [9,-1,5,7,1,7],[1,5,-5,2,5,1],[5,2,4,4,1,3]];
function tangent(idx){
 const [name,x,y,h=0,k=0]=circles[idx],r=Math.hypot(x-h,y-k)*1.3;
 const commands=['O=('+h+','+k+')',name+'=Rotate(('+x+','+y+'),@0°,O)','s=Circle(O,'+name+')','u=Segment(O,'+name+')'];
 const features=['t=PerpendicularLine('+name+',u)'];
 const slope='(-((x('+name+')-('+h+'))/(y('+name+')-('+k+'))))';
 const readouts=[['Gradient',slope],['Intercept','y('+name+')-'+slope+'*x('+name+')']];
 const params=[['Rotate point (°)',0,-180,180,1]];
 if(idx===6){
  params.push(['Q height',5,2,10,.1]);commands.push('v:y=@1');features.push('Q=Intersect(t,v)');readouts.push(['Q x','x(Q)']);
 }
 if(idx===7)readouts.push(['x-intercept','x(A)-y(A)/'+slope]);
 return {kind:'construction',params,commands,readouts,features,axes:true,desc:'Tangent at '+name,bounds:idx===6?[-11,3,1,11]:[h-r,h+r,k-r,k+r],
  note:(idx===3?'The final line names A. The given point is B. ':'')+'The point starts at its printed coordinates. Compare the tangent with the radius as you turn the point.'};
}
function divide(idx){
 const [a,b,c,d,x,y]=divides[idx],reverse=idx===8;
 const commands=['A=('+a+','+b+')',(reverse?'C':'B')+'=('+c+','+d+')','u=Segment(A,'+(reverse?'C':'B')+')'];
 const name=reverse?'B':'C';
 const features=reverse?['B=A+((@0+@1)/@0)*(C-A)','v=Segment(C,B)']:['C=A+(@0/(@0+@1))*(B-A)'];
 return {kind:'construction',desc:'Divide the segment',axes:true,params:[['AC parts',x,1,10,1],['CB parts',y,1,10,1],['Trial multiple',reverse?1.5:.5,0,reverse?8:1,.01]],
  commands:[...commands,'T=A+@2*('+(reverse?'C':'B')+'-A)'],features,
  readouts:[[name+' x','x('+name+')'],[name+' y','y('+name+')']],bounds:[Math.min(a,c)-6,Math.max(a,c)+5,Math.min(b,d)-3,Math.max(b,d)+8],
  note:'Follow the direction from A. Place the trial marker T for the given ratio. '+(reverse?'Continue beyond C to find B.':'Compare the length of each part of AB.')};
}
const cubics=['x^3+x^2-4*x-4','2*x^3+x^2-18*x-9','4*x^3-3*x^2-1','x^3-10*x^2+19*x+30',
 'x^3-4*x^2-11*x+30','x^3-7*x^2+2*x+40','x^3-5*x^2+5*x+3','x^3+@0*x^2+@1*x+18','x^3+3*x^2+@0*x+@1'];
function cubic(idx){
 const expression=cubics[[0,1,2,3,0,3,4,1,5,6,7,8][idx]];
 const params=idx>=10?[['Trial a',1,-30,30,.5],['Trial b',1,-60,60,.5]]:[['Input',[2,3,1,-1][idx]??0,-10,10,.1]];
 const commands=['f(x)='+expression],readouts=[];
 const points=idx>=10?['-2',idx===10?'3':'4']:['@0'];
 points.forEach((x,i)=>{
  commands.push('P_'+i+'=('+x+',f('+x+'))','v_'+i+':x='+x);
  readouts.push(['Remainder '+(i+1),'f('+x+')']);
 });
 return {kind:'construction',axes:true,independentAxes:true,params,commands,readouts,bounds:[-7,10,-65,120],desc:'Factor theorem',
  note:idx>=10?'Adjust both coefficients. Each given linear factor requires a zero at its corresponding input.':'Compare the value of the polynomial with zero at the input for each proposed factor.'};
}
function limits(idx){
 const f=['(x+1)/(2*x+1)','(3*x-2)/(4*x+1)','(@1*x+5)/(5*x-1)','(10-@1*x)/(3*x+2)'][idx-10];
 const params=[['First index',1,1,1000,1]];
 const commands=Array.from({length:10},(_,i)=>'P_'+i+'=('+i+',f('+i+'))');
 if(idx>=12){
  params.push(['Trial '+(idx===12?'a':'b'),1,-12,12,.1]);commands.push('t:y='+(idx===12?'2/5':'-3'));
 }
 return {kind:'construction',axes:true,independentAxes:true,params,commands:['f(x)='+f.replaceAll('x','(x+@0)'),...commands],
  readouts:[['First visible term','f(0)'],['Last visible term','f(9)']],bounds:[-1,10,idx===13?-4:-.25,idx>=12?3:1],
  desc:'Sequence limit',note:'The horizontal axis counts steps from the selected index. Examine ten successive terms as the starting index increases.'};
}
const systems=[
 ['x+y+@0=6','2*x+3*y-@0=4','x+5*y+2*@0=13'],
 ['x+y+2*@0=12','5*x-2*y+@0=22','x-y+@0=9'],
 ['x+y+@0=0','-2*x+y+2*@0=7','4*x-y-@0=-5'],
 ['x+y+@0=90','2*x+3*y+@0=190','4*x+y+3*@0=250'],
 ['x+y+@0=6','2*x+2*y+2*@0=12','x+3*y-@0=10']
];
function planes(idx){
 const fruit=idx===3;
 return {kind:'construction',desc:'Three equations',axes:true,params:[fruit?['Orange (p)',10,1,90,1]:['Trial z',0,-12,12,.1]],
  commands:systems[idx].map((s,i)=>'uvw'[i]+':'+s),bounds:fruit?[-10,110,-10,100]:[-10,14,-8,14],
  note:(fruit?'Use pence. Bananas are on the horizontal axis and apples on the vertical axis. ':'')+'Vary the third value and compare the lines. When can all three equations hold together?'};
}
const proofs=[
 ['cos(x)^2-sin(x)^2','1-2*sin(x)^2'],['tan(x)^2','sin(x)^2/(1-sin(x)^2)'],
 ['1/cos(x)-cos(x)','sin(x)*tan(x)'],['1+tan(x)^2','1/cos(x)^2'],
 ['(sin(x)^4+sin(x)^2*cos(x)^2)/(cos(x)^2-1)','-1'],['(2*sin(x)-cos(x))^2+(sin(x)+2*cos(x))^2','5'],
 ['tan(x)+1/tan(x)','1/(sin(x)*cos(x))'],['1/cos(x)^2-1','tan(x)^2']
];
function identity(idx){
 const [f,g]=proofs[idx];
 return {kind:'construction',desc:'Trigonometric identity',axes:true,params:[['Angle (radians)',.8,-6,6,.01]],
  commands:['f(x)='+f,'A=(@0,f(@0))'],features:['g(x)='+g,'B=(@0,g(@0))'],readouts:[['Left','f(@0)'],['Right','g(@0)']],
  bounds:[-8,8,-4,7],note:'Compare both sides on their common domain. Identify any zero denominators. Numerical agreement still needs an algebraic proof.'};
}
function product(idx){
 return {kind:'construction',desc:'Product of brackets',axes:true,independentAxes:true,params:[['Trial x',1,-5,5,.1]],
  commands:['f(x)=(x+3)*(x^2-5)','A=(@0,f(@0))'],features:idx===23?['t=Tangent(A,f)']:[],
  readouts:idx===23?[['Gradient','3*@0^2+6*@0-5']]:[['Product','f(@0)']],bounds:[-6,6,-30,30],
  note:idx===23?'Compare the gradient at different values of x.':'Compare the graph with your expansion, including the constant term.'};
}
export function worksheetFurther(id,idx){
 if(id==='7.3.22')return binomial(idx);
 if(id==='7.2.03')return tangent(idx);
 if(id==='7.2.08')return divide(idx);
 if(id==='7.3.12')return cubic(idx);
 if(id==='7.3.08'&&idx>=10)return limits(idx);
 if(id==='7.3.26')return planes(idx);
 if(id==='7.6.06')return identity(idx);
 if((id==='7.4.01'||id==='2.12.01')&&idx>=22)return product(idx);
}

// A term indexed by k uses k copies of the second summand. Its power
// need not equal k when expanding a reciprocal or a power of x.
const binomials=[
 [1,1,1,0,5],[1,1,2,0,3],[1,1,-1,0,3],[1,1,1,0,4],[2,1,1,0,4],[2,1,-3,0,5],
 [2,1,-1,0,4],[3,0,-1,1,3],null,null,[1,2,2,0,4],[1,1,1,-1,5]
];
function binomial(idx){
 if(idx===8||idx===9)return {kind:'construction',desc:'Adjacent rows',params:[['Row number',10,3,14,1]],
  commands:['A=(0,1)','B=(1,@0)','C=(2,@0*(@0-1)/2)'],features:['D=(0,1)','E=(1,1+@0)','F=(2,@0+@0*(@0-1)/2)'],
  axes:true,independentAxes:true,bounds:[-.3,2.8,-5,70],
  readouts:[['Next row, first','1'],['Next row, second','1+@0'],['Next row, third','@0+@0*(@0-1)/2']],
  note:'Read the positions from zero. Compare the first three values of this row with those of the following row.'};
 if(idx===12)return {kind:'construction',desc:'Coefficient of x²',axes:true,independentAxes:true,bounds:[-4,4,-100,1800],
  params:[['Coefficient of x',2,1,6,1],['Target',960,500,1500,10],['Trial a',1,-4,4,.01]],
  commands:['f(x)=15*@0^2*x^4','t:y=@1','P=(@2,f(@2))'],readouts:[['Trial coefficient','f(@2)']],
  note:'Use the sixth row of Pascal’s triangle to choose two x factors. Compare positive and negative trial values of a.'};
 const [a,p,b,q,n]=binomials[idx];
 const twoVariables=idx>=3&&idx<=5;
 const commands=['t:x=@0'],features=[],readouts=[];
 let max=0;
 for(let k=0,c=1;k<=n;k++){
  const coeff=c*a**(n-k)*b**k;
  const power=p*(n-k)+q*k;
  max=Math.max(max,Math.abs(coeff));
  features.push('P_'+k+'=('+k+','+coeff+')');
  commands.push('A_'+k+'=('+k+','+c+')');
  readouts.push([twoVariables?'Powers '+power+', '+k:'Power '+power,String(coeff)]);
  c=c*(n-k)/(k+1);
 }
 return {kind:'construction',desc:'Binomial coefficients',axes:true,independentAxes:true,params:[['Second factors',0,0,n,1]],
  commands,features,readouts,bounds:[-.5,n+.5,-1.15*max,1.15*max],
  note:'The first points show Pascal’s row. Count how often the second term occurs, then include both numerical factors and their signs.'};
}
