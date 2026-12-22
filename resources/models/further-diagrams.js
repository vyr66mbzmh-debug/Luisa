import {worksheetTriangle} from './worksheet-triangles.js';
const tri=(kind,a,b,c,u='cm')=>worksheetTriangle('',0,[kind,u,a,b,c]);
const scene=(desc,params,commands,readouts=[],bounds=[-6,6,-5,5],features=[])=>({kind:'construction',desc,params,commands,readouts,bounds,features});
const variable=(label,x)=>[label,x,Math.min(-10,2*x),Math.max(10,2*x),.1];
const angle=x=>['Angle (°)',x,1,179,1];
function matrix(a,b,title){
 const params=a.concat(b).map((v,i)=>variable((i<4?'Left ':'Right ')+(1+((i%4)>>1))+','+(1+(b.length===2&&i>=4?0:i%2)),v));
 const commands=[],features=[],readouts=[];let hi=1;
 for(let j=0;j<b.length/2;j++){
  const x='@'+(4+j),y='@'+(4+j+b.length/2);
  commands.push('P_'+j+'=('+x+','+y+')','a'+j+'=Vector((0,0),P_'+j+')');
  features.push('Q_'+j+'=(@0*'+x+'+@1*'+y+',@2*'+x+'+@3*'+y+')','b'+j+'=Vector((0,0),Q_'+j+')');
  readouts.push(['Row 1, column '+(j+1),'x(Q_'+j+')'],['Row 2, column '+(j+1),'y(Q_'+j+')']);
  for(const i of [0,2])hi=Math.max(hi,Math.abs(a[i]*b[j]+a[i+1]*b[j+b.length/2]));
 }
 hi=Math.max(hi,...b.map(Math.abs))*1.25;
 return {...scene(title,params,commands,readouts,[-hi,hi,-hi,hi],features),axes:true,note:'Each input arrow is a column of the right-hand matrix. Reveal the transformed columns in order.'};
}
function iso(side,theta,base){
 return scene('Isosceles triangle',[[base?'Base':'Equal side',side,1,30,.5],angle(theta)],[
  'u='+ (base?'@0/2':'@0*sin(@1°/2)'),'h=u/tan(@1°/2)','A=(-u,0)','B=(u,0)','C=(0,h)','p=Polygon(A,B,C)'],[['Base','Distance(A,B)'],['Equal side','Distance(A,C)']],[-side,side,-2,side*1.25],['s=Segment(C,(0,0))']);
}
function circles(){
 return [
  scene('Parallel lines',[angle(48),['Inclination (°)',53,45,80,1]],['l: x=-2','m: x=2','f(x)=tan((90-@1)°)*x','g(x)=tan((90-@1-@0)°)*x'],[['c (°)','180-@1-@0'],['Acute angle (°)','@0'],['Supplement (°)','180-@0']]),
  scene('Centre and circumference',[angle(52)],['O=(0,0)','A=Rotate((0,-4),-@0°,O)','B=Rotate((0,-4),@0°,O)','P=(0,4)','c=Circle(O,4)','p=Polygon(A,B,P)','s=Segment(O,A)','t=Segment(O,B)'],[['d (°)','2*@0'],['e (°)','90-@0']]),
  scene('Cyclic quadrilateral',[angle(83),['Second angle (°)',116,100,130,1]],['O=(0,0)','c=Circle(O,4)','A=(0,4)','B=(4,0)','C=Rotate(A,2*@1°,O)','D=Rotate(B,-2*@0°,O)','p=Polygon(A,B,C,D)'],[['f (°)','180-@1'],['g (°)','180-@0']]),
  scene('Tangent and diameter',[angle(31)],['O=(0,0)','A=(0,4)','B=(0,-4)','C=Rotate(B,-2*@0°,O)','p=Polygon(A,B,C)','c=Circle(O,4)','g=Tangent(C,c)'],[['h (°)','90'],['i (°)','@0'],['j (°)','90-@0']])
 ];
}
function explore(f,initial=1,range=10){
 const m=scene(f,[variable('Input',initial)],['f(x)='+f,'P=(@0,f(@0))'],[['Value','f(@0)']],[-range,range,-range,range],['a=Segment((@0,0),P)']);
 return {...m,axes:true};
}
export function otherTask(ref,t){
 switch(ref){
  case 'E14.1':return [tri('AT',7,50),tri('OT',5,32),tri('AH',6,11),tri('AO',9,8)];
  case 'E14.2':return [45,30,15].map(a=>tri('OT',35,a,null,'m'));
  case 'E14.3':return [iso(20,28),iso(10,104,true),iso(16,108),iso(4,32,true)];
  case 'E14.6':return scene('Two midpoints',[['Side',2,1,4,.1]],['A=(0,0)','B=(@0,0)','C=Rotate(B,60°,A)','p=Polygon(A,B,C)','D=Midpoint(A,B)','s=Segment(C,D)','E=Midpoint(C,D)','g=Segment(A,E)'],[['EAD (°)','atan(y(E)/x(E))*180/pi']],[-1,4,-1,3],['r=Ray(A,(1,1))']);
  case 'E16.1':return tri('AH',10,26);
  case 'E16.5':return [['sin',120],['cos',-120],['tan',135],['sin',300],['cos',270]].map(([wave,angle])=>({kind:'wave',wave,angle,degrees:true,desc:wave+' '+angle+'°'}));
  case 'E18.1':return [...t.matchAll(/\$\\m\{([^}]+)\}\\m\{([^}]+)\}\$/g)].map(([,a,b])=>matrix(...[a,b].map(r=>r.split(/&|\\\\/).map(Number)),'Matrix product'));
  case 'E18.2':{
   const a=[1,0,2,-1],b=[-2,1,3,0];
   return [matrix([5,0,0,5],a,'5A'),matrix([-2,0,0,-2],b,'−2B'),matrix(a,b,'AB'),matrix(b,a,'BA')];
  }
  case 'E18.5':{
   const r=Math.sqrt(3),a=[1+r,0,1,r];
   return [matrix(a,[1-r,1,1,r],'AB · √3'),matrix(a,[1,0,0,1],'Trial C')];
  }
  case 'E18.6':return [2,3,10].map(power=>({kind:'matrix',m:[0,1,1,0],shape:[[0,0],[1,0],[0,1]],labels:'OAB',desc:'M to the power '+power,power}));
  case 'E13.1':return scene('Circle diameter',[['Diameter',12,1,20,1]],['O=(0,0)','c=Circle(O,@0/2)','s=Segment((-@0/2,0),(@0/2,0))'],[['Circumference','pi*@0'],['Area','pi*@0^2/4']],[-11,11,-9,9]);
  case 'E13.5':return circles();
  case 'E13.7':return scene('Cyclic kite',[angle(60)],['O=(0,0)','A=(-4,0)','C=(4,0)','B=Rotate(A,-@0°,O)','D=Rotate(A,@0°,O)','p=Polygon(A,B,C,D)','c=Circle(O,4)'],[['AB','Distance(A,B)'],['AD','Distance(A,D)']],undefined,['s=Segment(A,C)','u=Angle(A,B,C)']);
  case 'E02.2':return [2,-3,0].map(x=>({...explore('1/(x-1)',x),desc:'Input '+x,features:['l: y=2']}));
  case 'E02.3':return ['x^3+1','(x+1)^3','1/x+1','(1/x)^3'].map(f=>explore(f));
  case 'E02.4':return ['4*x+2','(x+7)/3'].map(f=>({...explore(f),features:['l: y=x','Q=(f(@0),@0)']}));
  case 'E02.5':return {...explore('(x-3)^4',2),features:['l: y=f(@0)','Q=(6-@0,f(@0))']};
  case 'E16.4':return [['cos',25],['sin',50],['tan',120],['sin',60,-1],['cos',20,-1]].map(([fn,t,k=1])=>({...explore(fn+'(x°)'),params:[['Angle',t,0,360,1]],commands:['f(x)='+fn+'(x°)','g: y='+k+'*f(@0)'],bounds:[-15,375,-3,3],independentAxes:true,features:[]}));
  case 'E08.3':return scene('Odd squares',[['Integer',1,-10,10,1]],['a=2*@0+1','p=Polygon((0,0),(a,0),(a,a),(0,a))'],[['Odd integer','a'],['Square','a^2'],['Groups of eight after removing one','(a^2-1)/8']],[-10,10,-10,10]);
  case 'E16.7':return tri('complement',12,42,66);
  case 'E16.8':return tri('SAS',6,9,97);
  case 'E16.9':return tri('SSS',10,9,8);
  case 'E16.10':return tri('complement',10,30,100);
  case 'E16.11':return scene('Cyclic quadrilateral',[['AB',6,5,6.5,.1],['BC',2,1.8,3,.1],['CD',3,2.8,4,.1],['AD',4,4,5,.1]],['u=(@0^2+@1^2-@2^2-@3^2)/(2*(@0*@1+@2*@3))','A=(0,0)','B=(@0,0)','C=(@0-@1*u,@1*sqrt(1-u^2))','c=Circle(A,B,C)','D=Rotate(A,-2*asin(@3/(2*Distance(A,Center(c)))),Center(c))','p=Polygon(A,B,C,D)'],[['ABC','Area(v)'],['ADC','Area(w)']],[-2,9,-4,7],['v=Polygon(A,B,C)','w=Polygon(A,D,C)']);
  case 'E16.12':return tri('SSA',7,60,8);
  case 'E17.1':return {kind:'solid',name:'Cuboid',desc:'Cuboid and diagonals',dims:[10,7,5,'cm'],diagonal:true};
  case 'E17.2':return {kind:'solid',name:'Tetrahedron',desc:'Regular tetrahedron',dims:[6,'cm']};
  case 'E17.3':return {kind:'solid',name:'Cuboid',desc:'Cuboid with a known diagonal',dims:[8,4,12,'cm'],givenDiagonal:true};
  case 'E17.5':return {kind:'solid',name:'Tetrahedron',desc:'Equilateral base',dims:[2,30,'units'],apex:true};
  case 'E17.6':return scene('Sight lines to a tower',[['AB',20,10,25,1],['Angle at A',70,60,74,1],['Angle at B',100,90,104,1],['Elevation',10,1,30,1]],['A=(0,0)','B=(@0,0)','u=@0*sin(@2°)/sin((@1+@2)°)','O=(u*cos(@1°),u*sin(@1°))','p=Polygon(A,B,O)'],[['AO','u'],['Tower height','u*tan(@3°)']],[-25,90,-10,135]);
 }
}
