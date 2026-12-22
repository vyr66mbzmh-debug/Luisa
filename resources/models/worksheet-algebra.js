// Parse only the small arithmetic language used in the pupil input table.
// Text, function names, commands and unexpected punctuation reject the row.
// Walk the same tree for viewport sampling and the GeoGebra expression.
export function parse(src){
 if(!src||src.length>180||/[^\dA-Za-z.π√+\-×÷*/^() ]|[A-Za-z]{4}|\d +\d|\) +\d|\d +\./.test(src))return;
 const tokens=src.replaceAll('×','*').replaceAll('÷','/').match(/\d+\.\d+|\d+|[^ ]/g)||[];
 const variables=new Set(),numbers=[];
 let i=0;
 const binary=(op,a,b)=>({
  expr:env=>'('+a.expr(env)+op+b.expr(env)+')',
  at:env=>({'+':(x,y)=>x+y,'-':(x,y)=>x-y,'*':(x,y)=>x*y,'/':(x,y)=>x/y,'^':Math.pow})[op](a.at(env),b.at(env))
 });
 function atom(){
  const t=tokens[i++];
  if(!t)throw Error();
  if(t==='('){
   const v=sum();
   if(tokens[i++]!==')')throw Error();
   return v;
  }
  if(t==='π')return {expr:()=> 'pi',at:()=>Math.PI};
  if(t==='√'){
   const v=atom();
   return {expr:e=>'sqrt('+v.expr(e)+')',at:e=>Math.sqrt(v.at(e))};
  }
  if(/^[a-zA-Z]$/.test(t)){
   variables.add(t);
   return {expr:e=>e[t],at:e=>e[t]};
  }
  if(/^\d/.test(t)){
   const n=+t;
   if(!Number.isFinite(n)||n>1e8)throw Error();
   const key='#'+numbers.length;
   numbers.push(n);
   return {expr:e=>e[key]??String(n),at:e=>e[key]??n};
  }
  throw Error();
 }
 function power(){
  if(tokens[i]==='-'){i++;const v=power();return {expr:e=>'(-'+v.expr(e)+')',at:e=>-v.at(e)}}
  if(tokens[i]==='+'){i++;return power()}
  let v=atom();
  if(tokens[i]==='^'){i++;v=binary('^',v,power())}
  return v;
 }
 function product(){
  let v=power();
  while(i<tokens.length&&!['+','-',')'].includes(tokens[i])){
   const op=tokens[i];
   if(op==='/'||op==='*')i++;
   v=binary(op==='/'?'/':'*',v,power());
  }
  return v;
 }
 function sum(){
  let v=product();
  while(tokens[i]==='+'||tokens[i]==='-')v=binary(tokens[i++],v,product());
  return v;
 }
 try{
  const tree=sum();
  if(i===tokens.length)return {...tree,numbers,variables:[...variables]};
 }catch{}
}

function axis(label,n){
 const step=Number.isInteger(n)&&Math.abs(n)>30?1:+('1e-'+Math.max(1,(String(n).split('.')[1]||'').length));
 return [label,n,Math.min(-10,2*n),Math.max(10,2*n),step];
}

