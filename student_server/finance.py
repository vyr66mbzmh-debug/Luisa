"""School course gateway. No lesson content or private inventory belongs in the build."""
import re
from . import banner

BOOK = 'quant-finance'
INTRO = BOOK + '-intro'
BASE = 'resources/teaching/v003/'
PREFIXES = (BASE + BOOK + '/', BASE + INTRO + '/')
TOPIC = r'(?:0[1-9]|1[0-9]|20)'
LESSON = rf'(?:t00-l1|t{TOPIC}-l[123])'


def permitted(book, name, extracts):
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
        return extracts
    return extracts and bool(re.fullmatch(
        rf'resources-teacher\.json|textbook/chapter-{TOPIC}\.pdf|'
        rf'teacher/{LESSON}-chapter\.pdf', name))


def available(root):
    return all((root / section / name).is_file() and (root / section / name).resolve() == root / section / name
               for section, name in (
        (BOOK, 'index.html'), (BOOK, 'resources.json'), (INTRO, 'index.json')))


def course_header(page, library, owner=False):
    """Use the packaged header, with this edition's controls and permissions."""
    prefix = '../../../../'
    match = re.search(r'<header class="top library-header".*?</header>', library, re.S)
    if not match:
        raise ValueError('Missing Teaching Resources header')
    header = match[0].replace('href="./" aria-label="Home"',
                              'href="quantitative-finance.html" aria-label="Back to Quantitative Finance"', 1)
    header = re.sub(r'((?:src|href|action)=")(?!https?://)(?:\./)?', r'\1' + prefix, header)
    assets = f'<link rel="stylesheet" href="{prefix}luisa.css">'
    if owner:
        # The standalone course uses native PDF links. Only the main sites
        # package the reader and class tools, supplied by their own shells.
        page = banner.install_links(page, prefix)
    else:
        assets += f'<script defer src="{prefix}app-navigation.js"></script>'
    page = page.replace('<body>', '<body class="finance-library">' + header, 1)
    return banner.add_assets(page.replace('</head>', assets + '</head>', 1), prefix)


def course_script(source, extracts):
    # The pack already renders exactly one Practice chapter link per lesson.
    # Fetch only the authorised edition so a failed request cannot switch it.
    script = source.replace("document.body.insertAdjacentHTML('afterbegin', HEADER);", '')
    catalogue = 'resources-teacher.json' if extracts else 'resources.json'
    return script.replace(
        "get('resources-teacher.json').then(d => d || get('resources.json'))",
        f"get('{catalogue}')")
