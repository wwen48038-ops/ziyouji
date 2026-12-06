/* 字源馆 ziyuan：字理识字 + 探究式学习 */
(function () {
  'use strict';
  var ZY = window.ZY, h = ZY.h;
  var SVGNS = 'http://www.w3.org/2000/svg';

  // ---------- 数据（全部容错） ----------
  function getData() {
    var d = (window.ZYDATA && window.ZYDATA.ziyuan) || {};
    var chars = Array.isArray(d.chars) ? d.chars.filter(function (c) { return c && typeof c.char === 'string' && c.char; }) : [];
    var fams = Array.isArray(d.families) ? d.families.filter(function (f) { return f && typeof f.base === 'string' && f.base; }) : [];
    fams.forEach(function (f) { f.members = Array.isArray(f.members) ? f.members.filter(function (m) { return m && typeof m.char === 'string' && m.char; }) : []; });
    return { chars: chars, families: fams };
  }
  function str(v) { return typeof v === 'string' ? v.trim() : ''; }
  function glyphList(c, key) {
    var g = c && c.glyphs && c.glyphs[key];
    if (typeof g === 'string') g = [g];
    return Array.isArray(g) ? g.filter(function (p) { return typeof p === 'string' && p.trim(); }) : [];
  }
  function firstSentence(s) {
    s = str(s);
    var m = s.match(/^[^。！？!?]*[。！？!?]?/);
    return m ? m[0] : s;
  }

  var CATS = [
    { id: 'xiangxing', label: '象形', key: '象形', intro: '象形：照着东西的样子画出来的字。' },
    { id: 'zhishi', label: '指事', key: '指事', intro: '指事：用记号来表示意思，或者在象形字上加个记号，指出要说的地方。' },
    { id: 'huiyi', label: '会意', key: '会意', intro: '会意：把两个或几个字拼在一起，合出一个新意思。' }
  ];
  var TABS = CATS.map(function (c) { return { id: c.id, label: c.label }; })
    .concat([{ id: 'xingsheng', label: '形声字族' }, { id: 'cai', label: '猜一猜' }]);

  var STATIONS = [
    { key: 'picture', label: '图画', era: '先民眼中的样子', w: 3 },
    { key: 'jiaguwen', label: '甲骨文', era: '三千多年前的商代', w: 2.5 },
    { key: 'jinwen', label: '金文', era: '商周青铜器上', w: 5 },
    { key: 'xiaozhuan', label: '小篆', era: '秦代统一文字', w: 3 },
    { key: 'kaishu', label: '楷书', era: '沿用至今' }
  ];

  function catOf(c) {
    var l = str(c.liushu);
    for (var i = 0; i < CATS.length; i++) if (l.indexOf(CATS[i].key) !== -1) return CATS[i].id;
    return '';
  }

  // ---------- 动画控制 ----------
  var token = 0;          // 每次新绘制 +1，旧动画自动作废
  var curWriter = null;
  function cancelAll() {
    token++;
    if (curWriter && curWriter.pauseAnimation) {
      // 暂停后把整字显示出来，避免切走再回来时停在“写了一半”的样子
      try { curWriter.pauseAnimation(); if (curWriter.showCharacter) curWriter.showCharacter(); } catch (e) { /* 忽略 */ }
    }
    curWriter = null;
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function cssVar(name) {
    try { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); } catch (e) { return ''; }
  }

  // 在 box 里画出一组路径；返回 Promise（画完后 resolve）
  function drawGlyph(box, paths, width, animate) {
    var my = token;
    box.textContent = '';
    var svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('class', 'zyz-glyph');
    svg.setAttribute('aria-hidden', 'true');
    box.appendChild(svg);
    var els = paths.map(function (d) {
      var p = document.createElementNS(SVGNS, 'path');
      p.setAttribute('d', d);
      p.setAttribute('fill', 'none');
      p.setAttribute('stroke', 'currentColor');
      p.setAttribute('stroke-width', String(width || 3));
      p.setAttribute('stroke-linecap', 'round');
      p.setAttribute('stroke-linejoin', 'round');
      svg.appendChild(p);
      return p;
    });
    if (!animate || ZY.reduced) return Promise.resolve();
    var lens = els.map(function (p) {
      var L = 0;
      try { L = p.getTotalLength(); } catch (e) { L = 0; }
      return L > 0 ? L : 0;
    });
    var total = lens.reduce(function (a, b) { return a + b; }, 0) || 1;
    var all = 1400 + Math.min(paths.length, 10) * 80;   // 整个字大约 1.4~2.2 秒
    var delay = 0;
    els.forEach(function (p, i) {
      if (!lens[i]) return;
      var dur = Math.max(160, all * lens[i] / total);
      // 多留出一个线宽，避免圆头线帽在起点露出一个小圆点
      var pad = Number(width || 3);
      p.style.strokeDasharray = lens[i] + ' ' + (lens[i] + pad * 2);
      p.style.strokeDashoffset = String(lens[i] + pad);
      p.getBoundingClientRect();
      p.style.transition = 'stroke-dashoffset ' + dur + 'ms ease-in-out ' + delay + 'ms';
      delay += dur * 0.85;
    });
    return new Promise(function (resolve) {
      requestAnimationFrame(function () {
        if (my !== token) {
          // 动画被打断（切走/换站）：直接把字形完整画出来，不让它停在看不见的状态
          els.forEach(function (p) { p.style.transition = 'none'; p.style.strokeDasharray = ''; p.style.strokeDashoffset = ''; });
          return resolve();
        }
        els.forEach(function (p, i) { if (lens[i]) p.style.strokeDashoffset = '0'; });
        setTimeout(resolve, delay + 250);
      });
    });
  }

  // 楷书：笔顺动画
  function drawKai(box, ch, animate) {
    var my = token;
    box.textContent = '';
    var holder = h('div', { class: 'zyz-kai-holder' });
    box.appendChild(holder);
    var size = Math.max(160, Math.min((box.clientWidth || 260) - 40, 300));
    var opts = { width: size, height: size, padding: 12, showOutline: true, showCharacter: !animate || ZY.reduced,
      strokeAnimationSpeed: 1.2, delayBetweenStrokes: 180 };
    var jin = cssVar('--jin'), line = cssVar('--night-2');
    if (jin) { opts.strokeColor = jin; opts.radicalColor = jin; }
    if (line) opts.outlineColor = line;
    return Promise.resolve(ZY.stroke.writer(holder, ch, opts)).then(function (w) {
      if (my !== token) return;
      curWriter = w;
      if (!w || !animate || ZY.reduced) return;
      return new Promise(function (resolve) {
        try { w.animateCharacter({ onComplete: function () { resolve(); } }); } catch (e) { resolve(); }
        setTimeout(resolve, 15000); // 保险：最多等 15 秒
      });
    }).catch(function () { /* 失败时外壳会显示楷体，这里不处理 */ });
  }

  // 把“人 + 木 = 休”拆成醒目的公式
  function partsFormula(parts, ch) {
    var s = str(parts);
    if (!s) return null;
    // 没有“+”，或含两个以上“=”（如带括号的另一种说法），公式会拆乱，直接按普通文字显示
    if (!/[+＋]/.test(s) || (s.match(/[=＝]/g) || []).length > 1) return h('p', { class: 'zy-p zyz-parts-plain' }, s);
    if (!/[=＝]/.test(s)) s += ' = ' + ch;
    var bits = s.split(/\s*([+＋=＝])\s*/).filter(function (b) { return b !== ''; });
    return h('div', { class: 'zyz-formula', 'aria-label': s }, bits.map(function (b) {
      if (/^[+＋]$/.test(b)) return h('span', { class: 'zyz-op' }, '+');
      if (/^[=＝]$/.test(b)) return h('span', { class: 'zyz-op' }, '=');
      var short = b.length <= 2;
      return h('span', { class: 'zyz-term' + (short ? ' zy-kai' : ' zyz-term--long') + (b === ch ? ' zyz-term--res' : '') }, b);
    }));
  }

  // ---------- 演变台 ----------
  function buildStage(c) {
    cancelAll();
    var ch = c.char;
    var stations = STATIONS.filter(function (s) { return s.key === 'kaishu' || glyphList(c, s.key).length; });
    var cur = -1;
    var show = h('div', { class: 'zyz-show', role: 'img', 'aria-label': '“' + ch + '”字的字形' });
    var caption = h('p', { class: 'zyz-caption' });
    var stBtns = stations.map(function (s, i) {
      return h('button', { type: 'button', class: 'zyz-station', 'aria-pressed': 'false', onclick: function () { cancelAll(); select(i, true); } },
        h('span', { class: 'zyz-station__name' }, s.label),
        h('span', { class: 'zyz-station__era' }, s.era));
    });
    function select(i, animate) {
      cur = i;
      stBtns.forEach(function (b, j) { b.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
      // 朝代按钮一排在窄屏会横向滑动：把当前这一站滑进视野（只滚这一排，不动整页）
      try {
        var sc = stBtns[i].parentNode, br = stBtns[i].getBoundingClientRect(), sr = sc.getBoundingClientRect();
        if (br.left < sr.left) sc.scrollLeft += br.left - sr.left - 8;
        else if (br.right > sr.right) sc.scrollLeft += br.right - sr.right + 8;
      } catch (e) { /* 忽略 */ }
      var s = stations[i];
      caption.textContent = s.label + ' · ' + s.era;
      if (s.key === 'kaishu') return drawKai(show, ch, animate);
      return drawGlyph(show, glyphList(c, s.key), s.w, animate);
    }
    var playBtn = h('button', { type: 'button', class: 'zy-btn zy-btn--primary', onclick: function () {
      cancelAll();
      var my = token;
      if (ZY.reduced) { select(stations.length - 1, false); return; }
      var i = 0;
      (function next() {
        if (my !== token || i >= stations.length) return;
        var p = select(i, true);
        i++;
        Promise.resolve(p).then(function () { return wait(600); }).then(next);
      })();
    } }, '看它怎么变');

    var left = h('div', { class: 'zy-card zy-card--night zyz-stage-left' },
      h('div', { class: 'zyz-stations', role: 'group', 'aria-label': '字形演变的几站' }, stBtns),
      show, caption,
      h('div', { class: 'zy-row zyz-stage-ctrl' }, playBtn));

    // 右侧文字
    var lsh = str(c.liushu);
    var isComb = /会意|指事/.test(lsh);
    var words = (Array.isArray(c.words) ? c.words : []).map(str).filter(Boolean);
    var right = h('div', { class: 'zy-stack zyz-info' },
      h('div', { class: 'zy-row' },
        h('span', { class: 'zyz-big zy-kai' }, ch),
        h('div', { class: 'zy-stack zyz-gap0' },
          str(c.pinyin) ? h('span', { class: 'zy-pinyin zyz-py' }, c.pinyin) : null,
          lsh ? h('span', { class: 'zy-tag' }, '造字法：' + lsh) : null)),
      str(c.story) ? h('p', { class: 'zy-p' }, c.story) : null,
      str(c.parts) ? (isComb ? partsFormula(c.parts, ch) : h('p', { class: 'zy-p zyz-parts-plain' }, c.parts)) : null,
      words.length ? h('div', { class: 'zy-row zyz-words' }, h('span', { class: 'zy-muted' }, '组词'),
        words.map(function (w) { return h('span', { class: 'zy-tag zy-kai' }, w); })) : null,
      str(c.note) ? h('p', { class: 'zy-muted' }, c.note) : null,
      h('div', { class: 'zy-row' },
        ZY.ui.speakBtn(ch),
        ZY.ui.favBtn(ch),
        h('button', { type: 'button', class: 'zy-btn zy-btn--sm', onclick: function () { cancelAll(); ZY.go('bishun', { char: ch }); } }, '看笔顺'),
        ZY.ui.noteBtn(function () {
          return { kind: '发现', title: '“' + ch + '”字是怎么来的', body: str(c.story) || ('我在字源馆看了“' + ch + '”字的演变。'), char: ch, from: 'ziyuan' };
        }, '收进笔记本')),
      stations.length < 2 ? h('p', { class: 'zy-fine' }, '这个字的古文字图形还在整理中，先看看它今天的写法和笔顺。') :
      str(c.note).indexOf('示意') >= 0 ? null : h('p', { class: 'zy-fine' }, '古文字图形为手绘示意，仅供感受演变。'));

    var stage = h('section', { class: 'zyz-stage', 'aria-label': '“' + ch + '”字演变台' },
      h('div', { class: 'zy-split' }, left, right));
    // 先显示第一站；若这一帧之前又换了字/切了栏（token 变了），就不再画旧字
    var my0 = token;
    requestAnimationFrame(function () { if (my0 === token) select(0, !ZY.reduced); });
    return stage;
  }

  // ---------- 象形/指事/会意 栏 ----------
  function renderCat(panel, cat, data, openChar) {
    var list = data.chars.filter(function (c) { return catOf(c) === cat.id; });
    var stageWrap = h('div', { class: 'zyz-stage-wrap' });
    var tiles = {};
    function open(c, scroll) {
      Object.keys(tiles).forEach(function (k) { tiles[k].classList.toggle('is-on', k === c.char); });
      stageWrap.textContent = '';
      stageWrap.appendChild(buildStage(c));
      if (scroll && stageWrap.scrollIntoView) {
        try { stageWrap.scrollIntoView({ behavior: ZY.reduced ? 'auto' : 'smooth', block: 'start' }); } catch (e) { /* 忽略 */ }
      }
    }
    var grid = list.length ? h('div', { class: 'zy-grid zy-grid--chars' }, list.map(function (c) {
      var t = ZY.ui.charTile(c.char, { pinyin: str(c.pinyin), onclick: function () { open(c, true); } });
      tiles[c.char] = t;
      return t;
    })) : h('div', { class: 'zy-empty' }, '这一类的字还在整理中，过几天再来看看。');
    panel.appendChild(h('div', { class: 'zy-stack zy-stack--lg' },
      h('p', { class: 'zy-lead zyz-intro' }, cat.intro),
      list.length ? h('p', { class: 'zy-muted' }, '点一个字，看看它是怎么一步步变成今天的样子的。') : null,
      grid, stageWrap));
    if (openChar) open(openChar, true);
  }

  // ---------- 形声字族 ----------
  function renderFamilies(panel, data, openChar) {
    if (!data.families.length) {
      panel.appendChild(h('div', { class: 'zy-empty' }, '形声字族还在整理中，过几天再来看看。'));
      return;
    }
    var wrap = h('div', { class: 'zy-stack zy-stack--lg' },
      h('p', { class: 'zy-lead zyz-intro' }, '形声字＝形旁＋声旁：形旁提示意思，声旁提示读音。'),
      h('p', { class: 'zy-muted' }, '一家字声旁相同，读音往往相近；换个形旁，意思就变了。'));
    var toOpen = null;
    data.families.forEach(function (f) {
      var info = h('div', { class: 'zyz-fam-info', 'aria-live': 'polite' }, h('p', { class: 'zy-muted' }, '点上面的字，看看它的形旁和声旁。'));
      var memBtns = [];
      function pick(m, i) {
        memBtns.forEach(function (b, j) { b.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
        info.textContent = '';
        info.appendChild(h('div', { class: 'zy-stack' },
          h('div', { class: 'zy-row' },
            h('span', { class: 'zyz-big zy-kai' }, m.char),
            str(m.pinyin) ? h('span', { class: 'zy-pinyin zyz-py' }, m.pinyin) : null,
            ZY.ui.speakBtn(m.char), ZY.ui.favBtn(m.char)),
          str(m.radical) ? h('p', { class: 'zy-p' },
            '形旁', h('b', { class: 'zyz-hl zy-kai' }, '“' + m.radical + '”'), '提示意思，声旁',
            h('b', { class: 'zyz-hl zyz-hl--sound zy-kai' }, '“' + f.base + '”'), '提示读音。') : null,
          str(m.hint) ? h('p', { class: 'zy-p' }, m.hint) : null));
      }
      memBtns = f.members.map(function (m, i) {
        return h('button', { type: 'button', class: 'zyz-mem', 'aria-pressed': 'false', onclick: function () { ZY.sfx('pluck'); pick(m, i); } },
          h('span', { class: 'zy-kai zyz-mem__ch' }, m.char),
          str(m.pinyin) ? h('span', { class: 'zy-pinyin' }, m.pinyin) : null);
      });
      // 拼一拼
      var result = h('div', { class: 'zyz-pin-result', 'aria-live': 'polite' },
        h('span', { class: 'zy-muted' }, '点一个形旁，和“' + f.base + '”拼成新字。'));
      var seen = {};
      var radBtns = [];
      f.members.forEach(function (m) {
        var r = str(m.radical);
        if (!r || seen[r]) return;
        seen[r] = 1;
        var b = h('button', { type: 'button', class: 'zy-chip zy-kai', 'aria-pressed': 'false', onclick: function () {
          radBtns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
          result.textContent = '';
          result.appendChild(h('div', { class: 'zyz-formula zyz-pop' },
            h('span', { class: 'zyz-term zy-kai' }, r), h('span', { class: 'zyz-op' }, '+'),
            h('span', { class: 'zyz-term zy-kai' }, f.base), h('span', { class: 'zyz-op' }, '='),
            h('span', { class: 'zyz-term zyz-term--res zy-kai' }, m.char),
            str(m.pinyin) ? h('span', { class: 'zy-pinyin zyz-py' }, m.pinyin) : null));
          ZY.speak(m.char);
        } }, r);
        radBtns.push(b);
      });
      var card = h('article', { class: 'zy-card zyz-fam' },
        h('div', { class: 'zyz-fam-head' },
          h('button', { type: 'button', class: 'zyz-base', 'aria-label': '读一读声旁' + f.base, onclick: function () { ZY.speak(f.base); } },
            h('span', { class: 'zy-kai zyz-base__ch' }, f.base),
            str(f.pinyin) ? h('span', { class: 'zy-pinyin' }, f.pinyin) : null),
          h('span', { class: 'zy-eyebrow' }, '声旁 · “' + f.base + '”字家族'),
          str(f.rule) ? h('p', { class: 'zy-p' }, f.rule) : null),
        memBtns.length ? h('div', { class: 'zyz-mems' }, memBtns) : null,
        info,
        radBtns.length ? h('div', { class: 'zy-stack zyz-pin' },
          h('p', { class: 'zy-h3' }, '拼一拼'),
          h('div', { class: 'zy-row' }, radBtns), result) : null);
      wrap.appendChild(card);
      if (openChar) {
        f.members.forEach(function (m, i) { if (m.char === openChar) { pick(m, i); toOpen = card; } });
        if (f.base === openChar && !toOpen) toOpen = card;
      }
    });
    panel.appendChild(wrap);
    if (toOpen && toOpen.scrollIntoView) { try { toOpen.scrollIntoView({ block: 'start' }); } catch (e) { /* 忽略 */ } }
  }

  // ---------- 猜一猜 ----------
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function renderGuess(panel, data) {
    var pool = data.chars.filter(function (c) { return glyphList(c, 'jiaguwen').length; });
    if (!pool.length) {
      panel.appendChild(h('div', { class: 'zy-empty' }, '甲骨文题目还在准备中，过几天再来猜。'));
      return;
    }
    var allChars = [];
    data.chars.forEach(function (c) { if (allChars.indexOf(c.char) === -1) allChars.push(c.char); });
    var box = h('div', { class: 'zy-stack zy-stack--lg' });
    panel.appendChild(h('div', { class: 'zy-stack zy-stack--lg' },
      h('p', { class: 'zy-lead zyz-intro' }, '三千多年前，人们把字刻在龟甲和兽骨上。你能认出这些甲骨文吗？'),
      box));

    var qs, idx, score;
    function start() {
      qs = shuffle(pool).slice(0, 5);
      idx = 0; score = 0;
      ask();
    }
    function ask(fromNext) {
      cancelAll();
      box.textContent = '';
      var c = qs[idx];
      var others = shuffle(allChars.filter(function (x) { return x !== c.char; })).slice(0, 3);
      var opts = shuffle(others.concat([c.char]));
      var show = h('div', { class: 'zyz-show zyz-show--sm', role: 'img', 'aria-label': '一个甲骨文字形' });
      var fb = h('div', { class: 'zyz-fb', 'aria-live': 'polite' });
      var done = false;
      var optBtns = opts.map(function (o) {
        var b = h('button', { type: 'button', class: 'zyz-opt zy-kai', onclick: function () {
          if (done) return;
          done = true;
          var ok = o === c.char;
          if (ok) { score++; ZY.sfx('ok'); } else { ZY.sfx('bad'); }
          optBtns.forEach(function (x) {
            x.disabled = true;
            if (x.textContent === c.char) x.classList.add('is-ok');
            else if (x === b) x.classList.add('is-bad');
          });
          var s1 = firstSentence(c.story);
          var nextBtn = h('button', { type: 'button', class: 'zy-btn zy-btn--primary', onclick: function () {
            idx++;
            if (idx < qs.length) ask(true); else finish();
          } }, idx + 1 < qs.length ? '下一题' : '看看成绩');
          fb.appendChild(h('div', { class: 'zy-stack' },
            h('p', { class: 'zy-h3 ' + (ok ? 'is-ok' : 'is-bad') }, ok ? '答对了，就是“' + c.char + '”。' : '不对哦，这是“' + c.char + '”。'),
            s1 ? h('p', { class: 'zy-p' }, s1) : null,
            h('div', { class: 'zy-row' },
              nextBtn,
              h('button', { type: 'button', class: 'zy-btn zy-btn--ghost', onclick: function () { cancelAll(); openParams({ char: c.char }); } }, '看它的演变'))));
          // 选项都禁用后焦点会丢到页面最上方：把焦点交给“下一题”，并让反馈在手机上露出来
          try { nextBtn.focus({ preventScroll: true }); } catch (e) { /* 忽略 */ }
          try { fb.scrollIntoView({ block: 'nearest', behavior: ZY.reduced ? 'auto' : 'smooth' }); } catch (e) { /* 忽略 */ }
        } }, o);
        return b;
      });
      box.appendChild(h('div', { class: 'zy-split' },
        h('div', { class: 'zy-card zy-card--night zy-stack' },
          h('span', { class: 'zy-eyebrow' }, '第 ' + (idx + 1) + ' 题 / 共 ' + qs.length + ' 题 · 得分 ' + score),
          show),
        h('div', { class: 'zy-stack' },
          h('p', { class: 'zy-h3' }, '这个甲骨文是今天的哪个字？'),
          h('div', { class: 'zyz-opts' }, optBtns),
          fb)));
      // 点“下一题”后旧按钮被换掉，焦点放到新题第一个选项上（不滚动页面）
      if (fromNext) { try { optBtns[0].focus({ preventScroll: true }); } catch (e) { /* 忽略 */ } }
      requestAnimationFrame(function () { drawGlyph(show, glyphList(c, 'jiaguwen'), 2.5, true); });
    }
    function finish() {
      box.textContent = '';
      var good = score >= 4;
      box.appendChild(h('div', { class: 'zy-card zy-stack zyz-end' },
        h('p', { class: 'zy-eyebrow' }, '本轮结束'),
        h('p', { class: 'zyz-score zy-kai' }, score + ' / ' + qs.length),
        h('p', { class: 'zy-p' }, good ? '火眼金睛，古文字难不倒你。' : '多看几次演变台，下一轮一定更好。'),
        h('div', { class: 'zy-row' }, h('button', { type: 'button', class: 'zy-btn zy-btn--primary', onclick: start }, '再来一轮'))));
      if (good) ZY.seals.award('ziyuan-cai', '火眼识古文');
    }
    start();
  }

  // ---------- 模块 ----------
  var root = null, tabsEl = null, panel = null, current = 'xiangxing', DATA = null;
  var muting = false, pending = null, mountP = null;   // pending：mount 之前收到的 show(params)

  function findChar(ch) {
    for (var i = 0; i < DATA.chars.length; i++) if (DATA.chars[i].char === ch) return DATA.chars[i];
    return null;
  }
  function render(id, openChar) {
    cancelAll();
    current = id;
    panel.textContent = '';
    var cat = CATS.filter(function (c) { return c.id === id; })[0];
    if (cat) renderCat(panel, cat, DATA, openChar || null);
    else if (id === 'xingsheng') renderFamilies(panel, DATA, openChar || null);
    else renderGuess(panel, DATA);
  }
  function openParams(params) {
    var ch = params && typeof params.char === 'string' ? params.char : '';
    if (!ch) return false;
    var c = findChar(ch);
    var target = null, arg = null;
    if (c && catOf(c)) { target = catOf(c); arg = c; }
    else {
      // 形声字（如“清”）不在象形/指事/会意三栏里，优先去“形声字族”
      DATA.families.forEach(function (f) {
        if (f.base === ch || f.members.some(function (m) { return m.char === ch; })) { target = 'xingsheng'; arg = ch; }
      });
      if (!target && c) { target = 'xiangxing'; arg = c; }
    }
    if (!target) {
      try { ZY.toast('字源馆里暂时还没有“' + ch + '”字的故事'); } catch (e) { /* 忽略 */ }
      return false;
    }
    // 切换标签时静音：防止 tabs.select 触发回调后又不带字地重绘一次
    muting = true;
    if (tabsEl && tabsEl.select) { try { tabsEl.select(target); } catch (e) { /* 忽略 */ } }
    muting = false;
    render(target, arg);
    return true;
  }

  ZY.register({
    id: 'ziyuan',
    mount: function (el, params) {
      DATA = getData();
      root = h('div', { class: 'zyz-root zy-stack zy-stack--lg' });
      el.appendChild(root);
      if (!DATA.chars.length && !DATA.families.length) {
        root.appendChild(h('div', { class: 'zy-empty' }, '字源馆的字还在整理中，过几天再来看看。'));
        return;
      }
      panel = h('div', { class: 'zyz-panel' });
      muting = true;
      tabsEl = ZY.ui.tabs(TABS, function (id) { if (muting) return; if (id !== current || !panel.firstChild) render(id); }, current);
      muting = false;
      root.appendChild(h('div', { class: 'zyz-tabs' }, tabsEl));
      root.appendChild(panel);
      var p0 = (params && params.char) ? params : pending;
      pending = null; mountP = params;
      if (!openParams(p0)) render(current);
    },
    show: function (params) {
      if (!panel) { pending = params || pending; return; }
      if (params && params === mountP) { mountP = null; return; }   // 外壳 mount 后紧接着 show 同一份参数：已处理过，不再重复
      openParams(params);
    },
    hide: function () { cancelAll(); }
  });
})();
