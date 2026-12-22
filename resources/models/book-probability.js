import {model} from './book-geometry.js';
const tag=(id,t,x,y)=>'label'+id+'=Text("'+t+'",('+x+','+y+'))';
const value=(id,t,x,y)=>'value'+id+'=Text((""+('+t+')),('+x+','+y+'))';
const dot=(x,y)=>'cursor=Circle(('+x+','+y+'),0.14)';
const bounds=[-5,5,-3.3,3.3];
const row=(label,n,min,max)=>[label,n,min,max,1];
const layout=[[ -1.5,.9],[1.5,.9],[0,-1.5],[0,1],[.8,-.3],[-.8,-.3],[0,.1],[-2.7,-1.9]];
function setDiagram(n){
 const names={6:'BGW',10:'GHR',11:'SBG',14:'DCR',16:'RFG',18:'ADM',19:'GFS',20:'MEF'}[n]||'ABC';
 const pair=[1,2,3,5,7,8,12,15,23].includes(n),chain=[4,9,21].includes(n);
 const circles=pair?[[-.9,0,1.55],[.9,0,1.55]]:chain?[[-2,0,1.5],[0,0,1.5],[2,0,1.5]]:[[-.8,.5,1.3],[.8,.5,1.3],[0,-.7,1.3]];
 const commands=['universe=Polygon((-4.4,-2.55),(4.4,-2.55),(4.4,2.45),(-4.4,2.45))'];
 circles.forEach(([x,y,r],i)=>{
  commands.push('set'+i+'=Circle(('+x+','+y+'),'+r+')',tag(i,names[i],x-.12,y+(y<0?-1.65:r+.15)));
 });
 const params=[['Horizontal',-3.7,-4.1,4.1,.05],['Vertical',2,-2.4,2.3,.05]];
 const features=[],facts={
  1:'A only 8, 14, 10. Both 2, 6, 4, 12. B only 1, 3. Outside 9, 13, 11, 7, 5.',
  2:'1 to 10. A = {2, 3, 5, 7}. B = {4, 6, 8, 10}.',
  3:'11 to 20. A is even. B is a multiple of 3.',
  4:'The elements are printed in their original regions.',
  5:'1 to 12. A is odd. Both 1 and 3. The union omits 8 and 10.',
  6:'B = {b,l,u,e}, G = {g,r,e,y}, W = {w,h,i,t,e}.',
  7:'20 to 29. A is odd. B is a multiple of 3.',
  8:'4 to 15. Both 5, 10, 15. Outside B are 7, 8, 9, 11, 12, 13, 14. Outside A are 4, 6, 7, 8, 14.',
  9:'Trace the regions in A, B and C.',
  10:'65 students. G = 30, R = 37, GH = 21, GR = 16, all three = 15. R only = 18.',
  11:'120 people. S = 28, B = 16, G = 27, SB = 3, BG = 5, SG = 7, all three = 2.',
  12:'Positive integers below 20. A is below 12, B is 7 to 15 inclusive.',
  13:'Test whether the cursor lies outside A and B and inside C.',
  14:'50 students. D = 28, C = 18, R = 20, DC = x, CR = 8, DR = 9, all = 6, none = 5.',
  15:'10 to 25. A is below 18. B is 13 to 21 inclusive.',
  16:'80 students. R only = 2x, F only = x, RF = 10, FG = 13, RG = 6, G = 24, all = 4, none = 11.',
  17:'A or B contains 42 elements.',
  18:'100 students. A = 65, M = 52, AD = 23, AM = 35, DM = 12, all = 7, none = 0.',
  19:'30 students. G = 18, S = 16, GF = 10, GS = 12, FS = 9, all = 7, none = 0.',
  20:'32 students. M = 25, E = 20, F = 14, ME = 18, MF = 11, none = 4. All three = x.',
  21:'Trace each region in A, B and C.',
  22:'A = 17, C = 14, AC = 5, BC = 7, all = 5, AB only = 2, B only = 6, outside = 3.',
  23:'A = 62, B = 30, union = 68, total = 80.'
 };
 if(n===1||n===4){
  const points=n===1?[[8,-1.45,.8],[14,-2,-.2],[10,-1.55,-.9],[2,0,.85],[6,.15,.28],[4,-.18,-.27],[12,0,-.85],[1,1,1],[3,1.5,.2],[9,3,1.5],[13,3,.8],[11,3,0],[7,3,-.75],[5,2.5,-1.6]]:
   [[6,-2.4,1],[4,-3,.3],[2,-2.7,-.4],[12,-2.1,-1.1],[1,-1,.55],[3,-1,-.15],[11,0,.95],[7,0,-.1],[9,.1,-1.15],[5,1,.4],[10,2.4,.1],[8,3.8,-1.2]];
  points.forEach(([t,x,y],i)=>commands.push(tag(i+3,t,x-.12,y-.1)));
 }
 if(n===9||n===21)(n===9?[7,3,8,1,4,9]:[6,3,8,2,5,4]).forEach((t,i)=>commands.push(tag(i+3,t,[-2.75,-1,0,1,2.75,3.5][i]-.1,i===5?-1.95:0)));
 const answers={
  10:[8,14,18,6,3,1,15,0],11:[20,10,17,1,3,5,2,62],
  14:['25-@2','16-@2',9,'@2-6',2,3,6,5],16:['2*@2','@2',9,6,9,2,4,11],
  17:[9,12,10,'@2',7,5,3,7],18:[14,18,12,16,5,28,7,0],
  19:[3,8,2,3,2,5,7,0],20:[3,0,1,11,2,4,7,4],22:[10,6,7,2,2,0,5,3]
 };
 if([14,16,17].includes(n))params.push(row('Trial x',n===14?6:0,n===14?6:0,n===14?16:20));
 if(answers[n])answers[n].forEach((t,i)=>{
  const visible=n===17&&i!==3||n===20&&[0,4].includes(i);
  const [x,y]=layout[i];
  (visible?commands:features).push(typeof t==='string'?value(i,t,x-.13,y-.1):tag(i+3,t,x-.13,y-.1));
 });
 if(n===23)[[38,-1.7],[24,0],[6,1.7],[12,3.2]].forEach(([t,x],i)=>features.push(tag(i+3,t,x-.12,-.1)));
 if([2,3,5,6,7,8,12,15].includes(n)){
  const sets={2:['2 3 5 7','','4 6 8 10','1 9'],3:['14 16 20','12 18','15','11 13 17 19'],
   5:['5 7 9 11','1 3','2 4 6 12','8 10'],7:['23 25 29','21 27','24','20 22 26 28'],
   8:['9 11 12 13','5 10 15','4 6','7 8 14'],12:['1 2 3 4 5 6','7 8 9 10 11','12 13 14 15','16 17 18 19'],
   15:['10 11 12','13 14 15 16 17','18 19 20 21','22 23 24 25']};
  const data=n===6?['b l u','g r y','w h i t','','','','e','']:sets[n];
  data.forEach((str,i)=>{
   const [x,y]=n===6?layout[i]:[[-1.53,0],[0,0],[1.53,0],[3.3,0]][i];
   if(str)str.split(' ').forEach((t,j)=>features.push(tag('m'+i+'p'+j,t,x-.12,y+(str.split(' ').length-1)*.19-j*.38-.1)));
  });
 }
 return model('Venn diagram',params,bounds,[...commands,dot('@0','@1')],features,facts[n]+' Move the ring to test a region.');
}
function probabilities(n){
 if(n===22)return {...setDiagram(23),readouts:[['Intersection','(62+30-68)/80'],['A or outside B','1-(68-62)/80']]};
 if(n===41){
  const commands=['w=@0/9','d=@1/9','l=1-w-d'];
  const outcomes=['w','d','l'];
  outcomes.forEach((p,i)=>{
   const y=4-4*i;
   commands.push('s'+i+'=Segment((0,0),(4,'+y+'))',tag(i,['Win','Draw','Loss'][i],4.1,y));
   outcomes.forEach((q,j)=>{
    const end=y+1-j;
    commands.push('t'+i+j+'=Segment((5.5,'+y+'),(9,'+end+'))',value(i+'p'+j,p+'*'+q,9.3,end));
   });
  });
  return {...model('Independent games',[row('Win ninths',2,1,4),row('Draw ninths',4,1,5)],[-1,13,-6,6],commands,[],
   'At each fork the branches read win, draw, loss from top to bottom. The endpoints show the joint probabilities.'),
   readouts:[['Loss probability','l'],['Equal scores after two games','d^2+2*w*l'],['Equal scores after three games','d^3+6*w*d*l']]};
 }

 const venn={20:1,22:23,23:4,24:18,25:11,26:10,27:20};
 if(venn[n])return setDiagram(venn[n]);
 const table={
  1:['Banana|Strawberry|Chocolate',[.35,.32,.12]],3:['Red|Blue',[.26,.3]],
  4:['Red|Blue|Green',[.15,.26,.33]],5:['2|5',[.18,.26]],7:['Assam|Darjeeling|Rize',[.38,.24,.16]],
  8:['Red|Yellow|Green',[.25,.2,.2]],9:['Blue|Yellow',[.24,.31]],16:['Green|Red',[.2,.35]],
  21:['Comedy|Romance',[.24,.4]]
 };
 if(table[n]){
  const [names,nums]=table[n],cmds=['unit=Segment((0,0),(10,0))'];
  let sum='0';
  const params=names.split('|').map((label,i)=>{
   const prev=sum;sum+='+@'+i;
   cmds.push('part'+i+'=Segment((10*('+prev+'),'+(i+1)+'),(10*('+sum+'),'+(i+1)+'))');
   return [label,nums[i],.01,nums[i]+.05,.01];
  });
  return {...model('Probability intervals',params,[-1,11,-2,6],cmds,[], 'The baseline represents probability 1. The other intervals correspond to the supplied probabilities in order.'),
   readouts:[['Unassigned probability','1-('+sum+')']]};
 }
 if([12,13,35].includes(n)){
  const first=n===12?[1,2,3,4,5,6,7,8,9]:n===13?[1,1,2,4,4,5,5,5]:[2,3,5,7];
  const second=n===35?[2,3,4,5,6]:first;
  const commands=first.map((v,i)=>tag('x'+i,v,i+1,-.55));
  second.forEach((v,i)=>commands.push(tag('y'+i,v,-.55,i+1)));
  for(let i=1;i<=first.length;i++)commands.push('col'+i+'=Segment(('+i+',0),('+i+','+second.length+'))');
  for(let i=1;i<=second.length;i++)commands.push('row'+i+'=Segment((0,'+i+'),('+first.length+','+i+'))');
  return model(n===35?'Spinner outcomes':'First two draws',[row('First position',1,1,first.length),row('Second position',2,1,second.length)],
   [-1,first.length+1,-1,second.length+1],[...commands,dot('@0','@1')],[],
   n===35?'Read spinner A horizontally and spinner B vertically.':'Each position represents one counter. Omit repeated positions when drawing without replacement.');
 }
 const trials={2:[.4,280],6:[.65,300],10:[.002,15*3600*5/12],14:[.3,4],44:[.5,4]};
 if(trials[n]){
  const [p,count]=trials[n];
  return {...model('Repeated trials',[['Probability',p,.001,.999,.001],row('Trials',count,1,count*2)],
   [-1,11,-1,7],['unit=Segment((0,0),(10,0))','A=(10*@0,0)','guide=Segment(A,(10*@0,@1*5/'+(2*count)+'))'],[],
   'The horizontal position shows the probability. Height represents the number of trials.'),
   readouts:[['Expected count','@0*@1'],['At least one','1-(1-@0)^@1']]};
 }
 const inverse={
  11:[0,90,0,'(90*2/15+@0)/(90+@0)','1/3','Extra red'],
  15:[0,54,0,'(54*4/9+@0)/(54+@0)','1/2','Extra white'],
  19:[11,16,11,'(@0+7)/80','1/4','x'],
  48:[4,55,4,'2*3*(@0-3)/(@0*(@0-1))','12/35','Total sweets'],
  49:[4,55,4,'(@0-4)*(@0-5)/(@0*(@0-1))','0.7','Total marbles'],
  50:[0,48,0,'(3*2+4*3+@0*(@0-1))/((7+@0)*(6+@0))','3/8','Orange beads'],
  51:[1,50,1,'(@0+4)*(@0+3)/((2*@0+4)*(2*@0+3))','3/8','Red counters'],
  52:[8,50,8,'14*@0/((@0+7)*(@0+6))','7/15','Blue counters'],
  53:[6,50,6,'(6*5+(@0-6)*(@0-7))/(@0*(@0-1))','9/17','Total beads'],
  55:[5,32,5,'(5*(@0-4)+(@0-5)*6)/@0^2','19/32','Counters'],
  54:[6,45,6,'(@0-4)*(@0-5)/(@0*(@0-1))','1/3','Total fruit']
 };
 if(inverse[n]){
  const [initial,hi,lo,expr,target,name]=inverse[n];
  return {...model('Probability target',[row('Trial '+name.toLowerCase(),initial,lo,hi)],[-1,11,-1,6],
   ['unit=Segment((0,0),(10,0))','A=(10*('+expr+'),1)','target=Segment((10*('+target+'),0),(10*('+target+'),3))'],[],
   'Vary the trial count until the point meets the target probability.'),readouts:[['Probability',expr]]};
 }
 const trees={
  28:['Red|Green|Yellow',[7,3,2]],29:['Large|Small',[13,7]],33:['Red|Blue|Green',[5,4,1]],
  40:['Red|Green|Yellow',[4,5,6],true],42:['Green|Red',[7,5],true],43:['Number|Letter',[2,7]],46:['Blackcurrant|Lemon|Orange',[4,5,7]]
 };
 if(trees[n]){
  const [names,counts,replace]=trees[n],length=counts.length;
  const params=names.split('|').map((s,i)=>row(s,counts[i],1,counts[i]+5));
  params.push(row('First choice',1,1,length));
  const total=counts.map((_,i)=>'@'+i).join('+'),cmds=[],features=[];
  for(let i=0;i<length;i++){
   const v='@'+i,post=replace?v:v+'-If(@'+length+'=='+(i+1)+',1,0)';
   cmds.push('first'+i+'=Segment((0,'+(6-i)+'),(10*'+v+'/('+total+'),'+(6-i)+'))');
   features.push('second'+i+'=Segment((0,'+(2-i)+'),(10*('+post+')/('+total+(replace?'':'-1')+'),'+(2-i)+'))');
  }
  return model(replace?'With replacement':'Without replacement',params,[-1,11,-1,7],cmds,features,
   'The bars follow the printed category order. Select a first choice by number, then compare the second draw.');
 }
 const joint={
  30:['Sunflower A|Sunflower B',[7,8],[12,15]],31:['First win|After win|After loss',[.6,.9,.25]],
  32:['First pass|Resit pass',[.7,.9]],34:['Blue X|Blue Y',[11,9],[20,16]],
  36:['Win',[.35]],37:['Girls C|Girls D',[6,3],[14,10]],38:['Red A|Red B',[2,4],[5,5]],
  39:['Bus|Late by bus|Late walking',[.3,.2,.1]],45:['Tennis|Both',[.6,.42]],47:['Odd A|Odd B',[7,7],[10,12]]
 };
 if(joint[n]){
  const [labels,values,totals]=joint[n],params=labels.split('|').map((s,i)=>totals?row(s,values[i],1,totals[i]):[s,values[i],.01,.99,.01]);
  const p=i=>'@'+i+(totals?'/'+totals[i]:'');
  const a=p(0),b=n===45?'@1/@0':p(values.length>1?1:0),c=values.length===3?p(2):b;
  if(n===45){params[0][2]=.55;params[1][3]=.54}
  return model('Outcome areas',params,[-1,11,-1,7],['unit=Polygon((0,0),(10,0),(10,6),(0,6))',
   'first=Segment((10*'+a+',0),(10*'+a+',6))',n===32?'next=Segment((10*'+a+',6*'+b+'),(10,6*'+b+'))':'next=Segment((0,6*'+b+'),(10*'+a+',6*'+b+'))',
   ...[32,45].includes(n)?[]:['other=Segment((10*'+a+',6*'+c+'),(10,6*'+c+'))']],[],
   'Read the first split from the left and the next split from the bottom. Each region represents a possible outcome.');
 }
}
export function probability(group,n){
 if(group==='B11-2')return setDiagram(n);
 if(group==='B07-1')return probabilities(n);
}
