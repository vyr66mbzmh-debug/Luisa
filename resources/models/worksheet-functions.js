const evalRows=[
 [['5*x+2'],[3,7,-4,-.5]], [['x^2-4'],[4,6,-2,.9]], [['x^3-3*x^2-2*x+1'],[0,1,-1,1.5]],
 [['sqrt(2*x+5)'],[2,10,-2,-1.78]],[['3*x-5','4*x+1'],[-1,2]],[['2*x^2-1','5*x+2'],[-3,-5]]
];
const domainRows=['5*x+1','x^2-3','sqrt(2*x+1)','x+9','2*x^2','x/(x+1)','3/x','x/(x-2)','(x+1)/(x+2)','sqrt(x)','sqrt(x-3)','sqrt(x+2)','2/(x-1)+3/(x+5)','sqrt(2*x-1)'];
const discrete=[[1,2,3],[3,4,5],[2,4,12],[1,2,3,4],[1,2,3,4],[1,2,3,4]];
function values(id,idx){
 const domain=id==='2.8.10',restricted=domain&&idx<6;
 const [expressions,inputs]=domain?[[domainRows[idx]],discrete[idx]||[2.5]]:evalRows[idx];
 const commands=restricted?[]:expressions.map((e,i)=>'fg'[i]+'(x)='+e);
 const params=[],readouts=[],features=[];
 inputs.forEach((x,i)=>{
  const v='@'+i;
  params.push(['Input '+(i+1),x,x-12,x+12,.01]);
  const f=expressions.length===1?'f':'fg'[i];
  const output=restricted?expressions[0].replaceAll('x',v):f+'('+v+')';
  commands.push('P_'+i+'=('+v+',0)');
  features.push('Q_'+i+'=('+v+','+output+')');
  readouts.push(['Output '+(i+1),output]);
 });
 if(!restricted)commands.push('u: x=@0');
 const bounds=domain?(restricted?[-1,14,-1,idx===5?1.5:35]:[-9,9,-10,10]):[[-6,9,-25,45],[-5,8,-6,38],[-3,5,-8,5],[-4,12,-1,7],[-8,5,-30,20],[-6,5,-28,25]][idx];
 return {kind:'construction',desc:domain?'Domain and range':'Evaluate at the given inputs',params,commands,features,readouts,bounds,
  axes:true,independentAxes:true,note:restricted?'Only the marked horizontal inputs are in this domain. Match each one with its output.':
   domain?'Move the input. At which values does the curve have no real output?':'Each point on the horizontal axis marks an input in the exercise. Follow it up or down to the appropriate graph.'};
}
function grid(idx){
 // These prompts supply a grid, not an equation. The simple interpolants
 // use the visible intercepts and scale. Keep the original grid authoritative.
 const i=Math.floor(idx/4),f='fgh'[i],x=[1,4,2,5,1,4,5,-1,1,-1,3,2.5][idx];
 const expr=['4/x','x*(x-2)*(x-5)/4','-x*(x+1)*(x-4)/2'][i];
 const bounds=[[-.1,7.2,-.1,5.2],[-2,6,-5,5],[-2.5,5,-2,7.5]][i];
 return {kind:'construction',desc:'Read the printed graph',params:[['Input',x,i===0?.1:-2,i===0?7:5,.1]],
  commands:[f+'(x)='+expr,'u: x=@0'],features:['P=(@0,'+f+'(@0))','s=Segment(P,(0,y(P)))'],readouts:[['Estimated output',f+'(@0)']],
  axes:true,independentAxes:true,bounds,note:'This curve follows the visible points on the printed grid. Read an estimate from that grid and compare it with the model.'};
}
const combinations={
 '2.8.11':[
  [['x+5'],['f(4*x)']],[['sqrt(x)'],['f(x-3)'],5],[['x/2'],['f(x^2)']],
  [['3*x+7'],['f(x+1)']],[['x^2-4'],['f(2*x)']],[['1/(3*x)'],['f(x-4)']],
  [['x^2+2*x-1'],['f(3*x)']],[['x/(x+1)'],['f(x+5)']],[['x/2-3'],['f(11+4*x)']],
  [['5-4*x'],['f(x+1)','3']],[['x-10'],['f(x^2)','3*x']],[['x^2'],['f(2*x+1)-f(x-3)','15*x']]
 ],
 '2.8.17':[
  [['x-1','5-2*x'],['f(g(x))']],[['2*x^2','x+3'],['f(g(x))']],
  [['2*x+1','4*x+3'],['g(f(x))']],[['3/x','2*x-1'],['g(f(x))']],
  [['2*x-3'],['f(f(x))','x'],2],[['x^2','5+x'],['f(g(x))','g(f(x))']],[['x^2','5+x'],['f(g(x))','g(f(x))']],
  [[null,'1/(1-x)'],['g(g(x))','(x-1)/x']],[[null,'1/(1-x)'],['g(g(g(x)))'],3],
  [['3-x','x^2-14','x-2'],['f(x)','g(f(h(x)))']]
 ],
 '2.8.26':[
  [['x^2+6'],[],4],[['x/(x+5)'],[],-1],[['2*(x-1)^2'],[],1.5],[['3*x-1','11'],[]],
  [['3/(2*x-4)','1'],[]],[['x^2','x+6'],[]],[['3*x/(x-4)'],[]],[['2*x^2','x-5'],['f(g(x))'],8],
  [['4-3*x','1/(2*x+1)'],['g(f(x))']],[['4*x-7','x'],['(x+7)/4']],[['3*x/(2*x-1)','x'],['x/(2*x-3)']],
  [['3/(2*x+1)','5-x'],['f(g(x))','-1']],[['2*x/(1-3*x)','x'],['x/(3*x+2)']],[ [null,'2*x/(x+1)'],['g(g(x))']]
 ]
};
function transformed(id,idx,[original,changed,x]){
 const commands=original.flatMap((e,i)=>e?['fgh'[i]+'(x)='+e]:[]);
 const features=changed.map((expr,i)=>'h'+(i+1)+'(x)='+expr);
 const query=changed.length?changed.map((_,i)=>'h'+(i+1)):original.map((_,i)=>'fg'[i]);
 const readouts=query.map((fn,i)=>['Value '+(i+1),fn+'(@0)']);
 const inverse=id==='2.8.26'&&[9,10,12].includes(idx);
 const start=x??1.5;
 commands.push('P=(@0,0)','u: x=@0');
 return {kind:'construction',desc:inverse?'Reflect in the diagonal':'Compare function values',params:[[x==null?'Trial x':'Input',start,-10,12,.05]],
  axes:true,bounds:[-10,12,-15,35],commands,features,readouts,
  note:inverse?'Swap input and output. Where is the reflected point relative to the diagonal?':
   'Follow the marked input through the printed rule. Check the domain of each function before using its output.'};
}

