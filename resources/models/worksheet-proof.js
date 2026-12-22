import {graph} from './worksheet-algebra.js';

const identities=[
 '3x(x+5)+2x(x-5)=5x(x+1)','(x+6)(x-2)+12=x(x+4)','(x-4)^2+6x-16=x(x-2)',
 '3(8-x)+2(5x-6)=ax+b','(x+5)(x-3)-x(x-8)=ax+b','(x+6)^2+4(x-9)=x(x+a)',
 '(2x+5)(x-1)+3(5-x)=ax^2+b','(x+4)^2+(x+2)(x-8)=ax(x+b)','(3x+4)^2-(5x+8)(x+2)=ax(bx+c)'
];
const angleEquations=[
 'x+2x+60=180','52+3x+x=180','2x-15=135','6x=72','2x=x+25','x+81=5x-71',
 'x+20=2x-55','3x+130-x=180','4x+17=179-2x','162-x+3x-12+5x+2x+30=360','8x-12+4x=180'
];
const measures=[
 '4(x-1)=20','2(2x+x+1)=20','3x+1+x+4+2x=29','2(3x+1+x-2)=34','4(2x-1)=36','10(4x-6)/2=50',
 '2(4x-2+x+1)=28','3x-5+x+1+2x-2=24','2x=x+1','3x-4=2x+1','4x-1+2x-3+2(x-1)=2(2x+1+x)','3(2x+1)=2(4(x+3)/2)'
];
const inequalities={
 '2.3.41':['y≥2','x>1','x≤-2','y>0','y<-1','x≥4','y≥2 x≥3','y>1 x≤0','y<2 x>2','y≤-3 x≤0','y<x x≥2','y≤-x y>-1'],
 '2.3.42':['x<2','y≤1','x>-2 x≤3','y<x','y≥2*x','y>2-x','y≥-1 y<3','y≥x y>2','y≥x x≥-2 y<3','y≥1-x x≤3 y<2','x≥-3 x≤1 y>0 y<3','y≤x/2+2 y<2-x y>0']
};

function halfplanes(src){
 const parts=src.split(' ');
 const commands=['P=(@0,@1)','r: '+parts.map(x=>'('+x+')').join(' && ')];
 const features=parts.map((ineq,i)=>'uvwt'[i]+': '+ineq.replace(/[<>≤≥]/,'='));
 return {kind:'construction',desc:'Test the shaded region',params:[['Trial x',0,-5,5,.25],['Trial y',0,-4,4,.25]],
  bounds:[-5.5,5.5,-4.5,4.5],commands,features,axes:true,
  note:'Move P across each boundary and test points on the line. Compare the solid and broken edges on the worksheet.'};
}

