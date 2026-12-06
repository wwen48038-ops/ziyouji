/* 《字游记》音频模块：古风背景音乐 + 音效，全部用 Web Audio API 现场合成，不加载任何外部文件。
 * 三首曲子都是原创五声音阶旋律，用简谱式字符串写谱。
 * 记谱法说明：
 *   1 2 3 5 6 = 宫 商 角 徵 羽（do re mi sol la），0 = 休止
 *   ' 高八度，, 低八度（可叠加）
 *   默认一拍；_ 半拍，__ 四分之一拍；. 附点（再加一半）
 *   单独的 - 表示把前一个音（或休止）延长一拍
 *   | 分隔小节
 */
(function () {
  'use strict';
  var ZY = window.ZY = window.ZY || {};

  // ---------- 小工具 ----------
  function noop() {}
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function sget(k, d) {
    try { return (ZY.store && ZY.store.get) ? ZY.store.get(k, d) : d; } catch (e) { return d; }
  }
  function sset(k, v) {
    try { if (ZY.store && ZY.store.set) ZY.store.set(k, v); } catch (e) { /* 静默 */ }
  }
  // 自带的极简造 DOM 函数（不依赖加载顺序）
  function h(tag, props) {
    var n = document.createElement(tag), k, i, c;
    props = props || {};
    for (k in props) {
      if (!Object.prototype.hasOwnProperty.call(props, k) || props[k] == null || props[k] === false) continue;
      if (k === 'class') n.className = props[k];
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), props[k]);
      else if (k === 'text') n.textContent = props[k];
      else n.setAttribute(k, props[k] === true ? '' : String(props[k]));
    }
    for (i = 2; i < arguments.length; i++) {
      c = arguments[i];
      if (c == null) continue;
      if (Array.isArray(c)) c.forEach(function (x) { if (x != null) n.appendChild(typeof x === 'string' ? document.createTextNode(x) : x); });
      else n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    }
    return n;
  }

  // ---------- 乐谱 ----------
  var SEMI = { 1: 0, 2: 2, 3: 4, 5: 7, 6: 9 };

  var TRACKS = [
    {
      id: 'mochi', title: '墨池春晓', mode: '宫调', mood: '舒缓',
      desc: '宫调式，慢板。像清早在池边磨墨，春水轻轻起波纹。',
      bpm: 66, beatsPerBar: 4, tonic: 293.66, // 1 = D4
      score:
        // 起：主题，落在宫音
        '1_ 2_ 3 5 3_ 2_ | 1 - 6, 5, | 6,_ 1_ 2 3 5_ 3_ | 2 - - 0 |' +
        '3_ 5_ 6 5 3_ 2_ | 1 2 3 - | 5_ 3_ 2_ 1_ 6, 2_ 1_ | 1 - - - |' +
        // 承：音区抬高，换个说法再说一遍，停在商音
        '5_ 6_ 1\' 6 5_ 3_ | 5 - 3 2 | 1_ 2_ 3_ 5_ 6 5_ 6_ | 5 - - 0 |' +
        '6_ 5_ 3 2_ 3_ 5 | 3. 2_ 1 2 | 3_ 2_ 1_ 6,_ 5, 6,_ 1_ | 2 - - - |' +
        // 转：高音区展开，节奏更密
        '6 1\' 2\' - | 3\'_ 2\'_ 1\' 6 5 | 6_ 1\'_ 6_ 5_ 3 5 | 6 - - 0 |' +
        '1\'_ 2\'_ 1\'_ 6_ 5 3 | 5_ 6_ 5_ 3_ 2 - | 3 5 6_ 5_ 3_ 2_ | 3 - - 0 |' +
        // 合：主题再现，收在宫音
        '1_ 2_ 3 5 3_ 2_ | 1 - 6, 5, | 6,_ 1_ 2 3 5_ 3_ | 2 - - 0 |' +
        '3_ 5_ 6 1\' 6_ 5_ | 5 3 2_ 3_ 5 | 2_ 3_ 2_ 1_ 6, 2 | 1 - - - |' +
        '0 - - - '
    },
    {
      id: 'zhuying', title: '竹影', mode: '羽调', mood: '轻快',
      desc: '羽调式，小快板。风吹竹叶，影子在窗纸上一跳一跳。',
      bpm: 112, beatsPerBar: 2, tonic: 349.23, // 1 = F4，羽音 6 = D
      score:
        // A 起
        '6,_ 1_ 2_ 3_ | 1_ 2_ 6, | 3_ 5_ 6_ 5_ | 3 - |' +
        '2_ 3_ 5_ 3_ | 2_ 1_ 6,_ 1_ | 3_ 2_ 1_ 2_ | 6, - |' +
        // A' 承：同样开头，往上走，停在角音
        '6,_ 1_ 2_ 3_ | 5_ 6_ 5 | 3_ 5_ 6_ 1\'_ | 6 - |' +
        '5_ 6_ 5_ 3_ | 2_ 3_ 2_ 1_ | 6,_ 1_ 2_ 3_ | 3 - |' +
        // B 转：高音区，碎音像竹叶沙沙
        '6__ 6__ 1\'_ 6_ 5_ | 3_ 5_ 6 | 1\'__ 1\'__ 2\'_ 1\'_ 6_ | 5 - |' +
        '6_ 5_ 3_ 5_ | 6_ 1\'_ 2\' | 3\'_ 2\'_ 1\'_ 6_ | 6 - |' +
        // B' 变化
        '3\'_ 2\'_ 1\'_ 2\'_ | 3\'_ 2\'_ 1\' | 6_ 1\'_ 6_ 5_ | 3 - |' +
        '5_ 6_ 5_ 3_ | 2_ 3_ 5 | 3_ 2_ 1_ 2_ | 3 - |' +
        // A'' 合：主题再现，收在羽音
        '6,_ 1_ 2_ 3_ | 1_ 2_ 6, | 3_ 5_ 6_ 5_ | 3 - |' +
        '5_ 3_ 2_ 1_ | 2_ 3_ 1_ 2_ | 2_ 3_ 2_ 1_ | 6, - |' +
        '0 - '
    },
    {
      id: 'shanyue', title: '山月', mode: '徵调', mood: '悠远',
      desc: '徵调式，很慢。月亮升上山头，箫声飘得很远很远。',
      bpm: 54, beatsPerBar: 4, tonic: 261.63, // 1 = C4，徵音 5 = G
      score:
        // 引子
        '5, 1 2 - | 5, - - 0 |' +
        // 起
        '5 - 6 1\' | 6. 5_ 3 - | 2 3 5 3_ 2_ | 1 - - 0 |' +
        '6, 1 2 3_ 5_ | 3. 2_ 1 6, | 5, - 6, 1 | 2 - - - |' +
        // 承：大跳进入高处，停在徵音
        '5 - 6 1\' | 2\'. 1\'_ 6 - | 1\' 6 5 3_ 5_ | 6 - - 0 |' +
        '5 3 2 3_ 5_ | 1. 2_ 3 5 | 2 - 3_ 2_ 1 | 5 - - 0 |' +
        // 转：最高处，像月亮升到山顶
        '1\' 2\' 3\' - | 2\'_ 3\'_ 2\'_ 1\'_ 6 - | 5 6 1\' 2\'_ 1\'_ | 6 - - 0 |' +
        '3\' - 2\' 1\' | 6. 1\'_ 5 - | 3 5 6 1\'_ 6_ | 5 - - - |' +
        // 合：回到开头的样子，慢慢落回徵音
        '5 - 6 1\' | 6. 5_ 3 - | 2 3 5 6_ 5_ | 3 - - 0 |' +
        '6, 1 2 3_ 2_ | 1. 6,_ 5, - | 6, 1 2. 3_ | 5 - - - |' +
        '0 - - - '
    }
  ];

  function parseScore(tr) {
    var evs = [], bars = tr.score.split('|'), b, toks, i, t, m, beats, ev, barStart = 0;
    for (b = 0; b < bars.length; b++) {
      toks = bars[b].trim().split(/\s+/).filter(Boolean);
      if (!toks.length) continue;
      var first = true;
      for (i = 0; i < toks.length; i++) {
        t = toks[i];
        if (t === '-') { if (evs.length) evs[evs.length - 1].beats += 1; continue; }
        m = /^([0-7])([',]*)(_{0,2})(\.?)$/.exec(t);
        if (!m) continue;
        beats = 1 / Math.pow(2, m[3].length) * (m[4] ? 1.5 : 1);
        var oct = 0, j;
        for (j = 0; j < m[2].length; j++) oct += m[2][j] === '\'' ? 1 : -1;
        ev = { deg: +m[1], oct: oct, beats: beats, bar: barStart, down: first };
        evs.push(ev);
        first = false;
      }
      barStart++;
    }
    tr.events = evs;
    tr.bars = barStart;
  }
  TRACKS.forEach(parseScore);

  function degFreq(tonic, deg, oct) {
    return tonic * Math.pow(2, ((SEMI[deg] || 0) + 12 * oct) / 12);
  }

  // ---------- 状态 ----------
  var AC = window.AudioContext || window.webkitAudioContext;
  var supported = !!AC;
  var ctx = null, master = null, comp = null, musicBus = null, sfxBus = null, revIn = null, noiseBuf = null;
  var playGain = null, timer = null, playing = false;
  var interacted = false;
  var listeners = [];
  var ksCache = {};

  var volume = clamp(+sget('audio.vol', 0.5), 0, 1);
  if (isNaN(volume)) volume = 0.5;
  var sfxEnabled = sget('audio.sfx', true) !== false;
  var trackIdx = 0;
  (function () {
    var saved = sget('audio.track', 'mochi');
    for (var i = 0; i < TRACKS.length; i++) if (TRACKS[i].id === saved) trackIdx = i;
  })();
  var pos = { idx: 0, next: 0 };

  function emit() {
    var st = { playing: playing, track: TRACKS[trackIdx].id, volume: volume, sfx: sfxEnabled, supported: supported };
    listeners.slice().forEach(function (fn) { try { fn(st); } catch (e) { /* 静默 */ } });
  }

  function markInteracted() { interacted = true; }
  try {
    window.addEventListener('pointerdown', markInteracted, true);
    window.addEventListener('keydown', markInteracted, true);
    window.addEventListener('touchstart', markInteracted, true);
  } catch (e) { /* 静默 */ }

  // ---------- 音频图：音源 → 总线 → (干声 + 混响) → 压缩 → 主音量 → 输出 ----------
  function makeImpulse(c) {
    var sr = c.sampleRate, len = Math.floor(sr * 3.2), buf = c.createBuffer(2, len, sr), ch, d, i, t, lp, pre = Math.floor(sr * 0.025);
    for (ch = 0; ch < 2; ch++) {
      d = buf.getChannelData(ch); lp = 0;
      for (i = pre; i < len; i++) {
        t = (i - pre) / sr;
        // 低通过的噪声，按指数衰减：越往后越暗、越轻
        var k = 0.35 + 0.5 * Math.exp(-t * 1.5);
        lp += k * ((Math.random() * 2 - 1) - lp);
        d[i] = lp * Math.exp(-t * 2.1) * 0.6;
      }
      // 几个早期反射：像亭子的柱子和屋檐
      [0.031, 0.047, 0.071, 0.093].forEach(function (s, n) {
        var p = Math.floor(sr * (s + ch * 0.004));
        if (p < len) d[p] += (n % 2 ? -0.5 : 0.55) / (n + 1);
      });
    }
    return buf;
  }

  function ensureCtx() {
    if (!supported) return null;
    try {
      if (!ctx) {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = volume * 0.9;
        comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -18; comp.knee.value = 12; comp.ratio.value = 4;
        comp.attack.value = 0.005; comp.release.value = 0.25;
        comp.connect(master); master.connect(ctx.destination);

        var rev = ctx.createConvolver();
        rev.buffer = makeImpulse(ctx);
        var wet = ctx.createGain(); wet.gain.value = 0.42;
        revIn = ctx.createGain();
        revIn.connect(rev); rev.connect(wet); wet.connect(comp);

        musicBus = ctx.createGain(); musicBus.gain.value = 0.8;
        musicBus.connect(comp);
        var send = ctx.createGain(); send.gain.value = 0.9;
        musicBus.connect(send); send.connect(revIn);

        sfxBus = ctx.createGain(); sfxBus.gain.value = 0.75;
        sfxBus.connect(comp);
        var sfxSend = ctx.createGain(); sfxSend.gain.value = 0.25;
        sfxBus.connect(sfxSend); sfxSend.connect(revIn);

        var nl = ctx.sampleRate * 2, nd;
        noiseBuf = ctx.createBuffer(1, nl, ctx.sampleRate);
        nd = noiseBuf.getChannelData(0);
        for (var i = 0; i < nl; i++) nd[i] = Math.random() * 2 - 1;
      }
      if (ctx.state !== 'running' && ctx.state !== 'closed' && ctx.resume) ctx.resume().catch(noop);
      return ctx;
    } catch (e) {
      supported = false; ctx = null; emit();
      return null;
    }
  }

  // ---------- 古筝拨弦：Karplus–Strong ----------
  // 短噪声激励 → 延迟线反馈 → 两点平均（低通），每个音高生成一次后缓存
  function ksBuffer(freq) {
    var key = Math.round(freq * 10);
    if (ksCache[key]) return ksCache[key];
    var sr = ctx.sampleRate;
    var N = Math.max(2, Math.floor(sr / freq - 0.5));
    var actual = sr / (N + 0.5);
    var T60 = clamp(3.4 - freq / 380, 1.1, 3.0);
    var len = Math.floor(sr * (T60 + 0.3));
    var buf = ctx.createBuffer(1, len, sr), y = buf.getChannelData(0);
    var rho = Math.pow(0.001, 1 / (actual * T60));
    var i, lp = 0, pp = Math.max(1, Math.floor(N * 0.17)), ex = new Float32Array(N), mean = 0, peak = 0;
    for (i = 0; i < N; i++) { lp += 0.55 * ((Math.random() * 2 - 1) - lp); ex[i] = lp; }
    for (i = 0; i < N; i++) { y[i] = ex[i] - (i >= pp ? ex[i - pp] : 0); mean += y[i]; } // 拨弦位置的梳状效果
    mean /= N;
    for (i = 0; i < N; i++) y[i] -= mean;
    for (i = N; i < len; i++) y[i] = rho * 0.5 * (y[i - N] + (i - N - 1 >= 0 ? y[i - N - 1] : 0));
    for (i = 0; i < len; i++) if (Math.abs(y[i]) > peak) peak = Math.abs(y[i]);
    var sc = peak > 0 ? 0.9 / peak : 1, fade = Math.floor(sr * 0.06);
    for (i = 0; i < len; i++) {
      y[i] *= sc;
      if (i > len - fade) y[i] *= (len - i) / fade;
    }
    ksCache[key] = { buf: buf, rate: freq / actual };
    return ksCache[key];
  }

  // 拨一个音。opts: { dest, long(长音加滑音/颤音), dur, bright }
  function pluck(freq, t, vel, opts) {
    opts = opts || {};
    var k = ksBuffer(freq), src = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    var bright = opts.bright || 1;
    src.buffer = k.buf;
    var r = k.rate;
    if (opts.long) {
      // 极轻的滑音：从略低一点滑到本音
      src.playbackRate.setValueAtTime(r * Math.pow(2, -0.3 / 12), t);
      src.playbackRate.linearRampToValueAtTime(r, t + 0.12);
      // 吟音（轻颤音）
      var lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = 5.2;
      lg.gain.setValueAtTime(0, t);
      lg.gain.linearRampToValueAtTime(0, t + 0.45);
      lg.gain.linearRampToValueAtTime(r * 0.0045, t + 0.9);
      lfo.connect(lg); lg.connect(src.playbackRate);
      lfo.start(t); lfo.stop(t + k.buf.duration / r + 0.1);
    } else {
      src.playbackRate.setValueAtTime(r, t);
    }
    f.type = 'lowpass'; f.Q.value = 0.7;
    f.frequency.setValueAtTime(Math.min(9000, 5200 * bright), t);
    f.frequency.setTargetAtTime(Math.min(6000, Math.max(900, freq * 4)) * bright, t + 0.01, 0.18);
    g.gain.setValueAtTime(vel, t);
    var end = t + k.buf.duration / r;
    if (opts.dur) {
      var off = t + opts.dur + 0.5;
      if (off < end) { g.gain.setTargetAtTime(0, off, 0.25); end = Math.min(end, off + 1.5); }
    }
    src.connect(f); f.connect(g); g.connect(opts.dest || musicBus);
    src.start(t); src.stop(end + 0.05);
  }

  // 箫/笛长音：正弦 + 少量气声噪声，慢起音，轻颤音
  function xiao(freq, t, dur, vel, dest) {
    while (freq > 700) freq /= 2;
    var o = ctx.createOscillator(), o2 = ctx.createOscillator(), g2 = ctx.createGain();
    var env = ctx.createGain(), lp = ctx.createBiquadFilter();
    var lfo = ctx.createOscillator(), lg = ctx.createGain();
    var nz = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), ng = ctx.createGain();
    var stopAt = t + dur + 1.4;
    o.type = 'sine'; o.frequency.value = freq;
    o2.type = 'sine'; o2.frequency.value = freq * 2; g2.gain.value = 0.12;
    lfo.frequency.value = 4.8;
    lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(0, t + 0.5); lg.gain.linearRampToValueAtTime(14, t + 1.1);
    lfo.connect(lg); lg.connect(o.detune); lg.connect(o2.detune);
    nz.buffer = noiseBuf; nz.loop = true;
    bp.type = 'bandpass'; bp.frequency.value = freq * 1.5; bp.Q.value = 1.2;
    ng.gain.value = 0.22;
    lp.type = 'lowpass'; lp.frequency.value = 2800;
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(vel, t + 0.38);
    env.gain.setValueAtTime(vel, t + Math.max(0.4, dur - 0.1));
    env.gain.setTargetAtTime(0, t + Math.max(0.4, dur - 0.1), 0.25);
    o.connect(env); o2.connect(g2); g2.connect(env);
    nz.connect(bp); bp.connect(ng); ng.connect(env);
    env.connect(lp); lp.connect(dest || musicBus);
    o.start(t); o2.start(t); lfo.start(t); nz.start(t, Math.random() * 1.5);
    o.stop(stopAt); o2.stop(stopAt); lfo.stop(stopAt); nz.stop(stopAt);
  }

  // ---------- 调度：每 100ms 往前排 0.6 秒 ----------
  var LOOKAHEAD = 0.6, TICK = 100;

  function scheduleTick() {
    if (!ctx || !playing) return;
    try {
      var tr = TRACKS[trackIdx], spb = 60 / tr.bpm, evs = tr.events;
      if (pos.next < ctx.currentTime) pos.next = ctx.currentTime + 0.03; // 卡顿后跳过错过的音，免得一堆音挤在一起响
      while (pos.next < ctx.currentTime + LOOKAHEAD) {
        var ev = evs[pos.idx], secs = ev.beats * spb, t = pos.next;
        if (ev.deg) {
          var fq = degFreq(tr.tonic, ev.deg, ev.oct);
          var isLong = ev.beats >= 2 && secs >= 1.0;
          var vel = (ev.down ? 0.55 : 0.45) * (ev.beats < 1 ? 0.85 : 1) + (Math.random() * 0.06 - 0.03);
          pluck(fq, t + Math.random() * 0.008, vel, { dest: playGain, long: isLong, dur: secs });
          if (isLong) xiao(fq, t + 0.06, secs, 0.07, playGain);
          // 低音区偶尔一声轻拨：隔一小节，在小节第一个音上
          if (ev.down && ev.bar % 2 === 0) {
            var bf = fq;
            while (bf > 150) bf /= 2;
            if (bf < 70) bf *= 2;
            pluck(bf, t, 0.28, { dest: playGain, dur: Math.max(secs, spb * 2), bright: 0.6 });
          }
        }
        pos.next += secs;
        pos.idx++;
        if (pos.idx >= evs.length) pos.idx = 0; // 末尾留了一小节空拍，循环时自然衔接
      }
    } catch (e) { /* 静默 */ }
  }

  function startEngine() {
    var c = ensureCtx();
    if (!c) return false;
    try {
      var tr = TRACKS[trackIdx], seen = {};
      // 预先生成本曲用到的所有音高，避免播放时卡顿
      tr.events.forEach(function (ev) {
        if (!ev.deg) return;
        var f = degFreq(tr.tonic, ev.deg, ev.oct), k = Math.round(f);
        if (!seen[k]) { seen[k] = 1; ksBuffer(f); }
      });
      playGain = c.createGain();
      playGain.gain.value = 1;
      playGain.connect(musicBus);
      pos.next = c.currentTime + 0.08;
      playing = true;
      clearInterval(timer);
      timer = setInterval(scheduleTick, TICK);
      scheduleTick();
      return true;
    } catch (e) { playing = false; return false; }
  }

  function stopEngine() {
    clearInterval(timer); timer = null;
    playing = false;
    if (playGain && ctx) {
      try {
        var g = playGain;
        g.gain.cancelScheduledValues(ctx.currentTime);
        g.gain.setValueAtTime(g.gain.value, ctx.currentTime);
        g.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.15);
        setTimeout(function () { try { g.disconnect(); } catch (e) { /* 静默 */ } }, 2500);
      } catch (e) { /* 静默 */ }
    }
    playGain = null;
  }

  // ---------- 音效 ----------
  function sfxPluckUp(c, t) {
    [1, 3, 5].concat([1]).forEach(function (d, i) {
      var oct = i === 3 ? 1 : 0;
      pluck(degFreq(523.25, d, oct), t + i * 0.075, 0.42, { dest: sfxBus, dur: 0.4 });
    });
  }
  function sfxWood(c, t) {
    // 木鱼：低沉、短促、不刺耳
    var o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
    o.type = 'sine';
    o.frequency.setValueAtTime(260, t);
    o.frequency.exponentialRampToValueAtTime(190, t + 0.12);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.55, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    f.type = 'lowpass'; f.frequency.value = 1200;
    o.connect(g); g.connect(f); f.connect(sfxBus);
    var n = c.createBufferSource(), nb = c.createBiquadFilter(), ng = c.createGain();
    n.buffer = noiseBuf; nb.type = 'bandpass'; nb.frequency.value = 700; nb.Q.value = 3;
    ng.gain.setValueAtTime(0.25, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
    n.connect(nb); nb.connect(ng); ng.connect(sfxBus);
    o.start(t); o.stop(t + 0.3); n.start(t, Math.random()); n.stop(t + 0.05);
  }
  function sfxPage(c, t) {
    // 翻页沙沙：两段带通噪声，频率扫动
    [0, 0.11].forEach(function (d, i) {
      var n = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain(), s = t + d, len = i ? 0.16 : 0.2;
      n.buffer = noiseBuf;
      bp.type = 'bandpass'; bp.Q.value = 0.9;
      bp.frequency.setValueAtTime(1800, s);
      bp.frequency.exponentialRampToValueAtTime(4800, s + len);
      g.gain.setValueAtTime(0.0001, s);
      g.gain.exponentialRampToValueAtTime(i ? 0.18 : 0.26, s + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, s + len);
      n.connect(bp); bp.connect(g); g.connect(sfxBus);
      n.start(s, Math.random()); n.stop(s + len + 0.02);
    });
  }
  function sfxStamp(c, t) {
    // 盖章闷响：低频“咚” + 一点纸面摩擦
    var o = c.createOscillator(), g = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(110, t);
    o.frequency.exponentialRampToValueAtTime(48, t + 0.18);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.8, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g); g.connect(sfxBus);
    var n = c.createBufferSource(), lp = c.createBiquadFilter(), ng = c.createGain();
    n.buffer = noiseBuf; lp.type = 'lowpass'; lp.frequency.value = 500;
    ng.gain.setValueAtTime(0.35, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    n.connect(lp); lp.connect(ng); ng.connect(sfxBus);
    o.start(t); o.stop(t + 0.35); n.start(t, Math.random()); n.stop(t + 0.12);
  }

  var NOTE_DEG = { gong: 1, shang: 2, jue: 3, zhi: 5, yu: 6 };

  // ---------- 对外接口 ----------
  var api = {
    tracks: TRACKS.map(function (t) { return { id: t.id, title: t.title, desc: t.desc, mode: t.mode, mood: t.mood }; }),
    supported: function () { return supported; },
    play: function (id) {
      try {
        interacted = true;
        if (!supported) return;
        var idx = trackIdx;
        if (id) for (var i = 0; i < TRACKS.length; i++) if (TRACKS[i].id === id) idx = i;
        if (idx !== trackIdx || !playing) {
          if (idx !== trackIdx) { stopEngine(); trackIdx = idx; pos.idx = 0; sset('audio.track', TRACKS[idx].id); }
          else if (playing) stopEngine();
          startEngine();
        }
        emit();
      } catch (e) { /* 静默 */ }
    },
    pause: function () {
      try { if (playing) { stopEngine(); emit(); } } catch (e) { /* 静默 */ }
    },
    toggle: function () {
      try { if (playing && ctx && ctx.state !== 'running') { ensureCtx(); return; } if (playing) api.pause(); else api.play(); } catch (e) { /* 静默 */ }
    },
    next: function () {
      try { api.play(TRACKS[(trackIdx + 1) % TRACKS.length].id); } catch (e) { /* 静默 */ }
    },
    isPlaying: function () { return playing; },
    current: function () { return TRACKS[trackIdx].id; },
    setVolume: function (v) {
      try {
        v = clamp(+v, 0, 1); if (isNaN(v)) return;
        volume = v; sset('audio.vol', v);
        if (ctx && master) master.gain.setTargetAtTime(v * 0.9, ctx.currentTime, 0.05);
        emit();
      } catch (e) { /* 静默 */ }
    },
    getVolume: function () { return volume; },
    sfx: function (name) {
      try {
        if (!sfxEnabled || !interacted || !supported) return;
        var c = ensureCtx(); if (!c) return;
        var t = c.currentTime + 0.01;
        if (name === 'pluck') pluck(degFreq(523.25, [1, 2, 3, 5, 6][Math.floor(Math.random() * 5)], 0), t, 0.45, { dest: sfxBus, dur: 0.5 });
        else if (name === 'ok') sfxPluckUp(c, t);
        else if (name === 'bad') sfxWood(c, t);
        else if (name === 'page') sfxPage(c, t);
        else if (name === 'stamp') sfxStamp(c, t);
      } catch (e) { /* 静默 */ }
    },
    setSfx: function (on) {
      try { sfxEnabled = !!on; sset('audio.sfx', sfxEnabled); emit(); } catch (e) { /* 静默 */ }
    },
    sfxOn: function () { return sfxEnabled; },
    note: function (name) {
      try {
        interacted = true;
        var d = NOTE_DEG[name]; if (!d) return;
        var c = ensureCtx(); if (!c) return;
        // 宫 = C5
        pluck(degFreq(523.25, d, 0), c.currentTime + 0.01, 0.55, { dest: musicBus, dur: 1.2 });
      } catch (e) { /* 静默 */ }
    },
    on: function (fn) {
      if (typeof fn === 'function') listeners.push(fn);
      return function () { listeners = listeners.filter(function (x) { return x !== fn; }); };
    },
    mountPlayer: function (root) {
      try { mount(root); } catch (e) { /* 静默 */ }
    }
  };
  ZY.audio = api;

  // 页面隐藏时自动暂停，回来不自动续播
  try {
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && playing) api.pause();
    });
  } catch (e) { /* 静默 */ }

  // ---------- 播放器界面 ----------
  function mount(root) {
    if (!root) return;
    while (root.firstChild) root.removeChild(root.firstChild);
    var uid = 'zy-player-panel';
    var wrap = h('div', { class: 'zy-player', role: 'region', 'aria-label': '背景音乐' });
    var playBtn = h('button', { class: 'zy-player__play', type: 'button', 'aria-label': '播放音乐' },
      h('span', { class: 'zy-player__icon', 'aria-hidden': 'true' }));
    var eq = h('span', { class: 'zy-player__eq', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'), h('i'));
    var title = h('span', { class: 'zy-player__title' });
    var moreBtn = h('button', { class: 'zy-player__more', type: 'button', 'aria-expanded': 'false', 'aria-controls': uid }, '展开');
    var bar = h('div', { class: 'zy-player__bar' }, playBtn, eq, title, moreBtn);

    var panel = h('div', { class: 'zy-player__panel', id: uid, hidden: true });
    wrap.appendChild(bar);
    wrap.appendChild(panel);
    root.appendChild(wrap);

    var trackBtns = [];
    if (!supported) {
      panel.appendChild(h('p', { class: 'zy-player__nosound' }, '这台设备不支持声音'));
      playBtn.disabled = true;
      title.textContent = '这台设备不支持声音';
    } else {
      var list = h('ul', { class: 'zy-player__list', 'aria-label': '曲目' });
      TRACKS.forEach(function (t) {
        var b = h('button', { class: 'zy-player__track', type: 'button', 'aria-pressed': 'false',
          onclick: function () { if (playing && trackIdx === TRACKS.indexOf(t)) return; api.play(t.id); } },
          h('span', { class: 'zy-player__tname' }, '《' + t.title + '》'),
          h('span', { class: 'zy-player__tmeta' }, t.mode + ' · ' + t.mood),
          h('span', { class: 'zy-player__tdesc' }, t.desc));
        trackBtns.push(b);
        list.appendChild(h('li', null, b));
      });
      panel.appendChild(h('p', { class: 'zy-player__label' }, '选一首曲子'));
      panel.appendChild(list);

      var vol = h('input', { type: 'range', id: 'zy-audio-vol', min: '0', max: '100', step: '1', value: String(Math.round(volume * 100)),
        oninput: function () { api.setVolume(vol.value / 100); } });
      panel.appendChild(h('div', { class: 'zy-player__row zy-player__vol' },
        h('label', { for: 'zy-audio-vol' }, '音量'), vol));

      var sfxBox = h('input', { type: 'checkbox', id: 'zy-audio-sfx',
        onchange: function () { api.setSfx(sfxBox.checked); if (sfxBox.checked) api.sfx('pluck'); } });
      sfxBox.checked = sfxEnabled;
      panel.appendChild(h('div', { class: 'zy-player__row zy-player__sfx' }, sfxBox,
        h('label', { for: 'zy-audio-sfx' }, '点按钮时的音效')));

      var notes = [['gong', '宫', 'gōng', 'do'], ['shang', '商', 'shāng', 're'], ['jue', '角', 'jué', 'mi'], ['zhi', '徵', 'zhǐ', 'sol'], ['yu', '羽', 'yǔ', 'la']];
      var row = h('div', { class: 'zy-player__notes' });
      notes.forEach(function (n) {
        row.appendChild(h('button', { class: 'zy-player__note', type: 'button',
          'aria-label': n[1] + '（' + n[2] + '），相当于 ' + n[3] + '，点一下听听',
          onclick: function () { api.note(n[0]); } },
          h('span', { class: 'zy-player__nchar' }, n[1]),
          h('span', { class: 'zy-player__npy' }, n[2]),
          h('span', { class: 'zy-player__nsol' }, n[3])));
      });
      panel.appendChild(h('p', { class: 'zy-player__label' }, '五音小知识'));
      panel.appendChild(row);
      panel.appendChild(h('p', { class: 'zy-player__fine' },
        '古人用这五个音作曲。注意：‘角’在这里读 jué，‘徵’读 zhǐ。本站音乐由程序用这五个音现场合成。'));

      playBtn.addEventListener('click', function () { api.toggle(); });
    }

    moreBtn.addEventListener('click', function () {
      var open = panel.hidden;
      panel.hidden = !open;
      moreBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      moreBtn.textContent = open ? '收起' : '展开';
      wrap.classList.toggle('is-open', open);
    });

    function render() {
      var tr = TRACKS[trackIdx];
      wrap.classList.toggle('is-playing', playing);
      wrap.style.setProperty('--zy-beat', (60 / tr.bpm).toFixed(3) + 's');
      if (!supported) {
        title.textContent = '这台设备不支持声音';
        playBtn.disabled = true;
        return;
      }
      title.textContent = '《' + tr.title + '》';
      title.setAttribute('title', tr.title + ' · ' + tr.mode);
      playBtn.setAttribute('aria-label', playing ? '暂停音乐《' + tr.title + '》' : '播放音乐《' + tr.title + '》');
      playBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
      trackBtns.forEach(function (b, i) {
        b.setAttribute('aria-pressed', i === trackIdx ? 'true' : 'false');
        b.classList.toggle('is-on', i === trackIdx);
      });
      var v = document.getElementById('zy-audio-vol');
      if (v && Math.round(volume * 100) !== +v.value) v.value = String(Math.round(volume * 100));
      var s = document.getElementById('zy-audio-sfx');
      if (s) s.checked = sfxEnabled;
    }
    api.on(render);
    render();
  }
})();
