import {geometry,model} from './book-geometry.js';
const sector=(r,t)=>'('+r+'*cos(('+t+')*pi/180),'+r+'*sin(('+t+')*pi/180))';
const box=(n,l,b,r,t)=>n+'=Polygon(('+l+','+b+'),('+r+','+b+'),('+r+','+t+'),('+l+','+t+'))';
const origin='O=(0,0)';
function rectangle(){
 return model('Equal opposite sides',[['Trial x',1,1,6,.1]],[-4,32,-4,32],
  ['D=(0,0)','C=(24,0)','A=(0,5*@0-1)','B=(24,3*@0+7.4)','side=Polygon(A,B,C,D)'],[],
  'Vary x until the top edge is horizontal and both expressions for the height agree.');
}
function trapezium(){
 return {...model('Trapezium',[['Trial x',4,3.6,9,.1]],[-4,30,-4,20],
  ['A=(0,0)','B=(3*@0-2,0)','D=((2*@0-7)/2,2*@0-3)','C=D+(@0+5,0)','region=Polygon(A,B,C,D)'],[],
  'Compare the area with 133 cm². The horizontal offset does not affect the area.'),
  readouts:[['Area (cm²)','(@0+5+3*@0-2)*(2*@0-3)/2']]};
}
function outline(n){
 const repeated={5:'B13-2-02',6:'B12-2-16',7:'B12-2-17',8:'B08-4-06',9:'B12-2-06',22:'B11-1-33',23:'B08-4-24'};
 if(repeated[n])return geometry(repeated[n]);
 switch(n){
 case 1:return model('Hexagon',[['AF',20,19,21,.1],['CD',16,15,17,.1],['Total height',24],['AB = EF',14],['Left inset',2,0,4,.1]],[-5,29,-5,32],
  ['A=(0,0)','B=(0,@3)','C=(@4,@2)','D=(@4+@1,@2)','E=(@0,@3)','F=(@0,0)','outline=Polygon(A,B,C,D,E,F)'],['join=Segment(B,E)'],
  'The top edge can slide horizontally. Which measurements determine the area?');
 case 2:return model('L-shaped region',[['Height',9,8.9,9.1],['Top',12,11.7,12.3],['Drop',6],['Area',129,125,133]],[-4,32,-4,14],
  ['A=(0,0)','B=(0,@0)','C=(@1,@0)','D=(@1,@0-@2)','E=(@1+(@3-@0*@1)/(@0-@2),@0-@2)','F=(x(E),0)','outline=Polygon(A,B,C,D,E,F)'],['split=Segment(D,(@1,0))']);
 case 3:return model('Semicircular garden',[['Radius (m)',7.2],['Boxes',12,1,20,1],['Coverage (m²)',6]],[-12,12,-9,11],
  ['A=(-@0,0)','B=(@0,0)','garden=Semicircle(B,A)','base=Segment(A,B)',box('coverage','-@0','-@1*@2/(2*@0)','@0',0)],[],
  'The rectangle has the area covered by all the boxes of seed.');
 case 4:return model('Equal areas',[['Radius',8.5],['Top',20,19,21],['Base',25,24,26]],[-13,43,-15,19],
  [origin,'disc=Circle(O,@0)','A=(12,-5)','B=A+(@2,0)','C=A+((@1+@2)/2,2*pi*@0^2/(@1+@2))','D=C-(@1,0)','region=Polygon(A,B,C,D)']);
 case 10:case 11:{
  const r=n===10?'(@0/2-@1)':'@0',s=n===10?'@0/2':'(@0+@1)';
  return model('Semicircular path',[[n===10?'Outer diameter':'Inner radius',n===10?12:7],['Width',2]],[-13,13,-4,13],
   [origin,'A=(-'+s+',0)','B=('+s+',0)','C=(-'+r+',0)','D=('+r+',0)','outer=Semicircle(B,A)','inner=Semicircle(D,C)','leftSide=Segment(A,C)','rightSide=Segment(D,B)']);
 }
 case 12:return model('Inscribed semicircle',[['AB',12]],[-10,10,-3,10],
  ['A=(-@0/2,0)','B=(@0/2,0)','C=(@0/2,@0/2)','D=(-@0/2,@0/2)','E=(0,@0/2)','rect=Polygon(A,B,C,D)','arcAB=Semicircle(B,A)']);
 case 13:return {kind:'solid',name:'Triangular prism',dims:[3.6,4.8,7,true,'cm'],desc:'Right triangular prism',unknown:[]};
 case 14:return rectangle();
 case 15:return trapezium();
 case 16:return model('Major sector',[['Radius',9],['Gap (°)',40]],[-13,13,-13,13],
  [origin,'A='+sector('@0','270-@1/2'),'B='+sector('@0','270+@1/2'),'major=CircularSector(O,B,A)']);
 case 17:{
  const r='sqrt(@0*360/(@1*(1-(3/5)^2)))';
  return model('Two sectors',[['Area divided by π',81/2],['POQ (°)',45]],[-29,5,-5,32],
   [origin,'Q=(0,'+r+')','P='+sector(r,'90+@1'),'A=(3*x(P)/5,3*y(P)/5)','B=(0,3*y(Q)/5)',
    'outer=CircularSector(O,Q,P)','inner=CircularSector(O,B,A)']);
 }
 case 18:{
  const r='(2*(2*@0+2*@0*sin(@1*pi/360))/(2+@1*pi/180))';
  return model('Sector and triangle',[['OA = OD',6],['BOC (°)',50]],[-16,4,-17,3],
   [origin,'B='+sector(r,'270-@1'),'C=(0,-'+r+')','A='+sector('@0','270-@1'),'D=(0,-@0)','sectorO=CircularSector(O,B,C)','chord=Segment(A,D)']);
 }
 case 19:{
  const r='sqrt(360*@0/@1)';
  return model('Circular segment',[['Sector area divided by π',25/2],['AOB (°)',80]],[-10,10,-2,11],
   [origin,'A='+sector(r,'90+@1/2'),'B='+sector(r,'90-@1/2'),'P=(0,'+r+')','arcAB=CircularSector(O,B,A)','chord=Segment(A,B)']);
 }
 case 20:{
  const r='sqrt(2*@0/(@1*pi/90-sin(@1*pi/90)))';
  return model('Segment area',[['Area',200],['ABC (°)',75]],[-20,20,-20,20],
   [origin,'A='+sector(r,'270-@1'),'B='+sector(r,'65'),'C='+sector(r,'270+@1'),'disc=Circle(O,A)','inscribed=Polygon(A,B,C)']);
 }
 case 21:return model('Acute included angle',[['AB',4.6],['BC',8.3],['Area',12]],[-2,12,-2,8],
  ['B=(0,0)','C=(@1,0)','A=(sqrt(@0^2-(2*@2/@1)^2),2*@2/@1)','triangle=Polygon(A,B,C)']);
 }
}
export function areas(group,n){
 if(group==='B10-2')return outline(n);
 if(group==='B01-3'&&n===7||group==='B02-2'&&n===62)return rectangle();
 if(group==='B05-1'&&n===54)return model('Surd lengths',[['Area',18]],[-3,9,-2,9],[box('rect',0,0,'sqrt(7)+1','@0/(sqrt(7)+1)')]);
 if(group==='B04-2'){
  if(n===16)return trapezium();
  if(n===17)return model('Lawn and path',[['Trial x',1,.1,7,.1]],[-3,25,-2,18],
   [box('total',0,0,'3*@0+2','2*@0+1'),box('lawn',1,0,'3*@0+1','2*@0')],[],'Try dimensions that give a total area of 100 m².');
  if(n===18)return model('Area restriction',[['Trial x',2.2,2.1,6,.1]],[-3,24,-3,14],
   [box('rect',0,0,'3*@0+2','2*@0-4'),'limit=Segment((0,(3*@0+27)/(3*@0+2)),(3*@0+2,(3*@0+27)/(3*@0+2)))'],[],
   'Compare the upper edge to the height giving area 3x + 27.');
 }
}
