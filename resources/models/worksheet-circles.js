const tangent=['u=PerpendicularLine(A,Line(C,A))'];
const pair=[...tangent,'v=PerpendicularLine(B,Line(C,B))','T=Intersect(u,v)'];
const bisector=['M=Midpoint(A,B)','r=Line(C,M)'];
// Positions are polar angles around C. The absolute orientation is arbitrary.
// Half of the arc between endpoints is the angle at the opposite circumference.
// Every parameter is either a marked angle in degrees or an explicit trial.
const shapes={
 '3.6.04':[
  [135,[64],[0,180,'2*@1'],'AB BP PA',{a:'90-@1'},[],false],
  [105,[88],[0,'180-@1','180+@1'],'AB BP PA',{b:'(180-@1)/2'},[],false],
  [210,[115],[0,'4*@1-360','2*@1'],'AB BP PA',{c:'180-@1',d:'2*@1-180'},['r=Ray(P,A)'],false],
  [205,['52'],[0,180,'180+2*@1'],'AB BP PA',{P:'90'}],
  [160,['100'],[0,'@1'],'CA CB AB',{A:'(180-@1)/2',B:'(180-@1)/2'}],
  [150,[],[0,120,240],'AB BP PA',{A:'60',B:'60',P:'60'}],
  [210,[30],[0,'180-2*@1'],'CA CB AB',{y:'@1'}],
  [115,[55],[0,180,'-2*@1'],'AB BP PA',{x:'90-@1'}],
  [145,[130],[0,'@1'],'CA CB AB',{a:'(180-@1)/2',b:'(180-@1)/2'}],
  [210,[28],[0,180,'2*@1'],'AB BP PA',{y:'90+@1'},['r=Ray(P,A)']],
  [90,[27],[0,'180-2*@1'],'CA CB AB',{a:'180+2*@1'}],
  [115,[],[0,180,270],'AB BP PA',{x:'45',y:'90'}]
 ],
 '3.6.05':[
  [245,[31],[0,180,'2*@1'],'AB AP BP',{a:'90-@1'}],
  [195,[67],[0,180,'2*@1'],'AB AP BP',{b:'90-@1'}],
  [225,[40],[0,180,'180-2*@1'],'AB AP BP',{c:'90-@1',d:'90'}],
  [265,[],[0,180,90],'AB AP BP',{e:'45',f:'90'}],
  [225,[30],[0,180,'180+2*@1'],'AB AP BP',{g:'90+@1'},['r=Ray(A,B)']],
  [135,[34],[0,180,'2*@1'],'AB AP BP',{h:'90'},['r=Ray(B,P)']],
  [165,[65],[0,180,'-2*@1'],'AB AP BP',{j:'270+@1'}],
  [165,[71],[0,180,'-2*@1',105],'AB AP BP AQ BQ',{m:'90-@1',k:'90'}],
  [145,[67,21],[0,180,'-2*@1','2*@2'],'AB AP BP AQ BQ',{p:'90-@1',n:'90-@2'}],
  [145,[64,40],[0,180,'180+2*@1','180-2*@2'],'AB AP BP AQ BQ',{r:'@1+@2'},['r=Ray(P,B)']],
  [225,['40'],[0,180,'180+2*@1'],'AB AP BP',{y:'90+@1'},['r=Ray(A,B)']],
  [225,['40'],[0,180,'180+2*@1',90],'AB AP BP AQ BQ',{y:'225+@1'}]
 ],
 '3.6.06':[
  [45,[35],[0,'180-2*@1'],'CA CB AB',{a:'@1'}],
  [160,[21],[0,'180-2*@1'],'CA CB AB',{b:'@1',c:'180-2*@1'}],
  [-112,[112],[0,'@1'],'CA CB AB',{d:'(180-@1)/2',e:'(180-@1)/2'}],
  [45,[],[0,90],'CA CB AB',{f:'45'}],
  [-60,[],[0,60],'CA CB AB',{g:'60'}],
  [180,[58],[0,'180-@1',180],'CA CB AB CP',{h:'@1/2'}],
  [65,[252],[0,'360-@1'],'CA CB AB',{j:'(@1-180)/2'}],
  [220,[55],[0,'180-2*@1',180,'360-2*@1'],'AP BQ AB',{k:'180-2*@1'}],
  [65,[94],[0,'180-@1','-@1'],'CA CB AB BP',{l:'360-@1/2'}],
  [60,[37],[0,'2*@1-180',180,'2*@1'],'AP BQ AB PQ',{m:'180-2*@1',n:'@1'}],
  [45,['35'],[0,'180-2*@1'],'CA CB AB',{y:'180-2*@1'}],
  [180,['70'],[0,'@1'],'CA CB AB',{y:'90+@1/2'},['r=Ray(B,A)']]
 ],
 '3.6.07':[
  null,null,null,
  [275,['65'],[0,'2*@1','180+@1','@1'],'AP BP AQ BQ',{e:'@1',f:'180-@1'}],
  [225,['60'],[0,'2*@1','180+@1'],'AP BP AC BC',{h:'2*@1'}],
  [315,[109],[0,'2*@1','180+@1','@1'],'AP BP AQ BQ',{j:'180-@1'}],
  [165,[66],[0,'2*@1','180+@1'],'AP BP AC BC',{k:'2*@1'}],
  [140,[101,95],[0,'2*@1','180+@1','2*@2-180+@1'],'AP BP AQ BQ',{m:'180-@1',n:'180-@2'}],
  [25,[108],[0,'@1','180+@1/2'],'AP BP AC BC',{p:'@1/2'}],
  [0,[97],[0,180,'2*@1-180','360-2*@1'],'AB AP PQ QB',{q:'180-@1',r:'@1'}],
  [135,[71,105],[0,'2*@2','2*@1-180'],'AC BC AP BP',{s:'2*@2',t:'@2-@1'}],
  [116,[154],[0,'@1','180+@1/2','@1/2'],'AC BC AP BP AQ BQ',{u:'@1/2',v:'180-@1/2'}]
 ],
 '3.6.08':[
  null,null,null,null,null,null,null,null,
  [150,[43,106],[0,'2*@2','2*@1-180'],'AC BC AP BP',{l:'@2-@1'}],
  [55,[292,28],[0,'2*(@1-360)','180-2*@2'],'AC BC AP BP',{m:'720-2*@1',n:'@1-180+@2'},['r=Ray(P,B)']]
 ],
 '3.6.09':[
  [315,[75],[0,'2*@1','180+@1','@1'],'AP BP AQ BQ',{a:'180-@1'}],
  [180,[110],[0,'2*@1','180+@1','@1'],'AP BP AQ BQ',{b:'180-@1'}],
  [210,[88],[0,'2*@1','180+@1','@1'],'AP BP AQ BQ',{c:'@1'},['r=Ray(A,Q)']],
  [135,[91,72],[0,'2*@1','180+@1','180+@1+2*@2-360'],'AP BP AQ BQ',{d:'180+@2',e:'180-@1'}],
  [0,[],[0,90,180,270],'AB BP PQ QA',{f:'90',g:'90'}],
  [225,[128],[0,'@1','180+@1/2','@1/2'],'AP BP AQ BQ AC BC',{h:'180-@1/2'}],
  [90,[105],[0,'2*@1','180+@1','@1'],'AP BP AQ BQ',{j:'360-@1'},['r=Ray(A,Q)']],
  [30,[68],[0,'2*@1','180+@1','@1'],'AP BP AQ BQ AC BC',{m:'360-2*@1',k:'@1'},['r=Ray(B,Q)']],
  [-60,[96],[0,300,'300-2*@1','2*@1'],'AB AP PQ QB',{n:'180-@1',p:'@1'}],
  [-60,[279],[0,300,'660-2*@1','2*@1-360'],'AB AP PQ QB',{q:'@1-180',r:'@1-180'},['r=Ray(B,Q)']],
  [320,['70'],[0,'2*@1','180+@1','@1'],'AP BP AQ BQ',{y:'@1'},['r=Ray(A,Q)']],
  [250,['75'],[0,'2*@1','180+@1','@1'],'AP BP AQ BQ AB',{y:'@1/2'}]
 ],
 '3.6.10':[
  [250,[37],[0,'2*@1',180,240],'AP BP AQ BQ',{a:'@1'}],
  [75,[42],[0,'2*@1',210,285],'AP BP AQ BQ',{b:'@1'}],
  [315,[57,36],[0,'2*@1',175,'175+2*@2'],'AP BP AQ BQ',{c:'@2',d:'@1'}],
  [215,[292],[0,'720-2*@1',230,285],'AP BP AQ BQ',{e:'360-@1'}],
  [165,[155],[0,'360-2*@1',170,240],'AP BP AQ BQ',{f:'180-@1'},['r=Ray(A,Q)']],
  [15,[51,85],[0,'360-2*@1-2*@2',165,'165+2*@1'],'AP BP AQ BQ',{g:'180-@1-@2'}],
  [225,[46],[0,'180-2*@1','-2*@1',180],'AP BP AQ BQ AB',{h:'90-@1'}],
  [0,[35],[0,'2*@1',180,'180+2*@1'],'AP BP AQ BQ',{j:'@1',k:'@1'}],
  [180,[108],[0,'@1',210,265],'AP BP AQ BQ AC BC',{m:'@1/2',n:'@1/2'}],
  [175,[61],[0,'2*@1',180,300,70],'AP BP AQ BQ AD BD',{p:'@1',q:'180-@1'}],
  [135,['55'],[0,'2*@1',180,285],'AP BP AQ BQ',{y:'180-@1'},['r=Ray(B,P)']],
  [180,['40'],[0,'2*@1',180,'180+2*@1'],'AP BQ AQ BP AB',{y:'2*@1'}]
 ],
 '3.6.11':[
  [97,[49],[0,'180-2*@1'],'AC BC AB',{a:'@1'},bisector],
  [0,[71],[0,'-2*@1'],'AC BC AB',{b:'90-@1'},bisector],
  [40,[145],[0,'2*@1-360'],'AC BC AB',{c:'@1-90'},bisector],
  [90,[135],[0,'360-2*@1'],'AC BC AB',{d:'@1-90'},bisector],
  [15,[234],[0,'@1-360'],'AC BC AB',{e:'(@1-180)/2'},bisector],
  [190,[41],[0,'180-2*@1',250],'AC BC AB AP BP',{f:'90-@1',g:'90-@1'},bisector],
  [100,[52],[0,'180-2*@1','270-@1'],'AC BC AB AP CP',{h:'(90-@1)/2'},bisector],
  [0,[39],[0,'-2*@1',180],'AC BC AB AP BP',{j:'90-@1',k:'@1'},bisector],
  [90,[118],[0,'2*@1-360','2*@1-180'],'AC BC AB AP',{m:'180-@1'},bisector],
  [0,[53,68],[0,'-2*@2','180-2*@1','180-2*@2+2*@1'],'AC BC AB AP PQ QB',{n:'90-@1+@2'},bisector],
  [160,['36'],[0,'180-2*@1'],'AC BC AB',{y:'90+@1'},bisector],
  [60,['30'],[0,'-2*@1'],'AC BC AB',{y:'270+@1'},bisector]
 ],
 '3.6.12':[
  [40,[],[0],'AC',{a:'90'},tangent],
  [96,[36],[0,'@1-90'],'AC',{b:'90-@1'},[...tangent,'v=Line(C,B)','T=Intersect(u,v)']],
  [185,[70],[0,'-@1'],'AC',{c:'90-@1'},[...tangent,'v=Line(C,B)','T=Intersect(u,v)']],
  [285,[300],[0,'360-@1'],'AC',{d:'@1-270'},[...tangent,'v=Line(C,B)','T=Intersect(u,v)']],
  [90,[125],[0,'-@1'],'AC BC',{e:'180-@1'},pair],
  [60,[58],[0,'@1-180'],'AC BC',{f:'180-@1'},pair],
  [270,[105],[0,'@1'],'AC BC',{g:'@1'},pair],
  [17,[63],[0,'2*@1'],'AC BC AB',{h:'90-@1',j:'2*@1'},tangent],
  [90,[76,36],[0,'180-@1','360-@1-2*@2'],'AC BC AP BP',{m:'(180-@1)/2',k:'(180-@1)/2-@2'},pair],
  [10,[55,78],[0,180,'2*@1','180+@2'],'AB AP BP BQ CQ',{n:'90',p:'270-@1+@2/2'},tangent],
  [-85,['50'],[0,'180-@1'],'AC BC',{y:'180+@1'},pair],
  [-85,['30'],[0,'90-@1',200],'AC AP BP',{y:'(90-@1)/2'},[...tangent,'v=Line(C,B)','T=Intersect(u,v)']]
 ],
 '3.6.13':[
  [270,[65],[0,'2*@1',240],'AB AP BP',{a:'@1'},tangent],
  [0,[72,35],[0,'2*@1','-2*@2'],'AB AP BP',{b:'@1',c:'@2'},tangent],
  [255,[51,79],[0,'2*@2','2*(@1+@2)'],'AB AP BP',{d:'180-@1-@2'},tangent],
  [125,[71,73],[0,'2*@2','2*(@1+@2)'],'AB AP BP',{e:'@2',f:'180-@1-@2'},tangent],
  [20,[108],[0,'360-2*@1',210],'AB AP BP',{g:'180-@1'},[...tangent,'r=Ray(A,P)']],
  [260,[75,295],[0,'2*(@2-360)','2*(@2-360-@1)'],'AB AP BP',{h:'360-@2',j:'@2-180-@1'},tangent],
  [105,[38],[0,'-2*@1','180-2*@1'],'AB AP BP',{k:'@1',m:'90-@1'},tangent],
  [190,[66],[0,'-2*@1','360-4*@1'],'AB AP BP',{n:'@1',p:'180-2*@1'},tangent],
  [280,[33,70,61],[0,'-2*@3','2*@2','-2*(@1+@3)'],'AB AP BP BQ PQ',{q:'@2+@3',r:'180-@1-@2-@3'},tangent],
  [90,[28,21],[0,'180-2*@1','360-2*@1-2*@2'],'AB BC BP CP',{s:'180-2*@2',t:'90-@1'},tangent],
  [0,['48'],[0,'2*@1',210],'AB AP BP',{y:'180-@1'},[...tangent,'r=Ray(A,P)']],
  [180,['35'],[0,'-2*@1','2*@1'],'AB AP BP',{y:'180-2*@1'},tangent]
 ],
 '3.6.15':[
  [270,[15],[0,'2*@1-180'],'AC AB BC',{ABD:'90-@1'},tangent],
  [270,[43],[0,'-2*@1',105],'AB AP BP',{EBA:'@1'},tangent],
  [-60,[116],[0,'@1'],'AC BC',{ABC:'180-@1'},pair],
  [270,[35],[0,'180-2*@1',230],'AC BC AB AP BP',{BED:'90-@1'},tangent],
  [80,[72,44],[0,'2*@1','-2*@2',220],'AB AP BP BQ QP',{DEF:'@1+@2'},tangent],
  [135,[86],[0,'180-@1',225],'AC BC AP BP',{BCD:'(180-@1)/2'},pair],
  [215,[66],[0,'2*@1',180],'AB AP BP',{DBC:'@1'},tangent],
  [170,[29],[0,'-2*@1',210],'AC BC AB AP BP',{ABE:'@1'},tangent],
  [90,[76],[0,'180-@1','(180-@1)/2'],'AC BC AP BP',{ADC:'90+@1/2'},pair],
  [270,[29,30],[0,180,'180+2*@1','90-@2'],'AB AP BP BQ',{EDC:'90-@1+(90-@2)/2'},[...tangent,'v=Line(C,Q)','T=Intersect(u,v)']],
  [-10,[290,18],[0,'@1','@1-180+2*@2'],'AC BC AP BP',{DBC:'(@1-180)/2+@2'},tangent],
  [90,[27,64],[0,'2*@2','4*@2','4*@2+2*@1'],'AB AP BP AQ QP',{FEB:'180-2*@2-@1'},tangent]
 ],
 '3.6.17':[
  [-120,['40'],[0,'@1',215,270],'BC PQ',{},tangent],
  [245,[37],[0,'2*@1',220],'AC BC AP BP',{AOB:'2*@1'}],
  [145,[28],[0,180,'-2*@1'],'AB AP BP',{ABC:'90-@1'}],
  [135,[71],[0,'2*@1',260,225,80],'AP BP AQ BQ AD BD',{BED:'@1',BCD:'180-@1'}],
  [270,[79,66],[0,'-2*@1','-2*(@1+@2)',130],'AB AP BP BQ PQ',{ADB:'@1',BCD:'180-@2'},tangent],
  [145,[31,68],[0,'-2*@2','180-2*@1','-@2'],'AC BC AP BP AQ BQ',{BOD:'2*@2',ADO:'@2-@1'}],
  [75,[53],[0,'@1-180',100],'AC BC AP BP',{ADC:'(180-@1)/2'},pair],
  null,
  [15,[],[0,180,90,225],'AB AP BP PQ QA',{BAC:'135/2'}],
  [290,['40'],[0,'180-2*@1',205],'AC BC AP BP',{y:'90-@1'},tangent],
  null,null
 ]
};
function polar(row){
 const [turn,givens,positions,edges,answers,extra=[],circle=true]=row;
 const params=[['Turn (°)',turn,-360,360,1]];
 givens.forEach((n,i)=>{
  const trial=typeof n==='string',r=trial?12:5;
  params.push([trial?'Trial angle (°)':'Given angle '+(i+1)+' (°)',+n,+n-r,+n+r,1]);
 });
 const commands=circle?['C=(0,0)','c=Circle(C,4)']:[];
 positions.forEach((angle,i)=>{
  const t='(@0+('+angle+'))°';
  commands.push('ABPQD'[i]+'=(4*cos('+t+'),4*sin('+t+'))');
 });
 edges.split(' ').forEach(([a,b],i)=>commands.push('s_'+i+'=Segment('+a+','+b+')'));
 commands.push(...extra);
 return {kind:'construction',desc:circle?'Angles in a circle':'Triangle angles',params,commands,bounds:extra.some(t=>t.startsWith('T='))?[-12,12,-12,12]:[-5,5,-5,5],
  readouts:Object.entries(answers).map(([k,expr])=>[k+' (°)',expr]),
  note:circle?'Turn the diagram. Track the chords and radii that determine the marked angles.':'Turn the triangle. Use the given relationships to check the missing angles.'};
}
export function worksheetCircles(id,idx){
 if(id==="3.6.03")return notation(idx);
 if(id==="3.6.16"||id==="3.6.17"&&[7,10,11].includes(idx))return chords(id,idx);
 const row=shapes[id]?.[idx];if(row)return polar(row);
}

