// Model formulae and slide-specific quantities are authored here. Prompt
// strings select question groups only, never GeoGebra instructions.
export function model(desc,params,bounds,commands,readouts=[],note='',features=[],axes=false,independentAxes=false){
 return {kind:'construction',desc,params,bounds,commands,readouts,note,features,axes,independentAxes};
}
export const graph=(...args)=>({...model(...args),axes:true,independentAxes:true});
export const knob=(name,v,max,min=0,step=(max-min)/500)=>[name,v,min,max,step];
export const angle=(name,v)=>knob(name,v,180,-180,.5);
export const time=(max,v=0)=>knob('Time',v,max);
export const vec=(name,x,y,a=0,b=0)=>name+'=Vector(('+a+','+b+'),('+x+','+y+'))';
export const segment=(name,x,y,a=0,b=0)=>name+'=Segment(('+a+','+b+'),('+x+','+y+'))';
export const sym=(r)=>[-r,r,-r,r];
export function arrows(label,p,x,y,r,extra=[],note=''){
 return model(label,p,sym(r),[vec('u',x,y)],
  [['Horizontal component',x],['Vertical component',y],['Magnitude','sqrt(('+x+')^2+('+y+')^2)'],...extra],
  note,[segment('horizontal',x,0),segment('vertical',x,y,x,0)],true);
}
export function components(i,j){
 const r=Math.max(Math.abs(i),Math.abs(j))*1.3;
 return arrows('Vector components',[knob('i component',i,r,-r),knob('j component',j,r,-r)],'@0','@1',r,
  [['Angle with i in degrees','acos(@0/sqrt(@0^2+@1^2))*180/pi'],['Angle with j in degrees','acos(@1/sqrt(@0^2+@1^2))*180/pi']]);
}
export function polar(r,a){
 return arrows('Resolve a vector',[knob('Magnitude',r,1.25*r),angle('Direction',a)],'@0*cos(@1°)','@0*sin(@1°)',1.4*r,[],
  'Direction is measured anticlockwise from the positive horizontal axis.');
}
export const path=(name,points)=>name+'=Polyline('+points.map(v=>'('+v.join(',')+')').join(',')+')';
