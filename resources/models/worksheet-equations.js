import {graph} from './worksheet-algebra.js';

const systems={
 '2.5.03':{
  18:[['5*x+3*y=3.95','8*x+3*y=5.15'],[-.2,1.5,-.2,2],'Biscuit (£)','Cake (£)'],
  19:[['x+y=20','x-y=30'],[-10,35,-15,25]]
 },
 '2.5.06':{18:[['3*x+2*y=2.53','5*x+3*y=4.12'],[-.2,1.5,-.2,1.5],'Apple (£)','Orange (£)']},
 '2.5.11':[
  [['2*(2*x-1)+2*y=40','3*x-2+2*(2*y+4)=40'],[-1,16,-2,12]],
  [['3*x+y+75=180','x+y+2*y+4*x+97=360'],[-5,80,-5,110],'x (°)','y (°)'],
  [['2*x-5=3*(y+1)','x+3=5*y'],[-1,12,-1,9]],
  [['x+y=11','2*x-y=11.5','x+2*y=18','5*y=2*x'],[-1,16,-1,11]]
 ],
 '2.5.13':{11:[['y=3*x-2','x+3*y=19']]},
 '2.5.15':{
  9:[['4*x+2*y=4.70','3*x+5*y=5.80'],[-.2,2,-.2,2],'Burger (£)','Sausage (£)'],
  10:[['x+y=10.3','x-y=2.84']],
  11:[['2*x+3*y=21','3*x-y=4']]
 },
 '2.5.17':{4:[['x+y=8','y=x','y=x/2+5','x+y=11'],[-1,13,-1,13]]},
 '2.5.19':{10:[['y=2*x-3','8*x-4*y=9']]},
 '2.5.22':{9:[['x*y=224','(x-1)*(y+1)=224+1'],[6,26,6,26],'Length (m)','Width (m)']},
 '2.5.23':{
  8:[['y=2*x^2-3*x-4','y=2*x-1']],
  10:[['x+2*y=5','(x-1)^2+(y-2)^2=20']],
  11:[['y=x/2+1','x^2+y^2=x*y+4'],[-4,4,-4,4]]
 }
};

function system(id,i,[lines,bounds=[-6,11,-6,10],x='x',y='y']){
 const [l,r,b,t]=bounds;
 const params=[['Trial '+x,l>1?l:1,l,r,.01],['Trial '+y,b>1?b:1,b,t,.01]];
 const commands=lines.map((s,j)=>'uvwk'[j]+': '+s).concat('P=(@0,@1)');
 const readouts=lines.map((s,j)=>{
  const [lhs,rhs]=s.replaceAll('x','@0').replaceAll('y','@1').split('=');
  return ['Equation '+(j+1)+' difference','('+lhs+')-('+rhs+')'];
 });
 const m={kind:'construction',axes:true,desc:'Simultaneous conditions',params,bounds,commands,readouts,
  note:'Move P to test a pair of values. Compare the two sides of each equation. Where are the differences both zero?'};
 if(id==='2.5.11'){
  if(i===0){
   m.note='Test the two labelled perimeter equations. Check whether the rectangle is square and whether the three lengths can form a triangle.';
   readouts.push(['Rectangle length minus width','2*@0-1-@1'],['Two equal sides minus base','2*(2*@1+4)-(3*@0-2)']);
  }
  if(i===2)readouts.push(['Area from the printed top and left sides','(2*@0-5)*(@0+3)']);
  if(i===3)m.note='Use the first pair of lines for diagram (i) and the second pair for diagram (ii). Check that x is greater than y each time.';
 }
 if(id==='2.5.17')m.note='Move P to test the three indicated pairs from the four lines. Which two differences vanish at each intersection?';
 if(id==='2.5.23'&&i===11){
  m.features=['A=Intersect(u,v,1)','B=Intersect(u,v,2)','s=Segment(A,B)'];
  readouts.push(['Distance between intersections','Distance(A,B)']);
 }
 return m;
}

