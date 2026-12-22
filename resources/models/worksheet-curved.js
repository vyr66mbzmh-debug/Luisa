function model(desc,params,size,commands,readouts,note){
 return {kind:'construction',desc,params,commands,readouts,bounds:[-1.35*size,1.35*size,-.3*size,1.5*size],note};
}
const frusta=[
 ['cm',8,10,10,4],['cm',9,10,20,6],['mm',24,50,50],['m',1.5,2,1],['cm',6,5,5],['cm',5,6.5,null,2.5]
];
function frustum(idx){
 const [u,r,h,k,t]=frusta[idx],slant=idx>=4;
 const params=[['Base radius ('+u+')',r,r*.8,r*1.2,.01],[(slant?'Slant':'Height')+' ('+u+')',h,h*.8,h*1.2,.01]];
 if(k)params.push([(slant?'Upper slant':'Upper height')+' ('+u+')',k,k*.8,k*1.2,.01]);
 if(t)params.push(['Top radius ('+u+')',t,t*.8,t*1.2,.01]);
 if(idx===4){params[0][3]=6;params[1][2]=5;params[2][2]=5;}
 if(idx===5)params[1][2]=6;
 const top=t?'@'+(params.length-1):'(@0*@2/(@1+@2))';
 const height=slant?'sqrt(@1^2-(@0-'+top+')^2)':'@1';
 const commands=['A=(-@0,0)','B=(@0,0)','C=('+top+','+height+')','D=(-x(C),y(C))','p=Polygon(A,B,C,D)','s=Segment(C,(x(C),0))'];
 if(k)commands.push('E=(0,y(C)*(1+@2/@1))','u=Segment(C,E)','v=Segment(D,E)');
 const readouts=[['Top radius ('+u+')','x(C)'],['Height ('+u+')','y(C)'],['Slant ('+u+')','Distance(B,C)'],
  ['Volume ('+u+'³)','pi*y(C)*(@0^2+@0*x(C)+x(C)^2)/3'],
  ['Curved surface ('+u+'²)','pi*(@0+x(C))*Distance(B,C)'],
  ['Total surface ('+u+'²)','pi*((@0+x(C))*Distance(B,C)+@0^2+x(C)^2)']];
 return model('Frustum section',params,Math.max(r,(h+(k||0))*.8),commands,readouts,
  'Look at a vertical slice through the axis. Distinguish height from slanted length. Check whether the sides of both cones line up.');
}
function compound(idx){
 const u=['cm','mm','cm','m'][idx];
 const info=[
  [['Length',20],['Depth',6],['Height',4],['Cylinder radius',5],['Cylinder height',6]],
  [['Base',20],['Top',10],['Height',12],['Slant',13],['Depth',15],['Cylinder radius',3],['Cylinder height',6]],
  [['Diameter',8],['Length',10]],
  [['Width',1.6],['Height',.8],['Length',2]]
 ][idx];
 const params=info.map(([n,x])=>[n+' ('+u+')',x,.5*x,1.5*x,.01]);
 const cmds=[
  ['A=(-@0/2,-@1/2)','B=(@0/2,-@1/2)','C=(@0/2,@1/2)','D=(-@0/2,@1/2)','p=Polygon(A,B,C,D)','s=Circle((0,0),@3)'],
  ['A=(-@0/2,0)','B=(@0/2,0)','C=(@1/2,@2)','D=(-@1/2,@2)','p=Polygon(A,B,C,D)',
   'q=Polygon((-@5,@2),(@5,@2),(@5,@2+@6),(-@5,@2+@6))'],
  ['A=(-@0/2,0)','B=(@0/2,0)','s=Semicircle(A,B)','v=Segment(A,B)'],
  ['A=(0,0)','B=(@0-@1,0)','C=(x(B),@1)','D=(0,@1)','E=(@0,@1)','p=Polygon(A,B,C,D)','s=CircularSector(C,B,E)']
 ][idx];
 const [v,s,note]=[
  ['@0*@1*@2+pi*@3^2*@4','2*(@0*@1+@0*@2+@1*@2)+2*pi*@3*@4','The top view tests whether the disc fits. The printed cylinder overhangs the cuboid. The area formula assumes full contact.'],
  ['(@0+@1)*@2*@4/2+pi*@5^2*@6','(@0+@1)*@2+(@0+@1+2*@3)*@4+2*pi*@5*@6','Use the printed slant for the side faces. The top disc replaces the circular area covered on the prism.'],
  ['pi*(@0/2)^2*@1/2','pi*(@0/2)^2+(pi*@0/2+@0)*@1','This end has been turned over. Include both curved and flat surfaces along the length.'],
  ['(@1*(@0-@1)+pi*@1^2/4)*@2','2*(@1*(@0-@1)+pi*@1^2/4)+(2*@0+pi*@1/2)*@2','Split the end into a rectangle and a quarter circle. Trace only the outside perimeter.']
 ][idx];
 const m=model('Compound solid',params,[12,16,5,1.6][idx],cmds,[['Volume ('+u+'³)',v],['Surface ('+u+'²)',s]],note);
 if(!idx){
  cmds.push('u=Vector((-13,-7),(-13,@2-7))','v=Vector((13,-7),(13,@4-7))');
  m.note+=' The left and right arrows compare the cuboid and cylinder heights.';
  m.bounds=[-15,15,-10,10];
 }else{
  const x=['','@4','@1','@2'][idx],y=[0,-2,-1,-.3][idx];
  cmds.push('v=Vector((0,'+y+'),('+x+','+y+'))');
  m.note+=' The arrow shows the extrusion length.';
 }
 if(idx===3){params[0][2]=1.4;m.bounds=[-.5,2.5,-.5,1.5];}
 return m;
}
export function worksheetCurved(id,idx){
 if(id==='3.2.20'&&idx<6)return frustum(idx);
 if(id==='3.2.26'&&idx<4)return compound(idx);
 if(id==='3.2.23'&&(idx===2||idx===4)){
  const a=idx===2?5:8,b=idx===2?16:20;
  return model('Cone section',[['Radius (cm)',a,1,10,.1],['Slant (cm)',b,11,25,.1]],b*.8,
   ['A=(-@0,0)','B=(@0,0)','C=(0,sqrt(@1^2-@0^2))','p=Polygon(A,B,C)','s=Segment(C,(0,0))'],
   [['Curved surface (cm²)','pi*@0*@1'],['Total surface (cm²)','pi*@0*(@1+@0)']],
   'The slant length follows the outer edge. Check whether the question includes the circular base.');
 }
 if(id==='3.2.27'&&idx===4)return {kind:'construction',desc:'Ratio of volumes',axes:true,independentAxes:true,
  params:[['Height in units of r',15,1,25,1],['Sphere radius in units of r',3,1,5,.1],['Trial r',1,.1,2,.1]],
  commands:['f(x)=pi*x^3*@0','g(x)=4*pi*(@1*x)^3/3','A=(@2,f(@2))','B=(@2,g(@2))'],bounds:[-.2,2.2,-20,500],
  readouts:[['Sphere volume','g(@2)'],['Cylinder volume','f(@2)'],['Sphere ÷ cylinder','g(@2)/f(@2)']],
  note:'A is the cylinder and B the sphere. Does changing the common scale r affect the ratio?'};
}
