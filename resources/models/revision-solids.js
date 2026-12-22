// Booklet 11, section 1. Lengths are in cm unless the unit is supplied.
// Unknown dimensions belong to Show measures. Symbolic examples explicitly
// identify the free choice of scale in both the menu and model.
export function revisionSolids(r){
 if(!r.id?.startsWith('B11-1-'))return [];
 const number=Number(r.id.slice(-2)),label='Question '+r.number;
 const solid=(name,dims,unknown=[],example=false,part='',props={})=>({
  kind:'solid',name,dims,unknown,label:label+part,desc:name,
  route:example?'Teaching example':'Booklet diagram',...props
 });
 const cyl='Cylinder',cap='Cylinder with a hemisphere',box='Cuboid',ball='Sphere',trap='Trapezoidal prism';
 const cone='Cone',frustum='Frustum',pi=Math.PI;
 switch(number){
 case 1:return [solid(cyl,[8.2,10])];
 case 2:return [solid('Triangular prism',[6,6,5,true,'cm'],[],false,' · Brick A'),solid('Half cylinder',[3,5,'cm',true],[],false,' · Brick B')];
 case 3:return [solid(trap,[10,14,9,6],[],false,'',{right:true})];
 case 4:return [solid(cyl,[7,20,'cm',true])];
 case 5:return [solid(box,[12,8,5])];
 case 6:return [solid(cyl,[.56,1.6,'m'],[],false,' · A')];
 case 7:return [solid(box,[1.5,2,8])];
 case 8:return [solid(cyl,[3,8,'m'],[1])];
 case 9:return [solid(ball,[1.5])];
 case 10:return [solid(trap,[7,12,6.4,10],[2])];
 case 11:return [solid(cyl,[3,7],[],false,' · A')];
 case 12:return [solid('Hemisphere',[4],[],true),solid(cyl,[8,3],[],true)];
 case 13:return [solid(box,[2,2,7],[],true,'',{vary:'volume'})];
 case 14:return [solid(cyl,[2.5,15])];
 case 15:return [solid(frustum,[5,10,.6],[2],true)];
 case 16:return [solid('Cube',[125,'mm'])];
 case 17:return [solid('Inscribed sphere',[2],[],true)];
 case 18:return [solid(box,[9,1,1],[],true,'',{vary:'area'})];
 case 19:return [solid(cap,[6,10])];
 case 20:return [solid(box,[5,Math.sqrt((4/Math.tan(35*pi/180))**2-25),4],[1])];
 case 21:return [solid(cone,[4.5,Math.sqrt((130/(4.5*pi))**2-4.5**2)],[1])];
 case 22:return [solid(cone,[15,7.5],[0,1])];
 case 23:return [solid(frustum,[7,16,.5],[],true),solid(ball,[7],[],true)];
 case 24:return [solid(cap,[6,18],[0,1])];
 case 25:return [solid('Hollow sphere',[1.2,Math.cbrt(1.2**3+3*1980/(4*pi*2700))-1.2,'m'],[1])];
 case 26:return [solid(cone,[3,4],[1],true)];
 case 27:return [solid('Pyramid',[10,10,12],[2],false,'',{square:true})];
 case 28:return [solid(cone,[Math.sqrt(192/pi),25],[0])];
 case 29:return [solid(ball,[6,'cm',true],[0]),solid('Pyramid',[12,24,60],[0,1,2])];
 case 30:return [solid(cap,[3,9],[0,1])];
 case 31:return [solid(ball,[3.5],[0])];
 case 32:return [solid(frustum,[6,9,1/3],[],true),solid(ball,[2],[],true)];
 case 33:return [solid(cone,[3,6],[],true),solid(ball,[3],[],true)];
 case 34:return [solid(box,[2+Math.sqrt(5),2+Math.sqrt(5),2*Math.sqrt(5)-3],[0],false,'',{square:true})];
 default:return [];
 }
}
