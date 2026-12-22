import {study} from './studies.js';

// A complete pair, exponent, then known inputs (positive) and known
// outputs (negative). The sign is a tag, never a negative measurement.
const rows={
 '2.9.03':[
  ['xy',3,270,2,5],['LN',4,1280,3,3],['BA',9,90,.5,25],['BA',4,8,2,.5],['wh',4,15,.5,64],
  ['VA',2,400,3,-6250],['xy',8,64,1/3,-128]
 ],
 '2.9.05':[
  ['xy',80,100,1,50],['gf',5,15,1,2,-24,25],['ba',4,40,2,7],['tw',2,3,2,4,-48,10],
  ['xy',3,540,3,5],['dc',25,1,.5,121],['nm',27,4.5,1/3,-6],['xy',343,42,1/3,27,-30,-60]
 ],
 '2.9.09':[
  ['xy',2,10,-2,5],['xy',3,5,-3,10],['BA',9,90,-.5,25],['Vh',8,3,-2,4],['CB',16,18,-.5,.36],
  ['xy',6,20,-3,-67.5],['xy',8,4,-1/3,-.8]
 ],
 '2.9.11':[
  ['xy',8,20,-1,40],['ba',8,10,-1,5,-4,32],['gf',3,100,-2,5],['tw',2,250,-2,5,-10,25],
  ['xy',3,20,-3,10],['qp',36,12,-.5,16],['nm',27,10/3,-1/3,-1.25],['xy',125,16,-1/3,8,-20,-10]
 ],
 '2.9.12':[
  [['Length (cm)','Weight (g)'],25,6,1,30],['xT',12,300,1],['xT',12,300,1,15],['mT',250,300,1,400],['RT',12,72,2,15],
  [['Height (cm)','Clay (cm³)'],10,500,3,20]
 ],
 '2.9.13':[
  ['fS',8,125,-1],['fS',8,125,-1,4],[['Radius (cm)','Pressure (Pa)'],2,40,-1,-50],
  [['Distance (miles)','Diesel (litres)'],320,36,-1,200],['tp',.8,42.8,-1,-23.6],['xI',6,2400,-2,15],['xI',6,2400,-2,-600]
 ],
 '2.9.14':[
  ['xy',8,40,1],['tF',4,2.5,-1],['qp',3,90,2],['xy',5,2500,3],null,['xy',4,.5,.5,64],['wd',.5,12,-2],
  ['LT',16,25,-.5,-10],['td',4,40,2,7],['xy',1,100,-2,10,20]
 ]
};
function size(label,n){
 const step=n===10/3?1/3:n>=100&&Number.isInteger(n)?1:n>=1&&Number.isInteger(n*10)?.1:.01;
 return [label,n,step,2*n,step];
}
const scale=v=>10**Math.floor(Math.log10(v));
const axes=(a,b,s,t)=>'One horizontal unit represents '+s+' of '+a+'. One vertical unit represents '+t+' of '+b+'.';
function power(id,idx,[[a,b],x,y,p,...given]){
 const sx=scale(Math.max(x,...given.map(n=>n>0?n:x*(-n/y)**(1/p))));
 const sy=scale(Math.max(y,...given.map(n=>n>0?y*(n/x)**p:-n)));
 const params=[size(a,x),size(b,y)];
 const expr=n=>n===1/3?'(1/3)':n===-1/3?'(-1/3)':'('+n+')';
 const k='(@1/@0^'+expr(p)+')';
 const commands=['A=(@0/'+sx+',@1/'+sy+')','f(x)='+k+'*('+sx+'*x)^'+expr(p)+'/'+sy];
 const readouts=[['Constant',k]],features=[];
 given.forEach((n,i)=>{
  const input=n>0,v='@'+(i+2),u='uvw'[i];
  params.push(size('New '+(input?a:b)+(given.length>1?' '+(i+1):''),Math.abs(n)));
  commands.push(u+': '+(input?'x=':'y=')+v+'/'+(input?sx:sy));
  const result=input?k+'*'+v+'^'+expr(p):'('+v+'/'+k+')^'+expr(1/p);
  readouts.push([(input?b:a)+(given.length>1?' '+(i+1):''),result]);
  features.push('P_'+i+'=('+(input?v:result)+'/'+sx+','+(input?result:v)+'/'+sy+')');
 });
 if(id==='2.9.14'&&idx===9)commands.push('B=(2/'+sx+',25/'+sy+')','C=(5/'+sx+',4/'+sy+')');
 return {kind:'construction',desc:p>0?'Direct proportion':'Inverse proportion',params,commands,features,readouts,axes:true,
  bounds:[-1,11,-1,11],note:axes(a,b,sx,sy)+' Check how the marked pair fixes the curve.'};
}

