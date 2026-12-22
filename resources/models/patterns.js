import {arithmetic} from './worksheet-algebra.js';
import {plain} from './expressions.js';
export function patterns(raw,label,code){
 const t=raw.split('<svg')[0].replace(/[$]/g,'').replace(/\^?\\circ/g,'°');
 const build=(desc,params,commands,readouts,bounds,features=[],axes=true)=>[{kind:'construction',desc,label,params,commands,readouts,bounds,features,axes,independentAxes:axes,note:'Change a value and check how the two sides compare.'}];
 const integer=(s,n)=>[s,n,0,Math.max(12,n*2),1];
 const compare=(name,x,y)=>build(name,[['Trial input',1,-8,8,.1]],['f(x)='+x,'g(x)='+y,'u: x=@0'],[['First','f(@0)'],['Second','g(@0)']],[-9,9,-10,20],['P=(@0,f(@0))','Q=(@0,g(@0))']);
 if(code==='10-28'){
  if(t.includes('numbers less than 8'))return build('Set and complement',[['Cut-off',8,1,11,1]],['s=Sequence((i,0),i,1,10)'],[['In R','@0-1'],['Outside R','11-@0']],[0,11,-1,1],['p=Sequence(If(i<@0,(i,0)),i,1,10)']);
  if(t.includes('A=\\{1,2,3\\}'))return build('Intersection and union',[['Trial element',1,1,4,1]],['c=Circle((-1,0),2)','d=Circle((1,0),2)','a=Text("A",(-2,2))','b=Text("B",(2,2))'],
   [['In A','If(@0<4,1,0)'],['In B','If(@0>1,1,0)']],[-4,4,-3,3],['P=(If(@0==1,-2,If(@0==4,2,0)),0)'],false);
  const matches=[...t.matchAll(/(-?\d+)<[nx]<(-?\d+)[^$]*?mathbb\s*\{?([NZQ])/g)];
  if(matches.length){
   const out=matches.map(([,a,b,set])=>build(({Z:'Integers',N:'Natural numbers',Q:'Rational numbers'})[set],
    [['Left endpoint',+a,-10,0,1],['Right endpoint',+b,-9,8,1],['Trial value',(+a+(+b))/2,-10,10,.1]],
    ['A=(@0,0)','B=(@1,0)','P=(@2,0)','s=Segment(A,B)'],
    [['Inside interval','If(@2>@0&&@2<@1,1,0)']],[-7,6,-2,2],set==='Q'?['Q=Midpoint(A,B)']:['z=Sequence(If(i>@0&&i<@1'+(set==='N'?'&&i>=1':'')+',(i,0)),i,-10,10)'])[0]);
   if(t.includes('greater than 6'))out.push(build('Rational numbers above 6',[['Numerator',13,1,50,1],['Denominator',2,1,10,1]],['A=(6,0)','r=Ray(A,(7,0))','P=(@0/@1,0)'],[['Above 6','If(@0/@1>6,1,0)']],[-1,12,-2,2])[0]);
   return out;
  }
 }
 if(t.includes('180,176,172'))return build('Which term?',[['Target',-1000,-2000,200,1],['Trial term',1,1,500,1]],
  ['f(x)=180+(176-180)*(x-1)','g(x)=@0','P=(@1,f(@1))'],[['Position','1+(@0-180)/(176-180)']],[-10,345,-1200,250]);
 if(code==='9-9'){
  if(t.includes('g^3\\times'))return compare('Missing index','3+11','5+x');
  if(t.includes('h^3\\times'))return compare('Missing index','3+7+x','6*2');
  if(t.includes('(-8)')&&t.includes('2/3'))return build('Cube root then square',[['Base',-8,-27,0,1]],['f(x)=abs(x)^(2/3)','P=(@0,f(@0))'],[['Cube root','-abs(@0)^(1/3)'],['Square','f(@0)']],[-28,4,-2,10]);
  if(t.includes('frac{{y}^{0}}'))return compare('Zero index','x^0/5','1/5');
  if(t.includes('3}^{4})}^{5}')||t.includes('3}^{5})}^{4}')){
   const a=t.includes('3}^{4}')?4:5;
   return build('Powers of powers',[integer('Base',3),integer('First exponent',a),integer('Outer exponent',9-a)],
    ['f(x)=@1*x','P=(@2,f(@2))'],[['Index','@1*@2'],['Value','(@0^@1)^@2']],[-1,9,-2,35]);
  }
  if(t.includes('sqrt[3]{{x}^{2}}'))return compare('Fractional powers','(x^2)^(1/3)','abs(x)^(2/3)');
  if(t.includes('sqrt[2]{{x}^{7}}'))return compare('Negative index','1/sqrt(x^7)','x^(-7/2)');
  if(t.includes('sqrt[3]{{y}^{2}}'))return compare('Compare indices','-2/3+4*(1+1/2)','x');
  if(t.includes('sqrt[4]{{y}^{3}}'))return compare('Compare indices','3*(3/2)-x','-2*(2+3/4)');
  if(t.includes('sqrt[3]{64{x}'))return compare('Cube roots','(64*x^2)^(1/3)','4*abs(x)^(2/3)');
  if(t.includes('sqrt[3]{64x}'))return compare('Powers of products','(64*x)^(-2/3)/(27*x^2/8)^(2/3)','1/(36*x^2)');
  if(t.includes('population of Wales'))return build('Annual cost per person',
   [['People (millions)',3.14,.01,10,.01],['Budget (£ billions)',8,0,20,.01]],
   ['f(x)=1000*@1/x','l: x=@0'],[['Pounds per person','f(@0)'],['Nearest pound','round(f(@0))']],
   [0,10,0,6000],['P=(@0,f(@0))']);
  if(t.includes('2.35\\times')||t.includes('100 billion')||t.includes('Put these lengths')||t.includes('Put these masses')){
   const [name,values]=t.includes('2.35\\times')?['Millions',[2.35,7.1]]:t.includes('100 billion')?['Billions',[100,400,13.51]]:t.includes('lengths')?['Metres',[.5,60,.65,.56]]:['Grams',[3.3,.32,23,.233]];
   const unit=t.includes('lengths')?['m','mm','km','cm']:t.includes('masses')?['g','kg','kg','g']:null;
   const factors=t.includes('lengths')?[1,.001,1000,.01]:t.includes('masses')?[1,1000,1000,1]:values.map(()=>1);
   return build(name,values.map((v,i)=>[(i+1)+' · '+(unit?.[i]||name),v/factors[i],0,2*v/factors[i],v/factors[i]/100]),values.map((v,i)=>'s'+i+'=Segment((0,'+i+'),(@'+i+'*'+factors[i]+','+i+'))'),values.map((v,i)=>[name+' '+(i+1),'@'+i+'*'+factors[i]]),[-.1*Math.max(...values),1.2*Math.max(...values),-1,values.length]);
  }
  const sum=t.match(/5\\times10\^([79])([+-])2\\times10\^8/);
  if(sum)return build('Powers of ten',[integer('Coefficient',5),integer('Exponent',+sum[1]),integer('Other coefficient',2),integer('Other exponent',8)],
   ['A=(0,0)','B=(@0*10^(@1-8),0)','C=(x(B)'+sum[2]+'@2*10^(@3-8),0)','a=Segment(A,B)','b=Segment(B,C)'],[['In hundreds of millions','x(C)'],['Value','x(C)*10^8']],[-1,+sum[1]===7?4:55,-1,1]);
 }
 if((code==='9-36'||code==='9-9')&&t.includes('Show that')){
  const src=raw.split('$')[1]?.split('=')[0];
  if(src){
   const x=plain(src.replace(/(\d+)\\frac(\d)(?:\{(\d+)\}|(\d))/g,(_,a,b,c,d)=>'('+a+'+'+b+'/'+(c||d)+')'));
   const m=arithmetic(x);
   if(m)return [{...m,label}];
  }
 }
 const quadratic=t.match(/(?:quadratic sequence).*?(\d+),(\d+),(\d+),(\d+)/i);
 if(quadratic){
  const v=quadratic.slice(1).map(Number);
  return build('First and second differences',[...v.map((x,i)=>integer('Term '+(i+1),x)),['Trial term',t.includes('tenth')?10:5,1,15,1]],
   ['A=(1,@0)','B=(2,@1)','C=(3,@2)','D=(4,@3)'],[['Second difference 1','@2-2*@1+@0'],['Second difference 2','@3-2*@2+@1'],['Term','f(@4)']],
   [-1,11,-70,240],['f(x)=@0+(x-1)*(@1-@0)+(x-1)*(x-2)*(@2-2*@1+@0)/2','P=(@4,f(@4))']);
 }
 if(t.includes('1,3,1,3,1,3'))return build('Compare the jumps',[integer('Odd positions',1),integer('Even positions',3)],['s=Polyline((1,@0),(2,@1),(3,@0),(4,@1),(5,@0),(6,@1))'],[['First jump','@1-@0'],['Second jump','@0-@1']],[0,7,-1,5]);
 if(t.includes('bearing of')&&t.includes('21\\\\p'))return build('Vector bearing',[integer('East',21),['Bearing (°)',7,1,80,1]],['O=(0,0)','r=Ray(O,(sin(@1°),cos(@1°)))','l: x=@0'],[['North','@0/tan(@1°)']],[-30,85,-20,210],['P=Intersect(r,l)']);
 if(code==='9-21'&&t.includes('tfrac34'))return build('Make x the subject',[integer('Trial G',3)],['f(x)=3*pi*x^2/4','g(x)=@0'],[['Positive x','sqrt(4*@0/(3*pi))'],['Negative x','-sqrt(4*@0/(3*pi))']],[-4,4,-1,15]);
 if(code==='11-36'){
  if(t.includes('to3x+8'))return build('Function input',[integer('Input',7)],['f(x)=3*x+8','P=(@0,f(@0))'],[['Output','f(@0)']],[-3,10,-4,40]);
  if(t.includes('ff(4)'))return build('Two compositions',[integer('Input',4)],['f(x)=x^2','g(x)=1-3*x'],[['f(f(x))','f(f(@0))'],['g(g(x))','g(g(@0))']],[-6,6,-18,35],['a(x)=f(f(x))','b(x)=g(g(x))']);
  if(t.includes('f(-2)=19'))return build('Match the given point',[['Trial k',0,-20,20,1],integer('Second input',17)],['f(x)=3*x^2+@0','P=(-2,19)'],[['k','19-3*(-2)^2'],['Value at second input','3*@1^2+19-3*(-2)^2']],[-6,6,-2,30]);
 }
 if(code==='fm-10-48'){
  const m=t.match(/A\((\d+),(-?\d+)\) to B\((\d+),(\d+)\)/);
  const r=t.match(/AP:PB=(\d+):(\d+)/);
  if(m)return build(r?'Divide a segment':'Perpendicular bisector',m.slice(1).map((x,i)=>[['A x','A y','B x','B y'][i],+x,-15,15,1]).concat(r?[integer('AP parts',+r[1]),integer('PB parts',+r[2])]:[]),
   ['A=(@0,@1)','B=(@2,@3)','s=Segment(A,B)'],[['x','x(P)'],['y','y(P)']],[-3,16,-6,10],r?['P=((@5*@0+@4*@2)/(@4+@5),(@5*@1+@4*@3)/(@4+@5))']:['P=Midpoint(A,B)','l=PerpendicularBisector(A,B)']);
 }
 if(code==='fm-11-44'){
  const m=t.match(/(sin|cos)\^2 (\d+)°/);
  if(m)return build('Principal square root',[['Angle (°)',+m[2],0,360,1]],['f(x)=sqrt('+(t.includes('1-')?'1-':'')+m[1]+'(x°)^2)','P=(@0,f(@0))'],[['Value','f(@0)']],[-10,370,-.2,1.2]);
 }
 if(code==='9-23'&&/interior.*exterior|exterior.*interior/i.test(t)&&/times|quarter|ratio/.test(t)){
  const k=t.includes('five times')?5:t.includes('quarter')?4:t.includes('three times')?3:t.includes('11 times')?11:t.includes('14:1')?14:0;
  if(k)return build('Interior and exterior angles',[integer('Ratio',k),['Trial sides',5,3,50,1]],['f(x)=180-360/x','g(x)=@0*360/x','p: x=@1'],[['Interior','f(@1)'],['Exterior','360/@1'],['Sides','2*(@0+1)']],[0,35,0,220]);
 }
 if(t.includes('lines of symmetry')&&/square|rectangle/.test(t)){
  const square=!t.includes('non-square');
  return build('Rotational symmetry',[['Turn (°)',0,0,360,15]],['O=(0,0)','A=(-3,'+(square?-3:-2)+')','B=(3,y(A))','C=(3,-y(A))','D=(-3,-y(A))','p=Polygon(A,B,C,D)','q=Rotate(p,@0°,O)'],[],[-7,7,-5,5],['g: x=0','h: y=0',...(square?['u: y=x','v: y=-x']:[])],false);
 }
 return [];
}
