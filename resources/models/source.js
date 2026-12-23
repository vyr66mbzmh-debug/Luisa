import {appliedGroups} from './applied-groups.js';
import {linkedVectors} from './linked-vectors.js';
import {linkedAlgebra} from './linked-algebra.js';
import {questionFigure} from './question-figures.js';
import {linkedContext} from './linked-context.js';
import {moreModels} from './year-one-more.js';
import {groupModels} from './year-one-groups.js';
import {bookFurther} from './book-further.js';
import {gradientFigures} from './gradient-figures.js';
import {yearTwoModels} from './year-two-source.js';
import {elementary} from './year-one-algebra.js';
import {rates} from './year-one-calculus.js';
import {planar,spatial} from './year-one-vectors.js';
import {yearTrig} from './year-one-trig.js';
import {assign} from './year-one-tools.js';
import {coreModels} from './core-source.js';
import {furtherExercises} from './further-exercises.js';
import {differentialModels} from './differential.js';
import {discovery} from './discovery.js';
import {circleQuestions} from './circle-questions.js';
import {patterns} from './patterns.js';
import {applications} from './classroom.js';
import {discrete} from './discrete.js';
import {dynamics} from './dynamics.js';
import {fromDiagram} from './diagrams.js';
import {loci} from './loci.js';
import {sequences} from './progressions.js';
import {percentages,groupedTable,tableModel} from './comparisons.js';
import {vectors,polar} from './vectors.js';
import {shapes} from './shape-text.js';
import {statModels} from './stat-source.js';
import {wordProblem} from './quantities.js';
import {calculus} from './calculus.js';
import {trigonometry} from './trigonometry.js';
import {mechanics} from './mechanics.js';
import {relations} from './relations.js';
import {expressionModels} from './expressions.js';
// Source boundaries are questions, not topics. Never infer a value from a slide title.
import {worksheetSource} from './worksheet-source.js';
import {bookSource,bookPrompt} from './book-source.js';
import {algebraModels} from './source-algebra.js';
import {namedGivens,exactOptions} from './givens.js';
import {exercises} from './exercises.js';
const exact=m=>m.route!=='Teaching example';
const tag=t=>(t.colour?t.colour[0].toUpperCase()+t.colour.slice(1)+'  ':'')+t.label;
function assigned(models,label,source,extra={}){
 // A heading or introductory direction may have no construction of its own.
 // Keep the children's models. Never turn an empty result into a stock drawing.
 return models.map(m=>({
  ...m, ...extra, prompt:source.replace(/<svg\b[\s\S]*?<\/svg>/g,' ').trim(), label:m.label||label
 }));
}
function coordinateTask(code,text){
 if(!['11-59','11-41'].includes(code))return null;
 const pts=[...text.matchAll(/\((-?\d+),\s*(-?\d+)\)/g)].map(m=>[+m[1],+m[2]]);
 if(pts.length!==2&&!(pts.length===3&&text.includes('two columns')))return null;
 const ratio=text.match(/AP:PB=(\d+):(\d+)/);
 const mid=/perpendicular bisector|negative reciprocal/i.test(text);
 const split=text.includes('four equal steps');
 if(!ratio&&!mid&&!split&&!/magnitude|reversing the journey|two columns/.test(text))return null;
 const names='ABC',limit=Math.max(6,...pts.flat().map(Math.abs))+3;
 const params=pts.flatMap(([x,y],i)=>[['x'+names[i],x,-limit,limit,1],['y'+names[i],y,-limit,limit,1]]);
 const commands=pts.map((_,i)=>names[i]+'=(@'+(2*i)+',@'+(2*i+1)+')');
 const features=[],readouts=[];
 let desc='Directed segment';
 if(ratio||split){
  desc='Divide the segment';
  params.push(['AP',ratio?+ratio[1]:1,1,10,1],['PB',ratio?+ratio[2]:3,1,10,1]);
  commands.push('s=Segment(A,B)','P=A+(@4/(@4+@5))*Vector(A,B)');
  readouts.push(['x of P','x(P)'],['y of P','y(P)']);
 }else if(mid){
  desc='Perpendicular bisector';
  commands.push('s=Segment(A,B)','M=Midpoint(A,B)');
  features.push('l=PerpendicularBisector(A,B)');
  readouts.push(['Midpoint x','x(M)'],['Midpoint y','y(M)']);
 }else{
  commands.push('u=Vector(A,B)');
  if(pts.length===3){commands.push('v=Vector(B,C)');features.push('w=Vector(A,C)');}
  readouts.push(['Horizontal step','x(B)-x(A)'],['Vertical step','y(B)-y(A)'],['Length AB','Distance(A,B)']);
 }
 return {kind:'construction',desc,params,commands,features,readouts,bounds:[-limit,limit,-limit,limit],axes:true};
}
function classroom(ig,previous){
 const {s,code,targets}=ig,p=s.p;
 if(s.original&&p?.sheet)return targets.flatMap(t=>{
  const linked=worksheetSource(p.id?ig:{...ig,s:{...s,p:{...p,id:p.sheet.split('-')[0]}}},t,previous);

  const {idx}=t;
  const frame=p.layout?.bands?.[t.band]||p.layout?.content||{x:0,y:0,w:100,h:100};
  const {x,y,w,h}=frame;
  return assigned(linked,tag(t),'',{sheet:p.sheet,box:[x,y,w,h],idx});
 });
 if(s.original)return previous.filter(exact);
 if(s.d?.interactive)return previous.filter(exact);
 function item(text,label,extra={}){
  if(!text)return [];
  const picture=questionFigure(text);
  const scanned=String(text).startsWith('<svg');
  const source=scanned&&exercises[code+'/'+p.ref]||String(text);
  const group=scanned||code==="fm-10-41"||code==="fm-10-55"?bookFurther(p.ref,label,source,code):[];
  const further=group.length?group:scanned?furtherExercises(p.ref,label,source):[];
  if(further.length)return assigned(further,label,source,{...extra,diagram:picture});
  if(code==='11-28'&&s.page===13&&source.includes('Find angle p'))return assigned(
   [23,53].map((value,i)=>({kind:'circle',type:'same',value,label:label+'('+'ab'[i]+')',desc:'Find angle '+'pq'[i]})),label,source,{...extra,diagram:picture});
  const arrows=linkedVectors(code,source,label);
  if(arrows?.length)return assigned(arrows,label,source,{...extra,diagram:picture});
  const equations=linkedAlgebra(code,source,label);
  if(equations?.length)return assigned(equations,label,source,{...extra,diagram:picture});
  const special=coordinateTask(code,source)||linkedContext(code,source);
  if(special)return assigned([special],label,source,{...extra,...picture?{diagram:picture}:{}});
  const grouped=groupedTable(source,label);
  const table=grouped.length?grouped:tableModel(extra.table,source,label);
  const change=code==='10-16'?percentages(source,label):[];
  const sequence=sequences(source,label,code);
  const compass=code==='11-32'?loci(source,label):[];
  const scene=fromDiagram(code,s.page,label,source.replace(/<svg[\s\S]*?<\/svg>/g,' '),picture);
  const count=discrete(source,label,code);
  const applied=applications(source,label,code);
  const circle=circleQuestions(source,label,code);
  const pattern=patterns(source,label,code);
  const context=pattern.length?pattern:circle.length?circle:applied.length?applied:count.length?count:scene.length?scene:compass.length?compass:sequence.length?sequence:table.length?table:change.length?change:wordProblem(source,label);
  const given=context.length?context:namedGivens(ig,label,source);
  const old=previous.filter(m=>m.label===label);
  const trig=trigonometry(source,label,true);
  const shape=shapes(source,label);
  const native=given.length?given:shape.length?shape:trig.length?trig:exactOptions(source,label,old);
  const vector=vectors(source.split("<svg")[0],label);
  const built=native.length?native:vector.length?vector:relations(source,label);
  return assigned(built.length?built:expressionModels(source,label,p.title),label,source,{...extra,...(picture?{diagram:picture}:{})});
 }
 if(s.d){
  const d=s.d;
  if(!d.lead&&!d.ask)return previous.filter(exact);
  const data=[d.lead,d.ask].filter(Boolean).join('\n');
  const arrows=linkedVectors(code,data,d.title);
  const linked=arrows?.length?arrows:discovery(code,d.title);
  return linked.length?assigned(linked,d.title,data):item(data,d.title);
 }
 if(s.set){
  const counts=new Map();
  return p.items.flatMap(q=>{
   const index=(counts.get(q.band)||0)+1;counts.set(q.band,index);
   if(!s.full&&!(s.only!=null?q.band===s.only:Number(q.band>=p.cut)===s.half))return [];
   return item([p.bands[q.band].intro,q.prompt].filter(Boolean).join("\n"),tag({label:q.label||'Item '+index,colour:p.bands[q.band].colour}),{table:p.bands[q.band].table});
  });
 }
 if(s.ids)return s.ids.flatMap(i=>item(p.qs[i][0],'Question '+(String(p.qs[i][0]).match(/(?:^|\.\s+)(\d{1,2})\.(?!\d)/)?.[1]||((p.start||0)+i+1))));
 if(p.theory)return ['i','we'].flatMap(k=>item(p[k]?.[0],k==='i'?'I do':'We do'));
 return previous.filter(exact);
}
// Legacy PowerPoint tables can keep answer text inside a scaled group with
// the masking rectangle on the parent slide. Compare in slide coordinates.
function uncovered(slide,shapes){
 const covers=new Set(slide.covers||[]);
 if(!covers.size)return shapes;
 const rects=new Map(),masks=[];
 function locate(items,tx=0,ty=0,sx=1,sy=1){
  for(const item of items){
   const b=item.box;if(!b)continue;
   const x=tx+b.x*sx,y=ty+b.y*sy,w=b.w*sx,h=b.h*sy;
   const rect={x,y,w,h};rects.set(item.id,rect);
   if(covers.has(item.id))masks.push(rect);
   if(item.children){
    const dx=b.childW?w/b.childW:sx,dy=b.childH?h/b.childH:sy;
    locate(item.children,x-(b.childX||0)*dx,y-(b.childY||0)*dy,dx,dy);
   }
  }
 }
 locate(slide.shapes||[]);
 function keep(items){
  return items.flatMap(s=>{
   if(s.children)return [{...s,children:keep(s.children)}];
   const b=rects.get(s.id);
   if(!b)return [s];
   const x=b.x+b.w/2,y=b.y+b.h/2;
   return masks.some(m=>m.x<=x&&x<=m.x+m.w&&m.y<=y&&y<=m.y+m.h)?[]:[s];
  });
 }
 return keep(shapes);
}
function advanced(d,previous,extract){
 const {slide}=d;
 if(slide.id==='pure-y2-c10-full-s046'&&slide.sourceSlide===26)return []; // Name the movie.
 if(slide.titlePage||slide.sourceSlide===1&&/^(?:pure-y2-|core-pure-|mech-y[12]-)/.test(slide.id)||slide.shapes?.some(s=>s.media?.type==='geogebra'))return [];
 const hidden=new Set([...(slide.covers||[]),...(slide.animation?.initialHidden||[]).map(t=>t.spid)]);
 const visible=shapes=>shapes.filter(s=>!hidden.has(s.id)&&!s.answerFor&&!s.revealWith)
  .map(s=>s.children?{...s,children:visible(s.children)}:s);
 const originals=visible(slide.shapes||[]);
 const explicit=appliedGroups(slide,extract(originals));
 const pieces=uncovered(slide,originals);
 const fields=extract(pieces);
 for(const part of slide.singlePageExercise?.parts||[])for(const prompt of [part.beforePrompt,part.prompt]){
  if(typeof prompt==='string'&&prompt&&!fields.some(s=>s.includes(prompt)))fields.push(prompt);
 }
 const figures=pieces.filter(s=>s.asset&&!s.transcription&&!s.cover).map(s=>s.id);
 const title=slide.title||'Explore';
 const groups=explicit||[];
 for(const field of explicit?[]:fields){
  const text=field.trim();if(!text)continue;
  const sub=text.match(/^\\textbf\{(\d{1,2})\(([a-z])\)\}/i);
  if(sub){
   const heading=groups.find(g=>g.label==='Question '+sub[1]);
   groups.push({label:'Question '+sub[1]+'('+sub[2]+')',parts:[...(heading?.parts||[]),text]});
   if(heading){
    // On this slide the repeated 3(f) follows both equations. Keep 3(e) in order.
    if(slide.id==='p1-c02-s009'&&sub[1]==='3'&&sub[2]==='f'){
     heading.parts=[heading.parts[0].split('\\qquad')[0]];
     heading.label='Question 3e';
    }else heading.instruction=true;
   }
   continue;
  }
  const ref=text.match(/^(?:Question\s+(\d+[a-z]?)\b|(?:\\textbf\{)?(\d{1,2})(?=[}.](?!\d)|\s+[A-Z]))/i);
  const number=/^\d+\s+(?:kg|cm|km|m|g|s|ms|cats|N|J|W|Hz|tonnes|kgms|kJ)(?:\b|\d)/.test(text)?null:ref?.[1]||ref?.[2];
  const label=number?'Question '+number:title;
  if(!groups.length||number&&groups.at(-1).label!==label)groups.push({label,parts:[]});
  groups.at(-1).parts.push(text);
 }
 const old=previous.filter(exact);
 if(!groups.length)return figures.length?assigned(old,title,'',{figures}):old;
 if(!old.length&&/^(?:this )?chapter overview$|^contents$|^references$|^credits$|^would you like \$1,000,000/i.test(title)&&!fields.some(f=>/\?|\b(?:find|solve|draw|calculate)\b/i.test(f)))return [];
 return groups.flatMap(({parts,label,instruction})=>{
  if(instruction)return [];
  const source=parts.join('\n');
  const chapter=slide.id?.match(/^p1-c(\d+)-s(\d+)$/);
  const index=Number(label.match(/^Question (\d+)/)?.[1]);
  const numbered=slide.id?.match(/^p1-c(\d+)-s(\d+)/);
  if(numbered){
   const more=moreModels(+numbered[1],+numbered[2],index,source,label);
   if(more.length)return assigned(more,label,source,{figures});
  }
  if(chapter){
   const c=Number(chapter[1]),n=Number(chapter[2]);
   if(c===14&&n===13)return [[6,5,1],[4,0,-1],[8,2,1]].map(([y,h,sign],j)=>{
    const part='abc'[j];
    const curve={kind:'construction',desc:'Match the intercept and asymptote',params:[['Trial b',sign,sign<0?-3:.1,sign<0?-.1:3,.1]],
     commands:['P=(0,'+y+')','l: y='+h,'f(x)=('+y+'-'+h+')*exp(@0*x)+'+h],bounds:[-6,6,-1,13],axes:true,
     note:'The sketch fixes the sign of b. Vary its magnitude to compare possible curves.'};
    return assigned([curve],'Question 4('+part+')',source,{figures:['native-'+(4+3*j)]})[0];
   });
   if(c===12&&n===67&&index===1)return gradientFigures().map((m,j)=>{
    const part='abcdef'[j];
    return assigned([m],label+'('+part+')',source,{figures:['given-'+part]})[0];
   });
   const direct=assign(groupModels(c,n,index,source)??(c<9?elementary(c,n,index,source):c<11?yearTrig(c,n,index,source):c===11?planar(n,index,source):rates(c,n,index,source)),label);
   if(direct.length){
    const name=c===2&&n===17&&index===4?label+(source.includes('2bx')?' · 2D':' · 2C'):label;
    return assigned(direct.map(m=>m.label===label?{...m,label:name}:m),name,source,{figures});
   }
  }
  if(/^pure-y2-c12-/.test(slide.id)&&slide.sourceSlide>2){
   const direct=assign(spatial(slide.sourceSlide,index,source,label),label);
   if(direct.length)return assigned(direct,label,source,{figures});
  }
  const linked=groups.length===1?old:groups.filter(g=>g.label===label).length===1?old.filter(m=>m.label===label):[];
  const parsed=parts.flatMap(t=>algebraModels(t,label));
  const yearTwo=yearTwoModels(slide,label,source);if(yearTwo.length)return assigned(yearTwo,label,source,{figures});
  const stats=typeof slide.id==='string'?statModels(slide,label,source):[];
  const shape=shapes(source,label);
  const integrals=calculus(source,label);
  const trig=trigonometry(source,label,/^p1-/.test(slide.id));
  const vector=vectors(source,label);
  const radius=/^core-pure-2-c05/.test(slide.id)?polar(source,label):[];
  const motion=mechanics(slide,label,source);const family=relations(source,label);
  const sequence=sequences(source,label,slide.id);
  const dif=typeof slide.id==="string"?differentialModels(slide,label,source):[];
  const current=typeof slide.id==='string'?dynamics(slide,label,source):[];
  const count=discrete(source,label,'');
  const core=coreModels(slide,label,source);
  const out=core.length?core:dif.length?dif:current.length?current:stats.length?stats:count.length?count:sequence.length?sequence:motion.length?motion:radius.length?radius:vector.length?vector:shape.length?shape:integrals.length?integrals:trig.length?trig:linked.length?linked:family.length?family:parsed.length?parsed:expressionModels(source,label);
  const unique=[...new Map(out.map(m=>[JSON.stringify(m),m])).values()];
  return assigned(unique.map((m,i)=>unique.some((v,j)=>j!==i&&v.desc===m.desc&&v.label===m.label)?
    {...m,label:(m.label||label)+' · '+(i+1)}:m),label,source,{figures});
 });
}
export function resolve(d,previous,extract){
 if(d.ig)return classroom(d.ig,previous);
 if(d.revision){
  const r=d.revision,label='Question '+r.number;
  const source=bookPrompt(r);
  if(!source&&!r.id)return previous.filter(exact);
  const built=bookSource(r,previous);
  const parsed=built.length?built:algebraModels(source,label);
  return assigned(parsed.length?parsed:expressionModels(source,label),label,source,{book:r.id});
 }
 if(d.slide)return advanced(d,previous,extract);
 return previous.filter(exact);
}
