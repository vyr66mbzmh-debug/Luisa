// Only display question material. A worksheet uses its unannotated source SVG.
// Never copy lesson DOM, the answer layers, revealed steps or the teacher's ink.
const el=t=>document.createElement(t);
function textBlock(host,text){
 const render=(formula,fallback)=>{
  const node=el('span');
  try{window.katex.render(formula,node,{trust:false,strict:false,maxSize:10,maxExpand:400,output:'html'})}
  catch{node.textContent=fallback}
  host.append(node);
 };
 const plain=s=>s.replace(/\\(?:text|textbf)\{((?:[^{}]|\{[^{}]*\})*)\}/g,' $1 ').replace(/\\(?:text|textbf)\{([^{}]+)\}/g,'$1').replace(/\\(?:quad|qquad|noindent|hfill|hspace\{[^}]*\})/g,' ').replace(/\\pounds/g,'£');
 const rows=text.replace(/\[\[\d+\]\]/g,' ___ ').split(/\\par(?=\d|\b)|\n/);
 rows.forEach((row,i)=>{
  if(i)host.append(document.createTextNode('\n'));
  const pieces=row.split(/(\$[^$]+\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\))/);
  if(pieces.length===1&&/\\(?:d?frac|sqrt|begin|left|times|div|sin|cos|tan|log|ln|theta|cdot|mathbf|mathbb|mathrm|sum|int|leq?|geq?|pm|pi|infty)\b|\\frac\d|[_^]\{|\\text(?:bf)?\{.*\}.*\^[\da-zA-Z]/.test(row)){
   render(row,plain(row));
   return;
  }
  for(const part of pieces.length===1?[row]:row.replace(/^\\text\{(.*)\}$/,'$1').split(/(\$[^$]+\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\))/)){
   if(part.startsWith('$')||/^\\[[(]/.test(part)){
    const k=part.startsWith('$')?1:2;
    render(part.slice(k,-k).replace(/\\multicolumn5c\{\\text\{row entries\}\}/g,'\\text{row entries}'),part);
   }else{
    let content=plain(part);
    if(pieces.length>1){
     content=content.replace(/\\(?:text|textbf)\{([^{}]*)$/,'$1');
     while((content.match(/\}/g)||[]).length>(content.match(/\{/g)||[]).length)content=content.replace('}','');
    }
    if(/\\[a-zA-Z]{2,}/.test(content))render(content,content);
    else host.append(document.createTextNode(content));
   }
  }
 });
}
export function question(q,media){
 const host=document.querySelector('#source');
 host.replaceChildren();host.hidden=false;
 // Inline worksheet SVG inherits the HTML namespace. A standalone image needs it explicitly.
 const svg=q.diagram&&!/^<svg[^>]* xmlns=/.test(q.diagram)?q.diagram.replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"'):q.diagram;
 const figures=media.byId?(q.figures||[]).map(id=>media.byId[id]).filter(Boolean):media.figures||[];
 const url=q.sheet?media.sheet:q.book?media.book:q.diagram?'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg):figures[0];
 let image=null;
 if(q.prompt&&!q.sheet&&!q.book&&!q.diagram?.includes('class="source"'))textBlock(host,q.prompt);

 if(q.table){
  const table=el('table');
  for(const row of q.table){
   const tr=table.insertRow();
   for(const entry of row)textBlock(tr.insertCell(),entry);
  }
  host.append(table);
 }
 if(url?.startsWith('data:image/')){
  image=el('img');image.src=url;image.alt=q.label;
  const viewport=el('div');viewport.className='source-image';viewport.append(image);host.append(viewport);
  const crop=q.box;
  if(crop&&crop.every(Number.isFinite)){
   const [x,y,w,h]=crop;
   const cropped=()=>{
    image.style.width=10000/w+'%';image.style.marginLeft=-x*100/w+'%';image.style.marginTop=-y*100/w+'%';
    viewport.style.aspectRatio=(image.naturalWidth*w)/(image.naturalHeight*h);
   };
   image.onload=cropped;
   const b=el('button');b.textContent='Whole sheet';
   b.onclick=()=>{
    if(image.style.width){image.removeAttribute('style');viewport.removeAttribute('style');b.textContent='Selected band'}
    else{cropped();b.textContent='Whole sheet'}
   };host.append(b);
  }
 }
 for(const src of figures.slice(1)){
  const figure=el('img');figure.src=src;figure.alt=q.label;host.append(figure);
 }
 host.hidden=!host.childNodes.length;
 return image;
}