function notation(idx){
 const lower=idx>=8;
 // The upper printed labels are inconsistent (e.g. 56° and 126° are
 // opposite cyclic angles). Retain them for this angle-reading exercise.
 const names=['ABC','BED','BAD','EDC','CDA','EBA','DCB','DCB','DEF','CFE','OCD','DCA','BCF','OCA','DCB','EDC'];
 const printed=['31','126','56','68','25','54+31','112','248','123','88','35','55','68','55+35','35+22+68','57+35'];
 const centre=lower?'O':'C';
 const angles=lower?{C:270,D:160,E:94,F:46}:{A:96,B:214,E:286,D:326};
 const commands=[centre+'=(0,0)','c=Circle('+centre+',4)'];
 Object.entries(angles).forEach(([k,n])=>commands.push(k+'=(4*cos(('+n+'+@0)°),4*sin(('+n+'+@0)°))'));
 if(lower)commands.push('A=Rotate((-5,-4),@0°,O)','B=Rotate((5,-4),@0°,O)');
 (lower?'AC CB CD DE EF FC OD OC':'AB AD BC CD BE ED').split(' ').forEach(([u,v],i)=>commands.push('s_'+i+'=Segment('+u+','+v+')'));
 const [u,v,w]=names[idx];
 return {kind:'construction',params:[['Turn (°)',0,-180,180,1]],desc:'Angle notation',commands,bounds:[-7,7,-7,7],
  features:['r=Ray('+v+','+u+')','t=Ray('+v+','+w+')'],readouts:[[names[idx]+' (°)',printed[idx]]],
  note:'Identify the vertex and trace both arms of the marked angle.'+(lower?'':' The printed angles conflict. Read the labels on the worksheet, using this figure only to locate the arms.')};
}

