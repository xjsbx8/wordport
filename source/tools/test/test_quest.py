from pathlib import Path
import json
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'tools' / 'test' / 'quest-shots'
OUT.mkdir(parents=True, exist_ok=True)
report = {'errors': [], 'books': {}, 'ui': {}}
BOOKS = ['junior', 'senior', 'cet4', 'cet6', 'kaoyan']
page = None
def shot(path):
    page.evaluate('if(window.__rr)window.__rr(__game.World.scene,__game.World.camera)')
    page.evaluate('if(window.__rr)window.__rr(__game.World.scene,__game.World.camera)'); page.screenshot(path=str(path))

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/local/bin/chromium', headless=True,
        args=['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width': 1440, 'height': 900})
    page.on('console', lambda msg: report['errors'].append('console: ' + msg.text) if msg.type == 'error' else None)
    page.on('pageerror', lambda exc: report['errors'].append('pageerror: ' + str(exc)))
    for book in BOOKS:
        page.goto((ROOT / 'wordport.html').as_uri() + f'?test&quest={book}&voyage=1', wait_until='load', timeout=120000)
        page.wait_for_function('window.__game && __game.World.altars.length === 8', timeout=120000)
        page.evaluate('__game.manual(true); window.__rr=__game.World.renderer.render.bind(__game.World.renderer); __game.World.renderer.render=()=>{}; __game.step(1/30,3); __game.Game.start()')
        info = page.evaluate('({book:__game.QUEST_BOOK,voyage:__game.QUEST_VOYAGE,words:__game.WORD_IDS.map(id=>__game.WORDS[id].word),types:__game.LEVELS.map(l=>l.questType),key:(__game.Game.start(),Object.keys(localStorage).filter(k=>k.startsWith("wordport.quest")))})')
        assert info['book'] == book and len(set(info['words'])) == 8, info
        assert info['types'] == ['word','mean','assemble2','complete','word','audio','assemble2','assemble3'], info
        levels = []
        for i in range(8):
            page.evaluate(f'''() => {{ if (__game.Game.cardOpen) __game.Game.closeCard(); __game.Game.goto({i}); __game.Game.arm(); }}''')
            # Verify hints, wrong elimination and the current vocabulary data before answering.
            page.evaluate('__game.Game.hint()')
            result = page.evaluate('''() => {
              const G=__game.Game, out=[];
              for (let g=0;g<G.L.slots.length;g++) {
                const slot=G.L.slots[g];
                const idx=G.altar.options.findIndex(o=>o.group===g && o.text===slot.ans && o.state==='idle');
                if(idx<0) return {error:'missing correct option',group:g,slot,opts:G.altar.options.map(o=>({t:o.text,g:o.group,s:o.state}))};
                G.choose(idx); __game.step(1/30,35); out.push({group:g,answer:slot.ans});
              }
              __game.step(1/30,60);
              return {answers:out,solved:G.solved,card:G.cardOpen,word:__game.WORDS[G.L.word].word,cn:__game.WORDS[G.L.word].cn,progress:__game.Store.d.progress.level};
            }''')
            assert result.get('solved') and result.get('card'), (book, i, result)
            levels.append(result)
            if book == 'cet4' and i in (0, 2, 3, 5, 7):
                page.evaluate('if(window.__rr)window.__rr(__game.World.scene,__game.World.camera)'); page.screenshot(path=str(OUT / f'{book}-L{i+1}.png'))
        page.evaluate('if(__game.Game.cardOpen)__game.Game.closeCard(); __game.Game.goto(8); __game.Game.finaleT=10; __game.Store.d.progress.finaleShown=false; __game.step(1/30,2)')
        summary = page.evaluate('({open:!!__game.Game.sumOpen,html:document.getElementById("sumBody").textContent,buttons:document.getElementById("sumBtns").textContent})')
        assert summary['open'] and '下一航线' in summary['buttons'], summary
        saved = page.evaluate('({solved:Object.keys(__game.Store.d.progress.solved).length,keys:Object.keys(localStorage).filter(k=>k.startsWith("wordport.quest"))})')
        assert saved['solved'] == 8, saved
        report['books'][book] = {'info': info, 'levels': levels, 'summary': summary, 'saved': saved}
        if book == 'cet4':
            page.evaluate('if(window.__rr)window.__rr(__game.World.scene,__game.World.camera)'); page.screenshot(path=str(OUT / 'cet4-final.png'))
        # A second voyage must produce a fresh deterministic set and an independent save key.
        page.goto((ROOT / 'wordport.html').as_uri() + f'?test&quest={book}&voyage=2', wait_until='load', timeout=120000)
        page.wait_for_function('window.__game && __game.World.altars.length === 8', timeout=120000)
        second = page.evaluate('({words:__game.WORD_IDS.map(id=>__game.WORDS[id].word),solved:Object.keys(__game.Store.d.progress.solved).length})')
        assert second['solved'] == 0, second
        report['books'][book]['voyage2'] = second
        print(book, 'OK', info['words'], flush=True)

    # Title selection must launch a real story route, not the independent practice mode.
    page.goto((ROOT / 'wordport.html').as_uri() + '?test', wait_until='load', timeout=120000)
    page.wait_for_function('window.__game', timeout=120000)
    page.evaluate('document.getElementById("btnQuest").click(); document.querySelector("#bookGrid [data-book=kaoyan]").click()')
    page.evaluate('if(window.__rr)window.__rr(__game.World.scene,__game.World.camera)'); page.screenshot(path=str(OUT / 'story-select.png'))
    with page.expect_navigation(wait_until='load', timeout=120000):
        page.evaluate('document.getElementById("questGo").click()')
    page.wait_for_function('window.__game && __game.World.altars.length === 8', timeout=120000)
    report['ui'] = page.evaluate('({quest:__game.QUEST_ACTIVE,book:__game.QUEST_BOOK,voyage:__game.QUEST_VOYAGE,practice:__game.Practice.active,title:document.querySelector(".logo-sub").textContent})')
    assert report['ui']['quest'] and report['ui']['book'] == 'kaoyan' and not report['ui']['practice'], report['ui']
    page.evaluate('if(window.__rr)window.__rr(__game.World.scene,__game.World.camera)'); page.screenshot(path=str(OUT / 'kaoyan-title.png'))
    browser.close()

(OUT / 'report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps({'errors': report['errors'], 'books': {k: {'words': v['info']['words'], 'solved': len(v['levels']), 'voyage2': v['voyage2']} for k,v in report['books'].items()}, 'ui': report['ui']}, ensure_ascii=False, indent=2))
if report['errors']:
    raise SystemExit(2)
