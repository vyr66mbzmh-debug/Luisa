// Each string is a row, top to bottom. Digits give the occupied columns,
// numbered from 1. V/H are the centre lines and D/U the two diagonals.
const grids={
 '3.11.01':[['V','3','234','23','12345','3'],['VH','3','234','234','234','']],
 '3.11.02':[
  ['V','2345','2345','4','34','34','34'],['H','','25','45','345','2',''],['VH','','6','12356','123456','1',''],
  ['U','6','5','1345','234','3',''],['VH','34','25','235','345','25','3'],['DU','5','35','34','345','124','2'],
  ['VH','6','126','2345','24','1256','16'],['VHDU','4','25','16','16','2','34'],['D','4','4','14','134','5','5'],
  ['DU','34','5','13456','124','23','34'],['VHDU','5','126','34','4','1256','2'],['VHDU','2','1346','5','25','134','2']
 ],
 '3.11.03':[['2','12','1','1234','5','45'],['4','3','234','1245','34','3']],
 '3.11.04':[
  ['2','1256','34','4','34','34','1256'],['2','4','45','345','2345','23','23'],['2','234','25','','4','5','2345'],
  ['4','','3','2345','235','34',''],['4','16','5','3','34','25','1'],['2','125','1346','4','34','1346','1256'],
  ['2','12','','23','35','5','5'],['4','','3','3456','123','4','4'],['4','1346','25','36','1346','25','134'],
  ['4','246','2456','123','3456','123','156'],['2','345','36','3','4','4','123'],['4','123','456','246','345','1235','146']
 ]
};
const moves={V:(x,y,n)=>[n-1-x,y],H:(x,y,n)=>[x,n-1-y],D:(x,y,n)=>[y,x],U:(x,y,n)=>[n-1-y,n-1-x],
 2:(x,y,n)=>[n-1-x,n-1-y],4:(x,y,n)=>[n-1-y,x]};
function board([axes,...rows]){
 const n=rows.length,commands=[],features=[],params=[];
 for(let i=0;i<=n;i++)commands.push('h_'+i+'=Segment((0,'+i+'),('+n+','+i+'))','v_'+i+'=Segment(('+i+',0),('+i+','+n+'))');
 const lines={V:[n/2,0,n/2,n],H:[0,n/2,n,n/2],D:[0,n,n,0],U:[0,0,n,n]};
 for(const axis of axes){
  if(!lines[axis])continue;
  const [x,y,u,v]=lines[axis];commands.push('s_'+axis+'=Line(('+x+','+y+'),('+u+','+v+'))');
 }
 const cells=new Set();
 rows.forEach((row,y)=>[...row].forEach(c=>cells.add(y*n+Number(c)-1)));
 const occupied=cells.size;
 // Closing the marked cells under every required symmetry gives the least
 // extension of the picture. No filled answer cell is sent before reveal.
 for(const cell of cells){
  const x=cell%n,y=Math.floor(cell/n);
  for(const axis of axes){
   const [i,j]=moves[axis](x,y,n);
   cells.add(j*n+i);
  }
 }
 [...cells].forEach((cell,i)=>{
  const x=cell%n,y=n-1-Math.floor(cell/n);
  const quad='('+x+','+y+'),('+(x+1)+','+y+'),('+(x+1)+','+(y+1)+'),('+x+','+(y+1)+')';
  (i<occupied?commands:features).push('p_'+i+'=Polygon('+quad+')');
 });
 for(let i=0;i<cells.size-occupied;i++){
  // A position of 0 keeps that trial marker below the grid.
  params.push(['Trial square '+(i+1),0,0,n*n,1]);
  const y='floor((@'+i+'-1)/'+n+')',x='(@'+i+'-1-'+n+'*'+y+')';
  commands.push('r_'+i+'=Circle(('+x+'+0.5,'+y+'+0.5),0.32)');
 }
 return {kind:'construction',desc:'Complete the symmetry',commands,features,params,bounds:[-1,n+1,-1,n+1],
  note:'Move one marker into each proposed square. Positions count from the bottom left along each row. Check '+(+axes?'the order '+axes+' rotation.':'every marked line of symmetry.')};
}

