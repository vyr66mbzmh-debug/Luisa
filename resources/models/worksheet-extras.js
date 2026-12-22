const axis=(label,n)=>{
 const width=Math.max(12,Math.ceil(Math.abs(n))+2);
 return [label,n,n-width,n+width,.5];
};
const vectorRows=[
 [4,6],[5,2],[5,2],[-1,7],[-5,-8],[-2,-1],[5,-5],[6,0],[0,9],[-3,0],
 [3,5],[6,2],[4,0],[0,7],[-2,4],[-5,-1],[8,-2],[-3,3],[-5,-5],[-10,0],
 [2,1,5,4],[-1,-5,2,10],[2,-3,-3,6]
];
const arrows=[
 [1,1,3,4],[1,1,5,2],[3,1,3,3],[2,0,4,2],[1,3,6,3],[1,3,5,1],[5,0,2,4],[4,2,1,2],
 [4,3,4,2],[3,3,5,1],[5,4,0,2],[4,4,2,1],[0,3,6,2],[1,1,5,2.5],[4,4,2.5,1]
];
function vectors(id,idx){
 if(id==='3.13.02'){
  const [x,y,u,v]=arrows[idx];
  return {kind:'construction',axes:true,desc:'Read the arrow',params:[axis('Slide right',0),axis('Slide up',0)],
   bounds:[-1,7,-1,5],commands:['A=('+x+'+@0,'+y+'+@1)','B=('+u+'+@0,'+v+'+@1)','v=Vector(A,B)'],
   features:['C=(x(B),y(A))','s=Segment(A,C)','t=Segment(C,B)'],readouts:[['Horizontal','x(B)-x(A)'],['Vertical','y(B)-y(A)']],
   note:'Move the arrow without turning it. Compare the horizontal and vertical steps.'};
 }
 if(id==='3.11.17'){
  const [dx,dy,x=0,y=0]=vectorRows[idx];
  const params=[axis('Start x',x),axis('Start y',y)];
  // The first ten prompts give directions in words. Their signed components
  // are the task, so they appear in the readout only after reveal.
  if(idx>=10)params.push(axis('Horizontal',dx),axis('Vertical',dy));
  const commands=['A=(@0,@1)','B=(@0+'+(idx<10?'('+dx+')':'@2')+',@1+'+(idx<10?'('+dy+')':'@3')+')','v=Vector(A,B)'];
  return {kind:'construction',axes:true,desc:'Translation vector',params,bounds:[-12,12,-8,12],commands,
   readouts:idx<20?[['Horizontal','x(B)-x(A)'],['Vertical','y(B)-y(A)']]:[['New x','x(B)'],['New y','y(B)']],
   note:'Slide the start of the vector. What changes about its endpoint?'};
 }
}

const lines={
 '2.10.26':[6,7,[[4,-1,0,5],[-2,7,0,3],[.75,-2,0,-8],[3.5,.5,0,0],[-3,1,0,-2],[4,1,0,-2.5],[-3,5,0,1]]],
 '2.10.29':[4,0,[[-3,1,0,2],[.25,-5,0,7],[-.5,0,0,-4],[-5,4,0,-8],[-3,9,0,0],[-2.5,3,0,4]]],
 '2.10.30':[0,10,[[2,null,0,5],[-3,null,0,7],[2/3,null,0,4],[-4,null,0,-1],[1,null,0,-6],[4,7,0,2],[-2,4,0,6],[3,1,0,-4],[1,6,0,5],[.5,3,0,-1],[2,5,0,7],[1/3,4,0,-5],[-5,1,0,2],[-.25,5,0,-4],[3,-1,0,3]]],
 '2.10.32':[0,8,[[7,null,1,3],[-2,null,4,3],[2,null,1,-4],[-3,null,-1,6],[2,1,3,1],[3,1,6,10],[5,-2,5,7],[4,-7,4,-3],[2,6,6,4],[-4,7,12,15],[.2,6,3,1],[-1/6,3,2,10]]]
};
function line(id,idx,src){
 const points=src.match(/^\((-?[\d.]+), *(-?[\d.]+)\) and \((-?[\d.]+), *(-?[\d.]+)\)$/);
 if(points){
  const [x,y,u,v]=points.slice(1).map(Number);
  const commands=['A=(@0,@1)','B=(@2,@3)','s=Segment(A,B)'];
  const features=id==='2.10.41'?['M=Midpoint(A,B)']:['v=Line(A,B)'];
  return {kind:'construction',axes:true,desc:'Two points',commands,features,params:[axis('A · x',x),axis('A · y',y),axis('B · x',u),axis('B · y',v)],
   bounds:[Math.min(0,x,u)-2,Math.max(0,x,u)+2,Math.min(0,y,v)-2,Math.max(0,y,v)+2],
   readouts:id==='2.10.41'?[['Length','Distance(A,B)'],['Midpoint x','x(M)'],['Midpoint y','y(M)']]:[['Gradient','(@3-@1)/(@2-@0)']],
   note:'Move one endpoint and compare the changes in the two coordinates.'};
 }
 const [offset,limit,rows]=lines[id]||[];
 const row=rows?.[idx-offset];if(!row)return;
 const [m,c,x,y]=row,parallel=idx-offset<limit;
 const params=[axis('Point x',x),axis('Point y',y),['Gradient',m,m-10,m+10,.1]];
 const commands=['A=(@0,@1)'];
 if(c!=null){params.push(axis('Intercept',c));commands.push('f(x)=@2*x+@3')}
 const slope=parallel?'@2':'(-1/@2)';
 return {kind:'construction',axes:true,desc:c==null?'Gradient and point':parallel?'Parallel line':'Perpendicular line',
  params,commands,features:['g(x)=@1+'+slope+'*(x-@0)'],readouts:[['Gradient',slope],['Intercept','g(0)']],
  bounds:[Math.min(-8,x-5),Math.max(8,x+5),Math.min(-8,y-5),Math.max(8,y+5)],
  note:'Move the point and predict the line through it. How does its gradient depend on the given gradient?'};
}

