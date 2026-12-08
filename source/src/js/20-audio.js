/* =====================================================================
 * 20-audio.js  ·  WebAudio 合成音效、生成式背景音乐、单词朗读
 * ===================================================================== */
const Audio = (() => {
  let ctx = null, master = null, sfxBus = null, bgmBus = null, echoIn = null, noiseBuf = null, seaGain = null;
  let vol = { master: .8, bgm: .45, sfx: .85 };
  const ok = () => !!ctx && ctx.state === 'running';

  function ensure() {
    if (ctx) return true;
    if (TEST) return false;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try { ctx = new AC(); } catch (e) { ctx = null; return false; }
    master = ctx.createGain(); master.gain.value = vol.master;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 18; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .22;
    master.connect(comp); comp.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = vol.sfx; sfxBus.connect(master);
    bgmBus = ctx.createGain(); bgmBus.gain.value = vol.bgm; bgmBus.connect(master);
    // 回声总线
    echoIn = ctx.createGain();
    const delay = ctx.createDelay(1.0); delay.delayTime.value = .34;
    const fb = ctx.createGain(); fb.gain.value = .36;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
    echoIn.connect(delay); delay.connect(lp); lp.connect(fb); fb.connect(delay); lp.connect(bgmBus);
    // 噪声缓冲
    const len = ctx.sampleRate * 2;
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    // 海浪环境声
    const sea = ctx.createBufferSource(); sea.buffer = noiseBuf; sea.loop = true;
    const sf = ctx.createBiquadFilter(); sf.type = 'lowpass'; sf.frequency.value = 520;
    seaGain = ctx.createGain(); seaGain.gain.value = 0;
    const lfo = ctx.createOscillator(); lfo.frequency.value = .13;
    const lfoG = ctx.createGain(); lfoG.gain.value = .035;
    lfo.connect(lfoG); lfoG.connect(seaGain.gain);
    sea.connect(sf); sf.connect(seaGain); seaGain.connect(master);
    sea.start(); lfo.start();
    return true;
  }
  function unlock() { if (ensure() && ctx.state === 'suspended') ctx.resume(); }
  function setVolumes(v) {
    vol = Object.assign(vol, v);
    if (!ctx) return;
    master.gain.value = vol.master; sfxBus.gain.value = vol.sfx; bgmBus.gain.value = vol.bgm;
  }

  /* ---------- 基础发声 ---------- */
  function tone(freq, dur, o) {
    if (!ok()) return;
    o = o || {};
    const t0 = ctx.currentTime + (o.at || 0);
    const osc = ctx.createOscillator(); osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t0 + dur);
    if (o.detune) osc.detune.value = o.detune;
    const g = ctx.createGain(); const v = o.vol == null ? .3 : o.vol;
    g.gain.setValueAtTime(.0001, t0);
    g.gain.exponentialRampToValueAtTime(v, t0 + (o.a || .006));
    if (o.hold) g.gain.setValueAtTime(v, t0 + (o.a || .006) + o.hold);
    g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    osc.connect(g); g.connect(o.dest || sfxBus);
    osc.start(t0); osc.stop(t0 + dur + .03);
  }
  function noise(dur, o) {
    if (!ok()) return;
    o = o || {};
    const t0 = ctx.currentTime + (o.at || 0);
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const flt = ctx.createBiquadFilter(); flt.type = o.type || 'lowpass';
    flt.frequency.setValueAtTime(o.f || 800, t0);
    if (o.to) flt.frequency.exponentialRampToValueAtTime(o.to, t0 + dur);
    flt.Q.value = o.q || .7;
    const g = ctx.createGain(); const v = o.vol == null ? .2 : o.vol;
    g.gain.setValueAtTime(.0001, t0);
    g.gain.exponentialRampToValueAtTime(v, t0 + (o.a || .006));
    g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    src.connect(flt); flt.connect(g); g.connect(o.dest || sfxBus);
    src.start(t0, Math.random() * 1.5); src.stop(t0 + dur + .03);
  }

  /* ---------- 音效 ---------- */
  const S = {
    click() { tone(880, .05, { type: 'triangle', vol: .14 }); },
    tick() { tone(1500, .018, { vol: .04, type: 'square' }); },
    hover() { tone(1250, .03, { vol: .05 }); },
    whoosh() { noise(.2, { type: 'bandpass', f: 500, to: 1900, q: 1.1, vol: .14 }); },
    hit() { tone(175, .15, { type: 'triangle', to: 70, vol: .5 }); noise(.06, { type: 'highpass', f: 1800, vol: .22 }); },
    clack() { tone(240, .08, { type: 'square', to: 120, vol: .16 }); noise(.06, { type: 'bandpass', f: 1200, vol: .3 }); },
    wrong() {
      tone(155, .2, { type: 'sawtooth', vol: .2 }); tone(116, .3, { type: 'sawtooth', vol: .2, at: .15 });
      noise(.12, { f: 320, vol: .22 });
    },
    correct() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, .42, { type: 'triangle', vol: .26, at: i * .075 }));
      tone(2093, .6, { vol: .07, at: .3 }); tone(1567.98, .6, { vol: .06, at: .22 });
    },
    assemble() { tone(300, .32, { to: 920, vol: .18 }); },
    rumble(dur) { dur = dur || 2; noise(dur, { type: 'lowpass', f: 95, to: 60, vol: .55, a: .12 }); tone(46, dur, { vol: .26, a: .12 }); },
    water(dur) { dur = dur || 2.2; noise(dur, { type: 'bandpass', f: 900, to: 1700, q: .6, vol: .2, a: .25 }); },
    splash() { noise(.55, { type: 'highpass', f: 600, to: 2600, vol: .32 }); tone(210, .22, { to: 60, vol: .2 }); },
    pop() { tone(920, .17, { to: 170, vol: .34 }); noise(.04, { type: 'highpass', f: 3000, vol: .2 }); },
    sparkle(i) {
      const sc = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1567.98, 1760, 2093, 2349.3, 2637];
      const f = sc[(i || 0) % sc.length];
      tone(f, .5, { type: 'triangle', vol: .2 }); tone(f * 2, .3, { vol: .05 });
    },
    pearl() { tone(1318.5, .13, { vol: .24 }); tone(1975.5, .3, { vol: .2, at: .09 }); },
    hint() { tone(880, .55, { vol: .14 }); tone(1318.5, .55, { vol: .09, at: .07 }); },
    star(i) { tone([783.99, 987.77, 1174.66][i] || 783.99, .34, { type: 'triangle', vol: .24 }); },
    fanfare() {
      const seq = [[523.25, 0], [659.25, .12], [783.99, .24], [1046.5, .36], [783.99, .56], [1046.5, .68]];
      seq.forEach(s => { tone(s[0], .5, { type: 'triangle', vol: .26, at: s[1] }); tone(s[0] / 2, .5, { type: 'sine', vol: .14, at: s[1] }); });
      tone(1318.5, 1.1, { vol: .12, at: .9 }); tone(1567.98, 1.1, { vol: .1, at: .9 });
    },
    step(surface) { noise(.05, { type: 'lowpass', f: surface === 'wood' ? 420 : 720, vol: .07 }); },
    jump() { tone(250, .12, { to: 430, vol: .07 }); },
    land() { noise(.09, { type: 'lowpass', f: 300, vol: .2 }); },
    horn() { tone(196, 1.1, { type: 'sawtooth', vol: .1, a: .09 }); tone(246.94, 1.1, { type: 'sawtooth', vol: .08, a: .09 }); },
    portal() {
      tone(110, 2.4, { type: 'sawtooth', vol: .09, a: .5, to: 220 }); tone(164.8, 2.4, { type: 'sawtooth', vol: .07, a: .5, to: 329.6, detune: 12 });
      tone(440, 1.6, { to: 1760, vol: .12, at: .2 }); noise(2.2, { type: 'bandpass', f: 400, to: 3200, q: 2, vol: .12, a: .6 });
    },
    gull() { tone(1500, .16, { to: 1050, vol: .05, type: 'triangle' }); tone(1450, .2, { to: 980, vol: .045, type: 'triangle', at: .22 }); },
    respawn() { tone(392, .2, { vol: .14 }); tone(587.33, .3, { vol: .14, at: .14 }); }
  };
  function play(name, arg) { if (!ok()) return; const f = S[name]; if (f) { try { f(arg); } catch (e) { /* 忽略单次发声错误 */ } } }

  /* ---------- 生成式背景音乐 ---------- */
  const MOODS = [
    { root: 261.63, prog: [0, 7, 9, 5], penta: [0, 2, 4, 7, 9], dens: .5 },    // 码头
    { root: 293.66, prog: [0, 5, 9, 7], penta: [0, 2, 4, 7, 9], dens: .55 },   // 海上
    { root: 246.94, prog: [0, 9, 5, 7], penta: [0, 3, 5, 7, 10], dens: .45 },  // 矿洞 / 悬崖
    { root: 329.63, prog: [0, 7, 9, 5], penta: [0, 2, 4, 7, 9], dens: .6 },    // 云端
    { root: 392.00, prog: [0, 5, 7, 0], penta: [0, 2, 4, 7, 9], dens: .7 }     // 总览
  ];
  const STEPS = [0, 2, 4, 5, 7, 9, 11];
  const deg = (root, d) => root * Math.pow(2, Math.floor(d / 7) + STEPS[((d % 7) + 7) % 7] / 12);
  const B = { on: false, timer: null, next: 0, beat: 0, mood: 0, len: .3, seed: makeRng(20261208) };
  function pad(freq, t, dur, v) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .9); g.gain.setValueAtTime(v, t + dur - .5); g.gain.linearRampToValueAtTime(.0001, t + dur + .9);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
    [['sine', 0], ['triangle', 6]].forEach(p => { const o = ctx.createOscillator(); o.type = p[0]; o.frequency.value = freq; o.detune.value = p[1]; o.connect(lp); o.start(t); o.stop(t + dur + 1); });
    lp.connect(g); g.connect(bgmBus);
  }
  function pluck(freq, t, v) {
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = freq;
    const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + 1.1);
    o.connect(g); g.connect(bgmBus); g.connect(echoIn); o.start(t); o.stop(t + 1.15);
  }
  function beat(b, t) {
    const m = MOODS[B.mood], pos = b % 8, bar = Math.floor(b / 8);
    const r = m.prog[bar % m.prog.length];
    if (pos === 0) {
      const dur = B.len * 8;
      [0, 2, 4].forEach(k => pad(deg(m.root, r + k), t, dur, .045));
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = deg(m.root, r) / 2;
      const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.11, t + .05); g.gain.linearRampToValueAtTime(.0001, t + dur);
      o.connect(g); g.connect(bgmBus); o.start(t); o.stop(t + dur + .05);
    }
    if (B.seed() < m.dens) {
      const oct = B.seed() < .3 ? 14 : 7;
      const n = m.penta[Math.floor(B.seed() * m.penta.length)] + oct;
      pluck(deg(m.root, n), t, .05 + B.seed() * .04);
    }
  }
  function tick() {
    if (!ok() || !B.on) return;
    if (B.next < ctx.currentTime) B.next = ctx.currentTime + .05;
    while (B.next < ctx.currentTime + .5) { beat(B.beat++, B.next); B.next += B.len; }
  }
  function startBgm() {
    if (!ok() || B.on) return;
    B.on = true; B.next = ctx.currentTime + .1; B.beat = 0;
    B.timer = setInterval(tick, 110);
    seaGain.gain.setTargetAtTime(.06, ctx.currentTime, 1.2);
  }
  function stopBgm() {
    B.on = false; if (B.timer) { clearInterval(B.timer); B.timer = null; }
    if (seaGain) seaGain.gain.setTargetAtTime(0, ctx.currentTime, .4);
  }
  function setMood(i) { B.mood = clamp(i | 0, 0, MOODS.length - 1); }

  /* ---------- 朗读 ---------- */
  let voice = null;
  function pickVoice() {
    if (!('speechSynthesis' in window)) return;
    const vs = speechSynthesis.getVoices() || [];
    voice = vs.find(v => /en[-_]US/i.test(v.lang) && /Google|Natural|Aria|Jenny|Samantha/i.test(v.name)) || vs.find(v => /^en/i.test(v.lang)) || null;
  }
  if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  function speak(text, rate) {
    if (TEST || !Store.d.settings.voice || !('speechSynthesis' in window)) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = rate || .88; u.volume = clamp(vol.master * 1.2, 0, 1);
      if (voice) u.voice = voice;
      speechSynthesis.speak(u);
    } catch (e) { /* 忽略 */ }
  }
  function stopSpeak() { if ('speechSynthesis' in window) { try { speechSynthesis.cancel(); } catch (e) { /* 忽略 */ } } }

  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else if (B.on || ctx.state === 'suspended') ctx.resume();
  });

  return { unlock, setVolumes, play, startBgm, stopBgm, setMood, speak, stopSpeak, get ready() { return ok(); }, get bgmOn() { return B.on; } };
})();
