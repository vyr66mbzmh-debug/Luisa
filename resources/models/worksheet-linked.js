// Construct each connected cluster from the givens. Auxiliary lines
// intersect at the remaining vertices, preserving all equal lengths.
const polar=(o,a,r)=>o+'+('+r+'*cos(('+a+')°),'+r+'*sin(('+a+')°))';
const line=(o,a)=>'Line('+o+','+polar(o,a,1)+')';
const cross=(p,a,q,b)=>'Intersect('+line(p,a)+','+line(q,b)+')';
const origin='A=(0,0)',base='B=(8,0)';
const floor='s=Line(A,B)';
const rows={
 '3.5.04/9':[[36,67],[origin,base,'C='+cross('A','@0','B','180-@1'),'D=(8-Distance(B,C)/(2*cos(@1°)),0)','p=Polygon(A,B,C)','s=Segment(C,D)'],
  '180-2*@1-@0','Compare CD and DB. The marked angle lies between CA and CD.',[-2,10,-1,8]],
 '3.5.04/10':[[58],[origin,base,'C=(4,4*tan(@0°))','D=(8,Distance(B,C))','p=Polygon(A,B,D,C)','s=Segment(C,B)'],
  '360-(180-2*@0)-(180-(90-@0))/2','AC, CB and BD are equal. Split the right angle at B. Look outside the shape at C.',[-2,11,-2,11]],
 '3.5.04/11':[[54,81],[origin,'B=(6,0)','C='+cross('A','-@0','B','270-@0'),'D='+polar('B','270-@0+@1',5),
  'E=(2*x(D)-6,0)','p=Polygon(A,C,B)','q=Polygon(B,D,E)','u=Line(A,C)','v=Line(B,C)'],
  '180-2*(90+@0-@1)','AC and BC are perpendicular. Use the line ABE and compare BD with DE.',[-2,14,-7,2]],
 '3.5.08/11':[[41,204],[origin,base,'C=(4,4*tan(@0°))','D='+polar('B','360-2*@1+3*@0','Distance(B,C)'),
  'p=Polygon(A,B,D,C)','s=Segment(B,C)'],
  '360-@0-(180-2*(360-@1-(180-2*@0)))','AC, CB and BD are equal. Compare the two base angles of each triangle, then look outside B.',[-2,13,-2,9]],
 '3.5.09/7':[[105,41,62],['C=(7,0)','D=(0,0)','B='+polar('C','180-@2',7),'E='+polar('B','180+(180-@2)/2-@1',9),
  'A='+cross('E','180+(180-@2)/2-@1+@0','D',0),'p=Polygon(A,C,B,E)','s=Segment(B,D)','t=Line(A,C)','u=Line(A,E)','v=Line(E,B)'],
  '@0+@1+(180-@2)/2+@2-180','BD and DC are equal. Use the outside quadrilateral and extend the base at A.',[-10,10,-2,10]],
 '3.5.10/10':[[56],[origin,base,'C=(4,4*tan(@0°))','D='+polar('C','180-@0',3),'E=Rotate(C,2*Angle(C,A,D),A)',
  'p=Polygon(A,B,D,E)','s=Segment(A,C)'],
  '2*@0','AC and CB are equal. Look for the angle opposite C in the kite ACDE.',[-6,10,-2,11]],
 '3.5.11/8':[[55,40,94,97],[origin,'B=(5,0)','C='+cross('A','@0','B','@0+@1'),'E=(10,0)',
  'D='+cross('C','@0+@1+@2-180','E','180-@3'),'p=Polygon(A,E,D,C)','s=Segment(C,B)'],
  '360-@0-@1-@2-@3','Use the straight line ABE to carry an angle from triangle ABC into quadrilateral BEDC.',[-2,13,-2,11]],
 '3.5.11/9':[[101,59,42],[origin,'B=(6,0)','C=(3,3*tan(@2°))','D='+polar('A','@1+@2',4),
  'E='+cross('D','@1+@2+@0-180','C','180-@2'),'p=Polygon(A,B,E,D)','s=Segment(C,A)'],
  '@0+@1+2*@2','The triangle ACB has equal sides AC and CB. Find the reflex angle outside E.',[-4,8,-2,8]],
 '3.5.11/10':[[280,48,23],[origin,'B='+polar('A','@1+@2',5),'C='+polar('A','@2',5),
  'D='+cross('B','@1+@2+180+360-@0','A',0),'p=Polygon(A,B,D)','s=Segment(A,C)','t=Segment(B,C)'],
  '180-@1-@2-(360-@0)','Look at triangle ABD. Which angle inside the triangle corresponds to the marked reflex angle?',[-2,15,-2,8]],
 '3.5.11/11':[[41,65,30,57,77],[origin,'B='+polar('A','@0',5),'C=B+(6,0)','D='+cross('A','@0-@1','C','180+@3'),
  'E='+cross('B','-@2','D','180+@0-@1-@4'),'p=Polygon(A,B,C,D)','s=Segment(B,E)','t=Segment(E,D)','u=Line(B,C)'],
  '360-(180-@0)-@1-@3-@4','The marked angle is EDC. Compare the angles in the outside quadrilateral with those on the inner path.',[-2,12,-6,6]],
 '3.5.21/4':[[74],[origin,'B='+polar('A','@0',5),'C=B-(5,0)','p=Polygon(A,B,C)','r=Line(B,C)','s='+line('A',0)],
  '(180-@0)/2','AB and BC are equal. Use the parallel lines through A and B.',[-7,7,-2,7]]
};
function parallels(key){
 const exterior=key==='3.5.06/10',apex=key==='3.5.21/5';
 const data=exterior?[116,70]:apex?[38,65]:key==='3.5.06/11'?[61,75]:[58,81];
 const a=exterior?'180-@0':apex?'180-@0-@1':'@1',b=exterior||apex?'180-@1':'@0+@1';
 const commands=[origin,base,'C='+cross('A',a,'B',b),'p=Polygon(A,B,C)',floor,'t=Line(A,C)','u=Line(B,C)'];
 if(exterior||apex)commands.push('D=Midpoint(A,C)','v='+line('D',0));
 else commands.push('v='+line('B',a));
 return [data,commands,exterior?'@0-@1':'180-@0-@1',
  exterior?'The exterior angle at A is on the base. Compare it with angle B and the apex.':
  apex?'Carry the right crossing angle down to B. What is left at A?':'Compare both parallel lines with BC. Use the straight angle at B.',
  [-3,12,-2,13]];
}
export function worksheetLinked(id,idx){
 const key=id+'/'+idx;
 const row=rows[key]||(['3.5.06/10','3.5.06/11','3.5.21/3','3.5.21/5'].includes(key)?parallels(key):null);
 if(!row)return;
 const [values,commands,x,note,bounds]=row;
 const delta=key==='3.5.04/9'?2:3;
 const params=values.map((v,i)=>['Given angle '+(i+1)+' (°)',v,v-delta,v+delta,1]);
 return {kind:'construction',desc:'Connected angles',params,commands,bounds,note,readouts:[[key==='3.5.09/7'?'h (°)':'x (°)',x]]};
}
