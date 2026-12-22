// Rotate the first transversal onto the horizontal axis. The four sectors
// at each crossing are numbered anticlockwise from its positive direction.
const corner=(origin,direction,r)=>origin+'+('+r+'*cos(('+direction+')°),'+r+'*sin(('+direction+')°))';
function crossings(idx){
 const green=idx>=7,amber=idx>=4&&!green;
 const first=['02','33','00','01'][idx];
 const selected=['ch','ck','di','jr','hn','hp','jp'][idx-7];
 const angle=green?80:amber||idx===3?130:65;
 const params=[['Parallel direction (°)',angle,green?65:35,green?105:145,1]];
 const commands=['A=(0,0)','B=(5,0)','u=Line(A,B)','v=Line(A,'+corner('A','@0',1)+')','w=Line(B,'+corner('B','@0',1)+')'];
 const labels=green?['badc','fehg','jimk','pnrq']:amber?['badc','fehg']:['    ','    '];
 if(green){
  params.push(['Second transversal (°)',12,4,20,1]);
  commands.push('C='+corner('A','@0+180',4.5),'r=Line(C,'+corner('C','@1',1)+')','D=Intersect(w,r)');
 }
 const readouts=[];
 labels.forEach((letters,i)=>{
  const point='ABCD'[i],tilt=i>1?'@1':'0';
  const angles=[tilt,'@0',tilt+'+180','@0+180',tilt+'+360'];
  for(let j=0;j<4;j++){
   const name=letters[j],a=angles[j],b=angles[j+1],id=4*i+j;
   if(first&&Number(first[i])===j||selected?.includes(name)){
    commands.push('s_'+id+'=CircularSector('+point+','+corner(point,a,1)+','+corner(point,b,1)+')');
    readouts.push([(first?point:name)+' (°)','('+b+')-('+a+')']);
   }
   if(!first){
    const mid='(('+a+')+('+b+'))/2';
    commands.push('t_'+id+'=Text("'+name+'",'+corner(point,mid,1.22)+'+(-0.10,-0.14))');
   }
  }
 });
 return {kind:'construction',desc:'Transversals',params,commands,readouts,bounds:green?[-4,9,-7,2.5]:[-2,7,-3,3],
  note:'The diagram has been turned. The lines through A and B crossing AB are parallel. '+(green?'Compare the highlighted angles. Which line crosses both parallel lines?':'Change their direction and follow the same corners at both crossings.')};
}
function regular(idx){
 const nested=idx===11,n=nested?10:6;
 const polygon=(name,k,sign)=>{
  let v='A';
  const vertices=['O','A'];
  for(let i=1;i<k-1;i++){
   v=name.toUpperCase()+'_'+i;
   const prior=vertices.at(-1),before=vertices.at(-2);
   commands.push(v+'=Rotate('+before+',('+sign+'*(360/'+k+'-180))°,'+prior+')');
   vertices.push(v);
  }
  commands.push(name+'=Polygon('+vertices.join(',')+')');
 };
 const commands=['O=(0,0)','A=(@0,0)'];
 polygon('p',5,1);polygon('q',n,nested?1:-1);
 return {kind:'construction',desc:'Regular polygons',params:[['Shared side',2,1,3,.1]],commands,bounds:nested?[-4,6,-1,7]:[-3,5,-5,4],
  readouts:[['Pentagon (°)','180-360/5'],['Other polygon (°)','180-360/'+n],['Gap (°)',nested?'360/5-360/10':'360/5+360/6']],
  note:'Compare the two angles at the shared edge OA. Which angles change when the side length changes?'};
}
function turns(){
 const params=[80,60,70,75,80].map((x,i)=>['Turn '+(i+1)+' (°)',x,40,100,1]);
 const commands=['O=(0,0)','A=(4,0)','s=Circle(O,A)','v=Segment(O,A)'];
 params.forEach((_,i)=>{
  const a='ABCDE'[i],b='BCDEF'[i];
  commands.push(b+'=Rotate('+a+',@'+i+'°,O)','s_'+i+'=Segment(O,'+b+')');
 });
 return {kind:'construction',desc:'Exterior turns',params,commands,bounds:[-6,6,-5,5],
  readouts:[['Total (°)','@0+@1+@2+@3+@4'],['Difference (°)','@0+@1+@2+@3+@4-360']],
  note:'Start at OA and take the five turns in order. Where does the final ray finish?'};
}
export function worksheetCrossings(id,idx){
 if(id==='3.5.05')return crossings(idx);
 if(id==='3.5.18'&&idx===7)return turns();
 if(id==='3.5.21'&&(idx===8||idx===11))return regular(idx);
 if(id==='3.5.21'&&idx===10)return {kind:'construction',desc:'Regular polygon turns',params:[['Reflex angle (°)',204,190,260,1],['Trial sides',6,3,36,1]],
  commands:['O=(0,0)','A=(4,0)','B=Rotate(A,(@0-180)°,O)','s=Segment(O,A)','v=Segment(O,B)','C=Rotate(A,(360/@1)°,O)','u=Segment(O,C)'],
  readouts:[['Turn (°)','@0-180'],['Number of sides','360/(@0-180)']],bounds:[-2,6,-1,5],
  note:'OB gives the exterior turn from the reflex angle. Adjust the number of sides until the trial turn OC agrees.'};
}
