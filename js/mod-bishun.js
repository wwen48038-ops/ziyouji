/* 笔顺堂：看笔顺动画、一笔一笔看、动手描红 */
(function () {
  'use strict';
  var ZY = window.ZY, h = ZY.h;

  // 最容易写错笔顺的字
  var TRICKY = '火方万及乃九力长母为出车牛里北片女义与鸟马巨匹区忙爽垂凸凹'.split('');
  // 这几个字的笔顺，手头的数据没能和规范逐笔对上，打开时提醒一句
  var UNSURE = {
    '必': '“必”字先写哪一个点，不同材料的教法不完全一样。这里的动画仅供参考，请以你的课本和老师教的为准。',
    '鼎': '“鼎”字下半部分的笔顺比较特别。这里的动画仅供参考，请以课本和字典为准。'
  };
  // 速度三档
  var SPEEDS = [
    { id: 'slow', label: '慢', v: 0.6 },
    { id: 'mid', label: '中', v: 1 },
    { id: 'fast', label: '快', v: 1.8 }
  ];
  // 笔顺口诀
  var RULES = [
    { text: '先横后竖', ex: '十' },
    { text: '先撇后捺', ex: '人' },
    { text: '从上到下', ex: '三' },
    { text: '从左到右', ex: '川' },
    { text: '先外后内', ex: '月' },
    { text: '先外后内再封口', ex: '国' },
    { text: '先中间后两边', ex: '小' }
  ];
  // 基本笔画（例字均已核对：六=点横撇点；地=横竖提…；口=竖、横折、横；小=竖钩、点、点）
  var BASICS = [
    { name: '点', ex: '六', desc: '“六”的第一笔' },
    { name: '横', ex: '一', desc: '“一”就是一横' },
    { name: '竖', ex: '十', desc: '“十”的第二笔' },
    { name: '撇', ex: '人', desc: '“人”的第一笔' },
    { name: '捺', ex: '人', desc: '“人”的第二笔' },
    { name: '提', ex: '地', desc: '“地”的第三笔' },
    { name: '折', ex: '口', desc: '“口”的第二笔（横折）' },
    { name: '钩', ex: '小', desc: '“小”的第一笔（竖钩）' }
  ];

  var S = {
    char: '', total: 0, cur: 0, writer: null, token: 0,
    speed: 1, outline: true, paused: false, playing: false,
    step: 0, stepBusy: false, quizzing: false, mistakes: 0, active: false, mode: ''
  };
  var R = {}; // 页面元素引用

  function data() { return window.ZYDATA || {}; }

  // 取第一个汉字。不用 \p{Script=Han}：老浏览器不认识这种写法，会让整个文件报错。
  // 范围：扩展 A + 基本区（㐀-鿿），笔顺数据也只覆盖这些常用字。
  var HAN_RE = /[㐀-鿿〇]|[\uD840-\uD87F][\uDC00-\uDFFF]/;  // 也认扩展 B 以后的字和“〇”：没有笔顺数据时会提示“暂时没有笔顺动画”，而不是“请输入汉字”
  function firstHan(str) {
    var m = String(str || '').match(HAN_RE);
    return m ? m[0] : '';
  }

  // 田字格边长：按左栏实际宽度算，保证 375px 手机上不撑破卡片
  function stageSize() {
    var avail = 0;
    var col = R.stage && R.stage.parentNode;
    if (col && col.clientWidth) {
      var pad = 16;
      try { pad = parseFloat(window.getComputedStyle(R.stage).paddingLeft) || 16; } catch (e) { /* 忽略 */ }
      avail = col.clientWidth - pad * 2 - 2;
    }
    if (!(avail > 0)) {
      // 容器还没排版（宽度为 0）时，按屏幕宽度估算；宽屏是两栏，只占一半
      var vw = window.innerWidth || 360;
      avail = vw > 760 ? (Math.min(vw, 1120) - 40 - 32) / 2 - 36 : vw - 80;
    }
    return Math.max(160, Math.min(360, Math.floor(avail)));
  }

  function charBtn(ch, extra) {
    return h('button', {
      class: 'zy-chip m-bishun__charchip zy-kai' + (extra ? ' ' + extra : ''),
      type: 'button',
      'aria-label': '看“' + ch + '”的笔顺',
      onclick: function () { loadChar(ch, { autoplay: true, scroll: true }); }
    }, ch);
  }

  /* ---------- 进度、提示 ---------- */
  function updateCount() {
    if (!R.count) return;
    if (!S.total) { R.count.textContent = ''; R.count.hidden = true; return; }
    R.count.hidden = false;
    R.count.textContent = S.cur > 0 ? ('第 ' + S.cur + ' 笔 / 共 ' + S.total + ' 笔') : ('共 ' + S.total + ' 笔');
  }

  function setTip(text, cls) {
    R.tip.textContent = text || '';
    R.tip.className = 'm-bishun__tip zy-p' + (cls ? ' ' + cls : '');
    R.tip.hidden = !text;
  }

  function setEnabled(on) {
    [R.play, R.pause, R.stepBtn, R.quizBtn, R.outlineBtn].concat(R.speedBtns).forEach(function (b) {
      b.disabled = !on;
    });
  }

  function setPauseLabel() {
    R.pause.textContent = S.paused ? '继续' : '暂停';
    R.pause.setAttribute('aria-pressed', S.paused ? 'true' : 'false');
  }

  function stopAll() {
    S.playing = false;
    S.stepBusy = false;
    var w = S.writer;
    if (!w) { S.quizzing = false; return; }
    if (S.quizzing) { try { w.cancelQuiz(); } catch (e) { /* 忽略 */ } S.quizzing = false; }
    try { w.pauseAnimation(); } catch (e2) { /* 忽略 */ }
  }

  // 丢弃过期的 writer（快速换字时，旧的那个晚到了）
  function discardWriter(w, host) {
    if (w) {
      try { w.cancelQuiz(); } catch (e) { /* 忽略 */ }
      try { w.pauseAnimation(); } catch (e2) { /* 忽略 */ }
    }
    if (host && host.parentNode) host.parentNode.removeChild(host);
  }

  /* ---------- 舞台：创建 writer ---------- */
  function buildWriter(ch, autoplay) {
    var tok = ++S.token;
    stopAll();
    S.writer = null; S.step = 0; S.cur = 0; S.paused = false;
    setPauseLabel();
    R.summary.hidden = true;
    R.summary.textContent = '';
    // 重建前清空容器；每个 writer 放进自己的小盒子，晚到的旧 writer 只会画进已被移走的盒子
    R.canvas.textContent = '';
    var host = h('div', { class: 'm-bishun__host' });
    R.canvas.appendChild(host);
    var size = S.size = stageSize();
    if (R.tian) { R.tian.style.width = size + 'px'; R.tian.style.height = size + 'px'; }
    setEnabled(false);
    return ZY.stroke.writer(host, ch, {
      width: size, height: size, padding: Math.round(size * 0.06),
      showOutline: S.outline,
      strokeAnimationSpeed: S.speed,
      delayBetweenStrokes: 260
    }).then(function (w) {
      if (tok !== S.token) { discardWriter(w, host); return false; }
      S.writer = w;
      if (!w) {
        setTip('这个字暂时没有笔顺动画，换一个试试', 'is-bad');
        return false;
      }
      setEnabled(true);
      setTip('');
      updateCount();
      if (autoplay && !ZY.reduced && S.active) play();
      return true;
    }, function () {
      if (tok !== S.token) return false;
      setTip('这个字暂时没有笔顺动画，换一个试试', 'is-bad');
      return false;
    });
  }

  /* ---------- 控制按钮 ---------- */
  function play() {
    var w = S.writer;
    if (!w) return;
    stopAll();
    S.mode = '';
    R.summary.hidden = true;
    S.paused = false; setPauseLabel();
    S.step = 0; S.cur = 0; updateCount();
    setTip('');
    S.playing = true;
    w.animateCharacter({
      onComplete: function (res) {
        if (S.writer !== w) return;            // 已换字
        S.playing = false;
        if (res && res.canceled) return;      // 被“一笔一笔看”等打断：不要改笔数
        S.cur = S.total; updateCount();
      }
    });
  }

  function togglePause() {
    var w = S.writer;
    if (!w || S.quizzing) return;
    if (!S.playing && !S.paused) return;     // 没在播放，不切换
    if (S.paused) { w.resumeAnimation(); S.paused = false; }
    else { w.pauseAnimation(); S.paused = true; }
    setPauseLabel();
  }

  function nextStroke() {
    var w = S.writer;
    if (!w) return;
    if (!S.total) { setTip('笔画数据还在加载，稍等一下再点。'); return; }
    if (S.stepBusy) return;                  // 上一笔还没写完，避免画到一半被打断
    if (S.quizzing) { try { w.cancelQuiz(); } catch (e) { /* 忽略 */ } S.quizzing = false; }
    S.playing = false;
    S.mode = '';
    R.summary.hidden = true;
    S.paused = false; setPauseLabel();
    if (S.step >= S.total) S.step = 0;
    var n = S.step;
    S.step++;
    S.cur = S.step;
    S.stepBusy = true;
    var sid = S.stepId = (S.stepId || 0) + 1;
    updateCount();
    var done = function () { if (S.writer === w && S.stepId === sid) S.stepBusy = false; };
    // 第一笔前先瞬间清空整字，再写这一笔（两个动画同时跑会互相打断，整字会留在格子里）
    var first = n === 0 ? Promise.resolve(w.hideCharacter({ duration: 0 })) : Promise.resolve();
    first.then(function () {
      if (S.writer !== w || !S.stepBusy || S.stepId !== sid) return;
      return w.animateStroke(n);
    }).then(done, done);
    if (S.step >= S.total) {
      setTip('写完啦，再点一次“一笔一笔看”就从第一笔重新开始。');
    } else {
      setTip('');
    }
  }

  function startQuiz() {
    var w = S.writer;
    if (!w) return;
    stopAll();
    S.paused = false; setPauseLabel();
    S.quizzing = true; S.mode = 'quiz'; S.mistakes = 0; S.cur = 0; S.step = 0;
    updateCount();
    R.summary.hidden = true;
    setTip('按笔顺，用手指或鼠标在田字格里一笔一笔描。');
    var ch = S.char;
    w.quiz({
      onCorrectStroke: function (d) {
        if (S.writer !== w) return;
        ZY.sfx('pluck');
        S.cur = (d && typeof d.strokeNum === 'number') ? d.strokeNum + 1 : S.cur + 1;
        updateCount();
        setTip('对了，接着写下一笔。', 'is-ok');
      },
      onMistake: function (d) {
        if (S.writer !== w || !S.quizzing) return;
        ZY.sfx('bad');
        S.mistakes++;
        // d.mistakesOnStroke 是这一笔累计错的次数（已含本次）；轮廓关掉时就别提“轮廓”
        if (d && d.mistakesOnStroke >= 2) {
          setTip(S.outline ? '看看浅色的轮廓，从起笔的地方开始。' : '想想这一笔该从哪里起笔，也可以打开“显示轮廓”。');
        } else {
          setTip('这一笔不太对，再试一次。');
        }
      },
      onComplete: function (summary) {
        if (S.writer !== w || !S.quizzing) return;
        S.quizzing = false;
        var miss = (summary && typeof summary.totalMistakes === 'number') ? summary.totalMistakes : S.mistakes;
        ZY.sfx('ok');
        S.cur = S.total; updateCount();
        setTip('');
        showSummary(ch, miss);
        recordDone(ch);
      }
    });
  }

  function showSummary(ch, miss) {
    R.summary.textContent = '';
    var kids = [
      h('p', { class: 'zy-p' }, '“' + ch + '”写完了：' + (S.total ? '共 ' + S.total + ' 笔，' : '') + '错了 ' + miss + ' 次。')
    ];
    if (miss === 0) {
      kids.unshift(h('span', { class: 'zy-seal m-bishun__seal' }, '笔笔到位'));
    } else {
      kids.push(h('p', { class: 'zy-muted' }, '点“重来”，再描一遍会更顺手。'));
    }
    kids.forEach(function (k) { R.summary.appendChild(k); });
    R.summary.hidden = false;
  }

  function recordDone(ch) {
    var done = ZY.store.get('bishun.done', []);
    if (!Array.isArray(done)) done = [];
    if (done.indexOf(ch) < 0) { done.push(ch); ZY.store.set('bishun.done', done); }
    if (done.length >= 1) ZY.seals.award('bishun-first', '初试笔墨');
    if (done.length >= 10) ZY.seals.award('bishun-10', '笔耕不辍');
    if (R.doneInfo) R.doneInfo.textContent = '已经描完 ' + done.length + ' 个字';
  }

  function toggleOutline() {
    S.outline = !S.outline;
    R.outlineBtn.setAttribute('aria-pressed', S.outline ? 'true' : 'false');
    var w = S.writer;
    if (!w) return;
    if (S.outline) w.showOutline(); else w.hideOutline();
  }

  function setSpeed(v) {
    S.speed = v;
    R.speedBtns.forEach(function (b) {
      b.setAttribute('aria-pressed', Number(b.dataset.v) === v ? 'true' : 'false');
    });
    if (S.char) buildWriter(S.char, false);
  }

  /* ---------- 当前字的信息区、分步图 ---------- */
  function inZiyuan(ch) {
    var zy = data().ziyuan;
    var list = zy && zy.chars;
    if (!list) return false;
    if (Array.isArray(list)) {
      return list.some(function (c) { return c === ch || (c && c.char === ch); });
    }
    return Object.prototype.hasOwnProperty.call(list, ch);
  }

  function renderInfo(ch) {
    R.info.textContent = '';
    // 拼音写在大字上面（课本写字表里的字用课本的读音，其余的用基础字卡的读音）
    var zi = ZY.zika ? ZY.zika.info(ch) : null;
    R.info.appendChild(h('div', { class: 'm-bishun__zi' },
      zi && zi.py ? h('span', { class: 'zy-pinyin m-bishun__py' }, zi.py) : null,
      h('div', { class: 'm-bishun__big zy-kai', 'aria-hidden': 'true' }, ch)));
    var acts = h('div', { class: 'zy-row' },
      ZY.ui.speakBtn(ch),
      ZY.ui.favBtn(ch),
      ZY.ui.noteBtn(function () {
        return {
          kind: '发现',
          title: '“' + ch + '”的笔顺',
          body: S.total ? ('“' + ch + '”共 ' + S.total + ' 笔。') : ('“' + ch + '”的笔顺我看过了。'),
          char: ch,
          from: 'bishun'
        };
      }, '收进笔记本')
    );
    R.info.appendChild(acts);
    if (inZiyuan(ch)) {
      R.info.appendChild(h('button', {
        class: 'zy-btn zy-btn--ghost', type: 'button',
        onclick: function () { ZY.go('ziyuan', { char: ch }); }
      }, '去字源馆看它的来历'));
    }
    // 基础字卡：组词、字形结构、在课本哪一课。放在播放按钮的下面，手机上不会把按钮挤远
    if (R.zika) {
      R.zika.textContent = '';
      var card = ZY.zika ? ZY.zika.node(ch) : null;
      if (card) R.zika.appendChild(card);
      R.zika.hidden = !card;
    }
  }

  function renderSteps(ch, n) {
    R.steps.textContent = '';
    R.stepsWrap.hidden = !n;
    if (!n) return;
    var many = n > 14;
    R.steps.className = many ? 'm-bishun__steps zy-scroller' : 'm-bishun__steps';
    for (var i = 1; i <= n; i++) {
      var box = h('div', { class: 'm-bishun__stepbox' });
      var cell = h('div', {
        class: 'm-bishun__step' + (many ? ' zy-scroller__item' : ''),
        role: 'img', 'aria-label': '写到第 ' + i + ' 笔'
      }, box, h('span', { class: 'zy-fine' }, String(i)));
      R.steps.appendChild(cell);
      ZY.stroke.static(box, ch, { size: 64, upTo: i });
    }
  }

  /* ---------- 加载一个字 ---------- */
  function loadChar(ch, opt) {
    opt = opt || {};
    ch = firstHan(ch);
    if (!ch) { ZY.toast('请输入一个汉字'); return; }
    S.char = ch; S.total = 0; S.mode = '';
    R.input.value = ch;
    R.yong.hidden = ch !== '永';   // 不论从哪里打开“永”，都显示这句说明
    if (R.warn) { R.warn.textContent = UNSURE[ch] || ''; R.warn.hidden = !UNSURE[ch]; }
    renderInfo(ch);
    updateCount();
    buildWriter(ch, opt.autoplay);
    R.steps.textContent = '';
    R.stepsWrap.hidden = true;
    ZY.stroke.data(ch).then(function (d) {
      if (ch !== S.char) return;
      S.total = (d && d.strokes) ? d.strokes.length : 0;
      updateCount();
      renderSteps(ch, S.total);
    }, function () { /* 数据缺失：不显示笔画数 */ });
    if (opt.scroll && R.stage && R.stage.scrollIntoView) {
      try { R.stage.scrollIntoView({ behavior: ZY.reduced ? 'auto' : 'smooth', block: 'center' }); } catch (e) { /* 忽略 */ }
    }
  }

  /* ---------- 页面结构 ---------- */
  function buildSearch() {
    R.input = h('input', {
      id: 'bishun-input', class: 'zy-input m-bishun__input zy-kai', type: 'text',
      maxlength: '8', autocomplete: 'off', placeholder: '输入一个字',
      'aria-label': '输入想看笔顺的汉字',
      onkeydown: function (e) {
        if (e.key === 'Enter') { e.preventDefault(); loadChar(R.input.value, { autoplay: true }); }
      }
    });
    var go = h('button', {
      class: 'zy-btn zy-btn--primary', type: 'button',
      onclick: function () { loadChar(R.input.value, { autoplay: true }); }
    }, '看笔顺');

    // 数据里登记为“与规范不一致/存疑”的字，不放进易错字清单
    var badOrder = {}, sc = data().strokeCheck || {};
    [].concat(Array.isArray(sc.mismatch) ? sc.mismatch : [], Array.isArray(sc.unsure) ? sc.unsure : []).forEach(function (c) {
      if (typeof c === 'string' && c) badOrder[c] = true;
    });

    var rows = [
      h('div', { class: 'zy-row' }, R.input, go),
      h('div', { class: 'zy-stack m-bishun__quick' },
        h('p', { class: 'zy-eyebrow' }, '最容易写错笔顺的字'),
        h('div', { class: 'zy-row m-bishun__chips' }, TRICKY.filter(function (c) { return !badOrder[c]; }).map(function (c) { return charBtn(c); }))
      )
    ];

    var tb = data().textbook;
    var g5 = tb && Array.isArray(tb.g5_chars) ? tb.g5_chars : [];
    var seen = {}, g5chars = [];
    g5.forEach(function (it) {
      if (!it || it.certain === false || !it.char) return;
      var c = firstHan(it.char);
      if (!c || seen[c]) return;
      seen[c] = true; g5chars.push(c);
    });
    if (g5chars.length) {
      rows.push(h('div', { class: 'zy-stack m-bishun__quick' },
        h('p', { class: 'zy-eyebrow' }, '五年级课本里的字'),
        h('div', { class: 'zy-row m-bishun__chips m-bishun__chips--long' }, g5chars.map(function (c) { return charBtn(c); }))
      ));
    }
    return h('section', { class: 'zy-card zy-stack m-bishun__search' }, rows);
  }

  function buildStage() {
    R.canvas = h('div', { class: 'm-bishun__canvas' });
    R.tian = h('div', { class: 'm-bishun__tian' },
      h('div', { class: 'm-bishun__grid', 'aria-hidden': 'true' }),
      R.canvas
    );
    R.stage = h('div', { class: 'zy-card m-bishun__stagecard' }, R.tian);
    R.count = h('p', { class: 'm-bishun__count zy-h3', 'aria-live': 'polite' });
    R.yong = h('p', { class: 'zy-muted m-bishun__yong', hidden: 'hidden' },
      '“永”字八法：古人用这一个字来练八种基本笔法。按今天的规范，“永”字共 5 笔。');
    R.warn = h('p', { class: 'zy-p is-bad m-bishun__warn', hidden: 'hidden', role: 'note' });
    // 提示放在田字格下面：手机上描红时一眼就能看到“对了／不太对”
    R.tip = h('p', { class: 'm-bishun__tip zy-p', 'aria-live': 'polite', hidden: 'hidden' });
    var src = h('p', { class: 'zy-fine m-bishun__src' }, '笔顺动画用的是开源数据，绝大多数字和国家规范一致。万一和课本不一样，以课本和老师教的为准。');
    return h('div', { class: 'zy-stack m-bishun__left' }, R.stage, R.count, R.tip, R.warn, R.yong, src);
  }

  function buildControls() {
    R.play = h('button', { class: 'zy-btn zy-btn--primary', type: 'button', onclick: play }, '播放笔顺');
    R.pause = h('button', { class: 'zy-btn', type: 'button', 'aria-pressed': 'false', onclick: togglePause }, '暂停');
    R.stepBtn = h('button', { class: 'zy-btn', type: 'button', onclick: nextStroke }, '一笔一笔看');
    R.quizBtn = h('button', { class: 'zy-btn zy-btn--seal', type: 'button', onclick: startQuiz }, '我来描一描');
    var reset = h('button', {
      class: 'zy-btn zy-btn--ghost', type: 'button',
      // 描红中（或刚描完）点“重来”：重新开始描红，和完成提示里说的“点‘重来’，再描一遍”一致
      onclick: function () {
        if (!S.char) return;
        var again = S.mode === 'quiz';
        setTip('');
        buildWriter(S.char, false).then(function (ok) { if (again && ok && S.active) startQuiz(); });
      }
    }, '重来');

    R.speedBtns = SPEEDS.map(function (s) {
      return h('button', {
        class: 'zy-chip zy-btn--sm', type: 'button', dataset: { v: String(s.v) },
        'aria-pressed': s.v === S.speed ? 'true' : 'false',
        'aria-label': '速度' + s.label,
        onclick: function () { setSpeed(s.v); }
      }, s.label);
    });
    R.outlineBtn = h('button', {
      class: 'zy-chip', type: 'button', 'aria-pressed': 'true', onclick: toggleOutline
    }, '显示轮廓');

    R.summary = h('div', { class: 'zy-card m-bishun__summary', 'aria-live': 'polite', hidden: 'hidden' });
    R.info = h('div', { class: 'zy-stack m-bishun__info' });
    R.zika = h('div', { class: 'm-bishun__zika', hidden: 'hidden' });
    var done = ZY.store.get('bishun.done', []);
    R.doneInfo = h('p', { class: 'zy-fine' }, Array.isArray(done) && done.length ? ('已经描完 ' + done.length + ' 个字') : '');

    return h('div', { class: 'zy-stack m-bishun__right' },
      R.info,
      h('div', { class: 'zy-row' }, R.play, R.pause, R.stepBtn),
      h('div', { class: 'zy-row' }, R.quizBtn, reset),
      h('div', { class: 'zy-row' },
        h('span', { class: 'zy-muted' }, '速度'), R.speedBtns, R.outlineBtn),
      R.summary,
      R.doneInfo,
      R.zika
    );
  }

  function buildSteps() {
    R.steps = h('div', { class: 'm-bishun__steps' });
    R.stepsWrap = h('section', { class: 'zy-stack m-bishun__stepswrap', hidden: 'hidden' },
      h('h3', { class: 'zy-h3' }, '一步一步写成的样子'),
      R.steps
    );
    return R.stepsWrap;
  }

  function buildKnowledge() {
    var rules = h('div', { class: 'zy-card zy-stack' },
      h('h3', { class: 'zy-h3' }, '笔顺口诀'),
      h('ul', { class: 'm-bishun__list' }, RULES.map(function (r) {
        return h('li', { class: 'zy-row' },
          h('span', { class: 'zy-p' }, r.text),
          charBtn(r.ex, 'zy-btn--sm'));
      }))
    );
    var basics = h('div', { class: 'zy-card zy-stack' },
      h('h3', { class: 'zy-h3' }, '基本笔画'),
      h('ul', { class: 'm-bishun__list' }, BASICS.map(function (b) {
        return h('li', { class: 'zy-row' },
          h('span', { class: 'm-bishun__stroke zy-kai' }, b.name),
          h('span', { class: 'zy-p' }, b.desc),
          charBtn(b.ex, 'zy-btn--sm'));
      }))
    );
    return h('section', { class: 'zy-block zy-stack' },
      h('h2', { class: 'zy-h2' }, '写字的小规矩'),
      h('div', { class: 'zy-grid m-bishun__know' }, rules, basics));
  }

  var mounted = false;

  // 屏幕变宽变窄（如手机横竖屏切换）后，按新宽度重建田字格；否则格子变成长方形、字被裁掉。
  // 正在描红就重新开始描红，免得描到一半没反应。
  var resizeTimer = 0;
  function fitStage() {
    if (!mounted || !S.active || !S.char || stageSize() === S.size) return;
    var again = S.quizzing;
    buildWriter(S.char, false).then(function (ok) { if (again && ok && S.active) startQuiz(); });
  }
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(fitStage, 250);
  });

  var mod = {
    id: 'bishun',
    mount: function (el, params) {
      var root = h('div', { class: 'zy-stack zy-stack--lg' },
        buildSearch(),
        h('div', { class: 'zy-split m-bishun__main' }, buildStage(), buildControls()),
        buildSteps(),
        buildKnowledge()
      );
      el.appendChild(root);
      mounted = true;
      mod.show(params);
    },
    show: function (params) {
      if (!mounted) return;
      S.active = true;
      fitStage();
      var ch = params && params.char ? firstHan(params.char) : '';
      if (ch && ch !== S.char) loadChar(ch, { autoplay: true });
      else if (!S.char) loadChar('永', { autoplay: true, yong: true });
      else fitStage();                        // 离开期间屏幕宽度可能变了
    },
    hide: function () {
      S.active = false;                       // 还在加载的字回来后不再自动播放
      var wasQuiz = S.quizzing;
      stopAll();
      // pauseAnimation 只是暂停、不会取消；回来后半截笔画会卡在格子里。
      // showCharacter 会取消正在跑的笔顺动画（源码：同一作用域的动画链会被取消），并把整字摆好。
      if (S.writer) { try { S.writer.showCharacter({ duration: 0 }); } catch (e) { /* 忽略 */ } }
      S.step = 0; S.cur = 0;
      if (R.count) updateCount();
      S.paused = false;
      if (R.pause) setPauseLabel();
      if (wasQuiz && R.tip) setTip('');
    }
  };
  ZY.register(mod);
})();
