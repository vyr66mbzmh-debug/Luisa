"""Check the offline prototype in a temporary, empty browser profile."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys, os

out=Path(sys.argv[1]).resolve()
with sync_playwright() as w:
    b=w.chromium.launch(channel=os.getenv('LUISA_BROWSER_CHANNEL') or None)
    p=b.new_page(viewport={'width':1440,'height':1030})
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(3500)
    p.goto((out/'Luisa-v1.26.html').as_uri())
    p.screenshot(path=out/'Paper-builder.png',full_page=True)
    def act(a):
        p.locator('[data-act="'+a+'"]').first.click()
    def run(code):
        return p.evaluate(code)
    original=run('state.paper.ids')
    assert len(original)==6 and run('rows.length')>200
    act('swap:2')
    act('dir:2')
    assert run('swaps.v.level')==2
    p.screenshot(path=out/'Swap.png')
    act('another')
    act('replace')
    assert run('find(state.paper.ids[2]).level')==2
    act('swap:2')
    act('dir:0')
    act('replace')
    assert run('find(state.paper.ids[2]).level')<2
    act('up:1')
    assert run('state.paper.ids[0]')==original[1]
    act('preview')
    assert run("document.querySelector('#print .math').innerText.includes('circle')")
    act('close')
    act('down:0')
    act('del:1')
    assert run('state.paper.ids.length')==5
    used=run('state.used')
    p.locator('[data-field="exclude"]').check()
    p.locator('[data-diff="1"]').uncheck()
    p.locator('[data-field="count"]').fill('8')
    act('generate')
    ids=run('state.paper.ids')
    assert len(set(ids))==8 and not set(ids).intersection(used)
    assert run('state.paper.ids.map(id=>find(id).level)')==[0]*4+[2]*4
    p.reload()
    assert run('state.paper.ids')==ids
    act('reset')
    act('search:0')
    assert run('state.f.exclude && state.f.count===8 && state.f.levels.join()==="0,2"')
    act('new')
    act('open:0')
    assert run('state.paper.ids')==ids
    act('role:Pupil')
    assert run('state.hist.length')==2
    act('new')
    for idx in [0,1]:
        act('tab:'+str(idx))
        p.locator('[data-field="exclude"]').uncheck()
        assert p.locator('#content .used').count()>0
        p.locator('[data-field="exclude"]').check()
        assert not p.locator('#content .used').count()
        p.locator('button:text-is("+ Add")').first.click()
    assert run('state.paper.ids.length===2 && state.hist[0].manual.length===2')
    act('role:Teacher')
    assert run('state.paper.ids')==ids
    act('reset')
    p.locator('#keyword').fill('integration')
    act('generate')
    assert run('state.paper.ids.every(id=>matches(find(id),state.f))')
    p.locator('#keyword').fill('nonexistent')
    assert p.locator('[data-act="generate"]').is_disabled()
    act('reset')
    for i in range(4):
        p.locator('[data-diff="'+str(i)+'"]').set_checked(i==3)
    p.locator('[data-field="count"]').fill('40')
    act('generate')
    assert run('state.paper.ids.length===rows.filter(q=>q.level===3).length && !!state.paper.short')
    act('preview')
    assert run('document.querySelector("#modal img").complete')
    act('close')
    act('reset')
    act('generate')
    for width in (1366,1024,820,390):
        p.set_viewport_size({'width':width,'height':900})
        assert run('document.documentElement.scrollWidth <= innerWidth'),width
        act('swap:1')
        assert run("document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth")
        act('close')
    assert not errors,errors
    b.close()
    print('Passed swap, levels, exclusion, ordering, print order, reload, search, history, role separation, manual picks, empty and sparse pools, and four widths.')
