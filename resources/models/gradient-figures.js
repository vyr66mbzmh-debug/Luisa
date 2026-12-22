import {build,knob} from './year-one-tools.js';
// Control points taken directly from the six question SVGs. The drawings
// use 28.4526 points per unit and don't specify a formula for f.
const figures=[[[-2.9,-1.8,-2.7,0.1,-2.6,1.3,-2.1,1.3,-1.3,1.3,-0.7,0.0,0.0,0.0,0.7,0.0,1.0,1.6,1.6,1.6,2.0,1.6,2.3,0.4,2.5,-1.8]],
[[-3.4,1.4,3.4,1.4],[-2.8,-1.8,-1.3,0.8,0.1,1.2,3.3,1.33]],
[[-1.5,2.2,-1.5,-1.6],[-3.2,2.0,-2.1,1.2,-1.8,0.2,-1.7,-1.9],[-1.3,2.1,-1.2,1.1,-0.6,0.8,0.9,0.8,1.9,0.8,2.6,-0.3,3.1,-1.9]],
[[-3.4,0.8,3.4,0.8],[-3.0,2.2,-2.7,0.9,-2.3,0.0,-1.6,0.0,-0.9,0.0,-0.7,1.6,0.0,1.6,0.9,1.6,1.6,0.9,3.3,0.9]],
[[1.7,2.3,1.7,-1.6],[-3.4,0.11,0.3,0.2,1.2,0.9,1.5,2.2],[1.9,-1.9,2.0,-0.7,2.4,-0.3,3.3,-0.16]],
[[-3.4,1.4,3.4,1.4],[3.4,-1.4,-3.4,-1.4],[-3.3,1.3,-0.9,1.2,-0.5,0.5,0.0,0.0,0.5,-0.5,0.9,-1.2,3.3,-1.3]]];
export function gradientFigures(){
 return figures.map((paths,i)=>{
  const commands=[],features=[];
  let k=0;
  for(const v of paths){
   if(v.length===4){
    commands.push('l'+(k++)+': '+(v[0]===v[2]?'x='+v[0]:'y='+v[1]));
    continue;
   }
   for(let j=0;j+7<v.length;j+=6){
    const poly=a=>[0,1].map(h=>{
     const [b,c,d,e]=[0,2,4,6].map(t=>v[j+t+h]);
     return a?'(3*('+ (c-b)+')*(1-t)^2+6*('+(d-c)+')*t*(1-t)+3*('+(e-d)+')*t^2)':
       '(('+b+')*(1-t)^3+3*('+c+')*t*(1-t)^2+3*('+d+')*t^2+('+e+')*t^3)';
    });
    const [x,y]=poly(false),[dx,dy]=poly(true);
    commands.push('c'+k+'=Curve('+x+','+y+',t,0,1)');
    features.push('g'+k+'=Curve('+x+','+dy+'/'+dx+',t,0,1)');
    k++;
   }
  }
  return build('Gradient sketch ('+'abcdef'[i]+')',[knob('Guide x',0,-3,3,.05)],[...commands,'s: x=@0'],[-4,4,-3,3],features,[],true);
 });
}
