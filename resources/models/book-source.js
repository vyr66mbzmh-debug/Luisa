import {graphs} from './book-graphs.js';
import {probability} from './book-probability.js';
import {quantities} from './book-quantities.js';
import {geometry,travel} from './book-geometry.js';
import {numbers} from './book-numbers.js';
import {plotData} from './book-data-plots.js';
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
  'B07-1-17':()=>plotData('B04-3-37'),'B07-1-18':()=>plotData('B04-3-31'),
  'B08-1-22':()=>numbers('B09-1-14','')
 };
 const result=repeated[id]?.()||geometry(id)||numbers(id,prompts[id])||plotData(id)||quantities(group,n)||probability(group,n)||graphs(group,n);
 if(result)return [result].flat().map((m,i)=>({...m,label:label+(Array.isArray(result)?' ('+'abc'[i]+')':''),route:'Booklet diagram'}));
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
