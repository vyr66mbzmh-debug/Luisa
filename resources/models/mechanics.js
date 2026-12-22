const param=(label,v)=>[label,v,Math.min(0,v*2),Math.max(10,Math.abs(v)*2),.1];
function path(label,tracks,target){
 const params=[],commands=[],readouts=[];
 let right=0,top=1;
 for(const [i,[h,u,a,delay=0]] of tracks.entries()){
  const j=3*i,f='fg'[i],x=delay?'(x-'+delay+')':'x',time=a<0?(u+Math.sqrt(u*u-2*a*h))/-a:12;
  right=Math.max(right,time+delay);top=Math.max(top,h+(u>0?u*u/(-2*a):0));
  const name=tracks.length>1?' '+(i?'B':'A'):'';
  params.push(param('Starting position'+name+' (m)',h),param('Initial velocity'+name+' (m/s)',u),param('Acceleration'+name+' (m/s²)',a));
  commands.push(f+'(x)=If(x>='+delay+',@'+j+'+@'+(j+1)+'*'+x+'+@'+(j+2)+'*'+x+'^2/2)');
 }
 if(target!=null){commands.push('l: y=@'+params.length);params.push(param('Target position (m)',target));top=Math.max(top,target)}
 const k=params.length;
 params.push(['Time (s)',0,0,Math.ceil(right*1.2),.01]);
 for(let i=0;i<tracks.length;i++){
  const y='fg'[i]+'(@'+k+')';
  commands.push('P_'+i+'=(@'+k+','+y+')');readouts.push(['Position '+(i?'B':'A')+' (m)',y],['Velocity '+(i?'B':'A')+' (m/s)','@'+(3*i+1)+'+@'+(3*i+2)+'*(@'+k+'-'+(tracks[i][3]||0)+')']);
 }
 return {kind:'construction',label,params,commands,readouts,desc:'Position against time',bounds:[-right*.1,right*1.2,-top*.3,top*1.35],axes:true,independentAxes:true,
  note:'The horizontal axis shows time in seconds. Follow the height or displacement until the end of the motion. The gradient gives the velocity.'};
}
function velocity(label,u,v,third,mode='t'){
 const fixedTime=mode!=='a',scale=mode==='km'?'3.6':'1',time=fixedTime?third:(v-u)/third;
 const t=fixedTime?'@2':'((@1-@0)/@2)',speed='(@1/'+scale+')';
 return {kind:'construction',label,desc:'Velocity against time',axes:true,independentAxes:true,
  params:[param('Initial velocity (m/s)',u),param(mode==='km'?'Final speed (km/h)':'Final velocity (m/s)',v),
   fixedTime?['Time (s)',third,.1,third*2,.1]:['Acceleration (m/s²)',third,Math.min(2*third,third/2),Math.max(2*third,third/2),.1]],
  commands:['A=(0,@0)','B=('+t+','+speed+')','p=Segment(A,B)'],
  features:['s=Polygon((0,0),A,B,('+t+',0))'],readouts:[['Time (s)',t],['Acceleration (m/s²)','('+speed+'-@0)/'+t],['Displacement (m)','(@0+'+speed+')*'+t+'/2']],
  bounds:[-time*.1,time*1.5,-1,Math.max(u,v/Number(scale))*1.5],note:'Read time horizontally and velocity vertically. Compare the gradient with the signed area.'};
}
function cruise(label,n){
 const [acc,v,total,down,dist,trial,limit]={
  11:[30,22,120,null,2145,30,89],14:[15,30,null,25,2400,30,120],15:[20,12,null,40,4200,100,450],16:[15,10,null,null,480,5,16]
 }[n];
 const time=n===16?'4*@3':'@3',decel=n===16?'@3':total?'(@4-@0-@3)':'@4',peak=n===15?'(@1*@0)':'@1';
 const x='(@0+'+time+')',end=x+'+'+decel;
 const params=[['Acceleration time (s)',acc,1,total?30:2*acc,1],param(n===15?'Acceleration (m/s²)':'Top speed (m/s)',n===15?.6:v),param('Total distance (m)',dist),
  [n===16?'Trial braking time (s)':'Trial cruise time (s)',trial,.5,limit,.5]];
 if(n!==16)params.push(total?['Total time (s)',total,total,240,1]:param('Braking time (s)',down));
 return {kind:'construction',label,params,axes:true,independentAxes:true,desc:'Accelerate, cruise and brake',
  commands:['A=(0,0)','B=(@0,'+peak+')','C=('+x+','+peak+')','D=('+end+',0)','p=PolyLine(A,B,C,D)'],
  features:['q=Polygon(A,B,C,D)'],readouts:[['Total time (s)',end],['Area (m)','Area(q)'],['Area minus given distance (m)','Area(q)-@2']],
  bounds:[-4,Math.max(total||0,acc+limit*(n===16?5:1)+(down||0))*1.1,-1,1.4*v],note:'Time is in seconds and speed in metres per second. Adjust the trial duration to match the area to the stated distance.'};
}
export function mechanics(slide,label,source){
 const n=+slide.sourceSlide;
 if(/^mech-y1-c09-/.test(slide.id)){
  const motion={20:[4,7.5,40],21:[8,2,-1.5,'a'],22:[0,45,30,'km'],23:[16,0,40],29:[3,18,5,'a']}[n];
  if(motion)return [velocity(label,...motion),...(n===29?[path(label,[[0,13,-4]],20)]:[])];
  if([11,14,15,16].includes(n))return [cruise(label,n)];
  if(n===31)return [/^11\./.test(source)?path(label,[[0,12,-5]],8):path(label,[[0,14,-4]],22.5)];
  if(n===36)return [path(label,[[1.4,0,-9.8]])];
  if(n===37)return [path(label,[[7,21,-9.8]])];
  if(n===38)return [path(label,[[0,20,-9.8]],10)];
  if(n===39)return [path(label,[[50,2,-9.8],[0,20,-9.8]])];
  if(n===40&&/^10\./.test(source))return [path(label,[[0,24.5,-9.8]],21)];
  if(n===41)return [path(label,[[46,-5,-9.8],[0,18,-9.8]])];
  if(n===42)return [{kind:'construction',label,axes:true,desc:'Rebound heights',bounds:[-1,13,-1,12],
   params:[param('Release height (m)',10),['Speed retained',.75,0,1,.01],['Bounce',1,0,10,1]],
   commands:['f(x)=@0*@1^(2*x)','P=(@2,f(@2))'],readouts:[['Height (m)','f(@2)']],note:'Each bounce scales the speed. How does that affect the next maximum height?'}];
 }
 return [];
}
