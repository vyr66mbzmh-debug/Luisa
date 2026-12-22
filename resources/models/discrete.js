const int=(s,n,min=1)=>[s,n,min,Math.max(20,n*2),1];
function make(label,desc,params,commands,features,readouts,bounds,note){
 return [{label,kind:'construction',desc,params,commands,features,readouts,bounds,note}];
}
function counting(t,label){
 const letters=t.match(/(two|three)-letter strings.*?from ([A-D, ]+and [A-D])/);
 const digits=t.match(/(three|four|five)-digit (odd |even )?numbers.*?(?:from|use|using) ([\d, ]+and \d)/);
 if(!letters&&!digits)return [];
 const n={two:2,three:3,four:4,five:5}[(letters||digits)[1]];
 const pool=(letters?.[2]||digits[3]).match(/[A-D0-9]/g);
 const list=[];
 function visit(s){
  if(s.length===n){
   if(!digits?.[2]||+s.at(-1)%2===Number(digits[2]==='odd '))list.push(s);
   return;
  }
  for(const k of pool)if(letters||!s.includes(k)&&(s||k!=='0'))visit(s+k);
 }
 visit('');
 if(!list.length)return [];
 const rows=Array.from({length:n},(_,i)=>['Position '+(i+1),0,0,pool.length,1]);
 const commands=Array.from({length:n},(_,i)=>'c'+i+'=Segment(('+(i+1)+',1),('+(i+1)+','+pool.length+'))');
 const features=[];
 for(let i=0;i<pool.length;i++)commands.push('t'+i+'=Text("'+pool[i]+'",(0.4,'+(i+1)+'))');
 const valid=[];
 list.forEach((word,i)=>{
  const indices=Array.from(word,k=>pool.indexOf(k)+1);
  const test=indices.map((x,j)=>'(@'+j+'==0||@'+j+'=='+x+')').join('&&');
  valid.push('If('+test+',1,0)');
  features.push('r'+i+'=If('+test+',Polyline('+indices.map((v,j)=>'('+(j+1)+','+v+')').join(',')+'))');
 });
 const count=[];
 for(let i=0;i<valid.length;i+=12)count.push('('+valid.slice(i,i+12).join('+')+')');
 return make(label,'Orders and restrictions',rows,commands,features,[['Matching orders',count.join('+')]],[-.3,n+1,0,pool.length+1],
  'Choose a row at any position. Zero leaves that position free. Trace one path across the columns for each valid order.');
}
function decimal(t,label){
 const rows=[];
 const recurring=[...t.matchAll(/(\d+)\.(\d*)\\dot\{(\d)\}(\d*)(?:\\dot\{(\d)\})?/g)].map(([,a,b,c,d,e])=>[a,b,c+d+(e||'')]);
 if(t.includes('0.555\\ldots'))recurring.push(['0','','5'],['1','','783'],['1','7','83'],['2','70','03']);
 for(const [a,b,c] of recurring){
  const n=b.length,m=c.length,low=+(a+b),high=+(a+b+c);
  const den=10**(n+m)-10**n;
  const numerator='(@1-@0)',gcd='GCD('+numerator+','+den+')';
  rows.push(...make(label,a+'.'+b+'('+c+')',[int('Digits before repeat',low,0),int('Including one repeat',high,0),['Copies',2,1,7,1]],
   ['A=(0,0)','B=(@0/'+10**n+'+('+numerator+'/'+den+'-@0/'+10**n+')*(1-10^(-'+m+'*@2)),0)','s=Segment(A,B)'],
   ['C=('+numerator+'/'+den+',0)'],[['Numerator',numerator+'/'+gcd],['Denominator',den+'/'+gcd]],[-.2,+a+1.2,-.5,.5],
   'The digits in brackets repeat. Compare the finite decimal with the exact fraction as you include more copies.'));
 }
 if(rows.length)return rows;
 const m=t.match(/Write (0\.\d+) as a simplified fraction/);
 if(!m)return [];
 return make(label,'Hundredths',[['Hundredths',Math.round(+m[1]*100),0,100,1]],['A=(0,0)','B=(1,0)','P=(@0/100,0)','s=Segment(A,B)'],
  ['u=Segment(A,P)'],[['Numerator','@0/GCD(@0,100)'],['Denominator','100/GCD(@0,100)'],['Percentage','@0']],[-.2,1.2,-.3,.3],'Which fractions mark the same point?');
}
function probability(t,label){
 const dice=t.match(/six-sided dice.*?(?:total of (\d+)|at least one four)/i);
 if(dice){
  const sum=!!dice[1];
  const condition=sum?'i+j==@0':'i==@0||j==@0';
  return make(label,'Ordered dice outcomes',[[sum?'Total':'Face shown at least once',sum?+dice[1]:4,sum?2:1,sum?12:6,1]],
   ['s=Sequence(Sequence((i,j),j,1,6),i,1,6)'],
   ['p=Sequence(Sequence(If('+condition+',(i,j)),j,1,6),i,1,6)'],
   [['Probability',sum?'(6-abs(@0-7))/36':'11/36']],[0,7,0,7],'Read the first die across and the second die up. Count each ordered pair once.').map(m=>({...m,axes:true}));
 }
 const bag=t.match(/(\d+) green and (\d+) red/);
 if(bag||t.includes('3/20')||t.includes('0.44')&&t.includes('0.19')){
  const params=bag?[int('Green',+bag[1]),int('Red',+bag[2])]:t.includes('3/20')?[int('Six',3),int('Total parts',20)]:[['Win',.44,0,.8,.01],['Draw',.19,0,.2,.01]];
  const p=bag?'@0/(@0+@1)':t.includes('3/20')?'@0/@1':'@0+@1';
  return make(label,'Parts of one',params,['A=(0,0)','B=(1,0)','P=('+p+',0)','s=Segment(A,P)'],['t=Segment(P,B)'],[['Remaining probability','1-('+p+')']],[-.2,1.2,-.4,.4],'The whole segment represents probability one.');
 }
 if(t.includes('British Airways')&&t.includes('62'))return make(label,'Relative frequency',[int('First hour · BA',24),int('First hour · others',36),int('Second hour · total',62),int('Second hour · BA',16)],
  ['A=(1,@0/(@0+@1))','B=(2,@3/@2)'],['C=(3,(@0+@3)/(@0+@1+@2))'],[['First hour','y(A)'],['Second hour','y(B)'],['Combined','y(C)']],[0,4,0,1],'Compare the two hours with their combined sample.').map(m=>({...m,axes:true}));
 return [];
}
function proof(t,label){
 const m=t.match(/\b(two|three|four|five) consecutive (odd )?(?:integers|numbers)/i);
 const oddSquare=/odd square/.test(t),squares=/difference of the squares of any two odd/.test(t);
 const even=/odd number and any even|is an even number, then/.test(t);
 if(!m&&!oddSquare&&!squares&&!even)return [];
 const n=m?{two:2,three:3,four:4,five:5}[m[1].toLowerCase()]:oddSquare?1:2;
 const params=[['Integer k',1,-20,20,1]];
 if(squares||even)params.push(['Integer j',2,-20,20,1]);
 const values=Array.from({length:n},(_,i)=>m?(m[2]?'(2*@0+'+(1+2*i)+')':'(@0+'+i+')'):i?even?'(2*@1)':'(2*@1+1)':'(2*@0+1)');
 const div=+(t.match(/(?:multiple of|divisible by) (\d+)/)?.[1]||(oddSquare?8:2));
 const e=squares?values[0]+'^2-'+values[1]+'^2':oddSquare?values[0]+'^2':even?values.join('-'):values.join('+');
 return make(label,'Test the integer pattern',params,values.map((v,i)=>'P_'+i+'=('+v+',0)'),
  values.map((v,i)=>'s'+i+'=Segment(('+v+',0),('+v+',1))'),[['Value',e],['Remainder on division by '+div,'('+e+')-'+div+'*floor(('+e+')/'+div+')']],[-9,17,-5,6],
  'Vary the integers. A counterexample can disprove a claim. Use algebra to prove it for every integer.').map(m=>({...m,axes:true}));
}
export function discrete(text,label,code){
 const t=text.split('<svg')[0].replace(/[$]/g,'');
 if(code==='fm-10-28')return counting(t,label);
 if(code==='10-31')return decimal(t,label);
 if(code==='9-55')return probability(t,label);
 if(/11-43$/.test(code)||/consecutive (odd )?(integers|numbers)/i.test(t))return proof(t,label);
 const prime=t.match(/(?:Express|prime factors of|factors of) (\d+)(?: as a product of prime factors| can be split|\.)/i);
 if(prime&&+prime[1]>=2&&+prime[1]<10000){
  const x=+prime[1],r=Math.sqrt(x)*1.6;
  return make(label,'Prime factors',[int('Number',x),int('Trial divisor',2)],['f(x)=If(x>0,@0/x)','P=(@1,f(@1))'],
   ['q=Sequence(If(@0==i*floor(@0/i),(i,@0/i)),i,1,floor(sqrt(@0)))'],[['Quotient','@0/@1'],['Remainder','@0-@1*floor(@0/@1)']],[-1,r,-1,r*2],
   'Find a point with two whole coordinates. Split any composite factors again.').map(m=>({...m,axes:true}));
 }
 return [];
}
