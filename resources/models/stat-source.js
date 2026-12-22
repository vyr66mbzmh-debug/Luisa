import {illustrations} from './stat-illustrations.js';
import {ruleModels} from './stat-rules.js';
import {sampleModels} from './stat-sampling.js';
import {eventModels} from './stat-probability.js';
import {fitModels} from './stat-fit.js';
import {momentModels} from './stat-moments.js';
import {scatterModels} from './stat-scatter.js';
import {dataModels} from './stat-data.js';
import {normalModels} from './stat-normal.js';
import {countModels} from './stat-counts.js';

export function statModels(slide,label,source){
 const prefix=slide.id.match(/^(stats-y1|stats-y2|fs1)-/)?.[1];
 if(!prefix||!source.trim())return [];
 const group=({'stats-y1':'a','stats-y2':'b',fs1:'f'}[prefix])+Number(slide.chapter);
 const n=Number(slide.sourceSlide);
 const result=sampleModels(group,n,source)||eventModels(group,n,source)||fitModels(group,n)||momentModels(group,n)||scatterModels(group,n,source)||dataModels(group,n,source)||countModels(group,n,source)||normalModels(group,n,source)||ruleModels(group,n,source)||illustrations(group,n,source);
 if(!result)return [];
 const list=[result].flat();
 return list.map((m,i)=>({...m,label:list.length===1?label:label+' · '+(i+1)}));
}
