// Dot plots stack equal observations. Each plotted coordinate is an
// observation from the printed list or an explicitly marked trial value.
const samples={
 '4.1.01/6':['Rovers',[27,23,32,21,23],'United',[28,27,25,29,27]],
 '4.1.01/7':['A',[19,18,12,19,17,20,14,19,15,16],'B',[18,15,16,11,15,18,14,18,17,19]],
 '4.1.05/12':['7A',[13,8,18,19,9,12,19,17,20,17],'7B',[15,16,15,12,18,17,20,18,7,10]],
 '4.1.07/3':['Values',[9,5,6,1,6,3,2]],'4.1.07/9':['Values',[13,4,7]],
 '4.1.19/6':['Bury',[0,2,0,1,1,4,0,2,3,1,2]],
 '4.1.19/7':['8A',[64,37,52,87,57,61,89,49,68,55,39],'8B',[71,92,63,83,81,62,55,48,84,90,73]]
};
const trials={
 '4.1.01/8':[[4,5,9],[3],'Range 5 and median 6.'],
 '4.1.01/9':[[7,12,13],[5,6],'Mode 7, range 6 and median 9.'],
 '4.1.05/13':[[5,8,3,6],[1],'Mean 6.'],
 '4.1.05/14':[[9,7,8,5],[2],'Mean 8.2.'],
 '4.1.05/15':[[-1,7,3],[1],'Mean 3.'],
 '4.1.05/16':[[7,4,5,3,3],[1],'Mean 4.5.'],
 '4.1.05/17':[[],[2,3,5,8],'Range 7, mean 8, mode 6 and median 6.5.'],
 '4.1.07/12':[[7,3,10,13],[2],'Five integers. Mean 8.'],
 '4.1.07/13':[[5,9,7,12,3],[1],'Six integers. Range 13.'],
 '4.1.07/14':[[2,5],[3,4],'Mean 9 and median 6.'],
 '4.1.07/15':[[],[1,2,3],'Three integers. Mean 5 and range 10.'],
 '4.1.07/16':[[],[3,6,9],'Three different positive integers. Mean 8 and median 11.'],
 '4.1.07/17':[[],[1,3,5,7],'Four integers. Mode 5, mean 7 and median 5.5.']
};
const tables=[
 ['Test mark',7,1,[6,7,5,2]],['Goals',0,1,[4,8,5,3]],['Age',11,1,[6,7,8,4]],['Pets',0,1,[11,15,3,1]],
 ['Messages',2,5,[5,8,4,3]],['Weight (g)',5,10,[2,4,3,1]],['Time (min)',1,2,[4,9,0,7]],['Height (cm)',110,20,[6,6,6,2]]
];
function table([unit,x,w,values]){
 const grouped=w>1;
 const params=[],commands=[],terms=[],freqs=[];
 values.forEach((f,i)=>{
  const a=x+i*w,z='@'+i;
  params.push([unit+' · '+a,f,0,Math.max(12,f*2),1]);
  commands.push('P_'+i+'=('+a+','+z+')','v_'+i+'=Segment(('+a+',0),P_'+i+')');
  terms.push(a+'*'+z);freqs.push(z);
 });
 const total='('+freqs.join('+')+')',sum='('+terms.join('+')+')';
 return {kind:'construction',desc:grouped?'Class midpoints':'Frequency plot',params,commands,axes:true,independentAxes:true,
  bounds:[x-w,x+4*w,-2,1.4*Math.max(...values)],readouts:[['Total frequency',total],['Weighted total',sum],[grouped?'Estimated mean':'Mean',sum+'/'+total]],
  note:'Read '+unit+' horizontally and frequency vertically. '+(grouped?'Each point stands at its class midpoint.':'Each stem represents repeated observations. Compare their heights and running totals.')};
}
function dots(id,idx,sample,trial){
 const params=[],commands=[],readouts=[];
 const quartile=id==='4.1.19';
 const correction=quartile&&idx===8;
 function plot(name,values,sign){
  const points=values.map((v,i)=>{
   if(trial){
    if(i<trial[0].length)return '('+v+')';
    const p='@'+params.length;
    params.push(['Trial '+(params.length+1),v,id==='4.1.07'&&idx===16?1:-10,30,id==='4.1.07'&&idx!==14?1:.1]);
    return p;
   }
   if(correction&&sign<0)return '('+v+'+@0)';
   if(correction)return '('+v+')';
   const p='@'+params.length;
   params.push([name+' '+(i+1),v,v-5,v+5,Number.isInteger(v)?1:.1]);
   return p;
  });
  const data='{'+points.join(',')+'}';
  points.forEach((v,i)=>{
   const stack=points.slice(0,i).map(w=>'If(abs('+v+'-'+w+')<0.001,1,0)');
   const height='(1'+(i?'+'+stack.join('+'):'')+')';
   commands.push((sign>0?'P_':'R_')+(i+1)+'=('+v+','+(sign>0?'':'-')+height+')');
  });
  if(quartile)readouts.push([name+' Q1','Q1('+data+')'],[name+' Q3','Q3('+data+')'],[name+' IQR','Q3('+data+')-Q1('+data+')']);
  if(id!=='4.1.05'||trial)readouts.push([name+' median','Median('+data+')'],[name+' range','Max('+data+')-Min('+data+')']);
  if(!quartile&&id!=='4.1.01')readouts.push([name+' mean','Mean('+data+')']);
 }
 if(correction)params.push(['8B correction',1,0,5,1]);
 const [name,values,other,second]=sample;
 plot(name,values,1);if(other)plot(other,second,-1);
 const all=values.concat(second||[]),lo=Math.min(...all),hi=Math.max(...all);
 const height=Math.max(4,...all.map(v=>all.filter(x=>x===v).length))+1;
 let note=trial?trial[2]+' Adjust the missing values and check every condition.':
  'Equal values stack vertically. '+(other?name+' appears above the axis and '+other+' below.':'Compare the middle, highest stack and extremes.');
 if(quartile&&idx===6)note+=' Compare with Wigan’s median of 1 and interquartile range of 3.';
 return {kind:'construction',desc:trial?'Missing observations':'Dot plot',params,commands,readouts,axes:true,independentAxes:true,
  bounds:trial?[-6,26,-1,6]:[lo-3,hi+3,other?-height:-1,height],note};
}
function totals(idx){
 const [count,x]=[[4,20],[5,40],[10,45],[6,8],[5,7.8],[10,2.2]][idx-6];
 const total=idx<9;
 const size=total?x:count*x;
 return {kind:'construction',desc:'Mean and total',axes:true,independentAxes:true,bounds:[-1,count*1.6,-4,size*1.6],
  params:[['Count',count,1,20,1],[total?'Total':'Mean',x,.1,2*x,.1]],
  commands:['f(x)=x*@1'+(total?'/@0':''),'P=(@0,f(@0))','A=(1,f(1))'],readouts:[['Mean','f(1)'],['Total','f(@0)']],
  note:'The horizontal axis shows the count and the vertical axis the total. Compare the values at one and at the given count.'};
}
export function worksheetAverages(id,idx,src){
 if(!id.startsWith('4.1.'))return;
 const key=id+'/'+idx;
 if(id==='4.1.14'||id==='4.1.16')return table(tables[idx+(id==='4.1.16'?4:0)]);
 if(id==='4.1.05'&&idx>=6&&idx<12)return totals(idx);
 const trial=trials[key];
 if(trial)return dots(id,idx,['Set',trial[0].concat(trial[1])],trial);
 const sample=samples[key]||(id==='4.1.19'&&idx===8?samples['4.1.19/7']:null);
 if(sample)return dots(id,idx,sample);
 const match=src.match(/(-?\d+(?:\.\d+)?(?:,\s*-?\d+(?:\.\d+)?){2,})$/);
 if(match)return dots(id,idx,['Set',match[1].split(',').map(Number)]);
}
