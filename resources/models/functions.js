// Read only single-variable functions. Emit both the plot and the trace
// from the same expression tree. An unrecognised symbol rejects the whole line.
export function curve(raw,{degrees=false}={}){
 const text=raw.replace(/−/g,'-').replace(/\\(?:left|right|mathrm|displaystyle|,|!|;|:| )/g,'')
  .replace(/\\(?:times|cdot)/g,'*').replace(/\\(?:d|t)frac/g,'\\frac').replace(/\s/g,'')
  .replace(/^(?:[fgh]\(x\)|y)=/,'').replace(/[²³]/g,x=>x==='²'?'^2':'^3');
 if(!text.includes('x')||text.length>175||text.includes('='))return null;
 const tokens=text.replace(/\\(frac|sqrt)(?=[xet])/g,'\\$1 ').replace(/\\(sinh|cosh|tanh|sin|cos|tan|sec|cosec|cot|arcsin|arccos|arctan|ln|exp)(?=x)/g,'\\$1 ').match(/\\[a-zA-Z]+|\d+(?:\.\d+)?|[a-z]+|\S/g);
 let i=0;
 const record=(cmd,at)=>({cmd,at});
 const binary=(op,l,r,fn)=>record('('+l.cmd+op+r.cmd+')',x=>fn(l.at(x),r.at(x)));
 function fail(){throw Error('Unsupported function')}
 function arg(){
  if(/^\d{2,}$/.test(tokens[i])){const t=tokens[i];tokens[i]=t.slice(1);return record(t[0],()=>+t[0])}
  return atom()
 }
 function atom(){
  const t=tokens[i++];
  if(t==='('||t==='{'){
   const v=sum();if(tokens[i++]!==(t==='('?')':'}'))fail();return v
  }
  if(t==='x')return record('x',x=>x);
  if(t==='e')return record('exp(1)',()=>Math.E);
  if(t==='\\pi')return record('pi',()=>Math.PI);
  if(/^\d+(\.\d+)?$/.test(t)&&+t<1e6)return record(String(+t),()=>+t);
  if(t==='\\frac')return binary('/',arg(),arg(),(a,b)=>a/b);
  if(t==='\\sqrt'){const v=arg();return record('sqrt('+v.cmd+')',x=>Math.sqrt(v.at(x)))}
  if(/^\\?(sin|cos|tan|sec|cosec|cot|arcsin|arccos|arctan|ln|exp|sinh|cosh|tanh)$/.test(t)){
   const fn=t.replace('\\',''),op=fn==='ln'?Math.log:Math[fn];
   let p;if(tokens[i]==='^'){i++;p=arg()}
   if(p&&!/^[234]$/.test(p.cmd))fail();
   let v=power();
   while(tokens[i]==='x')v=binary('*',v,power(),(a,b)=>a*b);
   const inv={sec:'cos',cosec:'sin',cot:'tan'}[fn],arc=fn.startsWith('arc');
   const name=inv||(arc?fn.replace('arc','a'):fn);
   if(degrees&&!arc&&/^(sin|cos|tan)$/.test(name))v=binary('*',v,record('(pi/180)',()=>Math.PI/180),(a,b)=>a*b);
   const apply=inv||arc?Math[name]:op;
   let a=record(name+'('+v.cmd+')',x=>apply(v.at(x)));
   if(inv)a=binary('/',record('1',()=>1),a,(a,b)=>a/b);
   if(arc&&degrees)a=binary('*',a,record('(180/pi)',()=>180/Math.PI),(a,b)=>a*b);
   return p?binary('^',a,p,Math.pow):a;
  }
  fail()
 }
 function power(){
  const v=atom();
  if(tokens[i]!=='^')return v;
  i++;return binary('^',v,arg(),Math.pow)
 }
 function term(){
  let v=power();
  while(i<tokens.length&&!['+','-',')','}'].includes(tokens[i])){
   const op=tokens[i];if(op==='/'||op==='*')i++;
   v=op==='/'?binary('/',v,power(),(a,b)=>a/b):binary('*',v,power(),(a,b)=>a*b);
  }
  return v
 }
 function sum(){
  let v;
  do{
   const op=tokens[i];if(op==='+'||op==='-')i++;
   const r=term();
   if(!v&&op!=='-')v=r;
   else v=binary(op,v||record('0',()=>0),r,op==='-'?(a,b)=>a-b:(a,b)=>a+b);
  }while(['+','-'].includes(tokens[i]));
  return v
 }
 try{
  const tree=sum();
  if(i!==tokens.length||![-2,-1,0,1,2,3,5,10].some(x=>Number.isFinite(tree.at(x))))return null;
  return tree;
 }catch{return null}
}
