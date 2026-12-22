// Parse whole expressions and both sides of equalities. Never pass source text
// through to the applet as a command. curve() emits a numeric expression tree.
import {curve} from './functions.js';
import {polynomial} from './parser.js';
export function mathsParts(source){
 const s=String(source||'').split('<svg')[0].replace(/\\(?:\(|\[)/g,'$').replace(/\\(?:\)|\])/g,'$');
 const chunks=[...s.matchAll(/\$([^$]+)\$/g)].map(m=>m[1]);
 return (chunks.length?chunks:[s]).flatMap(t=>t.replace(/\\(?:textbf|text|hspace|operatorname)\{[^{}]*\}/g,';')
  .replace(/\\(?:left|right|displaystyle|,|:|!|;| )/g,'').replace(/\\(?:d|t)frac/g,'\\frac')
  .replace(/\\(?:quad|qquad|par\b|begin\{[^}]*\}|end\{[^}]*\})|\\\\|[;\n&]/g,';')
  .split(';')).flatMap(t=>t.includes('(')&&t.includes(',')?[t]:t.split(',')).map(s=>s.trim()).filter(Boolean);
}
function parse(raw,label){
 let s=raw.replace(/^(?:Sketch|Plot|Expand|Simplify|Solve|Factorise|Differentiate|Integrate|Find)\s+/i,'')
  .replace(/^[.:\s]+|[.:?,!]+$/g,'').replace(/−/g,'-').replace(/\{([xt])\}/g,'$1').replace(/\s/g,'')
  .replace(/^(?:y|[fgh]\(x\))=/,'').replace(/=$/,'');
 const variable=s.includes('x')?'x':s.includes('t')&&!/\\[a-z]*t/.test(s)?'t':null;
 if(!variable||s.length>175||/\\(?:begin|int|sum|text|line|draw)|[<>]/.test(s))return;
 const sides=s.replaceAll(variable,'x').split('=');
 if(sides.length>2||sides.some(z=>!z))return;
 // A second side is part of the problem, including when it is non-zero.
 const trees=sides.map(v=>curve(v.includes('x')?v:'('+v+')+0*x'));
 if(!trees.every(Boolean))return;
 const desc=s.replaceAll('^2','²').replaceAll('^3','³').replaceAll('\\times','×');
 if(sides.length===2&&sides[1]!=='0'){
  const [f,g]=trees;
  return {kind:'construction',label,desc,axes:true,bounds:[-9,9,-6,6],
   commands:['f(x)='+f.cmd,'g(x)='+g.cmd],params:[['Input '+variable,1,-9,9,.05]],
   features:['A=(@0,f(@0))','B=(@0,g(@0))'],readouts:[['Left','f(@0)'],['Right','g(@0)']],
   note:'Compare the two sides at the same input. Where do the graphs meet?'};
 }
 const src=sides[0],f=trees[0];
 if(src==='x'&&sides.length===1)return;
 try{
  const abc=polynomial(src);
  // Preserve holes and domain restrictions even when cancellation is possible.
  if(!/[\\/]|\\(?:frac|sqrt)/.test(src)&&(abc[0]||abc[1])&&abc.every(x=>Number.isFinite(x)&&Math.abs(x)<1e6)&&
   [-3,-1,0,.5,1,2,4].every(x=>Math.abs((abc[0]*x+abc[1])*x+abc[2]-f.at(x))<1e-8))
   return {label,abc,linear:!abc[0],v:variable,raw:src,desc,derived:true};
 }catch{}
 if(src==='x'||src.length===1)return;
 return {label,kind:'curve',source:src,desc,time:false};
}
export function algebraModels(text,label){
 const result=[];
 for(const part of mathsParts(text)){
  const model=parse(part,label);
  if(model&&!result.some(m=>m.desc===model.desc))result.push(model);
 }
 return result;
}
