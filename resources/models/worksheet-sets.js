// Membership masks use bit 1 for A, 2 for B and 4 for C. Index 0 is
// outside all the circles, and index 7 belongs to all three.
const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const two=[[4,-2.1],[-2.4,0],[2.4,0],[0,0]];
const three=[[4,-2.1],[-2.6,1.4],[2.6,1.4],[0,1.9],[0,-2.6],[-1.55,-.8],[1.55,-.8],[0,.1]];
const label=(n,v,x,y)=>'t_'+n+'=Text("'+v+'",('+x+','+y+'))';
function frame(count,titles='ABC',gap=false){
 const dx=gap?2.45:1.45,y=count===3?1:0;
 const commands=['b=Polygon((-5,-4),(5,-4),(5,4),(-5,4))','c=Circle((-'+dx+','+y+'),2.2)','d=Circle(('+dx+','+y+'),2.2)',
  label(91,titles[0],-4,2.8),label(92,titles[1],3.7,2.8)];
 if(count===3)commands.push('e=Circle((0,-1.3),2.2)',label(93,titles[2],-2.5,-3.4));
 return {kind:'construction',desc:'Venn diagram',commands,features:[],params:[],bounds:[-6,6,-4.5,4.5]};
}
function shading(id,idx){
 const triple=id==='5.1.14',points=triple?three:two;
 const accepted=triple?['37','01','26','0123456','0','5','246','0234567'][idx]:
  ['02','3','123','23','01','1','0','2','023','0','012','013'][idx];
 const m=frame(triple?3:2),given=!triple&&[3,4,7,10,11].includes(idx);
 m.params.push(['Trial x',0,-4.9,4.9,.1],['Trial y',0,-3.9,3.9,.1]);
 m.commands.push('P=(@0,@1)');
 for(const digit of accepted){
  const [x,y]=points[+digit];
  (given?m.commands:m.features).push('s_'+digit+'=Circle(('+x+','+y+'),0.25)');
 }
 m.note='Move P between regions. A small ring marks each selected region. Compare the membership of points on opposite sides of a boundary.';
 return m;
}
function sets(id,idx){
 if(id==='5.1.01'&&idx>=7)return [range(1,19),[1,2,3,6],[2,3,5,7,11,13,17,19],range(1,10)];
 if(id==='5.1.02'){
  if(idx<6)return [[1,2,3,4,6,7,8,10],[1,2,7,8,10],[1,2,3,4],[2,4,6,8]];
  if(idx<12)return [[...(idx===11?'numberqalsixd':'numberqalsix')],[...'number'],[...'equal'],[...'six']];
  return [range(5,12),[5,7,9,11],[9,10,11,12]];
 }
 if(id==='5.1.06'){
  if(idx<4)return [range(1,12),[2,4,6,8,10,12],[3,6,9,12]];
  if(idx<8)return [range(1,10),range(1,5),[1,2,3,4,6]];
  if(idx<11)return [range(1,10),[2,3,5,7],[2,4,6,8,10]];
  return [[...'angspreio'],[...'ngsa'],[...'sapre']];
 }
 if(id==='5.1.13')return [
  [range(1,10),range(1,5),[2,4,6,8,10],range(3,7)],
  [range(1,12),[2,3,5,7,11],[6,12],[3,6,9,12]],
  [[...'abcdefghij'],[...'hij'],[...'acegi'],[...'efghi']],
  [range(10,20),[10,12,14,16,18,20],[12,15,18],[10,15,20]],
  [range(1,15),range(3,9),[1,3,5,7,9,11,13,15],range(7,11)]
 ][idx];
}

