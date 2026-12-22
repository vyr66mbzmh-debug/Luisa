import {arithmetic} from './worksheet-algebra.js';
const slider=(name,n,max)=>[name,n,1,max||Math.max(12,n*2),1];
function divide(numbers,first=1,other={}){
 const commands=numbers.map((n,i)=>'f'+(i+1)+'(x)=@'+i+'/x');
 const params=numbers.map((n,i)=>slider('Number '+(i+1),n));
 const d='@'+params.length,r=Math.max(...numbers);
 params.push(slider('Trial divisor',first,Math.max(first+1,r)));
 commands.push('u: x='+d);
 const readouts=numbers.map((n,i)=>['Quotient '+(i+1),'@'+i+'/'+d]);
 if(numbers.length>1){
  const combine=fn=>numbers.slice(1).reduce((s,n,i)=>fn+'('+s+',@'+(i+1)+')','@0');
  readouts.push(['HCF',combine('GCD')],['LCM',combine('LCM')]);
 }
 return {kind:'construction',desc:'Test factor pairs',params,commands,readouts,bounds:[-1,r*1.1,-1,r*1.1],axes:true,
  note:'Try dividing the printed numbers by the same integer. Which curves give whole-number outputs?',...other};
}
function factorPairs(n,trial){
 const m=divide([n],trial||1),limit=Math.ceil(Math.sqrt(n)*1.8);
 m.bounds=[-1,limit,-1,limit];
 m.note='Each point with positive integer coordinates gives a factor pair. Can either factor split again?';
 m.commands.push('v: y=x');
 return m;
}
function hcf([h,l,...nums],multiple=false){
 const params=[slider('HCF',h),slider(multiple?'LCM multiple of':'LCM',l)];
 const vars=nums.map((n,i)=>{
  params.push(n?slider('Given number '+(i+1),n):slider('Trial '+(i===0?'x':'y'),1,multiple?10*l:l));
  return '@'+(params.length-1);
 });
 const combine=f=>vars.slice(1).reduce((s,v)=>f+'('+s+','+v+')',vars[0]);
 const commands=nums.length===2&&!multiple?['f(x)=@0*@1/x','P=(@2,@3)']:
  ['P=('+vars.at(-2)+','+vars.at(-1)+')','u: x=@0','v: y=@0'];
 const readouts=[['Actual HCF',combine('GCD')],['Actual LCM',combine('LCM')]];
 if(multiple)readouts.push(['LCM quotient',combine('LCM')+'/@1']);
 const r=Math.max(...nums,l)*(multiple?5:1.1);
 return {kind:'construction',desc:'Check both conditions',params,commands,readouts,axes:true,bounds:[-1,r,-1,r],
  note:nums.length===2&&!multiple?'The curve represents pairs whose product is HCF × LCM. Test both conditions separately for each trial.':
   'Vary the trial integers and check both the HCF and the LCM before accepting a pair.'};
}

