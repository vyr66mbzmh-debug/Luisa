"""School-only course. No lesson content or private inventory belongs in the build."""
import re
from . import banner

BOOK = 'quant-finance'
INTRO = BOOK + '-intro'
BASE = 'resources/teaching/v003/'
PREFIXES = (BASE + BOOK + '/', BASE + INTRO + '/')
TOPIC = r'(?:0[1-9]|1[0-9]|20)'
LESSON = rf'(?:t00-l1|t{TOPIC}-l[123])'


def permitted(book, name, teacher):
    if book not in (INTRO, BOOK):
        return False
    chapter, topic = ('01', '00') if book == INTRO else (TOPIC, TOPIC)
    if re.fullmatch(
            rf'index\.json|chapter-{chapter}\.json|(?:booklets|solutions)/chapter-{chapter}\.pdf|'
            rf't{topic}/(?:lesson\.html|l[123]\.js)|qf/(?:boot\.js|qf\.js|lesson\.css)', name):
        return True
    if book == INTRO:
        return False
    if name in ('index.html', 'course.js', 'luisa.css', 'landing-shared.css', 'resources.json'):
        return True
    if re.fullmatch(rf'lesson-pdf/{LESSON}-(?:student|solutions|summary|practice)\.pdf', name):
        return True
    return teacher and bool(re.fullmatch(
        rf'resources-teacher\.json|textbook/chapter-{TOPIC}\.pdf|'
        rf'teacher/{LESSON}-(?:practice-teacher|chapter)\.pdf', name))


def available(root):
    return all((root / section / name).is_file() and (root / section / name).resolve() == root / section / name
               for section, name in (
        (BOOK, 'index.html'), (BOOK, 'resources.json'), (INTRO, 'index.json')))


def course_header(page):
    prefix = '../../../../'
    header = (
        '<header class="extension-header">'
        f'<a href="{prefix}quantitative-finance.html" aria-label="Back to Quantitative Finance">'
        f'<img src="{prefix}assets/luisa/logo.png" alt="Luisa"></a>'
        f'<nav aria-label="Courses"><a href="{prefix}#year9">Shell</a>'
        f'<a href="{prefix}#year10">Remove</a><a href="{prefix}#year11">Hundred</a>'
        f'<a href="{prefix}teaching-chapters.html">A Level</a></nav>'
        '<div class="extension-account">' + banner.account_link(prefix + 'logout') + '</div></header>')
    page = page.replace('<head>', f'<head><link rel="stylesheet" href="{prefix}pirate-game.css">', 1)
    page = page.replace('</head>', '<style>.extension-header nav a{background:none;border:none;padding:0}</style></head>', 1)
    return banner.add_assets(page.replace('<body>', '<body>' + header, 1), prefix)


CARD = '''<a class="qf-entry" href="resources/teaching/v003/quant-finance/index.html">
<svg viewBox="0 0 124 100" aria-hidden="true" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round">
<path d="M7 39v44q30-5 55 8 25-13 55-8V39" stroke-width="3"/>
<path d="M62 84Q40 70 14 76V30q28-4 48 10 20-14 48-10v46Q84 70 62 84Z" fill="#fffefa" stroke-width="3"/>
<path d="M62 41v42M24 46q16-1 28 6M24 55q16-1 28 6M24 64q13-1 21 3" stroke-width="2.3"/>
<path d="M72 62l11-12 6 4 17-19m-9 0h9v9" stroke="#b2863f" stroke-width="3.6"/>
<g stroke="#b2863f" stroke-width="2.7"><path d="M31 18v6m11-13v13m11-6v10M64 7v24M75 12v12M86 6v15"/></g>
<path d="M42 15v5m22-7v10m11-6v4m11-11v6" stroke="#b2863f" stroke-width="6"/>
</svg>
<span><span class="chapter">Course</span>
<strong>Quantitative Finance</strong>
<span class="qf-summary">Start with financial markets, then explore 20 topics across 60 lessons.</span></span>
<span class="qf-open">Open course <b aria-hidden="true">→</b></span></a>
'''
CSS = '''<style>.series a.qf-entry{display:grid;grid-template-columns:clamp(80px,9vw,115px) minmax(0,1fr) auto;gap:clamp(15px,2.5vw,34px);align-items:center;text-decoration:none;margin:26px 0 32px;padding:clamp(16px,2vw,26px) clamp(18px,2.5vw,36px);color:#14364f;border:1px solid #c2a568;border-radius:5px;background:linear-gradient(115deg,#fff 32%,#f6f1e6)}
.qf-entry svg{width:100%}.qf-entry strong{font:bold clamp(24px,2.25vw,32px)/1.24 Lesson,Georgia,serif;display:block;margin:1px 0 4px}.qf-entry .chapter{display:block;letter-spacing:.03em}.qf-summary{display:block;color:#495f6e;line-height:1.45}.qf-open{font-size:17px;font-weight:550;display:flex;align-items:center;gap:10px}.qf-open b{font-size:25px;color:#976b21}.qf-entry:is(:hover,:focus-visible) .qf-open{text-decoration:underline;text-decoration-color:#ae8a48;text-underline-offset:5px}
@media(max-width:760px){.series a.qf-entry{grid-template-columns:64px minmax(0,1fr);row-gap:8px}.qf-open{grid-column:2}.qf-summary{font-size:14px}}
@media(max-width:460px){.series a.qf-entry{grid-template-columns:46px minmax(0,1fr);padding:14px;column-gap:12px}.qf-entry svg{align-self:start;margin-top:10px}.qf-entry strong{font-size:21px}}
</style>'''
