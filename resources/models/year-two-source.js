// Bind to the exact slide and question group before rendering a mathematical
// model. Each group keeps the source prompt supplied by the slide catalogue.
import {parametric} from './year-two-parametric.js';

export function yearTwoModels(slide,label,source){
 const match=slide?.id?.match(/^pure-y2-c(\d+)-full-s(\d+)$/);
 if(!match||!source?.trim())return [];
 const chapter=Number(match[1]),n=Number(match[2]),q=Number(label.match(/^Question (\d+)/)?.[1]||0);
 const handler={8:parametric}[chapter];
 const result=handler?.(n,q,label,source);
 return [result].flat().filter(Boolean).map((m,i,list)=>({...m,label:list.length===1?label:label+' · '+(i+1)}));
}
