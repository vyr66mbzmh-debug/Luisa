// Bind to the exact slide and question group before rendering a mathematical
// model. Each group keeps the source prompt supplied by the slide catalogue.
import {algebra,binomial} from './year-two-algebra.js';
import {functions} from './year-two-functions.js';
import {series} from './year-two-series.js';
import {radians} from './year-two-radians.js';
import {reciprocals,trigonometry} from './year-two-trig.js';
import {differentiation} from './year-two-differentiation.js';
import {numerical} from './year-two-numerical.js';
import {integration} from './year-two-integration.js';
import {parametric} from './year-two-parametric.js';

export function yearTwoModels(slide,label,source){
 const match=slide?.id?.match(/^pure-y2-c(\d+)-full-s(\d+)$/);
 if(!match||!source?.trim())return [];
 const chapter=Number(match[1]),n=slide.sourceSlide??Number(match[2]),q=Number(label.match(/^Question (\d+)/)?.[1]||0);
 const handler={11:integration,10:numerical,9:differentiation,6:reciprocals,7:trigonometry,5:radians,3:series,2:functions,1:algebra,4:binomial,8:parametric}[chapter];
 const result=handler?.(n,q,label,source);
 return [result].flat().filter(Boolean).map((m,i,list)=>({...m,label:list.length===1?label:label+' · '+(i+1)}));
}
