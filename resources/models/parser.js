// Parse the source maths, never execute copied text or forward arbitrary code.
const clean=x=>String(x).replace(/−/g,'-').replace(/²/g,'^2').replace(/\\(?:left|right|mathrm|mathbf|displaystyle|Big|big|,|!|;|:| )/g,'').replace(/\\times|\\cdot/g,'*').replace(/\\(?:tfrac|frac)\s*(?:\{(-?[\d.]+)\}|(\d))\s*(?:\{([\d.]+)\}|(\d))/g,(_,a,b,c,d)=>'('+(a||b)+'/'+(c||d)+')').replace(/[{}$\s&]/g,'').replace(/\[/g,'(').replace(/\]/g,')');
const round=n=>Number(n.toPrecision(11));
function polynomial(src,v='x',params={}){
 const s=clean(src).replace(/^(?:[fgh]\(x\)|y|g|r)=/,'').replace(/=$/,'');
 if(!s.includes(v)||s.length>140)throw Error('No recognised variable');
 let j=0;
 const add=(a,b,m=1)=>a.map((x,i)=>x+m*b[i]);
 function mul(a,b){
  if(a[2]*b[2]||a[1]*b[2]+a[2]*b[1])throw Error('Degree above two');
  return [a[0]*b[0],a[1]*b[0]+a[0]*b[1],a[2]*b[0]+a[1]*b[1]+a[0]*b[2]];
 }
 function primary(){
  let r,c=s[j++];
  if(c==='('){r=sum();if(s[j++]!==')')throw Error('Missing bracket')}
  else if(c===v)r=[0,1,0];
  else if(Object.hasOwn(params,c))r=[params[c],0,0];
  else{let n=s.slice(j-1).match(/^\d+(?:\.\d+)?/);if(!n)throw Error('Unrecognised term');j+=n[0].length-1;r=[+n[0],0,0]}
  if(s.slice(j,j+2)==='^2'){j+=2;r=mul(r,r)}
  return r;
 }
 function term(){
  let a=primary();
  while(j<s.length&&!'=+-)'.includes(s[j])){
   const op=s[j];if('*/'.includes(op))j++;
   const b=primary();
   if(op==='/'){if(b[1]||b[2]||!b[0])throw Error('Division');a=a.map(z=>z/b[0])}
   else a=mul(a,b);
  }return a;
 }
 function sum(){
  let a=[0,0,0];do{const m=s[j]==='-'?-1:1;if('+-'.includes(s[j]))j++;a=add(a,term(),m)}while(['+','-'].includes(s[j]));return a
 }
 let a=sum();
 if(s[j]==='='){j++;a=add(a,sum(),-1)}
 if(j!==s.length||!a.every(Number.isFinite))throw Error('Unsupported expression');
 return a.reverse().map(round);
}
function analyse(d){
 const out=[];
 function put(raw,label,route='Slide text',v='x',options={}){
  try{
   const abc=Array.isArray(raw)?raw:polynomial(raw,v,options.params);
   if(!abc.every(Number.isFinite)||(!abc[0]&&!options.linear))return false;
   if(out.some(q=>String(q.abc)===String(abc)&&q.label===label))return true;
   out.push({abc,label,route,v,raw:typeof raw==='string'?clean(raw):'',...options});return true;
  }catch{return false}
 }
 function offer(raw,label,route='Slide text'){
  const x=clean(raw);
  const v=x.includes('w')?'w':x.includes('x')?'x':x.includes('f')?'f':x.includes('n')?'n':'x';
  if(!x.includes('^2')&&!(x.match(/\(/g)?.length>1))return;
  if(put(raw,label,route,v))return;
  if(x.split('=').length===2&&x.split('=').every(e=>e.includes('^2'))){
   try{if(String(polynomial(x,v))==='0,0,0'&&put(x.split('=')[0],label,route,v))return}catch{}
  }
  let letters=[...new Set(x.replace(/^(?:[fgh]\(x\)|y)=/,'').replaceAll(v,'').match(/[a-z]/g))];
  if(letters.length===1&&'kspct'.includes(letters[0])){
   const z=letters[0];put(x,label,'Parameter',v,{params:{[z]:1},parameter:z});
  }
 }
 function target(t){
  const label=(t.colour?t.colour+' ':'')+t.label;
  const q=t.work.filter(x=>typeof x==='string'&&!x.includes('<svg'));
  const points=q.map(x=>x.match(/^\$x=(-?\d+)\\colon.*?=(-?\d+(?:\.\d+)?)\$$/)).filter(Boolean).map(m=>[+m[1],+m[2]]);
  const opts={idx:t.idx};
  const constants={};
  for(const w of q)for(const m of w.matchAll(/(?:^|[\s$,])([ab])=(-?\d+)(?=[,$])/g))constants[m[1]]=Number(m[2]);
  if(q[0]?.startsWith('$y=')&&Object.keys(constants).length&&put(q[0],label,'Worksheet substitution','x',{...opts,params:constants}))return true;
  if(points.length>=4){
   const [[u,z],[v,y],[w,h]]=points;
   const a=((h-y)/(w-v)-(y-z)/(v-u))/(w-u),b=(y-z)/(v-u)-a*(v+u),c=z-a*u*u-b*u;
   if(points.every(([x,r])=>Math.abs(a*x*x+b*x+c-r)<1e-6))return put([a,b,c],label,'Table of values','x',{...opts,points});
  }
  for(const work of q){
   const m=work.replace(/[\s\\$]/g,'').match(/^a=(-?\d+),b=(-?\d+),c=(-?\d+)$/);
   if(m)return put(m.slice(1).map(Number),label,'Worksheet coefficients','x',opts)
  }
  // Prefer a complete factorisation or an exact completed square to a partially expanded line.
  const candidates=q.map(x=>x.split(/\\(?:quad|text|Rightarrow|approx)/)[0].replace(/^\$y=/,'').replace(/\$+$/,''));
  for(const x of [...candidates].reverse()){
   if(!x.includes('x')||x.includes('sqrt')||x.split('=').length>2)continue;
   if(put(x,label,'Worksheet working','x',opts))return true;
  }
  return false;
 }
 if(d.ig){
  const {s,targets}=d.ig,p=s.p;
  if(s.original){
   for(const t of targets)target(t)
  }else if(s.d){
   const z=s.d;
   const inputs=[z.lead.includes('leading term')?'':z.lead,z.ask,...(z.headers||[]).slice(2),...(z.rows||[]).map(r=>r[0])];
   for(const text of inputs)for(const m of (text||'').matchAll(/\$([^$]+)\$/g))offer(m[1],'Explore');
  }else if(p.theory){
   for(const k of ['i','we'])for(const m of p[k][0].split('<svg')[0].matchAll(/\$([^$]+)\$/g))offer(m[1],k==='i'?'I do':'We do')
  }else if(s.ids){
   for(const i of s.ids)for(const m of p.qs[i][0].matchAll(/\$([^$]+)\$/g))offer(m[1],'Question '+(p.start+i+1))
  }
 }else{
  const {slide}=d;
  const media=slide.shapes.find(x=>x.media?.type==='geogebra')?.media;
  if(media)return {media,out};
  const prompt=slide.shapes.filter(s=>!s.answerFor).map(s=>s.transcription?.tex||'');
  const work=slide.shapes.filter(s=>s.answerFor).map(s=>s.transcription?.tex||'');
  function scan(text,route){
   const x=text.replace(/\\(?:textbf|text|hspace)\{[^{}]*\}/g,'|').replace(/\\(?:qquad|quad|par|begin\{aligned\}|end\{aligned\}|Rightarrow|longrightarrow)|\\[()[\]]|\\\\|\$|[\n,;:]/g,'|').replace(/(?<!\d)\.|\.(?!\d)/g,'|');
   for(let bit of x.split('|')){
    bit=bit.trim().replace(/^(?:Solve|Expand|Express|Factorise|Find|Write)\s+/i,'');
    if(!bit||bit.includes('sqrt')||bit.includes('^4'))continue;
    if(bit.includes('=')&&bit.split('=').length===2&&/=[{(]+\s*\(?x\+a/.test(bit))bit=bit.split('=')[0];
    offer(bit,'Graph',route);
   }
  }
  for(const q of prompt)scan(q,'Slide text');
  // Teacher-selected illustrations are explicit and separate from automatic matches.
  const example=(raw,label,options={})=>put(raw,label,'Teaching example',options.v||'x',options);
  const n=Number(slide.sourceSlide);
  if(n===6)example('x^2-6x+8','Substitution',{axis:'y',domain:[0,6],note:'Let y = √x. Square each non-negative root to recover x.'});
  if(n===8)example('x^2+x(x+3)=44','Area',{domain:[0,6],note:'Only a positive length fits the diagram.'});
  if(n===34)example('3(x-5)^2-3','Minimum at (5, −3)',{note:'Use the point (4, 0) to fix the scale of the parabola.'});
  if(n===25)example('x^2-28x+27','Exponential substitution',{axis:'u',domain:[0,30],note:'Let u = 3ˣ. Where does the quadratic meet the axis for positive u?'});
  if(n===3&&out.length)out.length=0;
  if(n===3)example('n(17-n)/2','Sports points',{v:'n',domain:[1,8],discrete:true});
  if(n===10)example('2x^2+6x-1','Part (i) · substitution',{note:'Use the horizontal axis for y = √x. Only y ≥ 0 is allowed. Square the positive root to recover x.',axis:'y',domain:[0,2]});
  if(n===45)for(const r of [4,-4])example('2+x-x^2='+r,'MAT 2006 · '+r,{note:'If (2 + x − x²)² = 16, the inner expression equals 4 or −4. Compare the two cases.'});
  if([1,2,18,36,37].includes(n)){
   for(const c of [-4,0,4])example('x^2'+(c>=0?'+':'')+c,c===0?'Touch':c<0?'Cross':'Miss',{note:'Explore the family y = ax² + bx + c. Compare the sign of the discriminant with the number of crossings.'});
  }
  if(n===50)return {out:[{route:'Teaching example',special:'series',label:'Partial sums',note:'This example uses s = 2. Increase the number of terms. How close does the sum get to π²/6?'}]};
  if(!out.length&&/equation of this quadratic|these sketches|doubles its input|football stadium/i.test(prompt.join(' '))){
   for(const line of work){const w=line.replaceAll('\\end{aligned}','');
    for(const m of w.matchAll(/(?:^|\\\[|\\\\|=)(?:y&?|r|f\(x\))?=?(.*?)(?=\\\]|\\\\|\\quad|$)/g)){
     const e=m[1].split('=').at(-1);
     if(put(e,'Graph','Worked example','x',{linear:/doubles its input/.test(prompt.join(' '))}))continue;
     if(e.includes('p-20'))put(e,'Revenue','Worked example','p',{domain:[15,40]});
    }
   }
  }
 }
 if(!d.ig){
  const n=Number(d.slide.sourceSlide);
  for(const q of out){
   if(n===4){q.domain=[6,13];q.discrete=true;q.note='Only a whole number of at least six sweets is possible.'}
   if(n===34&&q.route==='Slide text'){q.family=out.filter(z=>z.route==='Slide text'&&z!==q).map(z=>z.abc);q.note='The teal graph is selected. The other two parabolas stay fixed. How many regions can you see?'}
   if(n===21){q.compare='x+5';q.note='Compare the teal curve f with the blue line g(x) = x + 5. Where do they meet?'}
   if(n===47){q.level=32.5;q.domain=[.00001,125];q.note='Speed in mph along the horizontal axis. The model applies for positive speeds only.'}
   if(n===48){q.from=20;q.domain=[0,560];q.note='Fertiliser in kg per hectare against yield in tonnes per hectare.'}
   if(n===49){q.capacity=true;q.note='The quadratic applies once demand fits the 25,000 seats. Below £15 the stadium sells out and revenue is 25,000 times the ticket price.';}
  }
 }
 return {out};
}
const emerald='#087c7c',wine='#bd3959',amber='#b36d0b',ink='#214769';
const fmt=(x,d=5)=>Math.abs(x)>0&&Math.abs(x)<1e-6?x.toExponential(2):String(+x.toFixed(d)).replace('-','−');
function expression([a,b,c],x='x'){
 let text='';
 for(const [v,s] of [[a,x+'²'],[b,x],[c,'']]){
  if(!v)continue;
  text+=v<0?(text?' − ':'−'):text?' + ':'';
  if(!s||Math.abs(v)!==1)text+=fmt(Math.abs(v),8);
  text+=s;
 }
 return text||'0';
}

export {analyse,clean,polynomial,expression,fmt,round,ink,emerald,wine,amber};
