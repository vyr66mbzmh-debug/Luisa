"""Local standalone previews only. No private data or production endpoints."""
import json,re,base64,sys
from pathlib import Path
from barcode import Code128
root=Path(__file__).resolve().parents[2]
here=Path(__file__).resolve().parent
out=Path(sys.argv[1])
def read(name):return (root/name).read_text()
def uri(path, mime):
    return 'data:'+mime+';base64,'+base64.b64encode((root/path).read_bytes()).decode()
def js(x):return json.dumps(x,ensure_ascii=False).replace('</','<\\/')
def save(html,name):
    t=(here/html).read_text().replace('/*SHARED*/',(here/'style.css').read_text()).replace('LOGO_IMAGE',uri('assets/luisa/logo.png','image/png'))
    for k,v in inject.items():t=t.replace('/*'+k+'*/',v)
    (out/name).write_text(t)
inject={}
save('admin.html','Administration.html')
data= json.loads(read('content/exams/edexcel-9ma0-01-2025-june.json'))['questions'][:3]
bank=json.loads(read('exam-catalogue.json'))['questions']
for q in data:
    q.update(next(r for r in bank if r['id']==q['id']))
    q['sourceKind']='past-exam'
    q['steps']=[re.sub(r'src="([^"]+)"',lambda m:'src="'+uri(m[1],'image/svg+xml')+'"',step) for step in q['steps']]
css=re.sub(r'url\(fonts/([\w.-]+)\.woff2\) format\("woff2"\)[^;]*',lambda m:'url('+uri('vendor/fonts/'+m[1]+'.woff2','font/woff2')+') format("woff2")',read('vendor/katex.min.css'))
assert 'url(fonts/' not in css
# Use the real print engine in a local frame instead of opening the production print route.
engine=read('papers-exam.js').split('  // ---- PAP-066-1')[0]
start=engine.index('    const previewURL')
end=engine.index('    const toolbar',start)
engine=engine[:start]+'''    const win=options.frame.contentWindow;
    const doc=win.document;
    doc.open();doc.write('<!doctype html><html lang="en"><meta charset="utf-8"><style>'+paperCSS+'</style><body></body></html>');doc.close();
    win.katex=window.katex;
'''+engine[end:]
engine=engine.replace(next(l for l in engine.splitlines() if 'Promise.all([asset(' in l),'')
engine=engine.replace('while (own.length < 2 || own.length % 2)', 'while (options.stride===2 && (own.length < 2 || own.length % 2))').replace('k < 2; k++','k < options.stride; k++')
engine+='\nwindow.makeExam=create;window.instructions=defaultInstructions;})();'
inject={'ROWS':js(data),'CODES':js({str(90001+i):Code128(str(90001+i)).build()[0] for i in range(30)}),
'PRINTCSS':js(css+read('papers-print.css')+read('papers-exam.css')),
'ENGINE':'/*'+read('vendor/LICENSE-katex.txt')+'*/\n'+read('vendor/katex.min.js')+'\n;'+read('papers-print.js')+read('papers-timing.js')+engine}
save('teacher.html','Teacher-exam.html')