export function worksheetEquations(id,i){
 const row=systems[id]?.[i];
 if(row)return system(id,i,row);
 if(id==='2.5.19'&&i>=7&&i<=9){
  const lines=['(4*x-5)/3','(15-8*x)/6','(3*x-10)/4','(5-4*x)/3','(8*x-10)/6','(8*x-20)/6'];
  return {kind:'construction',axes:true,desc:'Choose two equations',params:[['First equation',1,1,6,1],['Second equation',2,1,6,1],['Trial x',1,-6,6,.1]],
   bounds:[-6,6,-5,5],commands:[0,1].map(k=>'fg'[k]+'(x)='+lines.reduceRight((tail,s,j)=>'If(@'+k+'<'+(j+1.5)+','+s+','+tail+')','0')).concat('P=(@2,0)','u: x=@2'),
   readouts:[['First y','f(@2)'],['Second y','g(@2)']],note:'Number the six equations across each row. Choose two different ones. How often do their heights match?'};
 }
 if(id==='2.3.04'&&i===32)return {kind:'construction',desc:'Rectangle with perimeter 42 cm',bounds:[-1,30,-1,7],params:[['Trial x (cm)',2,.1,7,.1]],
  commands:['A=(0,0)','B=(4*@0,0)','C=(4*@0,3)','D=(0,3)','p=Polygon(A,B,C,D)'],
  readouts:[['Perimeter (cm)','2*(4*@0+3)'],['Area (cm²)','Area(p)']],note:'Find a width that gives the stated perimeter, then check the area.'};
 if(id==='2.3.04'&&i===33)return {kind:'construction',desc:'Triangle of area 75 cm²',bounds:[-1,22,-1,22],params:[['Trial x (cm)',2,.1,7,.1]],
  commands:['A=(0,0)','B=(3*@0,0)','C=(1.5*@0,20)','p=Polygon(A,B,C)','H=(x(C),0)','s=Segment(C,H)'],
  readouts:[['Area (cm²)','Area(p)']],note:'Vary the base while the height stays at 20 cm. Compare the area with 75 cm².'};
 if(id==='2.3.12'&&i>=18){
  const m=graph(i===18?'2x+5=4x-3':'2x=5x-9');
  m.readouts.push(i===18?['Area if opposite sides agree','@0*(2*@0+5)']:['Perimeter if equal sides agree','2*@0+5*@0-9+4']);return m;
 }
 if(id==='2.3.31'&&i===14){
  const m=graph('5(x+2)>x+6');m.commands.push('h(x)=3*(x+6)');
  m.note='Compare the pentagon perimeter with one triangle side as printed. The third line shows the full triangle perimeter.';return m;
 }
 if(id==='2.3.31'&&i===15){
  const m=graph('7x-10<4x+10');m.params=[['Bottles per crate',2,2,12,1]];
  m.bounds=[0,13,0,80];m.note='Compare the two bottle counts after the transfer. Check only whole numbers of bottles per crate.';return m;
 }
 if(id==='2.3.32'&&i>=16){
  const m=graph(i===16?'(1-3x)/5-2≥0':'x^2+14-x(x-7)>0');
  m.commands.push(i===16?'h(x)=2*(x-3)-(5*x+8)':'h(x)=2.5*x-1.8-(1.7*x+0.2)');
  m.readouts.push(['Second difference','h(@0)']);
  m.note=i===16?'The first difference must be non-negative and the second negative. Test both at the same x.':'The first graph is right minus left and the second is left minus right. Find where the first is positive and the second non-negative.';
  m.bounds=[-8,6,-24,30];return m;
 }
 if(id==='2.4.16'&&i>=6&&i<12)return graph(['x/3+2x/5','5x/6-x/4','5/x^2+4/(3x)','3/(x+2)-2/(x-1)','(2x-1)/5+(x+3)/4','x/(2x+4)-3/(x^2+5x+6)'][i-6]);
}