function factors(id,idx){
 if(id==='1.12.01'&&idx===6)return factorPairs(7600);
 if(id==='1.4.01'){
  if(idx<9||idx>=13&&idx<17)return divide([[10,9,8,7,15,20,23,25,28,null,null,null,null,42,44,48,64][idx]]);
  if(idx<13)return divide([[14,16,18],[25,30,36],[25,27,29],[24,25,26]][idx-9]);
  const low=[1,10,20][idx-17],high=[10,20,30][idx-17];
  const m=divide([low+1]);m.params[0]=['Candidate',low+1,low,high,1];m.params[1][3]=high;m.bounds=[-1,high+1,-1,high+1];
  m.note='Try a number in the printed range. List the factors from the integer points and test their sum.';return m;
 }
 if(id==='1.4.06'){
  if([0,2,9].includes(idx)){
   const a=[9,0,13][idx]||5;
   return {kind:'construction',desc:'Test multiples',params:[slider('Multiplier',1,idx===9?20:5)],
    axes:true,bounds:[-1,idx===9?22:6,-1,idx===9?105:a*6],independentAxes:true,
    commands:['f(x)='+a+'*x','u: x=@0',...(idx===9?['g(x)=x^2']:[])],readouts:[['Multiple','f(@0)']],
    note:'Compare the multiples at whole number inputs.'};
  }
  if(idx<9)return divide([null,[20],null,[36],[6],[48],[10],[32],[18,24]][idx],[1,1,1,1,18,12][idx]||1);
  if(idx===11){
   const m=divide([21]);m.params[0]=['Candidate',21,20,50,1];m.bounds=[-1,15,-1,25];return m;
  }
  const row=({10:['@0+@1',null],12:['@0+4*@1',null],13:['10*@1-@0','sqrt(abs(@2))'],
   14:['@0*@1','40/@2'],15:['@0+@1+@2','@3/30']})[idx];
  if(row){
   const params=[slider('Trial prime',2,50),slider([10,14,15].includes(idx)?'Other trial prime':'Multiplier',3,50)];
   if(idx===15)params.push(slider('Trial factor of 60',1,60));
   const expr='('+row[0]+')',readouts=[['Result',expr]];
   if(row[1])readouts.push(['Check',row[1].replace('@'+params.length,expr)]);
   if(idx===15)readouts.push(['60 divided by factor','60/@2']);
   const u=slider('Test divisor',2,30),ref='@'+params.length;params.push(u);
   return {kind:'construction',desc:'Integer trials',params,commands:['f(x)='+expr+'/x','u: x='+ref],readouts,
    bounds:[0,25,-10,70],independentAxes:true,axes:true,note:'The graph divides the result of your trial by x. Check for factors and verify that each proposed prime is prime.'};
  }
 }
 if(id==='1.4.20'){
  if(idx>=14&&idx<18)return arithmetic(['2*5*11','3*3*5','2*5*7','2*2*3*3*5'][idx-14]);
  return factorPairs([6,8,15,12,14,20,30,90,56,60,75,78,80,115,null,null,null,null,9,25,36,120][idx],idx===6?3:idx===7?9:1);
 }
 if(id==='1.4.23'){
  if(idx<8)return factorPairs([40,36,70,126,200,224,420,825][idx]);
  if(idx>=14&&idx<=16)return hcf([[5,150,10,0],[4,120,12,0],[6,270,90,0]][idx-14]);
  const m=divide([[28,42],[40,56],[54,90],[96,120],[1250,525],[2**3*3**2*5**4,3**5*5*7**3],null,null,null,[18,48,270],[165,285,480],[14,20,24]][idx-8]);
  if(idx===19)m.note='Use the least common multiple of the three intervals in minutes. Measure the elapsed time from 9 am.';
  return m;
 }
 if(id==='1.4.29')return hcf([[10,280,40,0],[12,120,24,0],[18,378,54,0],[22,660,44,0],[8,440,0,0],[21,252,0,0],[15,1650,0,0],
  [6,21,0,0],[10,35,0,0],[3,420,12,42,0],[5,1050,50,0,0]][idx],idx===7||idx===8);
 if(id==='1.4.31'){
  if(idx===0)return {kind:'construction',desc:'Multiples of 7',axes:true,params:[slider('Multiplier',1,6)],bounds:[0,45,-5,5],
   commands:['P=(@0*7,0)','s=Segment((20,0),(30,0))'],readouts:[['Product','7*@0']],note:'Move P along the number line and test the two boundaries.'};
  if(idx===1||idx===3)return factorPairs(idx===1?28:650);
  if(idx===2)return {kind:'construction',desc:'Test the seven numbers',params:[slider('Divisor',1,15)],axes:true,independentAxes:true,bounds:[0,8,-1,95],
   commands:[1,2,9,14,28,52,91].map((n,i)=>'P_'+(i+1)+'=('+(i+1)+','+n+'/@0)'),
   note:'Each point shows the quotient for one number in list order. Test divisibility by 13, then check factors of 14 separately.'};
  if(idx===9)return hcf([15,630,45,0]);
  return divide([[16,20],[24,54],[60,96],[2**3*3**2*5,2**2*5**3*11],[20,45,120]][idx-4]);
 }
}

