from pathlib import Path
import json
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'tools' / 'test' / 'quest-shots'
OUT.mkdir(parents=True, exist_ok=True)
report = {'errors': []}


def boot(browser, suffix='?test', mobile=False):
    ctx = browser.new_context(viewport={'width': 390, 'height': 844} if mobile else {'width': 1440, 'height': 900},
                              is_mobile=mobile, has_touch=mobile, device_scale_factor=1)
    page = ctx.new_page()
    page.on('console', lambda msg: report['errors'].append('console: ' + msg.text) if msg.type == 'error' else None)
    page.on('pageerror', lambda exc: report['errors'].append('pageerror: ' + str(exc)))
    page.goto((ROOT / 'wordport.html').as_uri() + suffix, wait_until='load', timeout=120000)
    page.wait_for_function('window.__game && __game.World.altars.length === 8', timeout=120000)
    page.evaluate('''__game.manual(true);__game.Player.hooks.lockLost=()=>{};__game.Player.hooks.lockFail=()=>{};
      window.__rr=__game.World.renderer.render.bind(__game.World.renderer);
      __game.World.renderer.render=()=>{__game.World.scene.updateMatrixWorld(true);__game.World.camera.updateMatrixWorld(true)};''')
    return ctx, page


def complete(page, finale=True):
    page.evaluate('''(finale) => {
      const P=__game.Store.d.progress; P.tutorial=true; P.level=8; P.finale=finale;
      for (const id of __game.WORD_IDS) P.solved[id]={stars:3,time:10};
      __game.Store.save(); __game.Game.start(); __game.step(1/30,4);
    }''', finale)


def return_home(page):
    page.evaluate('__game.Game.goHome();__game.step(1/30,50)')


def route_state(page):
    return page.evaluate('''({text:__game.UI.el.routeAction.textContent,
      hidden:__game.UI.el.routeAction.classList.contains('hidden'),
      objective:document.getElementById('objText').textContent,
      gate:__game.World.tut.spec,screen:__game.UI.screen})''')


