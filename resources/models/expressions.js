// Interpret complete mathematical clauses. Preserve grouping and the special
// two-token convention for a TeX fraction, including a one-digit numerator.
import {graph,arithmetic} from './worksheet-algebra.js';
import {mathsParts} from './source-algebra.js';
export function plain(raw){
 let s=raw.replace(/[−–]/g,'-').replace(/\\(?:left|right|displaystyle|,|!|;|:| )/g,'')
  .replace(/\\(?:cdot|times)/g,'*').replace(/\\div/g,'/').replace(/\\(?:d|t)frac/g,'\\frac')
  .replace(/\\leq?(?![A-Za-z])/g,'≤').replace(/\\geq?(?![A-Za-z])/g,'≥').replace(/\\equiv/g,'≡')
  .replace(/\\sqrt\[(\d+)\]\{([^{}]+)\}/g,'(($2)^(1/$1))')
  .replace(/\\sqrt([0-9A-Za-z])/g,'√($1)').replace(/\\sqrt/g,'√')
  .replace(/²/g,'^2').replace(/³/g,'^3').replace(/(?<=\d)(?=\\frac)/g,'+')
  .replace(/\s+/g,'').replace(/[.,;:=]+$/,'');
 for(let k=0;k<10;k++){
  const prev=s;
  s=s.replace(/\\frac(\{[^{}]*\}|[\da-zA-Z])(\{[^{}]*\}|[\da-zA-Z])/g,(_,a,b)=>'(('+a.replace(/[{}]/g,'')+')/('+b.replace(/[{}]/g,'')+'))')
     .replace(/(?<!\\frac)\{([^{}]*)\}(?!\{)/g,'($1)');
  if(prev===s)break;
 }
 return s;
}
function standard(s){
 const pattern=/(-?\d+(?:\.\d+)?)\*10\^\(?(-?\d+)\)?/g;
 const terms=[...s.matchAll(pattern)];
 const solo=/^-?\d+(?:\.\d+)?$/.test(s);
 if(!terms.length&&!solo)return;
 const values=solo?[[s,s,'0']]:terms;
 if(values.length>6||values.some(([,a,b])=>!+a||Math.abs(+b)>300))return;
 const params=[],commands=[],readouts=[];
 let floor=0,ceiling=0;
 const ticks=values.map(([,a,b])=>Math.floor(Math.log10(Math.abs(+a)))+(+b));
 for(const [i,[,a,b]] of values.entries()){
  const coeff=+a;
  const shift=Math.floor(Math.log10(Math.abs(coeff)));
  const low=Math.min(-2,shift-2),high=Math.max(2,shift+2);
  floor=Math.min(floor,shift-high-1);ceiling=Math.max(ceiling,shift-low+1);
  params.push(['Decimal shift '+(i+1),0,low,high,1]);
  const x='('+shift+'-@'+i+')';
  commands.push('P_'+i+'=('+x+','+(-i*1.5)+')','r'+i+'=Segment(('+low+','+(-i*1.5)+'),('+high+','+(-i*1.5)+'))');
  readouts.push(['Coefficient '+(i+1),coeff+'/10^@'+i],['Exponent '+(i+1),b+'+@'+i]);
 }
 const spread=Math.max(5,Math.max(...ticks)-Math.min(...ticks));
 return {kind:'construction',desc:'Standard form',params,commands,readouts,bounds:[Math.min(floor,-3),Math.max(ceiling,spread>10?5:3),-values.length*1.5,2],
  note:'Move a decimal point one place to the left and increase its exponent by one. Aim for a coefficient with absolute value from 1 up to, but excluding, 10.'};
}
export function expressionModels(text,label,topic=''){
 const out=[];
 const src=text.split('<svg')[0];
 const standardForm=/standard form/i.test(topic+' '+src);
 const reciprocal=/reciprocal of/i.test(topic+' '+src);
 const chunks=mathsParts(src);
 const given={};
 for(const m of chunks){
  const a=plain(m).match(/^([a-z])=(-?\d+(?:\.\d+)?)$/);
  if(a&&Math.abs(+a[2])<=10000)given[a[1]]=+a[2];
 }
 for(const raw of chunks){
  const part=plain(raw);
  if(/(?:d[xyzt]|[XYZA-Z]{2})\/d|^(?:dy|dx|dt|du|dz|dr|ds|dv)$|^(?:[a-zA-Z][<>≥≤]0|[a-zA-Z]=[a-zA-Z])$/.test(part)||!part||part.length>165||/[^0-9a-zA-Z√^*/().+×÷=<>≤≥≡-]/.test(part)||/[a-zA-Z]{3}|[A-Z]{2}|[fgh]\([^)]*\)=|^[a-zA-Z]$|[a-zA-Z]{2}\d/.test(part))continue;
  if(out.some(m=>m.clause===part))continue;
  const formula=reciprocal?'1/('+part+')':part;
  let model;
  if(standardForm)model=standard(formula);
  if(!model&&(/[a-zA-Z]/.test(formula))&&/[+\-√^*/=×÷≤≥<>≡]/.test(formula)){
   if(/^[a-zA-Z]=-?\d+(\.\d+)?$/.test(formula)&&chunks.length>1)continue;
   const expr=formula.replace(/^y=(?=.*x)/,'');
   model=graph(expr,given);
  }
  if(!model&&/[√^*/×÷]|[0-9)][+-]/.test(formula)&&!/[=<>≤≥]/.test(formula))model=arithmetic(formula);
  const product=formula.match(/^(\d+)\^(\d+)\*(\d+)\^(\d+)$/);
  if(!model&&product&&product[1]===product[3]){
   const [,a,b,,d]=product.map(Number);
   model={kind:'construction',desc:'Powers of '+a,params:[['Base',a,1,Math.max(a,12),1],['First index',b,0,20,1],['Second index',d,0,20,1]],
    axes:true,bounds:[-1,b+d+2,-4,4],commands:['A=(0,0)','B=(@1,0)','C=(@1+@2,0)','s=Segment(A,B)','t=Segment(B,C)'],readouts:[['Combined index','@1+@2'],['Value','@0^@1*@0^@2']],note:'Each step multiplies by one more copy of the base.'};
  }
  if(model)out.push({...model,label,clause:part});
 }
 return out.map((m,i)=>({...m,desc:m.desc+(out.length>1?' · '+(i+1):'')}));
}
