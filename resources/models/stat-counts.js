import {chart,bin,pois,wait,normal,control,discrete,fair} from './stat-tools.js';

function binomials(data){
 if(!data)return;
 return Array.isArray(data[0])?data.map(d=>bin(...d)):bin(...data);
}
function uncertain(x,p,k='k',initial=.25,max=1){
 return discrete(x,p,[control('Trial '+k,initial,.005,max,.005)],'Probability function',
  'Vary '+k+' and compare the total mass with one.');
}
function applied(n,source){
 const models={
  2:[10,.6,5],5:[3,.5,1],14:[3,.1,1],15:[3,.1],16:[12,1/6,2],17:[5,.2,3],18:[10,.08,4],19:[50,.04,6],
  20:[15,.3,4],22:[[20,.4,7],[25,.25,6]],23:[20,.3,6],24:[12,.3,5],25:[20,.45],26:[50,.4],27:[40,.1],28:[10,.3],29:[50,.05,2]
 };
 if(models[n])return binomials(models[n]);
 switch(n){
 case 4:return discrete([1,2,3,4],[.1,.2,.3,.4]);
 case 6:if(source.includes('random variable'))return uncertain([-1,0,1,2],['4*@1','@1',0,'@1']);break;
 case 7:return discrete([2,3,4,5],[.1,.3,.2,.4]);
 case 9:return [uncertain([1,2,3,4],['@1','2*@1','3*@1','4*@1']),uncertain([1,2,3,4],['@1','@1','3*@1','3*@1'])];
 case 10:return uncertain([-2,-1,0,1,2],[.1,.1,'@1','@1',.2],'β');
 case 11:return [discrete([0,1,2,3],[1/8,1/4,1/2,1/8]),discrete([1,2,3,4],['@1','(1-@1)*@1','(1-@1)^2*@1','(1-@1)^3'],
  [control('Head probability',2/3,.01,.99,.01)],'Tosses up to four')];
 case 12:return uncertain([2,3,4],['@1/4','@1/9','@1/16'],'k',2,4);
 case 13:return [fair(8),discrete([2,3,6],[.5,1/3,1/6])];
 }
}
function tests(n,source){
 if(n>=3&&n<=6)return bin(10,.5);
 if([8,15,16,19,20,28,29].includes(n))return bin(8,.5,n>=28?6:4);
 if(n===24)return source.includes('0.22')?bin(10,.22):bin(20,.18);
 return binomials({
  2:[[8,1/6,2],[20,.4,5]],9:[20,.4,3],10:[40,.05,6],12:[60,1/6],13:[100,.5],14:[100,.1,8],
  18:[[5,.5],[10,.5]],21:[40,.25],22:[[10,.2],[20,.15]],23:[20,.4],25:[20,.3],26:[36,1/3],27:[25,.2],
  31:[20,.4,11],32:[10,.2,4],33:[20,1/6,1],34:[12,1/6,5],35:[15,.9,10],36:[16,.8,15],
  37:[[10,.25,5],[10,.4,1]],38:[[20,.3,10],[20,.45,3]],39:[[20,.28,2],[8,.32,7]],40:[12,1/6,1],
  41:[10,.68,3],42:[10,1/3,1],43:[20,.2,9],44:[[30,.5,10],[25,.3,10]],45:[[10,.75,9],[20,.6,1]],
  46:[[50,.02,4],[20,.5,6]],47:[20,.2,8],48:[20,.1,1],49:[30,.25,13],50:[75,.96,63]
 }[n]);
}
function poisson(n,source){
 const law={
  6:[1.2,3,1,4],8:[2.3,4,1,5],9:[.35,1,1,2],10:[3.6,5,4,1]
 }[n];
 if(law){
  const part=Number(source.match(/(?:^|\n)([1-3])\./)?.[1]||1);
  const m=pois(law[0],law[part]);
  const range={6:[4,5],8:[5,5],9:[1,2],10:[4,6]}[n];
  if(part===(n===10?2:3))m.readouts.push(['Interval probability','Poisson(@1,'+range[1]+',true)-Poisson(@1,'+(range[0]-1)+',true)']);
  return m;
 }
 const rates={
  7:[[25,20]],11:[[8,4],[7.5]],13:[[300/60]],15:[[.5*100/10,3]],16:[[2.5*2,7],[2.5*4,12]],
  17:[[1.8,3]],18:[[5/2,4],[5/4,0]],19:[[3/4,2]],20:[[1.5,3],[1.5*4,4]],21:[[5,2]],22:[[5,3]],
  23:[[9/2,6],[9/3,8]],24:[[1.5,2],[9]],27:[[5],[8],[5+8],[3.6+4.4,7]],28:[[2*2+3*2/3,5],[2*3+3,8]],
  29:[[1.25,2],[.75,2],[2],[10]],30:[[.1*12],[.05*12],[.15*12,3]],31:[[3*4/5,3],[3*2/5,2],[6,5]],
  32:[[.4,1],[.2,1],[.8,1],[1.4,2]],33:[[1.8/2,1],[3.7/2,1],[1.5/2,1],[7*8,50]]
 };
 if(rates[n]){
  const models=rates[n].map(d=>pois(...d));
  if([15,20,21].includes(n)){
   const [trials,mean,upper,k]=n===15?[6,5,3,1]:n===20?[5,6,3,2]:[6,5,2,3];
   const p=Math.exp(-mean)*Array.from({length:upper+1},(_,j)=>mean**j/[1,1,2,6][j]).reduce((x,y)=>x+y,0);
   models.push(bin(trials,p,k,'One success means a count of at most '+upper+' under the Poisson model. Compare the number of successes across the independent items.'));
  }
  if(n===30)models[2].readouts.push(['Both machines fail at least once','(1-exp(-0.1*12))*(1-exp(-0.05*12))']);
  if(n===22)models[0].readouts.push(['Gap from 99%','Poisson(@1,@0,true)-0.99']);
  return models;
 }
 if([3,4].includes(n))return [bin(n===3?10:20,n===3?.5:.25,8),pois(5,8)];
 if(n===25)return bin(5,10/90,2,'Condition on the five goals. Compare the ten-minute window with the full ninety minutes.');
 if(n===26)return fair(3,2,1);
 if(n===40)return bin(5,.5,1,'Try values of p and compare P(X ≥ 1) with 0.83193.');
 if(n===43)return binomials([[100,.1],[50,.5],[40,.02],[300,.2]]);
 const spec={
  37:[200,.1],38:[20,.25],39:[48,.04,2],44:[100,.05,10],45:[1000,.01,4],46:[60,.15,13],
  47:[1200,.005,4],48:[200,.025,6],49:[400,.0125,3],50:[180,.05,6],51:[150,.01,4]
 }[n];
 if(spec){
  const [trials,p,k]=spec;
  const exact=bin(trials,p,k,n===50?'Count late letters. The stated 95% refers to next-day delivery.':undefined);
  if(n<44)return exact;
  return [n===46?bin(30,.15,6):exact,pois(trials*p,k,'Compare the Poisson approximation with the corresponding binomial model.')];
 }
}
function geometric(n){
 const rates={
  2:[1/6,6],4:[1/6,6],5:[.6,5],6:[.3,4],7:[.3,3],8:[6/8,3,1,'A decision occurs when exactly one parity differs.'],
  11:[.5,2,1,'Test p against the given mean of 2.5.'],12:[.3,2,1,'Use p below 0.5 and compare P(X = 2) with 0.16.'],
  13:[.15,4],14:[.12],17:[.5,7,3,'Trial p is the probability of a head.'],19:[.55,6,4],
  20:[.8,10,7],21:[.1,20,2],22:[.35,7,3],25:[.7,7,5],26:[2/16,12],28:[.5,12,3,'Test the number of successes and success probability against the given moments.']
 };
 if(n===9)return [pois(4,5),wait(1-Math.exp(-4)*(1+4+8+64/6+256/24),8)];
 if(n===15)return [pois(.8,2),wait(1-1.8*Math.exp(-.8),3)];
 if(n===18)return [wait(.4,12,4),wait(.4,9,3)];
 if(n===23)return [wait(.5,8,6),wait(.7,10,7),wait(.5,6,2,'Compare the mean with six games.')];
 if(n===24||n===28)return chart('Negative binomial moments',[control('Trial successes',2,1,12),control('Trial p',.4,.05,1,.01)],
  [.01,1.05,0,n===24?15:48],['f(x)=If(x>0,@0/x)','g(x)=If(x>0,@0*(1-x)/x^2)','x=@1','y='+(n===24?6:12),'y='+(n===24?3:36)],
  [['Mean','@0/@1'],['Variance','@0*(1-@1)/@1^2']],'Compare the mean and variance curves with their target levels.');
 if(n===27)return [wait(.3,18,3,'Vary p to test the expected waiting time of 18.75.'),wait(.24,21,5)];
 if(rates[n])return wait(...rates[n]);
}
function hypothesis(n){
 const rates={
  4:[6,1],5:[6.7,2],7:[7,10],8:[.3*20,5],9:[2.25*4,4],10:[1.5*6,13],13:[9],
  14:[2*10/5,8],15:[.25*30,11],16:[35/7],17:[3*15/5,13],18:[6,2,'Test integer means and compare both tails at 2 and 15.']
 };
 const chances={19:[.3,6],20:[.0005,90],21:[.25,10],22:[.3,10],24:[1/5],25:[.001],26:[.001]};
 if(n===8)return [pois(.3*20,5),pois(.3*20,8),pois(.3*30,5,'For the new 30-day period compare the lower tail with 0.05 under the original rate.')];
 if(n===16||n===18){
  const p=pois(...rates[n]);
  p.note=(n===16?'Compare each tail with 0.05.':'Test integer means and compare both tails with 0.025.');
  if(n===18)p.params[1]=control('Trial mean',6,1,15);
  p.params.push(control('Lower cutoff',2,0,6),control('Upper cutoff',n===16?9:15,7,22));
  p.features.push('l: x=@2','m: x=@3');
  p.readouts.push(['Lower tail','Poisson(@1,@2,true)'],['Upper tail','1-Poisson(@1,@3-1,true)'],['Actual significance','Poisson(@1,@2,true)+1-Poisson(@1,@3-1,true)']);
  return p;
 }
 if(rates[n])return pois(...rates[n]);
 if(chances[n])return wait(...chances[n]);
 if(n===23)return [wait(1/6),wait(.25)];
 const data={3:[10,.5,7],6:[250,.04,17],11:[1000,.01,9],12:[8,.5]}[n];
 if(data)return n===11?[bin(...data),pois(10,7)]:bin(...data);
}
function errors(n){
 const b={2:[10,1/3,7],5:[20,.5,7],14:[25,.3],18:[10,.3,7],24:[10,.4,2],27:[12,.45,2],28:[10,.5,2],29:[10,.9]}[n];
 const p={4:[6,4],20:[8,12],23:[3.5,7],26:[6.5,2]}[n];
 const g={6:[.1],7:[.004],16:[.02,6],25:[.1,31]}[n];
 const bell={9:[1,.04,1,10],10:[150,6,150,25],11:[15,1,15,25],12:[40,8,40,30],15:[106,5,106,30],
  17:[2,Math.sqrt(.004),2,25],19:[20,Math.sqrt(10),25],21:[80,5,79,20]}[n];
 if(n===8)return [bin(40,.05),wait(.05)];
 if(b)return bin(...b);
 if(p)return pois(...p);
 if(g)return wait(...g);
 if(bell)return normal(...bell);
}
export function countModels(group,n,source){
 return ({a6:applied,a7:tests,f2:poisson,f3:geometric,f4:hypothesis,f8:errors}[group])?.(n,source);
}