export function graph(src,given={},options={}){
 if(src.split('=').length>2)return;
 const parts=src.split(/[=<>≤≥≡]/),trees=parts.map(parse);
 if(!trees.every(Boolean)||trees.length>3)return;
 const vars=[...new Set(trees.flatMap(t=>t.variables))];
 if(vars.length>5||!vars.length)return;
 const v=options.subject||(vars.includes('x')?'x':vars[0]);
 if(!vars.includes(v))return;
 const ordered=[v,...vars.filter(s=>s!==v)];
 const params=ordered.map((s,i)=>axis(s in given?s:'Trial '+s,given[s]??(i===0?1.5:i+1)));
 const start=params[0][1],names=Object.fromEntries(ordered.map((s,i)=>[s,i?'@'+i:'x']));
 const seed=Object.fromEntries(ordered.map((s,i)=>[s,params[i][1]]));
 const sample=x=>trees.map(tree=>tree.at({...seed,[v]:x}));
 const commands=trees.map((t,i)=>'fgh'[i]+'(x)='+t.expr(names));
 const readouts=trees.map((t,i)=>[trees.length===1?'Value':'Graph '+'fgh'[i],'fgh'[i]+'(@0)']);
 // The input is always defined, even when the curve has a pole.
 commands.push('P=(@0,0)','u: x=@0');
 let range=Math.max(6,Math.ceil(Math.abs(start)*1.25));
 if(trees.length===2){
  // Estimate a useful window, without displaying the coordinates of roots.
  const diff=x=>{const [a,b]=sample(x);return a-b};
  const c=diff(0),b=(diff(1)-diff(-1))/2,a=diff(1)-c-b;
  if([a,b,c].every(Number.isFinite)&&Math.abs(diff(3)-(9*a+3*b+c))<1e-7){
   const roots=Math.abs(a)<1e-8?[b?-c/b:0]:[-1,1].map(sign=>(-b+sign*Math.sqrt(Math.max(0,b*b-4*a*c)))/(2*a));
   range=Math.max(range,...roots.map(r=>Math.min(1000,Math.ceil(Math.abs(r)*1.3))));
  }
 }
 params[0][2]=Math.min(params[0][2],-range);
 params[0][3]=Math.max(params[0][3],range);
 const y=[0,...sample(start),...[-1,0,1,-.45*range,.45*range].flatMap(sample)].filter(y=>Number.isFinite(y)&&Math.abs(y)<5000);
 const bottom=Math.min(...y),top=Math.max(...y),pad=Math.max(2,(top-bottom)*.15);
 const desc=parts.length===1?'Trace the expression':/≤|≥|<|>/.test(src)?'Compare the inequalities':'Compare the two sides';
 const note='The horizontal axis represents '+v+'. Move the vertical line to compare values.'+(ordered.some(k=>!(k in given)&&k!==v)?' The other sliders are trial values for the remaining letters.':'');
 return {kind:'construction',axes:true,independentAxes:true,desc,note,params,commands,readouts,bounds:[-range,range,bottom-pad,top+pad]};
}

function system(src){
 // Separate two printed equations only at a provable line break between
 // complete terms. Never take a trailing x or y as an implicit factor.
 const both=src.replace(/ and /g,' | ').replace(/(\d|[xy]) (?=-?\d*\.?\d*[xy\d])/g,'$1 | ').split(/ \| /);
 if(both.length!==2)return;
 const commands=[];
 for(const side of both){
  const terms=side.split('=').map(parse);
  if(terms.length!==2||!terms.every(t=>t&&t.variables.every(s=>s==='x'||s==='y')))return;
  const env={x:'x',y:'y'};
  commands.push('uv'[commands.length]+': '+terms.map(t=>t.expr(env)).join('='));
 }
 return {kind:'construction',axes:true,desc:'Simultaneous equations',params:[['Trial x',1,-20,20,.1]],commands:[...commands,'P=(@0,0)','w: x=@0'],
  note:'Move the vertical line. Where do both equations hold for the same pair of coordinates?',bounds:[-15,15,-10,10]};
}

export function arithmetic(src){
 // A mixed number is the sum of its whole and fractional parts.
 const clean=src.replace(/(\d+) +\((\d+\/\d+)\)/g,'($1+$2)').replace(/ of /g,'*').split(' = ')[0];
 const tree=parse(clean);
 if(!tree||tree.variables.length||!tree.numbers.length)return;
 const env={},params=[];

 for(const [j,n]of tree.numbers.entries()){
  if(j===6)break;
  const step=+('1e-'+(String(n).split('.')[1]||'').length);
  const min=n>0?step:0,max=Math.max(10,2*n);
  params.push(['Number '+(j+1),n,min,max,step]);env['#'+j]='@'+j;
 }
 const result=tree.at({});
 if(!Number.isFinite(result)||Math.abs(result)>1e6)return;
 // Re-evaluate the complete expression as the first operand varies.
 // The marker on the x-axis is the input. Reveal adds its output.
 const x=tree.numbers[0],scale=Math.max(1,x,Math.abs(result));
 const commands=['f(x)='+tree.expr({...env,'#0':'x'}),'P=(@0,0)','u: x=@0'];
 const readouts=[['Expression',tree.expr(env)]];
 const desired=src.match(/ = (-?\d+)$/);
 if(desired){
  const target=+desired[1];
  commands.push('v: y='+target);
  readouts.push(['Printed target',String(target)]);
 }
 const r=Math.max(scale,Math.abs(+(desired?.[1]||0)));
 return {kind:'construction',axes:true,independentAxes:true,desc:'Explore the calculation',params,commands,readouts,bounds:[-Math.max(1,x)*.25,Math.max(x*1.75,2),-r*1.2,r*1.2],
  note:'The horizontal input replaces the first number in '+src.split(' = ')[0]+'. The graph tracks the result.'+(desired?' Compare it with the target line.':'')};
}

