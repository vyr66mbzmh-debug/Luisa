import {angles,sectors} from './book-angles.js';
import {circles} from './book-circles.js';
import {vectors} from './book-vectors.js';
import {algebra} from './book-algebra.js';
import {graphs} from './book-graphs.js';
import {probability} from './book-probability.js';
import {quantities} from './book-quantities.js';
import {geometry,travel} from './book-geometry.js';
import {numbers} from './book-numbers.js';
import {areas} from './book-areas.js';
import {plotData,statistics,sequences} from './book-data-plots.js';
import {prompts} from './book-data.js';

export function bookPrompt(revision){
 return prompts[revision.id]||'';
}
export function bookSource(revision,previous=[]){
 const id=revision.id;
 if(!Object.hasOwn(prompts,id))return [];
 const n=Number(id.slice(-2)),group=id.slice(0,5),label='Question '+revision.number;
 const repeated={
  'B02-3-05':travel,'B02-3-31':()=>numbers('B10-1-18',''),
  'B06-1-18':()=>[numbers('B08-3-21',prompts['B08-3-21']),quantities(group,n)],
  'B07-1-17':()=>plotData('B04-3-37'),'B07-1-18':()=>plotData('B04-3-31'),
  'B08-1-22':()=>numbers('B09-1-14','')
 };
 const topic={'B06-3':angles,'B06-4':sectors,'B01-4':circles,'B11-3':vectors,'B04-3':statistics,'B09-3':sequences};
 const primary=repeated[id]?.()||topic[group]?.(n)||areas(group,n)||geometry(id)||numbers(id,prompts[id])||
  plotData(id)||quantities(group,n)||probability(group,n)||graphs(group,n);
 const result=[primary,algebra(id)].flat().filter(Boolean);
 if(result.length)return result.map((m,i)=>({...m,label:label+(result.length>1?' · '+(i+1):''),route:'Booklet diagram'}));
 if(id==='B02-3-32')return [{kind:'solid',label,route:'Booklet diagram',desc:'Hollow sphere',name:'Hollow sphere',
  dims:[1.2,Math.cbrt(1.2**3+3*1980/(4*Math.PI*2700))-1.2,'m'],unknown:[1]}];
 const exact=previous.filter(m=>m.route!=='Teaching example');
 if(group==='B11-1'){
  if(n===26)return [{...geometry('B08-4-21'),label}];
  if([13,17,18].includes(n))return previous.map(m=>({...m,route:'Booklet diagram'}));
  return exact;
 }
 if(group==='B08-2'&&[6,8,18,19,24,27,28].includes(n))return exact.filter(m=>m.type==='points');
 if(group==='B11-3'&&n<=6)return exact.filter(m=>m.type==='vectors');
 if(group==='B10-3'&&exact.some(m=>m.time))return exact;
 return [];
}
