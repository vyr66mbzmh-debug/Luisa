// Index equally likely outcomes by position. Repeated labels are distinct,
// for example the three faces marked 1 and the three S's in STATISTICS.
function outcomes(faces,match,rolls){
 const n=faces.length,params=[['Position',1,1,n,1]],commands=['s=Segment((@0,-0.5),(@0,0.5))'],features=[];
 let count=0;
 faces.forEach((value,i)=>{
  const x=i+1;
  commands.push('p_'+x+'=('+x+',0)','t_'+x+'=Text("'+value+'",('+(x-.12)+',0.7))');
  if(match(value)){features.push('r_'+x+'=Segment(('+x+',0),('+x+',-1))');count++}
 });
 const readouts=[['Favourable positions',String(count)],['Probability',count+'/'+n]];
 if(rolls){params.push(['Rolls',rolls,1,120,1]);readouts.push(['Expected frequency','@1*'+count+'/'+n])}
 return {kind:'construction',desc:'Equally likely outcomes',params,commands,features,readouts,bounds:[0,n+1,-1.5,1.5],
  note:'Move the marker along the outcomes. Count each position that meets the condition, including repeated labels.'};
}
const countUp=n=>Array.from({length:n},(_,i)=>i+1);
function probability(id,idx){
 if(id==='5.2.01'){
  if(idx===14)return {kind:'construction',desc:'Biased die',bounds:[-.1,1.1,-.3,.3],params:[['Probability of 6',.3,0,1,.01]],
   commands:['A=(0,0)','B=(@0,0)','C=(1,0)','s=Segment(A,B)'],features:['t=Segment(B,C)'],readouts:[['Not 6','1-@0']],
   note:'AC represents certainty. If AB is the probability of rolling a six, what does BC represent?'};
  const faces=[6,4,10,10,6,4,10,6,6,[3,4,5,6],[1,1,1,2,2,3],[1,1,1,2,2,3],10,10,null,6][idx];
  const match=[x=>x===5,x=>x===3,x=>x===7,x=>x===5||x===6,x=>x%2,x=>x<3,x=>x<7,x=>x!==6,x=>[2,3,5].includes(x),
   x=>x%3===0,x=>x===1,x=>x!==2,x=>Number.isInteger(Math.sqrt(x)),x=>12%x===0,null,x=>x===3][idx];
  return outcomes(Array.isArray(faces)?faces:countUp(faces),match,idx===15?60:null);
 }
 if(idx<19){
  const faces=idx<6?countUp(6):idx<11?countUp(8):idx<15?[...'RRRBBBBBBYYYYY']:[...'STATISTICS'];
  const match=[x=>x===1,x=>x>=4,x=>[2,3,5].includes(x),x=>6%x===0,x=>x===7,x=>x!==5,
   x=>x%2===0,x=>x<4,x=>x===1||x===2,x=>x<10,x=>![2,3,5,7].includes(x),
   x=>x==='R',x=>'BY'.includes(x),x=>x!=='B',x=>x==='W',
   x=>x==='S',x=>'CT'.includes(x),x=>'AEIOU'.includes(x),x=>x!=='T'][idx];
  return outcomes(faces,match);
 }
 if(idx===19)return {kind:'construction',desc:'Brunch choices',params:[['Toast',.25,0,.5,.01],['Croissant',.35,0,.5,.01]],
  commands:['A=(0,0)','B=(@0,0)','C=(@0+@1,0)','D=(1,0)','s=Segment(A,B)','t=Segment(B,C)'],features:['u=Segment(C,D)'],
  readouts:[['Pain au chocolat','1-@0-@1']],bounds:[-.1,1.1,-.3,.3],
  note:'AB represents toast and BC represents a croissant. What fraction of the unit interval is left?'};
 return {kind:'construction',desc:'Compare the two bags',params:[['A red',5,1,20,1],['A white',7,1,20,1],['B red',3,1,20,1],['B white',5,1,20,1]],
  commands:['A=(@1/(@0+@1),0.25)','B=(@3/(@2+@3),0)','s=Segment((0,0.25),(1,0.25))','t=Segment((0,0),(1,0))'],
  readouts:[['White from A','x(A)'],['White from B','x(B)']],bounds:[-.1,1.1,-.25,.5],
  note:'Each point marks the fraction of white balls in that bag. Try adding a red ball to one bag.'};
}

