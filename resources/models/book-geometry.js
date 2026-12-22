// Each entry uses the printed measurements. Where a solid is involved,
// construct the relevant cross-section or plan in its own plane.
const O='0,0',a='@0',b='@1',c='@2',d='@3',e='@4';
const root=(h,l)=>'sqrt(('+h+')^2-('+l+')^2)';
const hyp=(x,y)=>'sqrt(('+x+')^2+('+y+')^2)';
const sin=t=>'sin(('+t+')*pi/180)',cos=t=>'cos(('+t+')*pi/180)',tan=t=>'tan(('+t+')*pi/180)';
const polar=(r,t)=>'('+r+')*'+cos(t)+',('+r+')*'+sin(t);
const off=(p,r,t)=>p+'+('+polar(r,t)+')';
const pt=(x,y)=>x+','+y;
const positive=([name,value,min,max,step])=>{
 const unit=step??(Number.isInteger(value)&&value>=20?1:.1);
 const delta=Math.max(unit,Math.floor(value*.12/unit)*unit);
 return [name,value,min??+(value-delta).toFixed(6),max??+(value+delta).toFixed(6),unit];
};
export function model(desc,params,bounds,commands,features=[],note='',axes=false){
 return {kind:'construction',desc,params:params.map(positive),bounds,commands,features,note,axes};
}
function segments(paths){
 return paths.split(' ').flatMap(p=>Array.from(p.slice(1),(v,i)=>'s'+p[i]+v+'=Segment('+p[i]+','+v+')'));
}
function shape(params,bounds,points,edges,extra=[],desc='Diagram to scale',features=[],note=''){
 const commands=Object.entries(points).map(([n,v])=>n+'='+(/^[A-Z]/.test(v)?v:'('+v+')'));
 return model(desc,params,bounds,[...commands,...segments(edges),...extra],features,note);
}
const frame=(x,y=x)=>[-x*.22,x*1.22,-y*.22,y*1.22];
const around=r=>[-r,r,-r,r];
const section='Vertical section';
function elevation(params,size,run,rise,names='ABC'){
 const [l,f,h]=names;
 return shape(params,frame(size),{[l]:O,[f]:pt(run,0),[h]:pt(run,rise)},names+l,[],section,[],
  'The horizontal leg is the projection onto the base. The other leg is vertical.');
}
function trig(n){
 switch(n){
 case 1:case 5:return shape(n===1?[['Height',3.4],['Base',4.7]]:[['Height',8],['Base',12]],
  n===1?frame(5):[-16,3,-2,11],{R:O,P:pt(0,a),Q:pt(n===1?b:'-@1',0)},'RPQR');
 case 2:return shape([['PQ',17.6],['RPQ (°)',35]],frame(16),{R:O,P:pt(0,a+'*'+cos(b)),Q:pt(a+'*'+sin(b),0)},'RPQR');
 case 3:case 4:return shape([['PR',n===3?12.6:24.3],['RPQ (°)',n===3?52:63]],frame(n===3?21:70,n===3?16:30),
  {R:O,P:pt(0,a),Q:pt(a+'*'+tan(b),0)},'RPQR');
 case 6:return shape([['AC',18],['BAC (°)',50]],frame(35,20),{A:O,B:pt(a+'/'+cos(b),0),C:polar(a,b)},'ABCA',['arcAB=Semicircle(B,A)']);
 case 7:{
  const points={A:O,F:pt(c,0)};
  for(let i=0;i<4;i++){
   points['JIHG'[i]]=off('ABCD'[i],a,'-'+b);
   points['BCDE'[i]]=pt((i+1)+'*'+a+'/'+cos(b),0);
  }
  return shape([['AJ',15,14,16],['BAJ (°)',35,33,36,1],['AF',80,80,90,1]],[-6,98,-16,10],points,'AF AJBICHDGE');
 }
 case 8:return shape([['AB (m)',500],['Depression (°)',23]],[-70,595,-300,85],{A:O,B:polar(a,'-'+b),H:'x(B),0'},'AHBA');
 case 9:case 10:case 11:case 18:{
  const params={9:[['AB',12.5],['BC',16],['AD',24.3]],10:[['AB',15],['BC',37],['BCD (°)',125,115,135,1]],11:[['AB',16.7],['BC',21.2],['CDA (°)',43]],18:[['Area',179.4],['BC',8.4],['AD',17.6]]}[n];
  const x=n===18?'(@2-@1)/2':'0',h=n===18?'2*@0/(@1+@2)':a;
  const base=n===10?b+'-'+a+'/'+tan(c):n===11?b+'+'+a+'/'+tan(c):c;
  return shape(params,frame([10,11].includes(n)?58:n===18?20:28,21),{A:O,B:pt(x,h),C:pt(x+'+'+b,h),D:pt(base,0)},'ABCDA');
 }
 case 12:return shape([['DB',16],['DAB (°)',65]],[-14,14,-3,21],{A:pt('-'+a+'/'+tan(b),0),B:pt(0,a),C:pt(a+'/'+tan(b),0),D:O},'ABCA BD');
 case 13:{
  const points={A:O},paths=[];
  for(let i=0;i<5;i++){
   const p='BDFHJ'[i],q='CEGIK'[i];
   points[p]=polar(a+'/'+tan(72),72*i-90);
   points[q]=off(p,a,72*i);
   paths.push('A'+p+q+'A');
  }
  return shape([['BC',12.8]],around(18),points,paths.join(' '),[],'Five rotations through 72°');
 }
 case 14:return shape([['BC (m)',3.1],['ABD (°)',42],['BCD (°)',32]],[-3,4,-1,3],{D:O,B:pt(0,a+'*'+sin(c)),C:pt(a+'*'+cos(c),0),A:pt('-y(B)*'+tan(b),0)},'ABCA BD');
 case 15:return shape([['DE',12],['DEF (°)',40],['EGF (°)',28]],[-14,27,-3,16],{E:O,F:pt(0,a+'*'+cos(b)),D:pt('-'+a+'*'+sin(b),'y(F)'),G:pt('y(F)/'+tan(c),0)},'DEGFD EF');
 case 16:return shape([['AB',14,13,15],['AD',8,7,9],['BAC (°)',38,33,43,1]],frame(15),{D:O,A:pt(0,b),B:pt(root(a,b),0),C:pt(b+'*tan(acos('+b+'/'+a+')-'+c+'*pi/180)',0)},'ABCDA AC');
 case 17:return shape([['AD',13],['BC',8],['CAD (°)',20]],frame(16),{D:O,A:pt(0,a),C:pt(a+'*'+tan(c),0),B:pt('x(C)+'+b,0)},'ABCDA AC');
 case 19:return shape([['Width (m)',10],['Wall (m)',6],['Roof edge (m)',7]],frame(13),{A:O,B:pt(0,b),C:pt(a+'/2',b+'+'+root(c,a+'/2')),D:pt(a,b),E:pt(a,0)},'ABCDEA',[],'Wall outline',segments('BD'));
 case 20:case 21:{
  const radius=n===20?a:'1',slant=n===20?'@1/(pi*@0)':'(@1-@0)/@0';
  return shape(n===20?[['Radius',4.5],['Curved area',130]]:[['Base share',3,2,3,1],['Total parts',8,7,9,1]],around(n===20?12:3),
   {A:pt('-'+radius,0),B:pt(radius,0),O,V:pt(0,root(slant,radius))},'ABVA OV',[],section,[],n===21?'The ratio fixes the angle. The radius is one unit.':'');
 }
 case 22:{
  const x='@0*sqrt(3)/2';
  return elevation([['ED = CD',8],['Depth',12]],17,hyp(x,b),x+'+@0/2','AMJ');
 }
 case 23:return elevation([['AB',6],['DE',2.2],['DAE (°)',18]],11,hyp(a,b+'/'+tan(c)),b,'BDE');
 case 24:{
  const points={O},r='@0/(2*'+sin(36)+')';
  for(let i=0;i<5;i++)points['ABCDE'[i]]=polar(r,144-72*i);
  return shape([['Side',8]],around(10),points,'ABCDEA',['outer=Circle(O,A)','inner=Circle(O,sqrt(5*(('+r+')^2)*'+sin(72)+'/(2*pi)-('+r+')^2/2))'],'Equal areas');
 }
 }
}
function pythagoras(n){
 switch(n){
 case 1:return shape([['Width',8.5],['Height',5.6]],frame(10),{A:O,B:pt(0,b),C:pt(a,b),D:pt(a,0)},'ABCDA BD');
 case 2:return shape([['AB (m)',4.3],['BC (m)',6.4]],frame(8),{A:pt(0,a),B:O,C:pt(b,0)},'ABCA');
 case 3:return shape([['Leg',30],['Hypotenuse',52]],frame(52),{A:O,B:pt(a,0),C:pt(a,root(b,a))},'ABCA');
 case 4:return shape([['AB = AC',7.5,7,8],['Height',6,5.5,6.5]],around(9),{A:pt(0,b),B:pt('-'+root(a,b),0),C:pt(root(a,b),0),M:O},'ABCA AM');
 case 5:return shape([['RQ',14],['RS',10],['SP',5]],[-8,14,-3,14],{S:O,P:pt('-'+c,0),R:pt(b,0),Q:pt(0,root(a,b))},'PQRP SQ');
 case 6:{
  const w=hyp(a,b);
  return shape([['AE',7.2],['BE',5.4],['BC',6]],frame(11),{A:O,B:pt(w,0),C:pt(w,c),D:pt(0,c),E:pt('@0^2/'+w,'@0*@1/'+w)},'AEBCDA AB');
 }
 case 7:case 8:case 9:case 10:case 16:case 17:{
  const [base,given,kind]=({7:[8,8.5],8:[20,14.5],9:[28,17.5],10:[5,12,'Area'],16:[24,54,'Perimeter'],17:[7,42,'Area']})[n];
  const h=kind==='Area'?'2*@1/@0':root(kind==='Perimeter'?'(@1-@0)/2':b,'@0/2');
  const [l,r,v]=n===17?'ABC':'BCA';
  return shape([['Base',base,base*.95,base*1.05,base*.01],[kind||'Equal side',given,given*.95,given*1.05,given*.01]],
    frame(base*1.15,Math.max(base*.8,kind==='Area'?2.6*given/base:given*.8)),{[l]:O,[r]:pt(a,0),[v]:pt(a+'/2',h),M:pt(a+'/2',0)},'ABCA',[],'Isosceles triangle',segments('M'+v));
 }
 case 11:case 12:case 15:{
  const [u,v,w]=n===11?'MPN':'ABC';
  const params=n===11?[['MP',3.5],['PN',9.7]]:n===12?[['BA = BC',6]]:[['AB',8],['BC',15]];
  const height=n===12?a:b;
  const points={[u]:O,[v]:pt(0,a),[w]:pt(height,a),O:pt(height+'/2',a+'/2')};
  return shape(params,around(n===11?14:n===12?10:21),points,u+v+w+u,[n===12?'arcAC=Semicircle(A,C)':'circum=Circle(O,'+u+')']);
 }
 case 13:return shape([['CD',15,14,15.5],['DA',17,16,18]],[-4,17,-20,9],{A:O,C:pt(root(b,a),0),D:pt(root(b,a),'-'+a)},'ACDA',['arcAC=Semicircle(C,A)']);
 case 14:return shape([['AB',7.6,7,8],['AC',9.5,9,10]],[-3,12,-6,11],{A:pt(0,a),B:O,C:pt(root(b,a),0)},'ABCA',['arcBC=Semicircle(B,C)']);
 case 18:{
  const s=root(a,b);
  return shape([['Hypotenuse',16,15,17],['Long leg',12.8,12.5,13.1]],around(19),{O,A:pt('-'+s,0),B:pt(0,b),C:pt(0,s),D:pt(b,0),E:pt(0,'-'+s),F:pt('-'+s,'-'+s)},'ABCDEFA AD BE');
 }
 case 19:{
  const h=root(b,a),z='(2*@2-@0*'+h+')/@1';
  return shape([['BC',6,5.8,6.2],['AC',7.5,7,8],['Area',31.5]],frame(10),{A:pt(0,h),B:O,C:pt(a,0),D:pt(z+'*'+h+'/ @1',h+'+'+z+'*@0/@1')},'ABCDA AC');
 }
 case 20:return elevation([['AB (m)',18],['AD (m)',8],['AE (m)',12]],24,hyp(a,b),c,'CAE');
 }
}
function advanced(n){
 switch(n){
 case 1:case 27:{
  const [u,v,w]=n===1?'XYZ':'ACB';
  const params=n===1?[['XZ',16,15.5,16.5,.01],['YXZ (°)',130,125,135,.1],['XYZ (°)',25,24.5,25.5,.01]]:
   [['c',11.5,11.45,11.55,.001],['x (°)',80,79.5,80.5,.01],['y (°)',75,74.5,75.5,.01]];
  const length=a+'*'+sin('180-@1-@2')+'/'+sin(c);
  return shape(params,n===1?[-32,24,-4,17]:frame(14),{[u]:O,[w]:pt(a,0),[v]:polar(length,b)},u+v+w+u,[],'Measurement bounds',[],
   'Move each measurement towards the rounding limits. The upper endpoint represents a bound.');
 }
 case 2:return shape([['EF',9.3],['FG',14.7],['EFG (°)',106]],[-12,20,-4,15],{F:O,G:pt(b,0),E:polar(a,c),H:off('G',a,c)},'EFGHE',[],'Parallelogram',segments('EG'));
 case 3:{
  const h='2*@2/@0',w=a+'-'+root(b,h),s=hyp(w,h);
  const p='(@3^2-@4^2+('+s+')^2)/(2*'+s+')',q=root(d,p);
  return shape([['BC',36,35,37],['CD',45,44,46],['Area BCD',405],['AB',19],['AD',28]],[-35,50,-6,36],
   {B:O,C:pt(a,0),D:pt(w,h),A:pt('('+p+'*x(D)-'+q+'*y(D))/'+s,'('+p+'*y(D)+'+q+'*x(D))/'+s)},'ABCDA BD');
 }
 case 4:return shape([['AB (m)',150],['AC (m)',275],['Bearing (°)',120]],[-54,345,-250,270],{A:O,B:pt(0,a),C:polar(b,'90-@2'),N:pt(0,'1.4*@0')},'ABCA BN');
 case 5:case 10:{
  const [l,m,r]=n===5?'ABC':'PQR';
  return shape(n===5?[['AB',4.1],['BC',5.3],['ABC (°)',110]]:[['PQ',17.8],['QR',26.3],['PQR (°)',36]],n===5?[-5,9,-2,7]:frame(32,17),
   {[m]:O,[r]:pt(b,0),[l]:polar(a,c)},l+m+r+l);
 }
 case 6:return elevation([['EF = FG',12],['CH',10]],21,'@0*sqrt(2)',b,'FHC');
 case 7:return elevation([['AD',37],['GF',28],['DE',24],['Height',20]],50,hyp('(@0+@1)/2',c),d,'AMF');
 case 8:return shape([['AB',9],['BC',12],['CD',7],['ABC (°)',60],['ACD (°)',84]],[-4,22,-17,5],{B:O,A:polar(a,'-'+d),C:pt(b,0),D:'Rotate(C+(@2,0),pi+atan(-y(A)/(x(C)-x(A)))+@4*pi/180,C)'},'ABCDA AC');
 case 9:return elevation([['Edge',6]],10,'@0/sqrt(2)',a,'TMV');
 case 11:{
  const sq=hyp('@1-@0*'+cos(d),a+'*'+sin(d)),sr='('+sq+'*'+cos(e)+'+'+root(c,sq+'*'+sin(e))+')';
  return shape([['SP',8,7.9,8.1],['PQ',12,11.9,12.1],['QR',9,8.9,9.1],['SPQ (°)',120,119,121,1],['QSR (°)',27,26,27,1]],[-5,29,-13,10],
   {S:O,Q:pt(sq,0),P:pt('@0*(@0-@1*'+cos(d)+')/'+sq,'@0*@1*'+sin(d)+'/'+sq),R:polar(sr,'-'+e)},'PQRSP SQ');
 }
 case 12:{
  const x='(@0^2+@2^2-@1^2)/(2*@2)';
  return shape([['First side',8],['Second side',10],['Third side',14]],frame(17,12),{A:O,B:pt(c,0),C:pt(x,root(a,x))},'ABCA');
 }
 case 13:{
  const l='(@0*'+cos(e)+'+'+root(b,a+'*'+sin(e))+')';
  return shape([['AC',24],['BC',31],['CE',19],['CD',16],['BAC (°)',64]],[-6,51,-25,42],{A:O,C:pt(a,0),B:polar(l,e),D:pt(a+'+'+d,0),E:pt('@0+@2*(@0-x(B))/@1','-@2*y(B)/@1')},'ABCA CDEC');
 }
 case 14:return elevation([['AH',4],['Angle (°)',35]],10,a+'/'+tan(b),a,'CAH');
 case 15:return elevation([['EH',9],['HG',5],['GB',6]],14,hyp(a,b),c,'HFA');
 case 16:return shape([['DA',9.3],['BC',11.2],['DAB (°)',97],['ABD (°)',58],['DBC (°)',47]],[-17,4,-12,15],{B:O,D:pt('-@0*'+sin(c)+'/'+sin(d),0),A:polar(a+'*'+sin('180-@2-@3')+'/'+sin(d),'180-@3'),C:polar(b,'180+@4')},'ABCDA DB');
 case 17:{
  const length='2*@1/(@0*'+sin(e)+')';
  return shape([['AD',26],['Area ACD',250],['ABC (°)',95],['BCA (°)',47],['CAD (°)',39]],[-5,50,-32,27],{A:O,C:pt(length,0),D:polar(a,e),B:polar(length+'*'+sin(d)+'/'+sin(c),'@2+@3-180')},'ABCDA AC');
 }
 case 18:return elevation([['AF',10],['AB',24],['BC',8]],31,hyp(b,c),a,'BDE');
 case 19:return elevation([['Edge scale',1,.5,1.5,.05]],2,'@0*sqrt(5)/2',a,'ANM');
 case 20:return elevation([['Square side',1,.5,1.5,.05]],3,'@0*sqrt(17)/2','@0*(1+sqrt(3)/2)','AMJ');
 case 21:return shape([['XY',5,4,6,.1],['YXZ (°)',60,55,65,1]],frame(16),{X:O,Y:pt(a,0),Z:polar('(@0^2-1)/(2*@0*'+cos(b)+'-2)',b)},'XYZX',[],'Side relation x = y − 1');
 case 22:return shape([['LM',13.8],['MN',8.5],['MNL (°)',47]],frame(21,10),{N:O,M:polar(b,c),L:pt(b+'*'+cos(c)+'+'+root(a,b+'*'+sin(c)),0)},'LMNL');
 case 23:{
  const x='@1*'+sin(d),h='2*@2/@0';
  return shape([['AC',6,5.9,6.1],['CE',13,12.9,13.1],['Area ABC',22,21.8,22.2],['BEC (°)',40,39,41,1]],[-16,11,-3,11],{C:O,A:pt(a,0),B:pt('-'+root(x,h),h)},'ABCA',[],'Triangular cross-section');
 }
 case 24:return elevation([['One ratio unit',1,.5,1.5,.05]],8,'sqrt(4^2+2^2)*@0','3*@0','ACF');
 case 25:return shape([['Radius',4.8],['AOC (°)',72]],around(7),{O,A:polar(a,'270-@1/2'),B:pt(0,'-@0'),C:polar(a,'270+@1/2')},'AOCA',['pipe=Circle(O,A)'],'Water cross-section');
 case 26:return shape([['PQ',1.6,1.5,1.7],['PR',4.2,4.1,4.3],['PRQ (°)',18,17,19,1]],frame(5,2),{R:O,P:polar(b,c),Q:pt('x(P)-'+root(a,'y(P)'),0)},'PQRP');
 case 28:return elevation([['AB = BC',8],['ABC (°)',140],['TB',10]],12,a+'*'+cos('@1/2'),c,'MBT');
 case 29:{
  const run=root(a,b+'*'+sin('@3-@2'))+'-@1*'+cos('@3-@2');
  return shape([['AC (km)',180],['BC (km)',95],['AB bearing (°)',105],['BC bearing (°)',230]],[-60,340,-250,50],{A:O,B:polar(run,'90-@2'),C:off('B',b,'90-@3')},'ABCA');
 }
 case 30:return elevation([['Side',10,9,11],['Surface area',360]],20,'@0/sqrt(2)',root('(@1-@0^2)/(2*@0)','@0/2'),'COA');
 case 31:return shape([['XY (km)',3.5],['YZ (km)',6],['XY bearing (°)',280,270,290,1],['YZ bearing (°)',220,210,230,1]],[-11,3,-7,4],{X:O,Y:polar(a,'90-@2'),Z:off('Y',b,'90-@3'),N:pt(0,2)},'NXYZX');
 }
}
function compass(n,ratio=false){
 if(n===3)return shape([['Distance (m)',140],['Bearing (°)',220]],[-4,14,-12,6],ratio?{H:O,L:'8.11444,-1.43639',N:'8.11444,1'}:{H:O,L:'8.11,-1.43',N:'8.11,1'},'LN',[],'Scale drawing',[
  'P='+off('L',a+'/20','90-@1'),...segments('LPH')
 ],'One unit represents 20 metres. Try placing the post box before revealing the construction.');
 const [names,x,y,u,v]=[null,['ABC',1.09,6.86,9.28,3.73],['DE',8.36,0],null,
  ['BAC',3.79,3.01,6.35,-1.91],['AB',7.91,-4.59],['ABC',5.63,4.45,4.79,-1.97],['AB',8.83,-3.52],['BAC',5.45,6.62,10.33,-2.17]][n];
 const [l,m,r]=names;
 const points=r?{[l]:pt(x,y),[m]:O,[r]:pt(u,v)}:{[l]:O,[m]:pt(x,y)};
 return shape([['Compass radius',r?2:6,.5,8,.1]],[-6,16,-11,10],points,names,
  ['ring=Circle('+m+',@0)',...r?[]:['ring2=Circle('+l+',@0)']],'Ruler and compasses',
  ['bis='+ (r?'AngleBisector':'PerpendicularBisector')+'('+[...names].join(',')+')'],
  'Adjust the compass opening. Construct the bisector, then reveal it to compare.');
}
export function geometry(id){
 const n=Number(id.slice(-2));
 switch(id.slice(0,5)){
 case 'B01-1':return similarity(n);
 case 'B11-1':return symbolicSolid(n);
 case 'B05-2':return compass(n);
 case 'B09-1':if(n===13)return compass(3,true);break;
 case 'B08-4':return trig(n);
 case 'B12-2':return pythagoras(n);
 case 'B13-2':return advanced(n);
 }
}
function similarity(n){
 // Construct corresponding vertices from the supplied lengths. The
 // smaller copy is a dilation of the first triangle, never an independent
 // figure. In Q6 the included angle is free.
 if([1,2,4,6].includes(n)){
  const spec={
   1:[[['AC',45,44,46],['DF',20,19,21],['DE',36,35,37],['BC',54,53,55]],'ACBDFE','@0','@2*@0/@1','@3','@1/@0',80,[-22,144,-15,85]],
   2:[[['AB',12,11.9,12.1],['BC',16,15.9,16.1],['EF',40,39,41],['Area DEF',525,515,535]],'BCAEFD','@1','@0',null,'@2/@1',27,[-8,78,-6,36]],
   4:[[['AB',6,5.8,6.2],['AC',4.2],['DE',15,14,16],['EF',19.5,19,20]],'ACBDFE','@1','@0','@3*@0/@2','@2/@0',12,[-10,32,-4,19]],
   6:[[['AB',4],['PQ',12],['RQ',16.5],['Trial ABC (°)',90,35,140,1]],'BACQPR','@0','@2*@0/@1',null,'@1/@0',30,[-10,59,-4,24]]
  }[n];
  const [params,names,base,side,third,k,offset,box]=spec;
  const [p,q,r,u,v,w]=names;
  const alt='2*@3*@1/(@2^2)';
  const x=third?'(('+base+')^2+('+side+')^2-('+third+')^2)/(2*'+base+')':n===2?root(a,alt):'('+side+')*'+cos(d);
  const y=third?root(side,x):n===2?alt:'('+side+')*'+sin(d);
  return shape(params,box,{[p]:O,[q]:pt(base,0),[r]:pt(x,y),[u]:pt(offset,0),[v]:pt(offset+'+('+k+')*'+base,0),
   [w]:pt(offset+'+('+k+')*x('+r+')','('+k+')*y('+r+')')},p+q+r+p+' '+u+v+w+u,[],'Similar triangles',[],
   n===6?'The included angle is free. Both triangles share the same angle.':'Change a printed measurement. The two triangles stay similar.');
 }
 if(n===3)return shape([['Radius A (m)',.56],['Height A (m)',1.6],['Height B (m)',.6]],[-.5,3,-.5,2.2],
  {A:O,B:pt('2*@0',0),C:pt('2*@0',b),D:pt(0,b),E:'2,0',F:'2+2*@0*@2/@1,0',G:'2+2*@0*@2/@1,@2',H:'2,@2'},
  'ABCDA EFGHE',[],'Cylinder cross-sections',[],'Each vertical section passes through the cylinder axis.');
 if(n===7){
  const points={A:O},side='sqrt(4*@1*tan(pi/5)/5)';
  for(let i=0;i<4;i++){
   points['BCDE'[i]]=off('ABCD'[i],side,72*i);
   points['FGHJ'[i]]=off('AFGH'[i],'(1+@0)*'+side,72*i);
  }
  return shape([['EJ as a multiple of AE',4],['Area ABCDE',8]],[-8,17,-4,23],points,'ABCDEA AFGHJA',[],'Nested regular pentagons');
 }
 if([8,15,23].includes(n))return symbolicSolid(({8:15,15:23,23:32})[n]);
}
function symbolicSolid(n){
 // Every free dimension is identified as a scale. Dependent dimensions
 // follow the given ratios and area or volume constraints as it changes.
 const r=['Scale r',1,.5,1.5,.05],h=['Scale h',1,.5,1.5,.05];
 if(n===12)return shape([r],[-3,8,-2,3],{A:'-@0,0',B:'@0,0',C:'4-2*@0,0',D:'4+2*@0,0',E:'4+2*@0,3*@0/4',F:'4-2*@0,3*@0/4'},
  'AB CDEFC',['cap=Semicircle(B,A)'],'Hemisphere and cylinder',[],'Vertical sections with equal given surface areas.');
 if(n===33)return shape([r,['Scale k',2,1,8,.1]],[-2.5,8,-2,7],{A:'-@0,0',B:'@0,0',V:'0,4*@0/@1',O:'4,0'},
  'ABVA',['sphere=Circle(O,@0)'],'Cone and sphere',[],'Vertical sections. The sphere volume stays k times the cone volume.');
 if(![15,23,32].includes(n))return;
 const params=n===15?[r,h]:n===23?[h]:[r,['Scale k',3,2.7,3.5,.05]];
 const radius=n===15?'@0':n===23?'7*@0/16':'@1*@0';
 const height=n===15?'@1':n===23?'2*@0':'@1*10*@0/(@1^3-7)';
 const ratio=n===15?'(1-98/125)^(1/3)':n===23?'1/2':'1/@1';
 const small='('+radius+')*('+ratio+')',z='('+height+')*(1-('+ratio+'))';
 const pts={A:pt('-('+radius+')',0),B:pt(radius,0),V:pt(0,height),C:pt('-('+small+')',z),D:pt(small,z)};
 const extras=[];
 if(n===23){pts.O='2,0';extras.push('sphere=Circle(O,'+radius+')')}
 if(n===32){
  pts.E='8-@0,0';pts.F='8+@0,0';pts.G='8,-10*@0/(@1^3-7)';
  extras.push('capA=Semicircle(D,C)','capB=Semicircle(F,E)');
 }
 return shape(params,n===32?[-7,12,-3,6]:[-2,3.5,-1,3.5],pts,n===32?'ABDCA EFGE':'ABVA CD',extras,
  'Vertical sections',[],'Vary the free scale. The printed volume relationship stays fixed.');
}
export function travel(){
 return model('Distance from home',[['Stop (min)',45,15,60,5],['Return speed (km/h)',16,12,24,1]],
  [-1,12,-1,7],['outward=Segment((0,0),(2,3))','pause=Segment((2,3),(2.5,3))','park=Segment((2.5,3),(4,4.8))'],
  ['wait=Segment((4,4.8),(4+@0/30,4.8))','home=Segment((4+@0/30,4.8),(4+@0/30+48/@1,0))'],
  'The axes start at 10 am. Each horizontal unit represents half an hour and each vertical unit represents 5 km.',true);
}
