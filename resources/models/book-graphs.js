import {model} from './book-geometry.js';
const small=[-12,12,-8,8];
const guide=(value=0,lo=-10,hi=10,label='Trial x',step=.1)=>[label,value,lo,hi,step];
const graph=(desc,cmds,bounds=small,params=[guide(0,bounds[0],bounds[1])],features=[],note='Move the guide to compare the coordinates.')=>
 model(desc,params,bounds,[...cmds,'probe=Line((@0,0),(@0,1))'],features,note,true);
function functions(n){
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
 const point={13:[3,-4],14:[-6,-4],24:[4,3],25:[6,5],27:[4,6],28:[-3,4],31:[4,5],33:[-9,15],34:[3,5]}[n];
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
 return model('Coordinate constraints',[p,...q?[q]:[]],box,commands,[],'Vary the unknown coordinates to test the stated constraints.',true);
}
export function graphs(group,n){
 switch(group){
 case 'B06-2':return lines(n);
 case 'B08-1':return simultaneous(n);
 case 'B12-1':return inequalities(n);
 case 'B13-1':return functions(n);
 }
}
