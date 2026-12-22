import {model} from './book-geometry.js';
const small=[-12,12,-8,8];
const guide=(value=0,lo=-10,hi=10,label='Trial x',step=.1)=>[label,value,lo,hi,step];
const graph=(desc,cmds,bounds=small,params=[guide(0,bounds[0],bounds[1])],features=[],note='Move the guide to compare the coordinates.')=>
 model(desc,params,bounds,[...cmds,'probe=Line((@0,0),(@0,1))'],features,note,true);
function functions(n){
 if(n===31)return [
  {...model('Fit the cosine graph',[guide(1,-3,3,'Trial a',.1),guide(0,-360,360,'Trial b (degrees)',1)],[-8,368,-3.4,3.4],
   ['f(x)=If(x>=0 && x<=360,2.5*cos((x-60)°))','g(x)=If(x>=0 && x<=360,@0*cos((x+@1)°))'],['P=(60,f(60))','Q=(240,f(240))'],
   'Match the curve on the printed degree scale.',true),independentAxes:true,readouts:[['Gap at zero','g(0)-f(0)'],['Gap at 60°','g(60)-f(60)']]},
  {...model('Transform the given minimum',[guide(2,.5,4,'Input multiplier',.1),guide(-7,-10,10,'Vertical shift')],[-2,10,-6,9],
   ['A=(4,5)'],['B=(x(A)/@0,y(A))','C=(x(A),y(A)+@1)'],'Apply each change separately to A. B uses the input multiplier and C uses the vertical shift.',true),
   readouts:[['B x','x(B)'],['B y','y(B)'],['C x','x(C)'],['C y','y(C)']]}];

 const pairs={
  1:['(3*x-5)/4','sqrt(19-x)'],2:['2*x-3','x/(3*x+1)'],3:['4-3*x','1/(1-2*x)'],
  4:['(x-4)^2','4/(x+3)'],5:['5*x-7','5*x/(x+4)'],6:['x^2+6','x-10','(2*x-4)/x'],
  7:['3/(x-2)','x+4'],8:['@1/x','If(x!=0,2-3*x^4)','3*x/(2-x)'],
  10:[null,'If(x>=-3,x^2+6*x)'],12:['x/(4*x-3)','x-5'],15:['x^2-4','2*x+1'],
  16:['If(x>0,1+1/x)','If(x>0,(x+1)/2)'],18:['x+25','x^2-12*x','If(x<=6,f(g(x)))'],
  19:['If(x>0,sqrt(x^2+@1^2)/x)','If(x>0,x^2)'],21:['3*x-2','If(x>=5,2*x^2-20*x+9)'],
  22:['2/(3*x-5)','5*x^2-20*x+23'],23:[null,'11/(2*x-5)','If(x>=0,x^2+4)'],
  26:['x^2-2*x','x+3','If(x>=-2,f(g(x)))'],29:['If(x<=4,x^2-8*x+5)'],30:['If(x<=2,3*x^2-12*x+7)']
 };
 if(pairs[n]){
  const cmds=pairs[n].map((f,i)=>f?'fgh'[i]+'(x)='+f:null).filter(Boolean);
  const params=[guide([8,19].includes(n)?1:0,-15,15)];
  if(n===8||n===19)params.push(n===8?guide(1,1,10,'k',1):guide(2,1.1,8,'k'));
  const bounds={1:[-12,22,-10,12],6:[-17,17,-14,20],8:[-35,35,-50,15],10:[-15,15,-13,13],18:[-15,25,-40,32],21:[-20,26,-46,20],29:[-17,17,-15,15]}[n];
  return graph('Function notation',cmds,bounds,params,[],'Compare the functions at the same input. Observe any restrictions in the question.');
 }
 const point={13:[3,-4],14:[-6,-4],24:[4,3],25:[6,5],27:[4,6],28:[-3,4],33:[-9,15],34:[3,5]}[n];
 if(point){
  const [x,y]=point;
  // A turning point alone does not determine a curve. Transform just the
  // supplied point and allow the teacher to test the stated stretches.
  return model('Transform the given point',[guide(1,-5,5,'Horizontal factor',.05),guide(1,-5,5,'Vertical factor',.05),
   guide(0,-10,10,'Horizontal shift'),guide(0,-10,10,'Vertical shift')],[-24,24,-21,21],
   ['A=('+x+','+y+')','B=(@0*x(A)+@2,@1*y(A)+@3)'],[],
   'A is the original turning point. Test how each transformation moves B. The full curve is unspecified.',true);
 }
 if(n===9)return graph('Printed parabolas',['f(x)=If(x>=-2 && x<=4,(x-1)^2-4)','g(x)=If(x>=-5 && x<=1,(x+2)^2-4)']);
 if(n===11||n===20)return model('Sine graph',[guide(0,0,360,'Angle (°)',1)],[-1,13,-4.5,5],
  ['f(x)=If(x>=0 && x<=12,sin(30*x*pi/180))','A=(@0/30,f(@0/30))'],
  n===11?['g(x)=If(x>=0 && x<=12,sin((30*x+90)*pi/180))','h(x)=If(x>=0 && x<=12,sin(15*x*pi/180)+3)']:
   ['g(x)=If(x>=0 && x<=12,2*sin((30*x+30)*pi/180))'],'Each horizontal unit represents 30°.',true);
 if(n===17)return model('Piecewise graph',[guide(1,-2,2,'Horizontal factor',1),guide(1,-2,2,'Vertical factor',1)],small,
  ['A=(-2,-1)','B=(1,3)','C=(4,-1)','l1=Segment(A,B)','l2=Segment(B,C)',
   'D=(-2*@0,-@1)','E=(@0,3*@1)','F=(4*@0,-@1)','l3=Segment(D,E)','l4=Segment(E,F)'],[],
  'Vary the factors to test each transformation of ABC.',true);
 if(n===32){
  const data=[[1,3,1.33,1.85,1.66,.8,2,0],[2,0,2.65,-1.5,3.34,-3,4,-3],[4,-3,4.66,-3,5.35,-1.5,6,0],[6,0,6.34,.8,6.67,1.85,7,3]];
  const component=(points,i)=>'('+points[i]+'*(1-t)^3+3*'+points[i+2]+'*t*(1-t)^2+3*'+points[i+4]+'*t^2*(1-t)+('+points[i+6]+')*t^3)';
  return model('Transform the printed curve',[guide(0,-3,3,'Horizontal shift'),guide(1,-2,2,'Vertical factor')],[-3,12,-8,8],
   data.map((p,i)=>'arc'+i+'=Curve('+component(p,0)+'+@0,'+component(p,1)+'*@1,t,0,1)'),[],
   'Reset restores the four cubic segments from the booklet.',true);
 }
}
function simultaneous(n){
 const pairs={
  10:['3*x+5*y=6','7*x-5*y=-11'],12:['4*x+2*y=9','x-4*y=9'],13:['x+y=15','7*x-5*y=3'],14:['3*x+y=13','x-2*y=9'],
  15:['4*x+5*y=4','2*x-y=9'],16:['x+2*y=-0.5','3*x-y=16'],17:['7*x+3*y=20','3*x+5*y=3'],18:['3*x+5*y=3.1','6*x+3*y=3.75'],
  19:['3*x+2*y=15','10*x-4*y=2'],20:['5*x+4*y=-2','2*x-y=4.4'],25:['7*x-2*y=34','3*x+5*y=-3'],27:['7*x+2*y=5.5','3*x-5*y=17'],
  28:['3*x-5*y=25','4*x+3*y=14'],29:['x+2*y=15','4*x-6*y=4'],30:['2*x+9*y=14.5','7*x+3*y=8'],
  31:['3*x*y-y^2=8','x-2*y=1'],32:['2*x^2+3*y^2=14','x=2*y-3'],35:['2*x^2+3*y^2=11','x=3*y-1'],
  36:['y=7-2*x','x^2+y^2=34'],37:['2*x^2+3*y^2=5','y=2*x+1'],38:['2*y^2+x^2=-6*x+42','2*x+y=-3'],
  39:['y=x+2','x^2+y^2-2*y=24'],40:['x^2-x+y^2=10','x-y=-4']
 };
 if(pairs[n])return graph('Simultaneous equations',pairs[n],n===13?[-5,16,-5,16]:small);
 switch(n){
 case 6:return graph('Triangle angles',['f(x)=30+4*x+10+x+20','g(x)=180'],[-100,150,-20,220],[guide(0,0,40)]);
 case 7:return graph('Angles on straight lines',['f(x)=4*x+15+30*x-5','g(x)=180','h(x)=20*x+45'],[-110,110,-10,200],[guide(0,0,6)]);
 case 8:return model('Tile border',[guide(1,1,30,'Trial tile width')],[-10,135,-12,82],['rim=Polygon((0,0),(123,0),(123,67),(0,67))',
   'inside=Polygon((@0,@0),(123-@0,@0),(123-@0,67-@0),(@0,67-@0))'],[],'Four tile lengths and one width span the 123 cm side. Two lengths and one width span 67 cm.');
 case 21:return graph('Perimeters',['f(x)=6*(x-1)','g(x)=2*(x+5)+2*x-3'],[-20,40,-4,56],[guide(2,2,15)]);
 }
}
function inequalities(n){
 const parts={1:['4*x+5','12','y'],2:['5*x-7','2'],3:['4*x-13','x+8','y'],4:['3*x+15','8*x+3'],5:['7*x+6','12*x+14','w'],
  6:['5*x-4','39'],7:['-8','2*x','y','2'],8:['2*x','31-3*x','q'],9:['3-4*x','11'],10:['7','4*x-1','x','17'],11:['-2','x','n','3'],
  12:['-7','2*x-3','x','5'],13:['4*x+7','2'],14:['2*x+7','4'],27:['x^2+2*x','6*x+5'],28:['4*x^2-5*x-6','0'],29:['5*x^2-17*x','40','y'],30:['6*x^2+37*x','35']}[n];
 if(parts){
  const [f,g,v='x',h]=parts;
  return graph('Compare the expressions',['f(x)='+f,'g(x)='+g,...h?['h(x)='+h]:[]],
   [-34,34,-22,49],[guide(0,-15,15,'Trial '+v)],[],
   'Read the horizontal coordinate as '+v+'. Use the inequality signs in the question to compare the heights.');
 }
 const regions={
  15:['region=Polygon((0,1),(2,1),(2,3),(0,3))'],16:['x=6','y=2','y=x+1'],17:['x=1.5','y=x','x+y=6'],
  18:['y=2*x','4*x+3*y=12','y=-3','x=4'],19:['x=4','y=-2','y=x'],
  20:['region=Polygon((-3,-2),(1,-2),(1,6))'],21:['x=0','y=0','x+y=4','3*y=2*x+6','4*x+3*y=24'],
  22:['region=Polygon((-1,-1),(-1,4.5),(8/3,8/3))'],23:['region=Polygon((-2.5,-3),(4,-3),(-1/3,4/3))'],
  24:['region=Polygon((-1,-7/3),(-1,5),(4.5,-0.5))'],25:['region=Polygon((-1,6),(9,6),(4,1))'],
  26:['2*x+y=6','2*y=5*x+1','3*y+2*x=4']
 };
 return model('Region boundaries',[guide(0,-8,10,'Point x'),guide(0,-8,10,'Point y')],[-10,12,-9,11],
  [...regions[n],'P=(@0,@1)'],[],'Move P across a boundary. Decide which side satisfies the printed condition.',true);
}
function lines(n){
 const fixed={1:['A=(5,-4)','B=(13,1)','s=Segment(A,B)','y=2-3*x'],3:['f(x)=If(x>=-2 && x<=3,7-4*x)'],
  4:['lineA=Line((0,4),(2,0))'],5:['lineA=Line((0,-2),(2,4))'],6:['lineA=Line((-4,3),(4,-1))'],
  7:['lineA=Line((-2.5,4),(1.5,-4))'],8:['lineA=Line((-2,-2),(2,4))'],9:['lineA=Line((0,-1),(2,2))'],
  10:['f(x)=If(x>=-2 && x<=4,(10-5*x)/2)'],11:['5*x+2*y=7'],12:['5*y+2*x=7'],13:['2*y+7*x=10'],
  16:['A=(1,-1)','B=(4,7)','lineA=Line(A,B)'],17:['A=(-3,5)','B=(1,2)','lineA=Line(A,B)','y=3*x+5','6*y+2*x=1'],
  18:['x+2*y=4','A=(-1,-7)','B=(7,9)','lineA=Line(A,B)'],19:['A=(5,8)','B=(9,-4)','lineA=Line(A,B)','y=-4*x+5'],
  20:['y=6-2*x','A=(4,7)'],21:['2*y=6*x-5','A=(9,-1)'],22:['y=7-4*x','A=(-3,1)','B=(2,-2)','lineA=Line(A,B)','C=(-6,4)'],
  23:['B=(10,19)','D=(2,7)','s=Segment(B,D)'],24:['P=(-1,6)','Q=(5,-4)','s=Segment(P,Q)'],
  25:['B=(-1,5)','C=(2,10)','s=Segment(B,C)'],26:['M=(6,-11)','2*y+7*x=20'],
  27:['A=(-6,2)','B=(5,3)','lineA=Line(A,B)','x=-1'],31:['5*x+10*y=8','A=(8,6)','x=-3'],
  32:['A=(4,37)','3*y=2*x+12'],34:['f(x)=8*x^2-14*x-6','A=(@0,f(@0))'],35:['A=(-4,6)','B=(2,3)','D=(-1,8)','s=Segment(A,B)','u=Segment(A,D)'],
  36:['A=(-5,2)','B=(3,5)','s=Segment(A,B)']};
 if(fixed[n]){
  const bounds={1:[-6,18,-8,8],3:[-15,15,-10,18],10:[-13,13,-7,13],18:[-12,12,-10,12],19:[-6,14,-7,12],23:[-12,24,-3,23],
   25:[-11,11,-4,14],26:[-15,15,-16,5],32:[-25,40,-5,45],34:[-23,23,-18,20],35:[-10,10,-3,12]}[n];
  const g=graph('Coordinate grid',fixed[n],bounds);
  if(n===1)return [g,graph('Test the point',['y=2-3*x','C=(100,-302)'],[93,107,-310,-292],[guide(100,93,107)])];
  return g;
 }
 if(n===14)return [graph('Point and gradient',['A=(0,5)','B=(@0,5-3*@0)','lineA=Line(A,B)'],small,[guide(1,.1,4)]),inequalities(16)];
 const trials={
  2:[['A=(6,4)','B=(17,@0)','mid=Midpoint(A,B)','y=15'],guide(4,-10,36,'Trial j',1),[-12,35,-10,40]],
  15:[['A=(-3,11)','B=(47,@0)','mid=Midpoint(A,B)','y=-19'],guide(11,-65,20,'Trial b',1),[-35,80,-70,25]],
  28:[['4*y-6*x=33','A=(5,6)','B=(-4,@0)','lineA=Line(A,B)'],guide(6,-15,20,'Trial k'),[-20,20,-17,23]],
  29:[['H=(-4,1)','J=(@0,15)','K=(6,@1)','M=Midpoint(J,K)','triangle=Polygon(H,J,K)','s=Segment(H,M)'],guide(-4,-20,-1,'Trial j'),[-23,15,-7,24],guide(1,-6,22,'Trial k')],
  30:[['A=(@0,10)','B=(-1,-5)','C=(8,@1)','triangle=Polygon(A,B,C)'],guide(0,-25,25,'Trial p',1),[-29,29,-28,28],guide(0,-25,25,'Trial q',1)],
  33:[['B=(@0,1)','D=(8,7)','lineA=Line(B,D)','5*y-3*x=6'],guide(-1,-20,-.1,'Trial k'),[-22,15,-12,15]]
 };
 const [commands,p,box,q]=trials[n];
 if(n===30)return {...model('Right angle and gradient',[p,q],box,commands,
  ['l: 7*(y-10)=-6*(x-@0)','h=PerpendicularLine(B,Line(A,B))'],'C must lie on the line of gradient −6/7 through A and the perpendicular to AB through B.',true),
  readouts:[['Gradient AC','(@1-10)/(8-@0)'],['BA · BC','9*(@0+1)+15*(@1+5)']]};
 return model('Coordinate constraints',[p,...q?[q]:[]],box,commands,[],'Vary the unknown coordinates to test the stated constraints.',true);
}
export function graphs(group,n){
 switch(group){
 case 'B06-2':return lines(n);
 case 'B08-2':return coordinates(n); case 'B09-2':return transforms(n);
 case 'B10-3':return calculus(n);
 case 'B13-3':return harder(n);
 case 'B08-1':return simultaneous(n);
 case 'B12-1':return inequalities(n);
 case 'B13-1':return functions(n);
 }
}