function multiples(idx){
 const step=[6,9,7,8,4,11,5,13,15,10,2,5,3,5,2,10,3,34,57][idx];
 const [a,b]=idx<4?[0,step*4]:idx<9?[0,step*5]:idx<13?[70,135]:
  [[160,200],[734,750],[1111,1181],[160,170],[100,200],[300,500]][idx-13];
 const low=Math.floor(a/step),high=Math.ceil(b/step),pad=(b-a)*.1;
 const commands=['P=(@0*'+step+',0)'];
 if(idx<4){
  [[1,2,4],[1,3,4],[1,2,3],[1,4]][idx].forEach(i=>commands.push('A_'+i+'=('+(i*step)+',0)'));
 }else if(idx>=9&&idx<13){
  [85,72,93,110,86,135,70].forEach((n,i)=>commands.push('A_'+(i+1)+'=('+n+',0)'));
 }else if(idx>=13){
  if(idx>=15)commands.push('A=('+a+',0)');
  commands.push('B=('+b+',0)');
 }
 return {kind:'construction',desc:'Multiples of '+step,params:[['Multiplier',Math.max(low,1),Math.max(low,1),high,1]],
  commands,readouts:[['Product','@0*'+step]],axes:true,bounds:[a-pad,b+pad,-pad,pad],
  note:'Move P one step at a time. Which positions does it visit?'};
}

function truncate(idx){
 if(idx>=15){
  const [x,y,u]=idx===15?[2.57,2.58,.01]:[.4,.4,.1];
  // The rounded value is either this multiple or the next. Constraining
  // this choice keeps the half-open intersection non-empty for every trial.
  const a='@0',b='(@0+@1*'+u+'-'+u+'/2)',c='(@0+'+u+')',d='(@0+@1*'+u+'+'+u+'/2)';
  return {kind:'construction',desc:'Intersect the error intervals',params:[['Truncated',x,x-u,x+u,u],['Rounded · 0 same, 1 next',x===y?0:1,0,1,1]],
   commands:['s=Segment(('+a+',0),('+c+',0))','t=Segment(('+b+','+u/4+'),('+d+','+u/4+'))'],
   readouts:[['Lower bound','('+a+'+'+b+'+abs('+a+'-'+b+'))/2'],['Upper bound','('+c+'+'+d+'-abs('+c+'-'+d+'))/2']],
   bounds:[x-2*u,y+3*u,-u,u],axes:true,note:'Compare the lower segment for truncation with the upper one for rounding. For the printed pair '+x+' and '+y+', where do their horizontal ranges overlap?'};
 }
 const [x,u]=[[56.236,.1],[4.8793,.01],[11.0813,.1],[.38942,.001],[.288,.1],[3.671,.1],[.0975,.001],[2.58132,.01],
  [21.5,.1],[.6,.1],[31.68,.01],[.463,.001],[8.7,.1],[.03,.01],[3.04,.01]][idx];
 const start=idx<8?'(floor(@0/'+u+'+0.00000001)*'+u+')':'@0';
 return {kind:'construction',desc:'Truncation interval',params:[['Value',x,x-u,x+u,idx<8?u/100:u]],axes:true,
  commands:['P=(@0,0)'],features:['A=('+start+',0)','B=('+start+'+'+u+',0)','s=Segment(A,B)'],
  readouts:[['Lower bound','x(A)'],['Upper bound','x(B)']],bounds:[x-2*u,x+2*u,-u,u],
  note:'Move P along the number line. At which multiple of '+u+' does the next interval begin?'};
}

export function worksheetDiscrete(id,idx){
 if(id==='5.2.01'||id==='5.2.05')return probability(id,idx);
 if(id==='1.4.04')return multiples(idx);
 if(id==='1.9.08')return truncate(idx);
}
