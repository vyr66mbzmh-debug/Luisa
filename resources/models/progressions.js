// Terms and totals are different traces. Preserve constraints as handles;
// when a or d is the unknown, only expose the supplied term or total.
const amount=(name,x)=>[name,x,Math.min(-20,2*x),Math.max(30,2*x),Number.isInteger(x)?1:.01];
function progression(label,rule,params,n=10,goal=null,desc='Sequence',max=100){
 const k=params.length;
 params.push(['Term number',n,1,Math.max(max,n),1]);
 if(goal!==null)params.push(amount('Target',goal));
 return {label,kind:'progression',rule,params,k,desc,goal:goal!==null,axes:true};
}
const indices={first:1,second:2,third:3,fourth:4,fifth:5,tenth:10};
export function sequences(raw,label,topic){
 if(!/sequence|series|progression|seats|each fold|yearly profit|invested £300|^10-55|^9-26|^pure-y2-c03/i.test(topic+' '+raw.slice(0,270)))return [];
 const t=raw.replace(/\\[()]|\\[[\]]|\\ |\\qquad|\\quad|[$]|\\,|\^?\{\\text\{th\}\}|(?<=\d),(?=\d{3}\b)/g,'').replace(/−/g,'-').replace(/\\[cl]dots/g,'...').replace(/\s+/g,' ');
 const make=(...args)=>progression(label,...args);
 const position=t.match(/(?:term (\d+)|(\d+)(?:th|st|nd|rd) term)/i);
 if(topic==='9-26'&&position&&t.includes('3n+58'))return [make('add',[amount('First term',61),amount('Step',3)],Number(position[1]||position[2]),null,'3n + 58')];
 const count=+(t.match(/first (\d+) (?:terms|even|natural|integers)|sum to (\d+) terms|(\d+)(?:th|st|rd) term\b(?! is)/i)?.slice(1).find(Boolean)||(/tenth term/.test(t)?10:10));
 const target=t.match(/exceeds?\s+([\d.]*\d)( million)?/i);
 const goal=target?+target[1]*(target[2]?1e6:1):null;
 if(/300 in January 2017/.test(t))return [make('add',[amount('January 2017',300),amount('Monthly increase',30)],24)];
 if(/first 90 integers/.test(t))return [[1,1,90,'Integers'],[2,2,45,'Even terms'],[1,2,45,'Odd terms']].map(([a,d,n,name])=>make('add',[amount('First term',a),amount('Step',d)],n,null,name));
 if(/first 50 (even|natural)/.test(t)){
  const x=t.includes('even')?2:1;return [make('add',[amount('First term',x),amount('Step',x)],50)];
 }
 if(t.includes('first-year profit')&&t.includes('20,000')||t.includes('20000')&&t.includes('5000 each year'))return [
  make('capped',[amount('Initial profit',20000),amount('Increase',5000),amount('Ceiling',100000)],20,null,'Fixed annual increase'),
  make('multiply',[amount('Initial profit',20000),amount('Multiplier',1.05)],20,null,'Percentage increase')];
 if(t.includes('£120 000')&&t.includes('1.05'))return [make('multiply',[amount('2013 profit',120000),amount('Multiplier',1.05)],10,200000)];
 if(t.includes('0.5 mm')&&t.includes('fold'))return [make('multiply',[amount('Unfolded thickness (mm)',.5),amount('Multiplier',2)],5,null,'Term 1 is the unfolded sheet',40)];
 if(t.includes('1,1,2,3,5,8')||/1, 1, 2, 3, 5/.test(t))return [make('fib',[amount('First term',1),amount('Second term',1)])];
 if(t.includes('x_{n+1}=(x_n)^2-kx_n'))return [make('quadratic',[amount('First term',1),amount('k',1)],4,null,'Quadratic recurrence',10)];
 if(t.includes('x_{n+1}=ax_n+5'))return [make('linear',[amount('First term',1),amount('a',1),amount('Constant',5)],4)];
 if(t.includes('2a_n-1'))return [make('linear',[amount('k',1),amount('Multiplier',2),amount('Constant',-1)],3)];
 if(t.includes('ku_n')&&t.includes('u_1=5'))return [make('multiply',[amount('First term',5),amount('k',.5)])];
 if(t.includes('cos(90n'))return [make('cos',[amount('Angle step (°)',90)],444)];
 if(/5 seats.*three more|first term is 5 and each jump adds 3/.test(t))return [make('add',[amount('First term',5),amount('Increase',3)],20,t.includes('62')?62:50)];
 if(t.includes('7 to 67 in steps of 5'))return [make('add',[amount('Start',7),amount('Step',5)],10,67)];
 if(t.includes('totals 24 in four'))return [make('totals',[amount('First four',24),amount('First six',48),['m',4,4,4,1],['n',6,6,6,1]],6)];
 if(t.includes('7185')&&t.includes('29670'))return [make('totals',[amount('First 30',7185),amount('First 60',29670),['m',30,30,30,1],['n',60,60,60,1]],60)];
 if(t.includes('192 and 144'))return [make('geopair',[amount('Second term',192),amount('Third term',144),['m',2,2,2,1],['n',3,3,3,1]])];
 if(t.includes('second term of a geometric sequence is 4')&&t.includes('4th term is 8'))return [make('geopair',[amount('Second term',4),amount('Fourth term',8),['m',2,2,2,1],['n',4,4,4,1]])];
 const geo=/geometric/i.test(t);
 const first=t.match(/first term(?: is| of| of an? (?:geometric|arithmetic) (?:series|sequence) is)?\s*(-?\d+(?:\.\d+)?)/i);
 const difference=t.match(/common difference(?: is| of)?\s*(-?\d+(?:\.\d+)?)/i);
 const sum=t.match(/sum (?:to \d+ terms|of the first \d+ terms|to infinity)?\s*(?:is )?(-?\d+(?:\.\d+)?)/i);
 if(first&&difference)return [make('add',[amount('First term',+first[1]),amount('Difference',+difference[1])],count,goal)];
 if(first&&sum&&geo&&/sum to infinity/i.test(t))return [make('infinite',[amount('First term',+first[1]),amount('Sum to infinity',+sum[1])])];
 if((first||difference)&&sum&&!geo){
  const size=+(t.match(/sum (?:to|of the first) (\d+) terms/)?.[1]||count);
  if(size>1)return [make(first?'sumA':'sumD',[amount(first?'First term':'Difference',+(first||difference)[1]),amount('Required sum',+sum[1]),['Number summed',size,2,100,1]],size)];
 }
 const given=[...t.matchAll(/(?:\b(first|second|third|fourth|fifth|tenth|\d+)(?:th|st|rd)? term(?: of an? (?:geometric|arithmetic) (?:series|sequence))? (?:is )?|[ua]_(\d+)=)(-?\d+(?:\.\d+)?)(?![a-z])/gi)].map(m=>[indices[m[1]?.toLowerCase()]||+(m[1]||m[2]),+m[3]]);
 if(given.length===2&&given[0][0]<given[1][0]&&given[1][0]<=1000){
  const [[a,u],[b,v]]=given;
  return [make(geo?'geopair':'pair',[amount('Term '+a,u),amount('Term '+b,v),['m',a,a,a,1],['n',b,b,b,1]],Math.max(count,b),goal)];
 }
 const out=[];
 for(const [,x,y,z] of t.matchAll(/(-?\d+(?:\.\d+)?)\s*[+,]\s*(-?\d+(?:\.\d+)?)\s*[+,]\s*(-?\d+(?:\.\d+)?)(?=\s*[+,])/g)){
  const [a,b,c]=[x,y,z].map(Number);
  if(c-b===b-a||a&&Math.abs(a*c-b*b)<1e-7)out.push(make(c-b===b-a?'pair':'geopair',[amount('Term 1',a),amount('Term 2',b),['m',1,1,1,1],['n',2,2,2,1]],t.includes('2+4+6+...+100')?50:count,goal,'Sequence from '+a+', '+b+', '+c));
 }
 return out;
}
export function plotProgression(d,{api,obj,pt,stats,show,fmt,sea,gold,berry}){
 const [a,b,m,n]=d.params.map(p=>p[1]),k=d.params[d.k][1];
 let u=a,step=b;
 switch(d.rule){
 case 'totals':step=2*(b/n-a/m)/(n-m);u=a/m-(m-1)*step/2;break;
 case 'infinite':step=1-a/b;break;
 case 'pair':step=(b-a)/(n-m);u=a-step*(m-1);break;
 case 'geopair':step=(b/a)**(1/(n-m));u=a/step**(m-1);break;
 case 'sumA':step=2*(b/m-a)/(m-1);break;
 case 'sumD':step=a;u=b/m-step*(m-1)/2;break;
 }
 const terms=[],sums=[];let total=0;
 for(let i=1;i<=k;i++){
  if(d.rule==='cos')u=Math.cos(a*i*Math.PI/180);
  if(!Number.isFinite(u)||Math.abs(u)>1e35)break;
  total+=u;terms.push(u);sums.push(total);
  switch(d.rule){
  case 'fib':u=i===1?b:u+terms[i-2];break;
  case 'quadratic':u=u*u-b*u;break;
  case 'linear':u=b*u+m;break;
  case 'geopair':case 'multiply':case 'infinite':u*=step;break;
  case 'capped':u=Math.min(m,u+step);break;
  default:u+=step;
  }
 }
 const y=d.goal?[d.params.at(-1)[1]]:[];
 const vals=[0,...terms,...(show?sums:[]),...y],lo=Math.min(...vals),hi=Math.max(...vals),pad=Math.max(.2,(hi-lo)*.15);
 api.setCoordSystem(-.5,k+1,lo-pad,hi+pad);
 if(y.length)obj('target','Line((0,'+y[0]+'),(1,'+y[0]+'))',berry);
 for(const [i,arr] of (show?[terms,sums]:[terms]).entries()){
  if(!arr.length)continue;
  obj('points'+i,'{'+arr.map((v,j)=>'('+(j+1)+','+Number(v.toPrecision(12))+')').join(',')+'}',i?gold:sea);
 }
 const entries=terms.length===k?[['Term '+k,fmt(terms.at(-1),6)],['Sum through '+k,fmt(total,6)]]:[['Check','Outside the plotting range']];
 if(['geopair','infinite','multiply'].includes(d.rule)&&Math.abs(step)<1)entries.push(['Sum to infinity',fmt(terms[0]/(1-step),6)]);
 if(show)stats(entries);
}
