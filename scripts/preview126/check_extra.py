"""Exercise both offline prototypes and export the sample using the actual A4 styles."""
from pathlib import Path
import os,sys
from playwright.sync_api import sync_playwright
out=Path(sys.argv[1]).resolve()
with sync_playwright() as w:
 b=w.chromium.launch(channel=os.environ.get("LUISA_BROWSER_CHANNEL","chrome"))
 p=b.new_page(viewport={'width':1390,'height':970})
 errors=[]
 p.on("pageerror",lambda e:errors.append(str(e)))
 p.on("console",lambda m:errors.append(m.text[:150]) if m.type=="error" else None)
 p.set_default_timeout(5000)
 def click(s):p.locator(s).first.click()
 def value(s):return p.locator(s).inner_text()
 def snap(s):p.screenshot(path=out/(s+'.png'),full_page=True)
 def wait():
  p.locator('#send:enabled').wait_for(state='visible')
  assert p.evaluate("!document.querySelector('#unavailable').textContent")
 def width(n):
  p.set_viewport_size({'width':n,'height':970})
  assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"),n
 p.goto((out/'Teacher-exam.html').as_uri())
 wait()
 snap('Teacher')
 assert value('#batch')=='4 individual papers'
 click('#next')
 snap('Question')
 def export(name):
  wait()
  pdf=b.new_page()
  pdf.set_content(p.frames[1].content())
  pdf.emulate_media(media='print')
  pdf.evaluate('document.fonts.ready')
  pages=pdf.locator('main .print-page')
  assert pages.count()==pdf.locator('main .print-page:visible').count()
  assert pdf.evaluate("""[...document.querySelectorAll('.print-page,.exam-page .page-content')].every(s=>s.scrollHeight<=s.clientHeight+2)""")
  pdf.pdf(path=out/name,prefer_css_page_size=True,print_background=True,display_header_footer=False)
  pdf.close()
 click('[data-mode="0"]')
 assert p.locator('#send').is_disabled()
 p.select_option('#class',label='L6-Ma-1x')
 assert value('#batch')=='8 individual papers'
 click('[data-mode="1"]')
 click('[data-group="L6-Ma-1x"]')
 click('[data-group="L6-FM-1"]')
 assert value('#batch')=='11 individual papers'
 click('[data-mode="2"]')
 click('#clear')
 click('[data-id="0"]')
 p.select_option('#class',label='L6-Ma-1y')
 click('[data-id="8"]')
 assert value('#batch')=='2 individual papers'
 export('Sample-two-pages.pdf')
 click('[data-size="1"]')
 export('Sample-one-page.pdf')
 assert '8 A4' in value('#hint')
 click('#named')
 assert p.frames[1].locator('.markID').count()==0
 assert value('#batch')=='1 unnamed paper'
 click('#named')
 p.select_option('#kind','both')
 wait()
 scheme=p.frames[1].locator('.exam-scheme-page').count()
 assert scheme>0 and p.frames[1].locator('.exam-scheme-page .markID').count()==0
 p.select_option('#kind','scheme')
 wait()
 assert p.frames[1].locator('.exam-scheme-page').count()==scheme
 assert p.frames[1].locator('.markID').count()==0
 p.select_option('#kind','questions')
 wait()
 for n in (1024,768,390):width(n)
 print("Exam modes, class overlap, individual selection, unnamed, named, separate mark scheme, print and widths passed")
 width(1390)
 p.goto((out/'Administration.html').as_uri())
 for mode in 'ABC':
  click('[data-layout="'+mode+'"]')
  click('[data-k="2"]')
  snap('Admin-'+mode)
  for k in range(4):
   click('[data-k="'+str(k)+'"]')
   count=p.evaluate('db[k].length')
   click('[data-i]')
   click('[data-action="delete"]:visible')
   p.fill('#typed','incorrect')
   assert p.locator('#remove').is_disabled()
   click('[data-action="cancel"]')
   assert p.evaluate('db[k].length')==count
  for n in (1024,768,390,1390):width(n)
 for k in range(4):
  click('[data-k="'+str(k)+'"]')
  count=p.evaluate('db[k].length')
  click('[data-i]')
  click('[data-action="delete"]:visible')
  p.fill('#typed',p.evaluate('chosen.login'))
  click('#remove')
  assert p.evaluate('db[k].length')==count-1
 p.fill('#search','nomatch')
 assert 'No matching' in value('#desk')
 click('#reset')
 assert p.locator('[data-i]').count()
 assert not errors,errors
 print("Admin A/B/C, all four categories, search, confirmation, removal, widths passed")
 b.close()