function fractions(src){
 const matches=[...src.matchAll(/(?:(\d+) )?\((\d+)\/(\d+)\)/g)];
 if(!matches.length||matches.length>5)return;
 if(/[%]|\d\.\d/.test(src))return;
 const params=[],commands=[],readouts=[];
 let max=1;
 for(const [i,[,whole,a,b]]of matches.entries()){
  if(!+b)return;
  const n=+a,d=+b,w=Number(whole||0);
  max=Math.max(max,w+n/d);
  const j=params.length;
  const num='@'+j,den='@'+(j+1);
  params.push(['Numerator '+(i+1),n,0,Math.max(n*2,d,10),1],['Denominator '+(i+1),d,1,Math.max(d*2,10),1]);
  const x=w+'+'+num+'/'+den;
  commands.push('P_'+(i+1)+'=('+x+','+(matches.length-i)+')');
  readouts.push(['Fraction '+(i+1),x]);
 }
 commands.push('s: x=1');
 return {kind:'construction',axes:true,desc:'Compare fractions',params,commands,readouts,bounds:[-.5,max*1.2+.5,-.5,matches.length+1],
  note:'Each row represents a printed fraction, in order. Compare its position with the line through one whole.'};
}

function composition(src){
 const [request,defs]=src.split(' ; ');
 const call=request.match(/^([fgh]{2,3})\((.+)\)$/),arg=call&&parse(call[2]);
 if(!arg||arg.variables.length||!defs)return;
 const commands=[],readouts=[];
 for(const part of defs.split(', ')){
  const [,fn,expression]=part.match(/^([fgh])\(x\)=(.+)$/)||[];
  const tree=parse(expression);
  if(!tree||tree.variables.join('')!=='x')return;
  commands.push(fn+'(x)='+tree.expr({x:'x'}));
 }
 let value='@0';
 for(const fn of [...call[1]].reverse()){
  value=fn+'('+value+')';readouts.push([fn+' output',value]);
 }
 commands.push('P=(@0,0)','u: x=@0');
 const start=arg.at({}),r=Math.max(10,Math.abs(start)+3);
 const param=axis('Input',start);param[4]=.05;param[2]=start-20;param[3]=start+20;
 return {kind:'construction',desc:'Composite functions',axes:true,params:[param],commands,readouts,bounds:[-r,r,-r,r],
  note:'Evaluate '+call[1]+' from right to left. The output of each function is the input to the next.'};
}
function nth(src){
 const tree=parse(src);
 if(!tree||tree.variables.join('')!=='n')return;
 const values=Array.from({length:8},(_,j)=>tree.at({n:j+1})).filter(Number.isFinite);
 if(!values.length)return;
 const commands=['f(x)='+tree.expr({n:'x'}),'u: x=@0'];
 const hi=Math.max(1,...values),lo=Math.min(0,...values);
 return {kind:'construction',desc:'Explore the nth term',params:[['Term number',2,1,20,1]],axes:true,bounds:[-1,10,lo-2,hi+2],
  commands,readouts:[['Term value','f(@0)']],note:'Only positive integer inputs are term numbers. Follow the vertical line through the graph.'};
}

function inequalities(src){
 const commands=['P=(@0,@1)'];
 const clauses=src.split(/, | and /);
 for(const clause of clauses){
  const sides=clause.split(/[<>≤≥]/).map(parse);
  if(sides.length<2||!sides.every(t=>t&&t.variables.every(v=>v==='x'||v==='y')))return;
  for(let j=1;j<sides.length;j++){
   const env={x:'x',y:'y'};
   commands.push('uvwkl'[commands.length-1]+': '+sides[j-1].expr(env)+'='+sides[j].expr(env));
  }
 }
 return {kind:'construction',desc:'Test the boundaries',params:[axis('Trial x',1),axis('Trial y',1)],commands,axes:true,bounds:[-8,8,-6,6],
  note:'Move P to each side of the boundary lines. Check the coordinates in every printed inequality. Does the region include its edge?'};
}