function membership(id,idx,[universe,...groups]){
 const regions=groups.length===3?three:two;
 const targets={
  '5.1.01':['1357','2367','4567','123567','234567','37','57','4567','2367','1357','0123','2367','0123'],
  '5.1.02':['37','234567','2367','134567','2367','67','134567','37','67','234567','15','0','123','01','3','01','0','3','023','013'],
  '5.1.06':['','3','02','023','','123','01','0','3','012','01','123','0','0']
 };
 const target=targets[id]?.[idx-(id==='5.1.01'?7:0)]||'';
 const m=frame(groups.length);
 const visible=id==='5.1.06'&&idx>=8;
 const marked=id==='5.1.01'?[9,9,9,6,19,1][idx-14]:id==='5.1.02'?({4:3,5:2,11:'d',15:10,17:11})[idx]:null;
 const masks=universe.map(v=>groups.reduce((a,s,i)=>a+(s.includes(v)?2**i:0),0));
 const bins=regions.map(()=>[]);
 masks.forEach((mask,i)=>bins[mask].push(universe[i]));
 const space=14/universe.length;
 const trial=Math.max(0,universe.indexOf(marked));
 m.params.push(['Position',trial+1,1,universe.length,1]);
 m.bounds=[-8,8,-5.5,5.5];
 m.commands.push('s=Segment(((@0-0.5)*'+space+'-7,-5.15),((@0-0.5)*'+space+'-7,-4.85))');
 universe.forEach((v,i)=>m.commands.push(label(i+1,v,(i+.5)*space-7-.12,-4.8)));
 let n=30;
 bins.forEach((values,k)=>{
  const [x,y]=regions[k];
  values.forEach((v,i)=>{
   const vertical=groups.length===2;
   const offset=(i-(values.length-1)/2)*.45;
   const px=x+(vertical?0:offset),py=y+(vertical?offset:0);
   (visible?m.commands:m.features).push(label(n,v,px-.12,py-.14));
   if(target.includes(String(k)))m.features.push('r_'+n+'=Circle(('+px+','+py+'),0.25)');
   n++;
  });
 });
 if(target)m.readouts=[['Elements selected',String(masks.filter(k=>target.includes(String(k))).length)]];
 m.note='Move the marker through the elements below the diagram. Test membership in each set before choosing a region.'+(target?' Rings identify the elements selected by the set expression.':'');
 return m;
}

const a='First set',b='Second set',both='Both',total='Total',outside='Neither',either='Union';
const survey=(t,x,y,z,letters)=>[[total,t,a,x,b,y,both,z],['@0-@1-@2+@3','@1-@3','@2-@3','@3'],letters];
const filled=(x,z,y,w,letters)=>[['First only',x,both,z,'Second only',y,outside,w],['@3','@0','@2','@1'],letters,true];
function counts(id,idx){
 if(id==='5.1.15'){
  if(idx>=6)return [[total,35,'Art only',8,'All three',6,'Chess and art only',3,'Art',18,'Chess only',3,'Drama only',4],
   ['0','@5','@6','@0-@4-@5-@6','@1','@3','@4-@1-@2-@3','@2'],'CDA'];
  return [idx<3?[total,100,'Statistics',42,'Maths',40,'Physics',50,'S and M',17,'S and P',19,'M and P',21,'All three',5]:
   [total,200,'Sports',82,'Garden',80,'Fashion',84,'S and G',36,'S and F',31,'G and F',25,'All three',14],
   ['@0-@1-@2-@3+@4+@5+@6-@7','@1-@4-@5+@7','@2-@4-@6+@7','@4-@7','@3-@5-@6+@7','@5-@7','@6-@7','@7'],idx<3?'SMP':'SGF'];
 }
 if(id==='5.1.08')return [
  filled(6,5,10,2),filled(2,7,16,5),[['First only',13,'Second only',4,outside,5],['@2','@0','@1','0'],'AB',true],
  [[both,5,a,13,either,16,total,20],['@3-@2','@1-@0','@2-@1','@0']],
  [[both,7,a,13,b,10,'Outside B',10],['@3-@1+@0','@1-@0','@2-@0','@0']],
  [[both,10,either,18,a,15,total,20],['@3-@1','@2-@0','@1-@2','@0']],
  [[either,20,'Outside A',15,both,6,b,16],['@1-@3+@2','@0-@3','@3-@2','@2']],
  [[b,7,a,10,either,12,total,20],['@3-@2','@2-@0','@2-@1','@0+@1-@2']],
  [[outside,10,total,25,b,11,a,8],['@0','@1-@0-@2','@1-@0-@3','@2+@3-@1+@0']]
 ][idx];
 if(id==='5.1.11')return [
  survey(50,31,17,15,'AC'),survey(90,50,32,19,'TS'),
  [[total,16,both,2,a,8,outside,7],['@3','@2-@1','@0-@2-@3','@1'],'HS'],filled(4,9,5,2,'FH')
 ][Math.floor(idx/3)];
 if(id==='5.1.17')return idx<3?filled(24,57,48,21,'CB'):idx<7?survey(90,50,32,19,'TS'):survey(40,19,16,5,'SB');
 if(id==='5.1.18'&&idx<3)return [[total,90,'All three',38,'Sandwich and cake',60,'Sandwich and crisps',52,
  'Crisps and cake only',1,'Sandwich only',5,'None',10],
  ['@6','@5',null,'@3-@1',null,'@2-@1','@4','@1'],'SCK'];
 if(id==='5.1.18')return [[total,100,'Cricket',36,'Rugby',28,'Football',36,'Cricket and rugby',17,'Cricket and football',19,'Rugby and football',15,'All three',10],
  ['@0-@1-@2-@3+@4+@5+@6-@7','@1-@4-@5+@7','@2-@4-@6+@7','@4-@7','@3-@5-@6+@7','@5-@7','@6-@7','@7'],'CRF'];
}