// Retain the independent scales on the printed graph grids.
function probe(desc,expr,bounds,range,extra=[],features=[],note='Move P to compare coordinates.'){
 const [lo,hi,initial=lo,step=.05]=range;
 return {...model(desc,[guide(initial,lo,hi,'Trial x',step),...extra],bounds,
  ['f(x)='+expr,'P=(@0,f(@0))'],features,note,true),independentAxes:true};
}
function calculus(n){
 const specs={
  1:['x^2-6*x+4',[-3,9,-8,10],[-.5,6.5,1]],
  2:['4*(x-1)^2-@1',[-3,5,-22,20],[-2,4,0],[guide(8,4.5,20,'a',.5)]],
  3:['x^3-6*x^2-15*x',[-5,10,-120,40],[-3,8,0]],
  4:['8*x^2+2/x',[-2,2,-20,30],[.05,1.9,1]],
  5:['x^3-27*x+@1',[-8,8,-65,120],[-6,6,0],[guide(20,1,53,'k',1)]],
  6:['4*x^3+x^2-20*x',[-4,4,-25,30],[-2.7,2.5,0]],
  7:['x^3-x^2-8*x+12',[-5,5,-8,23],[-3,3.5,0]],
  8:['5*x^3-x^2-6*x+4',[-3,3,-7,15],[-1.5,1.7,0]],
  9:['x^3-2*x^2-15*x+5',[-6,8,-40,35],[-4,5,0]],
  10:['x^3/3-9*x+1',[-8,8,-25,25],[-6,6,0]],
  11:['@1*x^3-@2*x',[-5,5,-23,23],[-3,3,0],[guide(1,1,6,'p',1),guide(7,1,12,'m',1)]],
  18:['If(x>-1 && x<3,(x+1)*(3-x)*(2*x+5))',[-1.5,3.5,-4,35],[-.99,2.99,0,.01]],
  19:['If(x>0 && x<5,2*x^3+3*x^2*(20-4*x))',[-.5,5.5,-30,365],[.01,4.99,1,.01]],
  20:['If(x>0 && x<sqrt(800/pi),pi*x^2*(800/(pi*x)-x))',[-1,17,-500,5600],[.01,15.95,2,.01]]
 };
 if(!specs[n])return;
 const [expr,bounds,range,params]=specs[n];
 const desc={18:'Cuboid volume V',19:'Cylinder and hemisphere · y',20:'Cylinder volume V'}[n]||'Explore the curve';
 const m=probe(desc,expr,bounds,range,params,n<3?[]:['s=Tangent(P,f)'],
  n<3?'Compare the intercepts and the turning point.':'Move P along the curve. Reveal the tangent and compare gradients.');
 if(n>=3)m.readouts=[['Ordinate','f(@0)']];
 return m;
}
function identify(curves){
 return curves.map((f,i)=>graph('Equation '+(i+1),['f(x)='+f],[-8,8,-7,7],[guide(1,-8,8)],[],
  'Match this curve to one of the printed sketches.'));
}
function estimated(n){
 // These are the cubic Bézier control points of the printed drawing.
 const data=n===22?[
  [-4,-1,-2.67,2,-1.33,3,0,3],[0,3,2.667,3,5.333,-1,8,-1],[8,-1,9.333,-1,10.667,0,12,3]
 ]:[
  [-4.6,-4,-3.9,-.7,-3.1,1.95,-2,2.5],[-2,2.5,-.12,3.44,2.42,-3.55,4.24,-3.55],[4.24,-3.55,5.9,-3.55,7.12,-.25,7.8,6]
 ];
 const component=(p,i)=>p[i]+'*(1-t)^3+3*('+p[i+2]+')*t*(1-t)^2+3*('+p[i+4]+')*t^2*(1-t)+('+p[i+6]+')*t^3';
 const commands=data.map((p,i)=>'arc'+i+'=Curve('+component(p,0)+','+component(p,1)+',t,0,1)');
 commands.push(n===22?'P=(2,2.375)':'P=(-2,2.5)','trial=Line(P,P+(1,@0))');
 const params=[guide(0,-3,3,'Trial gradient',.025)];
 if(n===22){commands.push('y=@1');params.push(guide(1,-2,4,'k'));}
 return model('Estimate a tangent',params,n===22?[-5,13,-5,6]:[-6,9,-5,7],commands,[],
  'Adjust the slope until the line looks tangent at P.',true);
}
function coordinates(n){
 const reused={1:1,6:15,7:2,25:33};
 if(reused[n])return lines(reused[n]);
 const tables={
  2:['1+5*x-x^2',-1,6,-6,9],3:['x^2-4*x+3',-2,4,-3,17],4:['x^2-3*x-1',-2,4,-5,11],
  5:['x^2-5*x+6',0,5,-2,7,'x-1'],10:['x^3-2*x^2-3*x+4',-2,3,-7,7,'3-2*x'],
  11:['2/x*(5-1/x)',.5,5,-1,14],12:['(x^2+4)/x',.25,8,-1,18],
  13:['x^2-x/2-3',-3,3,-5,9],14:['x^2-x-4',-3,3,-6,10],
  20:['x^3/2-2*x+3',-3,3,-6,12,'-x-1'],21:['x^3-3*x+2',-2,2,-3,6,'-1.5*x']
 };
 if(tables[n]){
  const [f,l,r,b,t,g]=tables[n];
  return probe('Table and graph','If(x>='+l+' && x<='+r+','+f+')',[l-.5,r+.5,b,t],[l,r],[],g?['g(x)='+g]:[]);
 }
 switch(n){
 case 8:return graph('Straight line',['A=(-5,12)','B=(19,-48)','l=Line(A,B)'],[-25,42,-55,21]);
 case 9:return graph('Simultaneous equations',['3*y=2*x+6','4*x+3*y=24'],[-4,12,-3,11]);
 case 15:return identify(['2/x^2','-x^3/2','-5/x']);
 case 16:return identify(['-2/x','5-x^2','-2*x^3']);
 case 17:return identify(['sin(x)','-3/x','4*x^3-5*x']);
 case 18:return graph('Perpendicular lines',['A=(4,-1)','B=(6,4)','C=(0,8)','l=Line(A,B)'],[-5,25,-5,13],[guide(0,-4,24)],['m=PerpendicularLine(C,l)']);
 case 19:return model('Rectangle ABCD',[guide(7,-7,12,'Trial a')],[-8,24,-15,14],['A=(-4,-2)','B=(1,10)','C=(19,@0)','D=A+(C-B)','quad=Polygon(A,B,C,D)'],['l=PerpendicularLine(B,Line(A,B))'],'Vary a to make this parallelogram a rectangle.',true);
 case 22:case 26:return estimated(n);
 case 23:return probe('Cosine graph','If(x>=0 && x<=360,2*cos((x+135)*pi/180))',[-15,375,-3,3],[0,360,0,1],[],[],'Read angles in degrees.');
 }
}
function harder(n){
 const reuse={1:10,2:15,3:17,4:20,5:22,8:16};
 if(reuse[n])return coordinates(reuse[n]);
 switch(n){
 case 6:return identify(['sin(x)','2-3*x','x^2+x-6','x^3+3*x^2-2']);
 case 7:return calculus(1);
 case 9:return [
  graph('Transformation of C',['f(x)=9-3*(x+2)^2','g(x)=3*(x+2)^2-9'],[-10,10,-12,12],[guide(4,-6,6,'Translation')],['h(x)=f(x-@0)'],'Reveal the translated graph.'),
  probe('Cosine graph','If(x>=-180 && x<=360,3*cos((x+90)*pi/180)+2)',[-200,380,-2,6],[-180,360,0,1],[],[],'Read angles in degrees.')];
 case 10:return probe('Quadratic graph','2*x^2-4*x-1',[-1.5,3.5,-5,5],[-.9,2.9,0],[],['g(x)=1-2*x']);
 case 11:return graph('Completing the square',['f(x)=2*x^2-12*x+3','g(x)=f(x+@0)'],[-10,10,-19,8],[guide(4,-5,5,'Shift to left')]);
 case 12:return [
  model('Transform A',[guide(3,0,6,'Down'),guide(2,.5,3,'Horizontal factor')],[-11,5,-6,6],['A=(-3,2)'],['B=(-3,2-@0)','C=(-3*@1,2)'],'Reveal the two images separately from the original A.',true),
  model('Transform B',[guide(2,-5,5,'p'),guide(3,-5,5,'q'),guide(1,-5,5,'c')],small,['B=(@0,@1)'],['C=(@0+@2,-@1)'],'Test values of p, q and c for the image on y = −g(x − c).',true)];
 }
}

