function interval(id,idx){
 const double=id==='2.3.29';
 const single=[[1,'>'],[5,'≤'],[2,'≥'],[4,'<'],[3,'>'],[0,'>'],[1,'≤'],[-1,'<'],[-2,'≥'],[3,'≤'],
  [3,'>'],[4,'≤'],[2,'≥'],[0,'>'],[5,'<'],[1,'≤'],[-2,'>'],[-1,'<'],[-3,'≥'],[0,'≤']];
 const pairs=[[2,'≤',5,'≤'],[1,'<',4,'≤'],[-1,'≤',3,'<'],[-4,'<',1,'<'],
  [1,'≤',5,'≤'],[1,'<',4,'≤'],[-2,'≤',2,'<'],[-3,'<',1,'<'],
  [1,'<',6,'<'],[0,'≤',3,'<'],[1,'≤',3,'≤'],[2,'<',5,'≤'],
  [-1,'≤',3,'≤'],[-3,'≤',0,'<'],[-2,'<',2,'<'],[-1,'<',1,'≤']];
 const [a,l,b,r]=(double?pairs:single)[idx],start=a<0?-4:-1,end=start+8;
 const right=l==='>'||l==='≥',given=double?idx>=4&&idx<8:idx<10;
 const marker=(x,op,n)=>['≤','≥'].includes(op)?'m_'+n+'=('+x+',0.6)':'c_'+n+'=Circle(('+x+',0.6),0.1)';
 const geometry=[marker(a,l,1)];
 if(double){
  geometry.push(marker(b,r,2),'s=Segment(('+(a+(l==='<'?.1:0))+',0.6),('+(b-(r==='<'?.1:0))+',0.6))');
 }else geometry.push('v=Vector(('+(a+(right?1:-1)*(['≤','≥'].includes(l)?0:.1))+',0.6),('+(right?end:start)+',0.6))');
 const commands=['P=(@0,0)'],features=['u=Segment(P,(@0,0.6))'];
 (given?commands:features).push(...geometry);
 return {kind:'construction',desc:double?'Two boundaries':'One boundary',params:[['Trial x',a,start,end,double&&idx<4?1:.25]],
  commands,features,axes:true,bounds:[start-.5,end+.5,-1,2],
  note:'Move P along the number line. Test the boundary values separately. A hollow circle excludes its endpoint.'};
}

function amount(name,x,step=.01){
 return [name,x,Math.max(step,x/2-x/2%step),2*x,step];
}
function percentage(idx){
 const [a,b,la,lb]=[[400,260,'Pupils','Girls'],[85,17,'Goals','Captain’s goals'],[60,29,'Maximum','Mark'],[30,14,'September days','Rainy days'],
  [132,99,'Trains','Late'],[120,180,'Sheep','Cows'],[40,50],[25,18],[210000,225000],[18000,15500],[260,290],[50,15000]][idx];
 const change=idx>=6,params=[amount(la||(idx===11?'Original (p)':'Original (£)'),a,1),amount(lb||'New (£)',b,1)];
 if(!change&&idx!==5){params[0][2]=Math.floor((a+b)/2);params[1][3]=params[0][2]}
 if(idx===3){params.splice(0,1);params[0][3]=30}
 const whole=idx===5?'(@0+@1)':idx===3?'30':idx===11?'(@0/100)':'@0';
 const part=idx===4?'(@0-@1)':idx===3?'@0':'@1';
 const p='(100*'+part+'/'+whole+')',r=idx===11?6e6:160;
 const commands=['O=(0,0)','A=(100,0)','s=Segment(O,A)','P=('+p+',0)'];
 const readouts=change?[['Change (£)',part+'-'+whole],['Change (%)',p+'-100']]:[['Percentage',p]];
 return {kind:'construction',desc:change?'Percentage change':'Part of a whole',params,axes:true,bounds:[-10,r,-25,25],
  commands,features:change?['u=Segment(A,P)']:['u=Segment(O,P)'],readouts,
  note:change?'A marks the original 100%. Compare the new value P with A. Check that both prices use the same units.':'A marks 100% of the whole. How does the relative position of P change when you vary the counts?'};
}
function reverse(idx){
 const [p,v,mode]=[[50,26],[20,61],[17,40.8],[6,1.5],[120,66],[155,145.7],[28,700],[35,63],[25,14],
  [20,420,'+'],[7,348.75,'-'],[6,658,'-'],[6,1774.44,'++'],[.35,291015,'+']][idx];
 const params=[amount('Percentage',p),amount('Known amount',v)];
 if(idx===12)params.push(amount('Second increase (%)',8));
 const factor=mode==='++'?'((1+@0/100)*(1+@2/100))':mode?'(1'+mode+'@0/100)':'(@0/100)';
 const readouts=[['Original amount','@1/'+factor]];
 if(idx===8)readouts.push(['Sale price (£)','@1/'+factor+'-@1']);
 const r=1.3*v*Math.max(1,mode?1.15:100/p);
 return {kind:'construction',desc:'Reverse percentage',params,axes:true,bounds:[-r*.1,r,-r*.1,r],readouts,
  commands:['f(x)=x*'+factor,'u: y=@1'],features:['A=(@1/'+factor+',@1)','s=Segment(A,(x(A),0))'],
  note:'The horizontal coordinate is the original amount. The horizontal line marks the known amount. Locate their intersection.'};
}

