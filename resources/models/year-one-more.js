// Coordinates, laws and data are tied to the numbered chapter / slide / question.
// No prompt text is evaluated by GeoGebra.
import {model,graph,knob,sym} from './dynamics-tools.js';
const plane=(...args)=>({...model(...args),axes:true});
const vary=(name,v,r=10,step=.1)=>knob(name,v,r,-r,step);
const xParam=(v=1,r=10)=>vary('x',v,r);
const coords=p=>[['x of '+p,'x('+p+')'],['y of '+p,'y('+p+')']];
const points=(list,start=65)=>list.map((xy,i)=>String.fromCharCode(start+i)+'=('+xy+')');
const windowOf=(rows,margin=2)=>[0,1].flatMap(i=>[Math.min(0,...rows.map(r=>r[i]))-margin,Math.max(0,...rows.map(r=>r[i]))+margin]);
const probe=(title,commands,features,values,b=sym(8),x=1)=>plane(title,[xParam(x,Math.max(Math.abs(b[0]),b[1]))],b,[...commands,'guide: x=@0'],values,'',features);
const meet=(l,m,b,p='P',extra=[],values=[])=>probe('Intersect the lines',['l: '+l,'m: '+m],[p+'=Intersect(l,m)',...extra],[...coords(p),...values],b);
const rise=(a,b,c,d)=>plane('Gradient and intercept',[vary('Second ordinate',d,Math.abs(d)+4)],windowOf([[a,b],[c,d]],4),
 ['A=('+[a,b]+')','B=('+c+',@0)','l=Line(A,B)'],[['Gradient','g'],['Intercept','y(A)-g*x(A)']],'',
 ['s=Segment(A,(x(B),y(A)))','r=Segment(B,(x(B),y(A)))','g=(y(B)-y(A))/(x(B)-x(A))']);
const slope=(x,y,m)=>plane('Line through a point',[vary('Gradient',m)],windowOf([[x,y]],6),['P=('+[x,y]+')','l: y-y(P)=@0*(x-x(P))'],
 [['Intercept','y(P)-@0*x(P)']],'',['Q=(x(P)+1,y(P)+@0)','A=(0,y(P)-@0*x(P))']);
const standard=(a,b,c)=>plane('Standard form',[vary('a',a),vary('b',b),vary('c',c,20)],sym(9),['l: @0*x+@1*y+@2=0'],
 [['Gradient','-@0/@1'],['Intercept','-@2/@1']],'A zero coefficient of y gives a vertical line when a is nonzero.',['A=(0,-@2/@1)','B=(1,-(@2+@0)/@1)']);
const normal=(x,y,m,c)=>plane('Perpendicular through P',[vary('Gradient',m)],windowOf([[x,y]],4),['l: y=@0*x+('+c+')','P=('+[x,y]+')'],
 [['Perpendicular gradient','-1/@0'],['Intercept','y(P)+x(P)/@0']],'',['h=PerpendicularLine(P,l)','M=Intersect(l,h)','s=Segment(P,M)']);
const reflection=(p,l,params,b)=>plane('Reflect P in the line',params,b,['P=('+p+')','l: '+l],coords('Q'),'',
 ['h=PerpendicularLine(P,l)','M=Intersect(l,h)','Q=(2*x(M)-x(P),2*y(M)-y(P))','s=Segment(P,Q)']);