function speed(idx){
 const [d,u,t,v,out]=[[100,'km',2,'h'],[175,'km',5,'h'],[45,'m',9,'s'],[155,'m',10,'s'],
  [200,'km',120,'min','km/h'],[75,'km',90,'min','km/h'],[500,'cm',20,'s','m/s'],[6,'m',1,'min','m/s'],
  [8400,'m',150,'min','km/h'],[480,'cm',2,'min','m/s']][idx-19];
 const unit=out||u+'/'+v;
 const ratio=({km:1000,m:1,cm:.01})[u]/({h:3600,min:60,s:1})[v]*(unit==='km/h'?3.6:1);
 const sx=scale(t),sy=scale(d);
 return {kind:'construction',desc:'Distance against time',params:[size('Distance ('+u+')',d),size('Time ('+v+')',t)],
  commands:['O=(0,0)','P=(@1/'+sx+',@0/'+sy+')','s=Segment(O,P)'],features:['A=(x(P),0)','r=Segment(O,A)','v=Segment(A,P)'],
  readouts:[['Speed ('+unit+')','@0/@1*'+Number(ratio.toPrecision(12))]],bounds:[-1,11,-1,11],axes:true,
  note:'One horizontal unit is '+sx+' '+v+'. One vertical unit is '+sy+' '+u+'. Convert the rise and run to the requested units.'};
}
function convertSpeed(idx){
 const value=[54,90,45,126,10,2.5,30,7.5,14,1][idx],km=idx<4||idx===9;
 const from=km?'km/h':'m/s',to=km?'m/s':'km/h';
 const params=[size(idx===9?'Trial x ('+from+')':from,value)];
 const commands=['f(x)='+(km?'x/3.6':'3.6*x'),'u: x=@0'];
 if(idx===8){params.push(size('Limit (km/h)',50));commands.push('v: y=@1')}
 if(idx===9)params[0][3]=120;
 const max=idx===9?120:1.3*value;
 return {kind:'construction',desc:from+' to '+to,params,commands,axes:true,bounds:[-1,max,-1,max*(km?1/3.6:3.6)],
  readouts:[[to,'f(@0)']],note:'Read '+from+' horizontally and '+to+' vertically. Compare the distances covered in the same time.'};
}
function revision(idx){
 if(idx<4){
  const [n,from,to,factor]=[[725,'cm','m',.01],[1.3,'litres','ml',1000],[13,'m²','cm²',10000],[540000,'cm³','m³',.000001]][idx];
  return study('conversion',[n],{scale:factor,desc:from+' → '+to,controls:[from],to});
 }
 if(idx===9||idx===10){
  const km=idx===10;
  return study('conversion',[km?660:18],{scale:km?1/3.6:3.6,desc:'Convert speed',controls:[km?'km/h':'m/s'],to:km?'m/s':'km/h'});
 }
}
export function worksheetRates(id,idx){
 const measure=measures[id]?.[idx];if(measure)return measurePlot(id,idx,measure);
 if(id==="3.10.24"&&idx===9)return {kind:"construction",desc:"Pressure and area",axes:true,params:[["Trial force (N)",10,1,20,1],["Trial area (m²)",1,.1,4,.1]],
  commands:["f(x)=If(x>0,@0/x)","P=(@1,f(@1))"],bounds:[-.2,5,-1,20],independentAxes:true,readouts:[["Pressure (Pa)","f(@1)"]],
  note:"Keep the force fixed. Compare pressure on the vertical axis for small and large contact areas."};
 if(id==='2.9.14'&&idx===4)return {kind:'construction',desc:'Inverse proportion',params:[['Trial k',1,.1,20,.1]],
  commands:['f(x)=@0/x'],axes:true,bounds:[-8,8,-6,6],note:'Move the constant of proportionality and check the behaviour close to the axes.'};
 const row=rows[id]?.[idx];if(row)return power(id,idx,row);
 if(id==='3.10.11'&&idx>=19)return speed(idx);
 if(id==='3.10.20')return convertSpeed(idx);
 if(id==='3.10.32')return revision(idx);
}

