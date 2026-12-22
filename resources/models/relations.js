import {study} from './studies.js';
import {plain} from './expressions.js';
const param=(s,n,step=.1)=>[s,n,Math.min(-10,2*n),Math.max(10,2*n),step];
function polygon(text){
 const n=text.replace(/fifteen sides/i,"15 sides").match(/(\d+)[ -]*(?:sides|sided)/i);
 const names=['triangle','quadrilateral','pentagon','hexagon','heptagon','octagon','nonagon','decagon','hendecagon','dodecagon'];
 const byName=names.findIndex(k=>new RegExp('\\b'+k+'\\b','i').test(text));
 if(!n&&!/polygon|regular/i.test(text)&&byName<2)return;
 const count=n?+n[1]:byName===-1?0:byName+3;
 if(count>=3&&count<=90)return study('polygon',[count]);
 const angle=text.match(/(\d+(?:\.\d+)?)°/);
 if(!angle)return;
 const interior=/interior/i.test(text),total=/sum|total/i.test(text);
 const rule=total?'(x-2)*180':interior?'180-360/x':'360/x';
 return {kind:'construction',desc:'Angles and sides',axes:true,params:[['Given angle (°)',+angle[1],0,Math.max(360,+angle[1]*2),1],['Trial number of sides',3,3,90,1]],
  commands:['f(x)=If(x>=3,'+rule+')','g(x)=@0','P=(@1,f(@1))'],readouts:[['Angle for trial polygon','f(@1)']],
  bounds:[0,95,0,Math.max(190,+angle[1]*1.2)],independentAxes:true,note:'Find the whole number of sides that puts the point on the given angle line.'};
}
function coordinates(t){
 const pts=[...t.matchAll(/(?:\b([A-Z])\s*)?\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)(?:\s*,\s*(-?\d+(?:\.\d+)?))?\s*\)/g)];
 if(!pts.length||pts.length>9||/distribution|interval|domain|range |probabilit|matrix|\b(?:N|B|Po)\(/i.test(t)||pts.some(p=>p[4])&&!pts.every(p=>p[4]))return;
 if(!/co-?ordinate|point|apart|distance|walk from|segment|line|vertices|vertex|vector|triangle|centre|gradient|passing|passes|circle|plane/.test(t.toLowerCase())&&!pts.some(p=>p[1]))return;
 const v=pts.flatMap(p=>p.slice(2).filter(x=>x!=null).map(Number));
 const labels=pts.map((p,i)=>p[1]||'ABCDEFGHI'[i]).join('');
 if(new Set(labels).size!==pts.length||v.some(a=>Math.abs(a)>10000))return;
 if(pts[0][4])return {kind:'space',labels,values:v,desc:'Points in three dimensions',connect:/line|triangle|parallel|plane/.test(t)};
 if(/circle/.test(t)&&pts.length===1){
  const r=t.match(/radius(?: is| of)?\s*(\d+(?:\.\d+)?)/i);
  if(r&&+r[1]>0)return study('cartesian',[...v,+r[1]]);
 }
 return study('points',v,{labels});
}
function factor(t){
 const m=t.match(/(?:highest common factor|lowest common multiple|hcf|lcm).*?(\d+)(?:\s*(?:and|,)\s*)(\d+)/i);
 if(!m||Math.min(+m[1],+m[2])<1||Math.max(+m[1],+m[2])>20000)return;
 const h=/highest|hcf/i.test(t);
 const a=+m[1],b=+m[2],gs=h?'GCD':'LCM',w=Math.max(a,b);
 return {kind:'construction',desc:h?'Common factors':'Common multiples',axes:true,
  params:[['First number',a,1,w*2,1],['Second number',b,1,w*2,1],['Trial divisor',1,1,w,1]],
  commands:['f(x)=If(x>0,@0/x)','g(x)=If(x>0,@1/x)','p: x=@2'],
  readouts:[['First quotient','@0/@2'],['Second quotient','@1/@2'],[gs,gs+'(@0,@1)']],bounds:[-1,w*1.2,-1,w*1.2],
  note:'Find a divisor that gives two whole quotients. The product of the two numbers equals their HCF times their LCM.'};
}
function solids(t){
 const cuboid=t.match(/(?:cuboid|box).*?(\d+(?:\.\d+)?)\s*(?:cm|m|mm)?\s*(?:by|×|,)\s*(\d+(?:\.\d+)?).*?(?:by|×|,|height(?: of)?)\s*(\d+(?:\.\d+)?)/i);
 const units=t.match(/\b(mm|cm|m|km)\b/)?.[1]||'units';
 if(cuboid&&cuboid.slice(1).every(v=>+v>0))return {kind:'solid',name:'Cuboid',dims:[...cuboid.slice(1).map(Number),units],desc:'Cuboid'};
 const body=t.match(/\b(sphere|cylinder|cone|hemisphere)\b/i);
 const radius=t.match(/\b(radius|diameter)(?: of| is| =| length)?\s*(\d+(?:\.\d+)?)/i),height=t.match(/(?<!slant )height(?: of| is| =)?\s*(\d+(?:\.\d+)?)/i);
 if(!body||!radius||!+radius[2])return;
 const name=body[1][0].toUpperCase()+body[1].slice(1).toLowerCase(),r=+radius[2]/(/^d/i.test(radius[1])?2:1);
 if(!/sphere/i.test(name)&&!height)return;
 return {name,kind:'solid',dims:/sphere/i.test(name)?[r,units]:[r,+height[1],units],desc:name};
}
function matrices(t){
 const list=[];
 for(const m of t.matchAll(/\\begin\{[pb]matrix\}([^{}]*?)\\end\{[pb]matrix\}/g)){
  const rows=m[1].split('\\\\').map(r=>r.split('&').map(s=>s.trim()));
  if(rows.length!==2||rows.some(r=>r.length!==2||r.some(x=>!/^[-+]?\d+(\.\d+)?$/.test(x))))continue;
  const values=rows.flat().map(Number);
  if(values.some(x=>Math.abs(x)>1000))continue;
  list.push({kind:'matrix',m:values,shape:[[0,0],[1,0],[1,1],[0,1]],labels:'OABC',desc:'Matrix '+(list.length+1)+' · image of the unit square'});
 }
 return list;
}
export function relations(text,label){
 const raw=text.split('<svg')[0],t=raw.replace(/\\(?:left|right|,|!|;|:| )|[$~]/g,'').replace(/\^\{?\\circ\}?/g,'°').replace(/\\times/g,'×').replace(/\\(?:mathrm|text)\{([^{}]*)\}/g,'$1').replace(/−/g,'-');
 const ms=matrices(raw);
 if(ms.length)return ms.map(m=>({...m,label}));
 const ratio=t.match(/(?:share|divide|split)\s*[£$]?(\d+(?:\.\d+)?)\D{0,50}(\d+)\s*:\s*(\d+)(?!\s*:)/i);
 if(ratio&&ratio.slice(1).every(x=>+x>0)&&!/\d\s*:\s*\d+\s*:/.test(t))return [{label,...study('ratio',[+ratio[2],+ratio[3],+ratio[1]])}];
 const a=solids(t)||coordinates(t)||factor(t)||polygon(t);
 if(a)return [{...a,label}];
 const trig=t.match(/\b(sin|cos|tan)\s*\(?\s*(-?\d+(?:\.\d+)?)°/i);
 if(trig)return [{label,kind:'wave',wave:trig[1].toLowerCase(),degrees:true,angle:+trig[2],desc:'Angle on the unit circle'}];
 const mod=t.match(/(?:^|[=( ])(-?\d+(?:\.\d+)?)\s*([+-])\s*(\d+(?:\.\d+)?)?i\b/);
 if(mod&&/complex|Argand|imaginary|modulus|z\s*=/.test(t))return [{label,...study('complex',[+mod[1],(mod[2]==='-'?-1:1)*+(mod[3]||1)])}];
 return [];
}
