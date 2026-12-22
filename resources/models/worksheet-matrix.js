// Row-major order. Explore an equation by its action on both basis vectors.
const product=([a,b,c,d],[e,f,g,h])=>[a+'*'+e+'+'+b+'*'+g,a+'*'+f+'+'+b+'*'+h,c+'*'+e+'+'+d+'*'+g,c+'*'+f+'+'+d+'*'+h];
const identity=[1,0,0,1];
export function worksheetMatrix(id,idx){
 if(id!=='7.5.05')return;
 const params=[];
 const trial=labels=>labels.map(label=>{
  params.push(['Trial '+label,0,-10,10,idx===9?1/6:.1]);return '@'+(params.length-1);
 });
 let result,target=identity;
 if(idx<3||idx===6){
  const letter=['C','D','E',null,null,null,'A'][idx];
  const m=trial(['11','12','21','22'].map(k=>letter+k));
  const given=[[-2,0,4,5],[-1,3,2,-2],[-2,0,4,5],null,null,null,[6,-4,-1,5]][idx];
  if(idx===0)result=m.map((x,i)=>x+'+('+given[i]+')');
  if(idx===1)result=m.map((x,i)=>x+'-('+given[i]+')');
  if(idx===2){result=m;target=given.map((x,i)=>x+'+2*'+identity[i])}
  if(idx===6){result=m.map((x,i)=>'2*'+x+'+'+identity[i]);target=given}
 }else if(idx===3){
  const [x,y]=trial(['x','y']);result=product([x,-2,-7,y],[3,2,7,5]);
 }else if(idx===4){
  const [p,q]=trial(['p','q']);result=product([4,-1,-7,2],[2,p,q,4]);
 }else if(idx===5){
  params.push(['Input x',2,-5,5,.5],['Input y',3,-5,5,.5]);
  return {kind:'construction',desc:'Apply the identity twice',params,bounds:[-6,6,-6,6],axes:true,
   commands:['P=(@0,@1)','u=Vector((0,0),P)'],features:['Q=(1*x(P)+0*y(P),0*x(P)+1*y(P))','R=(1*x(Q)+0*y(Q),0*x(Q)+1*y(Q))'],
   readouts:[['After two steps · x','x(R)'],['After two steps · y','y(R)']],note:'Move the input vector. What changes after applying the identity twice?'};
 }else if(idx===7)result=product(trial(['a','b','c','d']),[3,-2,4,-3]);
 else if(idx===8)result=product([-5,3,3,-2],trial(['a','b','c','d']));
 else{
  const [x,y,z]=trial(['x','y','z']);result=product([x,'(1/2)',-2,y],[1,z,'(-2/3)','(-4/9)']);
 }
 result=result.map(value=>value.replaceAll('+-','-'));
 const commands=['A=('+target[0]+','+target[2]+')','B=('+target[1]+','+target[3]+')',
  'C=('+result[0]+','+result[2]+')','D=('+result[1]+','+result[3]+')','u=Vector((0,0),C)','v=Vector((0,0),D)'];
 const r=idx===3||idx===4?26:10;
 return {kind:'construction',desc:'Matrix columns',params,commands,axes:true,bounds:[-r,r,-r,r],
  readouts:[['First column error','Distance(A,C)'],['Second column error','Distance(B,D)']],
  note:'A and B mark the target columns. Change the trial entries until C meets A and D meets B.'};
}
