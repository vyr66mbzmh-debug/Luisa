// Orthographic projections. Rotate the vertices about a vertical axis
// before tilting the model towards the viewer. All edges remain visible.
const square=[[-1,-1],[1,-1],[1,1],[-1,1]];
const regular=n=>Array.from({length:n},(_,i)=>[1.4*Math.sin(i*2*Math.PI/n),1.4*Math.cos(i*2*Math.PI/n)]);
const ends=[
 [[-1,-1],[1,-1],[-1,1]],[[-1.5,-1],[1.5,-1],[1.5,1],[-1.5,1]],
 [[-1.5,-1],[1.5,-1],[1,1],[-1,1]],regular(5),square,regular(6),square,regular(3),square
];
function projection(x,y,z){
 return '(('+x+')*cos(@0°)-('+z+')*sin(@0°),('+y+')*cos(@1°)+(('+x+')*sin(@0°)+('+z+')*cos(@0°))*sin(@1°))';
}
function wire(idx){
 const prism=idx<6,double=idx===8,end=ends[idx],n=end.length;
 const commands=[];
 for(const [i,[x,y]] of end.entries()){
  commands.push('P_'+i+'='+(prism?projection(x,y,-1):projection(x,double?0:-1,y)));
  if(prism)commands.push('Q_'+i+'='+projection(x,y,1));
 }
 if(!prism)commands.push('A='+projection(0,1.5,0));
 if(double)commands.push('B='+projection(0,-1.5,0));
 for(let i=0;i<n;i++){
  const j=(i+1)%n;
  commands.push('s_'+i+'=Segment(P_'+i+',P_'+j+')','t_'+i+'=Segment(P_'+i+','+(prism?'Q_'+i:'A')+')');
  if(prism)commands.push('u_'+i+'=Segment(Q_'+i+',Q_'+j+')');
  if(double)commands.push('v_'+i+'=Segment(P_'+i+',B)');
 }
 const faces=prism?n+2:double?2*n:n+1,vertices=prism?2*n:double?n+2:n+1;
 return {kind:'construction',desc:'Rotate the wireframe',params:[['Turn (°)',-27,-180,180,1],['Tilt (°)',24,-75,75,1]],
  commands,bounds:[-3.6,3.6,-2.4,2.4],readouts:[['Faces',String(faces)],['Vertices',String(vertices)],['Edges',String(faces+vertices-2)]],
  note:'Every edge is drawn, including those normally hidden. Rotate to separate overlapping vertices. A crossing in the view need not be a vertex.'};
}
export function worksheetWireframe(id,idx){
 if(id!=='3.3.01')return;
 if(idx<9)return wire(idx);
 const [name,flat,edges,vertices]=[['Cylinder',2,2,0],['Cone',1,1,1],['Sphere',0,0,0],['Hemisphere',1,1,0]][idx-9];
 const params=[['Trial radius',2,1,3,.1]];
 const rim=y=>'Curve(@0*cos(t),'+y+'+@0*sin(t)/4,t,0,2*pi)';
 const commands=[];
 if(idx<11){
  params.push(['Trial height',3,2,5,.1]);
  commands.push('s='+rim(0));
  if(idx===9)commands.push('u='+rim('@1'),'a=Segment((-@0,0),(-@0,@1))','b=Segment((@0,0),(@0,@1))');
  else commands.push('A=(0,@1)','a=Segment((-@0,0),A)','b=Segment((@0,0),A)');
 }else if(idx===11)commands.push('s=Circle((0,0),@0)');
 else commands.push('s='+rim(0),'u=Semicircle((@0,0),(-@0,0))');
 return {kind:'construction',desc:name,params,commands,bounds:[-6,6,-3.5,5.5],
  readouts:[['Flat faces',String(flat)],['Curved surfaces','1'],['Edges',String(edges)],['Vertices',String(vertices)]],
  note:'Change the dimensions. Count a circular edge where a flat face meets a curved surface. Which counts stay the same?'};
}