function sharing(idx){
 const [total,...parts]=[[50,4,1],[70,4,1],[70,4,3],[140,2,5],[64,3,5],[64,3,1,4],[72,3,2,4],[132,5,2,4],
  [150,14,11],[33,7,4],[72,3,4,5]][idx];
 const params=[slider(idx===9?'Children':idx===10?'Perimeter (cm)':'Total (£)',total),...parts.map((n,i)=>slider('Parts '+(i+1),n))];
 const sum='('+parts.map((_,i)=>'@'+(i+1)).join('+')+')';
 const commands=['A=(0,0)','B=(@0,0)','u=Segment(A,B)'],features=[],readouts=[];
 let partial='0';
 parts.forEach((v,i)=>{
  const value='@0*@'+(i+1)+'/'+sum;
  readouts.push(['Share '+(i+1),value]);partial+='+'+value;
  if(i<parts.length-1)features.push('P_'+i+'=('+partial+',0)');
 });
 return {kind:'construction',desc:'Share in a ratio',params,commands,features,readouts,axes:true,bounds:[-1,total*1.12,-1,1],
  note:'AB represents the total. Predict the position of each division point using the number of equal parts.'};
}
function combined(id,idx){
 if(id==='1.5.10'&&idx<11)return sharing(idx);
 if(id==='1.5.09'&&idx===9)return {kind:'construction',desc:'Divide a segment twice',axes:true,
  params:[slider('AB parts',1),slider('BD parts',5),slider('AC parts',7),slider('CD parts',11),slider('Trial length AD',12,36)],
  commands:['A=(0,0)','D=(@4,0)','u=Segment(A,D)','B=(@4*@0/(@0+@1),0)','C=(@4*@2/(@2+@3),0)'],
  readouts:[['AB','x(B)'],['BC','x(C)-x(B)'],['CD','x(D)-x(C)']],bounds:[-1,20,-3,3],
  note:'Change the whole length and compare the three sections. Check that B comes before C.'};
 if(id==='1.5.09'&&idx===8)return {kind:'construction',desc:'White circles and squares',
  params:[slider('Circles',4),slider('Squares',3),slider('Black circles',5),slider('White circles',3),slider('Black squares',5),slider('White squares',1)],
  commands:['A=(@0*@3/(@2+@3),0)','B=(@1*@5/(@4+@5),0)'],readouts:[['White squares per white circle','x(B)/x(A)']],
  axes:true,bounds:[-1,5,-1,1],note:'A marks the white share of circles and B the white share of squares, using the same overall scale.'};
 const [names,a,b,c,d]=(id==='1.5.09'?
  [['ABC',4,1,2,3],['DEF',5,2,1,3],['KLM',7,4,2,5],['ABC',7,2,6,5],['DEF',7,2,3,5],['RST',9,4,5,3],['RGB',3,1,2,1],['SCP',5,9,3,1]]:
  [['ABC',3,1,2,5],['RYG',7,1,3,5],[['Meerkats','Monkeys','Penguins'],7,2,4,3],['CDE',4,3,2,5],['SCT',2,3,2,3]])[id==='1.5.09'?idx:idx-11];
 const params=[slider('First scale',1,15),slider('Second scale',1,15)];
 const commands=['A=('+a+'*@0,0)','B=('+b+'*@0,1)','C=('+c+'*@1,1)','D=('+d+'*@1,2)'];
 return {kind:'construction',desc:'Combine ratios',params,commands,axes:true,bounds:[-2,48,-1,3],independentAxes:true,
  readouts:[[names[0],a+'*@0'],['Shared first',b+'*@0'],['Shared second',c+'*@1'],[names[2],d+'*@1']],
  note:'Match B and C on the middle row. The other rows give the outer quantities at the common scale.'};
}
function currency(idx){
 const value=[10,117,25,58.5,80,15,600,65,1350,225,175,265,27.85,10000,75][idx];
 const [from,to,rate]=idx<5?['GBP','EUR',1.17]:idx<9?['USD','INR',74.3]:idx<12?['EUR','JPY',109.74]:idx===13?['TWD','INR',1.46]:['USD','TWD',31.85];
 const reverse=[1,3,6,8,10,13,14].includes(idx),dual=idx===14;
 const labels=reverse?[dual?'INR':to,from]:[from,to];
 const params=[[labels[0],value,.01,value*2,.01],[to+' per '+from,rate,.01,rate*2,.01]];
 if(dual)params.push(['INR per TWD',1.46,.01,3,.01]);
 const factor=dual?'1/(@1*@2)':reverse?'1/@1':'@1';
 const commands=['f(x)=x*'+factor,'u: x=@0'];
 if(idx===11){params.push(slider('Japan price (JPY)',30000));commands.push('v: y=@2')}
 const y=value*(reverse?1/rate:rate);
 return {kind:'construction',desc:labels.join(' → '),params,commands,readouts:[[labels[1],'f(@0)']],bounds:[-value*.1,value*1.3,-y*.1,y*1.3],
  independentAxes:true,axes:true,note:'The horizontal axis shows '+labels[0]+' and the vertical axis shows '+labels[1]+'. Use the exchange rate printed in the exercise.'};
}
export function worksheetIntegers(id,idx){
 if(id==='1.5.21')return currency(idx);
 if(id==='1.5.09'||id==='1.5.10')return combined(id,idx);
 return factors(id,idx);
}