function restricted(src){
 const m=src.match(/^f\(x\) = (.+) for x ([≥≤]) (-?[\d.]+)$/);
 if(!m)return;
 const tree=parse(m[1]);if(!tree||tree.variables.join('')!=='x')return;
 const a=+m[3],pos=m[2]==='≥',x=pos?a+1:a-1;
 const params=[['x',x,pos?a:a-10,pos?a+10:a,.1]];
 const r=Math.max(8,Math.abs(a)+4,Math.abs(tree.at({x}))+3);
 return {kind:'construction',desc:'Restricted domain',params,axes:true,bounds:[-r,r,-r,r],
  commands:['f(x)=If(x'+(pos?'>=':'<=')+'('+a+'),'+tree.expr({x:'x'})+')','P=(@0,f(@0))','u: y=x'],
  features:['Q=(f(@0),@0)'],readouts:[['Output','f(@0)']],note:'Trace the permitted branch of the curve and predict the reflection of P in the line y = x.'};
}

export function worksheetAlgebra(id,idx,src){
 if(!src)return;
 if(['2.3.39','2.3.40'].includes(id))return inequalities(src);
 if(['1.6.22','1.6.23','2.11.05'].includes(id)||id==='1.1.04'&&idx>=14||id==='1.8.10'&&src.includes('='))return graph(src);
 if(id==='2.8.14')return composition(src);
 if(id==='2.8.23')return restricted(src);
 if(['2.7.06','2.7.09','7.3.08'].includes(id))return nth(src);
 if(/^2\.5\./.test(id))return system(src);
 if(/^2\.10\./.test(id)&&src.includes(' and ')&&src.split('=').length===3){
  const m=system(src);
  if(m){m.desc='Compare the lines';m.note='Change x. Compare the two heights and the gap between the lines.'}
  return m;
 }
 if(/^1\.(?:1|2|8|9|10|11)\./.test(id)){
  if(['1.1.03','1.2.12','1.2.16'].includes(id))return fractions(src);
  if(id==='1.1.21'&&idx<12)return fractions(src);
  if(['1.1.04','1.2.02','1.2.05','1.11.06','1.9.10','1.1.06','1.1.14','1.1.16','1.1.21','1.1.22','1.2.04','1.8.10','1.8.11','1.8.12','1.8.13','1.8.18','1.10.04','1.10.09','1.10.11','1.11.01','1.11.04'].includes(id))return arithmetic(src);
 }
 if(['2.1.17','2.1.21','2.1.22'].includes(id)){
  const [expression,assignments]=src.split(' ; ');
  if(!assignments)return;
  const given=Object.fromEntries([...assignments.matchAll(/([a-zA-Z])\s*=\s*(-?\d+(?:\.\d+)?)/g)].map(([,k,n])=>[k,+n]));
  return graph(expression.split('=').at(-1).replace(/^Find /,'').trim(),given);
 }
 if(id==='2.1.20'){
  const m=src.match(/Given that (.*?) and ([a-z]) = (-?[\d.]+),/);
  if(m)return graph(m[1],{[m[2]]:+m[3]},{subject:m[2]});
 }
 if(/^2\.1\.(25|26|27|29|30|32|34)$/.test(id)){
  const subject=src.match(/ \(([a-zA-Z])\)$/)?.[1]||'x';
  return graph(src.replace(/ \([a-zA-Z]\)$/,''),{},{subject});
 }
 if(/^2\.(1\.(01|02|04|11|13|35)|2\.\d+|3\.(?!39|40)\d+|4\.\d+|6\.\d+)$/.test(id)){
  if(id==='2.4.15'&&!src.includes('='))return;
  return graph(src);
 }
 if(['2.12.01','2.12.02','7.4.01'].includes(id)){
  if(!/^y\s*=/.test(src))return;
  const m=graph(src.split('=')[1]);
  if(m){
   m.desc='Curve and tangent';m.note='Move the input along the curve, then reveal the tangent at that point.';
   m.features=['T=(@0,f(@0))','v=Tangent(T,f)'];
  }
  return m;
 }
 if(id==='2.8.22'&&/^f\(x\) = /.test(src)){
  const m=graph(src.split('=')[1]);
  if(m){
   m.commands.push('v: y=x');m.features=['T=(@0,f(@0))','Q=(f(@0),@0)'];
   m.desc='Function and inverse';m.note='Compare the curve with the line y = x. Predict where the selected point will be reflected.';
  }
  return m;
 }
 if(id==='7.3.22'&&idx<6)return graph(src);

}