function lines(n,q){
 if(n===2)return [
  meet('y=4*x+7','3*y=2*x-1'),meet('y=5*x-1','3*x+7*y=11'),meet('2*x-5*y=-1','5*x-7*y=14'),
  ...[80,200,125].map(a=>plane('Extract square factors of '+a,[knob('Trial factor',1,15,1,1)],[-1,17,-1,17],
   ['l: x=sqrt('+a+')','P=(@0,sqrt('+a+')/@0)'],[['Remaining radicand',a+'/@0^2'],['Square root','sqrt('+a+')']],'Find the largest factor whose square divides the radicand.')),
  standard(6,3,-15),standard(2,-5,-9),standard(3,-7,12)];
 if(n===5)return plane('Test the three points',[vary('Constant',5)],sym(7),['l: 2*x+y=@0','A=(0,5)','B=(3,2)','C=(3,-1)'],[...'ABC'].map(p=>[p+' distance','Distance('+p+',l)']));
 if(n===6)return [meet('y=3*x+2','x=5',[-3,9,-2,21]),meet('2*x+y=5','y=0')];
 if(n===9)return [rise(1,4,3,10),rise(5,7,8,1),rise(2,2,-1,10),plane('Test collinearity',[vary('Third ordinate',8,12)],[-1,13,-1,12],
  ['A=(3,4)','B=(5,5)','C=(11,@0)'],[['Deviation','Distance(C,l)']],'',['l=Line(A,B)'])];
 if(n===10)return plane('Vary the second ordinate',[vary('a',-4,10)],[-2,8,-11,2],['A=(2,-5)','B=(4,@0)','l=Line(A,B)'],[['Gradient','(@0+5)/2']],'Compare with the line of gradient −1 through A.',['m: y+5=-(x-2)']);
 if(n===11)return plane('Unit change in x',[vary('m',2),vary('c',1),xParam()],sym(9),['f(x)=@0*x+@1','A=(@2,f(@2))','B=(@2+1,f(@2+1))'],
  [['Rise','y(B)-y(A)'],['Intercept','f(0)']],'',['s=Segment(A,(x(B),y(A)))','r=Segment(B,(x(B),y(A)))','C=(0,f(0))']);
 if(n===14)return [probe('Vertical line',['l: x=-4'],['A=(-4,0)'],[['Horizontal gap','abs(@0+4)']]),plane('Normal vector',[xParam()],sym(7),['l: 2*x+y=4','P=(@0,4-2*@0)'],
  [['Dot product','2*1+1*(-2)']],'',['v=Vector(P,(x(P)+2,y(P)+1))','u=Vector(P,(x(P)+1,y(P)-2))'])];
 if(n===17){
  if(q===8)return rise(5,0,0,2);
  if(q===9)return standard(2,3,4);
  if(q===10)return plane('Match gradient and intercept',[vary('a',1),vary('c',2,15)],sym(9),['P=(0,5)','l: @0*x-2*y+@1=0'],[['Gradient','@0/2'],['Intercept','@1/2']],'',['m: y=3*x+5']);
 }
 if(n===18&&q===11)return meet('y=6-2*x','5*x-8*y-15=0');
 if(n===18&&q===12)return plane('Match the intersection',[vary('a',-5,35,.5)],[-9,4,-21,9],['l: y=3*x-7','m: @0*x+4*y-17=0','h: x=-3'],
  [['b','y(P)'],['Residual','@0*x(P)+4*y(P)-17']],'',['P=Intersect(l,h)','Q=Intersect(m,h)']);
 if(n===20)return slope(3,5,2);
 if(n===21)return [[1,2,3],[3,0,5],[-3,4,2],[1,-5,.5],[-4,-4,9]].map(a=>slope(...a));
 if(n===23){
  if(q===3)return rise(7,2,9,-8);
  if(q===5||q===6)return plane('Match both points',[vary('a',q===5?2:-2,5),q===5?vary('c',-15,35):vary('b',5)],q===5?[-6,17,-2,10]:[-38,10,-5,12],
   q===5?['A=(@0,4)','B=(3*@0,3)','l: x+6*y+@1=0']:['A=(7*@0,5)','B=(3*@0,3)','l: x+@1*y=12'],
   [['Gap at A','Distance(A,l)'],['Gap at B','Distance(B,l)']],'',['h=Line(A,B)']);
 }
 if(n===24)return meet('y=3*x','x+2*y=4',[-2,7,-2,5],'P',['Q=Intersect(m,xAxis)'],coords('Q'));
 if(n===25)return probe('Two points and an intersection',['A=(-1,3)','B=(11,12)','m: 3*y+4*x=30'],['l=Line(A,B)','P=Intersect(l,m)'],[['Gradient','(y(B)-y(A))/(x(B)-x(A))'],...coords('P')],[-4,15,-3,15]);
 if(n===26&&q===6)return probe('Cross the vertical axis',['A=(-3,-5)','B=(4,9)'],['l=Line(A,B)','G=Intersect(l,yAxis)'],coords('G'),sym(11));
 if(n===26&&q===9)return meet('y=4*x-10','y=x-1',sym(8),'T',['h: 3*(y-y(T))=-2*(x-x(T))'],[['Intercept','y(T)+2*x(T)/3']]);
 if(n===27&&q===14)return probe('Join two intercepts',['l: y=4*x+5','m: y=-3*x-15'],['C=Intersect(l,yAxis)','D=Intersect(m,xAxis)','h=Line(C,D)'],[['Gradient','-y(C)/x(D)'],['Intercept','y(C)']]);
 if(n===27&&q===16)return meet('y=-2*x+1','y=x+7',sym(8),'L',['M=(-3,1)','h=Line(L,M)'],[['Gradient','(y(L)-1)/(x(L)+3)']]);
 if(n===29)return [2,-3,.25,5,-2/7,7/5,0].map(m=>normal(0,0,m,0));
 if(n===30)return [normal(9,10,3,2),probe('Perpendicular at B',['A=(1,3)','B=(3,-1)','l=Line(A,B)'],['h=PerpendicularLine(B,l)','P=Intersect(h,xAxis)'],coords('P')),
  plane('Compare gradients',[vary('First gradient',.5)],sym(7),['l: y=@0*x','m: 2*x-y+4=0'],[['Difference','@0-2'],['Product','2*@0']])];
 if(n===31)return [meet('y=2*x','y=-x/2+4',sym(6),'A'),normal(4,7,2,2)];
 if(n===32&&q===7)return plane('Parallel through the origin',[vary('Constant',1)],sym(5),['l: 2*x-3*y=@0','O=(0,0)'],[['Gap','Distance(O,l)']],'',['m=Line(O,l)']);
 if(n===33&&q===9)return plane('Compare the two lines',[vary('Last ordinate',2)],sym(10),['A=(-3,0)','B=(3,-2)','C=(1,8)','D=(-1,@0)','l=Line(A,B)','m=Line(C,D)'],
  [['Gradient AB','-2/6'],['Gradient CD','(8-@0)/2'],['Product','-2/6*(8-@0)/2']]);
 if(n===34){
  const args=[vary('p₁',3,5),vary('q₁',4,5),vary('p₂',-4,5),vary('q₂',3,5),vary('p₃',0,5),vary('q₃',-5,5)],tri=['A=(@0,@1)','B=(@2,@3)','C=(@4,@5)','tri=Polygon(A,B,C)'];
  return [reflection('3,4','3*x+4*y=@0',[knob('Constant',50,65)],[-2,11,-2,12]),reflection('1,0','y=@0*x',[vary('m',2)],sym(2)),
   plane('Three medians',args,sym(7),[...tri,'D=Midpoint(B,C)','E=Midpoint(A,C)','F=Midpoint(A,B)','l=Line(A,D)','m=Line(B,E)'],[...coords('G'),['Distance to CF','Distance(G,h)']],'',['G=Intersect(l,m)','h=Line(C,F)']),
   plane('Perpendicularity and equal radii',args,sym(9),[...tri,'H=(@0+@2+@4,@1+@3+@5)','O=(0,0)'],
    [['AH · BC','@4^2+@5^2-@2^2-@3^2'],['BH · AC','@4^2+@5^2-@0^2-@1^2'],['CH · AB','@2^2+@3^2-@0^2-@1^2']],'',['l=Line(A,H)','m=Line(B,H)','h=Line(C,H)','k=Circle(O,A)'])];
 }
 if(n===39)return meet('y=x-3','x+2*y=12',[-2,10,-5,8],'P',['Q=(0,6)','R=(0,-3)','tri=Polygon(P,Q,R)'],[['Area','Area(tri)'],['PQ','Distance(P,Q)']]);
 if(n===40&&q===7)return cut(0,0,34,'y=4-3*x');
 if(n===41&&q===12)return plane('Triangle OAB',[vary('Second gradient',3)],[-9,12,-3,18],['P=(-4,14)','O=(0,0)','l: 4*(y-14)=-(x+4)','m: y=@0*x'],
  [...coords('A'),...coords('B'),['Area','Area(tri)']],'',['A=Intersect(l,yAxis)','B=Intersect(l,m)','tri=Polygon(O,A,B)']);
 return linearData(n,q);
}
function linearData(n,q){
 if(n===45)return graph('Temperature against altitude',[knob('Altitude',250,420)],[-30,430,-18,80],['A=(0,70)','B=(250,20)','l=Line(A,B)','v: x=@0','P=Intersect(l,v)'],
  [['Gradient','(20-70)/250'],['Intercept','70'],['Temperature','y(P)'],['Zero at','x(Z)']],'Values above 250 use extrapolation.',['Z=Intersect(l,xAxis)']);
 if(n===46)return graph('Population after 2017',[knob('Years',1,20,0,1),vary('Annual increase',150,300,1) ],[-1,21,19000,33000],['f(x)=26000+@1*x','P=(@0,f(@0))'],[['Year','2017+@0'],['Population','f(@0)']],'Compare different assumptions about annual growth.');
 if(n===47&&q===3)return graph('Electricity cost',[knob('Kilowatt hours',65,120,0,1)],[-5,120,40,62],
  points([[0,45],[15,46.8],[40,49.8],[60,52.2],[80,54.6],[110,58.2]]).concat('v: x=@0'),
  [['Cost per unit','(58.2-45)/110'],['Fixed cost','45'],['Cost','y(P)']],'',['l=Line(A,F)','P=Intersect(l,v)']);
 if(n===48&&q===6)return graph('Temperature conversion',[vary('Fahrenheit',101.3,120)],[-50,55,-50,125],['A=(20,68)','B=(9,48.2)','h: y=@0'],
  [['Gradient','(68-48.2)/11'],['Intercept','y(I)'],['Celsius','x(P)'],['Equal readings','x(D)']],'',['l=Line(A,B)','P=Intersect(h,l)','I=Intersect(l,yAxis)','m: y=x','D=Intersect(l,m)']);
 if(n===49&&q===8)return graph('Height and foot length',[knob('Foot length',26.5,29,22,.1)],[22,29,155,190],
  points([[24,165],[27,177],[23,161],[25,171],[26,170],[28,182]]).concat('v: x=@0'),
  [['Gradient','(177-165)/(27-24)'],['Intercept','165-24*(177-165)/(27-24)'],['Height','y(P)']],'Use the six visible crosses and the marked points A and B.',['l=Line(A,B)','P=Intersect(l,v)']);
 if(n===49&&q===9)return meet('y=-3*x/4+35','y=2*x/3+1',[-4,50,-3,41]);
}

