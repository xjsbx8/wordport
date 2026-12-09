from pathlib import Path
import json
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'tools' / 'test' / 'quest-shots'
OUT.mkdir(parents=True, exist_ok=True)
report = {'errors': [], 'port': {}, 'quest': {}}


def shot(page, name):
    page.evaluate('''__game.HUD.bannerT=0; document.getElementById('banner').classList.remove('on');
      if(window.__rr)window.__rr(__game.World.scene,__game.World.camera)''')
    page.screenshot(path=str(OUT / name))


def boot(page, suffix='?test'):
    page.goto((ROOT / 'wordport.html').as_uri() + suffix, wait_until='load', timeout=120000)
    page.wait_for_function('window.__game && __game.World.altars.length === 8', timeout=120000)
    page.evaluate('''__game.manual(true);
      window.__rr=__game.World.renderer.render.bind(__game.World.renderer);
      __game.World.renderer.render=()=>{__game.World.scene.updateMatrixWorld(true);__game.World.camera.updateMatrixWorld(true)};
      __game.Store.d.progress.tutorial=true;
      __game.Game.start(); __game.step(1/30,3);''')


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/local/bin/chromium', headless=True,
        args=['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width': 1440, 'height': 900})
    page.on('console', lambda msg: report['errors'].append('console: ' + msg.text) if msg.type == 'error' else None)
    page.on('pageerror', lambda exc: report['errors'].append('pageerror: ' + str(exc)))

    boot(page)
    registered = page.evaluate('''({
      frogs:__game.World.frogs.filter(f=>f.story).length,
      targets:__game.World.interact.filter(e=>e.type==='frog').length,
      roles:__game.World.frogs.filter(f=>f.story).map(f=>({role:f.story.role,index:f.story.index})),
      achievements:['guideChat','guideBuddy'].every(id=>__game.Game && !!id)
    })''')
    assert registered['frogs'] == 10 and registered['targets'] == 10, registered
    assert sum(r['role'] == 'altar' for r in registered['roles']) == 8, registered
    assert any(r['role'] == 'guide' for r in registered['roles']) and any(r['role'] == 'finale' for r in registered['roles']), registered

    # Aim at the real 3D hit mesh, verify the prompt and click through Game.hit.
    aim = page.evaluate('''() => {
      const f=__game.World.guideFrog, p=f.group.position;
      __game.Player.teleport(p.x,p.y,p.z+2.8,0,Math.atan2(.93-1.62,2.8));
      __game.step(1/30,3);
      return {target:__game.Player.target && __game.Player.target.type,
        role:__game.Player.target && __game.Player.target.role,
        prompt:document.getElementById('prompt').textContent,
        near:f.story.near,lastGreet:f.story.lastGreet};
    }''')
    assert aim['target'] == 'frog' and aim['role'] == 'guide', aim
    assert '向导' in aim['prompt'], aim
    shot(page, 'story-guide-prompt.png')

    first = page.evaluate('''() => {
      __game.Game.hit(__game.Player.target); __game.step(1/30,2);
      const f=__game.World.guideFrog;
      return {chats:f.story.chat,total:__game.Store.d.stats.guideChats,
        ach:!!__game.Store.d.ach.guideChat,text:document.getElementById('subText').textContent,
        hits:__game.Store.d.stats.hits};
    }''')
    assert first['chats'] == 1 and first['total'] == 1 and first['ach'], first
    assert first['text'] and first['hits'] == 0, first
    shot(page, 'story-guide-chat.png')

    cycle = page.evaluate('''() => {
      const f=__game.World.guideFrog, t=__game.Player.target;
      __game.Game.hit(t); __game.Game.hit(t); __game.step(1/30,2);
      return {chats:f.story.chat,total:__game.Store.d.stats.guideChats,
        cheer:f.cheerT,queued:__game.HUD.subQ.map(s=>s.t),text:document.getElementById('subText').textContent};
    }''')
    assert cycle['chats'] == 3 and cycle['total'] == 3 and cycle['cheer'] > 0, cycle
    assert any('击掌' in s for s in cycle['queued']) or '击掌' in cycle['text'], cycle
    shot(page, 'story-guide-highfive.png')

    # Arm an altar, chat through its real target and make the second turn a counted hint.
    altar = page.evaluate('''() => {
      __game.Game.goto(0); __game.Game.arm();
      const f=__game.Game.altar.frog,p=f.group.position;
      __game.Player.teleport(p.x,p.y,p.z+2.8,0,Math.atan2(.93-1.62,2.8));
      __game.step(1/30,3);
      const target=__game.Player.target;
      if(!target || target.type!=='frog') return {target:target&&target.type,prompt:document.getElementById('prompt').textContent};
      __game.Game.hit(target); __game.Game.hit(target); __game.step(1/30,2);
      return {target:target.type,index:target.index,chats:f.story.chat,
        hints:__game.Game.hints,totalHints:__game.Store.d.stats.hints,
        intro:__game.FrogStory.levelLines(__game.Game,0).intro,
        queued:__game.HUD.subQ.map(s=>s.t),text:document.getElementById('subText').textContent};
    }''')
    assert altar['target'] == 'frog' and altar['index'] == 0 and altar['chats'] == 2, altar
    assert altar['hints'] == 1 and altar['totalHints'] == 1, altar
    assert any('正式提示' in s for s in altar['queued']) or '正式提示' in altar['text'], altar
    shot(page, 'story-altar-hint.png')

    # Wrong answer, delayed midpoint remark, correct answer and card-close reaction.
    events = page.evaluate('''() => {
      const G=__game.Game, wrong=G.altar.options.findIndex(o=>o.text!==G.L.slots[0].ans&&o.state==='idle');
      G.choose(wrong);
      const wrongCount=__game.FrogStory.wrongCount;
      G.enterT=G.t-13; __game.FrogStory.midDone=false; __game.step(1/30,2);
      const midDone=__game.FrogStory.midDone;
      const idx=G.altar.options.findIndex(o=>o.text===G.L.slots[0].ans&&o.state==='idle');
      G.choose(idx); __game.step(1/30,120);
      const card=!!G.cardOpen;
      if(G.cardOpen)G.closeCard();
      __game.step(1/30,2);
      return {wrongCount,midDone,card,solved:G.solved,after:__game.FrogStory.levelLines(G,0).after,
        queued:__game.HUD.subQ.map(s=>s.t)};
    }''')
    assert events['wrongCount'] >= 1 and events['midDone'] and events['card'] and events['solved'], events
    assert events['after'] in events['queued'] or not events['queued'], events

    # An old altar must retain its own level context after the player moves on.
    old = page.evaluate('''() => {
      __game.Game.goto(1); __game.Game.arm();
      const f=__game.World.altars[0].frog; f.story.chat=0;
      __game.HUD.clearSub(); __game.FrogStory.chat(f,'altar',0);
      const expected=__game.FrogStory.levelLines(__game.Game,0).chat;
      const other=__game.FrogStory.levelLines(__game.Game,1).chat;
      return {expected,other,last:__game.HUD.subQ[__game.HUD.subQ.length-1].t,
        solved:!!__game.Store.d.progress.solved[__game.LEVELS[0].word]};
    }''')
    assert old['last'] == old['expected'] and old['last'] != old['other'] and old['solved'], old

    pearl_fall = page.evaluate('''() => {
      __game.Game.gotPearl(0); __game.Game.fall(); __game.step(1/30,30);
      return {pearl:!!__game.Store.d.progress.pearls[0],falling:__game.Game.falling,
        chats:__game.Store.d.stats.guideChats};
    }''')
    assert pearl_fall['pearl'] and not pearl_fall['falling'], pearl_fall

    # Unlock the second achievement through real chat calls and check the finale reaction.
    finale = page.evaluate('''() => {
      const f=__game.World.guideFrog;
      while(__game.Store.d.stats.guideChats<8)__game.FrogStory.chat(f,'guide',-1);
      const buddy=!!__game.Store.d.ach.guideBuddy;
      __game.Game.goto(8); __game.Game.finale(); __game.step(1/30,3);
      return {buddy,state:__game.Game.state,finale:__game.Store.d.progress.finale,
        cheer:__game.World.finaleFrog.cheerT,text:document.getElementById('subText').textContent};
    }''')
    assert finale['buddy'] and finale['state'] == 'finale' and finale['finale'], finale
    shot(page, 'story-finale-chat.png')

    # The final portal must keep working after the first visit and after "Continue" on a finished save.
    portal = page.evaluate('''() => {
      const G=__game.Game, P=__game.Store.d.progress, enter=() => { __game.Player.teleport(0,30.4,-369.5,0,0); __game.step(1/30,60); return G.state; };
      for (const L of __game.LEVELS) if (!P.solved[L.word]) P.solved[L.word] = { stars: 3, time: 10 };
      P.finale = false; __game.Store.save();
      G.start(); __game.step(1/30,3);
      const first = { active: __game.World.portal.active, used: __game.World.portal.used, state: enter() };
      G.closeSummary(); G.goHome(); __game.step(1/30,45);
      const home={state:G.state,z:__game.Player.pos.z,used:__game.World.portal.used};
      const reenter=enter();
      G.start(); __game.step(1/30,3);
      const cont={used:__game.World.portal.used,finale:__game.Store.d.progress.finale};
      const again=enter();
      return {first,home,reenter,cont,again};
    }''')
    assert portal['first']['active'] and not portal['first']['used'] and portal['first']['state'] == 'finale', portal
    assert portal['home']['state'] == 'play' and abs(portal['home']['z'] - 6) < .1 and not portal['home']['used'], portal
    assert portal['reenter'] == 'finale' and not portal['cont']['used'] and portal['cont']['finale'], portal
    assert portal['again'] == 'finale', portal
    report['port']['portal'] = portal
    report['port'] = {'registered': registered, 'aim': aim, 'first': first, 'cycle': cycle,
                      'altar': altar, 'events': events, 'old': old, 'pearlFall': pearl_fall, 'finale': finale, 'portal': portal}

    # Dynamic vocabulary: type-specific lines and an actual two-part assembly progress remark.
    boot(page, '?test&quest=cet4&voyage=1')
    dynamic = page.evaluate('''() => {
      const G=__game.Game; G.goto(2); G.arm(); __game.step(1/30,3);
      const intro=__game.FrogStory.levelLines(G,2).intro;
      const first=G.altar.options.findIndex(o=>o.group===0&&o.text===G.L.slots[0].ans&&o.state==='idle');
      G.choose(first); __game.step(1/30,2);
      const progress=__game.HUD.subQ.map(s=>s.t).concat([document.getElementById('subText').textContent]);
      __game.step(1/30,35);
      const second=G.altar.options.findIndex(o=>o.group===1&&o.text===G.L.slots[1].ans&&o.state==='idle');
      G.choose(second); __game.step(1/30,100);
      return {intro,progress,solved:G.solved,card:!!G.cardOpen,word:__game.WORDS[G.L.word].word,
        frogs:__game.World.interact.filter(e=>e.type==='frog').length};
    }''')
    assert dynamic['frogs'] == 10 and dynamic['solved'] and dynamic['card'], dynamic
    assert '词段' in dynamic['intro'] and any('还剩一块' in s for s in dynamic['progress']), dynamic

    # After a finished voyage, the gate panel becomes the "next voyage" button with its own guidance.
    gate = page.evaluate('''() => {
      const G=__game.Game, P=__game.Store.d.progress;
      if (G.cardOpen) G.closeCard();
      let next=0; __game.BookQuest.next=() => { window.__nextVoyages = (window.__nextVoyages || 0) + 1; };
      for (const L of __game.LEVELS) if (!P.solved[L.word]) P.solved[L.word]={stars:3,time:10};
      P.tutorial=true; P.finale=true; G.start(); __game.step(1/30,3);
      const objective=document.getElementById('objText').textContent;
      const b=__game.World.tut.btns[0]; __game.World.scene.updateMatrixWorld(true);
      const w=new __game.THREE.Vector3(); b.getWorldPosition(w);
      __game.Player.teleport(0,0,w.z+3.2,0,Math.atan2(w.y-1.6,3.2)); __game.step(1/30,3);
      const target=__game.Player.target;
      const before={objective,prompt:document.getElementById('prompt').textContent,type:target&&target.type,idx:target&&target.idx,
        chip:__game.World.tut.spec.chips[0].t,sub:__game.World.tut.spec.sub,state:__game.World.tut.state};
      return {before,next:0,frozen:false,aim:[0,0,w.z+3.2,Math.atan2(w.y-1.6,3.2)]};
    }''')
    assert '开启下一航线' in gate['before']['objective'] and '开启下一航线' in gate['before']['prompt'], gate
    assert gate['before']['type'] == 'tutbtn' and gate['before']['idx'] == 0 and gate['before']['state'] == 'open', gate
    shot(page, 'story-next-voyage.png')
    page.evaluate('(a) => { __game.Player.teleport(a[0],a[1],a[2],0,a[3]); __game.step(1/30,3); __game.Game.hit(__game.Player.target); __game.step(1/30,40); }', gate.pop('aim'))
    gate.update(page.evaluate('({next:window.__nextVoyages, frozen:__game.Player.frozen})'))
    assert gate['next'] == 1 and gate['frozen'], gate
    report['quest'] = dict(dynamic, gate=gate)

    # Mobile uses the same ray target, but activates it through the touch hit button.
    mobile = browser.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=1, is_mobile=True, has_touch=True)
    mobile.on('console', lambda msg: report['errors'].append('mobile console: ' + msg.text) if msg.type == 'error' else None)
    mobile.on('pageerror', lambda exc: report['errors'].append('mobile pageerror: ' + str(exc)))
    boot(mobile)
    mobile_aim = mobile.evaluate('''() => {
      const f=__game.World.guideFrog,p=f.group.position;
      __game.Player.teleport(p.x,p.y,p.z+2.8,0,Math.atan2(.93-1.62,2.8));
      __game.step(1/30,3);
      return {target:__game.Player.target&&__game.Player.target.type,
        prompt:document.getElementById('prompt').textContent,
        touch:document.body.classList.contains('touch')};
    }''')
    assert mobile_aim['target'] == 'frog' and mobile_aim['touch'] and '点击' in mobile_aim['prompt'], mobile_aim
    shot(mobile, 'story-mobile-prompt.png')
    mobile.locator('#tHit').tap()
    mobile.evaluate('__game.step(1/30,2)')
    mobile_chat = mobile.evaluate('''({chats:__game.World.guideFrog.story.chat,
      total:__game.Store.d.stats.guideChats,text:document.getElementById('subText').textContent})''')
    assert mobile_chat['chats'] == 1 and mobile_chat['total'] == 1 and mobile_chat['text'], mobile_chat
    shot(mobile, 'story-mobile-chat.png')
    report['mobile'] = {'aim': mobile_aim, 'chat': mobile_chat}
    mobile.close()
    browser.close()

(OUT / 'story-report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps(report, ensure_ascii=False, indent=2))
if report['errors']:
    raise SystemExit(2)
