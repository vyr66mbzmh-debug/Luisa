import {build,plot,knob} from './year-one-tools.js';
function scale(t){
 const match=t.match(/y=([\d.]+) when x=([\d.]+)/);
 if(!match||!/proportional|varies as/.test(t))return;
 const [,y,x]=match.map(Number),p=/square/.test(t)?2:/cube|\^3/.test(t)?3:1;
 const e=t.includes('inversely')?-p:p;
 const target=t.slice(match.index+match[0].length);
 const X=+target.match(/when x=([\d.]+)/)?.[1]||x,Y=+target.match(/when y=([\d.]+)/)?.[1];
 const w=1.6*Math.max(x,X),h=Math.max(y,Y||0,y*(X/x)**e)*1.4;
 return plot((e<0?'Inverse':'Direct')+' proportion',y+'*(x/'+x+')^('+e+')',
  [knob('Trial x',X,-2*Math.max(x,X),2*Math.max(x,X),.01)],[-w,w,-h*.45,h],
  ['A=('+x+','+y+')',...Y?['g: y='+Y]:[]],['B=(@0,0)']);
}
function similarity(metric,a,b,c,quantity){
 const length=metric==='length',perimeter=metric==='perimeter';
 const m=length?b/a:Math.sqrt(b/a);
 return plot('Similar figures · '+quantity,length?c+'*(x/'+a+')^2':perimeter?c+'*sqrt(x/'+b+')':c+'*sqrt(x/'+a+')',
  [knob('Comparison '+(length?'length':'area'),perimeter?a:b,0,Math.ceil(1.5*Math.max(a,b)),.01)],
  [0,1.4*Math.max(a,b),0,1.25*c*Math.max(1,length?m*m:m)],['A=('+(perimeter?b:a)+','+c+')']);
}
export function linkedContext(code,source){
 const t=source.replaceAll('$','').replace(/\s+/g,' ');
 if(code==='10-39')return scale(t);
 if(code==='10-48'&&t.includes('gap be at x=100'))return plot('Parallel lines','x',[knob('Input',100,0,120,1)],[-5,110,-10,117],['g(x)=x+2','Q=(@0,g(@0))','s=Segment(P,Q)']);
 if(code==='11-11'&&t.includes('Keep points'))return build('Both inequalities',[knob('Input',2,-5,5)],['A=(-2,0)','B=(0,-1)','C=(0,0)','D=(1,3)','l: y=x+2','m: y=0','u: x=@0'],[-6,7,-3,6],['r: (y<x+2)&&(y>=0)'],[],true);
 if(code==='9-45'&&t.includes('reflection in x=2'))return build('Reflection',[knob('Mirror x',2,-6,6)],['A=(5,1)','B=(-5,1)','l: x=@0'],[-9,9,-5,5],['C=(2*@0-5,1)','p=Segment(A,C)'],[],true);
 if(code==='9-23'&&t.includes('two 6-sided ends'))return build('Hexagonal prism',[knob('Trial depth',2,1,4)],['a=Polygon((0,0),(2,0),6)','b=Polygon((@0,@0),(2+@0,@0),6)',...Array.from({length:6},(_,j)=>{
  const a=j*Math.PI/3-Math.PI*2/3,x=(1+2*Math.cos(a)).toFixed(5),y=(Math.sqrt(3)+2*Math.sin(a)).toFixed(5);
  return 's'+j+'=Segment(('+x+','+y+'),('+x+'+@0,'+y+'+@0))';
 })],[-4,9,-2,9]);
 if(code==='9-53'){
  if(t.includes('77.3cm'))return similarity('length',4,20,77.3,'side and area');
  if(t.includes('275mm'))return similarity('area',275,99,20,'area and width');
  if(t.includes('1,421cm'))return similarity('perimeter',29,1421,152,'area and perimeter');
 }
 if(code==='11-9'&&t.includes('side lengths 7cm, 8cm and 9cm'))return build('Area from three sides',[knob('Base (cm)',7,6,10),knob('Side (cm)',8,6,10),knob('Side (cm)',9,6,10)],
  ['A=(0,0)','B=(@0,0)','u=(@0^2+@1^2-@2^2)/(2*@0)','C=(u,sqrt(@1^2-u^2))','p=Polygon(A,B,C)'],[-4,14,-2,11],['l=Segment(C,(u,0))'],[['Included angle (°)','acos(u/@1)*180/pi'],['Area (cm²)','Area(p)']]);
 if(code==='11-23'&&t.includes('V=3t^2-5t+47'))return plot('Voltage and gradient','3*x^2-5*x+47',[knob('Time (s)',4,0,16,.1)],[-1,16,-20,680],['l=Tangent(P,f)'],['g(x)=6*x-5','h: y=73']);
 if(code==='11-56'){
  const m=t.match(/s=(-?\d*)t\^3([+-]\d+)t\^2([+-]\d*)t.*?at t=(\d+)/);
  if(m){
   const a=Number(m[1]||1),b=+m[2],c=m[3]==='-'?-1:m[3]==='+'?1:+m[3];
   return {...plot('Displacement and its rates','('+a+')*x^3+('+b+')*x^2+('+c+')*x',[knob('Time (s)',+m[4],0,6,.1)],[-.2,4,-45,90],['l=Tangent(P,f)'],['g(x)='+3*a+'*x^2+('+2*b+')*x+('+c+')','h(x)='+6*a+'*x+('+2*b+')']),
    readouts:[['Displacement','f(@0)'],['Velocity','g(@0)'],['Acceleration','h(@0)']]};
  }
 }
}
