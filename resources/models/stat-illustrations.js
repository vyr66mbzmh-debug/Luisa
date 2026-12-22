import {chart,control,discrete,normal,pois,wait} from './stat-tools.js';
import {grouped} from './stat-data.js';

function population(n){
 const cmd=['population=Sequence((k-10*floor(k/10),4-floor(k/10)),k,0,49)'];
 if(n===10){
  const selection=[[4,2],[2,3],[0,1],[2,2],[5,1],[7,3],[9,1],[9,4]];
  return chart('Random sample of the frame',[control('Selected units',8,1,8)],[-1,10,-1,5],cmd.concat(
   selection.map(([x,y],j)=>'mark'+j+'=Circle(('+x+','+y+'),If(@0>'+j+',0.26,0))')),
   [['Fraction selected','@0/50']],'The eight rings identify the sample shown. Move the control to inspect fewer members of that sample.',[],false);
 }
 return chart('Sampling frame of 50 units',[control('First column',7,1,7),control('Rows selected',3,1,5)],[-1,10,-1,5],
  [...cmd,'sampleBox=Polygon((@0-1.45,-0.45),(@0+2.45,-0.45),(@0+2.45,@1-0.55),(@0-1.45,@1-0.55))'],
  [['Sample size','4*@1'],['Fraction selected','4*@1/50']],'The frame has five rows of ten units. The box starts at the sample in the diagram.',[],false);
}
function sampling(n){
 if([3,4,10].includes(n))return population(n);
 if(n===25)return grouped([0,20,70],[3,4],'histogram');
 if(n===31)return chart('Wind speed conversion',[control('Knots',10,0,21,1)],[-1,23,-1,26],
  ['f(x)=1.15*x','P=(@0,f(@0))'],[['Miles per hour','f(@0)']],'Use the given approximation for nautical miles per hour.');
 if(n===38)return chart('Two days from each month',[control('Length of month',30,30,31),control('Earlier day',1,1,15),control('Days before month end',0,0,14)],
  [0,32,-1,1],['days=Sequence((k,0),k,1,@0)','a=Circle((@1,0),0.42)','b=Circle((@0-@2,0),0.42)'],
  [['Fraction sampled','2/@0'],['Gap in days','@0-@1-@2']],'Compare the first and last day with other selections. Dates alone do not determine the temperatures.',[],false);
}
function spread(n){
 if(n===24)return chart('Percentile positions',[control('Percentile',99,1,99)],[-4,104,-1,1],
  ['rangeLine=Segment((0,0),(100,0))','A=(25,0)','B=(50,0)','C=(75,0)','P=(@0,0)'],
  [['Percentage above','100-@0']],'A, B and C mark the quartiles. P marks the selected percentile.', ['upper=Segment(P,(100,0))'],false);
 if(n===52){
  // The source has no vertical scale. Average symmetric bars in each
  // profile and normalise by total area, without inventing class sizes.
  const profiles=[[34.37,71.51,273.29],[73.89,124.42,154.66]];
  return profiles.map(([a,b,c],i)=>{
   const sum=2*a+2*b+c;
   return chart('IQ spread in class '+(i?'B':'A'),[control('Trial centre',115,90,140,.5)],[85,145,-.05,.65],
    ['p=BarChart({95,105,115,125,135},{'+[a,b,c,b,a].map(x=>x+'/'+sum).join(',')+'},10)','x=@0'],
    [['Estimated mean','115'],['Estimated mean square distance','('+a+'*((95-@0)^2+(135-@0)^2)+'+b+'*((105-@0)^2+(125-@0)^2)+'+c+'*(115-@0)^2)/'+sum]],
    'Relative frequencies estimated from the symmetric profiles. Compare the spreads using class midpoints.');
  });
 }
 if(n===75)return chart('Heights around 175 cm',[control('Standard deviations',1,1,3),control('Trial standard deviation',6,2,10,.1)], [140,210,-.01,.21],
  ['f(x)=exp(-(x-175)^2/(2*@1^2))/(@1*sqrt(2*pi))','a=Integral(f,175-@0*@1,175+@0*@1)'],
  [['Central probability','a']],'Change the width of the band in standard deviations. The mean stays fixed at 175 cm.');
 if(n===80||n===3)return chart('Coding heights',[control(n===80?'Chair height':'Multiplier',n===80?.5:2,0,3,.05),control('Initial mean',1.7,1,2,.01)],
  [0,3,0,7],['f(x)=x','g(x)=x'+(n===80?'+':'*')+'@0','P=(@1,g(@1))'],[['Coded mean','g(@1)'],['Variance multiplier',n===80?'1':'@0^2']],
  'Try a mean height in metres. Compare original and coded heights.');
 if([53,54,63,67].includes(n)){
  const grouped=n>=63,p=[control('First value',1,-5,5),control('Second value',4,-5,5)];
  if(grouped)p.push(control('First frequency',3,1,10),control('Second frequency',2,1,10));
  const a=grouped?'@2':'1',b=grouped?'@3':'1',mean='(('+a+'*@0+'+b+'*@1)/('+a+'+'+b+'))';
  return chart('Verify the variance formula',p,[-6,6,-1,11],
   ['bars=BarChart({@0,@1},{'+a+','+b+'},0.6)','x='+mean],
   [['Mean',mean],['Mean squared distance','('+a+'*(@0-'+mean+')^2+'+b+'*(@1-'+mean+')^2)/('+a+'+'+b+')'],
    ['Mean square minus square of mean','('+a+'*@0^2+'+b+'*@1^2)/('+a+'+'+b+')-'+mean+'^2']],
   'Use two trial '+(grouped?'class midpoints and frequencies':'observations')+' to check the formula.');
 }
}
function displayTypes(){
 // Preserve the relative geometry of the two illustrations. Neither
 // vertical scale is numbered, so neither plot purports to give counts.
 const bars=chart('Shoe sizes',[control('Size',6,6,9)],[5,10,-.1,1.2],
  ['a=BarChart({6,7,8,9},{25/41,1,34/41,17/41},0.7)','x=@0'],
  [['Height relative to tallest','Element({25/41,1,34/41,17/41},@0-5)']],
  'Read relative bar heights from the illustration. Frequencies have no numeric scale.');
 const edges=[0,120.96,181.44,242.92,325.5].map(v=>Number((v/325.5).toFixed(5)));
 const heights=[113.4,301.06,211.68,64.26].map(v=>Number((v/301.06).toFixed(5)));
 const areas=heights.map((h,i)=>h*(edges[i+1]-edges[i]));
 const total=areas.reduce((a,b)=>a+b,0);
 const hist=chart('Height intervals',[control('Interval',1,1,4)],[-.05,1.05,-.08,1.14],
  heights.map((h,i)=>'bin'+i+'=Polygon(('+edges[i]+',0),('+edges[i+1]+',0),('+edges[i+1]+','+h+'),('+edges[i]+','+h+'))'),
  [['Approximate fraction by area','Element({'+areas.join(',')+'},@0)/'+total]],
  'Intervals run from left to right. The axes are scaled to the width and maximum height of the original histogram. Compare area with height.',
  ['P=(Element({'+heights.map((h,i)=>(edges[i]+edges[i+1])/2).join(',')+'},@0),Element({'+heights.join(',')+'},@0))'],false);
 return [bars,hist];
}
function events(){
 const locations=[[0,-1.9],[0,0],[1.5,.6],[-1.5,.6],[1.5,-.6],[-1.5,-.6]];
 return chart('Even and prime outcomes',[control('Die outcome',2,1,6)],[-3.6,3.6,-2.5,2.5],
  ['c=Circle((-1,0),1.5)','d=Circle((1,0),1.5)','even=Text("E",(-1,1.65))','prime=Text("P",(1,1.65))',
   ...locations.map(([x,y],i)=>'number'+i+'=Text("'+(i+1)+'",('+(x-.08)+','+(y-.13)+'))')],
  [['Even','If(@0==2||@0==4||@0==6,1,0)'],['Prime','If(@0==2||@0==3||@0==5,1,0)']],
  'E contains even numbers. P contains primes. A one means the event occurs.',locations.map(([x,y],i)=>'dot'+i+'=Circle(('+x+','+y+'),If(@0=='+(i+1)+',0.32,0))'),false);
}
function conditional(){
 const rg='(@0*@1)',gg='(@1*(@1-1))',den='((@0+@1)*(@0+@1-1))';
 return chart('Two draws without replacement',[control('Red balls',3,1,7),control('Green balls',4,2,7)],[-.1,1.1,-.1,1.2],
  ['both=Polygon((0,0),(@0/(@0+@1),0),(@0/(@0+@1),@1/(@0+@1-1)),(0,@1/(@0+@1-1)))',
   'green=Polygon((@0/(@0+@1),0),(1,0),(1,(@1-1)/(@0+@1-1)),(@0/(@0+@1),(@1-1)/(@0+@1-1)))'],
  [['Red then green',rg+'/'+den],['Green then green',gg+'/'+den],['First red given second green',rg+'/('+rg+'+'+gg+')']],
  'The rectangles show the cases with a green second ball. The left area starts with red. The right area starts with green.');
}
function inference(n,s){
 if(n===2)return normal(0,1,1,1,'Use standardised heights, measured in fitted standard deviations from the mean. Move the cut-off to read predicted proportions.');
 if(n!==15)return;
 if(s.includes('Interpret the result'))return chart('Upper-tail decision',[control('Statistic',3,0,14,.05),control('Significance',.05,.01,.1,.01)],
  [-1,15,-.05,.6],['f(x)=If(x>=0,exp(-x/2)/2)','x=@0'],
  [['Critical value','-2*ln(@1)'],['Upper-tail probability','exp(-@0/2)']],
  'Use two degrees of freedom as a trial case. Compare the statistic with the critical value.',['x=-2*ln(@1)']);
 if(s.includes('Find expected'))return chart('Expected count',[control('Total N',100,5,200),control('Probability',.1,.01,1,.01)],
  [0,1,-10,210],['f(x)=@0*x','P=(@1,f(@1))','g(x)=5'],[['Expected count','@0*@1']],
  'Trial values illustrate the threshold of five for pooling.');
 if(s.includes('discrepancy'))return chart('Degrees of freedom after pooling',[control('Pooled categories',6,2,16),control('Estimated parameters',1,0,4)],
  [0,17,-5,16],['f(x)=x-1-@1','P=(@0,f(@0))'],[['Degrees of freedom','f(@0)']],'Check that the degrees of freedom remain positive.');
}
export function illustrations(group,n,s){
 if(group==='a1')return sampling(n);
 if(group==='a2')return spread(n);
 if(group==='a3'&&n===22)return displayTypes();
 if(group==='b1'&&n===14)return chart('Linear correlation',[control('Correlation',.7,-1,1,.01)],[-1.5,1.5,-1.5,1.5],
  ['A=(-1,-@0+sqrt((1-@0^2)/3))','B=(0,-2*sqrt((1-@0^2)/3))','C=(1,@0+sqrt((1-@0^2)/3))'],
  [['PMCC','(y(C)-y(A))/sqrt(2*(y(A)^2+y(B)^2+y(C)^2))']],
  'Vary the correlation of three constructed points from −1 to 1. Zero linear correlation need not mean no relationship.',['f(x)=@0*x']);
 if(group==='a5'&&n===3||group==='b2'&&n===3)return events();
 if(group==='a6'&&n===3)return discrete([1,2,3,4],[.3,.4,.1,.2],[],'Colour probabilities','Categories follow the table in order. The cumulative mass combines all entries through the selected column.');
 if(group==='a6'&&n===8)return discrete([1,2,3,4,5,6],Array(6).fill('1/6'),[],'Uniform die outcomes');
 if(group==='b2'&&n===2)return conditional();
 if(group==='b2'&&n===34)return chart('Independent events',[control('P(A)',.4,0,1,.01),control('P(B)',.6,.01,1,.01)],[-.1,1.1,-.1,1.1],
  ['s=Polygon((0,0),(1,0),(1,1),(0,1))','x=@0','y=@1'],[['Intersection','@0*@1'],['A given B','@0*@1/@1']],
  'Try probabilities for two independent events. The lower left area represents the intersection.',['overlap=Polygon((0,0),(@0,0),(@0,@1),(0,@1))']);
 if(group==='b3'&&n===66&&s.includes('4 steps'))return chart('Test a standardised sample mean',[control('Observed z',1,-4,4,.01),control('Alternative direction',1,-1,1)],
  [-4.5,4.5,-.03,.5],['f(x)=exp(-x^2/2)/sqrt(2*pi)','x=@0'],
  [['Tail probability','If(@1<0,Normal(0,1,@0,true),If(@1>0,1-Normal(0,1,@0,true),2*Normal(0,1,-abs(@0),true)))']],
  'Try a standardised observation under a normal null model. Set direction to −1 for lower, 1 for upper or 0 for a two-sided alternative.');
 if(group==='f4'&&n===2)return [pois(3,4,'Try a null mean and a count. Compare the two tails.'),wait(.4,4,1,'Try a null success probability and a waiting time. Compare the two tails.')];
 if(group==='f6')return inference(n,s);
 if(group==='f8'&&n===22){
  const values=[.28,.36,.5,.62,.78,.86,.94];
  return chart('Read the illustrated power function',[control('Rate',3,3,9)],[2,10,-.09,1.12],
   ['curveLine=Polyline('+values.map((v,i)=>'('+(3+i)+','+v+')').join(',')+')','x=@0'],
   [['Power at selected rate','y(P)']],'Read the seven plotted points. A rate selected under the null gives actual significance.',
   ['P=(@0,Element({'+values.join(',')+'},@0-2))']);
 }
}
