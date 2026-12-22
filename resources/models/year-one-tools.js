import {graph} from './worksheet-algebra.js';
export const knob=(title,v,min=-10,max=10,step=.1)=>[title,v,min,max,step];
export const build=(desc,params,commands,bounds,features=[],readouts=[],axes=false)=>({kind:'construction',desc,params,commands,bounds,features,readouts,axes});
export function plot(desc,law,params=[knob('Input',1)],bounds=[-10,10,-15,15],extra=[],features=[]){
 return {...build(desc,params,['f(x)='+law,'P=(@0,f(@0))',...extra],bounds,features,[['Value','f(@0)']],true),independentAxes:true};
}
export const xy=(a,b)=>'('+a+','+b+')';
export const formula=s=>graph(s);
export function assign(entry,label){
 if(!entry)return [];
 return [entry].flat().flatMap((m,i)=>m?[{...m,label:Array.isArray(entry)?label+' · '+(i+1):label}]:[]);
}
