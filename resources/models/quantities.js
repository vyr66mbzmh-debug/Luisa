import {study} from './studies.js';
const field=(k,v,step=.1)=>[k,v,step,Math.max(v*2,step*10),Math.min(step,v)];
function weighted(values,counts){
 if(values.length!==counts.length||counts.some(n=>n<0)||!counts.some(n=>n>0)||values.length>15)return;
 const params=values.map((v,i)=>['Frequency of '+v,counts[i],0,Math.max(10,2*counts[i]),1]);
 const sum=values.map((v,i)=>v+'*@'+i).join('+'),n=counts.map((v,i)=>'@'+i).join('+');
 const commands=values.map((v,i)=>'bar'+i+'=Segment(('+v+',0),('+v+',@'+i+'))');
 const average='('+sum+')/('+n+')';
 const pad=Math.max(1,(Math.max(...values)-Math.min(...values))*.1);
 return {kind:'construction',desc:'Frequency and mean',bounds:[Math.min(...values)-pad,Math.max(...values)+pad,-1,Math.max(...counts)*2.2],independentAxes:true,axes:true,commands,params,
  features:['u: x='+average],readouts:[['Number of observations',n],['Total',sum],['Mean',average]],note:'The height at each value shows its frequency. Move a frequency to see how the balance point changes.'};
}
function quantities(t){
 const bag=t.match(/(\d+) red(?: counters)? and (\d+) (green|blue) (?:beads|counters|balls|tokens)/i);
 if(bag&&/replacement/i.test(t)){
  const blue=bag[3].toLowerCase()==='blue';
  return study('bag',[+bag[1],+bag[2],/with replacement/i.test(t)?1:0],{controls:['Red',blue?'Blue':'Green','Replacement'],outcomes:blue?'RB':'RG'});
 }
 const tennis=t.match(/(\d+) play tennis, (\d+) swim and (\d+) do both/i);
 const clubs=t.match(/Of (\d+) pupils, (\d+) chose drama, (\d+) chose art and (\d+) chose neither/i);
 if(tennis||clubs){
  const [a,b]=tennis?['Tennis','Swimming']:['Drama','Art'];
  const params=tennis?[field(a,+tennis[1],1),field(b,+tennis[2],1),field('Both',+tennis[3],1)]:
   [field(a,+clubs[2],1),field(b,+clubs[3],1),field('Neither',+clubs[4],1),field('Total',+clubs[1],1)];
  const both=tennis?'@2':'(@0+@1+@2-@3)';
  return {kind:'construction',desc:'Conditional probability',params,bounds:[-6,6,-4,4],commands:['c=Circle((-1.45,0),3)','d=Circle((1.45,0),3)',
   'a=Text("'+a+'",(-4,3.2))','b=Text("'+b+'",(1.6,3.2))'],
   features:['P=Text(@0-'+both+',(-3,0))','Q=Text('+both+',(0,0))','R=Text(@1-'+both+',(3,0))'],
   readouts:[['Both',both],['Probability given '+b,both+'/@1']],note:'The right circle is the group you know the person belongs to. Which part belongs to both groups?'};
 }
 const ratio=t.match(/a:b=(\d+):(\d+)[^=]{0,20}b:c=(\d+):(\d+)/i);
 if(ratio){
  const params=ratio.slice(1).map((v,i)=>field(['A','B (first ratio)','B (second ratio)','C'][i],+v,1));
  const n=Math.max(...ratio.slice(1).map(Number))**2;
  return {kind:'construction',desc:'Match the shared part',params,bounds:[-1,1.3*n,-1,6],independentAxes:true,commands:['a=Segment((0,4),(@0*@2,4))','b=Segment((0,3),(@1*@2,3))','c=Segment((0,2),(@2*@1,2))','d=Segment((0,1),(@3*@1,1))'],
   readouts:[['A','@0*@2'],['B','@1*@2'],['C','@3*@1']],note:'Scale both ratios to give B the same length in the middle two rows.'};
 }
 const pc=t.replace(/(\d),(\d{3})/g,'$1$2').match(/(increase|decrease)\s*[£＄]?(\d+(?:\.\d+)?)\D{1,25}(\d+(?:\.\d+)?)%/i);
 if(pc){
  const x=+pc[2],down=/decrease/i.test(pc[1]),factor=down?'(1-@1/100)':'(1+@1/100)';
  return {kind:'construction',desc:pc[1]+' by a percentage',axes:true,params:[field('Original',x),field('Percentage',+pc[3])],bounds:[-.1*x,1.7*x,-.1*x,2*x],commands:['f(x)=x*'+factor,'g(x)=x','p: x=@0'],features:['P=(@0,f(@0))'],readouts:[['Multiplier',factor],['New value','f(@0)']],note:'Compare the new value with the original on the line y = x.'};
 }
 const sas=t.match(/sides(?: of a triangle)? (?:are|measure) (\d+(?:\.\d+)?)\s*(?:cm|m|mm)? and (\d+(?:\.\d+)?)[^\d]{1,50}included angle (?:is|of) (\d+(?:\.\d+)?)°/i);
 if(sas)return {kind:'triangle',desc:'Included angle',sides:sas.slice(1).map(Number)};
 const speed=t.match(/speed for (\d+(?:\.\d+)?) km,\s*(\d+(?:\.\d+)?) hours/i);
 const density=t.match(/mass is (\d+(?:\.\d+)?)g and the volume is (\d+(?:\.\d+)?)/i);
 const volume=t.match(/density is (\d+(?:\.\d+)?).*?mass is (\d+(?:\.\d+)?)g/i);
 const force=t.match(/force of (\d+(?:\.\d+)?)N.*?area of (\d+(?:\.\d+)?)/i);
 const travel=t.match(/travelling at (\d+(?:\.\d+)?)m\/s.*?travel (\d+(?:\.\d+)?) metres/i);
 const data=speed||density||volume||force||travel;
 if(data){
  const [a,b,c]=speed?['Distance (km)','Time (h)','Speed (km/h)']:density?['Mass (g)','Volume (cm³)','Density (g/cm³)']:force?['Force (N)','Area (m²)','Pressure (Pa)']:travel?['Distance (m)','Speed (m/s)','Time (s)']:['Mass (g)','Density (g/cm³)','Volume (cm³)'];
  const x=+(volume||travel?data[1]:data[2]),y=+(volume||travel?data[2]:data[1]);
  return {kind:'construction',desc:c,axes:true,independentAxes:true,bounds:[-.1*x,2*x,-.1*y,2*y],params:[field(a,y),field(b,x)],
   commands:['f(x)=x*@0/@1','P=(@1,@0)'],features:['Q=(1,f(1))'],readouts:[[c,'@0/@1']],note:'Read '+b.toLowerCase()+' horizontally and '+a.toLowerCase()+' vertically. What does the gradient measure?'};
 }
}
export function wordProblem(text,label){
 const t=text.split('<svg')[0].replace(/\\(?:,|!|:|;| )|[$~]/g,'').replace(/\^\{?\\circ\}?/g,'°').replace(/\\(?:mathrm|text)\{([^{}]*)\}/g,'$1');
 let model=quantities(t);
 if(!model&&/mean|median|mode|range|scores/i.test(text)){
  const arr=text.match(/\\begin\{array\}\{[^}]+\}([^\\]*(?:\\text\{[^}]*\})?[^\\]*)\\\\\\hline(.*?)\\end\{array\}/);
  if(arr){
   const nums=s=>s.split('&').slice(1).map(Number);
   const xs=nums(arr[1]),ys=nums(arr[2]);
   if(xs.length&&[...xs,...ys].every(Number.isFinite))model=weighted(xs,ys);
  }
  const series=[...text.matchAll(/\$([^$]+)\$/g)].map(m=>m[1].split(/\\quad\s*|,\s*/).map(Number)).find(v=>v.length>=4&&v.every(Number.isFinite));
  if(!model&&series)model=study('data',series,{controls:series.map((x,i)=>'Observation '+(i+1))});
  const combined=t.match(/(\d+) scores have mean (\d+). Another (\d+) have mean (\d+)/);
  if(combined)model=weighted([+combined[2],+combined[4]],[+combined[1],+combined[3]]);
  if(t.startsWith('Class A, with twenty students, scored a mean of 70%')&&t.includes('thirty students, scored a mean of 60%'))model=weighted([70,60],[20,30]);
 }
 return model?[{label,...model}]:[];
}
