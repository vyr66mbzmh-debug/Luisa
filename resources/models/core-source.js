import {polynomialTasks} from './core-polynomial.js';
import {argandTasks} from './core-argand.js';
import {extra} from './core-extra.js';
// Match the precise slide and, on shared pages, the individual task. Never
// interpolate source text into executable geometry.
import {complex} from './core-complex.js';
import {sequences} from './core-series.js';
import {geometry} from './core-geometry.js';
import {calculus} from './core-calculus.js';
import {matrices} from './core-matrix.js';

export function coreModels(slide,label,source){
 const match=slide?.id?.match(/^core-pure-([12])-c(\d+)-full-s(\d+)(.*)$/);
 if(!match||!source?.trim())return [];
 const group=(match[1]==='1'?'a':'b')+Number(match[2]),n=Number(match[3]),suffix=match[4];
 const handler={
  a1:complex,a2:complex,a3:sequences,a4:sequences,a5:calculus,a6:matrices,a7:geometry,a8:sequences,a9:geometry,
  b1:complex,b2:sequences,b3:calculus,b4:calculus,b5:calculus,b6:calculus
 }[group];
 const result=polynomialTasks(group,n,label)||argandTasks(group,n,label,suffix)||extra(group,n,label,source,suffix)||handler?.(group,n,label,source,suffix)||[];
 return [result].flat().map((entry,i,list)=>({...entry,label:list.length===1?label:label+' · '+(i+1)}));
}
