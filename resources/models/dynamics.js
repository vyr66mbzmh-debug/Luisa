import {oblique} from './dynamics-oblique.js';
import {springs} from './dynamics-springs.js';
import {energyModels} from './dynamics-energy.js';
import {impactModels} from './dynamics-impact.js';
import {momentsModels} from './dynamics-moments.js';
import {statics} from './dynamics-statics.js';
import {forceModels} from './dynamics-forces.js';
import {vectors} from './dynamics-vectors.js';
import {projectile} from './dynamics-projectile.js';
import {kinematics} from './dynamics-motion.js';

function index(slide){
 const id=slide.id,n=Number(slide.sourceSlide),chapter=Number(slide.chapter);
 if(id==='moments-4c-q9')return ['b4',28];
 if(id==='moments-4d-q6')return ['b4',35];
 if(id.startsWith('mech-y1-'))return ['a'+chapter,n];
 if(id.startsWith('mech-y2-')){
  if(chapter!==4)return ['b'+chapter,n];
  return ['b4',id.endsWith('-door')?20:n+Number(n>=20)+Number(n>=27)+Number(n>=33)];
 }
 if(/^fm1-|^[1-5][ABCDMR]-/.test(id))return ['f'+chapter,n];
 return [];
}
export function dynamics(slide,label,source){
 const [group,n]=index(slide);
 if(!group||!source.trim())return [];
 const result=kinematics(group,n,source)||projectile(group,n)||vectors(group,n,source)||forceModels(group,n,source)||statics(group,n)||momentsModels(group,n,source)||impactModels(group,n,source,label)||energyModels(group,n,source)||springs(group,n)||oblique(group,n,source);
 if(!result)return [];
 const list=[result].flat();
 return list.map((m,i)=>({...m,label:list.length===1?label:label+' · '+(i+1)}));
}
