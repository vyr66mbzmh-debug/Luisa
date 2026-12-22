import {chart,uniformMass,bin,normal,control,discrete,fair,pois,wait} from './stat-tools.js';

function sample(size,faces=6){
 const p=uniformMass(faces,size);
 // Scale the support and cut-off by n, keeping the exact convolution masses.
 const x=Array.from({length:size*(faces-1)+1},(_,i)=>(i+size)/size);
 return discrete(x,p,[],'Mean of '+size+' independent rolls');
}
function approximation(n,p,k){
 const m=bin(n,p,k,'Compare the bars with the normal density. The vertical lines enclose the cell for k.');
 m.desc='Normal approximation · '+n+' trials';
 m.commands.pop();
 m.commands.push('f(x)=exp(-(x-'+n+'*@1)^2/(2*'+n+'*@1*(1-@1)))/sqrt(2*pi*'+n+'*@1*(1-@1))','x=@0-0.5','x=@0+0.5');
 const cdf=x=>'Normal('+n+'*@1,sqrt('+n+'*@1*(1-@1)),'+x+',true)';
 m.readouts.push(['Normal cell',cdf('@0+0.5')+'-'+cdf('@0-0.5')],['Normal left tail',cdf('@0+0.5')]);
 return m;
}
function trial(mu,s,cut,unknown='both',other=null){
 const m=normal(mu,s,cut);
 if(unknown!=='spread')m.params[1][0]='Trial mean';
 if(unknown!=='mean'){
  m.params[2][0]='Trial standard deviation';
  m.params[2][2]=s/10;m.params[2][3]=s*3;
 }
 m.note='Vary the trial parameters until the indicated tail probabilities agree with the question.';
 if(other!==null){
  m.commands.push('x='+other);
  m.readouts.push(['Left tail at '+other,'Normal(@1,@2,'+other+',true)']);
 }
 return m;
}
function correction(k){
 return chart('Continuity correction',[control('Integer outcome',k,0,12)],[-1,13,-1,3],['P=(@0,0)'],[],
  'Reveal the continuous interval for the marked integer.', ['cell=Polygon((@0-0.5,0),(@0+0.5,0),(@0+0.5,1),(@0-0.5,1))']);
}
function applied(n,s){
 const laws={
  2:[100,15,130],7:[0,1,1],8:[8,.2,7.8],9:[100,15,70],11:[45,15,30],13:[100,15,109],14:[100,15,109],
  15:[100,15,131],17:[13,.1,12.8],18:[480,40,490],19:[20,3],20:[100,15],21:[80,7],
  22:[4.5,.6],24:[170,10],25:[100,15,130],26:[0,1],28:[0,1,-1.3],40:[0,1],
  67:[65,10,72,8],68:[65,10,72,8],69:[65,10,72,8],70:[130,13,128.5,400],71:[130,13,128.5,400],72:[130,13,128.5,400],
  74:[8.6,1.2,442/50,50],75:[8.6,1.2,442/50,50],77:[67.4,3.8,65.8,24],78:[15,1.41,14.64,80],
  79:[60,3,59.1,16],80:[.58,.015,.587,50],81:[250,5.4,248,90],84:[9.5,3.1,12.2,25],86:[100,15,127],87:[100,15,130]
 };
 if(n===19){
  const m=normal(20,3);
  m.commands.push('x=16');
  m.readouts.push(['Probability between 16 and a','Normal(@1,@2,@0,true)-Normal(@1,@2,16,true)']);
  m.params[0][2]=16;
  return m;
 }
 if(n===28){
  const m=normal(0,1,-1.3);
  m.commands.push('x=-2','x=1','x=-@0');
  m.readouts.push(['Between −2 and 1','Normal(@1,@2,1,true)-Normal(@1,@2,-2,true)'],
   ['Between opposite cutoffs','Normal(@1,@2,abs(@0),true)-Normal(@1,@2,-abs(@0),true)']);
  return m;
 }
 if(laws[n])return normal(...laws[n]);
 const approx={50:[80,.5,38],51:[80,.5,38],52:[80,.55,50],53:[200,.48,90]}[n];
 if(approx)return approximation(...approx);
 switch(n){
 case 3:case 4:case 6:{
  const m=n===3?trial(180,10,180,'spread'):trial(0,1,0);
  m.note='Move the mean and standard deviation to compare the centre and spread of the density.';
  return m;
 }
 case 10:return s.includes('dormice')?trial(68,5,70,'mean'):trial(52,4,52,'both',47.5);
 case 12:return chart('Barn owl heights',[control('Trial centre',34,29,43,.1),control('Trial spread',3,.1,5,.1)],[28.5,43.5,-.2,1.1],
  ['f(x)=exp(-(x-36)^2/8)','x=@0','x=@0-@1','x=@0+@1'],[],
  'The curve follows the printed sketch. Set the centre and compare the two outer guides with the changes in curvature.');
 case 16:return s.includes('soap')?normal(6,.8,7):normal(500,14,505);
 case 23:return s.includes('drivers')?normal(72,6):normal(60,2);
 case 27:{
  const m=normal(50,4,53);
  m.commands.push('x=55');
  m.readouts.push(['Standard score at 55','(55-@1)/@2'],['Upper tail at 55','1-Normal(@1,@2,55,true)']);
  return [m,normal(127,16)];
 }
 case 29:return s.includes('Find a such')?normal(0,1):normal(100,15,s.includes('115')?115:100);
 case 30:return [normal(0,1),normal(80,4)];
 case 31:return [normal(0,1),normal(57,2)];
 case 32:return [normal(0,1),normal(1175,56)];
 case 33:return [trial(20,3,20,'mean'),trial(50,4,46,'spread')];
 case 34:return trial(156,3,160,'both',152);
 case 35:return s.includes('pregnancy')?trial(260,20,235,'both',286):trial(100,10,115,'spread');
 case 36:return trial(200,5,200,'mean');
 case 37:return trial(2.5,.1,2.55,'spread');
 case 38:return trial(24,5,18,'both',30);
 case 39:return trial(17,1,16,'both',18);
 case 47:case 49:return correction(n===47?6:7);
 case 48:return [5,8].map((k,i)=>chart('Continuity correction',[control('Included boundary integer',k,1,11)],[-1,13,-1,3],
  ['s=Sequence((j,0),j,0,12)','P=(@0,0)'],[['Continuous boundary',i?'@0+0.5':'@0-0.5']],
  i?'Shade through the last included integer for X below nine.':'Shade from the first included integer for X at least five.',
  [i?'a=Polygon((0,0),(@0+0.5,0),(@0+0.5,1),(0,1))':'a=Polygon((@0-0.5,0),(12,0),(12,1),(@0-0.5,1))']));
 case 54:return approximation(...({'2':[150,.45,60],'3':[200,.53,90],'4':[100,.6,58],'5':[70,.5,45],'6':[1200,50/101,600]}[s[0]]));
 case 55:return [bin(20,.45,10),approximation(240,.45,110)];
 case 56:return s.includes('drill')?[bin(30,.52,17),approximation(600,.52,300)]:approximation(100,.56,55);
 case 57:return chart('Three uniform integers',[control('Sum',134,3,300)],[0,101,-.0004,.008],
  ['bars=BarChart(Sequence(j/3,j,3,300),Sequence(((j-1)*(j-2)-3*If(j>102,(j-101)*(j-102),0)+3*If(j>202,(j-201)*(j-202),0))/2000000,j,3,300),0.28)','x=@0/3'],
  [['Sample mean','(55+74+5)/3'],['Selected mean','@0/3']],
  'The bars count ordered triples of integers from 1 to 100 and divide by the number of possible triples.');
 case 58:case 59:case 60:case 61:return sample(n===58?1:n===61?3:2);
 case 62:case 63:return [sample(1),sample(2),sample(3)];
 case 76:return [normal(240,14,247,20),normal(165,15,172.9,10),normal(240,24,226,15)];
 case 82:return [trial(5.5,.1,5.62,'mean'),normal(5.7,.08,5.52,20)];
 case 83:return [trial(145,12,160,'mean'),normal(860,85,875,15)];
 case 85:return [normal(150,10),trial(0,25,-15,'spread',15)];
 }
}
function central(n){
 const laws={6:[10,2,11,9],8:[10,2,12,6],9:[3.03,.2,3,100],12:[28500,6800,25000,15],16:[2,Math.sqrt(1.6),2.4,20]};
 if(n===19){
  const m=normal(20,3);
  m.commands.push('x=16');
  m.readouts.push(['Probability between 16 and a','Normal(@1,@2,@0,true)-Normal(@1,@2,16,true)']);
  m.params[0][2]=16;
  return m;
 }
 if(n===28){
  const m=normal(0,1,-1.3);
  m.commands.push('x=-2','x=1','x=-@0');
  m.readouts.push(['Between −2 and 1','Normal(@1,@2,1,true)-Normal(@1,@2,-2,true)'],
   ['Between opposite cutoffs','Normal(@1,@2,abs(@0),true)-Normal(@1,@2,-abs(@0),true)']);
  return m;
 }
 if(laws[n])return normal(...laws[n]);
 switch(n){
 case 2:return fair(3,2);
 case 3:return [fair(3,3),sample(3,3)];
 case 7:return [discrete([1,3,6],[.5,1/3,1/6]),normal(2.5,Math.sqrt(9.5-6.25),3,40)];
 case 10:return [fair(5),normal(3,Math.sqrt(2),3.2,40)];
 case 11:return discrete([0,2,3,5],[.1,'3*@1','@1',.3],[control('Trial k',.1,.01,.3,.01)]);
 case 13:return chart('Precision of sample mean',[control('Sample size',10,1,300)],[-3,3,-.05,3],
  ['f(x)=sqrt(@0)/(2.5*sqrt(2*pi))*exp(-@0*x^2/12.5)','x=-0.5','x=0.5'],
  [['Within half a minute','2*Normal(0,2.5/sqrt(@0),0.5,true)-1']],'Centre the error at zero and compare with the target probability of 0.95.');
 case 14:return [pois(20,14),normal(1200,Math.sqrt(1200),1150)];
 case 15:return [wait(2/3,12,10),normal(15,Math.sqrt(7.5),15.5,25)];
 case 17:return [wait(.5,9,5),normal(10,Math.sqrt(10),9,20)];
 case 18:return [pois(3,4),normal(3,Math.sqrt(3),2.5,12)];
 case 19:return [wait(.2,5),normal(5,Math.sqrt(20),5.5,20)];
 case 20:return [wait(1/3,35,10),normal(30,Math.sqrt(60),35,20)];
 case 21:return [normal(300,Math.sqrt(300),350),normal(10,Math.sqrt(10),9,30)];
 }
}
export function normalModels(group,n,s){
 if(group==='b3')return applied(n,s);
 if(group==='f5')return central(n);
}
