import {model,knob,vec,segment} from './dynamics-tools.js';
import {trial,forces,resolve} from './dynamics-forces.js';

// Each row lists x, y, signed force magnitude and direction from +x.
// Arrow lengths are scaled independently of the physical lever arms.
function moments(width,scale,rows,params=[],pivot=[0,0],objects=[],note=''){
 if(!params.length){
  params=[knob('First force scale',1,1.5,0,.01)];
  rows=rows.map((r,i)=>i?r:[r[0],r[1],'@0*('+r[2]+')',r[3]]);
 }
 const [p,q]=pivot;
 const commands=['P=('+p+','+q+')',...objects],measures=[];
 for(const [i,[x,y,v,a]] of rows.entries()){
  const [u,w]=resolve(v,a);
  const rx='('+x+'-('+p+'))',ry='('+y+'-('+q+'))';
  commands.push(vec('force'+i,x+'+('+u+')*'+scale,y+'+('+w+')*'+scale,x,y));
  measures.push(['Clockwise moment '+(i+1),ry+'*('+u+')-'+rx+'*('+w+')']);
 }
 measures.push(['Total clockwise moment',measures.map(([,v])=>'('+v+')').join('+')]);
 return model('Moments about P',params,[-width,width,-width*.75,width*.75],commands,measures,
  note||'Arrow lengths represent force. Clockwise moments are positive. The diagram can be rotated as a whole without changing a moment.');
}
function rod(len,p,loads,scale,params=[]){
 const m=moments(typeof len==='number'?len:10,scale,loads.map(([x,v,a=90])=>[x,0,v,a]),params,[p,0],[segment('rod',len,0)]);
 const l=typeof len==='number'?len:12;
 m.bounds=[-.12*l,1.12*l,-.52*l,.52*l];
 return m;
}
function beam(l,a,b,loads,params=[],units='kg',scale=l/350){
 const g=units==='kg'?9.8:1;
 if(!params.length){
  params=[knob('First load scale',1,2)];
  loads[0][1]='@0*('+loads[0][1]+')';
 }
 const commands=[segment('beam',l,0),'P=('+a+',0)'];
 if(b!==null)commands.push('Q=('+b+',0)');
 const total=loads.map(([,w])=>'('+w+')').join('+');
 const moment=loads.map(([x,w])=>'('+w+')*(('+x+')-('+a+'))').join('+');
 const right='('+moment+')/(('+b+')-('+a+'))';
 const left=b===null?'('+total+')':'(('+total+')-'+right+')';
 const features=[vec('supportP',a,left+'*'+scale,a,0)];
 const measures=[['Clockwise moment about P','('+moment+')*'+g],['Reaction at P',left+'*'+g]];
 if(b!==null){
  features.push(vec('supportQ',b,right+'*'+scale,b,0));
  measures.push(['Reaction at Q',right+'*'+g]);
 }
 loads.forEach(([x,w],i)=>commands.push(vec('load'+i,x,'-('+w+')*'+scale,x,0)));
 return model('Beam and loads',params,[-l*.14,1.14*l,-l*.55,l*.55],commands,measures,
  'The supports are marked from the left end. '+(b===null?'Balance the moment for equilibrium.':'A zero reaction marks tipping. A negative reaction cannot be supplied by a support below.'),features);
}
const pos=(l,v=l/2)=>trial('centre of mass',v,l);
const weight=(v=40,h=200)=>trial('weight',v,h);
function starter(){
 return [model('Right triangle',[knob('Angle',40,75,5)],[-2,13,-2,13],['A=(0,0)','B=(10,0)','C=(10,10*tan(@0°))','tri=Polygon(A,B,C)'],[['Hypotenuse','Distance(A,C)']]),
  model('Unknown side',[knob('Angle',65,85,5)],[-2,15,-2,10],['A=(0,0)','B=(13.2,0)','C=(13.2*cos(@0°)^2,13.2*cos(@0°)*sin(@0°))','tri=Polygon(A,B,C)'],[['Opposite side','Distance(B,C)']])];
}
function quick(q){
 switch(q){
 case 1:return moments(18,.45,[[0,10,20,0]],[],[0,0],[segment('arm',0,10)]);
 case 2:return moments(8,.25,[[0,0,20,65]]);
 case 3:return moments(11,.45,[[0,5,10,30]],[],[0,0],[segment('arm',0,5)]);
 case 4:return moments(6,.25,[[0,2,10,120]],[],[0,0],[segment('arm',0,2)]);
 case 5:return moments(6,.45,[[0,3,5,155]],[],[0,0],[segment('arm',0,3)]);
 }
}
function totals(q){
 switch(q){
 case 1:return moments(22,.55,[[0,10,20,0],[15,0,10,90]],[],[0,0],[segment('first',0,10),segment('second',15,0)]);
 case 2:return rod(4,3,[[0,5],[2,-4],[4,3]],.25);
 case 3:return rod(4,1,[[0,-490],[4,-294]],.003);
 case 4:return rod('@0',4,[['@0',-294]],.01,[trial('x',8,11,4.1)]);
 }
}
export function momentsModels(group,n,source){
 if(group!=='b4')return;
 const q=Number(source.match(/^\d+/)?.[0]);
 switch(n){
 case 2:return q===1?starter():forces([[0,'@0'],[0,'@0'],[0,'-0.8*9.8'],[0,'-1.4*9.8']],23,[trial('tension',8,20)]);
 case 3:return model('Door handle',[trial('distance from hinge',.8,1.2),trial('push',10,30)],[-.2,1.5,-.3,1.4],
  [segment('door',1.2,0),vec('force','@0','@1/25','@0',0)], [['Turning moment','@0*@1']],'Compare the same perpendicular push at different distances.');
 case 4:case 21:return beam(1,.25,.75,[[.5,1]],[], 'kg',.4);
 case 6:return quick(q);
 case 7:return moments(5,.25,[[-2,0,5,90],['2*cos(55°)','-2*sin(55°)',8,75]],[],[0,0],[segment('first',-2,0),segment('second','2*cos(55°)','-2*sin(55°)')]);
 case 8:{
  const m=moments(8,.2,[[5,3,12,180]],[knob('Pivot x',0,5),knob('Pivot y',3,3)],['@0','@1'],['frame=Polygon((0,0),(5,0),(5,3),(0,3))'],'Move the pivot to each corner.');
  m.bounds=[-1,6,-1,4];return m;
 }
 case 9:return moments(15,.6,[[-12,0,'@0',30]],[trial('F',6,12)],[0,0],[segment('bar',-12,0)]);
 case 10:return model('Weight on a beam',[trial('AC',.2,.6),trial('weight',20,50)],[-.08,.68,-.46,.1],
  ['A=(0,0)','B=(0.6,0)','C=(@0,0)','beam=Segment(A,B)',vec('weight','@0','-@1/125','@0',0)],
  [['Moment magnitude at A','@0*@1'],['Moment magnitude at B','(0.6-@0)*@1']],
  'Compare the two moments while varying the location of the mass.');
 case 11:return totals(q);
 case 12:return rod(7,4,[[0,5,80],[1,-6],[7,4,140]],.35);
 case 13:return moments(11,.7,[[-8,0,7,25],[-8,0,4,-35]],[],[0,0],[segment('arm',-8,0)]);
 case 14:return [
  rod(4,0,[[1,-3],[4,2]],.4),rod(4,3,[[0,4],[2,-2],[4,-3]],.35),rod(4,2,[[0,-7],[1,3],[4,4]],.24),
  rod(4,3,[[0,-4],[2,3],[4,2]],.35),rod(4,4,[[0,-1],[1,2],[2,3],[3,-4]],.35),rod(4,2,[[0,-3],[1,2],[3,-1],[4,2]],.4)];
 case 15:return rod('@0+5','@0+5',[[0,2],['@0',-4],['@0+2',5]],.7,[trial('d',2,6)]);
 case 16:return rod('6*@0','6*@0',[[0,6],['2*@0',-10],['5*@0',12]],.25,[trial('x',1,2,.1)]);
 case 17:return moments(310,.018,[[240,60,5000,90],[240,30,4000,0],[120,0,6000,-50]],[],[0,0],['ship=Polygon((0,0),(240,0),(240,60),(0,60))']);
 case 18:return moments(2,.00008,[['-cos(@0°)','sin(@0°)',6000,0],['-cos(@0°)/2','sin(@0°)/2',8000,-90]],
  [trial('inclination',45,89,1)],[0,0],[segment('bridge','-cos(@0°)','sin(@0°)')],'Take the length as one unit. Compare clockwise and anticlockwise moments per unit length.');
 case 19:return moments(180,.018,[[-120,20,2000,225],[-120,0,1100,-60]],[],[0,0],['barge=Polygon((-120,0),(0,0),(0,20),(-120,20))']);
 case 20:return moments(6,.0008,[['-4*cos(45°)','-4*sin(45°)','@0',90],['-2*cos(45°)','-2*sin(45°)',2500,-90]],
  [trial('F',900,2500)],[0,0],[segment('door','-4*cos(45°)','-4*sin(45°)')]);
 case 22:return beam(18,10,null,[[0,70],[9,20],[18,'@0']],[trial('mass at right',60,140)],'kg',.035);
 case 23:return beam(5,1,4,[[2.5,40],['@0',80]],[trial('distance AE',2,5)]);
 case 24:return beam(2,.2,'2-@0',[[1,50]],[trial('DB',.7,.9)]);
 case 25:return [1,2,1.5].map(a=>beam(5,a,4,[[2.5,20]],[],'N',.08));
 case 26:return beam(5,0,'@0',[[2.5,60],[5,40]],[trial('AC',4,5,1)]);
 case 27:return beam(5,0,3,[[2.5,15],['@0','@1']],[trial('AD',1,5),knob('Person mass',45,45,0,45)]);
 case 28:return beam(8,0,4.5,[[4,'@0'],[8,30]],[weight(500,2500)],'N',.003);
 case 29:return moments(2.5,.015,[[.75,'-1.5*sin(60°)','@0',0],[.375,'-0.75*sin(60°)',49,-90]],[trial('F',10,40)],[0,0],[segment('lever',.75,'-1.5*sin(60°)')]);
 case 30:return moments(13,.02,[['8*cos(70°)','8*sin(70°)',60,180],['4*cos(70°)','4*sin(70°)','9.8*@0',-90]],[trial('mass',24,60)],[0,0],[segment('ladder','8*cos(70°)','8*sin(70°)')]);
 case 31:return model('Two light rods',Array.from('ABCDE',(c,i)=>knob('Mass '+c,i+1,5,1,1)),[-4,4,-5,2],
  ['O=(0,0)','P=(2,-2.5)',segment('rod',2,0,-3,0),segment('link',2,0,2,-2.5),segment('lower',3,-2.5,0,-2.5),
   ...[-3,-1,0,1,3].map((x,i)=>vec('load'+i,x,(i<2?'0':'-2.5')+'-@'+i+'/3',x,i<2?0:-2.5))],
  [['Top clockwise moment','9.8*(2*(@2+@3+@4)-3*@0-@1)'],['Lower clockwise moment','9.8*(@4-2*@2-@3)']],'Use each mass once and balance both rods.');
 case 33:return beam(3,.8,2.4,[['@0',4.5]],[pos(3)],'kg',.15);
 case 34:return beam(4.8,0,4.8,[['@0',24],[1.4,15]],[pos(4.8)],'kg',.04);
 case 35:return [beam(10,5,null,[[0,30],['5+@0',50]],[trial('x',2,5)]),beam(10,5,null,[[0,30],[9,50],['@0',25]],[pos(10)])];
 case 36:return beam(25,6,20,[[10,80],['@0','@1']],[trial('x',4,25),weight(60,300)],'N',.03);
 case 37:return rod(4,0,[['@0',-100],[4,80,150]],.015,[pos(4)]);
 case 38:return moments(7,.02,[['5*cos(40°)','5*sin(40°)',30,140],['@0*cos(40°)','@0*sin(40°)',120,-90]],[pos(5)],[0,0],[segment('beam','5*cos(40°)','5*sin(40°)')]);
 case 40:return beam(16,5,14,[[8,45],[0,'@0']],[trial('mass at A',50,100)]);
 case 41:return beam(10,3,8,[['@0',40],[0,25]],[pos(10)],'N',.05);
 case 42:return beam(15,2,12,[['@0','@1'],['@2',50]],[pos(15),trial('beam mass',50,120),knob('Child position',0,15)]);
 case 43:return beam(10,0,7,[[5,100],['@0',80]],[trial('position',4,10)],'kg',.02);
 case 44:return beam(8,1,6,[['@0',1],['@1',.75]],[pos(8),knob('Load position',8,8,4,4)],'kg',1.4);
 case 45:return beam(14,4,8,[[7,'@0'],['@1','@2']],[weight(200,500),knob('End position',0,14,0,14),knob('Load',180,400)],'N',.01);
 }
}
