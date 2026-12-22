// Raw observations in row order. For incomplete tables, a null retains
// each actual gap. Frequency constraints are separate from the raw entries.
const raw=[
 ['Shoe size',4,1,4,[5,4,7,5,5,6,4,6,5,4,5,7,5,4,6,5,5,7,6,5],[4]],
 ['Pets',0,1,4,[2,0,0,1,1,0,3,2,1,0,1,1,3,2,0,2,1,0,1,1]],
 ['Hair colour',1,1,4,[1,2,3,1,4,3,1,4,1,4,3,2,4,1,3,3]],
 ['Age',11,1,5,[11,13,15,13,12,14,null,13,11,15,null,null,14,null,15,null,13,12],[3,2,6,null,3]],
 ['Children',1,1,5,[1,1,2,null,null,3,3,3,null,null,2,null,null,null,2,5,null,5],[null,8,3,0,2]],
 ['Score',4,1,5,Array(18).fill(null),[1,4,2,null,5]]
];
const grouped=[
 ['Shirts',1,3,4,[9,7,3,11,4,4,8,1,5,7,10,9,8,2,12,8,1,10,7,6],[4]],
 ['Score',1,10,4,[23,38,32,35,11,26,33,40,25,28,17,8,19,23,34,35,20,26,38,32]],
 ['Messages',1,5,4,[10,12,16,6,5,6,18,14,8,20,8,9,2,15,7,11,12,9,19,8]],
 ['Height (cm)',130,10,5,[146,170,168,152,133,139,179,165,162,160,148,175,155,163,158,166,148,160],[2]],
 ['Miles',0,2,5,[1.8,3.7,.6,4.5,7.5,2.9,5.4,5.7,8.3,3,1.1,6.6,5.2,2.1,6,3.6,9.7,3.9]],
 ['Minutes',20,5,5,[32,29,25,39,42,21,44,35,27,29,33,31,37,28,33,40,34,29]]
];
function tally([name,start,w,count,data,target=[]],continuous){
 const params=[],commands=[],readouts=[];
 const stop=start+w*count;
 const holes=data.includes(null);
 if(!holes)params.push(['Entries counted',1,1,data.length,1]);
 const groups=Array.from({length:count},()=>[]);
 data.forEach((v,i)=>{
  let value=v;
  if(v==null){
   value='@'+params.length;
   params.push(['Trial entry '+(i+1),start,start,stop-1,1]);
  }
  commands.push('P_'+(i+1)+'=('+(i+1)+','+value+')');
  groups.forEach((items,k)=>{
   const left=start+k*w;
   if(v==null)items.push('If(abs('+value+'-'+left+')<0.1,1,0)');
   else if(v>=left&&v<left+w)items.push(holes?'1':'If(@0>' +i+',1,0)');
  });
 });
 if(!holes)commands.push('v:x=@0+0.5');
 for(let i=1;i<count;i++)commands.push('s_'+i+':y='+(start+i*w-(continuous?0:.5)));
 const colours=['Brown','Red','Blonde','Black'];
 groups.forEach((items,i)=>{
  const left=start+i*w;
  let label=name==='Hair colour'?colours[i]:w===1?String(left):continuous?left+' ≤ x < '+(left+w):left+'–'+(left+w-1);
  if(target[i]!=null)label+=' (target '+target[i]+')';
  readouts.push([label,items.join('+')||'0']);
 });
 return {kind:'construction',desc:'Tally the observations',commands,readouts,params,axes:true,independentAxes:true,
  bounds:[-1,data.length+2,start-w,stop+.5*w],note:'Read '+name+' vertically in printed order. '+(name==='Hair colour'?'1 brown, 2 red, 3 blonde, 4 black. ':'')+
   (holes?'Enter trial values for the blank cells. Compare the counts with the given frequencies.':'Move the vertical line to count the entries up to each position.')};
}
export function worksheetTallies(id,idx){
 if(id==='4.2.01')return tally(raw[idx],false);
 if(id==='4.2.03')return tally(grouped[idx],idx>=3);
}