function inversion(idx){
 const g=idx<14,start=[4,5,-4,-3][idx-12],fn=g?'g':'f';
 const expr=g?'If(x>=3,x^2-6*x+3)':'If(x<=-2,3*x^2+12*x-2)';
 const commands=[fn+'(x)='+expr,'u: y=x','P=(@0,'+fn+'(@0))'];
 if(idx%2)commands.push('v: y='+start);
 return {kind:'construction',desc:'Inverse on a restricted domain',params:[['Input',start,g?3:-9,g?10:-2,.1]],
  axes:true,bounds:[-16,16,-16,16],commands,features:['Q=(y(P),x(P))'],readouts:[['Reflected x','y(P)'],['Reflected y','x(P)']],
  note:'Trace only the allowed branch. Swap the coordinates of P to check a point on the inverse.'};
}

const derivatives={
 '2.12.05':[
  ['x^2-3*x+7','2*x-3',3,7],['x^3+4*x^2-9*x','3*x^2+8*x-9',2,6],['x+9/x','1-9/x^2',3,6],
  ['x^2-4','2*x'],['x^2+8*x+15','2*x+8'],['7-6*x-x^2','-6-2*x'],['2+5*x-x^2','5-2*x'],
  ['x^3-3*x^2+4','3*x^2-6*x'],['3*x+12/x^2','3-24/x^3'],
  ['x^2+@1*x+@2','2*x+@1',-4,-11,['a','b']],['@1+@2*x-x^2','@2-2*x',3,10,['c','d']]
 ],
 '2.12.07':[
  ['x*(30-2*x)','30-4*x',null,null,null,[.1,14.9,0,125]],['0.2*x^2-10*x+1750','0.4*x-10',null,null,null,[0,60,1580,1900]],
  ['720/x+0.2*x+6','-720/x^2+0.2',null,null,null,[10,120,0,90]],['x*(5-x)^2','(5-x)^2-2*x*(5-x)',null,null,null,[.1,4.9,0,22]],
  ['x*(120/2-x)','60-2*x',null,null,null,[.1,59.9,0,1000]],['x*(80/2-x)','40-2*x',null,null,null,[.1,39.9,0,450]]
 ],
 '2.12.08':[
  ['5*x^2+8*x+3','10*x+8',6,'10'],['x^3+2*x^2+10*x-3','3*x^2+4*x+10',2,'6*x+4'],
  ['0.5*x^3-0.1*x^2','1.5*x^2-0.2*x',4,'3*x-0.2'],['5*x+3*x^2+x^3','5+6*x+3*x^2',.5,'6+6*x'],
  ['2*x^2-6*x','4*x-6',null,'4'],['2*x^3-15*x^2+9*x','6*x^2-30*x+9',null,'12*x-30'],['2*x^2-3/x','4*x+3/x^2',5,'4-6/x^3']
 ],
 '2.12.09':[
  ['4*x^2+5*x-7','8*x+5'],['(2*x-3)*(x+5)','4*x+7'],['(x^5-3*x^2)/x^2','3*x^2'],
  ['15*x^2+2/x','30*x-2/x^2'],['x^2*(3-x)','6*x-3*x^2',-4,null,null,[-6,6,-10,150]],
  ['4*x^2-@1*x','8*x-@1',-2,null,['k']],['x^2-5*x+1','2*x-5'],['x^3-5*x^2+3*x','3*x^2-10*x+3',4,'6*x-10'],
  ['x^3/3-3*x^2+5*x','x^2-6*x+5'],['x^3-5*x^2+3*x-2','3*x^2-10*x+3'],
  ['60*x-x^2','60-2*x',null,null,null,[.1,59.9,0,1000]]
 ]
};
function calculus(id,idx,[f,d,x,y,variables,view]){
 const motion=typeof y==='string',applied=id==='2.12.07'||id==='2.12.09'&&idx===10;
 const bounds=view||(motion?[-.5,8,-50,idx===0?300:100]:[-9,9,-25,40]);
 const start=x??(applied?Math.floor(bounds[1]/3):1);
 const params=[[motion?'Time (s)':'x',start,motion?.1:bounds[0],bounds[1],id==='2.12.07'&&idx===1?1:.1]];
 if(variables)for(const name of variables)params.push(['Trial '+name,1,-20,20,.5]);
 const commands=['f(x)='+f,'u: x=@0'],features=['T=(@0,f(@0))','v=Tangent(T,f)'];
 if(typeof y==='number')commands.push('A=('+x+','+y+')');
 if(id==='2.12.09'&&idx===5)commands.push('w: y=-6*(x+2)+f(-2)');
 const readouts=[[motion?'Position':'Value','f(@0)'],[motion?'Velocity':'Gradient',d.replaceAll('x','@0')]];
 if(motion)readouts.push(['Acceleration',y.replaceAll('x','@0')]);
 return {kind:'construction',desc:motion?'Motion of a particle':'Curve and tangent',params,commands,features,readouts,bounds,axes:true,independentAxes:true,
  note:motion?'Time runs along the horizontal axis. Compare the gradient with the velocity.':
   applied?'Move the input across the physically meaningful range. Check whether a horizontal tangent gives a maximum or minimum.':
   'Move along the curve. Compare the slope of the tangent with the gradient you predict.'};
}

export function worksheetFunctions(id,idx){
 if(id==='2.8.06'||id==='2.8.10')return values(id,idx);
 if(id==='2.8.08')return grid(idx);
 if(id==='2.8.23'&&idx>=12)return inversion(idx);
 const combo=combinations[id]?.[idx];if(combo)return transformed(id,idx,combo);
 const curve=derivatives[id]?.[idx];if(curve)return calculus(id,idx,curve);
}
