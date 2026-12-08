from pathlib import Path
import json, time
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'tools' / 'test' / 'shots'
OUT.mkdir(parents=True, exist_ok=True)
report = {'errors': [], 'checks': {}}

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/local/bin/chromium', headless=True,
        args=['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=1)
    page.on('console', lambda msg: report['errors'].append('console: '+msg.text) if msg.type == 'error' else None)
    page.on('pageerror', lambda exc: report['errors'].append('pageerror: '+str(exc)))
    page.goto((ROOT / 'wordport.html').as_uri() + '?test', wait_until='load', timeout=120000)
    page.wait_for_function('window.__game && window.__game.World && window.__game.World.altars.length === 8', timeout=120000)
    page.evaluate('window.__game.manual(true); window.__game.step(1/30, 5)')
    report['checks']['books'] = page.evaluate('Object.fromEntries(Object.entries(__game.BOOKS).map(([k,v])=>[k,v.words.length]))')
    page.screenshot(path=str(OUT/'01-title.png'))
    page.evaluate('document.getElementById("btnPractice").click()')
    report['checks']['setupVisible'] = page.evaluate('!document.getElementById("practiceSetup").classList.contains("hidden")')
    page.evaluate('''() => {
      document.querySelector('#bookGrid [data-book="cet4"]').click();
      document.querySelector('#modeGrid [data-mode="mean"]').click();
      document.querySelector('#countSeg [data-count="5"]').click();
    }''')
    page.screenshot(path=str(OUT/'02-setup.png'))
    page.evaluate('document.getElementById("practiceGo").click(); __game.step(1/30, 5)')
    report['checks']['practiceStart'] = page.evaluate('({state:__game.Game.state,active:__game.Practice.active,n:__game.Practice.qs.length,book:__game.Store.d.practice.book})')
    page.screenshot(path=str(OUT/'03-mean.png'))

    # 选择题：先答错一次，再用提示，最后答对；其余直接答对
    for i in range(5):
        info = page.evaluate('''() => { const P=__game.Practice,q=P.qs[P.i],a=__game.World.reviewAltar;
          return {kind:q.kind, ans:q.ans, opts:a.options.map(o=>o.text)}; }''')
        if info['kind'] != 'mean':
            raise RuntimeError('expected mean, got '+str(info))
        if i == 0:
            wrong = next(j for j,x in enumerate(info['opts']) if x != info['ans'])
            page.evaluate(f'__game.Practice.hit({wrong})')
            page.evaluate('__game.Practice.hint()')
        right = info['opts'].index(info['ans'])
        page.evaluate(f'__game.Practice.hit({right}); __game.step(1/30,50)')
    report['checks']['meanFinish'] = page.evaluate('({active:__game.Practice.active,summary:!!__game.Game.sumOpen,first:__game.Practice.first,wrong:__game.Practice.wrongEntries.length})')
    page.screenshot(path=str(OUT/'04-summary.png'))

    # 看义选词 + 听音辨词
    for mode in ['word', 'audio']:
        page.evaluate(f'''() => {{ __game.Store.d.practice.mode='{mode}';
          __game.Practice.start([__game.BOOKS.senior.words[25]]); __game.step(1/30,5); }}''')
        q = page.evaluate('({kind:__game.Practice.qs[0].kind,ans:__game.Practice.qs[0].ans,opts:__game.World.reviewAltar.options.map(o=>o.text)})')
        assert q['kind'] == mode, q
        page.evaluate(f'__game.Practice.hit({q["opts"].index(q["ans"])}); __game.step(1/30,50)')
        report['checks'][mode] = page.evaluate('({summary:!!__game.Game.sumOpen,first:__game.Practice.first})')

    # 拼写：故意打错一个字母，然后完整拼完
    page.evaluate('''() => { __game.Store.d.practice.mode='spell';
      __game.Practice.start([__game.BOOKS.junior.words[10]]); __game.step(1/30,5); }''')
    word = page.evaluate('__game.Practice.qs[0].e[0]')
    wrong_idx = page.evaluate('''() => { const P=__game.Practice,a=__game.World.reviewAltar;
      return a.options.findIndex(o=>o.text.toLowerCase()!==P.qs[0].ans); }''')
    page.evaluate(f'__game.Practice.hit({wrong_idx})')
    for pos,ch in enumerate(word):
        page.evaluate(f'__game.Practice.type("{ch}"); __game.step(1/30,8)')
        if pos == 1:
            page.screenshot(path=str(OUT/'05-spell.png'))
    page.evaluate('__game.step(1/30,50)')
    report['checks']['spell'] = page.evaluate('({summary:!!__game.Game.sumOpen,wrong:__game.Practice.wrongEntries.map(e=>e[0]),first:__game.Practice.first})')

    # 混合模式包含不同题型，并验证五本词库均可开局
    report['checks']['allBooksStart'] = page.evaluate('''() => { const out={};
      for (const id of Object.keys(__game.BOOKS)) { __game.Store.d.practice.book=id; __game.Store.d.practice.mode='mix';
        __game.Practice.start(); out[id]={n:__game.Practice.qs.length,kinds:[...new Set(__game.Practice.qs.map(q=>q.kind))]}; }
      return out; }''')

    # 原剧情回归：教学闸门真实开启、第 1 关可完成
    page.evaluate('''() => { __game.Game.toTitle(); __game.Store.d.progress.tutorial=false; __game.Store.d.progress.solved={};
      __game.Store.d.progress.level=0; __game.Game.start(); __game.Player.teleport(0,0,-24,0,0); __game.step(1/30,4);
      __game.World.tut.state='sync'; __game.Game.hit({type:'tutbtn',idx:0}); __game.Game.hit({type:'tutbtn',idx:1}); __game.step(1/30,100); }''')
    report['checks']['tutorial'] = page.evaluate('({state:__game.World.tut.state,gateY:__game.World.tut.gate.position.y,colOn:__game.World.tut.col.on})')
    page.evaluate('''() => { __game.Game.goto(0); __game.Game.arm(); const i=__game.Game.altar.options.findIndex(o=>o.text==='im');
      __game.Game.choose(i); __game.step(1/30,80); }''')
    report['checks']['level1'] = page.evaluate('({solved:__game.Game.solved,card:!!__game.Game.cardOpen})')
    page.screenshot(path=str(OUT/'06-level1.png'))
    browser.close()

(OUT/'report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps(report, ensure_ascii=False, indent=2))
if report['errors']:
    raise SystemExit(2)
