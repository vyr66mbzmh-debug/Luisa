import {model} from './book-geometry.js';
import {charts} from './book-data.js';

// Non-uniform scales are deliberate for statistical plots. Plot in a fixed
// rectangle and keep the original horizontal measurements on the controls.
const segment=(name,x,y,u,v)=>name+'=Segment(('+x+','+y+'),('+u+','+v+'))';
const fixed=x=>Number(x.toPrecision(10));
const frame=[-2,13,-1.3,8.5];
const axis=[segment('axisX',0,0,12,0),segment('axisY',0,0,0,7)];
const txt=(name,t,x,y)=>name+'=Text("'+t+'",('+x+','+y+'))';
function bar(name,x,y,w){
 return name+'=Polygon(('+x+',0),('+w+',0),('+w+','+y+'),('+x+','+y+'))';
}
export function plotData(id){
 if(!charts[id])return;
 const [kind,rows]=charts[id];
 if(kind==='curve'){
  const x0=rows[0][0],x1=rows.at(-1)[0],y1=rows.at(-1)[1];
  const X=x=>fixed((x-x0)*12/(x1-x0)),Y=y=>fixed(y*7/y1);
  const cmds=[...axis,txt('start',x0,0,-.5),txt('end',x1,12,-.5),txt('total',y1,-1,7)];
  // Interpolate only between control points on the printed curve.
  for(let i=1;i<rows.length;i++){
   const [x,y]=rows[i-1],[u,v]=rows[i];
   cmds.push(segment('curve'+i,X(x),Y(y),X(u),Y(v)));
  }
  cmds.push(segment('level',0,'7*@0/'+y1,12,'7*@0/'+y1),segment('reader','12*(@1-'+x0+')/'+(x1-x0),0,'12*(@1-'+x0+')/'+(x1-x0),7));
  return model('Cumulative frequency',[['Frequency',0,0,y1,1],['Reading',x0,x0,x1,.1]],frame,cmds,[],
   'Move the two guides to read the graph. Straight segments join the printed curve’s sample points.');
 }
 if(kind==='density'||kind==='shape'){
  // Several printed histograms leave the density scale unnumbered. Never
  // treat an arbitrary graphical height in those as an observed density.
  const min=id==='B03-1-28'?5:rows[0][0],max=rows.at(-1)[1],peak=Math.max(...rows.map(z=>z[2]));
  const X=t=>fixed((t-min)*12/(max-min));
  const cmds=[...axis,txt('start',min,0,-.6)];
  if(kind==='density')cmds.push(txt('peak',peak,-1,7));
  for(const [i,[l,r,h]] of rows.entries()){
   if(i===0&&l!==min)cmds.push(txt('left',l,X(l),-.6));
   cmds.push(bar('bar'+i,X(l),fixed(7*h/peak),X(r)),txt('edge'+i,r,X(r),-.6));
  }
  cmds.push(segment('cursor','12*(@0-'+min+')/'+(max-min),0,'12*(@0-'+min+')/'+(max-min),7),
   segment('level',0,'7*@1/100',12,'7*@1/100'));
  return model('Histogram',[['Horizontal reading',min,min,max,(max-min)/200],['Height (% of tallest bar)',0,0,100,.5]],frame,cmds,[],
   kind==='shape'?'Use the given information to calibrate the unnumbered density scale.':'Use the guides to compare the widths and heights of the bars.');
 }
 const discrete=kind==='discrete',cf=kind==='cf',nums=rows.map(r=>r.at(-1)),unknown=nums.includes(null);
 const max=Math.max(...nums)*(unknown?1.75:1.15);
 const width=12/rows.length;
 const params=[],cmds=[...axis],features=[];
 for(const [i,row] of rows.entries()){
  const label=discrete?String(row[0]):cf?'≤ '+row[1]:row[0]+' to '+row[1];
  const val=row.at(-1);
  params.push([val===null?'Trial x':label,val??0,0,Math.ceil(max),1]);
  const height='7*@'+i+'/'+fixed(max);
  cmds.push(bar('bar'+i,fixed((i+.15)*width),height,fixed((i+.85)*width)),
   txt('tick'+i,discrete?row[0]:row[1],fixed((i+.35)*width),-.65));
 }
 // Keep class counts distinct from the histogram or cumulative plot
 // requested as the student's answer.
 const title=cf?'Cumulative counts':'Frequency by group';
 return model(title,params,frame,cmds,features,discrete?'The horizontal labels give the number of mice. Vary the missing frequency.':
  'The labels show upper class limits. Compare the '+(cf?'cumulative counts.':'frequencies, using equal bar widths.'));
}