function sizes(id,idx,[data,expressions,titles='AB',given]){
 const threeSets=titles.length===3,m=frame(titles.length,titles,id==='5.1.08'&&idx===2);
 const regions=threeSets?three:two;
 // Vary one quantity at a time, preserving non-negative region counts.
 // Where two unknown counts have only a known sum, keep them unassigned.
 const values=[];
 for(let i=0;i<data.length;i+=2){
  const n=data[i+1];values.push(n);
  m.params.push([data[i],n,n,n+1,1]);
 }
 const sum=expr=>[...expr.matchAll(/([+-]?)@(\d+)/g)].reduce((s,[,sign,k])=>s+(sign==='-'?-1:1)*values[k],0);
 const rows=expressions.filter(e=>e&&e!=='0').map(e=>[e,sum(e)]);
 if(id==='5.1.18'&&idx<3)rows.push(['@0-@6-@5-@4-@2-@3+@1',sum('@0-@6-@5-@4-@2-@3+@1')]);
 for(let i=0;i<values.length;i++){
  for(const pair of rows)if(pair[0].includes('-@'+i)){
   if(pair[1]>0)pair[1]--;
   else m.params[i][3]=values[i];
  }
 }
 // Store constrained givens directly when there is no free unit to vary.
 const active=[];
 const rewrite=expr=>expr.replace(/@(\d+)/g,(_,k)=>String(active[k]));
 const params=m.params.filter(([name,n,lo,hi],i)=>{
  active.push(lo===hi?n:'@'+active.filter(s=>typeof s==='string').length);
  return lo!==hi;
 });
 m.params=params;
 expressions.forEach((expr,k)=>{
  if(!expr)return;
  const [x,y]=regions[k];
  (given?m.commands:m.features).push('n_'+k+'=Text('+rewrite(expr)+',('+(x-.18)+','+(y-.12)+'))');
 });
 m.readouts=expressions.flatMap((e,k)=>e?[[k===0?(threeSets?'None':'Neither'):[...titles].filter((letter,j)=>k&(2**j)).join(' ∩ ')+' only',rewrite(e)]]:[]);
 if(id==='5.1.18'&&idx<3)m.readouts.push(['Crisps only + cake only',rewrite('@0-@6-@5-@4-@2-@3+@1')]);
 if(id==='5.1.15'){
  const ids=idx===1?[1,2,4]:idx===5?[3,5,6]:idx===8?[1,3,5,7]:[];
  if(ids.length)m.readouts.push([idx===8?'Chess':idx===5?'Exactly two':'Exactly one',rewrite(ids.map(i=>expressions[i]).join('+'))]);
 }
 const probability={
  '5.1.17':['@3/(@0+@1+@2+@3)','@0/(@0+@1+@2+@3)','@1/(@1+@2)',null,'1-@1/@0','(@1+@2-@3)/@0','@3/@1',null,'(@0-@1-@2+@3)/@0','@3/@2'],
  '5.1.18':[null,'(@1+@4)/@0','@3/(@5+@2+@3-@1)',null,'(@0-@1-@2-@3+@4+@5+@6-@7)/@0','@5/@1','@7/(@1+@2+@3-@4-@5-@6+@7)']
 }[id]?.[idx];
 if(probability)m.readouts.push(['Probability',rewrite(probability)]);
 if(!given){
  const k=m.params.length;
  m.params.push(['Marker x',0,-4.9,4.9,.1],['Marker y',0,-3.9,3.9,.1]);
  m.commands.push('P=(@'+k+',@'+(k+1)+')');
 }
 m.note='Read '+[...titles].join(', ')+' in the order given. Each count in the diagram belongs to a single region.'+(given?'':' Mark a region with P before checking its count.')+''+(id==='5.1.18'&&idx<3?' K stands for cake. The two blank regions have only a combined count.':'');
 return m;
}

