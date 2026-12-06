/* 卷首：山水画布、写“字”、滚动演变、十站入口、今日一字 */
(function () {
  'use strict';
  var ZY = window.ZY, h = ZY.h, doc = document;
  var NS = 'http://www.w3.org/2000/svg';
  var STAGES = [
    { key: 'picture', name: '图画', when: '很久以前', desc: '最早，人们把看到的东西照样子画下来。' },
    { key: 'jiaguwen', name: '甲骨文', when: '约三千三百年前', desc: '商代人把字刻在龟甲和兽骨上，线条又细又直。' },
    { key: 'jinwen', name: '金文', when: '商周时期', desc: '字铸在青铜器上，笔画变得圆润厚重。' },
    { key: 'xiaozhuan', name: '小篆', when: '两千两百多年前', desc: '秦始皇统一文字，线条匀称修长。' },
    { key: 'kai', name: '楷书', when: '沿用到今天', desc: '经过隶书再到楷书，横平竖直，就是你课本上的字。' }
  ];
  var WIDTH = { picture: 3, jiaguwen: 2.4, jinwen: 4.6, xiaozhuan: 3, kai: 0 };

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  /* —— 开卷 —— */
  function initHero() {
    var canvas = doc.getElementById('hero-ink');
    var ink = null;
    if (canvas && ZY.ink && ZY.ink.mount) {
      try { ink = ZY.ink.mount(canvas, { seed: 7, mode: 'night', layers: 5, moon: true, birds: true }); } catch (e) { ink = null; }
      var hero = canvas.parentNode;
      if (ink && ink.setProgress) ZY.scrub(hero, function (through, pinned, r) { ink.setProgress(clamp(-r.top / Math.max(1, r.height))); });
    }
    var box = doc.getElementById('hero-zi');
    if (box) {
      requestAnimationFrame(function () {
        var w = box.clientWidth || 280;
        ZY.stroke.writer(box, '字', { width: w, height: w, fluid: true, strokeColor: '#D9BC7A', outlineColor: 'rgba(198,161,91,.16)', strokeAnimationSpeed: 0.9, delayBetweenStrokes: 320 }).then(function (wr) {
          if (!wr) { box.style.fontFamily = 'var(--font-kai)'; return; }
          var play = function () { try { wr.animateCharacter(); } catch (e) {} };
          box.addEventListener('click', function () { play(); ZY.sfx('pluck'); });
          if (!ZY.reduced) setTimeout(play, 500);
        });
      });
    }
    var music = doc.getElementById('hero-music');
    if (music) {
      if (!ZY.audio || !ZY.audio.toggle || (ZY.audio.supported && !ZY.audio.supported())) music.hidden = true;
      else {
        var paint = function () { var on = ZY.audio.isPlaying && ZY.audio.isPlaying(); music.textContent = on ? '暂停古风曲' : '听一段古风曲'; };
        music.addEventListener('click', function () { try { ZY.audio.toggle(); } catch (e) {} setTimeout(paint, 60); });
        if (ZY.audio.on) ZY.audio.on(paint);
      }
    }
  }

  /* —— 一个字的三千年 —— */
  function initEvo() {
    var sec = doc.getElementById('evo'), frame = doc.getElementById('evo-frame');
    var chipsBox = doc.getElementById('evo-chips'), stepsBox = doc.getElementById('evo-steps');
    var nameEl = doc.getElementById('evo-name'), descEl = doc.getElementById('evo-desc');
    if (!sec || !frame) return;
    var all = ((window.ZYDATA.ziyuan || {}).chars || []).filter(function (c) {
      var g = c.glyphs || {};
      return g.picture && g.picture.length && g.jiaguwen && g.jiaguwen.length && g.jinwen && g.jinwen.length && g.xiaozhuan && g.xiaozhuan.length;
    });
    var want = ['山', '水', '日', '月', '木', '鱼'], picks = [];
    want.forEach(function (w) { all.forEach(function (c) { if (c.char === w) picks.push(c); }); });
    if (!picks.length) picks = all.slice(0, 6);
    if (!picks.length) { sec.hidden = true; return; }

    var layers = [], stepBtns = [], cur = null, lastIdx = -1, chipBtns = [];
    STAGES.forEach(function (s, i) {
      var b = h('button', { class: 'evo__step', onclick: function () { jump(i); } }, h('b', null, s.name), h('span', null, s.when));
      stepBtns.push(b); stepsBox.appendChild(h('li', null, b));
    });

    function build(c) {
      cur = c; lastIdx = -1; frame.textContent = ''; layers = [];
      STAGES.forEach(function (s) {
        var layer = h('div', { class: 'evo__layer' }), entry = { el: layer, paths: [], lens: [], kai: null };
        if (s.key === 'kai') {
          ZY.stroke.static(layer, c.char, { size: 400, color: '#D9BC7A', ghost: false }).then(function () {
            entry.kai = Array.prototype.slice.call(layer.querySelectorAll('svg path'));
            if (!entry.kai.length) entry.kai = null;
            ask();
          });
        } else {
          var svg = doc.createElementNS(NS, 'svg');
          svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', '“' + c.char + '”的' + s.name + '（示意）');
          (c.glyphs[s.key] || []).forEach(function (d) {
            var p = doc.createElementNS(NS, 'path');
            p.setAttribute('d', d); p.setAttribute('fill', 'none'); p.setAttribute('stroke', 'currentColor');
            p.setAttribute('stroke-width', WIDTH[s.key]); p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round');
            svg.appendChild(p); entry.paths.push(p);
          });
          layer.appendChild(svg);
        }
        frame.appendChild(layer); layers.push(entry);
      });
      layers.forEach(function (en) {
        en.lens = en.paths.map(function (p) { var L = 0; try { L = p.getTotalLength(); } catch (e) { L = 0; } if (L > 0) { p.style.strokeDasharray = L + ' ' + L; } return L; });
      });
      chipBtns.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.ch === c.char ? 'true' : 'false'); });
      ask();
    }

    function paint(p) {
      var n = STAGES.length, x = Math.min(n - 0.0001, p * n), idx = Math.floor(x), t = x - idx;
      if (ZY.reduced) { idx = picked == null ? n - 1 : picked; t = 1; }
      layers.forEach(function (en, i) {
        en.el.classList.toggle('is-on', i === idx);
        if (i !== idx) return;
        var k = (idx === 0 || idx === doneIdx) ? 1 : clamp(t / 0.6); // 第一幅“图画”直接完整显示：刚滚到这里、还没开始推进时也不留空框
        en.paths.forEach(function (path, j) {
          var L = en.lens[j]; if (!(L > 0)) return;
          var m = en.paths.length, local = clamp(k * m - j);
          path.style.strokeDashoffset = String(L * (1 - local));
        });
        if (en.kai) { var m2 = en.kai.length; en.kai.forEach(function (path, j) { path.style.opacity = String(clamp(k * m2 - j)); }); }
      });
      if (idx !== lastIdx) {
        lastIdx = idx;
        stepBtns.forEach(function (b, i) { b.classList.toggle('is-on', i === idx); });
        nameEl.textContent = STAGES[idx].name + (idx < n - 1 ? '' : ' · ' + cur.char);
        descEl.textContent = STAGES[idx].desc + (idx > 0 && idx < n - 1 ? '（图形为手绘示意）' : '');
      }
    }
    var pNow = 0, picked = null, doneIdx = -1, settleT = 0;
    /* 停止滚动 0.45 秒后，把当前阶段补画完整（静止时不留半张空图） */
    function ask() { frame.classList.remove('is-settle'); paint(pNow); clearTimeout(settleT); settleT = setTimeout(function () { frame.classList.add('is-settle'); doneIdx = lastIdx; paint(pNow); }, 450); }
    function jump(i) {
      var r = sec.getBoundingClientRect(), vh = window.innerHeight, total = r.height - vh;
      if (total <= 0 || ZY.reduced) { picked = i; lastIdx = -1; paint(pNow); return; } // 减少动效时不滚动，直接切到这一步
      var y = window.pageYOffset + r.top + total * ((i + 0.62) / STAGES.length);
      window.scrollTo({ top: y, behavior: ZY.reduced ? 'auto' : 'smooth' });
    }
    picks.forEach(function (c) {
      var b = h('button', { class: 'zy-chip', 'aria-pressed': 'false', 'aria-label': '看“' + c.char + '”的演变', dataset: { ch: c.char }, onclick: function () { build(c); ZY.sfx('pluck'); } }, c.char);
      chipBtns.push(b); chipsBox.appendChild(b);
    });
    build(picks[0]);
    ZY.scrub(sec, function (through, pinned) { pNow = pinned; ask(); });
  }

  /* —— 一段话，随滚动点亮 —— */
  function initCreed() {
    var el = doc.getElementById('creed-text');
    if (!el) return;
    var text = el.textContent; el.textContent = '';
    el.setAttribute('aria-label', text);
    var spans = Array.from(text).map(function (ch) { var s = h('span', { 'aria-hidden': 'true' }, ch); el.appendChild(s); return s; });
    if (ZY.reduced) { spans.forEach(function (s) { s.className = 'is-lit'; }); return; }
    var held = false, settleT = 0;
    ZY.scrub(el, function (through, pinned, r, vh) {
      if (r.bottom < 0 || r.top > vh) held = false;
      if (held) return;
      var k = clamp((through - 0.18) / 0.5) * spans.length;
      for (var i = 0; i < spans.length; i++) spans[i].classList.toggle('is-lit', i < k);
      /* 停止滚动 0.45 秒后整段点亮，直到它离开屏幕再恢复逐字效果（静止时文字完整可读） */
      clearTimeout(settleT);
      settleT = setTimeout(function () { var q = el.getBoundingClientRect(); if (q.bottom > 0 && q.top < innerHeight) { held = true; spans.forEach(function (s) { s.classList.add('is-lit'); }); } }, 450);
    });
  }

  /* —— 十站 —— */
  function initStations() {
    var grid = doc.getElementById('stations-grid');
    if (!grid) return;
    var no = ['壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖', '拾'];
    ZY.MODS.filter(function (m) { return m.id !== 'home'; }).forEach(function (m, i) {
      var cls = 'st' + (i === 0 ? ' st--wide' : i === 1 ? ' st--tall' : '') + (m.aside ? ' st--aside' : '');
      grid.appendChild(h('button', { class: cls, onclick: function () { ZY.go(m.id); } },
        h('span', { class: 'st__glyph', 'aria-hidden': 'true' }, m.glyph),
        h('span', { class: 'st__no' }, m.aside ? '给老师和家长' : '第' + no[i] + '站'),
        h('span', { class: 'st__title' }, m.title),
        h('span', { class: 'st__lead' }, m.lead)));
    });
  }

  /* —— 今日一字 —— */
  function initDaily() {
    var box = doc.getElementById('daily');
    if (!box) return;
    var list = ((window.ZYDATA.ziyuan || {}).chars || []).filter(function (c) { return c.story && c.char; });
    if (!list.length) { box.parentNode.hidden = true; return; }
    var d = new Date(), day = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000);
    var c = list[day % list.length];
    box.appendChild(ZY.ui.tian(c.char, { size: 180, animate: true }));
    box.appendChild(h('div', { class: 'zy-stack' },
      h('p', { class: 'zy-eyebrow' }, '今日一字 · ' + (d.getMonth() + 1) + '月' + d.getDate() + '日'),
      h('h2', { class: 'daily__h' }, h('span', { class: 'daily__zi' }, c.char), '　', h('span', { class: 'zy-pinyin' }, c.pinyin || ''), c.liushu ? h('span', { class: 'zy-tag', style: 'margin-left:10px' }, c.liushu) : null),
      h('p', { class: 'zy-p' }, c.story),
      h('div', { class: 'zy-row' },
        h('button', { class: 'zy-btn zy-btn--primary', onclick: function () { ZY.go('ziyuan', { char: c.char }); } }, '看它的来历'),
        h('button', { class: 'zy-btn', onclick: function () { ZY.go('bishun', { char: c.char }); } }, '我来描一描'),
        ZY.ui.favBtn(c.char), ZY.ui.speakBtn(c.char))));
  }

  ZY.register({
    id: 'home',
    mount: function () {
      [initHero, initEvo, initCreed, initStations, initDaily].forEach(function (fn) { try { fn(); } catch (e) { if (window.console) console.error(e); } });
    }
  });
})();
