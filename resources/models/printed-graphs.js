const graph=(desc,params,commands,bounds,features=[],readouts=[],note='Change one value and trace its effect on the diagram.')=>({kind:'construction',desc,params,commands,bounds,features,readouts,note,axes:true,independentAxes:true});
function journey(points,title,note){
 const times=points.map(r=>r[0]),top=Math.max(...points.map(r=>r[1])),end=times.at(-1);
 const params=points.map(([x,y])=>['At '+x,y,0,2*top,top>100?5:1]);
 const commands=points.map(([x],i)=>'ABCDE'[i]+'=('+x+',@'+i+')');
 const readouts=[],features=[];
 points.slice(1).forEach(([t],i)=>{
  const width=t-times[i];
  commands.push('s'+i+'=Segment('+'ABCDE'[i]+','+'ABCDE'[i+1]+')');
  readouts.push(['Gradient '+(i+1),'(@'+(i+1)+'-@'+i+')/'+width]);
  if(title.includes('Speed'))readouts.push(['Area '+(i+1),width+'*(@'+(i+1)+'+@'+i+')/2']);
 });
 return graph(title,params,commands,[-end*.1,end*1.1,-top*.15,top*1.25],features,readouts,note);
}
function transformations(cos){
 const f=cos?'cos(x°)':'(x-1)^2+x',span=cos?365:6;
 const expressions=cos?['cos(5*x°)','5*cos(x°)','cos((x+5)°)','cos((x-5)°)','cos(x°)+5','-cos(x°)']:
 ['f(x)+3','f(x)-3','f(x+3)','f(x-3)','-f(x)','f(-x)'];
 return expressions.map(expr=>graph(expr,[['Trace x',0,-span,span,cos?1:.1]],['f(x)='+f,'g(x)='+expr,'P=(@0,f(@0))','Q=(@0,g(@0))'],[-span,span,cos?-6:-10,cos?7:14],['s=Segment(P,Q)'],[['Original','f(@0)'],['Image','g(@0)']],cos?'Angles are in degrees.':'The question leaves f unspecified. Change the input to compare the two rules on the same test curve.'));
}
function vectors(t,label){
 const create=(params,commands,features,bounds=[-4,12,-6,6])=>({...graph('Vector construction',params,commands,bounds,features),independentAxes:false,axes:false,note:'Vary the generating vectors. The marked ratios stay fixed.'});
 if(t.includes('Eg 3:'))return create([['a horizontal',1,.5,1.5,.1],['b vertical',.8,.1,1,.1]],['O=(0,0)','P=(6*@0,0)','Q=(2,6*@1)','p=Polygon(O,P,Q)','X=Midpoint(P,Q)','Y=O+2/3*(X-O)','s=Segment(O,X)'],['a=Vector(Q,P)','b=Vector(Q,Y)']);
 if(t.includes('Eg 4:'))return create([['a vertical',2,.5,2.5,.1],['b horizontal',5,3,6,.1]],['P=(0,0)','Q=(4,2*@0)','R=(@1,0)','W=Midpoint(P,Q)','Y=P+2*(R-P)','X=Q+2/3*(R-Q)','t=Polygon(P,Q,R)','s=Segment(R,Y)'],['l=Line(W,Y)']);
 if(t.includes('BC=2AD'))return create([['AD',4,2,5,.1],['Vertical component of x',4,1,5,.1]],['A=(0,0)','B=(-@0/2,@1)','D=(@0,0)','C=B+2*(D-A)','p=Polygon(A,B,C,D)'],['u=Vector(D,B)','v=Vector(D,C)']);
 if(t.includes('R is the midpoint of PN'))return create([['p horizontal',2,1,2.5,.1],['q vertical',2,1,3,.1]],['O=(0,0)','P=(@0,0)','Q=(1,@1)','N=O+2*(Q-O)','M=O+4*(P-O)','R=Midpoint(P,N)','p=Polygon(O,M,N)','s=Segment(P,N)'],['u=Vector(Q,R)','v=Vector(O,P)']);
 if(t.includes('midpoint of PS'))return create([['a vertical',-2,-2.5,-.5,.1],['b horizontal',8,4,10,.1]],['P=(0,0)','S=(-2,2*@0)','Q=(@1,0)','R=Q+(S-P)','M=Midpoint(P,S)','p=Polygon(P,Q,R,S)','s=Segment(M,Q)','Z=M+1/3*(Q-M)'],['l=Line(P,R)']);
 if(t.includes('vector AB'))return graph('Translate D by AB',[['Horizontal',-9,-12,12,1],['Vertical',13,-15,15,1]],['D=(1,1)','u=Vector((0,0),(@0,@1))'],[-16,16,-16,18],['C=D+u','v=Vector(D,C)'],[['x','x(C)'],['y','y(C)']]);
}
export function printedGraphs(code,n,label,t,words,svg){
 if(!svg)return [];
 const one=m=>m?[{...m,label}]:[];
 const hist=bins=>one({kind:'histogram',bins,desc:'Class widths and frequencies'});
 if(code==='11-53'&&t.includes('waiting times')){
  const bars=[...svg.matchAll(/<rect [^>]*width="([\d.]+)" height="([\d.]+)"/g)];
  if(bars.length===3)return hist(bars.map(([,w,h],i)=>[[0,2,5][i],[2,5,10][i],(+w/23)*(+h/15)]));
 }
 if(code==='10-26'){
  if(words.includes('3 people'))return hist([[0,15,27],[15,25,30],[25,30,21],[30,35,18],[35,40,12],[40,60,18]]);
  if(words.includes('Mass (g) Frequency'))return hist([[0,10,40],[10,15,40],[15,20,30],[20,40,22]]);
  if(words.includes('4 days'))return hist([[0,1.5,32],[1.5,3,24],[3,6,40],[6,9,24],[9,15,32]]);
  if(words.includes('seconds'))return hist([[0,10,31],[10,30,44],[30,60,27],[60,120,18]]);
  if(words.includes('grams'))return hist([[0,20,2],[20,30,4],[30,40,6],[40,50,2],[50,90,4]]);
 }
 if(code==='10-45'&&words.includes('30 – 50')){
  const x=[30,50,60,70,80,110],params=[3,7,10,12,8].map((f,i)=>[x[i]+' to '+x[i+1],f,0,25,1]);
  return one(graph('Cumulative frequency',params,['A=(30,0)',...params.map((_,i)=>'BCDEF'[i]+'=('+x[i+1]+',y('+'ABCDE'[i]+')+@'+i+')'),'s=Polyline(A,B,C,D,E,F)'],[0,120,-5,55],['l: y=y(F)/2','m: y=y(F)/4','n: y=3*y(F)/4']));
 }
 if(code==='11-30'){
  if(n===2)return one(label==='I do'?journey([[0,0],[3,20],[4,20],[8,60]],'Distance (m)','Horizontal axis in seconds.'):journey([[0,0],[2,40],[3,40],[7,0]],'Distance (km)','Horizontal axis in hours.'));
  if(n===4&&label==='I do')return one(journey([[0,0],[2,30],[5,30],[8,0]],'Speed (m/s)','Horizontal axis in seconds.'));
  if(n===7&&label==='I do')return one(journey([[0,40],[4,55],[8,50],[12,20],[16,12]],'Speed (m/s) · trapezia','Estimated readings every four seconds. The segments are the tops of the trapezia.'));
  if(t.includes('two trapezia')){
   const pair=[[4,1],[6,1],[8,1],[8,2],[12,2],[12,3],[24,3]][label==='We do'?0:+label.split(' ').at(-1)];
   if(pair){const [a,b]=pair;return one(graph('Two trapezia and tangent',[['Initial speed',a,0,30,1],['Quadratic coefficient',b,1,4,.1],['Time (s)',2,0,4,.1]],['f(x)=@0+@1*x^2','A=(0,f(0))','B=(2,f(2))','C=(4,f(4))','P=(@2,f(@2))'],[-.4,4.5,-3,(a+16*b)*1.2],['s=Polyline(A,B,C)','l=Tangent(P,f)'],[['Distance estimate','f(0)+2*f(2)+f(4)'],['Acceleration','2*@1*@2']]))}
  }
  if(t.includes('helicopter'))return one(journey([[0,0],[30,20],[60,60],[70,60],[90,0]],'Distance (miles)','Horizontal axis in minutes after 11 am.'));
  if(n===11&&label==='Question 2')return one(journey([[0,0],[60,200],[80,200],[120,400],[180,600]],'Distance (m)','Horizontal axis in seconds.'));
  if(n===12)return one(journey(label==='Question 3'?[[0,0],[4,6],[6,6],[11,0]]:[[0,20],[10,20],[25,10],[30,10]],'Speed (m/s)','Horizontal axis in seconds.'));
 }
 if(code==='11-41')return one(vectors(t,label));
 if(code==='11-38'&&t.includes('Match these'))return transformations(label==='Question 3').map(m=>({...m,label}));
 if(code==='11-23'&&t.includes('drawing tangents'))return one(graph('Trace the printed cubic',[['Tangent at x',3,-1,4,.1]],['f(x)=x^3-5.077*x^2+6.591*x+0.945','A=(@0,f(@0))'],[-2.25,7.4,-2.4,6.2],['l=Tangent(A,f)'],[['Gradient','3*@0^2-10.154*@0+6.591']],'Curve fitted to the grid in the question. Compare x = 3 and x = 2.'));
 if(code==='10-7'&&t.includes('represented here'))return one(graph('Three number lines',[['Lower',-1,-5,1,1],['Upper',2,2,5,1]],['a=Ray((@1,3),(@1+1,3))','b=Ray((@0,2),(@0-1,2))','c=Segment((@0,1),(@1,1))','A=(@1,3)','B=(@0,1)','d=Circle((@0,2),0.08)','e=Circle((@1,1),0.08)'],[-6,6,0,4]));
 if(code==='11-11'){
  if(label==='Question 3')return one(graph('Straight boundary',[['Gradient',2,-4,4,.5],['Intercept',-2,-5,5,1]],['a: y>=@0*x+@1'],[-6,6,-6,6],['b: x<=3']));
  if(label==='Question 4')return one(graph('Region between two lines',[['Lower',-1,-5,0,1],['Upper',2,1,5,1]],['a: y<@0','b: y>=@1'],[-6,6,-6,6],['c: y>=-2*x-1']));
  if(label==='Question 7')return one(graph('Three boundaries',[['Rising gradient',2,1,4,.5],['Top',2,1,5,1]],['a: y>=@0*x+1','b: y>=@1','c: y<x-2'],[-6,6,-6,6]));
 }
 return [];
}