function chords(id,idx){
 const revision=id==='3.6.17';
 if(revision&&idx===11)return {kind:'construction',desc:'Related central and inscribed angles',params:[['Trial x (°)',10,5,25,1]],
  bounds:[-5,5,-5,5],commands:['C=(0,0)','c=Circle(C,4)','A=(0,-4)','B=Rotate(A,-5*@0°,C)','P=Rotate(A,(180-2*@0)°,C)',
   'Q=Rotate(A,50°,C)','s=Segment(A,C)','t=Segment(B,C)','p=Polygon(A,B,P,Q)','d=Segment(A,P)'],
  readouts:[['Marked multiple (°)','6*@0'],['Angle at Q (°)','90+@0']],
  note:'Compare the angle at Q with six times the trial angle. When do the two agree?'};
 const j=revision?(idx===7?9:10):idx;
 const secant=[2,3,5,8,10].includes(j);
 // First line has endpoints at signed distances a and b from O.
 // The other line has endpoints at signed distances p and q.
 const u=j===6?'mm':'cm';
 const rows=[
  [[15,3,10],'-@0','@1','@2','-@0*@1/@2','@0*@1/@2'],
  [[8,6.5,5],'-@0','@1','@2','-@0*@1/@2','@0*@1/@2'],
  [[5,10,30],'@0','(@0+@1)','@2','@0*(@0+@1)/@2','@0*(@0+@1)/@2'],
  [[5,13,6],'@0','(@0+@1)','@2','@0*(@0+@1)/@2','@0*(@0+@1)/@2-@2'],
  [[4,6.25],'-@0','@1','sqrt(@0*@1)','-sqrt(@0*@1)','sqrt(@0*@1)'],
  [[3,9,4],'@0','(@0+@1)','@2','@0*(@0+@1)/@2','@0*(@0+@1)/@2-@2'],
  [[8,15,10],'-@0','@1','@2','-@0*@1/@2','(@2+@0*@1/@2)/2'],
  [[4.5,6,10],'-@0','(2*@1-@0)','@2','-@0*(2*@1-@0)/@2','@0*(2*@1-@0)/@2'],
  [[6,15,2],'@0','(@0+@2)','@2','(@2+@1)','@0*(@0+@2)-@2*(@2+@1)'],
  [[5,8,4],'-@0','@1','@2','-@0*@1/@2','@2+@0*@1/@2'],
  [[6,5,2],'@2','(@2+@0)','@1','(@1+2*@2)','@2*(@2+@0)-@1*(@1+2*@2)']
 ];
 const [data,a,b,p,q,result]=rows[j],trial=j===8||j===10;
 const labels=secant?['External','Internal',j===2?'Other total':'Other external']:['First arm','Second arm','Third arm'];
 if(j===7)labels[1]='Radius';
 if(j===10){labels[0]='Internal';labels[1]='Other external'}
 if(trial)labels[2]='Trial x';
 const params=data.map((n,i)=>[labels[i]+' ('+u+')',n,n-.5,n+.5,.05]);
 if(trial)params[2]=['Trial x (cm)',2,.1,12,.01];
 params.push(['Crossing angle (°)',secant?25:85,secant?15:55,secant?38:125,1]);
 const angle='@'+data.length+'°';
 const commands=['O=(0,0)','A=('+a+',0)','B=('+b+',0)','P=('+p+'*cos('+angle+'),'+p+'*sin('+angle+'))',
  'Q=('+q+'*cos('+angle+'),'+q+'*sin('+angle+'))','s=Line(A,B)','t=Line(P,Q)','c=Circle(A,B,P)'];
 const r=Math.max(...data)*1.7;
 const readouts=[[trial?'Difference of products (cm²)':(j===6?'Radius':j===9?'AC':'Length')+' ('+u+')',result]];
 const note=trial?'Vary x until Q lies on the circle through A, B and P. Check the two products.':
  j===6||j===7?'The printed diameter and chord lengths conflict. This construction shows the two chord products. Treat the diameter calculation separately.':
  'Vary the angle between the lines. Compare the products of the two distances from O on each line.';
 return {kind:'construction',desc:secant?'Secant products':'Intersecting chords',params,commands,readouts,note,
  bounds:secant?[-.2*r,r,-.5*r,.7*r]:[-r,r,-r,r]};
}
