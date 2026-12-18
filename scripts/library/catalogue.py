"""Private editorial model. The public build receives only the visible projection."""
import hashlib
import html
import json
import re
from pathlib import Path
from urllib.parse import urlsplit, parse_qs

ROOT = Path(__file__).resolve().parents[2]
PROJECT = 'luisa-extension-library'
ORIGIN = 'https://' + PROJECT + '.pages.dev'
PAGES = ('number-theory', 'matrices-and-vectors', 'quantitative-finance')
ASSET = r'[0-9a-f]{64}\.(?:pdf|jpg|png)'
VIDEO = r'[A-Za-z0-9_-]{11}'
LIMIT = 20 * 1024 * 1024


def require(test, message):
    if not test:
        raise ValueError(message)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def text(value, length=140):
    require(isinstance(value, str) and len(value) <= length, 'Check the length of the text.')
    return value.strip()


def resource(value):
    address = text(value, 1500)
    u = urlsplit(address)
    require(u.scheme == 'https' and u.hostname and '.' in u.hostname and not u.username and
            not u.password and u.port in (None, 443) and not re.search(r'[\s\\\x00-\x1f]', address),
            'Use a full HTTPS address without login details.')
    # Keep the saved representation valid in both urllib and the browser URL parser.
    labels = u.hostname.split('.')
    require('@' not in u.netloc and len(u.hostname) <= 253 and
            all(re.fullmatch(r'[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?', part) and
                not part.startswith('xn--') for part in labels) and
            re.fullmatch('[a-z]{2,63}', labels[-1]), 'Check the website domain.')
    address = u._replace(scheme='https', netloc=u.hostname).geturl()
    if u.hostname not in {'youtu.be', 'youtube.com', 'www.youtube.com', 'm.youtube.com', 'www.youtube-nocookie.com'}:
        return address
    query = parse_qs(u.query)
    code = (query.get('v', [''])[0] if u.path == '/watch' else u.path.split('/')[-1])
    require(re.fullmatch(VIDEO, code), 'Check the YouTube video address.')
    start = query.get('start', query.get('t', ['0']))[0]
    match = re.fullmatch(r'(?:(\d+)h)?(?:(\d+)m)?(\d+)?s?', start)
    require(match, 'Check the start time.')
    seconds = sum(int(v or 0) * n for v, n in zip(match.groups(), (3600, 60, 1)))
    return 'https://www.youtube-nocookie.com/embed/' + code + (f'?start={seconds}' if seconds else '')


def initial():
    groups = []
    index = (ROOT / 'extensions.html').read_text()
    for page in PAGES:
        entry = index.split(f'href="{page}.html"', 1)[1].split('</a>', 1)[0]
        def field(tag):
            return html.unescape(entry.split(f'<{tag}>')[1].split(f'</{tag}>')[0])
        group = dict(id=page, title=field('h2'), subtitle=field('p'), logo='', items=[])
        cards = (ROOT / (page + '.html')).read_text().split('<article>')[1:]
        if page == 'quantitative-finance':
            # Keep the existing video at id 0 and lesson at id 1.
            cards.sort(key=lambda card: 'class="lessonLink"' in card.split('</article>')[0])
        for i, card in enumerate(cards):
            card = card.split('</article>')[0]
            url = re.search(r'src="(https://www.youtube-nocookie.com/embed/[^"]+)"', card)
            label = re.sub(r'<[^>]*>', '', card.split('<h2>')[1].split('</h2>')[0])
            group['items'].append(dict(id=f'{page}-{i}', title=html.unescape(label.strip()),
                                       url=url[1] if url else 'lesson', description=''))
        groups.append(group)
    return dict(groups=groups)


def clean(data, folder):
    groups, seen = [], set()
    def identity(row):
        key = row['id']
        require(re.fullmatch('[a-z0-9-]{1,64}', key) and key not in seen, 'Check item identifiers.')
        seen.add(key)
        title = text(row['title'])
        require(title, 'Please enter a title.')
        return dict(id=key, title=title, hidden=bool(row.get('hidden')), removed=bool(row.get('removed')))
    def asset(name, logo=False):
        require(re.fullmatch(ASSET, name) and not (logo and name.endswith('.pdf')), 'Invalid file reference.')
        path = folder / name
        require(path.is_file() and not path.is_symlink() and digest(path.read_bytes()) == name[:64], 'A file is missing or changed.')
        return name
    for g in data['groups']:
        group = identity(g)
        items = []
        for row in g['items']:
            item = identity(row)
            url = row['url']
            if url == 'lesson':
                require(item['id'] == 'quantitative-finance-1' and g['id'] == PAGES[2], 'Unknown lesson.')
            elif re.fullmatch(ASSET, url):
                asset(url)
            else:
                url = resource(url)
            items.append(dict(**item, url=url, description=text(row.get('description',''), 500)))
        logo = g.get('logo')
        groups.append(dict(**group, subtitle=text(g.get('subtitle',''), 240),
                           logo=asset(logo, True) if logo else '', items=items))
    require(tuple(g['id'] for g in groups[:3]) == PAGES and all(not g['removed'] and not g['hidden'] for g in groups[:3]),
            'The original three subjects must stay in place.')
    require(len(json.dumps(groups)) < 900000, 'Library is too large.')
    return dict(groups=groups)


def public(data):
    def visible(rows):
        return [{k:v for k,v in row.items() if k not in ('hidden','removed')} for row in rows
                if not row.get('hidden') and not row.get('removed')]
    groups = [dict(g, items=visible(g['items'])) for g in visible(data['groups'])]
    return dict(groups=groups, revision=digest(json.dumps(groups,sort_keys=True).encode()))


def assets(doc):
    return {value for g in doc['groups'] for value in [g['logo'], *(i['url'] for i in g['items'])]
            if re.fullmatch(ASSET, value)}
