// Keep every row with its givens. The covered column in the momentum table
// varies by row. Cells are imported as plain text, including worked results.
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
   const blank=momentum?[2,2,0,1,2,2,0,1][i]:2;
   const given=cells.slice(j,j+3).filter((_,column)=>column!==blank);
   return {label:'Row '+(i+1),parts:[task,...given]};
  });
 }
 if(id==='stats-y1-c02-full-s022')return one(cells[0],...cells.slice(2,8));
 if(/^stats-y1-c02-full-s0(61|73)$/.test(id))return one(cells[1]);
 if(/^stats-y2-c03-full-s07[12]$/.test(id))return one(cells[0]);
 if(id==='fm1-c01-full-s006')return cells.slice(1,7).map((t,i)=>({label:'Question '+(i+1),parts:[cells[0],t]}));
 if(id.startsWith('fs1-c02-')&&[6,8,9,10].includes(n)){
  return cells.slice(1).map((t,i)=>({label:'Question '+(i+1),parts:[cells[0],t]}));
 }
 // Keep the supplied class counts, without the completed cumulative column.
 const classes=(j,count)=>[cells[j],cells[j+1],...Array.from({length:count},(_,i)=>cells.slice(j+3+3*i,j+5+3*i)).flat()];
 if(id==='stats-y1-c04-full-s002')return one(...cells.slice(1));
 if(id==='stats-y1-c06-full-s023')return one(cells[0],...cells.slice(2,5),...cells.slice(6));
 if(id==='stats-y1-c07-full-s009')return one(cells[1],cells[3]);
 if(id.startsWith('stats-y1-c02-'))switch(n){
 case 19:return one(...cells.slice(1,12));
 case 29:case 30:case 31:{
  const j=cells.indexOf('Height of tree (m)');
  return one(...classes(j,5),...cells.filter(t=>/^(?:What fraction|Median =|Find the median|Use linear interpolation)/.test(t)));
 }
 case 32:return [0,14].map((j,i)=>({label:'Question '+(i+1),parts:[...classes(j,3),...cells.slice(j+12,j+(i?13:14))]}));
 case 35:return one(...cells.slice(4));
 case 43:return one(cells[0],cells[2]);
 case 67:return one(...cells.slice(0,5),cells[7]);
 case 81:return one(...cells.slice(0,4));
 case 89:return one(cells[3],...cells.slice(0,3).reverse(),...cells.slice(4,18));
 case 90:return one(cells[0],cells[1]);
 }
 if(id.startsWith('stats-y2-c03-'))switch(n){
 case 19:return one(cells[2]);
 case 20:return one(cells[1]);
 case 27:return one(cells[0],cells[1]);
 case 28:return one(cells[0],...cells.slice(-4));
 }
 if(id.startsWith('fm1-'))switch(slide.chapter+'-'+n){
 case '1-11':return one(...cells.slice(0,3),...cells.slice(7,13));
 case '1-12':return one(cells[7],...cells.slice(1,7),...cells.slice(8,26));
 case '3-6':return one(cells[1]);
 case '3-42':return one(cells[0]);
 case '5-12':case '5-41':return one(cells[1]);
 case '5-33':return one(...cells.slice(0,5));
 }
 if(id==='core-pure-1-c04-full-s037')return one(cells[0],cells[1]);
 if(id==='core-pure-2-c01-full-s050')return one(cells[0]);
 if(id.startsWith('core-pure-1-c01-')){
  if(n===10)return [{label:'Question 1',parts:[cells[0],cells[1]]},{label:'Question 2',parts:[cells[0],cells[2]]},{label:'Powers of i',parts:[cells[3]]}];
  if(n===21)return one(cells[2]);
  if([17,23,29].includes(n))return one(cells[0]);
 }
 if(/^core-pure-1-c0[12]-/.test(id)&&cells.some(t=>/^\d+\s+\$/.test(t))&&cells.every(t=>/^\d+\s+/.test(t))){
  return cells.map(t=>({label:'Question '+t.match(/^\d+/)[0],parts:[t]}));
 }
 return null;
}