const circleBounds=(x,y,r2)=>windowOf([[x-Math.sqrt(r2),y-Math.sqrt(r2)],[x+Math.sqrt(r2),y+Math.sqrt(r2)]]);
const cut=(x,y,r2,l)=>plane('Circle and line',[knob('Squared radius',r2,2*r2,1,1)],circleBounds(x,y,2*r2),
 ['M=('+[x,y]+')','k=Circle(M,sqrt(@0))','l: '+l],[...coords('A'),...coords('B'),['Centre to line','Distance(M,l)'],['Radius','sqrt(@0)']],
 'Compare the centre-to-line distance and the radius. A repeated point indicates tangency.',['A=Intersect(k,l,1)','B=Intersect(k,l,2)','s=Segment(A,B)']);
export function moreModels(c,n,q,t,label){
 const result=c===5?lines(n,q):c===6?circles(n,q):null;
 const items=result?[result].flat():[];
 return items.map((m,i)=>({...m,label:items.length>1?label+' · '+(i+1):label}));
}

const theta=()=>knob('Position in degrees',35,360,0,1);
const radial=(x,y,r2)=>plane('Centre and radius',[theta()],circleBounds(x,y,r2),
 ['k: (x-('+x+'))^2+(y-('+y+'))^2='+r2,'P=('+x+'+sqrt('+r2+')*cos(@0°),'+y+'+sqrt('+r2+')*sin(@0°))'],
 [...coords('M'),['Radius','Distance(P,M)']],'',['M=Center(k)','s=Segment(P,M)']);