export function worksheetSets(id,idx){
 if(!id.startsWith('5.1.'))return;
 if(id==='5.1.01'&&idx<7)return introductory(idx);
 if(id==='5.1.16')return unknown(idx);
 if(id==='5.1.10'||id==='5.1.14')return shading(id,idx);
 const items=sets(id,idx);
 if(items)return membership(id,idx,items);
 const row=counts(id,idx);
 if(row)return sizes(id,idx,row);
}

function unknown(idx){
 const [titles,start,lo,hi,target,expressions]=[
  ['BS',10,6,22,30,['8','7','@0-6','6']],
  ['FGS',6,4,15,40,['0','21-6-@0+4','18-6','6-4','15-@0','@0-4','0','4']],
  ['DCS',9,8,15,90,['6','38-30-15+@0','43-30-21+@0','30-@0','56-15-21+@0','15-@0','21-@0','@0']]
 ][idx];
 const m=frame(titles.length,titles);
 m.params.push(['Trial x',start,lo,hi,1],['Target total',target,target-5,target+5,1]);
 const regions=idx===0?two:three;
 expressions.forEach((e,i)=>{
  const [x,y]=regions[i];
  (e.includes('@')||e.includes('-')?m.features:m.commands).push('n_'+i+'=Text('+e+',('+(x-.2)+','+(y-.1)+'))');
 });
 const sum=expressions.join('+');
 m.readouts=[['Total',sum],['Difference from target',sum+'-@1']];
 m.note='Vary x and check the numbers in each region. A solution must give the stated total without any negative counts.';
 return m;
}
function introductory(idx){
 if(idx===2||idx===5){
  const months=idx===5;
  const words=months?'January February March April May June July August September October November December'.split(' '):
   ['Europe','Asia','Africa','...'];
  const commands=['s=Circle((0,0),4.8)'],features=[];
  words.forEach((v,i)=>{
   const x=-2.9+3.2*(i%2),y=(months?3:1)-Math.floor(i/2)*1.2;
   (months?features:commands).push(label(i,v,x,y));
  });
  commands.push('P=(-3.3+3.2*(@0-1-2*floor((@0-1)/2)),'+(months?3.15:1.15)+'-floor((@0-1)/2)*1.2)');
  return {kind:'construction',desc:'Set elements',bounds:[-7,7,-5,5],commands,features,
   params:[['Element position',1,1,words.length,1]],note:months?'Choose a position in calendar order. Identify that month before checking the set.':'Use the marker to compare the named elements. What belongs in the set?'};
 }
 const list=[[4,8,12,16,20,24,28],[1,4,9,16,25],null,[1,2,3,4,6,12]][idx];
 if(list){
  const commands=list.map((x,i)=>'P_'+i+'=('+(i+1)+','+x+')');
  commands.push('v:x=@0');
  return {kind:'construction',desc:'Set pattern',axes:true,independentAxes:true,bounds:[-.5,list.length+1,-1,list.at(-1)*1.2],
   params:[['Position',1,1,list.length,1]],commands,note:'Look at each element vertically above its position. What rule describes every element?'};
 }
 const factors=idx===6;
 return {kind:'construction',desc:factors?'Factor pairs':'Multiples',axes:true,independentAxes:true,
  params:factors?[['Number',25,1,35,1],['Trial divisor',2,1,35,1]]:[['Multiple of',7,1,12,1],['Upper limit',30,5,50,1],['Trial index',1,1,8,1]],
  bounds:factors?[-2,30,-2,30]:[-1,9,-3,38],commands:factors?['f(x)=@0/x','P=(@1,f(@1))']:['f(x)=@0*x','h:y=@1','P=(@2,f(@2))'],
  readouts:factors?[['Quotient','f(@1)'],['Remainder','@0-@1*floor(f(@1))']]:[['Product','f(@2)']],
  note:factors?'Look for positive whole-number coordinates on the curve.':'Use positive integer positions. Keep the product strictly below the horizontal line.'};
}
