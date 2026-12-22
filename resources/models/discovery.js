import {prompts} from './discovery-data.js';
import {study} from './studies.js';
import {loci} from './loci.js';
export function discovery(code,title){
 const entry=prompts[code+'/'+title];if(!entry)return [];
 const [kind,...values]=entry;
 const [a,b,c,d]=values;
 const one=q=>[{label:title,desc:title,...q}];
 const model=(params,commands,bounds,features=[],readouts=[],axes=false,note='Vary one input at a time. What changes and what stays the same?')=>one({kind:'construction',params,commands,bounds,features,readouts,axes,independentAxes:axes,note});
 const param=(s,x)=>[s,x,0,Math.max(10,x*2),1];
 if(kind==='rhombus'&&code==='9-23')return model([['Angle (°)',a,30,150,1]],['A=(0,0)','B=(1,0)','D=(cos(@0°),sin(@0°))','C=B+(D-A)','p=Polygon(A,B,C,D)'],[-1,2,-.5,1.5],['u=Angle(A,B,C)'],[['Adjacent angle (°)','180-@0'],['Total (°)','2*(@0+180-@0)']],false,'Start with the square. Change the angle to 60° while keeping the four sides equal.');
 if(kind==='curve'){
  const deg=a.some(f=>f.includes('°'));
  const radius=deg?360:Math.max(5,Math.abs(b)*1.35);
  const limit=deg?(a.some(f=>f.includes('35'))?45:1.4):Math.max(5,...a.map(expr=>{
   // Set the viewing window using the same restricted arithmetic as the graph.
   if(expr.includes('10^'))return title.includes('indices')?3e6:title.includes('unit')?3e8:title.includes('quotient')?5e11:150;
   if(expr.includes('x^3'))return Math.max(10,Math.abs(b)**3*1.25);
   return Math.max(...(expr.match(/\d+(?:\.\d+)?/g)||[]).map(Number),b*b,Math.abs(b)*5)*1.5;
  }));
  const fns=a.map((_,i)=>'fgh'[i]);
  return model([['Input',b,-radius,radius,deg?1:.05]],a.map((expr,i)=>fns[i]+'(x)='+expr).concat('l: x=@0'),
   [deg?-25:-radius,radius,-limit*.6,limit],fns.map((f,i)=>'P_'+i+'=(@0,'+f+'(@0))'),fns.map((f,i)=>[a[i],f+'(@0)']),true,'Move the vertical line and compare the values at the same input.');
 }
 if(kind==='bins'){
  const bins=[];for(let i=0;i<values.length-1;i+=2)bins.push([i===0?values[0]:values[i-1],values[i+1],values[i+2]]);
  return one({kind:'histogram',bins});
 }
 if(kind==='path'){
  const commands=[],params=[],names=[];
  for(let j=0;j<values.length;j+=2){
   const name='P_'+j/2;
   names.push(name);params.push(param('At '+values[j],values[j+1]));
   commands.push(name+'=('+values[j]+',@'+j/2+')');
  }
  commands.push('g=Polyline('+names.join(',')+')');
  return model(params,commands,[-.1*values.at(-2),1.1*values.at(-2),-1,Math.max(...values)*1.15],[],[],true,'Compare the slope of each section with the one before it.');
 }
 if(kind==='extremes')return model([['First',a,a,b,.1],['Second',c,c,d,.1]],['P=(@0,@1)','p=Polygon(('+a+','+c+'),('+b+','+c+'),('+b+','+d+'),('+a+','+d+'))'],[a-1,b+1,c-1,d+1],[],[['Product','@0*@1'],['Sum','@0+@1'],['First ÷ second','@0/@1'],['Second − first','@1-@0']],true);
 if(kind==='overlap'||kind==='clubs'){
  const three=kind==='clubs',lo=three?0:Math.max(0,b+c-a),hi=three?Math.min(a,b,c):Math.min(b,c);
  const commands=['a=Circle((-1.4,0),2.8)','b=Circle((1.4,0),2.8)'];
  if(three)commands.push('c=Circle((0,2.2),2.8)');
  return model([[three?'All three':'Both',d,lo,hi,1]],commands,[-7,7,-4,6],
   ['m=Text(@0,(0,'+(three?1:0)+'))'],three?[['AB only',a+'-@0'],['AC only',b+'-@0'],['BC only',c+'-@0']]:
    [['First only',b+'-@0'],['Second only',c+'-@0'],['Neither',(a-b-c)+'+@0'],['Both ÷ first','@0/'+b],['Both ÷ second','@0/'+c]]);
 }
 if(kind==='sets')return model([['Element',1,1,6,1]],['c=Circle((-1,0),2)','d=Circle((1,0),2)','a=Text("Even",(-2,2))','b=Text("Multiple of 3",(1,2))'],[-5,5,-4,4],
  ['P=(If(@0==6,0,If(@0==3,2,If(@0==2||@0==4,-2,0))),If(@0==1||@0==5,-3,0))'],[['Element','@0']]);
 if(kind==='letters')return model([['Read through position',1,1,a.length,1]],
  Array.from(a,(v,i)=>'t'+i+'=Text("'+v+'",('+i+',1))').concat('p=(@0-1,0.8)'),[-1,a.length,-1,2],
  [...new Set(a)].map((v,i)=>'u'+i+'=If(@0>'+a.indexOf(v)+',Text("'+v+'",('+i+',0)))'));
 if(kind==='blue')return one(study('bag',values,{outcomes:'RB',controls:['Red','Blue','Replacement']}));
 if(['sin','tan'].includes(kind))return one({kind:'wave',wave:kind,degrees:true,angle:a});
 if(kind==='wave')return model([['k',a,.5,4,.5]],['f(x)=sin(@0*x°)','g(x)=@0*sin(x°)'],[-30,750,-5,5],[],[['Period of first (°)','360/@0']],true);
 if(kind==='centre')return one({kind:'circle',type:'centre',value:a});
 if(kind==='triangle')return one({kind:'triangle',sides:values});
 if(kind==='sine')return model([param('Side',a),['A (°)',b,10,50,1],['B (°)',c,45,100,1]],
  ['A=(0,0)','C=(@0*cos(@1°),@0*sin(@1°))','B=(@0*sin((@1+@2)°)/sin(@2°),0)','p=Polygon(A,B,C)'],[-2,12,-2,9],['H=(x(C),0)','s=Segment(C,H)'],[['Height','y(C)']]);
 if(['cuboid','mast','pyramid','prism'].includes(kind))return one({kind:'solid',name:kind==='pyramid'?'Pyramid':kind==='prism'?'Triangular prism':'Cuboid',dims:[...values,kind==='mast'?'m':'units'],mast:kind==='mast',diagonal:kind!=='prism',square:kind==='pyramid'});
 if(kind==='ray')return model([param('AB',a),['Angle (°)',b,1,179,1]],['A=(0,0)','B=(@0,0)','s=Segment(A,B)','r=Ray(A,Rotate(B,@1°,A))'],[-3,12,-2,8]);
 if(kind==='rhombus')return loci('rhombus diagonal 6 cm',title);
 if(kind==='ssa')return loci('AB=10 and a ray',title);
 if(kind==='gates'||kind==='map'){
  const plan=kind==='map';
  return model(plan?[param('Metres per cm',a/100),param('Distance (km)',b)]:[param('Metres apart',a),param('Metres per cm',b),param('Distance (m)',c)],
   plan?['A=(-3,0)','B=(3,0)','C=(2,2)','c=Circle(C,1000*@1/@0)']:['A=(0,0)','B=(@0/@1,0)','p=Circle(A,@2/@1)','q=Circle(B,@2/@1)'],[-7,10,-6,8],
   ['l=PerpendicularBisector(A,B)'],[],false,plan?'The positions of the three landmarks are examples. The scale and distance come from the map question.':'Compare the two radii with the separation on the plan.');
 }
 if(kind==='vertical')return model([['Input',0,-4,4,.1]],['c=Circle((0,0),3)','l: x=@0'],[-6,6,-4,4],['P=Intersect(l,c,1)','Q=Intersect(l,c,2)'],[],true);
 if(kind==='parallel'||kind==='displacement')return model([['Start x',0,-5,5,.5],['Start y',0,-5,5,.5],['Across',a,-5,5,.5],['Up',b,-5,5,.5]],['A=(@0,@1)','B=(@0+@2,@1+@3)','u=Vector(A,B)','v=Vector((0,0),(@2,@3))'],[-8,8,-6,6],[],[['Distance','Distance(A,B)']],true);
 if(kind==='odd')return model([['First odd',a,-15,15,2],['Second odd',b,-15,15,2]],['A=(@0,0)','B=(@1,0)','s=Segment(A,B)'],[-16,16,-2,3],[],[['Sum','@0+@1'],['Product','@0*@1']],true);
 if(kind==='bearings'||kind==='compare')return model([['First (°)',a,0,359,1],['Second (°)',b,0,359,1]],
  kind==='bearings'?['O=(0,0)','N=(0,1)','A=Rotate(N,-@0°,O)','B=Rotate(N,-@1°,O)','s=Ray(O,A)','t=Ray(O,B)','n=Ray(O,N)']:
  ['A=(-1,0)','B=(1,0)','g=Line(A,B)','u=Line(A,Rotate(B,@0°,A))','v=Line(B,Rotate(A,@1°,B))'],[-4,4,-3,3]);
 if(kind==='shear')return model([['Base',a,1,10,.1],['Edge',b,5,9,.1],['Height',c,.5,5,.1]],['A=(0,0)','B=(@0,0)','D=(sqrt(@1^2-@2^2),@2)','C=(x(D)+@0,@2)','p=Polygon(A,B,C,D)'],[-2,17,-3,9],['H=(x(D),0)','h=Segment(D,H)'],[['Area','@0*@2']]);
 if(kind==='multiples')return model([param('First',a),param('Second',b)],['f(x)=@0*x','g(x)=@1*x'],[-1,10,-5,100],[],[['HCF','GCD(@0,@1)'],['LCM','LCM(@0,@1)']],true);
 if(kind==='sectors')return model([['Sectors',a,4,32,2]],['O=(0,0)','A=(3,0)','c=Circle(O,A)','r=Sequence(Segment(O,Rotate(A,i*360°/@0,O)),i,1,@0)'],[-5,5,-4,4]);
 if(kind==='conversion')return model([['km',a,0,.01,.0001],param('cm',b),param('mm',c)],['A=(1000*@0,1)','B=(@1/100,2)','C=(@2/1000,3)'],[-.5,4,0,4],[],[['A in metres','x(A)'],['B in metres','x(B)'],['C in metres','x(C)']],true);
 if(kind==='orders')return model([['Cards',a,1,7,1]],['p=Sequence((i,i!),i,1,@0)'],[-.5,8,-1,30],[],[['Orders','@0!']],true);
 if(kind==='rounding')return one(study(kind,[a],{unit:b}));
 return one(study(kind,values));
}
