"""Build a standalone local preview. No account or remote content is required."""
import base64, collections, json, re, sys
from functools import lru_cache
from pathlib import Path

here=Path(__file__).resolve().parent
root=here.parents[1]
def uri(path, mime):
    return 'data:'+mime+';base64,'+base64.b64encode((root/path).read_bytes()).decode()
def read(path):
    return (root/path).read_text()
@lru_cache
def load(path):
    return json.loads(read(path))
books=load('textbook-catalogue.json')['books']
topics={b['id']+'/'+str(c['id']):c['title'] for b in books if b['id'].startswith('maths-pure-year-') for c in b['chapters']}
skills={s['id']:s['title'] for c in json.loads(read('data.js').split('=',1)[1].strip().rstrip(';'))['courses'] for b in c['books'] for t in b['topics'] for s in t['skills']}
rows=[]
for bank in ['exam','madas']:
    for q in load(bank+'-catalogue.json')['questions']:
        matches=[k.split('/',1)[1] for k in q['chapterKeys'] if k.split('/',1)[1] in topics]
        if not matches or (bank=='madas' and ('pure' not in q['id'] or q['difficulty']!='very-hard')):continue
        data=load(q['dataPath'])
        item=next(x for x in (data['questions'] if bank=='exam' else data) if x['id']==q['id'])
        body=item['question']
        if bank=='exam' and ('<img' in body or 'src=' in body or '<svg' in body or '<script' in body):continue
        if bank=='madas':
            images=re.findall(r'src="([^"]+)"',body)
            if not images or sum((root/x).stat().st_size for x in images)>90000:continue
            for x in images:body=body.replace('src="'+x+'"','src="'+uri(x,'image/svg+xml')+'"')
        tags=sorted(set(skills[m['skillId']] for m in q.get('skillMappings',[]) if m['skillId'] in skills))
        rows.append(dict(id=q['id'],name=q['topicSummary'],level={'easy':0,'medium':1,'difficult':2,'very-hard':3}[q['difficulty']],marks=q['marks'],source=q['sourceLabel'],topics=matches,skills=tags or [q['topicSummary']],html=body))
        if bank=='madas' and sum(r['level']==3 for r in rows)>=15:break
print(collections.Counter(r['level'] for r in rows))
css=re.sub(r'url\(fonts/([\w.-]+)\.woff2\) format\("woff2"\)[^;]*',lambda m:'url('+uri('vendor/fonts/'+m[1]+'.woff2','font/woff2')+') format("woff2")',read('vendor/katex.min.css'))
assert 'url(fonts/' not in css
html=(here/'preview.html').read_text().replace('LOGO_IMAGE',uri('assets/luisa/logo.png','image/png')).replace('/*MATHCSS*/',css).replace('/*MATHJS*/',read('vendor/katex.min.js')).replace('/*LICENCE*/','/*'+read('vendor/LICENSE-katex.txt')+'*/').replace('/*DATA*/',json.dumps([topics,rows],ensure_ascii=False).replace('</','<\\/'))
Path(sys.argv[1]).write_text(html)