// Each image uses the source vertices, including when the question asks
// for a second transformation of the original polygon.
function transforms(n){
 const poly=(name,pts)=>name+'=Polygon('+pts.map(p=>'('+p.join(',')+')').join(',')+')';
 const integer=(x,label,lo=-12,hi=12)=>guide(x,lo,hi,label,1);
 function translate(a,dx,dy,b=null){
  return model('Translation',[integer(dx,'Horizontal'),integer(dy,'Vertical')],[-14,17,-12,12],
   [poly('source',a),...b?[poly('target',b)]:[]],
   [poly('imageA',a.map(([x,y])=>[x+'+@0',y+'+@1']))],'Reveal the translated copy of the original polygon.',true);
 }
 function rotate(a,x,y,degrees,b=null){
  return model('Rotation',[integer(x,'Centre x'),integer(y,'Centre y'),guide(degrees,-360,360,'Angle (°)',15)],[-14,15,-11,14],
   [poly('source',a),'O=(@0,@1)',...b?[poly('target',b)]:[]],
   ['imageA=Rotate(source,@2*pi/180,O)'],'Positive angles turn anticlockwise.',true);
 }
 function scale(a,x,y,k,b=null){
  return model('Enlargement',[integer(x,'Centre x'),integer(y,'Centre y'),guide(k,.25,4,'Scale factor',.25)],[-10,19,-6,15],
   [poly('source',a),'O=(@0,@1)',...b?[poly('target',b)]:[]],
   [poly('imageA',a.map(([x,y])=>['@0+@2*('+x+'-@0)','@1+@2*('+y+'-@1)']))],
   'Reveal the image and compare distances from O.',true);
 }
 switch(n){
 case 1:{
  const a=[[5,1],[5,3],[6,1]],b=[[9,3],[9,9],[12,3]];
  return [scale(a,0,0,1,b),translate(a,-4,3,b)];
 }
 case 2:{
  const a=[[3,1],[3,2],[5,1]];
  return [rotate(a,1,-1,180),translate(a,-7,3)];
 }
 case 3:{
  const s=[[5,3],[6,3],[6,5]];
  return [model('Reflection',[integer(0,'Intercept')],[-4,10,-4,10],[poly('source',s),'y=x+@0'],
   [poly('imageA',s.map(([x,y])=>[y+'-@0',x+'+@0']))],'Reset restores the mirror line y = x.',true),translate(s,-4,-6)];
 }
 case 4:{
  const a=[[-2,-3],[-2,-6],[0,-6]],b=[[0,1],[3,1],[3,3]];
  return [translate(a,5,2,b),rotate(a,0,0,0,b)];
 }
 case 5:return scale([[7,10],[15,10],[15,4],[11,4]],1,2,.5);
 case 6:{
  const p=[[-3,-5],[0,-2],[3,-2],[3,-5]];
  return [rotate(p,-3,2,180),translate(p,10,8),scale([[1,2],[1,4],[4,2]],0,0,1,[[5,1],[5,5],[11,1]])];
 }
 case 7:{
  const a=[[-4,7],[-4,9],[-3,9]],b=[[2,5],[4,5],[4,4]];
  return [rotate(a,0,0,0,b),translate(a,2,-5,b),scale([[0,0],[0,4],[2,4]],-4,2,.5)];
 }
 case 8:{
  const p=[[2,5],[3,3],[3,2],[2,3]],q=[[6,11],[9,5],[9,2],[6,5]];
  return [
   model('Find the translation',[integer(4,'Trial d'),integer(6,'Trial e'),integer(-5,'Trial f')],[-14,13,-8,15],
    [poly('source',[[-11,-5],[-7,2],['@2',-3]]),poly('target',[[2,'@0'],[6,12],[9,'@1']])],
    [poly('imageA',[['-11+13','-5+10'],[6,12],['@2+13','-3+10']])],
    'Use corresponding vertices. Reveal a translation based on the two fully specified vertices.',true),
   scale(p,0,0,1,q),rotate(p,3,5,-90,q)];
 }
 }
}