const complete=(a,b,c)=>plane('Complete both squares',[vary('x coefficient',a,24),vary('y coefficient',b,24),vary('Constant',c,Math.max(25,Math.abs(c)+10),1)],
 circleBounds(-a/2,-b/2,(a*a+b*b)/4-c),['k: x^2+y^2+@0*x+@1*y+@2=0'],
 [...coords('M'),['Radius squared','(@0^2+@1^2)/4-@2'],['Radius','sqrt((@0^2+@1^2)/4-@2)']],'A negative squared radius gives no real circle.',['M=(-@0/2,-@1/2)','P=(x(M)+sqrt((@0^2+@1^2)/4-@2),y(M))','s=Segment(P,M)']);
function diameter(x,y,u,v,names='ABM',mode='circle'){
 const [a,b,m]=names,dx=u-x,dy=v-y,r=Math.hypot(dx,dy)/2;
 const commands=[a+'=('+[x,y]+')',b+'=('+u+',@0)','s=Segment('+a+','+b+')'];
 const features=[m+'=Midpoint('+a+','+b+')'],values=[...coords(m)];
 const isBisector=mode==='bisector'||mode==='both';
 if(mode!=='bisector'){
  features.push('k=Circle('+m+','+a+')');values.push(['Radius squared','Distance('+a+','+m+')^2']);
 }
 if(isBisector){
  features.push('l=PerpendicularBisector('+a+','+b+')');
  values.push(['Bisector gradient','-('+dx+')/(@0-('+y+'))'],['Intercept','y('+m+')+x('+m+')*('+dx+')/(@0-('+y+'))']);
 }
 if(mode==='constant'){
  commands.push('h: y=8*x+@1');values.push(['Required b','y('+m+')-8*x('+m+')']);
 }
 if(mode==='test'){
  commands.push('h: x-2*y-10=0');values.push(['Distance to line','Distance('+m+',h)']);
 }
 return plane(isBisector?'Perpendicular bisector':'Midpoint and radius',[vary(b+' ordinate',v,Math.abs(v)+4),...(mode==='constant'?[vary('Trial b',1,3,.01)]:[])],
  circleBounds((x+u)/2,(y+v)/2,r*r),commands,values,'',features);
}
function chord(a,b,v,vertical=false,names='AB',cross=false){
 const [p,q]=names;
 return plane('Centre from a chord',[vary(vertical?'Centre x':'Centre y',v,12)],[-16,15,-19,16],
  [p+'=('+a+')',q+'=('+b+')','s=Segment('+p+','+q+')','h: '+(vertical?'x':'y')+'=@0'],
  [...coords('M'),...coords('C'),['Radius squared','Distance(C,'+p+')^2'],...(cross?[...coords('A'),...coords('B')]:[])],'',
  ['M=Midpoint('+p+','+q+')','l=PerpendicularBisector('+p+','+q+')','C=Intersect(h,l)','k=Circle(C,'+p+')',...(cross?['A=Intersect(l,k,1)','B=Intersect(l,k,2)']:[])]);
}
function tangent(x,y,u,v,area=false){
 const r2=(x-u)**2+(y-v)**2;
 return plane('Tangent and radius',[knob('Rotation in degrees',0,180,-180,1)],area?[-23,23,-22,19]:circleBounds(x,y,r2),
  ['C=('+[x,y]+')','k=Circle(C,sqrt('+r2+'))','P=Rotate(('+[u,v]+'),@0°,C)','r=Segment(C,P)'],
  [['CP squared','Distance(C,P)^2'],['Tangent gradient','(x(C)-x(P))/(y(P)-y(C))'],...(area?[['S ordinate','y(S)'],['T abscissa','x(T)'],['Area','Area(tri)']]:[])],'',
  ['l=PerpendicularLine(P,Line(C,P))',...(area?['O=(0,0)','S=Intersect(l,yAxis)','T=Intersect(l,xAxis)','tri=Polygon(O,S,T)']:[])]);
}
function circles(n,q){
 if(n===2){
  const quad=(a,b,c)=>graph('Turning point and discriminant',[xParam(1,14)],[-14,12,-42,26],['f(x)='+a+'*x^2+('+b+')*x+'+c,'P=(@0,f(@0))'],
   [...coords('V'),['Discriminant','('+b+')^2-4*'+a+'*'+c]],'',['h=-('+b+')/(2*'+a+')','V=(h,f(h))','l: x=h']);
  return [quad(1,10,28),quad(1,-6,1),quad(1,-12,0),quad(1,7,0),rise(0,-6,4,3),rise(7,-5,-9,3),rise(-4,-2,5,10),quad(1,-7,14),quad(1,11,8),quad(4,12,9),normal(3,-4,6/5,-1/5)];
 }
 if(n===4)return diameter(2,5,6,7,'ABM','bisector');
 if(n===5)return [diameter(4,7,10,17,'ABM','bisector'),plane('General bisector',['x₁','y₁','x₂','y₂'].map((name,i)=>vary(name,[2,3,7,-2][i])),sym(11),
  ['A=(@0,@1)','B=(@2,@3)','s=Segment(A,B)'],[...coords('M'),['Normal x','@2-@0'],['Normal y','@3-@1']],'Use distinct endpoints.',['M=Midpoint(A,B)','l=PerpendicularBisector(A,B)']),
  plane('Opposite endpoint',[vary('First abscissa',1)],[-3,13,-12,4],['C=(5,-4)','A=(@0,-2)','k=Circle(C,A)'],coords('B'),'',['B=(2*x(C)-x(A),2*y(C)-y(A))','s=Segment(A,B)'])];
 if(n===6&&q===6)return diameter(.75,4/3,-.5,2,'JKM','constant');
 if(n===6&&q===7)return diameter(0,-2,6,-5,'ABM','test');
 if(n===7&&q===2)return diameter(-2,5,2,9,'FGC','both');
 if(n===7&&q===3)return diameter(0,-3,4,-5,'JKP','both');
 if(n===8)return plane('Match the bisector',[vary('q',1,5,.05),vary('b',-18,30,.025)],[-1,12,-7,6],
  ['X=(7,-2)','Y=(4,@0)','s=Segment(X,Y)','l: y=4*x+@1'],
  [['Bisector gradient','3/(@0+2)'],['Midpoint distance','Distance(M,l)']],'',['M=Midpoint(X,Y)','h=PerpendicularBisector(X,Y)']);
 if(n===10)return plane('Displacements from a moving centre',[vary('a',2,6),vary('b',1,6),knob('Radius',4,6,1),theta()],sym(12),
  ['M=(@0,@1)','k=Circle(M,@2)','P=(@0+@2*cos(@3°),@1+@2*sin(@3°))','T=(x(P),@1)','tri=Polygon(M,T,P)'],
  [['Horizontal','x(P)-@0'],['Vertical','y(P)-@1'],['Sum of squares','(x(P)-@0)^2+(y(P)-@1)^2']]);
 if(n===11)return [[0,0,25],[1,2,36],[-3,5,1],[-5,2,49],[-6,0,16],[1,-1,3],[-2,3,8]].map(a=>radial(...a));
 if(n===12)return diameter(5,8,-7,4);
 if(n===13)return diameter(5,-1,13,11);
 if(n===15)return complete(-20,-16,139);
 if(n===16)return complete(-4,6,-12);
 if(n===17&&q===5)return diameter(5,6,-2,2,'PQC');
 if(n===17&&q===6)return plane('Circle through the point',[knob('Trial radius',3,6,.1)],[-4,10,-11,3],['C=(3,-4)','P=(1,-3)','k=Circle(C,@0)'],
  [['CP squared','Distance(C,P)^2'],['CP','Distance(C,P)']],'',['s=Segment(C,P)','h=Circle(C,P)']);
 if(n===18&&q===8)return complete(-4,0,-11);
 if(n===18&&q===9)return complete(-10,4,-20);
 if(n===19&&q===12)return plane('Check P against the equation',[vary('Right-hand side',17,500,1)],[-30,24,-20,34],
  ['k: x^2+y^2+6*x-14*y=@0','P=(7,-14)'],[['Left side at P','x(P)^2+y(P)^2+6*x(P)-14*y(P)'],['Residual','483-@0'],['Comparison Q x','x(Q)'],['Comparison Q y','y(Q)']],
  'Check that P lies on the printed circle before using a diameter. Reveal compares a second circle with the same centre through P.',
  ['C=(-3,7)','h=Circle(C,P)','Q=(2*x(C)-x(P),2*y(C)-y(P))','s=Segment(P,Q)']);
 if(n===19&&q===13)return plane('Possible centres',[vary('k',1,10)],[-12,17,-9,13],
  ['P=(3,4)','C=(@0,0)','k=Circle(C,sqrt(41))'],[['Squared distance','Distance(P,C)^2'],['First k','x(A)'],['Second k','x(B)']],'',
  ['h=Circle(P,sqrt(41))','A=Intersect(h,xAxis,1)','B=Intersect(h,xAxis,2)']);
 if(n===20)return [
  plane('Distance from the origin',[theta()],[-15,10,-16,10],['O=(0,0)','k: x^2+y^2+6*x+8*y=75','P=(-3+10*cos(@0°),-4+10*sin(@0°))','s=Segment(O,P)'],[['Trial distance','Distance(O,P)'],['Minimum','10-Distance(O,C)']],'',['C=Center(k)','h=Line(C,O)','Q=(x(C)+10*3/5,y(C)+10*4/5)']),
  plane('Support line of a unit disc',[knob('a',3,5,.1),knob('b',4,5,.1),vary('Level',2,8)],sym(1.6),['O=(0,0)','k=Circle(O,1)','l: @0*x+@1*y=@2'],
   [['Distance','Distance(O,l)'],['Maximum','sqrt(@0^2+@1^2)']],'',['h: @0*x+@1*y=sqrt(@0^2+@1^2)','P=Intersect(h,k,1)']),
  plane('Nearest points on two circles',[theta()],[-2,9,-2,8],['A=(5,4)','B=(1,1)','k=Circle(A,2)','h=Circle(B,1)','P=(5+2*cos(@0°),4+2*sin(@0°))'],
   [['Trial gap','Distance(P,B)-1'],...coords('Q')],'',['s=Segment(A,B)','Q=(5-2*4/5,4-2*3/5)'])];
 if(n===22)return cut(0,3,29,'y=x+6');
 if(n===23)return cut(0,3,32,'x+y=11');
 if(n===24&&q===7)return cut(2,2,20,'y=2*x-2');
 if(n===24&&q===11)return plane('No intersection',[knob('k',0,5,-1,.01)],sym(5),['l: y=4*x-1','k: x^2+2*x+y^2=@0'],[['Radius squared','1+@0'],['Critical k','Distance(C,l)^2-1']],'Compare the squared radius with the squared distance to the line.',['C=(-1,0)','h=PerpendicularLine(C,l)','P=Intersect(h,l)','d=Circle(C,P)']);
 return circleTheorems(n);
}
function circleTheorems(n){
 if(n===26)return [tangent(3,7,11,1),plane('Two parallel tangents',[vary('Gradient',-3),vary('Trial intercept',3,30)],[-3,11,-10,4],
  ['C=(4,-4)','k=Circle(C,sqrt(10))','l: y=@0*x+@1'],[['Centre to trial line','Distance(C,l)'],['First intercept','a+b'],['Second intercept','a-b']],'',
  ['a=y(C)-@0*x(C)','b=sqrt(10*(1+@0^2))','h: y=@0*x+a+b','j: y=@0*x+a-b'])];
 if(n===27)return chord([-8,-2],[2,-6],-9,false,'PQ');
 if(n===28)return [tangent(3,5,6,9),chord([0,0],[4,2],-1,true)];
 if(n===29)return tangent(-4,1,7,-10,true);
 if(n===30)return chord([2,3],[10,1],-2,false,'RS',true);
 if(n===31||n===32||n===33){
  const list=[];
  if(n===31)list.push(plane('Compare four candidate lines',[knob('Radius',2,4,.1)],sym(4),
   ['O=(0,0)','k=Circle(O,@0)','a: x+y=2','b: y=x-2*sqrt(2)','c: x=sqrt(2)','d: y=sqrt(2)-x'],
   [...'abcd'].map(p=>[p+' distance','Distance(O,'+p+')']),'A tangent has distance from the centre equal to the radius.',
   [...'abcd'].map((p,i)=>'P'+i+'=Intersect('+p+',PerpendicularLine(O,'+p+'))')));
  if(n!==33)for(const first of [true,false]){
   const [a,b]=first?'AB':'PQ';
   list.push(plane('Tangents from an external point',[vary('Trial gradient',-1,20,.05)],[-10,10,-11,13],
    [first?'C=(-4,7)':'C=(0,0)',first?'T=(0,0)':'T=(4,-7)','k=Circle(C,sqrt(13))','l: y-y(T)=@0*(x-x(T))'],
    [['Tangency residual','3*@0^2+56*@0+36'],...coords(a),...coords(b)],'Look for a right angle at each point of contact.',
    ['M=Midpoint(C,T)','h=Circle(M,C)',a+'=Intersect(h,k,1)',b+'=Intersect(h,k,2)','u=Line(T,'+a+')','v=Line(T,'+b+')']));
  }
  if(n!==32)list.push(plane('Fixed ratio of distances',[theta()],[-20,9,-13,19],
   ['A=(5,16)','B=(-4,4)','P=(-7+10*cos(@0°),10*sin(@0°))','s=Segment(A,P)','r=Segment(B,P)'],
   [['AP / BP','Distance(A,P)/Distance(B,P)'],...coords('C'),['Radius','Distance(C,P)']],'',['k: (x-5)^2+(y-16)^2=4*((x+4)^2+(y-4)^2)','C=Center(k)']),
   plane('Compare the two loci',[vary('a',12,22),vary('b',-2,12),knob('k',2,5,1.1)],[-23,25,-17,17],
    ['C=(@0,0)','D=(@1,0)','h: (x+7)^2+y^2=100','j: (x-@0)^2+y^2=@2^2*((x-@1)^2+y^2)'],
    [['k²','@2^2'],['First ratio','(@0+7)/(@1+7)'],['Second ratio','(@0^2+51)/(@1^2+51)'],['Product','(@0+7)*(@1+7)']],
    'Find two distinct points for which both circles coincide.',['M=Center(h)','N=Center(j)']));
  return list;
 }
 if(n===36||n===37)return plane('Circle through three points',[vary('Third ordinate',n===36?9:18,22)],n===36?[-12,10,-6,13]:[-10,16,-5,23],
  [n===36?'A=(-8,1)':'A=(0,2)',n===36?'B=(4,5)':'B=(2,0)',n===36?'C=(-4,@0)':'C=(8,@0)','tri=Polygon(A,B,C)'],
  [...coords('M'),['Squared radius','Distance(M,A)^2'],...(n===36?[['AC² + BC² − AB²','Distance(A,C)^2+Distance(B,C)^2-Distance(A,B)^2'],['CA · CB','(x(A)-x(C))*(x(B)-x(C))+(y(A)-y(C))*(y(B)-y(C))']]:[])],'',
  ['l=PerpendicularBisector(A,B)','m=PerpendicularBisector(A,C)','M=Intersect(l,m)','k=Circle(M,A)']);
 if(n===38)return plane('Right angle at E',[knob('b',3,7,.1,.1)],[-15,5,-14,9],['D=(-12,-3)','E=(-10,@0)','F=(2,-5)','tri=Polygon(D,E,F)'],
  [['DE² + EF² − DF²','Distance(D,E)^2+Distance(E,F)^2-Distance(D,F)^2'],...coords('M'),['Radius squared','Distance(D,M)^2']],'',['M=Midpoint(D,F)','k=Circle(M,D)']);
 if(n===39)return plane('Diameter and negative intercept',[knob('Trial abscissa',-3,-.1,-16,.1)],[-17,15,-4,28],
  ['k: x^2+2*x+y^2-24*y-24=0','A=(-13,17)','B=(11,7)','C=(@0,0)','tri=Polygon(A,B,C)'],
  [...coords('M'),['Radius','Distance(A,M)'],['Midpoint gap','Distance(M,Midpoint(A,B))'],['Trial radius','Distance(M,C)']],'',['M=Center(k)','P=Intersect(k,xAxis,1)','Q=Intersect(k,xAxis,2)']);
 if(n===40)return plane('Incircle of three lines',[knob('t',.6,1.5,.05,.01)],[-1,6,-1,4],
  ['l: 3*y=4*x','h: 4*y+3*x=15','O=(0,0)','A=Intersect(h,xAxis)','B=Intersect(l,h)','tri=Polygon(O,A,B)','C=(2*@0,@0)','k=Circle(C,@0)'],
  [['Radius','@0'],['Third-side distance','Distance(C,h)']],'Compare the radius with the distance to the third side.',['P=Intersect(h,PerpendicularLine(C,h))','s=Segment(C,P)']);
}
