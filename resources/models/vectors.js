import {curve} from './functions.js';
const entry=(s,x)=>[s,x,Math.min(-10,2*x),Math.max(10,2*x),.1];
function arrows(label,rows){
 const d=rows[0].length;
 const targets=rows.filter(v=>v.length===d&&v.some(x=>x!==0));
 if(!targets.length)return;
 const size=Math.max(3,...targets.flat().map(Math.abs))*1.45;
 if(d===3)return {kind:'space',label,desc:'Components in space',labels:'OABCDEFGHI'.slice(0,targets.length+1),values:[0,0,0,...targets.flat()],vectors:true,connect:true};
 const commands=['O=(0,0)'],params=[],readouts=[];
 for(const [i,[x,y]]of targets.entries()){
  const n='ABCDEFGHI'[i];
  params.push(entry(n+' · horizontal',x),entry(n+' · vertical',y));
  commands.push(n+'=(@'+2*i+',@'+(2*i+1)+')','v'+i+'=Vector(O,'+n+')');
  readouts.push(['Length O'+n,'Distance(O,'+n+')']);
 }
 const features=[];
 if(targets.length===2){
  features.push('R=(@0+@2,@1+@3)','u=Vector(A,R)','w=Vector(B,R)','v=Vector(O,R)');
  readouts.push(['Scalar product','@0*@2+@1*@3']);
 }
 return {kind:'construction',label,desc:'Vector components',commands,params,features,readouts,axes:true,bounds:[-size,size,-size,size],
  note:'The arrows follow the order of the printed vectors. Change a component and compare the lengths and directions.'};
}
export function vectors(t,label,tuples=false){
 const src=t.replace(/\\(?:mathbf|boldsymbol|hat|bold|vec|,|;|!| )|\s/g,'').replace(/[{}]/g,'').replace(/−/g,'-');
 const rows=[];
 if(tuples){
  for(const match of src.matchAll(/\((-?[\d.]+),(-?[\d.]+)(?:,(-?[\d.]+))?\)/g)){
   const v=match.slice(1).filter(x=>x!=null).map(Number);
   if(v.every(Number.isFinite))rows.push(v);
  }
 }
 for(const z of t.matchAll(/\\begin\{[pb]matrix\}([^\{\}&]*)\\end\{[pb]matrix\}/g)){
  const parts=z[1].split('\\\\').map(r=>r.trim()).filter(Boolean);
  if(parts.length>=2&&parts.length<=3&&parts.every(s=>/^[+-]?\d+(\.\d+)?$/.test(s)))rows.push(parts.map(Number));
 }
 if(!rows.length&&/[jk]\b|[jk][})]|\\mathbf/.test(t)){
  const unit=x=>x==='-'?-1:x==='+'||x===''?1:+x;
  for(const m of src.matchAll(/(?<![a-zA-Z0-9.])([+-]?(?:\d+(?:\.\d+)?)?)i([+-](?:\d+(?:\.\d+)?)?)j(?:([+-](?:\d+(?:\.\d+)?)?)k)?(?![a-z])/g)){
   const v=m.slice(1).filter(s=>s!=null).map(unit);
   if(!rows.some(x=>x.join()===v.join()))rows.push(v);
  }
 }
 if(!rows.length||rows.some(v=>v.some(x=>Math.abs(x)>10000)))return [];
 const out=[];
 for(const d of [2,3]){
  const arr=rows.filter(r=>r.length===d);
  for(let i=0;i<arr.length;i+=8){
   const model=arrows(label,arr.slice(i,i+8));if(model)out.push(model);
  }
 }
 return out;
}
export function polar(t,label){
 const out=[];
 for(const m of t.matchAll(/\br\s*=\s*([^$\\,;.\n]+(?:\\(?:theta|pi|sin|cos|tan|cosec|cot|sec|left|right|sqrt|frac)[^$\\,;.\n]*)*|(?:\\(?:theta|pi|sin|cos|tan|cosec|cot|sec|left|right|sqrt|frac)[^$\\,;.\n]*)+)/g)){
  const src=m[1].trim().replace(/\\theta/g,'x').replace(/\\(?:left|right)/g,'').replace(/\s/g,'');
  if(src.includes("12345"))continue;
  const fn=src.replace(/\\[a-z]+|a/g,z=>z==='a'?'(12345)':z);
  if(!fn)continue;
  const parsed=curve(fn.includes('x')?fn:'('+fn+')+0*x');
  if(!parsed)continue;
  const expr=parsed.cmd.replaceAll('12345','@1').replace(/\bx\b/g,'t');
  const trial=expr.replace(/\bt\b/g,'@0');
  const params=[['Angle (rad)',0,0,2*Math.PI,.01]];
  if(expr.includes("@1"))params.push(['Trial a',1,.1,5,.1]);
  const sample=curve((fn.includes("x")?fn:"("+fn+")+0*x").replaceAll("12345","1"));
  if(!sample)continue;
  const r=Math.min(30,Math.max(2,...Array.from({length:100},(_,i)=>sample.at(i*Math.PI/50)).filter(v=>Number.isFinite(v)&&v>0&&v<100)))*1.2;
  const rho='If('+expr+'>=0,'+expr+')';
  out.push({kind:'construction',label,axes:true,params,bounds:[-r,r,-r,r],desc:'Polar curve · '+m[1].trim(),
   commands:['p=Curve(('+rho+')*cos(t),('+rho+')*sin(t),t,0,2*pi)','O=(0,0)','v=Ray(O,(cos(@0),sin(@0)))'],
   features:['P=If('+trial+'>=0,(('+trial+')*cos(@0),('+trial+')*sin(@0)))'],readouts:[['Radius',trial]],
   note:'Trace the radius as the ray turns. Only non-negative radii are plotted.'});
 }
 return out;
}