const odd='(2*x+1)',other='(2*@1+1)',even='(2*x)';
const proofs={
 '2.1.36':[
  null,null,null,null,
  [odd+'+'+other,2],[odd+'*2*@1',2],['x+(x+1)',2],[even+'*(2*x+2)',2],
  ['(2*x+1+2*x+3)/2',2],[odd+'-2*@1',2],['(2*x+1+2*x+3+2*x+5)/3','2*x+3'],
  [even+'^2+(2*@1)^2',4],[odd+'^2-'+other+'^2',4],['x^2+(x+1)^2',2],
  ['(x+3)^2-x*(x-6)+2',2],['(3*x+5)^2+(3-x)^2',2]
 ],
 '2.1.37':[
  ['4*(x+3)-x',3],['(x+2)^2+3*x^2',4],['(3*x-1)^2-(2*x+1)^2',5],['(2*x+1)*(4*x-3)-(x+2)^2-x',7],
  ['x+(x+1)+(x+2)',3],['2*x+(2*x+2)+(2*x+4)',6],[even+'*(2*x+2)',4],
  ['x^2+(x+1)^2+(x+2)^2',3],[odd+'^2+'+other+'^2',4],[odd+'*(2*x+3)',4],
  [even+'*(2*x+2)*(2*x+4)',8],[even+'^3+(2*x+2)^3',8],[odd+'^2*'+other+'^2',4]
 ],
 '2.1.38':[
  ['4*(x+3)+x-2',5],['3*(7+2*x)-9',6],['4*(x+7)+2*(1-x)',2],['7*(2*x-1)-5*(x-2)',3],
  ['(x+7)*(x-2)-x^2-1',5],['(x+8)*(x+1)-x*(x+5)',4],['(x+5)^2+(x-3)^2',2],
  ['(3*x+5)*(2*x-1)+(2*x-1)*(x+3)',4],['(3*x+2)^2-(x+4)*(3*x-2)+4*(x-3)',6]
 ],
 '2.1.39':[
  [odd+'-'+other,2],['x^2-2-(x-2)^2',2],[odd+'*'+other,2],[even+'^2',2],['(2*x+3)-(2*x+1)','2'],
  ['(x+(x+1)+(x+2))/3','x+1'],['(x+1)^2-x^2',2],['7*(x+8)+5*(x-4)',12],['(x+2)^2-x^2-12',4],
  ['2*x+1+2*x+3+2*x+5',3],[odd+'^2+'+other+'^2',2],['(3*x+1)^2-(3*x-1)^2',12],['x+(x+1)+(x+2)+(x+3)',4]
 ],
 '2.1.41':{7:[even+'*'+other,2],8:['2*x+1+2*x+3+2*x+5',3],10:['(3*x+4)*(x-3)+x*(x-3)',4]}
};
function integers(id,idx,[expr,test]){
 const positive=id==='2.1.39'&&(idx===10||idx===11),start=positive?1:-8;
 const params=[['Trial integer',1,start,10,1]];
 if(expr.includes('@1'))params.push(['Other integer',2,start,10,1]);
 const equality=typeof test==='string';
 const value='('+expr+')';
 const plot=equality?value+'-('+test+')':value+'-'+test+'*floor('+value+'/'+test+')';
 const commands=['u: x=@0'],features=[];
 for(let i=start;i<=10;i++)features.push('p_'+(i-start)+'=('+i+','+plot.replaceAll('x','('+i+')')+')');
 commands.push('f(x)='+expr);
 const readouts=[['Expression','f(@0)'],[equality?'Difference':'Remainder',plot.replaceAll('x','@0')]];
 return {kind:'construction',desc:equality?'Test an identity':'Remainders modulo '+test,params,commands,features,readouts,axes:true,
  bounds:[start-1,11,-3,equality?5:test+2],
  note:'The curve gives the expression. Check the '+(equality?'difference from the stated value':'remainder after division by '+test)+' at integer inputs. Use algebra to justify the pattern for every integer in the question.'};
}

export function worksheetProof(id,idx){
 if(inequalities[id])return halfplanes(inequalities[id][idx]);
 if(id==='2.1.35')return graph(identities[idx]);
 if(id==='2.3.26'||id==='2.3.27'){
  const angle=id==='2.3.27',m=graph((angle?angleEquations:measures)[idx]);
  if(!m)return;
  m.independentAxes=true;
  if(angle&&idx===10)m.readouts.push(['Upper angle (°)','8*@0-12'],['Lower angle (°)','164-3*@0']);
  if(!angle){
   const checks={6:['Trial area (cm²)','(4*@0-2)*(@0+1)'],7:['Trial area (cm²)','(2*@0-2)*(@0+1)/2'],
    8:['Trial perimeter (cm)','2*(5*@0-1+2*@0)'],9:['Trial perimeter (cm)','3*@0-4+2*@0+1+@0+2']};
   if(checks[idx])m.readouts.push(checks[idx]);
  }
  m.desc=angle?'Angle relationships':'Compare the measurements';
  m.note='Move the vertical line to find x where both sides of the '+(angle?'angle':'measurement')+' equation agree.'+
   (!angle&&idx===10?' Check whether the resulting lengths can form a triangle.':'');
  return m;
 }
 const row=proofs[id]?.[idx];if(row)return integers(id,idx,row);
}
