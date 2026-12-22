import {parse} from './worksheet-algebra.js';
// Every input is its printed value followed by the unit of rounding.
// The listed expressions are monotone in each variable throughout the
// specified box, so extrema occur at its corners.
const box=(label,f,...args)=>[label,f,args];
const single=(x,w,u)=>box('Measurement ('+u+')','a',[u,x,w]);
const direct={
 '1.9.01':{36:single(21.7,.1,'cm'),37:single(16.25,.01,'cm')},
 '1.9.18':[
  box('Perimeter (mm)','2*(a+b)',['Length (mm)',600,10],['Width (mm)',400,10]),
  box('Area (mm²)','a*b',['Length (mm)',600,10],['Width (mm)',400,10]),
  box('Perimeter (m)','2*(a+b)',['Length (m)',25,1],['Width (m)',20,1]),
  box('Area (m²)','a*b',['Length (m)',25,1],['Width (m)',20,1]),
  box('Total (kg)','a+b',['Ola (kg)',47,1],['Tia (kg)',55,1]),
  box('Difference (kg)','b-a',['Ola (kg)',47,1],['Tia (kg)',55,1]),
  box('Speed (km/h)','a/b',['Distance (km)',240,1],['Time (h)',4,1]),
  box('Density (kg/m³)','a/b',['Mass (kg)',5,.5],['Volume (m³)',2.1,.1]),
  box('Volume (cm³)','a*b*c',['Length (cm)',8,1],['Width (cm)',10,1],['Height (cm)',12,1])
 ],
 '1.9.19':[
  box('10a','10*a',['a',40,10]),box('a + b','a+b',['a',40,10],['b',8,1]),box('a × b','a*b',['a',40,10],['b',8,1]),
  box('e − f','a-b',['e',20,5],['f',2.5,.1]),box('e ÷ f','a/b',['e',20,5],['f',2.5,.1]),box('e²','a^2',['e',20,5]),
  box('√p','√a',['p',200,100]),box('1000 ÷ pq','1000/(a*b)',['p',200,100],['q',25,1]),box('√(1 ÷ (p − q))','√(1/(a-b))',['p',200,100],['q',25,1]),
  ...['2*(a+c-b)','c/(a-b)','c-a*2^b'].map((f,i)=>box(['2(x + z − y)','z ÷ (x − y)','z − x × 2ʸ'][i],f,['x',3,1],['y',1.5,.1],['z',12,1]))
 ],
 '1.9.21':[
  box('Area (cm²)','a*b',['Width (cm)',1.86,.01],['Length (cm)',4.63,.01]),
  box('Speed (km/h)','a/b',['Distance (km)',75,1],['Time (h)',1.23,.01]),
  box('d','√(a/b)',['b',5.63,.01],['c',1.78,.01]),box('t','0.15*a^2*b',['u',7.6,.1],['v',12.4,.1]),
  box('y','a*(b-c)',['c',3.9,.1],['d',18.3,.1],['e',3.26,.01]),
  box('Density (g/cm³)','d/(a*b*c)',['Length (cm)',8.29,.01],['Width (cm)',6.51,.01],['Height (cm)',2.89,.01],['Mass (g)',562,1]),
  box('Sector area (cm²)','a*π*b^2/360',['Angle (°)',78.2,.1],['Radius (cm)',12.8,.1])
 ],
 '1.9.22':[
  single(286,1,'m'),single(21,1,'cm'),single(7.8,.1,'cm'),single(5.24,.01,'kg'),single(80,10,'cm'),single(5.6,.1,'kg'),
  box('Perimeter (cm)','4*a',['Side (cm)',4.1,.1]),box('Area (cm²)','a*b',['Length (cm)',10,1],['Width (cm)',15,1]),
  box('a','a-b',['c',18,1],['b',4.7,.1]),box('p','a/b',['q',20,10],['r',6.3,.1]),
  box('c','(a-b)/c',['d',46,1],['e',8.5,.1],['f',15,1]),box('x','3*a/(b-c)',['a',28,1],['g',18,1],['b',12,1])
 ]
};
const tidy=x=>+x.toPrecision(12);
function interval([desc,f,inputs]){
 const tree=parse(f);
 const names=(values)=>Object.fromEntries(values.map((v,i)=>['abcd'[i],v]));
 const params=inputs.map(([n,x,u])=>[n+' · nearest '+u,x,tidy(x-u),tidy(x+u),u/100]);
 const corners=Array.from({length:2**inputs.length},(_,mask)=>
  names(inputs.map(([,v,w],i)=>tidy(v+(mask&(1<<i)?1:-1)*w/2))));
 corners.sort((a,b)=>tree.at(a)-tree.at(b));
 const low=corners[0],high=corners.at(-1),bottom=tree.at(low),top=tree.at(high),pad=(top-bottom)*.6;
 const [,x,u]=inputs[0];
 const expr=tree.expr(names(inputs.map((_,i)=>i?'@'+i:'x')));
 const commands=['f(x)='+expr,'P=(@0,f(@0))'];
 const features=['L=('+low.a+','+tree.expr(low)+')','U=('+high.a+','+tree.expr(high)+')','l:y=y(L)','h:y=y(U)'];
 return {kind:'construction',desc,params,commands,features,readouts:[['Trial','f(@0)'],['Lower bound','y(L)'],['Upper bound','y(U)']],
  axes:true,independentAxes:true,bounds:[x-1.2*u,x+1.2*u,bottom-pad,top+pad],
  note:'The horizontal axis tracks '+inputs[0][0]+'. Explore beyond the rounding interval, then find its endpoints. Compare the limiting values vertically. An endpoint need not be attainable.'};
}
const estimates=[
 [[3.3,2194,1.2],'a*b*c'],[[17.8,67.3,12.29],'(a+b)/c'],[[47,78.6,.53],'a*b/c'],[[1.78,62.1,43.3],'a^3/(b+c)'],
 [[103,.98,19],'√a/(b*c)'],[[5.34,3.296,.195],'(a+b)/c'],[[4.12,.53,7.97],'(a*b)^2/(c^(1/3))']
];
function estimate([data,f]){
 const tree=parse(f);
 const vars=Object.fromEntries(data.map((x,i)=>['abc'[i],x]));
 const actual=tree.at(vars),params=data.map((x,i)=>{
  const step=+('1e-'+Math.max(0,String(x).split('.')[1]?.length||0));
  return ['Trial '+(i+1),x,step,2*x,step];
 });
 return {kind:'construction',desc:'Estimate and compare',params,axes:true,independentAxes:true,
  commands:['f(x)='+tree.expr({a:'x',b:'@1',c:'@2'}),'P=(@0,f(@0))'],features:['u:y='+actual],
  readouts:[['Trial','f(@0)'],['Unrounded inputs',tree.expr(vars)],['Trial minus actual','f(@0)-('+tree.expr(vars)+')']],
  bounds:[0,2*data[0],0,actual*2],note:'Move each input to its one-significant-figure estimate. Compare the new value at P with the original calculation.'};
}
function compare(idx){
 const [x,u,y,v]=[[80,10,84,1],[44.7,.1,45,1],[.7,.1,.7,.01]][idx-17];
 const l=Math.min(x-u,y-v),r=Math.max(x+u,y+v);
 const round=(s,d)=>'floor('+s+'/'+d+'+0.5)*'+d;
 return {kind:'construction',desc:'Two rounding conditions',params:[['Trial number',x,l,r,v===.01?.001:.01]],axes:true,independentAxes:true,
  commands:['A=('+x+',1)','B=('+y+',2)','t:x=@0'],
  features:['s=Segment(('+(x-u/2)+',1),('+(x+u/2)+',1))','v=Segment(('+(y-v/2)+',2),('+(y+v/2)+',2))'],
  readouts:[['First rounding',round('@0',u)],['Second rounding',round('@0',v)]],bounds:[l,r,0,3],
  note:'Slide a trial value between the two scales. Which values give the required results on both rows?'};
}
export function worksheetPrecision(id,idx){
 const row=direct[id]?.[idx];if(row)return interval(row);
 if(id==='1.9.11')return estimate(estimates[idx]);
 if(id==='1.9.06'&&idx>=17)return compare(idx);
 if(id==='1.9.10'&&idx===12)return {kind:'construction',desc:'Paint coverage',params:[['Wall count',2,1,5,1],['Height (m)',2.15,1,4,.01],['Width (m)',6.89,4,9,.01],['Coverage (m²)',11,5,20,1]],
  commands:['p=Polygon((0,0),(@2,0),(@2,@0*@1),(0,@0*@1))','s=Segment((0,@1),(@2,@1))','v=Segment((0,@3/@2),(@2,@3/@2))'],
  bounds:[-1,10,-1,7],readouts:[['Area (m²)','@0*@1*@2'],['Litres','@0*@1*@2/@3']],note:'Compare the stacked walls with the height covered by one litre. Try rounding the dimensions and coverage.'};
 if(id==='1.9.10'&&idx===13){
  const values=[44.37,44.44,44.48,44.53,44.55,44.63,44.67,44.71];
  const commands=values.map((x,i)=>'P_'+i+'=('+x+',0)');
  const pick=n=>values.map((x,i)=>'If(abs(@'+n+'-'+(i+1)+')<0.5,'+x+',0)').join('+');
  commands.push('A=('+pick(0)+',1)','B=('+pick(1)+',1)');
  return {kind:'construction',desc:'Compare rounded pairs',axes:true,independentAxes:true,commands,params:[['First position',1,1,8,1],['Second position',2,1,8,1]],
   readouts:['A','B'].flatMap(k=>[[k+' · 1 dp','floor(x('+k+')*10+0.5)/10'],[k+' · 2 sf','floor(x('+k+')+0.5)']]),
   bounds:[44.3,44.8,-.5,1.5],note:'Choose two different entries. Compare their nearest whole numbers and nearest tenths.'};
 }
}
