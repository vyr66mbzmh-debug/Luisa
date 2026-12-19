"""Shared Luisa banner markup for built pages and the online activity pack."""


def account_link(logout, teacher_toolbar=False, show_name=True):
    identity = '' if teacher_toolbar or not show_name else '<span class="luisa-account"><!--luisa-account-name--></span>'
    signout = 'Sign out __LUISA_TEACHER_ACRONYM__' if teacher_toolbar else 'Sign out'
    return (
        '<span class="luisa-session" style="display:inline-flex;align-items:center;gap:8px;margin-inline-start:auto">'
        f'{identity}'
        f'<form action="{logout}" method="post" target="_top" style="display:inline-flex;margin:0">'
        '<input type="hidden" name="_csrf" value="__LUISA_SESSION_CSRF__">'
        f'<button type="submit" class="luisa-signout" aria-label="{signout}" title="{signout}" '
        'style="display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;'
        'width:37px;height:35px;padding:0;cursor:pointer;background:#102b43;color:#f0d6a1;'
        'border:1px solid #b69a65;border-radius:6px">'
        '<svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" fill="none" '
        'stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'
        '<path d="M10 4H5v16h5m-1-8h12m-4-4 4 4-4 4"/></svg></button></form></span>'
    )


def strip_install_links(page):
    import re
    return re.sub(r"""<link\b[^>]*\brel=["'](?:manifest|apple-touch-icon)["'][^>]*>""", '', page, flags=re.I)


def install_links(page, prefix=""):
    """Supply real icons at the page depth where installation starts."""
    page = strip_install_links(page)
    tags = (f'<link rel="manifest" href="{prefix}manifest.webmanifest">'
            f'<link rel="apple-touch-icon" href="{prefix}assets/luisa/icon-192.png">')
    return insert_head(page, tags)


def insert_head(page, tags):
    import re
    head = re.search(r'<head\b[^>]*>', page, re.I)
    if head:
        return page[:head.end()] + tags + page[head.end():]
    start = re.search(r'<html\b[^>]*>', page, re.I) or re.search(r'<!doctype[^>]*>', page, re.I)
    # Leave fragments and bare response bodies untouched.
    if not start:
        return page
    return page[:start.end()] + tags + page[start.end():]


def add_assets(page, prefix=""):
    tag = (f'<link rel="stylesheet" href="{prefix}assets/luisa/banner.css">'
           f'<script defer src="{prefix}assets/luisa/banner.js"></script>')
    return page.replace('</head>', tag + '</head>', 1)


def challenge_page(page, name, signed_in=False):
    parents = {
        'practice.html': ('index.html', 'Maths Challenges'),
        'training.html': ('index.html', 'Maths Challenges'),
        'paper.html': ('practice.html#papers', 'Past papers'),
        'present.html': ('training.html', 'Training'),
    }
    if name in parents:
        href, label = parents[name]
        page = page.replace('href="../extensions.html" aria-label="Back to Extensions"',
                            f'href="{href}" aria-label="Back to {label}"', 1)
    if signed_in:
        page = page.replace('</header>', account_link('../logout', show_name=False) + '</header>', 1)
    return add_assets(page, '../')
