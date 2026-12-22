import {curve} from './functions.js';
import {mathsParts} from './source-algebra.js';
const trig=/\\?(?:arc)?(?:sin|cos|tan|sec|cosec|cot)(?!h)/;
export function trigonometry(prompt,label,degrees=false){
 if(!trig.test(prompt))return [];
 const parts=mathsParts(prompt.replace(/\\operatorname\s*\{(cot|sec|cosec)\}/g,'\\$1')).filter(x=>trig.test(x));
 const deg=/°|\\circ|degrees/.test(prompt)||degrees&&!/\\pi|radian/.test(prompt);
 const out=[];
 for(const part of parts){
  let s=part.replace(/\\(?:theta|alpha|beta|phi)\b/g,'x').replace(/\\(?:theta|alpha|beta|phi)(?=[^a-z])/g,'x')
   .replace(/\\equiv|≡/g,'=').replace(/^\s*y\s*=\s*/,'').replace(/\^?\{?\\circ\}?|°|[.,;:]$/g,'').trim();
  if(!s.includes('x')||!trig.test(s)||s.includes('\\int'))continue;
  const sides=s.split('=');
  if(sides.length>2||sides.some(x=>!x.trim()))continue;
  const trees=sides.map(v=>curve(v.includes('x')?v:'('+v+')+0*x',{degrees:deg}));
  if(!trees.every(Boolean))continue;
  const commands=trees.map((f,i)=>'fg'[i]+'(x)='+f.cmd);
  if(out.some(m=>m.commands[0]===commands[0]&&m.commands[1]===commands[1]))continue;
  const width=deg?360:2*Math.PI;
  const params=[[deg?'Angle (°)':'Angle (rad)',deg?30:.5,-width,width,deg?1:.01]];
  const readouts=trees.map((t,i)=>[sides.length===1?'Value':i?'Right':'Left','fg'[i]+'(@0)']);
  out.push({kind:'construction',label,commands:[...commands,'u: x=@0'],readouts,params,axes:true,independentAxes:true,
   features:trees.map((_,i)=>'P_'+i+'=(@0,'+'fg'[i]+'(@0))'),bounds:[-width,width,-4,4],
   desc:s.replace(/\\([a-z]+)\b/g,'$1').replace(/\^2/g,'²').replace(/\^3/g,'³'),
   note:(deg?'The horizontal axis is in degrees.':'The horizontal axis is in radians.')+(sides.length>1?' Compare both sides where each is defined.':' Move the angle and follow the curve.')});
 }
 return out;
}