function machine(idx){
 if(idx>=16)return;
 const k=Math.floor(idx/4),reverse=idx%4===3;
 const value=[10,2.5,-3,31,5,12,2,28,25,49,121,2,2,10,-5,48][idx];
 const expression=['3*x+7','(x-3)*4','sqrt(x)-2','3*x^2'][k];
 const r=reverse?Math.max(12,value):Math.max(12,Math.abs(value),Math.abs([3*value+7,(value-3)*4,Math.sqrt(value)-2,3*value**2][k]));
 return {kind:'construction',desc:'Function machine',axes:true,bounds:[-r*.4,r*1.2,-r*.4,r*1.2],
  params:[axis(reverse?'Output':'Input',value)],commands:['f(x)='+expression,reverse?'u: y=@0':'u: x=@0'],
  readouts:reverse?[]:[['Output','f(@0)']],
  note:reverse?'Use the horizontal line to find all inputs that give this output.':'Follow the vertical line from the given input to the graph.'};
}

function recurring(src){
 const m=src.replaceAll(' ','').match(/^(\d+)\.(\d*?)(\d)̇(?:(\d+)̇)?(?:=.+)?$/);
 if(!m)return;
 const [,w,p,d,t='']=m,block=d+t;
 const base=+(w+'.'+p),scale=10**p.length,period=10**block.length;
 const amount='('+base+'+'+Number(block)+'*(1-'+period+'^(-@0))/('+scale+'*'+(period-1)+'))';
 const x=base+Number(block)/(scale*(period-1));
 return {kind:'construction',desc:'Recurring decimal',params:[['Copies of '+block,1,1,10,1]],axes:true,
  commands:['P=('+amount+',0)'],features:['Q=('+x+',0)'],readouts:[['Partial decimal',amount],['Limit',String(x)]],
  bounds:[base-.1/scale,base+1.1/scale,-.3/scale,.3/scale],
  note:'Add another copy of the repeating digits. Where is the point heading?'};
}

function terms(src){
 if(!src.includes('_'))return;
 const entries=src.replace(/,? *\.{2,}$/,'').split(',').map(s=>s.trim());
 const params=[],commands=[],values=[];
 for(const [i,s] of entries.entries()){
  if(/^_+$/.test(s))continue;
  const m=s.match(/^\((\d+)\/(\d+)\)$/),value=m?+m[1]/+m[2]:Number(s);
  if(!Number.isFinite(value))return;
  commands.push('P_'+(i+1)+'=('+(i+1)+',@'+params.length+')');
  values.push(value);params.push(axis('Term '+(i+1),value));
 }
 if(!params.length)return;
 const lo=Math.min(0,...values),hi=Math.max(1,...values);
 return {kind:'construction',desc:'Missing terms',params,commands,axes:true,bounds:[-1,entries.length+1,lo-1,hi+1],
  note:'Only the printed terms are marked. Use the horizontal gaps to find the positions of the missing terms.'};
}

export function worksheetExtras(id,idx,src){
 if(id.startsWith('2.10.'))return line(id,idx,src);
 if(id==='2.8.01')return machine(idx);
 if(id==='1.12.01'&&idx===7)return recurring('0.5̇7̇');
 if(id==='2.1.41'&&[2,4,5].includes(idx)){
  const m=recurring(({2:'0.7̇5̇',4:'0.31̇',5:'0.42̇7̇'})[idx]),target=({2:'25/33',4:'14/45',5:'47/110'})[idx];
  m.commands.push('s: x='+target);m.readouts.push(['Given fraction',target]);return m;
 }
 if(id==='2.7.03')return terms(src);
 if(['1.2.12','1.2.14','1.2.16'].includes(id))return recurring(src);
 if(id==='1.10.01'&&/^-?\d+(?:(?: or |, )-?\d+)+$/.test(src)){
  const nums=src.split(/ or |, /).map(Number);
  return {kind:'construction',desc:'Order the integers',params:nums.map((n,i)=>axis('Number '+(i+1),n)),axes:true,
   commands:nums.map((n,i)=>'P_'+(i+1)+'=(@'+i+',0)'),bounds:[Math.min(0,...nums)-2,Math.max(0,...nums)+2,-2,2],
   note:'Compare the positions on the number line. Which number is furthest left?'};
 }
 return vectors(id,idx);
}