def shot(page, name):
    page.evaluate('''__game.HUD.bannerT=0;__game.HUD.toastT=0;__game.HUD.clearSub();
      document.getElementById('banner').classList.remove('on');document.getElementById('toast').classList.remove('on');
      if(window.__rr)window.__rr(__game.World.scene,__game.World.camera)''')
    page.screenshot(path=str(OUT / name))


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/local/bin/chromium', headless=True,
        args=['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])

    # Rule synchronization: name the exact button, highlight it and reject an out-of-order hit with guidance.
    ctx, page = boot(browser, '?test&quest=cet4&voyage=2')
    star = page.locator('#githubStar')
    assert star.is_visible() and star.get_attribute('href') == 'https://github.com/xjsbx8/wordport'
    assert star.get_attribute('target') == '_blank' and 'noopener' in star.get_attribute('rel')
    ctx.route('https://github.com/xjsbx8/wordport', lambda route: route.fulfill(status=200, content_type='text/html', body='<title>WordPort</title>'))
    with page.expect_popup() as popup_info:
        star.click()
    popup = popup_info.value
    popup.wait_for_load_state('domcontentloaded')
    assert popup.url == 'https://github.com/xjsbx8/wordport', popup.url
    popup.close()
    report['githubStar'] = {'href': star.get_attribute('href'), 'target': star.get_attribute('target'), 'desktopVisible': star.is_visible()}
    page.evaluate('''__game.Game.start();__game.Player.teleport(0,0,-19.5,0,0);__game.step(1/30,5);
      window.__aimTut=i=>{const b=__game.World.tut.btns[i];__game.World.scene.updateMatrixWorld(true);
        const w=new __game.THREE.Vector3();b.getWorldPosition(w);const p=__game.Player.pos,dx=w.x-p.x,dz=w.z-p.z,dy=w.y-(p.y+1.6);
        __game.Player.teleport(p.x,p.y,p.z,Math.atan2(-dx,-dz),Math.atan2(dy,Math.hypot(dx,dz)));__game.step(1/30,3);
        return __game.Player.target;};true''')
    first = page.evaluate('''({next:__game.World.tut.spec.chips.map(c=>!!c.next),objective:document.getElementById('objText').textContent,
      target:(__aimTut(0)||{}).idx,prompt:document.getElementById('prompt').textContent})''')
    assert first['next'] == [True, False] and first['target'] == 0 and '①' in first['objective'] and '还剩 2 个' in first['prompt'], first
    rejected = page.evaluate('''() => {__game.Game.hit({type:'tutbtn',idx:1});return {done:__game.World.tut.done,toast:document.getElementById('toastText').textContent};}''')
    assert not rejected['done'][1] and '请先' in rejected['toast'], rejected
    second = page.evaluate('''() => {__game.Game.hit(__game.Player.target);__game.step(1/30,1);const r={done:__game.World.tut.done,next:__game.World.tut.spec.chips.map(c=>!!c.next),objective:document.getElementById('objText').textContent};
      __aimTut(1);r.prompt=document.getElementById('prompt').textContent;r.target=__game.Player.target&&__game.Player.target.idx;return r;}''')
    assert second['done'][0] and second['next'] == [False, True] and second['target'] == 1, second
    assert '②' in second['objective'] and '②' in second['prompt'] and '还剩 1 个' in second['prompt'], second
    shot(page, 'guide-tutorial-target.png')
    page.evaluate('__game.Game.hit(__game.Player.target);__game.step(1/30,55)')
    assert page.evaluate('__game.Store.d.progress.tutorial && __game.World.tut.state') == 'open'
    report['tutorialTarget'] = {'first': first, 'rejected': rejected, 'second': second}

    # Audit option, card, home, guide and review-start prompts with their actual actions.
    prompt_audit = page.evaluate('''() => {
      const G=__game.Game,out={};G.goto(0);G.arm();const al=G.altar,idx=al.options.findIndex(o=>o.state==='idle');
      __game.Player.target={type:'option',altar:al,idx};G.updatePrompt();out.option=document.getElementById('prompt').textContent;
      __game.Player.target={type:'card',id:G.L.word};G.updatePrompt();out.card=document.getElementById('prompt').textContent;
      __game.Player.target={type:'home'};G.updatePrompt();out.home=document.getElementById('prompt').textContent;
      __game.Player.target={type:'frog',frog:al.frog,role:'altar',index:0};G.updatePrompt();out.frog=document.getElementById('prompt').textContent;
      G.goto(2);G.arm();const a2=G.altar,i2=a2.options.findIndex(o=>o.group===1&&o.state==='idle');
      __game.Player.target={type:'option',altar:a2,idx:i2};G.updatePrompt();out.segment=document.getElementById('prompt').textContent;
      __game.Store.d.progress.solved[__game.LEVELS[0].word]={stars:3,time:10};__game.Player.target=null;
      G.hit({type:'option',altar:__game.World.reviewAltar,idx:0});out.reviewStarted=__game.Review.active;
      return out;
    }''')
    assert '选择' in prompt_audit['option'] and '单词卡并朗读' in prompt_audit['card'], prompt_audit
    assert '下一步指引' in prompt_audit['home'] and '本关诀窍' in prompt_audit['frog'], prompt_audit
    assert '第 2 / 2 段' in prompt_audit['segment'] and prompt_audit['reviewStarted'], prompt_audit
    report['promptAudit'] = prompt_audit
    ctx.close()

    # port: eight words solved but finale not visited -> guide to portal, not next voyage.
    ctx, page = boot(browser)
    complete(page, False)
    before_finale = route_state(page)
    assert before_finale['hidden'] and '终极传送门' in before_finale['objective'], before_finale
    assert not before_finale['gate'].get('chips') and '终极传送门' in before_finale['gate']['sub'], before_finale
    report['portBeforeFinale'] = before_finale
    ctx.close()

    # port: returning after finale -> persistent button, N shortcut and matching gate panel.
    ctx, page = boot(browser)
    complete(page, True)
    return_home(page)
    port_done = route_state(page)
    assert not port_done['hidden'] and '选择词库航线' in port_done['text'], port_done
    assert '按 N' in port_done['objective'] and '选择词库航线' in port_done['gate']['chips'][0]['t'], port_done
    shot(page, 'guide-port-return.png')
    page.keyboard.press('n')
    assert page.evaluate('__game.UI.screen') == 'practiceSetup'
    report['portAfterFinale'] = port_done
    ctx.close()

    # Dynamic voyage: the same persistent entry and N shortcut start the next voyage.
    ctx, page = boot(browser, '?test&quest=cet4&voyage=1')
    complete(page, True)
    return_home(page)
    page.evaluate('window.__nextGuided=0;__game.BookQuest.next=()=>{window.__nextGuided++};true')
    quest_done = route_state(page)
    assert not quest_done['hidden'] and '开启下一航线' in quest_done['text'], quest_done
    assert '按 N' in quest_done['objective'] and '开启下一航线' in quest_done['gate']['chips'][0]['t'], quest_done
    shot(page, 'guide-quest-return.png')
    page.keyboard.press('n'); page.evaluate('__game.step(1/30,40)')
    quest_after = page.evaluate('({next:window.__nextGuided,nextT:__game.Game.nextT,frozen:__game.Player.frozen,state:__game.Game.state,done:__game.Game.voyageDone(),finale:__game.Store.d.progress.finale,screen:__game.UI.screen})')
    print('quest after N', quest_after)
    assert quest_after['next'] == 1, quest_after
    report['questAfterFinale'] = quest_done
    ctx.close()

    # Every tutorial / level / card-close step exposes an explicit next action.
    ctx, page = boot(browser)
    page.evaluate('__game.Store.d.progress.tutorial=true;__game.Game.start();__game.step(1/30,3)')
    steps = []
    for i in range(8):
        state = page.evaluate('''(i) => {
          const G=__game.Game; if(G.cardOpen)G.closeCard(); G.goto(i); G.arm(); __game.step(1/30,3);
          const armed=document.getElementById('objText').textContent;
          for(let g=0;g<G.L.slots.length;g++){
            const idx=G.altar.options.findIndex(o=>o.group===g&&o.text===G.L.slots[g].ans&&o.state==='idle');
            G.choose(idx);__game.step(1/30,35);
          }
          __game.step(1/30,100);
          const card=document.getElementById('cardTip').textContent;
          if(G.cardOpen)G.closeCard();__game.step(1/30,3);
          return {level:i+1,armed,card,next:document.getElementById('objText').textContent};
        }''', i)
        assert '读全息任务' in state['armed'], state
        if i < 7:
            assert '第 ' + str(i + 2) + ' 关' in state['card'] and '第 ' + str(i + 2) + ' 关' in state['next'], state
        else:
            assert '终极传送门' in state['card'] and '终极传送门' in state['next'], state
        steps.append(state)
    report['levelSteps'] = steps
    shot(page, 'guide-level8-portal.png')
    ctx.close()

    # Mobile gets a large touch button at the same stage.
    ctx, page = boot(browser, mobile=True)
    complete(page, True)
    return_home(page)
    mobile_done = route_state(page)
    assert not mobile_done['hidden'] and '选择词库航线' in mobile_done['text'], mobile_done
    mobile_star = page.evaluate('''() => {const a=document.getElementById('githubStar').getBoundingClientRect(),h=document.getElementById('hudBtns').getBoundingClientRect(),s=document.getElementById('topRight').getBoundingClientRect();
      return {visible:!!(a.width&&a.height),right:a.right<=innerWidth,bottom:a.bottom,controlsTop:h.top,left:a.left,statsRight:s.right};}''')
    assert mobile_star['visible'] and mobile_star['right'] and mobile_star['bottom'] < mobile_star['controlsTop'] and mobile_star['statsRight'] <= mobile_star['left'] + 1, mobile_star
    report['githubStar']['mobile'] = mobile_star
    shot(page, 'guide-mobile-return.png')
    page.locator('#routeAction').tap()
    assert page.evaluate('__game.UI.screen') == 'practiceSetup'
    report['mobileAfterFinale'] = mobile_done
    ctx.close()
    browser.close()

(OUT / 'guidance-report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps({'errors': report['errors'], 'levelSteps': len(report['levelSteps']),
                  'portButton': report['portAfterFinale']['text'],
                  'questButton': report['questAfterFinale']['text'],
                  'mobileButton': report['mobileAfterFinale']['text']}, ensure_ascii=False, indent=2))
if report['errors']:
    raise SystemExit(2)
