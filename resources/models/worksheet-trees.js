// Paths are sequences of zero-based branch indices. Probabilities are
// recomputed after each draw, so removing an item changes every denominator.
const events={
 both:['00'],neither:['11'],split:['01','10'],same:['00','11'],firstOnly:['01'],all:['000'],
 oneOrMore:['00','01','10'],atLeastTwo:['000','001','010','100'],same3:['00','11','22'],
 different3:['01','10','02','20','12','21'],higher:['01','02','12'],odd:['00','02','11','20','22']
};
const questions={
 '5.3.05':[
  ['Heads Tails',2,['both'],[1,1]],['Six Other',2,['both'],[1,5]],['Tails Heads',2,['both'],[1,1],'Five Other',[1,5]],
  ['Odd Even',2,['both'],[3,3]],['Heads Tails',2,['both'],[2,1]],['Tails Heads',2,[['10']],.75],
  ['Four Other',3,['all'],[1,5]],['Heads Tails',3,[['001']],.6]
 ],
 '5.3.09':[
  ['Cereal Toast',2,['neither'],.6],['Heads Tails',2,['both','split'],.55],['Pass Fail',2,['split','neither'],[2,3]],
  ['Late On-time',2,['oneOrMore'],[1,2],'Late On-time',[1,3]],['Win Lose',3,['atLeastTwo'],.4]
 ],
 '5.3.13':[
  ['Fiction Non-fiction',2,['neither'],[7,3]],['Red Black',2,['same'],[5,3]],['Yellow Green',2,['split'],[4,6]],
  ['Custard Bourbon',2,['oneOrMore'],[5,3]],['Elephant Tiger Giraffe',2,['same3'],[4,3,2]]
 ],
 '5.3.15':[
  ['Red Black',3,['any'],[7,3]],['Tomatoes Beans',2,['same'],[5,7]],['5c 10c 20c',2,['higher'],[1,2,3]],
  ['Black Red Green',3,['pair'],[3,5,2]],['Heads Tails',4,['any'],.3],['Plain Chocolate Ginger',2,['different3'],[12,5,3]]
 ],
 '5.3.17':[
  ['Allie Alex',2,['neither','split'],.45],['1 2 3',2,['odd'],[1,1,1],'2 3 4',[1,1,1]],['Digestive Bourbon',3,['atLeastTwo'],[7,3]]
 ]
};
function inverse(idx){
 const three=idx===9,power=three?3:2;
 return {kind:'construction',desc:'Biased coin',axes:true,params:[[three?'Three heads numerator':'Two heads numerator',three?8:49,1,three?125:100,1],['Trial heads probability',.5,0,1,.01]],
  commands:['f(x)=x^'+power,'g(x)=@0/'+(three?125:100),'A=(@1,f(@1))','B=(@1,g(@1))','s=Segment(A,B)'],
  bounds:[-.15,1.15,-.15,1.15],readouts:[['Trial repeated heads','f(@1)'],['Target','g(@1)'],['Trial repeated tails','(1-@1)^'+power]],
  note:'The horizontal axis is the chance of one head. Adjust the coin until its chance of repeated heads matches the given fraction.'};
}
function matches(event,path){
 if(event==='any')return path.includes('0');
 if(event==='pair')return new Set(path).size===2;
 return (events[event]||event).includes(path);
}
export function worksheetTrees(id,idx){
 if(id==='5.3.05'&&idx>=8)return inverse(idx);
 const row=questions[id]?.[idx];if(!row)return;
 const [labels,n,asks,first,other,second]=row;
 const names=labels.split(' '),m=names.length,leaves=m**n;
 const remove=id==='5.3.13'||id==='5.3.15'&&(idx===1||idx===5)||id==='5.3.17'&&idx===2;
 const params=[],commands=[],features=[],paths=[],sums=asks.map(()=>[]);
 const fixed=id==='5.3.05'&&[0,1,2,3,6].includes(idx)||id==='5.3.17'&&idx===1;
 function weights(data,titles,prefix){
  if(typeof data==='number'){
   const k=params.length;
   params.push(['P('+titles[0]+')',data,.01,.99,.01]);return ['@'+k,'(1-@'+k+')'];
  }
  return data.map((x,j)=>{
   if(fixed)return String(x);
   params.push([prefix+titles[j]+(remove?' count':' parts'),x,remove?n:1,x+6,1]);
   return '@'+(params.length-1);
  });
 }
 const a=weights(first,names,second?'First · ':'');
 const b=second?weights(second,other.split(' '),'Second · '):a;
 const test=params.length;
 params.push(['Path from top',1,1,leaves,1]);
 const height=Math.max(leaves,10),gap=height/leaves,dx=Math.max(height*1.25/n,4);
 const position=(x,y)=>'('+x+','+y+')';
 let serial=0;
 function branch(path,prob,index,span){
  const depth=path.length,amounts=depth?b:a;
  const x=depth*dx,y=height-(index+span/2)*gap;
  if(depth===n){
   paths.push(prob);
   let chosen=false;
   asks.forEach((event,i)=>{if(matches(event,path)){sums[i].push(prob);chosen=true;}});
   if(chosen)features.push('c_'+index+'=Circle('+position(x+2.5,y)+',0.24)');
   return;
  }
  const available=amounts.map((v,i)=>remove?'('+v+'-'+[...path].filter(k=>+k===i).length+')':v);
  const total='('+available.join('+')+')';
  for(let i=0;i<m;i++){
   const fraction='('+available[i]+'/'+total+')';
   const j=index+i*span/m,z=height-(j+span/(2*m))*gap;
   const name=(depth&&other?other.split(' '):names)[i];
   const code=name.length>4?name.slice(0,3):name;
   const k=serial++;
   commands.push('s_'+k+'=Segment('+position(x+(depth?2:0),y)+','+position(x+dx,z)+')',
    't_'+k+'=Text("'+code+'",'+position(x+dx+.1,z-.24)+')');
   branch(path+i,prob?prob+'*'+fraction:fraction,j,span/m);
  }
 }
 branch('','',0,leaves);
 commands.push('P=('+(n*dx+3.6)+','+height+'-(@'+test+'-0.5)*'+gap+')');
 const readouts=sums.map((s,i)=>[asks.length>1?'Probability '+(i+1):'Probability',s.join('+')]);
 const selected=paths.map((prob,i)=>'If(abs(@'+test+'-'+(i+1)+')<0.5,'+prob+',0)').join('+');
 readouts.push(['Selected path',selected]);
 const bounds=[-1,n*dx+5,-1,height+1];
 return {kind:'construction',desc:remove?'Without replacement':'Independent events',params,commands,features,readouts,bounds,
  note:'Move P down the paths. '+(remove?'Remove each selected item before the next draw.':'Use the same probabilities again for repeated trials.')+
   ' Rings mark paths to count when checking.'};
}
