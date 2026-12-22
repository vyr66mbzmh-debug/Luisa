import {study} from './studies.js';

const chapters={
 'p1':'powers quadratic line quadratic line cartesian fraction expansion wave wave vectors tangent integral exponential',
 'pure-y2':'fraction quadratic sequence expansion wave wave wave parametric tangent tangent integral vectors',
 'stats-y1':'data data histogram regression events binomial binomial',
 'stats-y2':'regression events normal',
 'mech-y1':'- - - - - - - motion motion forces motion',
 'mech-y2':'- - - moments forces projectile forces motion',
 'core-pure-1':'complex complex sequence quadratic integral matrix matrix sequence vectors',
 'core-pure-2':'complex sequence integral integral polar hyperbolic exponential exponential',
 'fm1':'impulse energy spring impulse impulse',
 'fs1':'binomial poisson geometric poisson normal chisq pgf binomial'
};
export function chapter(slide){
 const m=slide.id?.match(/^(.+?)-c(\d+)/);
 if(!m&&/^moments-/.test(slide.id))return 'moments';
 if(!m&&/^fs1-/.test(slide.id))return chapters.fs1.split(' ')[slide.chapter-1];
 if(!m&&/^\d[A-Z]-/.test(slide.id))return chapters.fm1.split(' ')[slide.chapter-1];
 return m&&chapters[m[1]]?.split(' ')[Number(m[2])-1]
}
export function supplied(text,label,idx){
 const src=String(text||'').split('<svg')[0].replace(/\\(?:left|right|,|!|;|:| )/g,'').replace(/−/g,'-');
 const result=[];
 const add=(type,v,desc)=>result.push({...study(type,v),label,idx,desc});
 for(const [,x,y] of src.matchAll(/\\begin\{(?:p|b)matrix\}\s*(-?\d+(?:\.\d+)?)\s*\\\\\s*(-?\d+(?:\.\d+)?)\s*\\end\{(?:p|b)matrix\}/g))
  add('vectors',[+x,+y],'Vector ('+x+', '+y+')');
 // Restrict extraction to named mathematical pairs. TeX drawing commands
 // contain positions, offsets and node sizes unrelated to the exercise.
 const pairs=[...src.matchAll(/(?:^|[^\w\\])([A-Z])\s*=?\s*\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/g)];
 const names=pairs.map(m=>m[1]).join('');
 if(names&&names.length<=8&&new Set(names).size===names.length&&!/tikz|\\(?:draw|node|path|coordinate|begin|end|sim|operatorname)|probability|distribution|[+]\s*\(/i.test(src)){
  add('points',pairs.flatMap(m=>[+m[2],+m[3]]),'Given coordinates');
  result.at(-1).labels=names;
 }
 const pct=src.match(/(\d+(?:\.\d+)?)\\?%\s*\$?\s*of\s*\$?£?(\d+(?:\.\d+)?)(?![\d,])/i);
 if(pct&&+pct[2]>0)add('percent',[+pct[1],+pct[2]],'Percentage of a quantity');
 const seq=src.replace(/\\q+uad/g,',').match(/(?:^|[^\d.])(-?\d+)\s*,\s*(-?\d+)\s*,\s*(-?\d+)\s*,\s*(-?\d+)(?![\d.])/);
 if(seq&&/(?:sequence|terms?|progression|\\ldots|\\dots|…|\.{3})/i.test(src)&&!/(?:\\[{}]|\\in\b|\\cup|\\cap|universal set|venn)/i.test(src)&&seq[2]-seq[1]===seq[3]-seq[2]&&seq[3]-seq[2]===seq[4]-seq[3])add('sequence',[+seq[1],seq[2]-seq[1],4],'Arithmetic sequence');
 for(const item of result)if(item.type==='sequence')item.concealed=true;
 return result;
}
