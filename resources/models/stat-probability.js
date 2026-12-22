import {chart,control,bin,fair,wait} from './stat-tools.js';
import {grouped} from './stat-data.js';

const p=(label,x)=>control(label,x,0,1,.01);
const text=(i,v,x,y)=>'txt'+i+'=Text('+v+',('+x+','+y+'))';
const total=values=>values.map(v=>'('+v+')').join('+');
function regions(values,params,names='AB'){
 const three=values.length===6;
 const centres=three?[-3,0,3]:[-1.5,1.5];
 const xs=three?[-4,-1.5,0,1.5,4,4.9]:[-2.5,0,2.4,4];
 const commands=['frame=Polygon((-6,-3),(6,-3),(6,3),(-6,3))'];
 centres.forEach((x,i)=>commands.push('set'+i+'=Circle(('+x+',0),2)',text(i,'"'+names[i]+'"',x,2.2)));
 values.forEach((v,i)=>commands.push(text(i+3,v,xs[i]-.3,i===values.length-1?-2.5:0)));
 const measures=[['Total',total(values)],[names[0],total(values.slice(0,2))],[names[1],total(values.slice(1,three?4:3))]];
 if(three)measures.push([names[2],total(values.slice(3,5))]);
 else measures.push(['Intersection',String(values[1])],['Product of probabilities','('+measures[1][1]+')*('+measures[2][1]+')']);
 return chart('Venn regions',params,[-6.4,6.4,-3.4,3.4],commands,measures,
  'Adjust the trial regions. Check that their total and the event probabilities agree with the question.',[],false);
}
function overlap(a,b,c,note='',names='AB'){
 return chart('Two events',[p(names[0],a),p(names[1],b),p('Intersection',c)],[-.12,1.12,-.4,1.6],[
  'first=Segment((0,1),(@0,1))','second=Segment((@0-@2,0),(@0-@2+@1,0))','x=0','x=1',
  'left=Segment((@0-@2,0),(@0-@2,1))','right=Segment((@0,0),(@0,1))'],
  [['Union','@0+@1-@2'],['Neither','1-@0-@1+@2'],['Product','@0*@1'],[names[0]+' given '+names[1],'@2/@1'],[names[1]+' outside '+names[0],'(@1-@2)/(1-@0)']],
  note||'Compare the overlap of the two probability intervals. Check that both remain inside the unit interval.');
}
function conditional(name,other,a,b){
 return chart('Condition on '+name,[control('Joint probability',b,0,a,.01)],[-.05,1.05,-.2,1.2],
  ['sample=Segment((0,1),(1,1))','event=Segment((0,0),('+a+',0))','x=@0'],
  [[other+' given '+name,'@0/'+a],['Complement given '+name,'1-@0/'+a]],
  'The lower segment is the conditioning event. Compare its length with the joint probability.');
}
function independent(a,b,note=''){
 return chart('Independent events',[p('A',a),p('B',b)],[-.1,1.1,-.1,1.1],[
  'frame=Polygon((0,0),(1,0),(1,1),(0,1))','x=@0','y=@1'],
  [['Intersection','@0*@1'],['Union','@0+@1-@0*@1'],['Neither','(1-@0)*(1-@1)']],
  note||'Use the widths and heights to compare the four areas.',['both=Polygon((0,0),(@0,0),(@0,@1),(0,@1))']);
}
function triple(names,givens,count=1){
 const commands=['frame=Polygon((-5,-4),(5,-4),(5,4),(-5,4))','a=Circle((-1.5,1),2.4)','b=Circle((1.5,1),2.4)','c=Circle((0,-1.2),2.4)',
  text(0,'"'+names[0]+'"',-3,3),text(1,'"'+names[1]+'"',3,3),text(2,'"'+names[2]+'"',2.4,-3)];
 const xy=[[-2.7,1.3],[2.3,1.3],[-.2,-2.5],[0,2],[-1.6,-.5],[1.2,-.5],[0,.3],[4,-3]];
 const params=givens.map(([label,v])=>control(label,v,0,count,count>1?1:.01));
 const [a,b,c,ab,ac,bc,abc]=givens.map((_,i)=>'@'+i);
 const expressions=[a+'-'+ab+'-'+ac+'+'+abc,b+'-'+ab+'-'+bc+'+'+abc,c+'-'+ac+'-'+bc+'+'+abc,
  ab+'-'+abc,ac+'-'+abc,bc+'-'+abc,abc,count+'-'+a+'-'+b+'-'+c+'+'+ab+'+'+ac+'+'+bc+'-'+abc];
 return chart('Three events',params,[-5.3,5.3,-4.3,4.3],commands,[['Outside all three',expressions[7]]],
  'Set the event totals and intersections. A negative region signals incompatible inputs.',
  expressions.map((e,i)=>text(i+3,e,...xy[i])),false);
}
function partition(names,values){
 const params=[control('First class',1,1,values.length)];
 const sum=total(values),commands=[];
 let start=0;
 values.forEach((v,i)=>{
  commands.push('cell'+i+'=Polygon(('+start+',0),('+(start+v)+',0),('+(start+v)+',1),('+start+',1))',
   text(i,'"'+names[i]+'"',start+.42*v,.45));
  start+=v;
 });
 const selected=values.map((v,i)=>'If(@0=='+(i+1)+','+v+',0)').join('+');
 return chart('Sample space',params,[-start*.1,start*1.1,-.6,1.6],commands,
  [['Selected probability','('+selected+')/('+sum+')']],'The widths represent counts in the printed order.',[],false);
}
function tree(prior,conditional,labels){
 const count=prior.length,depth=conditional[0].length,span=count*(depth+1);
 const commands=[],features=[],readouts=[],params=[];
 const probs=prior.map((v,i)=>i===count-1?'(1-'+total(prior.slice(0,-1).map((_,j)=>'@'+j))+')':'@'+i);
 prior.slice(0,-1).forEach((v,i)=>params.push(control(labels[i],v,0,v+prior.at(-1)/(count-1),.001)));
 for(const [i,row]of conditional.entries()){
  const y=span/2-(i+.5)*(depth+1);
  commands.push('branch'+i+'=Segment((0,0),(4,'+y+'))',text(i,'"'+labels[i]+'"',2.8,y+.2));
  const inputs=[];
  for(let j=0;j<row.length-1;j++){
   inputs.push('@'+params.length);
   params.push(control('Branch '+(j+1)+' given '+labels[i],row[j],0,row[j]+row.at(-1)/(depth-1),.001));
  }
  inputs.push('(1-('+total(inputs)+'))');
  for(const [j,prob]of inputs.entries()){
   const v=y+(depth-1)/2-j,id=10+i*depth+j;
   commands.push('branch'+id+'=Segment((4,'+y+'),(8,'+v+'))');
   features.push(text(id,probs[i]+'*'+prob,8.2,v));
   if(j===0)readouts.push([labels[i]+' and outcome 1',probs[i]+'*'+prob]);
  }
 }
 readouts.push(['Outcome 1',total(readouts.map(r=>r[1]))]);
 return chart('Probability tree',params,[-.6,10.6,-span/2,span/2],commands,readouts,
  'Read alternatives from top to bottom in the order given. Reveal the path products.',features,false);
}
function draws(counts,names){
 const sum=counts.reduce((a,b)=>a+b,0);
 // Choosing a first item changes the inventory for the second draw.
 const params=counts.map((v,i)=>control(names[i],v,1,2*v,1));
 const denominator=total(params.map((_,i)=>'@'+i));
 const m=tree(counts.map(v=>v/sum),counts.map((_,i)=>counts.map((v,j)=>(v-(i===j?1:0))/(sum-1))),names);
 m.params=params;m.desc='Draws without replacement';m.features=[];m.readouts=[];
 counts.forEach((_,i)=>counts.forEach((_,j)=>{
  const x='@'+i+'/('+denominator+')*(@'+j+'-'+(i===j?1:0)+')/('+denominator+'-1)';
  const y=counts.length*(counts.length+1)/2-(i+.5)*(counts.length+1)+(counts.length-1)/2-j;
  m.features.push(text(i*counts.length+j+10,x,8.2,y));
  if(i===j)m.readouts.push([names[i]+' twice',x]);
 }));
 return m;
}
const binary=(a,b,c,names)=>tree([a,1-a],[[b,1-b],[c,1-c]],names);
function yearOne(n){
 const ab=[p('Trial x',.1),p('Trial y',.1)];
 switch(n){
 case 2:return fair(6,2);
 case 4:return fair(4,2);
 case 5:return grouped([5,7,9,11,13,15],[6,13,12,5,4]);
 case 6:return grouped([45,48,51,54,57,60,63],[17,25,42,33,21,2]);
 case 7:return [[4,20,24,47,31],[14,15,32,27,26],[18,35,56,74,57]].map(f=>grouped([65,70,75,80,85,90],f));
 case 8:return grouped([3,4,4.5,5,6,8],[6,13,19,24,8],'histogram');
 case 9:return chart('Products of cards',[control('Trial integer x',1,-12,12)],[-90,90,-1,3],
  ['a={(8,0),(28,0),(20,0)}','b={(2*@0,1),(7*@0,1),(5*@0,1)}','x=20'],[],'Compare products from the cards 4 and x.');
 case 11:return regions(['.6-@0','@0',.25,.15],[p('Trial intersection',.2)]);
 case 12:return triple('DCF',[['D',25],['C',53],['F',40],['DC',15],['DF',11],['CF',10],['DCF',7]],100);
 case 13:return triple('RSC',[['R',65],['S',48],['C',60],['RS',40],['RC',35],['SC',30],['RSC',25]],100);
 case 14:return [overlap(.6,.4,.2,'Test the overlap against the given union of 0.7.'),regions([.35,'@0',.1,.2,'@1',.05],ab,'ABC')];
 case 15:return regions([.32,'@0','@1',.07,.13,.1],[p('Trial p',.1),p('Trial q',.1)],'MPH');
 case 16:return regions([.15,'@0','@1',.05,'@2',.2],[p('Trial p',.1),p('Trial q',.1),p('Trial r',.1)],'ABC');
 case 17:return overlap(.5,.5,0,'Vary both event probabilities and test when the events are mutually exclusive.');
 case 18:return fair(4);
 case 19:return [overlap(.2,.4,0),independent(1/3,1/5),regions([3,4,5,10,7,'@0'],[control('Outside',1,0,10)],'ABC')];
 case 20:return [overlap(.1,.6,0),regions([.3,'@0',.2,'@1'],ab),regions([6,4,5,'@0'],[control('Outside',0,0,10)])];
 case 21:return [regions([.4,'@0',.3,.05],[p('Trial x',.1)]),regions([.25,'@0','@1',.3],ab,'WX')];
 case 22:return chart('Raffle and fun run',ab,[-6,6,-4,4],['archery=Circle((-3,1),1.8)','raffle=Circle((2,1.4),2)','run=Circle((2,-1.4),2)',text(0,.2,-3,1),text(1,.25,2,2),text(2,'@0',2,0),text(3,'@1',2,-2),text(4,.1,-4,-3)],[['Total','.55+@0+@1'],['Archery or raffle','.45+@0']],'Match the total and the union of 0.6.',[],false);
 case 23:return regions([.42,'@0',.11,'@1'],[p('Trial p',.1),p('Trial q',.1)]);
 case 24:return independent(.5,.5,'Test values of the two event probabilities and their complements.');
 case 25:return [draws([3,2],['Yellow','Green']),wait(.3,5)];
 case 26:return binary(.7,.8,.4,['Par or under','Over par']);
 case 27:return bin(3,1/3);
 case 28:return draws([4,3,6],['Blue','Red','Yellow']);
 }
}
function yearTwo(n,s){
 const pqr=[p('Trial p',.1),p('Trial q',.1),p('Trial r',.1)];
 switch(n){
 case 4:case 5:return chart('Even and prime outcomes',[control('Die',1,1,6)],[-6,6,-3,3],
  ['setA=Circle((-1.5,0),2.2)','setB=Circle((1.5,0),2.2)',
   ...[[-4.5,-2.4],[0,0],[2.5,1],[-2.5,1],[2.5,-1],[-2.5,-1]].map(([x,y],i)=>text(i,i+1,x,y)),
   'P=(If(@0==1,-4.5,If(@0==2,0,If(@0==3 || @0==5,2.5,-2.5))),If(@0==1,-2.4,If(@0==2,0,If(@0<=4,1,-1))))'],[],
  'A contains the even scores and B contains the primes.',[],false);
 case 9:return partition(['Ace only','Both','Diamond only','Neither'],[3,1,12,36]);
 case 10:return triple('ABC',[['A',.3],['B',.4],['C',.2],['AB',.25],['AC',0],['BC',.4*.2],['ABC',0]]);
 case 11:case 22:return regions(['@0',.1,.1,.2,'@1','@2'],pqr,'ABC');
 case 12:return triple('ABC',[['A',.55],['B',.35],['C',.4],['AB',0],['AC',.2],['BC',.35*.4],['ABC',0]]);
 case 13:return triple('ABC',[['A',.25],['B',.4],['C',.45],['AB',.25*.4],['AC',.1],['BC',.4*.45],['ABC',.1]]);
 case 14:return triple('MGE',[['M',.5],['G',.4],['E',.6],['MG',.3],['Trial ME',.15],['GE',0],['MGE',0]]);
 case 15:return independent(.5,.5,'Vary x and y using the A and B controls.');
 case 18:return s.startsWith('1.')?partition(['FB','FBc','FcB','Neither'],[14,38,26,22]):partition(['A only','Both','B only','Neither'],[2,6,4,3]);
 case 19:return [conditional('A','B',.5,.3),conditional('Y','X',.6,.4),overlap(.5,.5,.4)];
 case 20:return regions([.11,'@0','@1','@2'],pqr,'EF');
 case 21:return [regions([.4,'@0','@1',.25],pqr.slice(0,2)),regions([.35,.12,'@0',.03],pqr.slice(0,1)),overlap(.3,.8,.2)];
 case 23:return partition(['Sport','Both','Drama','Neither'],[38,18,59,5]);
 case 24:return partition(['Women with','Women without','Men with','Men without'],[26,37,18,29]);
 case 25:return regions([5,2,7,1,8,'@0'],[control('Trial outside',6,0,20)],'ABC');
 case 26:return triple('ABC',[['A',.2],['B',.6],['C',.5],['AB',0],['Trial AC',.1],['BC',.6*.5],['ABC',0]]);
 case 27:return partition(['True positive','False positive','Negative'],[5,10,85]);
 case 28:return s.includes('11.')?regions([.2,'@0','@1',.1],[p('Trial x',.1),p('Trial y',.1)]):
  regions([.3,'@0','@1',.2],[p('Trial c',.1),p('Trial d',.1)]);
 case 29:return binary(.5,.5,.5,['Boy','Girl']);
 case 31:return independent(1/3,1/4);
 case 32:return s.includes('0.6')?overlap(.2,.6,.18,'The intersection follows from P(C given D) = 0.3.','CD'):
  independent(.25,.4,'Find a trial value for P(B) giving a union of two thirds.');
 case 33:if(s.includes('0.7'))return chart('A and C independent',[p('Trial probability of C',.5)],[-.1,1.1,-.1,1.1],
  ['frame=Polygon((0,0),(1,0),(1,1),(0,1))','x=0.2','x=0.6','y=@0'],
  [['A or C','0.2+@0-0.2*@0'],['A or B','0.2+0.4'],['A given C','0.2*@0/@0']],
  'A and B occupy the first two vertical strips. Set the height of C to match the union of 0.7. Only its overlap with A is constrained.');break;
 case 35:return triple('ABC',[['A',.42],['B',.37],['C',.3],['AB',.12],['AC',.42*.3],['BC',0],['ABC',0]]);
 case 36:return triple('ABC',[['A',.4],['B',.7],['C',.4],['AB',.3],['AC',0],['BC',.7*.4],['ABC',0]]);
 case 37:return overlap(.3,.7,.2,'Adjust the intersection to test the outside region of 0.1.');
 case 38:return overlap(.6,.7,.4,'Adjust the intersection to test the union of 0.8.','JK');
 case 39:return chart('Conditional mass',[control('Trial k',.1,.01,.2,.001)],[0,6,-.05,1.1],
  ['counts=BarChart({1,2,3,4,5},{@0,2*@0,3*@0,4*@0,5*@0},0.7)'],[['Total','15*@0'],['Above 2','12*@0']]);
 case 40:return binary(.5,.4,.3,['Red','Blue']);
 case 41:return tree([.5,1/6,1/3],[[.2,.8],[.4,.6],[.1,.9]],['Car','Bicycle','Foot']);
 case 42:return draws([9,3],['Blue','Red']);
 case 43:return draws([4,7],['Blue','Green']);
 case 44:return tree([.25,.45,.3],[[.02,.98],[.07,.93],[.04,.96]],['A','B','C']);
 case 45:return binary(.04,.9,.02,['Condition','No condition']);
 case 46:return tree([.1,.6,.3],[[.55,.45],[.3,.7],[.05,.95]],['Car','Bus','Train']);
 case 47:return draws([7,3],['Sweet','Sour']);
 case 48:case 49:case 50:return binary(.1,.99,.05,['Condition','No condition']);
 case 51:case 52:return [binary(.45,.7,.2,['Sunny','Other']),binary(.45*.7+.55*.2,.25,.1,['Yellow','Other'])];
 case 53:case 54:return [tree([.005,.995],[[.85,.05,.1],[.05,.9,.05]],['Condition','No condition']),
  binary(.005*.1/(.005*.1+.995*.05),.99,.00001,['Condition','No condition'])];
 }
}
export function eventModels(group,n,s){
 if(group==='a5')return yearOne(n);
 if(group==='b2')return yearTwo(n,s);
}
