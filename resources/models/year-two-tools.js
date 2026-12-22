export const variable=(name,x=1,min=-10,max=10,step=.1)=>[name,x,min,max,step];
export const integer=(name,x=1,min=1,max=20)=>[name,x,min,max,1];
export function model(desc,params,commands,bounds,note,readouts=[],features=[],independentAxes=false){
 return {kind:'construction',desc,params,commands,bounds,note,readouts,features,axes:true,independentAxes};
}
export function plot(desc,law,bounds=[-6,6,-10,10],opts={}){
 const {start=1,extra=[],features=[],params=[],note='Trace the graph and check the selected input against the printed conditions.',readouts=[],name='x'}=opts;
 const l=opts.lo??bounds[0],r=opts.hi??bounds[1],step=opts.step??.01;
 const x=variable(name,start,l,r,step),commands=['f(x)='+law,'u: x=@0','P=(@0,0)',...extra];
 return model(desc,[x,...params],commands,bounds,note,[['Value','f(@0)'],...readouts],features,true);
}
