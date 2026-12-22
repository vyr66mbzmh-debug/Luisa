import {chart,control,discrete,wait,pois} from './stat-tools.js';

// Symbolic tasks keep their variables as trial controls, so the initial
// setting is distinguished from any measured data on the original slide.
const p=(name,v=.5)=>control('Trial '+name,v,.01,.99,.01);
function boundaries(s){
 const entry={
  1:[[0,150,200,210],2,'Distance'],
  2:[[9.5,20.5,30.5,40.5],2,'Weight'],
  3:[[-.5,3.5,6.5,11.5],1,'Time'],
  4:[[10,20,29,31],2,'Speed']
 }[s[0]];
 if(!entry)return;
 const [v,i,desc]=entry;
 const pad=(v[3]-v[0])*.05;
 return chart(desc+' classes',[control('Guide',v[0],v[0],v[3],.5)],[v[0]-pad,v[3]+pad,-1,2],
  ['x=@0',...v.map((x,i)=>'bar'+i+'=Segment(('+x+',0),('+x+',1))')],
  [['Lower boundary',String(v[i])],['Width',v[i+1]+'-'+v[i]]],
  'Move the guide to either boundary of the highlighted interval in the question.');
}
function quantiles(){
 return chart('Quantile positions',[control('Percentile',25,0,100)],[-5,105,-1,3],
  ['quartiles=Sequence((25*j,1),j,0,4)','deciles=Sequence((10*j,0),j,0,10)','x=@0'],
  [['Fraction below','@0/100'],['Fraction above','1-@0/100']],'Compare the quarter and tenth divisions on the percentage scale.');
}
function sketch(points,exponential=false){
 const params=exponential?[control('Trial a',.1,.01,1,.01),control('Trial b',10,1,25,.1)]:
  [control('Trial intercept',.2,-.5,1.5,.01),control('Trial gradient',.5,-2,2,.01)];
 return chart('Fit the scatter sketch',params,[-.05,1.1,-.05,1.1],
  [...points.map(([x,y],i)=>'P'+i+'=('+x+','+y+')'),exponential?'f(x)=@0*@1^x':'f(x)=@0+@1*x'],[],
  'The original sketch has no numerical ticks. Each axis uses a fraction of the drawn length.');
}
function venn(three){
 const centres=three?[[0,1.5],[-1.3,-.7],[1.3,-.7]]:[[-1,0],[1,0]];
 return chart('Test set membership',[control('Horizontal position',0,-3.5,3.5,.1),control('Vertical position',0,-3,3.5,.1)],[-4,4,-3.6,3.8],
  [...centres.flatMap(([x,y],i)=>['set'+i+'=Circle(('+x+','+y+'),1.8)','label'+i+'=Text("'+'ABC'[i]+'",('+x+','+y+'))']),'P=(@0,@1)'],
  centres.map(([x,y],i)=>['In '+'ABC'[i],'If((@0-('+x+'))^2+(@1-('+y+'))^2<=1.8^2,1,0)']),
  'Move P through the different regions. One means that P is inside the set.',[],false);
}
function binomial(approx=false){
 const m=chart('Binomial shape',[control('Trial n',20,1,60),p('p')],[-1,61,-.02,.55],
  ['bars=BarChart(Sequence(j,j,0,@0),Sequence(BinomialDist(@0,@1,j,false),j,0,@0),0.85)'],
  [['Mean','@0*@1'],['Standard deviation','sqrt(@0*@1*(1-@1))']],
  'Compare the shape as you change the number of trials and the chance of success.');
 if(approx)m.commands.push('f(x)=exp(-(x-@0*@1)^2/(2*@0*@1*(1-@1)))/sqrt(2*pi*@0*@1*(1-@1))');
 return m;
}
function limit(){
 return chart('Binomial and Poisson',[control('Trial intervals n',20,10,500),control('Trial mean λ',3,.1,9.9,.1),control('Count k',3,0,10)],
  [-1,21,-.02,.55],['bars=BarChart(Sequence(j,j,0,20),Sequence(BinomialDist(@0,@1/@0,j,false),j,0,20),0.75)',
   'dots=Sequence((j,Poisson(@1,j,false)),j,0,20)','x=@2'],
  [['Probability per interval','@1/@0'],['Binomial mass','BinomialDist(@0,@1/@0,@2,false)'],['Poisson mass','Poisson(@1,@2,false)'],
   ['Binomial left tail','BinomialDist(@0,@1/@0,@2,true)'],['Poisson left tail','Poisson(@1,@2,true)']],
  'Hold the mean fixed. Compare the bars for the binomial count with the dots for the Poisson count.');
}
function sampling(){
 return chart('Spread of sample means',[control('Trial n',4,1,100),control('Trial σ',1,.1,2,.1),control('Trial μ',0,-3,3,.1)],[-6,6,-.3,2],
  ['x=@2','original=Segment((@2-@1,0),(@2+@1,0))','means=Segment((@2-@1/sqrt(@0),1),(@2+@1/sqrt(@0),1))'],
  [['Mean of sample mean','@2'],['Variance of sample mean','@1^2/@0']],
  'The lower interval spans one population standard deviation each side of the mean. The upper interval uses the standard error.');
}
export function ruleModels(group,n,s){
 if(group==='a2'){
  if(n===34)return boundaries(s);
  if([25,36,43].includes(n))return quantiles();
  if(n===66)return chart('One additional population',[control('Added value in millions',9,5,13,.1)],[4,14,-.1,1.9],
   ['f(x)=sqrt((10*(9^2+1)+x^2)/11-((90+x)/11)^2)','P=(@0,f(@0))','y=1'],
   [['New mean','(90+@0)/11'],['New standard deviation','f(@0)']],
   'Compare the new standard deviation with the original one million.');
  if([81,82].includes(n))return chart('Coding heights',[control('Trial height',150,100,200)],[90,210,70,620],
   ['f(x)=3*x','x=@0',...(n===82?['g(x)=x+10','h(x)=2*x-5']:[])],[],
   'Compare the vertical changes for the same change in original height.');
 }
 if(group==='a4'&&n===5)return sketch([[.138,.553],[.221,.5],[.306,.5],[.423,.444],[.555,.477],[.539,.364],[.638,.393],[.751,.351],[.66,.703]]);
 if(group==='b1'&&n===3)return sketch([[.085,.218],[.208,.218],[.293,.433],[.416,.387],[.488,.749],[.636,.64],[.76,.971]]);
 if(group==='a4'&&n===10||group==='b1'&&n===4)return sketch([[0,.111],[.167,.169],[.359,.237],[.523,.479],[.67,.711],[.818,1.019]],true);
 if(group==='b1'&&n===2)return sketch([],true);
 if(group==='a5'&&n===10||group==='b2'&&[7,8].includes(n))return venn(group==='b2');
 if(group==='a7'){
  if(n===7)return chart('Fair coin under the null',[control('Trial throws',20,1,80),control('Trial heads',10,0,80)],[-1,81,-.02,.4],
   ['bars=BarChart(Sequence(j,j,0,@0),Sequence(BinomialDist(@0,0.5,j,false),j,0,@0),0.75)','x=@1'],
   [['Upper tail','1-BinomialDist(@0,0.5,@1-1,true)']],'Set a number of heads no greater than the number of throws.');
  if(n===11)return chart('Alternatives for p',[p('p')],[-.1,1.1,-1,3],
   ['A=(0.8,2)','B=(0.6,1)','C=(0.2,0)','x=@0'],
   [['First alternative','If(@0>0.8,1,0)'],['Second alternative','If(@0==0.6,0,1)'],['Third alternative','If(@0<0.2,1,0)']],
   'Compare the trial probability with the three null values, from top to bottom.');
  if(n===30)return chart('Significance threshold',[control('Trial p-value',.02,0,.029,.001)],[-.01,.07,-.3,1.3],
   ['x=0.03','x=0.05','P=(@0,0)'],[['Margin below threshold','0.05-@0']],
   'Explore the possible p-values below the given bound.');
 }
 if(group==='b2'){
  if(n===16)return chart('Independent A, B and C',[p('x'),p('y'),p('z')],[-.1,1.1,-.1,1.1],
   ['x=@0','y=@1','f(x)=@2*x*@1','P=(@0,f(@0))'],
   [['All three','@0*@1*@2'],['At least one','1-(1-@0)*(1-@1)*(1-@2)'],['Third expression','(1-(1-@0)*@1)*@2']],
   'The curve tracks the probability of all three as x changes.');
  if([17,30].includes(n))return chart('Conditional areas',[p('P(A)'),p('P(B given A)'),p('P(B outside A)')],[-.1,1.1,-.1,1.1],
   ['frame=Polygon((0,0),(1,0),(1,1),(0,1))','x=@0','first=Segment((0,@1),(@0,@1))','second=Segment((@0,@2),(1,@2))'],
   [['A and B','@0*@1'],['B','@0*@1+(1-@0)*@2'],['A or B','@0+(1-@0)*@2'],['A given B','@0*@1/(@0*@1+(1-@0)*@2)']],
   'A is the left strip. B is the area below the two horizontal segments.');
 }
 if(group==='b3'){
  if(n===42)return [50,3000,34].map(k=>chart('Binomial count out of '+k,[p('p')],[-.05,1.05,-k*.1,k*1.1],
   ['f(x)='+k+'*x','P=(@0,f(@0))'],[['Mean','f(@0)'],['Variance','f(@0)*(1-@0)']],'Explore the expected count against the success probability.'));
  if(n>=41&&n<=46)return binomial(n===43||n===46);
  if(n===73)return chart('Alternatives for μ',[control('Trial k',0,-4,4,.1),control('Trial mean',1,-4,4,.1)],[-5,5,-1,1],
   ['x=@0','P=(@1,0)'],[['Signed difference','@1-@0'],['Absolute difference','abs(@1-@0)']],'Test points on either side of the null value.');
 }
 if(group==='b3'&&[64,65].includes(n)||group==='f5'&&[4,5].includes(n))return sampling();
 if(group==='f2'){
  if(n===14)return [.001,10,80].map((v,i)=>pois(v,i===2?101:1,'Assume a Poisson count, then check the stated conditions before accepting this model.'));
  if([2,5,12,34,41,42,52].includes(n))return limit();
 }
 if(group==='f3'&&n===10)return wait(1/6,1);
 if(group==='f3'&&n===16)return chart('Flips in pairs',[p('heads')],[-.05,1.05,-.03,.58],
  ['f(x)=2*x*(1-x)','P=(@0,f(@0))'],[['Chance of a declaration','f(@0)'],['Expected pairs','1/f(@0)'],['Expected flips','2/f(@0)']],
  'Compare the chance of a mixed pair for different coin biases.');
 if(group==='f3'&&n===29)return discrete([1,2,3,4,5,6],[.1,.3,.2,.2,.1,.1]);
 if(group==='f3'&&n===3||group==='f6'&&n===40)return chart('First success',[p('success probability'),control('Trial number',1,1,25)],[0,26,-.05,1.1],
  ['bars=BarChart(Sequence(j,j,1,25),Sequence(@0*(1-@0)^(j-1),j,1,25),0.75)','x=@1'],
  [['First success here','@0*(1-@0)^(@1-1)'],['No success yet','(1-@0)^@1']],'The display shows the first 25 trials.');
 if(group==='f8'&&[3,13].includes(n))return chart('Test decisions',[p('size',.05),p('power',.8)],[-.5,2.5,-.2,1.2],
  ['frame=Polygon((0,0),(2,0),(2,1),(0,1))','x=1','size=Segment((0,@0),(1,@0))','power=Segment((1,@1),(2,@1))'],
  [['Type I error','@0'],['Type II error','1-@1']],'Each column represents one hypothesis. The lower area gives the rejection probability under that hypothesis.');
}
