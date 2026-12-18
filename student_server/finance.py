"""School course gateway. No lesson content or private inventory belongs in the build."""
import re
from . import banner

BOOK = 'quant-finance'
INTRO = BOOK + '-intro'
BASE = 'resources/teaching/v003/'
PREFIXES = (BASE + BOOK + '/', BASE + INTRO + '/')
TOPIC = r'(?:0[1-9]|1[0-9]|20)'
LESSON = rf'(?:t00-l1|t{TOPIC}-l[123])'


def permitted(book, name, extracts, pupil=False):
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
    if re.fullmatch(rf'teacher/{LESSON}-practice-teacher\.pdf', name):
        return extracts or pupil
    return extracts and bool(re.fullmatch(
        rf'resources-teacher\.json|textbook/chapter-{TOPIC}\.pdf|'
        rf'teacher/{LESSON}-chapter\.pdf', name))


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

def course_script(source, extracts, pupil):
    # Preserve the private pack on disk. Serve both practice versions where allowed.
    script = source.replace("document.body.insertAdjacentHTML('afterbegin', HEADER);", '')
    if not extracts:
        script = script.replace("get('resources-teacher.json')", "get('resources.json')")
    if extracts or pupil:
        script = script.replace(
            "btn('Practice chapter', teacher ? l.practiceTeacher : l.practice, 'practice')",
            "btn('Practice chapter', l.practice, 'practice') + "
            "btn('Worked practice', 'teacher/' + l.id.toLowerCase() + '-practice-teacher.pdf', 'worked-practice')")
    return script