const regular=(n,a=0,star=false)=>Array.from({length:n},(_,i)=>{
 const t=(a+360*i/n)*Math.PI/180,r=star&&i%2?1.6:3;
 return [+(r*Math.cos(t)).toFixed(7),+(r*Math.sin(t)).toFixed(7)];
});
const trap=[[-3,-2],[-1,2],[1,2],[3,-2]];
const figures=[
 [[-3,-1.75],[-3,1.75],[3,1.75],[3,-1.75]],regular(8,0,true),
 [[-1,3],[1,3],[1,1],[3,1],[3,-1],[1,-1],[1,-3],[-1,-3],[-1,-1],[-3,-1],[-3,1],[-1,1]],
 [[-3,2],[1,2],[3,0],[1,-2],[-3,-2]],trap,
 [[-3,2],[-1,3],[.25,1.5],[-.1,1.35],[1.7,.1],[1.25,-.05],[3,-2.5],[0,-.6],[.55,-.4],[-1.6,.7],[-.9,1]],
 regular(6),regular(4,45),regular(3,90),regular(8,22.5)
];
const rotors=[regular(12,90,true),[[-3,2],[1,2],[3,0],[1,-2],[-3,-2],[-1,0]],null,trap.map(([x,y])=>[x,-y]),
 regular(8,22.5),regular(3,90),regular(4),regular(5,90)];
function line(points,idx){
 const commands=['p=Polygon('+points.map(p=>'('+p+')').join(',')+')','O=(0,0)','s=Line(O,(cos(@0°),sin(@0°)))'];
 if(idx===0)commands.push('t: x=0');
 if(idx===1)commands.push('t: y=0','u: y=x','v: y=-x');
 const count=[2,4,4,1,1,0,6,4,3,8][idx];
 return {kind:'construction',desc:'Lines of symmetry',params:[['Trial axis (°)',25,0,180,1]],commands,bounds:[-5,5,-4,4],
  features:['q=Polygon('+points.map(([x,y])=>'('+x+'*cos(2*@0°)+('+y+')*sin(2*@0°),'+x+'*sin(2*@0°)-('+y+')*cos(2*@0°))').join(',')+')'],
  readouts:[['Lines of symmetry',String(count)]],
  note:'Turn the trial axis through half a turn. Check whether the reflection lies exactly on the shape.'};
}
function rotation(idx){
 const commands=['O=(0,0)'],params=[['Turn (°)',30,0,360,1]],readouts=[];
 const shapes=idx===8?[
  [[0,3],[2,1],[1,1],[1,-1],[2,-1],[0,-3],[-2,-1],[-1,-1],[-1,1],[-2,1]],
  [[-3,-2],[1,-2],[3,2],[-1,2]],regular(10,-90,true)]:[rotors[idx]];
 if(idx===2){
  for(let i=0;i<4;i++){
   const t=90*i;
   const rotate=p=>'Rotate(('+p+'),'+t+'°,O)';
   commands.push('s_'+i+'=Segment('+rotate([-1,3])+','+rotate([1,3])+')',
    'c_'+i+'=CircularArc('+rotate([3,3])+','+rotate([1,3])+','+rotate([3,1])+')',
    'u_'+i+'=Rotate(s_'+i+',@0°,O)','v_'+i+'=Rotate(c_'+i+',@0°,O)');
  }
 }else shapes.forEach((points,i)=>{
  const centre=shapes.length===1?0:8*(i-1);
  const polygon=points.map(([x,y])=>'('+(x+centre)+','+y+')').join(',');
  commands.push('p_'+i+'=Polygon('+polygon+')','q_'+i+'=Rotate(p_'+i+',@0°,('+centre+',0))');
 });
 if(idx!==8)readouts.push(['Order',String([6,1,4,1,8,3,4,5][idx])]);
 return {kind:'construction',desc:'Rotational symmetry',params,commands,readouts,bounds:idx===8?[-12,12,-5,5]:[-5,5,-4,4],
  note:'Count exact matches during one complete turn, including the final position.'};
}
export function worksheetSymmetry(id,idx){
 if(!grids[id])return;
 if(id==='3.11.01'&&idx<10)return line(figures[idx],idx);
 if(id==='3.11.03'&&idx<9)return rotation(idx);
 return board(grids[id][idx-(id==='3.11.01'?10:id==='3.11.03'?9:0)]);
}
