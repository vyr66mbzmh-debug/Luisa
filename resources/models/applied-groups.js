// Keep every row with its givens. The final column of each Quickfire table
// contains worked results, even when imported as plain visible slide text.
export function appliedGroups(slide,fields){
 const {id,sourceSlide:n,title}=slide;
 if(!/^(?:fm1|stats-y[12]|fs1|core-pure-[12]|mech-y[12])-/.test(id))return null;
 const cells=fields.map(t=>t.trim()).filter(t=>t&&t!=='‹#›');
 const one=(...parts)=>[{label:title,parts}];
 if(id==='fm1-c01-full-s004'||id==='fm1-c02-full-s007'){
  const momentum=id==='fm1-c01-full-s004';
  const start=cells.indexOf('Mass')+3,task=cells.find(t=>t.startsWith('Fill in the gaps'));
  return Array.from({length:momentum?8:4},(_,i)=>{
   const j=start+3*i;
   return {label:'Row '+(i+1),parts:[task,cells[j],cells[j+1]]};
  });
 }
 if(id==='stats-y1-c02-full-s022')return one(cells[0],...cells.slice(2,8));
 if(/^stats-y1-c02-full-s0(61|73)$/.test(id))return one(cells[1]);
 if(/^stats-y2-c03-full-s07[12]$/.test(id))return one(cells[0]);
 if(id==='fm1-c01-full-s006')return cells.slice(1,7).map((t,i)=>({label:'Question '+(i+1),parts:[cells[0],t]}));
 if(id.startsWith('fs1-c02-')&&[6,8,9,10].includes(n)){
  return cells.slice(1).map((t,i)=>({label:'Question '+(i+1),parts:[cells[0],t]}));
 }
 return null;
}