function compound(idx){
 const [p,r,n,q,m]=[[600,6,3],[1500,5,4],[4200,4,7],[500,3.5,2],[12000,4.4,6],[2300,7,2],[5200,2.5,3],[875,.5,9],
  [12000,2,2,3,3],[8000,1.1,10,1.5,10],[750,1,4]][idx];
 const params=[amount('Principal (£)',p,1),[idx===10?'Trial rate (%)':'Rate (%)',r,.1,15,.1],['Years',n,1,20,1]];
 const commands=['f(x)=100*((1+@1/100)^x-1)','u: x=@2'];
 let value='(@0*(1+@1/100)^@2)';
 if(q){
  params.push(amount('Second rate (%)',q,.1),['Further years',m,1,20,1]);
  commands[0]='f(x)=If(x≤@2,100*((1+@1/100)^x-1),100*((1+@1/100)^@2*(1+@3/100)^(x-@2)-1))';
  commands.push('v: x=@2+@4');
  value='('+value+'*(1+@3/100)^@4)';
 }
 if(idx===10){
  params.push(amount('Final amount (£)',844.13));
  commands.push('v: y=100*(@3/@0-1)');
 }
 const readouts=[['Balance (£)',value],['Interest (£)',value+'-@0']];
 return {kind:'construction',desc:'Compound interest',params,commands,axes:true,bounds:[-1,n+(m||0)+3,-2,idx===2?35:idx===9?35:25],readouts,
  note:'Read elapsed years horizontally and total percentage growth vertically. What happens to the yearly gain?'};
}

const primes=[2,3,5,7,11,13];
const powers={A:[3,0,4],B:[4,3,0,1],C:[2,1,3],D:[1,5,1],E:[0,2,1,3],F:[2,0,0,3,1],G:[4,1,2,0,0,1]};
function indexPlot(idx){
 const labels=['AD','BC','DE','CG','AC','CD','BF','EG','ACD','CEG','ACD','CDG','8A B','5B E','C 10D','8D G','H F'][idx];
 const group=labels.includes(' ')?labels.split(' '):[...labels],unknown=idx===16;
 const common=[0,1,2,3,8,9,12,13].includes(idx);
 const params=unknown?[['Trial x',1,0,6,1],['Trial y',1,0,6,1]]:[['Prime position',1,1,6,1]];
 const commands=unknown?[]:['u: x=@0'],features=[];
 const powersOf=(label,i)=>{
  if(label==='H')return ['@0',0,'@1',2,0,0][i];
  const exponent=powers[label.at(-1)][i]||0;
  const multiplier=Number(label.slice(0,-1))||1;
  return exponent+(multiplier===8&&i===0?3:multiplier%primes[i]===0?1:0);
 };
 primes.forEach((prime,i)=>{
  commands.push('t_'+i+'=Text("'+prime+'",('+(i+.9)+',-0.6))');
  const values=group.map(label=>powersOf(label,i));
  values.forEach((k,j)=>commands.push('p_'+i+j+'=('+(i+1+j*.16)+','+k+')'));
  if(!unknown)features.push('r_'+i+'=('+(i+1.08)+','+(common?Math.min(...values):Math.max(...values))+')');
  else{
   commands.push('a_'+i+'=('+(i+1.32)+','+[1,0,0,2,0,0][i]+')','b_'+i+'=('+(i+1.48)+','+[2,0,3,3,1,0][i]+')');
  }
 });
 commands.push('s=Segment((0.5,0),(7,0))');
 for(let n=1;n<=7;n++)commands.push('h_'+n+'=Segment((0.5,'+n+'),(7,'+n+'))');
 return {kind:'construction',desc:unknown?'HCF and LCM':common?'Highest common factor':'Lowest common multiple',params,commands,features,bounds:[-.5,8,-1,7.5],
  note:'Each prime is labelled below its column. Read the exponents of '+group.join(', ')+(unknown?', the stated HCF and the stated LCM':'')+' from left to right. A missing prime has exponent zero.'};
}

export function worksheetNumber(id,idx){
 if(id==='1.3.08')return percentage(idx);
 if(id==='1.3.20')return reverse(idx);
 if(id==='1.3.11')return compound(idx);
 if(id==='1.4.30')return indexPlot(idx);
 if(id==='2.3.28'||id==='2.3.29')return interval(id,idx);
}
