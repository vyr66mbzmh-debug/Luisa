import {model} from './book-geometry.js';
const rad=t=>'('+t+')*pi/180';
const xy=(r,t)=>'('+r+'*cos('+rad(t)+'),'+r+'*sin('+rad(t)+'))';
const segment=(p,q)=>'s'+p+q+'=Segment('+p+','+q+')';
const cross=(a,b,c,d)=>'Intersect(Line('+a+','+b+'),Line('+c+','+d+'))';
function figure(params,points,edges,circle,bounds=[-3,3,-2.5,2.5],note=''){
 const out=Object.entries(points).map(([name,p])=>name+'='+p);
 out.push('ring=Circle('+circle+')');
 for(const path of edges.split(' '))for(let i=1;i<path.length;i++)out.push(segment(path[i-1],path[i]));
 return model('Circle properties',params,bounds,out,[],note);
}
function secants(n){
 const angle=['Angle between secants (°)',35,22,60,1];
 if(n===2)return figure([['RS',3,2.9,3.1],['ST',8.5],['RQ',5,4.9,5.1],angle],
  {R:'(0,0)',S:'(-@0,0)',T:'(-@0-@1,0)',Q:xy('@2','180+@3'),P:xy('(@0*(@0+@1)/@2)','180+@3')},
  'RT RP','P,Q,T',[-15,2,-12,7]);
 if(n===14){
  // x^2 − 8x − 144 = 0. Only the positive root gives positive lengths.
  const x='(4+sqrt(16+144))';
  return figure([angle],{A:'(0,0)',X:'(12,0)',Y:'(12+'+x+',0)',B:xy(x,'-@0'),C:xy('('+x+'+4)','-@0')},
   'AY AC','X,Y,C',[-3,33,-28,10]);
 }
 const b='(2+sqrt(5))',d='(2*sqrt(5))',e='('+d+'+4+sqrt(5))';
 return figure([angle],{C:'(0,0)',D:xy(d,'180+@0'),E:xy(e,'180+@0'),B:'(-'+b+',0)',A:'(-'+d+'*'+e+'/'+b+',0)'},
  'CA CE','B,A,D',[-16,3,-12,6]);
}
function chords(n){
 if(n===4){
  // The two chord products fix PT, then the chord direction follows
  // from the midpoint projection onto the diameter.
  const p='(@1*@2/@0)',theta='acos((@1-@2)/(@0-'+p+'))';
  return figure([['TQ',3,2.9,3.1],['ST',4,3.9,4.1],['TR',12,11.5,12.5]],
   {T:'(0,0)',P:'(-'+p+',0)',Q:'(@0,0)',S:'(@1*cos('+theta+'),@1*sin('+theta+'))',R:'(-@2*cos('+theta+'),-@2*sin('+theta+'))'},
   'PQ RS','P,Q,S',[-22,7,-14,13]);
 }
 if(n===21)return figure([['AP',9],['PB',6],['CP',8],['Chord angle (°)',90,60,120,1]],
  {P:'(0,0)',A:'(0,@0)',B:'(0,-@1)',C:xy('@2','90+@3'),D:xy('(@0*@1/@2)','@3-90')},
  'AB CD','A,B,C',[-13,13,-10,12]);
 if(n===27){
  // AF × FB = FD × (2r − FD). O is below the horizontal chord.
  const r='((@0*@1/@3+@3)/2)',y='sqrt('+r+'^2-((@0+@1)/2)^2)';
  return figure([['AF',7],['FB',4],['BC',5],['FD',2,1.8,2.1]],{O:'(0,0)',A:'(-(@0+@1)/2,'+y+')',B:'((@0+@1)/2,'+y+')',
   F:'(x(A)+@0,y(A))',D:'('+r+'*x(F)/('+r+'-@3),'+r+'*y(F)/('+r+'-@3))',C:'(x(B)+@2,y(B))',
   E:'('+r+'*x(C)/Distance(O,C),'+r+'*y(C)/Distance(O,C))'},'AC OD OC','O,A',[-12,17,-12,13]);
 }
 const x='((sqrt(1+4*4*60)-1)/8)',a='('+x+'+5)',d='('+x+'+12)';
 const t='(pi-'+rad('@0')+'-asin('+a+'*sin('+rad('@0')+')/'+d+'))';
 return figure([['DAE (°)',48]],{E:'(0,0)',A:'(-'+a+',0)',C:'(5*'+x+'-12,0)',D:'(-'+d+'*cos('+t+'),-'+d+'*sin('+t+'))',
  B:'('+x+'*cos('+t+'),'+x+'*sin('+t+'))'},'AC BD AD','A,D,B',[-16,17,-20,7]);
}
export function circles(n){
 if([2,14,29].includes(n))return secants(n);
 if([4,21,27,28].includes(n))return chords(n);
 // Angles locate the points in the source diagram. Moving the scale
 // preserves the arc, tangent, diameter and equal-chord constraints.
 const entries={
  1:[{D:100,A:186,B:280,C:20},'ADCABD'],
  3:[{E:90,B:270,F:170,D:312},'AC OC FE FD EB',{A:'(-1.3*@0,-@0)',C:'(@0/tan(48*pi/180),-@0)'}],
  5:[{E:210,G:30,D:126,F:290},'DEGDFE FG'],
  6:[{A:180,C:0,B:110,D:305},'AC ABC BDA'],
  7:[{P:215,S:35,Q:165,R:127},'PQRPSR'],
  8:[{A:64,C:-64},'OABCO',{B:'(@0/sin(26*pi/180),0)'}],
  9:[{A:270,D:192,B:38,C:110},'PADCBA DB',{P:'(-1.7*@0,-@0)'}],
  10:[{M:270,N:216,L:108},'LNML OM ON QT',{Q:'(-1.6*@0,-@0)',T:'(1.6*@0,-@0)'}],
  11:[{B:70,C:20,D:326,A:190},'ABCDA OB OD'],
  12:[{P:60,Q:-84},'OPQO QT',{T:'Q+'+xy('1.7*@0',6)}],
  15:[{A:-53,C:53,D:140},'BCDAB OC OA',{B:'(@0/sin(37*pi/180),0)'}],
  16:[{B:270,E:56,D:124,C:190},'BA DE ECD EB',{A:'(1.8*@0,-@0)'}],
  17:[{D:300,A:158,B:16,C:345},'TV ABCDA',{T:'D+'+xy('1.4*@0',210),V:'D+'+xy('1.2*@0',30)}],
  18:[{A:210,C:30,D:308,B:92},'AC ABC BD OD'],
  19:[{B:112,A:265,C:341},'BA BC OA OC'],
  20:[{N:150,P:356,M:240,L:300},'NM NP MLP OM OP'],
  23:[{A:165,B:101,C:41,D:345},'AC BD AD BCD'],
  24:[{C:100,D:60,E:20,A:200,B:150},'AC AE BC BE CDE'],
  25:[{B:270,F:50,E:130,D:190},'AC EF EDF DB BF',{A:'(-1.4*@0,-@0)',C:'(1.6*@0,-@0)'}],
  26:[{B:130,C:32,D:224,F:190},'AC AD BE CE',{A:cross('B','C','F','D'),E:cross('B','F','C','D')}]
 };
 if(n===13)return figure([['RT',12],['ROM (°)',52]],{O:'(0,0)',R:'(-@0/2,@0/(2*tan(@1*pi/180)))',T:'(@0/2,y(R))',M:'Midpoint(R,T)'},
  'RT OR OM','O,R',[-12,12,-11,11]);
 if(n===22)return figure([['Radius',12],['Area',100]],{O:'(0,0)',A:'(@0*cos(-@1/@0^2-pi/2),@0*sin(-@1/@0^2-pi/2))',
  B:'(0,@0)',C:'(@0*cos(@1/@0^2-pi/2),@0*sin(@1/@0^2-pi/2))',D:'(0,-@0)'},'BA BC OA OC','O,A',[-17,17,-17,17]);
 const [angles,edges,extra]=entries[n];
 const points=Object.fromEntries(Object.entries(angles).map(([p,t])=>[p,xy('@0',t)]));
 return figure([['Radius scale',1,.7,1.2,.05]],{O:'(0,0)',...points,...extra},edges,'O,@0',n===8?[-2,3.4,-2,2]:[-2.7,2.7,-2,2],
  'Use the radius as a scale. Compare the angles as the circle changes size.');
}
