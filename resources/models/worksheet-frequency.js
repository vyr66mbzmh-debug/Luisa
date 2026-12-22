const histogram={
 '4.2.22':[
  ['Length (mm)',[0,20,60,90,100],[16,48,45,null],[4,0,0,5]],
  ['Mark',[0,5,15,30,50],[2,null,27,22],[2,8.5,0,0]],
  ['Time (min)',[0,4,10,18,24,28],[2,9,null,null,5],[0,0,6,5,2.5]]
 ],
 '4.2.24':[
  ['Length (cm)',[2,6,8,10,16],[3,7,9,5],null,7],
  ['Waiting time (s)',[0,20,40,70,120],[3.5,3,1.5,.5],null,50],
  ['Age (years)',[0,10,20,50,80,90],[2,3,5,3.5,4.5],null,50]
 ],
 '4.2.25':[
  ['Time (s)',[0,2,4,7,10],[1.5,3.5,1,3]],['Height (cm)',[0,2,4,5,10,15],[3.5,4,5,1,2]],
  ['Weight (kg)',[0,6,10,18,28],[1.5,2,1,.5]],['Distance (km)',[0,4,6,11,15,20],[4.5,8,2,1.5,5]]
 ]
};
function bars(id,idx,[unit,x,data,drawn,trial]){
 const library=id==='4.2.24'&&idx===2;
 const params=[],commands=[],features=[],readouts=[],areas=[],below=[];
 const top=x.at(-1);
 let high=0;
 function control(n,v,integer=false){
  params.push([n,v,integer?1:.05,v*2,integer?1:.05]);return '@'+(params.length-1);
 }
 let scale;
 if(drawn){
  const anchor=drawn.findIndex((v,i)=>v&&data[i]!=null);
  scale=control('Frequency '+x[anchor]+'–'+x[anchor+1],data[anchor],true)+'/'+((x[anchor+1]-x[anchor])*drawn[anchor]);
 }
 if(library)scale=control('Under 20 years',10,true)+'/50';
 if(!drawn)params.push(['Cut · '+unit,trial??top*.4,0,top,.05]);
 const cut=library?'@1':'@0';
 data.forEach((v,i)=>{
  const a=x[i],b=x[i+1],w=b-a,label=a+'–'+b;
  let d;
  if(drawn)d=drawn[i]?'('+scale+'*'+drawn[i]+')':'('+control('Frequency '+label,v,true)+'/'+w+')';
  else d=library?'('+scale+'*'+v+')':control('Density '+label,v);
  const f=w+'*'+d;
  areas.push(f);
  const rect='p_'+i+'=Polygon(('+a+',0),('+b+',0),('+b+','+d+'),('+a+','+d+'))';
  (drawn&&!drawn[i]?features:commands).push(rect);
  if(drawn)readouts.push(['Density '+label,d]);
  readouts.push(['Frequency '+label,f]);
  if(!drawn)below.push('If('+cut+'<'+a+',0,If('+cut+'<'+b+',('+cut+'-'+a+')*'+d+','+f+'))');
  high=Math.max(high,drawn?Math.max((v||0)/w,drawn[i]/2):library?v/5:v);
 });
 if(!drawn){
  commands.push('c:x='+cut);
  readouts.push(['Total',areas.join('+')],['Half total','('+areas.join('+')+')/2'],['Below cut',below.join('+')],['Above cut','('+areas.join('+')+')-('+below.join('+')+')']);
 }
 return {kind:'construction',desc:'Histogram',axes:true,independentAxes:true,params,commands,features,readouts,
  bounds:[-.08*top,1.12*top,-.1*high,1.25*high],
  note:drawn?'Use the printed bars to fix the density scale. Complete the missing bars using the class widths.':
   'The horizontal axis shows '+unit+'. The vertical axis is frequency density. Move the cut to compare the areas on either side.'};
}
const cumulative=[
 ['Height (cm)',10,10,[3,8,19,29,35,40]],['Speed (mph)',0,10,[6,10,22,35,44,50]],
 ['Time (hours)',0,5,[9,21,38,60,73,80]],['Cost (£)',20,20,[4,11,19,36,45,48]]
];
// Knots measured on the original grid. Interpolation between them is approximate.
const readings=[
 ['Height (cm)',0,10,[2,5,9,14,21,28,35,40],30],
 ['Speed (km/h)',10,10,[4,9,17,28,45,54,58,60],45],
 ['Age (years)',0,4,[2,7,14,25,36,49,65,74,78,80],25]
];
function graph([label,a,w,y,cut]){
 const n=y.length,top=a+n*w,max=y.at(-1);
 const commands=['A=('+a+',0)'],params=[],readouts=[];
 for(let i=0;i<n;i++){
  const b=a+(i+1)*w;
  let v=y[i];
  if(!cut){
   params.push(['Total to '+b,v,Math.ceil(((y[i-1]||0)+v)/2),i===n-1?v+10:Math.floor((v+y[i+1])/2),1]);
   v='@'+i;
  }
  const p='P_'+i;
  commands.push(p+'=('+b+','+v+')','s_'+i+'=Segment('+(i?'P_'+(i-1):'A')+','+p+')');
 }
 if(cut){
  params.push([label,cut,a,top,.1],['Cumulative frequency',max/2,0,max,.1]);
  commands.push('h:y=@1','v:x=@0','T=(@0,@1)');
  readouts.push(['Lower quarter',max+'/4'],['Upper quarter','3*'+max+'/4'],['Above reading',max+'-@1'],['Below (%)','100*@1/'+max]);
 }
 return {kind:'construction',desc:'Cumulative frequency',axes:true,independentAxes:true,params,commands,readouts,
  bounds:[-.08*top,1.12*top,-.1*max,1.2*max],
  note:cut?'Place T on the curve to read in either direction. The segments follow the printed grid, so readings are estimates.':
   'Match the running totals to their upper class boundaries. The horizontal axis measures '+label+'.'};
}
export function worksheetFrequency(id,idx){
 if(histogram[id])return bars(id,idx,histogram[id][idx]);
 if(id==='4.2.17')return graph(cumulative[idx]);
 if(id==='4.2.18')return graph(readings[idx]);
}
