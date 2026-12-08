from pathlib import Path
import json
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'tools'/'test'/'quest-shots'
report={'errors':[],'checks':{}}
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/local/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  page=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True)
  page.on('console',lambda m:report['errors'].append(m.text) if m.type=='error' else None)
  page.on('pageerror',lambda e:report['errors'].append(str(e)))
  page.goto((ROOT/'wordport.html').as_uri()+'?test',wait_until='load',timeout=120000)
  page.wait_for_function('window.__game',timeout=120000)
  page.evaluate('__game.manual(true); __game.step(1/30,2)')
  page.screenshot(path=str(OUT/'mobile-story-title.png'))
  page.evaluate('document.getElementById("btnQuest").click()')
  report['checks']['setupButtons']=page.evaluate('''() => [...document.querySelectorAll('.setup-actions .btn')].map(x=>{const r=x.getBoundingClientRect();return {id:x.id,left:r.left,right:r.right,top:r.top,bottom:r.bottom,visible:!x.closest('.hidden')}})''')
  assert all(x['left']>=0 and x['right']<=390 and x['bottom']<=844 for x in report['checks']['setupButtons']),report['checks']
  page.screenshot(path=str(OUT/'mobile-story-setup.png'))
  with page.expect_navigation(wait_until='load',timeout=120000): page.evaluate('document.getElementById("questGo").click()')
  page.wait_for_function('window.__game && __game.World.altars.length===8',timeout=120000)
  page.evaluate('__game.manual(true); __game.Game.start(); __game.Game.goto(0); __game.Game.arm(); __game.step(1/30,3)')
  page.screenshot(path=str(OUT/'mobile-story-L1.png'))
  report['checks']['quest']=page.evaluate('({book:__game.QUEST_BOOK,words:__game.WORD_IDS.map(id=>__game.WORDS[id].word),touch:document.body.classList.contains("touch")})')
  # First question can be answered by its visible mobile answer button.
  idx=page.evaluate('__game.Game.altar.options.findIndex(o=>o.text===__game.Game.L.slots[0].ans)')
  page.evaluate(f'__game.Game.choose({idx}); __game.step(1/30,60)')
  report['checks']['solved']=page.evaluate('__game.Game.solved')
  assert report['checks']['solved']
  b.close()
(OUT/'mobile-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(report,ensure_ascii=False,indent=2))
if report['errors']:raise SystemExit(2)
