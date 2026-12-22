// The shared radicand controls every occurrence, preserving identities
// when a pupil varies one of the printed values.
const dims={
 '1.8.12/24':[[5],'2+sqrt(@0)','2+sqrt(@0)',5],
 '1.8.12/25':[[7,3],'sqrt(@0)','1+sqrt(@1)',4],
 '1.8.12/26':[[8],'sqrt(@0)','2*sqrt(@0)',6,true],
 '1.8.16/0':[[3],'2*sqrt(@0)','sqrt(@0)',4],
 '1.8.16/1':[[5],'7+sqrt(@0)','sqrt(@0)',10],
 '1.8.16/2':[[2],'6-2*sqrt(@0)','4+sqrt(@0)',6],
 '1.8.16/3':[[12,6],'sqrt(@0)','sqrt(@1)',4,true],
 '1.8.16/4':[[2],'5-sqrt(@0)','2*sqrt(@0)',4,true],
 '1.8.16/5':[[2],'8*sqrt(@0)/2-(sqrt(@0)-1)','sqrt(@0)-1',6]
};
export function worksheetSurds(id,idx){
 const key=id+'/'+idx;
 if(dims[key]){
  const [values,w,h,r,triangle]=dims[key];
  const params=values.map((x,i)=>['Radicand '+(i+1),x,idx===5?2:1,idx===2?8:20,1]);
  const commands=['A=(0,0)','B=('+w+',0)','C=('+(triangle?'x(B)/3':'x(B)')+','+h+')'];
  if(triangle)commands.push('p=Polygon(A,B,C)','s=Segment(C,(x(C),0))');
  else commands.push('D=(0,y(C))','p=Polygon(A,B,C,D)');
  const readouts=[['Area','Area(p)']];
  if(!triangle)readouts.push(['Perimeter','2*(x(B)+y(C))']);
  return {kind:'construction',desc:'Surd lengths',commands,readouts,params,bounds:[-r*.2,r*1.2,-r*.2,r*1.2],
   note:'Use the exact surds in the printed labels. Compare your simplified expression with a numerical measurement.'};
 }
 if(key==='1.8.11/20')return {kind:'construction',desc:'Stepped boundary',
  params:[['Top coefficient',2,1,4,1],['Left coefficient',3,1,6,1],['Base coefficient',6,2,10,1]],
  commands:['A=(0,0)','B=(@2*sqrt(3)+sqrt(80),0)','C=(x(B),sqrt(27))','D=(@0*sqrt(5),y(C))','E=(x(D),sqrt(108)+@1*sqrt(5))','F=(0,y(E))','p=Polygon(A,B,C,D,E,F)'],
  bounds:[-3,24,-2,21],readouts:[['x','y(E)-y(D)'],['y','x(C)-x(D)'],['Perimeter','2*(x(B)+y(F))']],
  note:'Compare matching horizontal and vertical distances before simplifying the surds.'};
 if(id==='1.8.16'&&idx>=6){
  const box=idx===6;
  return {kind:'construction',desc:'Volume with surds',axes:true,independentAxes:true,
   params:[[box?'Trial height':'Trial radius',1,.1,8,.01],['Radicand',box?3:2,1,9,1]],
   commands:box?['f(x)=5*sqrt(@1)*(2+sqrt(@1))*x','g(x)=15+5*sqrt(@1)','P=(@0,f(@0))']:
    ['f(x)=pi*x^2*(2+sqrt(@1))','g(x)=pi*(40+20*sqrt(@1))','P=(@0,f(@0))'],
   bounds:[-.4,box?3:7,-10,box?80:350],readouts:[['Volume','f(@0)'],['Target','g(@0)']],
   note:'Vary the unknown dimension on the horizontal axis until the volume reaches the printed target.'};
 }
}
