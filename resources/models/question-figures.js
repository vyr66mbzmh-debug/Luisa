// The lesson SVG may already contain several invisible answer groups. They
// must not leave the lesson, even after Reveal all or a mid-example switch.
export function questionFigure(text){
 const svg=String(text).match(/<svg\b[\s\S]*?<\/svg>/)?.[0];
 if(!svg?.includes('data-phase'))return svg;
 let off=0,depth=0,out='';
 for(const m of svg.matchAll(/<\/?g\b[^>]*>/g)){
  const token=m[0];
  if(!depth)out+=svg.slice(off,m.index);
  if(token.startsWith('</')){
   if(depth)depth--;else out+=token;
  }else if(depth||/\bdata-phase\s*=/.test(token)){
   if(!token.endsWith('/>'))depth++;
  }else out+=token;
  off=m.index+token.length;
 }
 return depth?undefined:out+svg.slice(off);
}
