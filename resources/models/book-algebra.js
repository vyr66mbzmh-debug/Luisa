import {expressions} from './book-expressions.js';
import {model} from './book-geometry.js';

const text=s=>s.replace(/\^\(([-0-9a-zA-Z]+)\)/g,'^$1').replaceAll('sqrt','√').replaceAll('*',' × ').replaceAll('-','−');
const letters=s=>[...new Set(s.replaceAll('sqrt','').match(/[a-zA-Z]/g)||[])];
function expression(s,id){
 const given=s.match(/^([a-zA-Z])=(.*)$/);
 // A definition such as G = c² − 4c supplies the output name, whereas
 // p = (3p − 5)/10 is an equation in p and needs both sides.
 const defined=given&&!letters(given[2]).includes(given[1]);
 const rule=defined?given[2]:s,vars=letters(rule),parts=rule.split(/[=<>≤≥]/);
 const title=text(s);
 if(!vars.length){
  const commands=['reference=Segment((-5,0),(5,0))','A=(@0/20,0)'];
  const features=parts.map((p,i)=>'P_'+i+'=(5*('+p+')/(1+abs('+p+')),'+(i+1)+')');
  commands[1]='A=(5*@0/(1+abs(@0)),0)';
  return {...model(title,[['Estimate',0,-100,100,.05]],[-6,6,-2,5],commands,features,
   'Choose an estimate before revealing the value. The scale compresses large magnitudes.'),
   readouts:parts.map((p,i)=>['Value '+(i+1),p])};
 }
 const selected=vars.includes('x')?'x':vars[0];
 const known=({ 'G=c^(2)-4*c':-5,'w=5*y^(2)-y^(3)':-2 })[s];
 const params=[['Input '+selected,known??({'B01-3-19':5,'B02-2-54':2,'B02-2-57':2,'B02-2-59':2}[id]??1),-15,15,.05]];
 if(s==='P=((1)/(2))*a*b^(2)+c'&&selected==='b')params[0][2]=.05;
 if(id==='B05-1-58'||id==='B12-3-43')params[0]=['Integer n',1,-8,8,1];
 const substitutions={[selected]:'x'};
 for(const variable of vars){
  if(variable===selected)continue;
  substitutions[variable]='@'+params.length;
  params.push(['Trial '+variable,1,-10,10,.1]);
 }
 // Only the generated numeric expressions above enter the construction.
 // Unknown letters are numeric trial inputs, never GeoGebra object names.
 const curves=parts.map(p=>p.replace(/sqrt|[a-zA-Z]/g,v=>v==='sqrt'?v:substitutions[v]));
 const commands=curves.map((v,i)=>'fgh'[i]+'(x)='+v);
 commands.push('cursor=Line((@0,0),(@0,1))');
 const features=curves.map((_,i)=>'P_'+i+'=(@0,'+'fgh'[i]+'(@0))');
 const note=(vars.length===1?'':'The remaining letters are trial values. ')+
  'Read the horizontal coordinate as '+selected+'. '+(parts.length>1?'Compare the heights at the same input.':'Check the result at different inputs.');
 return {...model(title,params,[-15,15,-16,16],commands,features,note,true),
  readouts:curves.map((_,i)=>[defined?given[1]:parts.length===1?'Value':'Expression '+(i+1),'fgh'[i]+'(@0)'])};
}
function factors(n){
 const lists={
  1:[28,105],2:[20,30,45],3:[140,245],4:[96,120],11:[200,420]
 }[n];
 const factored={
  4:[[3,0,1,2,1],[4,0,0,1,1],[0,1,2]],
  5:[[0,2,4,1],[0,4,3,1,1]],6:[[0,4,3],[0,3,2,0,1]],
  7:[[0,5,1,3],[3,1,0,4]],8:[[3,2,2,0,1],[4,1,4,0,0,1]],
  9:[[8,5,0,0,4],[6,1,0,0,8]],10:[[1,43],[4,37]],
  11:[[3,1,1,2],[1,2,0,1],[0,1,2,0,1]],12:[[5,0,1,2],[3,0,3,4]],
  18:[[0,3,2,1],[0,2,1,2]]
 }[n];
 const out=[];
 function compare(nums){
  const params=[['Trial divisor',1,1,Math.max(...nums),1]];
  const cmds=nums.map((v,i)=>'s'+i+'=Segment((0,'+i+'),(10*('+v+'/@0-floor('+v+'/@0)),'+i+'))');
  const feats=nums.map((v,i)=>'P_'+i+'=(10*('+v+'/@0-floor('+v+'/@0)),'+i+')');
  return {...model('Common factors · '+nums.join(', '),params,[-1,11,-1,5],cmds,feats,
   'Each length records the fractional part after division. A zero length means an exact division.'),
   readouts:nums.map(v=>[String(v)+' remainder',v+'-@0*floor('+v+'/@0)'])};
 }
 function multiples(nums){
  const params=nums.map(v=>['Multiple of '+v,1,1,24,1]),max=24*Math.max(...nums);
  const cmds=nums.map((v,i)=>'P_'+i+'=(10*'+v+'*@'+i+'/'+max+','+i+')');
  return {...model('Common multiples',params,[-1,11,-2,5],cmds,[],
   'Vary the multipliers to align the points vertically.'),readouts:nums.map((v,i)=>['Multiple of '+v,v+'*@'+i])};
 }
 if(lists)out.push(n<=2?multiples(lists):compare(lists));
 if(n===3)out.push(multiples([50,80]));
 if(factored){
  const primes=[2,3,5,7,11,13],rows=factored,count=Math.max(...rows.map(r=>r.length));
  const max=Math.max(...rows.flat()),commands=[];
  for(let j=0;j<count;j++){
   commands.push('prime'+j+'=Text("'+primes[j]+'",('+(2*j+.2)+',-0.6))');
   for(const [k,r] of rows.entries()){
    const h=r[j]||0,x=2*j+k*.35;
    if(h)commands.push('power'+j+'p'+k+'=Segment(('+x+',0),('+x+','+6*h/max+'))');
   }
  }
  commands.push('guide=Segment((-1,6*@0/'+max+'),(12,6*@0/'+max+'))');
  out.push(model('Prime exponents',[['Compare exponent',1,0,max,1]],[-2,13,-1.5,8],commands,[],
   'Each group shows the exponents of one prime in the printed order. A missing bar means exponent zero.'));
 }
 return out;
}
export function algebra(id){
 const n=Number(id.slice(-2));
 if(id.startsWith('B05-1')&&n<=12)return factors(n);
 if(id==='B12-3-17')return factors(11).slice(-1);
 if(id==='B12-3-18')return factors(18);
 if(expressions[id])return expressions[id].map(s=>expression(s,id));
}
