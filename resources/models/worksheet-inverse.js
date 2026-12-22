// One curve per solid. For inverse questions the second curve is
// the given total, with all quantities expressed in a single unit.
const match={
 '3.2.01/9':['cm','Height',6,['Volume',210],['Length',14],['Width',6],'@1*@2*x','@0'],
 '3.2.01/10':['m','Square side',11,['Volume',507],['Length',12],'@1*x^2','@0'],
 '3.2.01/11':['m','Cube side',17,['Volume',1331],'x^3','@0'],
 '3.2.05/8':['cm','Cube side',12,['Surface',337.5],'6*x^2','@0'],
 '3.2.05/9':['cm','Missing side',15,['Surface',314],['Length',5],['Width',8],'2*(@1*@2+(@1+@2)*x)','@0'],
 '3.2.06/7':['cm','Height',12,['Volume',450],['Length',10],['Depth',6],'@1*@2*x','@0'],
 '3.2.06/8':['cm','Square side',14,['Volume',1134],['Length',14],'@1*x^2','@0'],
 '3.2.06/9':['cm','Cube side',26,['Volume',5832],'x^3','@0'],
 '3.2.06/10':['cm','Missing side',9,['Surface',197],['Length',5],['Width',8],'2*(@1*@2+(@1+@2)*x)','@0'],
 '3.2.09/9':['cm','Height',18,['Volume',810],['Base',9],['Length',15],'@1*@2*x/2','@0'],
 '3.2.09/10':['mm','Base',25,['Volume',900],['Height',10],['Length',12],'@1*@2*x/2','@0'],
 '3.2.09/11':['cm','Top',13,['Volume',693],['Base',15],['Height',7],['Length',9],'(@1+x)*@2*@3/2','@0'],
 '3.2.11/7':['cm','Prism length',14,['Cuboid length',6],['Cuboid width',3],['Cuboid height',4],['Triangle base',4],['Triangle height',3],['Triangle slope',5],
  '@3*@4+(@3+@4+@5)*x','2*(@0*@1+@0*@2+@1*@2)'],
 '3.2.14/9':['cm','Height',14,['Volume',113],['Radius',2],'pi*@1^2*x','@0'],
 '3.2.14/10':['cm','Height',20,['Volume',4084],['Diameter',20],'pi*(@1/2)^2*x','@0'],
 '3.2.14/11':['m','Radius',8,['Volume',236],['Height',3],'pi*x^2*@1','@0'],
 '3.2.15/7':['cm','Height',20,['Curved surface π',54],['Radius',2],'2*pi*@1*x','pi*@0'],
 '3.2.15/8':['cm','Height',12,['Surface π',345],['Diameter',20],'pi*@1*(@1/2+x)','pi*@0'],
 '3.2.18/7':['cm','Radius',300,['Curved surface',3300],['Slant',42,'mm'],'pi*@1*x/10','@0'],
 '3.2.20/6':['cm','Height',13,['Volume π',378],['Base diameter',18],['Top diameter',9],'pi*x*(@1^2+@1*@2+@2^2)/12','pi*@0'],
 '3.2.22/7':['cm','Height',21,['Volume π',39],['Radius',3],'pi*@1^2*x/3','pi*@0'],
 '3.2.22/8':['mm','Radius',14,['Volume',6100],['Height',24],'pi*x^2*@1','@0'],
 '3.2.22/10':['cm','Cone height',32,['Volume π',402],['Radius',6],'pi*@1^2*(2*@1+x)/3','pi*@0'],
 '3.2.23/7':['cm','Radius',8,['Curved surface',177],['Slant',12.5],'pi*@1*x','@0'],
 '3.2.23/8':['mm','Height',30,['Surface π',744],['Radius',12],'2*pi*@1*(@1+x)','pi*@0'],
 '3.2.23/10':['cm','Slant',40,['Surface π',246],['Radius',6],'pi*@1*(2*@1+x)','pi*@0'],
 '3.2.24/6':['cm','Height',80,['Volume',14400],['Length',40],['Width',20],'@1*@2*x/3','@0'],
 '3.2.24/7':['m','Square side',.6,['Volume',.111],['Height',3.7],'x^2*@1/3','@0'],
 '3.2.26/4':['cm','Depth',12,['Volume',630],['Length',12],['Height',6],['Radius',4],['Cylinder length',5],'@1*@2*x+pi*@3^2*@4/2','@0'],
 '3.2.26/5':['cm','Radius',6,['Volume',292],['Width',9],['Height',9],['Depth',4],'(@1*@2-pi*x^2/4)*@3','@0'],
 '3.2.27/0':['cm','Height',32,['Shared radius',10],'2*pi*@0*x','4*pi*@0^2'],
 '3.2.27/1':['cm','Height',42,['Cylinder radius',6],['Sphere radius',9],'pi*@0^2*x','4*pi*@1^3/3'],
 '3.2.27/2':['','Number of spheres',150,['Sphere radius',3,'cm'],['Cylinder radius',12,'cm'],['Height',25,'cm'],'4*pi*@0^3*x/3','pi*@1^2*@2'],
 '3.2.27/3':['cm','Hemisphere radius',15,['Cone slant',25],['Cone radius',8],'2*pi*x^2','pi*@0*@1'],
 '3.2.27/5':['','Height in units of r',8,['Hemisphere radius',2,'r'],['Cylinder radius',1,'r'],'2*pi*@1*(@1+x)','3*pi*@0^2'],
 '3.2.27/6':['','k',1.2,['Cone radius',1.5,'x'],['Height',3,'x'],['Cone parts',4],['Sphere parts',1],'@2*4*pi*x^3/3','@3*pi*@0^2*@1/3'],
 '3.2.27/7':['','r',9,['Surface π',273],['Radius addition',2],['Slant multiplier',5],'pi*(x+@1)*(2*(x+@1)+@2*x)','pi*@0'],
 '3.2.28/0':['cm','Width',8,['Volume',320],['Height',16],['Length',5],'@1*@2*x','@0'],
 '3.2.28/2':['cm','Height',19,['Volume',264],['Base',8],['Length',6],'@1*@2*x/2','@0'],
 '3.2.28/6':['cm','Radius',10,['Volume π',288],'4*pi*x^3/3','pi*@0'],
 '3.2.28/9':['cm','Radius',9,['Curved surface π',60],['Slant',10],'pi*x*@1','pi*@0'],
 '3.2.28/10':['cm','Cylinder radius',3,['Height',16],['Sphere radius',2,'x'],'pi*x^2*@0','4*pi*(@1*x)^3/3']
};
function label(name,u){return name+(u?' ('+u+(/Volume/.test(name)?'³':/urface/.test(name)?'²':'')+')':'');}
export function worksheetInverse(id,idx){
 const key=id+'/'+idx;
 const row=match[key];if(!row)return;
 const [u,trial,max,...values]=row;
 const [f,g]=values.splice(-2);
 const params=values.map(([name,x,unit=u])=>{
  const step=x<.2?.001:x<2?.01:x<50||!Number.isInteger(x)?.1:1;
  return [label(name,unit),x,step,2*x,step];
 });
 const n=params.length,step=key==='3.2.27/2'?1:max<2?.001:max<50?.01:.1;
 params.push([label('Trial '+trial,u),Math.round(max*.25/step)*step,step,max,step]);
 if(key==="3.2.27/7"){params[1][3]=2;params[2][2]=4;params[3][2]=.75;}
 if(key==="3.2.28/9")params[1][2]=9.1;
 const special={'3.2.11/7':108,'3.2.27/0':400*Math.PI,'3.2.27/1':972*Math.PI,'3.2.27/2':3600*Math.PI,'3.2.27/3':200*Math.PI,
  '3.2.27/5':12*Math.PI,'3.2.27/6':2.25*Math.PI,'3.2.28/10':120};
 const y=special[key]??values[0][1]*(values[0][0].includes('π')?Math.PI:1);
 const t='@'+n;
 const commands=['f(x)='+f,'g(x)='+g,'A=('+t+',f('+t+'))','B=('+t+',g('+t+'))','s=Segment(A,B)'];
 const readouts=[['First measure','f('+t+')'],['Second measure','g('+t+')'],['Difference','f('+t+')-g('+t+')']];
 let note='Adjust the horizontal trial value to match the two vertical measures. Check that dimensions are physically possible.';
 if(key==='3.2.18/7'){
  commands.push('l:x=@1/10');note='The slant length in centimetres marks the radius limit. Check whether the curves meet before the vertical line.';
 }
 if(key==='3.2.22/8')note+=' The printed volume has square units. This model interprets it as cubic millimetres.';
 if(key==='3.2.26/4')readouts.push(['Trial surface (cm²)','2*(@1*@2+(@1+@2)*@5)-2*@3*@4+pi*@3*(@4+@3)']);
 if(key==='3.2.26/5')readouts.push(['Trial surface (cm²)','2*(@1*@2+(@1+@2)*@3)-pi*@4^2/2+@3*(2*@4+pi*@4/2)']);
 if(key==='3.2.27/7')readouts.push(['Trial volume','pi*(@3+@1)^2*(2*(@3+@1)+sqrt((@2*@3)^2-(@3+@1)^2))/3']);
 if(key==='3.2.28/9')readouts.push(['Trial volume (cm³)','pi*@2^2*sqrt(@1^2-@2^2)/3']);
 return {kind:'construction',desc:'Matching measures',axes:true,independentAxes:true,commands,readouts,params,bounds:[-.1*max,1.1*max,-.1*y,1.6*y],note};
}
