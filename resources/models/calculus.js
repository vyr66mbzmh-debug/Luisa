import {curve} from './functions.js';
import {mathsParts} from './source-algebra.js';
function at(s){
 if(!s||s.length>30||/x/.test(s))return;
 const t=curve('('+s+')+0*x');
 if(t&&Number.isFinite(t.at(0)))return t.at(0);
}
function argument(src){
 if(!src.startsWith('{'))return [src[0],src.slice(1)];
 let depth=1;
 for(let i=1;i<src.length;i++){
  if(src[i]==='{')depth++;
  if(src[i]==='}'&&--depth===0)return [src.slice(1,i),src.slice(i+1)];
 }
 return ['',src];
}
function area(s,label){
 const start=s.indexOf('\\int');
 if(start<0)return;
 let raw=s.slice(start+4).replace(/\\(?:left|right|,|;|:|!| )|\s/g,'').replace(/\\mathrm\{d\}/g,'d');
 let lo,hi;
 for(let j=0;j<2&&/[_^]/.test(raw[0]);j++){
  const sign=raw[0],[v,rest]=argument(raw.slice(1));raw=rest;
  if(sign==='_')lo=at(v);else hi=at(v);
 }
 const pair=raw.match(/^(.+?)d([xtuy])(?:[=,.;:]|$)/);
 if(!pair)return;
 const variable=pair[2],body=pair[1].replace(/\\[A-Za-z]+|[xtuy]/g,t=>t===variable?'x':t);
 const tree=curve(body);
 if(!tree)return;
 const fixed=lo!=null&&hi!=null;
 if(!fixed&&/\\int\s*[_^]/.test(s))return;
 const a=fixed?lo:1,b=fixed?hi:2;
 if(Math.abs(b-a)<1e-8||Math.max(Math.abs(a),Math.abs(b))>1e5)return;
 const w=Math.max(2,Math.abs(b-a)),left=Math.min(a,b)-w*.4,right=Math.max(a,b)+w*.4;
 const samples=Array.from({length:19},(_,i)=>tree.at(a+(b-a)*i/18)).filter(y=>Number.isFinite(y)&&Math.abs(y)<1e5);
 if(!samples.length)return;
 const ymin=Math.min(0,...samples),ymax=Math.max(0,...samples),pad=Math.max(1,(ymax-ymin)*.2);
 const desc=(fixed?'Signed area':'Explore an antiderivative')+' · '+pair[1];
 return {kind:'construction',label,desc,axes:true,independentAxes:true,bounds:[left,right,ymin-pad,ymax+pad],
  params:[[(fixed?'':'Trial ')+'lower bound',a,left,right,.01],[(fixed?'':'Trial ')+'upper bound',b,left,right,.01]],
  commands:['f(x)='+tree.cmd,'u: x=@0','v: x=@1'],features:['s=Integral(f,@0,@1)'],
  readouts:[['Signed area','s']],note:'The horizontal variable is '+variable+'. Move a boundary and compare the signed areas above and below the axis. Check for discontinuities first.'};
}
function sum(s,label){
 const pos=s.indexOf('\\sum');
 if(pos<0)return;
 const src=s.slice(pos+4).replace(/\\(?:left|right|,|;|:|!| )|\s/g,'');
 const m=src.match(/^_\{([rkinj])=(-?\d+)\}\^(?:\{(\d+|n)\}|(n|\d))(.+?)(?:=|[.,;:]?$)/);
 if(!m)return;
 const initial=Number(m[2]),bound=m[3]||m[4],limit=bound==='n'?Math.max(5,initial+4):+bound;
 if(limit<initial||limit-initial>500)return;
 const expr=m[5].replace(/\\[a-z]+|[rkinj]/g,t=>t===m[1]?'x':t),tree=curve(expr);
 if(!tree)return;
 const terms=Array.from({length:limit-initial+1},(_,i)=>tree.at(initial+i));
 if(terms.some(x=>!Number.isFinite(x)||Math.abs(x)>1e9))return;
 const low=Math.min(0,...terms),top=Math.max(0,...terms),pad=Math.max(1,(top-low)*.15);
 return {kind:'construction',label,desc:'Terms of the sum · '+m[5],axes:true,independentAxes:true,
  params:[[bound==='n'?'Trial n':'Upper limit',limit,initial,Math.max(limit+5,initial+20),1]],
  bounds:[initial-1,limit+2,low-pad,top+pad],
  commands:['f(x)='+tree.cmd,'p=Sequence((j,f(j)),j,'+initial+',@0)'],
  readouts:[['Sum','Sum(Sequence(f(j),j,'+initial+',@0))']],note:'Each point is a term of the given sum. Follow the integer inputs from '+initial+' to the upper limit.'};
}
export function calculus(source,label){
 const out=[];
 for(const s of mathsParts(source)){
  const m=area(s,label)||sum(s,label);
  if(m)out.push(m);
 }
 return out;
}
