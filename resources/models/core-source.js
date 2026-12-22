// Match the precise slide and, on shared pages, the individual task. Never
// interpolate source text into executable geometry.
import {complex} from './core-complex.js';
import {sequences} from './core-series.js';
import {geometry} from './core-geometry.js';
import {matrices} from './core-matrix.js';

export function coreModels(slide,label,source){
 const match=slide?.id?.match(/^core-pure-([12])-c(\d+)-full-s(\d+)(.*)$/);
 if(!match||!source?.trim())return [];
 const group=(match[1]==='1'?'a':'b')+Number(match[2]),n=Number(match[3]),suffix=match[4];
 const handler={a7:geometry,a9:geometry,a6:matrices,a3:sequences,a4:sequences,a8:sequences,b2:sequences,a1:complex,a2:complex,b1:complex}[group];
 const result=handler?.(group,n,label,source,suffix)||[];
 return [result].flat().map((entry,i,list)=>({...entry,label:list.length===1?label:label+' · '+(i+1)}));
}