// Each row gives quantities from the prompt, an expression for the input
// quantity, its output, and useful initial axis limits. The gradient is
// density (mass/volume), pressure (force/area), or speed (distance/time).
const measures={
 '3.10.24':[
  ['kg',[['Volume (m³)',3],['Mass (kg)',21420]],'@0','@1',4,25000],
  ['g',[['Mass (g)',135],['Volume (cm³)',150]],'@1','@0',180,180],
  ['g',[['Density (g/cm³)',19.5],['Volume (cm³)',18]],'@1','@0*@1',25,450],
  ['g',[['Mass (g)',3000],['Density (g/cm³)',7.5]],'@0/@1','@0',500,3500],
  ['N',[['Force (N)',80],['Area (m²)',10]],'@1','@0',15,100],
  ['N',[['Pressure (Pa)',8],['Area (m²)',.25]],'@1','@0*@1',.5,3],
  ['N',[['Force (N)',200],['Pressure (Pa)',40]],'@0/@1','@0',7,250],
  ['kg',[['Length (m)',7],['Width (m)',5],['Height (m)',3],['Density (kg/m³)',1.3]],'@0*@1*@2','@0*@1*@2*@3',130,170],
  ['cm',[['Force (N)',70],['Area (cm²)',20],['Extra force (N)',10],['Extra area (cm²)',10]],'@1','@0',35,100],
  null,
  ['kg',[['Mass 1 (kg)',1500],['Density 1 (kg/m³)',7000],['Mass 2 (kg)',1000],['Density 2 (kg/m³)',8000]],'@0/@1+@2/@3','@0+@2',.45,3000],
  ['g',[['Density A (g/cm³)',.7],['Density B (g/cm³)',1.6],['Mass A (g)',140],['Mass B (g)',128]],'@2/@0+@3/@1','@2+@3',320,320]
 ],
 '3.10.26':[
  ['g',[['Cube edge (cm)',3],['Mass (g)',62.1]],'@0^3','@1',35,80],
  ['g',[['Radius (cm)',5],['Height (cm)',8],['Density (g/cm³)',1.25]],'pi*@0^2*@1','pi*@0^2*@1*@2',750,900],
  ['kg',[['Radius (m)',1.2],['Mass (kg)',15000]],'4*pi*@0^3/3','@1',10,18000],
  ['kg',[['Mass (kg)',2.6],['Density (kg/m³)',1.3],['Cross-section (m²)',.8]],'@0/@1','@0',3,4,['Length (m)','x(P)/@2']],
  ['g',[['Length (cm)',8],['Width (cm)',4],['Density (g/cm³)',1.1],['Mass (g)',228.8]],'@3/@2','@3',250,270,['Height (cm)','x(P)/(@0*@1)']],
  ['g',[['Cube edge (cm)',6],['Cube mass (g)',561.6],['Cylinder mass (g)',1176],['Radius (cm)',3]],'@2*@0^3/@1','@2',550,1400,['Cylinder height (cm)','x(P)/(pi*@3^2)']],
  ['g',[['Aluminium (g)',120],['Copper (g)',380],['Aluminium (g/cm³)',2.7],['Copper (g/cm³)',8.9]],'@0/@2+@1/@3','@0+@1',110,600],
  ['g',[['Chocolate (g/cm³)',.71],['Milk (g/cm³)',1.03],['Chocolate (ml)',50],['Milk (ml)',200]],'@2+@3','@0*@2+@1*@3',300,300],
  ['g',[['Radius (cm)',4],['Cone height (cm)',10],['Wood (g/cm³)',1.5],['Toy (g/cm³)',6.1]],'pi*@0^2*(@1+2*@0)/3','pi*@0^2*(@1+2*@0)*@3/3',350,2100,
   ['Metal (g/cm³)','(y(P)-pi*@0^2*@1*@2/3)/(2*pi*@0^3/3)']]
 ],
 '3.10.32':{
  4:['N',[['Pressure (Pa)',60],['Area (m²)',1.5]],'@1','@0*@1',2,110],
  5:['g',[['Mass (g)',56.84],['Density (g/cm³)',2.8]],'@0/@1','@0',25,70],
  6:['km',[['Start (hours)',9.5],['End (hours)',11],['Distance (km)',114]],'@1-@0','@2',2,135],
  7:['km',[['Hours',5],['Minutes',45],['Speed (km/h)',625]],'@0+@1/60','(@0+@1/60)*@2',7,4200],
  8:['km',[['Distance (km)',492],['Speed (km/h)',220]],'@0/@1','@0',3,600,['Time (min)','60*x(P)']],
  11:['km',[['Start (hours)',10.5],['End (hours)',12.5],['AB (km)',38],['First speed (km/h)',57],['BC (km)',108]],
   '@1-@0-@2/@3','@4',2,140],
  12:['g',[['Height (cm)',15],['Mass (g)',768],['Density (g/cm³)',3.2]],'@1/@2','@1',300,900,['Radius (cm)','sqrt(x(P)/(pi*@0))']]
 }
};
function measurePlot(id,idx,[key,items,x,y,xMax,yMax,extra]){
 const [a,b,k]={
  kg:['Volume (m³)','Mass (kg)','Density (kg/m³)'],g:['Volume (cm³)','Mass (g)','Density (g/cm³)'],
  N:['Area (m²)','Force (N)','Pressure (Pa)'],cm:['Area (cm²)','Force (N)','Pressure (N/cm²)'],
  km:['Elapsed time (h)','Distance (km)','Speed (km/h)']
 }[key];
 const params=items.map(pair=>size(...pair));
 if(key==='km'&&(idx===6||idx===11)){
  params[0][2]=params[0][1]-.25;params[0][3]=params[0][1]+.25;params[0][4]=.05;
  params[1][2]=params[1][1]-.25;params[1][3]=params[1][1]+.25;params[1][4]=.05;
  if(idx===11){params[2][3]=45;params[3][2]=45}
 }
 if(key==='km'&&idx===7){params[0][4]=1;params[0][2]=1;params[1][4]=1;params[1][2]=0;params[1][3]=59}
 const commands=['O=(0,0)','P=('+x+','+y+')','u=Line(O,P)'];
 const features=['A=(x(P),0)','s=Segment(O,A)','t=Segment(A,P)'];
 const readouts=[[a,'x(P)'],[b,'y(P)'],[k,'y(P)/x(P)']];
 if(extra)readouts.push(extra);
 if(key==='cm'){
  commands.push('Q=(@1+@3,@0+@2)','v=Line(O,Q)');readouts.push(['New pressure (N/cm²)','y(Q)/x(Q)']);
 }
 if(id==='3.10.24'&&idx===10)commands.push('Q=(@0/@1,@0)','R=(@2/@3,@2)');
 if(id==='3.10.24'&&idx===11)commands.push('Q=(@2/@0,@2)','R=(@3/@1,@3)');
 if(id==='3.10.26'&&idx===5)commands.push('Q=(@0^3,@1)');
 if(id==='3.10.26'&&idx===6)commands.push('Q=(@0/@2,@0)','R=(@1/@3,@1)');
 if(id==='3.10.26'&&idx===7)commands.push('Q=(@2,@0*@2)','R=(@3,@1*@3)');
 if(id==='3.10.26'&&idx===8){
  params[2][3]=2;params[3][2]=3;
  commands.push('Q=(pi*@0^2*@1/3,pi*@0^2*@1*@2/3)','R=P-Q');
 }
 return {kind:'construction',params,desc:k,axes:true,independentAxes:true,commands,features,readouts,
  bounds:[-.08*xMax,xMax,-.08*yMax,yMax],note:'Read '+a+' horizontally and '+b+' vertically. Which quantity is represented by the gradient?'};
}
