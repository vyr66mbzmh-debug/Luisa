// Read printed identifiers, never infer a letter from the position of a graph.
const distinct=values=>[...new Set(values)];
function reference(text){
 if(typeof text!=='string'||/^\d+ [xy]$/.test(text))return null;
 const nested=text.trim().match(/^(\d+)([a-h])\s*(i{1,3}|iv)$/);
 if(nested)return {n:nested[1],part:nested[2]+'('+nested[3]+')'};
 const m=text.trim().match(/^(?:(?:question|solution|part|example)\s+)?(\d{1,3})?\s*\.?\s*(\([a-z]\)|\([ivx]{2,5}\)|[a-z]|[ivx]{2,5})?\s*(\([a-z]+\))?(?:\s*:\s*(?:graph|sketch|range)|\s+(?:Cofactors|Inverse))?$/i);
 if(!m||!m[1]&&!m[2])return null;
 return {n:m[1]||'',part:(m[2]||'').replace(/[()]/g,'')+(m[3]||'')};
}
function printed(text){
 const parts=[];
 const list=text?.match(/\\begin\{parts\}([\s\S]*?)\\end\{parts\}/);
 if(list)return Array.from(list[1].matchAll(/\\item\b/g),(_,i)=>String.fromCharCode(97+i));
 // TikZ point names and path endpoints such as (a) are not question labels.
 const cleaned=(text||'').replace(/\\(?:coordinate|draw|node|path|fill)\b[^;]*;/g,' ')
  .replace(/\\hspace\{[^}]*\}|\\(?:two|three|four)parts\{|\\par\b|\\\\/g,' ');
 for(const m of cleaned.matchAll(/(?:^|[\s.])(?:\\textbf\{([a-z])\}|\(([a-z]|[ivx]{2,5})\))(?=\s|\\|$)/g)){
  parts.push(m[1]||m[2]);
 }
 if(parts.includes('a')&&parts.indexOf('i')>parts.indexOf('a')&&parts.includes('ii')&&!parts.includes('h')){
  let parent='';
  return distinct(parts.flatMap((p,i)=>{
   if(/^[ivx]+$/.test(p))return parent+'('+p+')';
   parent=p;
   return parts[i+1]==='i'?[]:[p];
  }));
 }
 return distinct(parts);
}
function covers(shapes){
 return shapes.flatMap(s=>[reference(s.coverLabel),...covers(s.children||[])]).filter(Boolean);
}
function groupBy(items,key){
 const map=new Map();
 for(const item of items){
  const k=key(item);
  if(!map.has(k))map.set(k,[]);
  map.get(k).push(item);
 }
 return map;
}
function caption(number,parts){
 return (number?'Question ':'Part ')+parts.map(p=>number+p).join(', ');
}
function apply(group,n,parts){
 if(!parts.length)return;
 for(const [i,m] of group.entries()){
  if(parts.length===group.length)m.label=caption(n,[parts[i]]);
  else {
   // A single construction can illustrate several steps of one question.
   const name=group.length>1?m.label.split(' · ')[1]?.replace(/^Question \d+$/,''):'';
   m.label=caption(n,parts)+(name?' · '+name:'');
  }
 }
}
function booklet(r,items){
 const parts=(r.parts||[]).filter(Boolean).map(p=>p.replace(/^\./,'').replace(/\.(.*)/,'($1)'));
 if(!parts.length)return;
 // Two supplied definitions precede the three expressions and two simultaneous equations.
 if(['B05-1-49','B12-3-36'].includes(r.id)&&items.length===7){
  apply(items.slice(2),r.number,[...parts,'b']);
  return;
 }
 if(items.length!==parts.length&&items.length>1){
  const groups=[...groupBy(parts,p=>p.split('(')[0]).values()];
  if(groups.length===items.length){
   groups.forEach((g,i)=>apply([items[i]],r.number,g));
   return;
  }
  const split={'B06-1-18':2,'B06-2-01':2,'B08-2-01':2,'B10-1-02':2,'B10-1-06':2,'B13-3-09':3}[r.id];
  if(split&&items.length===2){
   apply([items[0]],r.number,parts.slice(0,split));
   apply([items[1]],r.number,parts.slice(split));
   return;
  }
 }
 apply(items,r.number,parts);
}
export function questionParts(d,models){
 const items=models.map(m=>({...m}));
 if(d.revision){booklet(d.revision,items);return items}
 const refs=covers(d.slide?.shapes||[]);
 const heading=d.slide?.title?.match(/\bQ(?:uestion\s*)?(\d{1,3})\b/i)?.[1];
 const exam=items[0]?.prompt?.match(/\bQ(\d{1,2})\}/)?.[1];
 if(heading&&refs.every(r=>!r.n))for(const ref of refs)ref.n=heading;
 if(d.slide?.id==='pure-y2-c09-full-s079'&&exam){
  apply(items,exam,['a','b']);
  return items;
 }
 // These slides mix unnumbered challenges or shared introductions with numbered models.
 // Values follow the actual construction list, not the number of answer covers.
 // Several models may serve one part, or a single model may serve several parts.
 const exceptions={
  'p1-c01-s019':['1','1','2'],
  'p1-c03-s024':['1a, 1c','1b, 1c','2a','2b'],
  'p1-c03-s032':['3a','3a','3b','3b','3c','3c'],
  'p1-c04-s031':['10a','10a','10b','10c'],
  'p1-c06-s032':['2a, 2b','2c'],
  'p1-c06-s033':['3i','3ii, 3iii'],
  'p1-c07-s013':['17a(i)','17a(ii)'],
  'p1-c14-s020':['6a, 6b, 6c, 6d'],
  'p1-c14-s034':['6','Challenge'],
  'p1-c14-s053':['5a, 5b, 5c, 5d'],
  'p1-c06-s031':['1','2a, 2b','2c','3i','3ii, 3iii'],
  'p1-c07-s019':['1a','1b, 1c','2'],
  'p1-c09-s002':['3a, 3b, 3c, 3d'],
  'p1-c11-s013':['6','7a, 7b, 7c'],
  'p1-c12-s060':['2','3','4i, 4ii, 4iii'],
  'p1-c13-s038':['1','2i','2ii',...Array(5).fill('2iii')],
  'p1-c14-s007':['6, 7a, 7b'],
  'p1-c14-s015':['7a, 7b, 7c','7a','7b','7c'],
  'p1-c14-s025':['6a, 6b'],
  'p1-c14-s039':['3a','4a','4b'],
  'pure-y2-c01-full-s030':['7a, 7b','7a','7b'],
  'pure-y2-c03-full-s045':['1','2','3','4','1','2','3','4'],
  'pure-y2-c03-full-s061':['1a, 1b','1c','2','3'],
  'stats-y1-c06-full-s018':['1a, 1b'],
  'stats-y2-c02-full-s032':['Part a, b, c','10a, 10b, 10c, 10d'],
  'mech-y1-c10-full-s005':['1'],
  'core-pure-1-c04-full-s008':['1a, 1b'],
  'core-pure-1-c09-full-s039':['2a(i), 2a(ii), 2a(iii), 2b'],
  'core-pure-2-c06-full-s025':['1','2a','2a','2b'],
  'p1-c01-s021':['4a','4b','5a','5b','Challenge · MAT 2007 1A'],
  'p1-c01-s030':['1a','1b','1c','1d','1e','2','3','4','5','6'],
  'p1-c03-s008':['5a','5a','5b','5a'],
  'p1-c03-s010':['1a','1b','1b','2','2'],
  'pure-y2-c11-full-s019':['3','5b'],
  'pure-y2-c11-full-s097':['10','11a','11b']
 }[d.slide?.id];
 if(exceptions?.length===items.length){
  return items.map((m,i)=>({...m,label:(/^\d/.test(exceptions[i])?'Question ':'')+exceptions[i]}));
 }
 const numbered=new Map();
 for(const m of items){
  const sheet=m.label.match(/^(.+?)\s+\((\d+) ([a-z])\)$/);
  if(sheet&&d.ig?.s.original)m.label=caption(sheet[2],[sheet[3]])+' · '+sheet[1];
  if(!/^Question\s+/i.test(m.label))continue;
  const ref=reference(m.label.split(' · ')[0]);
  if(ref?.n){
   numbered.set(m,ref);
   if(ref.part)m.label=caption(ref.n,[ref.part])+m.label.slice(m.label.split(' · ')[0].length);
  }
 }
 if(d.slide&&refs.length===items.length&&refs.some(r=>r.part)&&
    refs.every((r,i)=>!r.n||!numbered.has(items[i])||numbered.get(items[i]).n===r.n)&&
    (refs.every(r=>r.n)||!numbered.size)){
  refs.forEach(({n,part},i)=>{if(n||part)items[i].label=caption(n,[part])});
  return items;
 }
 const groups=groupBy([...numbered.keys()],m=>numbered.get(m).n);
 const byNumber=[...groupBy(refs,r=>r.n)];
 if(refs.length&&refs.every(r=>r.n)&&(refs.some(r=>r.part)||/Questions? \d/.test(d.slide.title))&&byNumber.length===items.length&&
    byNumber.every(([n],i)=>!numbered.has(items[i])||numbered.get(items[i]).n===n)){
  byNumber.forEach(([n,labels],i)=>{
   const parts=distinct(labels.map(r=>r.part).filter(Boolean));
   if(!numbered.get(items[i])?.part)items[i].label=caption(n,parts.length?parts:['']);
  });
  return items;
 }
 for(const [n,group] of groups){
  const candidates=distinct(refs.filter(r=>r.n===n||!r.n&&groups.size===1).map(r=>r.part).filter(Boolean));
  if(group.every(m=>numbered.get(m).part))continue;
  if(!candidates.length&&d.slide&&refs.length&&groups.size>1&&refs.some(r=>r.n===n))continue;
  if(candidates.length&&group.every(m=>!numbered.get(m).part)){
   apply(group,n,candidates);
  }else{
   for(const [prompt,subset] of groupBy(group.filter(m=>!numbered.get(m).part),m=>m.prompt)){
    const parts=printed(prompt);
    // The table and the graph share a curve. The last model compares both sides.
    if(d.ig?.code==='fm-10-41'&&n==='3'&&parts.join()==='i,ii,iii'&&subset.length===2){
     apply(subset.slice(0,1),n,parts.slice(0,2));
     apply(subset.slice(1),n,parts.slice(2));
    }else if(d.ig?.code==='fm-10-41'&&n==='4'&&parts.join()==='i,ii'&&subset.length===3){
     apply(subset,n,['i','i','ii']);
    }else apply(subset,n,parts);
   }
  }
 }
 if(heading&&!numbered.size&&!refs.length&&items.length===1)items[0].label=caption(heading,['']);
 if(!numbered.size&&refs.length&&refs.every(r=>r.part)&&distinct(refs.map(r=>r.n)).length===1){
  const parts=distinct(refs.map(r=>r.part));
  for(const m of items){
   const explicit=m.label.match(/\(([a-z])\)$/)?.[1];
   if(explicit&&parts.includes(explicit))m.label=caption(refs[0].n,[explicit]);
   else apply([m],refs[0].n,parts);
  }
 }
 return items;
}
