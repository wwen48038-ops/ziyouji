/* 剧里识字（juchang）：用古风剧和文化节目里的例子学汉字、诗词和称谓礼仪 */
(function () {
  'use strict';
  var ZY = window.ZY, h = ZY.h;

  /* ---------- 小工具 ---------- */
  function txt(v) { return (typeof v === 'string') ? v.trim() : ''; }

  // 资料已在 dramas.json 里改成给读者看的干净句子，这里只做去空白和去掉末尾多余标点
  function clean(s) { return txt(s).replace(/[；，、]+$/, '').trim(); }
  function mainPart(s) { return txt(s).split(/[（(]/)[0].trim(); }
  function subPart(s) {
    var m = txt(s).match(/[（(]([^）)]*)[）)]/);
    return m ? m[1] : '';
  }
  function shortDyn(s) { return txt(s).split(/[（(；;]/)[0].trim(); }
  function shortYear(s) { var m = txt(s).match(/\d{4}/); return m ? m[0] + '年' : ''; }
  function isOneHan(s) { return Array.from(s).length === 1 && /[㐀-鿿]/.test(s); }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function smooth() { return ZY.reduced ? 'auto' : 'smooth'; }

  var CLASSICS = ['三国演义', '水浒传', '西游记', '红楼梦']; // 按五下第二单元课文顺序
  function classicIndex(d) {
    for (var i = 0; i < CLASSICS.length; i++) if (txt(d.title).indexOf(CLASSICS[i]) === 0) return i;
    return -1;
  }

  /* ---------- 状态 ---------- */
  var timer = null;
  var clockApi = null;

  /* ================= 1+2. 戏单 + 细看 ================= */
  function buildDramas(list) {
    var wrap = h('section', { class: 'zy-block zy-stack' },
      h('p', { class: 'zy-eyebrow' }, '戏单'),
      h('h2', { class: 'zy-h2' }, '从剧名里认字'),
      h('p', { class: 'zy-lead' }, '点一张戏单，看看这部剧里藏着哪些字和知识。')
    );
    if (!list.length) {
      wrap.appendChild(h('div', { class: 'zy-empty' }, '戏单还在整理中，过几天再来看看。'));
      return wrap;
    }

    var classics = [], others = [];
    list.forEach(function (d) { (classicIndex(d) >= 0 ? classics : others).push(d); });
    classics.sort(function (a, b) { return classicIndex(a) - classicIndex(b); });
    var ordered = classics.concat(others);

    var cards = [];
    var current = -1;
    var detail = h('div', { class: 'm-juchang-detail', id: 'juchang-detail', 'aria-live': 'polite' });

    function card(d, idx) {
      var sub = subPart(d.title);
      var b = h('button', {
        class: 'zy-scroller__item m-juchang-bill' + (classicIndex(d) >= 0 ? ' m-juchang-bill--classic' : ''),
        type: 'button', 'aria-pressed': 'false',
        'aria-label': mainPart(d.title) + (sub ? '，' + sub : ''),
        onclick: function () { select(idx, true); }
      },
        h('span', { class: 'm-juchang-bill__title zy-brush' }, mainPart(d.title)),
        h('span', { class: 'm-juchang-bill__meta' },
          shortYear(d.year) ? h('span', {}, shortYear(d.year)) : null,
          shortDyn(d.dynasty) ? h('span', {}, shortDyn(d.dynasty)) : null
        )
      );
      cards[idx] = b;
      return b;
    }

    var scroller = h('div', { class: 'zy-scroller m-juchang-scroller', role: 'group', 'aria-label': '戏单，可用左右方向键切换' });
    var n = 0;
    if (classics.length) {
      var g1 = h('div', { class: 'm-juchang-group' },
        h('p', { class: 'm-juchang-group__label' }, '这四部剧，对应五年级下册第二单元的四篇课文'),
        h('div', { class: 'm-juchang-group__cards' }, classics.map(function (d) { return card(d, n++); }))
      );
      scroller.appendChild(g1);
    }
    if (others.length) {
      var g2 = h('div', { class: 'm-juchang-group' },
        h('p', { class: 'm-juchang-group__label m-juchang-group__label--soft' }, '更多古风剧，也能学到字'),
        h('div', { class: 'm-juchang-group__cards' }, others.map(function (d) { return card(d, n++); }))
      );
      scroller.appendChild(g2);
    }

    var prevBtn = h('button', { class: 'zy-btn zy-btn--sm', type: 'button', onclick: function () { move(-1); } }, '← 上一部');
    var nextBtn = h('button', { class: 'zy-btn zy-btn--sm', type: 'button', onclick: function () { move(1); } }, '下一部 →');
    var counter = h('span', { class: 'zy-muted m-juchang-counter' });

    function move(step) {
      var to = current + step;
      if (to < 0 || to >= ordered.length) return;
      select(to, true);
      cards[to].focus({ preventScroll: true });
    }

    scroller.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); move(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); move(-1); }
    });
    // 用 Tab 键走到只露出一小截的戏单时，把它整张滚进来，焦点框才看得见
    scroller.addEventListener('focusin', function (e) {
      var b = e.target;
      if (!b || !b.classList || !b.classList.contains('m-juchang-bill') || b.classList.contains('is-on')) return;
      var s = scroller.getBoundingClientRect(), r = b.getBoundingClientRect();
      if (r.left < s.left || r.right > s.right) {
        try { b.scrollIntoView({ behavior: smooth(), block: 'nearest', inline: 'nearest' }); } catch (err) { /* 忽略 */ }
      }
    });

    function select(idx, scroll) {
      if (idx === current) return;
      current = idx;
      cards.forEach(function (c, i) { c.setAttribute('aria-pressed', i === idx ? 'true' : 'false'); c.classList.toggle('is-on', i === idx); });
      prevBtn.disabled = idx === 0;
      nextBtn.disabled = idx === ordered.length - 1;
      counter.textContent = '第 ' + (idx + 1) + ' 部 / 共 ' + ordered.length + ' 部';
      if (scroll) {
        try { cards[idx].scrollIntoView({ behavior: smooth(), block: 'nearest', inline: 'center' }); } catch (e) { /* 忽略 */ }
      }
      renderDetail(detail, ordered[idx]);
    }

    wrap.appendChild(scroller);
    wrap.appendChild(h('div', { class: 'zy-row m-juchang-nav' }, prevBtn, nextBtn, counter,
      h('span', { class: 'zy-fine' }, '小提示：戏单可以左右滑动，也可以按键盘的左右方向键')));
    wrap.appendChild(detail);
    select(0, false);
    return wrap;
  }

  function pointCard(d, p) {
    var topic = txt(p.char_or_topic);
    var main = mainPart(topic) || topic;
    var sub = subPart(topic);
    var tail = sub ? txt(topic.split(/[）)]/).slice(1).join('）')) : ''; // 括号后面还有字，如“茶（草字头）与点茶”
    var kid = clean(p.kid_version);
    var fact = clean(p.fact);
    var single = isOneHan(main);

    var factBox = fact ? h('p', { class: 'zy-p m-juchang-fact' }, fact) : null;
    var moreBtn = null;
    if (factBox) {
      factBox.setAttribute('hidden', '');
      moreBtn = h('button', {
        class: 'zy-btn zy-btn--ghost zy-btn--sm', type: 'button', 'aria-expanded': 'false',
        onclick: function () {
          var open = factBox.hasAttribute('hidden');
          if (open) factBox.removeAttribute('hidden'); else factBox.setAttribute('hidden', '');
          moreBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
          moreBtn.textContent = open ? '收起' : '原来如此';
        }
      }, '原来如此');
    }

    var actions = h('div', { class: 'zy-row' },
      moreBtn,
      single ? h('button', { class: 'zy-btn zy-btn--sm', type: 'button', onclick: function () { ZY.go('bishun', { char: main }); } }, '看笔顺') : null,
      ZY.ui.noteBtn(function () {
        return {
          kind: '摘抄',
          title: mainPart(d.title) + '·' + topic,
          body: [kid, fact].filter(Boolean).join('\n'),
          char: single ? main : undefined,
          from: 'juchang'
        };
      }, '收进笔记本')
    );

    return h('article', { class: 'zy-card m-juchang-point' },
      h('div', { class: 'm-juchang-point__head' },
        h('span', { class: 'zy-kai m-juchang-point__big' + (Array.from(main).length > 2 ? ' m-juchang-point__big--long' : '') }, main),
        sub ? h('span', { class: 'zy-tag' }, sub) : null,
        tail ? h('span', { class: 'zy-kai m-juchang-point__big m-juchang-point__big--long' }, tail) : null
      ),
      kid ? h('p', { class: 'zy-p' }, kid) : null,
      factBox,
      actions
    );
  }

  function renderDetail(box, d) {
    box.textContent = '';
    if (!d) return;
    var origin = clean(d.name_origin);
    var book = clean(d.textbook_link);
    var note = clean(d.kid_note);
    var dyn = clean(d.dynasty);
    var year = clean(d.year);
    var points = Array.isArray(d.points) ? d.points.filter(function (p) { return p && (txt(p.char_or_topic) || txt(p.kid_version)); }) : [];

    box.appendChild(h('div', { class: 'zy-card m-juchang-detail__card zy-stack' },
      h('p', { class: 'zy-eyebrow' }, '细看'),
      h('h3', { class: 'zy-h3 m-juchang-detail__title' }, txt(d.title)),
      (year || dyn) ? h('p', { class: 'zy-muted' }, [year ? '播出：' + year : '', dyn ? '故事朝代：' + dyn : ''].filter(Boolean).join('　·　')) : null,
      origin ? h('div', { class: 'm-juchang-row' }, h('span', { class: 'zy-seal' }, '剧名出处'), h('p', { class: 'zy-p' }, origin)) : null,
      book ? h('div', { class: 'm-juchang-row' }, h('span', { class: 'zy-seal' }, '课本里'), h('p', { class: 'zy-p' }, book)) : null,
      points.length ? h('div', { class: 'zy-grid m-juchang-points' }, points.map(function (p) { return pointCard(d, p); })) : null,
      note ? h('div', { class: 'm-juchang-parent' },
        h('p', { class: 'm-juchang-parent__label' }, '给家长的话'),
        h('p', { class: 'zy-fine m-juchang-parent__text' }, note)
      ) : null
    ));
  }

  /* ================= 3a. 十二时辰钟 ================= */
  var SHICHEN = [
    { n: '子', s: 23, e: 1 }, { n: '丑', s: 1, e: 3 }, { n: '寅', s: 3, e: 5 }, { n: '卯', s: 5, e: 7 },
    { n: '辰', s: 7, e: 9 }, { n: '巳', s: 9, e: 11 }, { n: '午', s: 11, e: 13 }, { n: '未', s: 13, e: 15 },
    { n: '申', s: 15, e: 17 }, { n: '酉', s: 17, e: 19 }, { n: '戌', s: 19, e: 21 }, { n: '亥', s: 21, e: 23 }
  ];
  function shichenIndex(hour) { return Math.floor(((hour + 1) % 24) / 2); }
  function rangeText(i) {
    var c = SHICHEN[i];
    return c.n + '时：约 ' + c.s + ':00 — ' + (i === 0 ? '第二天 ' : '') + c.e + ':00';
  }
  function rangeLabel(i) { // 给读屏软件念的说法
    var c = SHICHEN[i];
    return c.n + '时，约' + c.s + '点到' + (i === 0 ? '第二天' : '') + c.e + '点';
  }

  function buildClock() {
    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 200 200');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', 'm-juchang-clock__svg');
    var paths = [];
    function pt(r, deg) {
      var a = deg * Math.PI / 180;
      return (100 + r * Math.sin(a)).toFixed(2) + ' ' + (100 - r * Math.cos(a)).toFixed(2);
    }
    SHICHEN.forEach(function (c, i) {
      var a0 = i * 30 - 15, a1 = i * 30 + 15, R = 97, r = 38;
      var p = document.createElementNS(NS, 'path');
      p.setAttribute('d', 'M' + pt(r, a0) + ' L' + pt(R, a0) + ' A' + R + ' ' + R + ' 0 0 1 ' + pt(R, a1) +
        ' L' + pt(r, a1) + ' A' + r + ' ' + r + ' 0 0 0 ' + pt(r, a0) + ' Z');
      p.setAttribute('class', 'm-juchang-clock__seg');
      // 整块扇形都能点（键盘和读屏软件用上面叠着的按钮）
      p.addEventListener('click', function () { pick(i); });
      svg.appendChild(p);
      paths.push(p);
    });
    var hub = document.createElementNS(NS, 'circle');
    hub.setAttribute('cx', '100'); hub.setAttribute('cy', '100'); hub.setAttribute('r', '34');
    hub.setAttribute('class', 'm-juchang-clock__hub');
    svg.appendChild(hub);

    var nowText = h('p', { class: 'm-juchang-clock__now' });
    var info = h('p', { class: 'zy-p m-juchang-clock__info', 'aria-live': 'polite' }, '点钟面上的字，看看它是现在的几点到几点。');
    var hubText = h('span', { class: 'm-juchang-clock__hubtext zy-brush', 'aria-hidden': 'true' });
    var btns = [];
    var dial = h('div', { class: 'm-juchang-clock' }, svg, hubText);
    SHICHEN.forEach(function (c, i) {
      var a = i * 30 * Math.PI / 180;
      var b = h('button', {
        class: 'm-juchang-clock__btn zy-kai', type: 'button', 'aria-pressed': 'false',
        'aria-label': rangeLabel(i),
        style: 'left:' + (50 + 33.5 * Math.sin(a)).toFixed(2) + '%;top:' + (50 - 33.5 * Math.cos(a)).toFixed(2) + '%',
        onclick: function () { pick(i); }
      }, c.n);
      btns.push(b);
      dial.appendChild(b);
    });

    var picked = -1, nowIdx = -1;
    function pick(i) {
      picked = i;
      btns.forEach(function (b, k) { b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
      paths.forEach(function (p, k) { p.classList.toggle('is-picked', k === i); });
      info.textContent = '';
      info.appendChild(h('strong', {}, rangeText(i)));
      info.appendChild(document.createTextNode('，大约两个小时。'));
      if (SHICHEN[i].n === '午') info.appendChild(h('span', { class: 'm-juchang-clock__wu' }, '上午、中午、下午的“午”，就是午时的午。'));
      ZY.sfx('pluck');
    }
    function tick() {
      var d = new Date();
      var i = shichenIndex(d.getHours());
      var mm = d.getMinutes();
      nowIdx = i;
      paths.forEach(function (p, k) { p.classList.toggle('is-now', k === i); });
      btns.forEach(function (b, k) {
        b.classList.toggle('is-now', k === i);
        b.setAttribute('aria-label', rangeLabel(k) + (k === i ? '（现在）' : ''));
      });
      hubText.textContent = SHICHEN[i].n;
      nowText.textContent = '现在是' + SHICHEN[i].n + '时（' + d.getHours() + ':' + (mm < 10 ? '0' : '') + mm + '）';
    }
    tick();
    clockApi = { tick: tick };

    return h('div', { class: 'zy-card m-juchang-play zy-stack' },
      h('h3', { class: 'zy-h3' }, '十二时辰钟'),
      h('p', { class: 'zy-p' }, '古人把一天分成十二个时辰，一个时辰大约是现在的两个小时。剧里常说“子时”“午时”，就是在说时间。'),
      nowText,
      dial,
      info,
      h('p', { class: 'zy-fine' }, '按你这台设备上的时间计算，会自动更新。')
    );
  }
  function startClock() {
    if (timer || !clockApi) return;
    clockApi.tick();
    // 每 10 秒对一次表，分钟数最多晚 10 秒，不会和设备时钟差出将近一分钟
    timer = setInterval(function () { clockApi.tick(); }, 10000);
  }
  function stopClock() { if (timer) { clearInterval(timer); timer = null; } }

  /* ================= 3b. 敬辞谦辞配对 ================= */
  var PAIRS = [
    ['令尊', '称对方的父亲'], ['令堂', '称对方的母亲'],
    ['家父', '对别人称自己的父亲'], ['家母', '对别人称自己的母亲'],
    ['府上', '称对方的家'], ['寒舍', '谦称自己的家'],
    ['阁下', '敬称对方本人'], ['鄙人', '谦称自己']
  ];

  function buildPairing() {
    var box = h('div', { class: 'zy-card m-juchang-play zy-stack' });
    var status = h('p', { class: 'zy-muted', 'aria-live': 'polite' });
    var board = h('div', { class: 'm-juchang-pair' });

    function reset() {
      board.textContent = '';
      var left = shuffle(PAIRS.map(function (p, i) { return i; }));
      var right = shuffle(PAIRS.map(function (p, i) { return i; }));
      var chosen = null, done = 0;
      var leftCol = h('div', { class: 'm-juchang-pair__col' });
      var rightCol = h('div', { class: 'm-juchang-pair__col' });
      var leftBtns = {};
      status.textContent = '先点左边的词，再点右边它的意思。已配对 0 / ' + PAIRS.length;

      left.forEach(function (i) {
        var b = h('button', {
          class: 'zy-btn m-juchang-pair__word zy-kai', type: 'button', 'aria-pressed': 'false',
          onclick: function () {
            if (b.disabled) return;
            if (chosen !== null) leftBtns[chosen].setAttribute('aria-pressed', 'false');
            chosen = i;
            b.setAttribute('aria-pressed', 'true');
          }
        }, PAIRS[i][0]);
        leftBtns[i] = b;
        leftCol.appendChild(b);
      });
      right.forEach(function (i) {
        var b = h('button', {
          class: 'zy-btn m-juchang-pair__mean', type: 'button',
          onclick: function () {
            if (b.disabled) return;
            if (chosen === null) { status.textContent = '先点左边的一个词哦。'; return; }
            var lb = leftBtns[chosen];
            if (chosen === i) {
              lb.classList.add('is-ok'); b.classList.add('is-ok');
              lb.disabled = true; b.disabled = true;
              lb.setAttribute('aria-pressed', 'false');
              chosen = null; done++;
              ZY.sfx('ok');
              status.textContent = '对了：' + PAIRS[i][0] + '——' + PAIRS[i][1] + '。已配对 ' + done + ' / ' + PAIRS.length;
              if (done === PAIRS.length) {
                status.textContent = '全部配对成功。说“令尊”“府上”是敬对方，说“家父”“寒舍”是谦虚自己。';
                ZY.seals.award('juchang-peidui', '知书达礼');
              }
            } else {
              ZY.sfx('bad');
              b.classList.add('is-bad');
              setTimeout(function () { b.classList.remove('is-bad'); }, 700);
              status.textContent = '“' + PAIRS[chosen][0] + '”不是这个意思，再想想：这个词是在说对方，还是说自己？';
            }
          }
        }, PAIRS[i][1]);
        rightCol.appendChild(b);
      });
      board.appendChild(leftCol);
      board.appendChild(rightCol);
    }
    reset();

    box.appendChild(h('h3', { class: 'zy-h3' }, '敬辞谦辞配对'));
    box.appendChild(h('p', { class: 'zy-p' }, '古装剧里，人们说话很讲礼貌：说别人家的人要“敬”，说自己家的人要“谦”。'));
    box.appendChild(board);
    box.appendChild(status);
    box.appendChild(h('div', { class: 'zy-row' }, h('button', { class: 'zy-btn zy-btn--ghost zy-btn--sm', type: 'button', onclick: reset }, '打乱重来')));
    return box;
  }

  /* ================= 3c. 这个字怎么读 ================= */
  var QUIZ = [
    { q: '词牌名“清平乐”的“乐”读什么？', opts: ['lè', 'yuè'], a: 1,
      why: '“清平乐”是填词用的曲调名，和音乐有关，所以读 yuè；“快乐”的“乐”才读 lè。' },
    { q: '“水浒”的“浒”读什么？', opts: ['xǔ', 'hǔ', 'hū'], a: 1,
      why: '“浒”读 hǔ，意思是水边。“水浒传”就是发生在水边的故事。' },
    { q: '五音“宫商角徵羽”里的“角”读什么？', opts: ['jiǎo', 'jué'], a: 1,
      why: '在五音里，“角”读 jué，和“主角”“角色”的“角”同音；“牛角”“三角形”的“角”读 jiǎo。' },
    { q: '五音“宫商角徵羽”里的“徵”读什么？', opts: ['zhēng', 'zhǐ'], a: 1,
      why: '在五音里，“徵”读 zhǐ，是古代音乐的五个音之一；读 zhēng 的“徵”现在已经简化成“征”了。' }
  ];

  function buildQuiz() {
    var score = 0, answered = 0;
    var total = h('p', { class: 'zy-muted', 'aria-live': 'polite' }, '答对 0 / ' + QUIZ.length);
    var list = h('ol', { class: 'm-juchang-quiz' });
    QUIZ.forEach(function (item) {
      var why = h('p', { class: 'zy-p m-juchang-quiz__why', 'aria-live': 'polite' });
      var btns = [];
      var row = h('div', { class: 'zy-row' });
      item.opts.forEach(function (o, k) {
        var b = h('button', {
          class: 'zy-chip zy-pinyin', type: 'button',
          onclick: function () {
            if (btns[0].disabled) return;
            btns.forEach(function (x) { x.disabled = true; });
            btns[item.a].classList.add('is-ok');
            if (k === item.a) { score++; ZY.sfx('ok'); why.textContent = '答对了。' + item.why; }
            else { b.classList.add('is-bad'); ZY.sfx('bad'); why.textContent = '应该读 ' + item.opts[item.a] + '。' + item.why; }
            answered++;
            total.textContent = '答对 ' + score + ' / ' + QUIZ.length + (answered === QUIZ.length ? '。这些字在剧名、诗词里常见，记住它们，下次就不会读错了。' : '');
          }
        }, o);
        btns.push(b);
        row.appendChild(b);
      });
      list.appendChild(h('li', { class: 'm-juchang-quiz__item' }, h('p', { class: 'zy-p' }, item.q), row, why));
    });
    return h('div', { class: 'zy-card m-juchang-play zy-stack' },
      h('h3', { class: 'zy-h3' }, '这个字怎么读'),
      h('p', { class: 'zy-p' }, '这些字在剧名和古诗词里常见，可很多人都会读错。'),
      list, total
    );
  }

  /* ================= 4. 文化节目单 ================= */
  function buildPrograms(list) {
    var sec = h('section', { class: 'zy-block zy-stack' },
      h('p', { class: 'zy-eyebrow' }, '文化节目单'),
      h('h2', { class: 'zy-h2' }, '看完剧，还可以看这些讲汉字的节目')
    );
    if (!list.length) { sec.appendChild(h('div', { class: 'zy-empty' }, '节目单还在整理中。')); return sec; }
    sec.appendChild(h('div', { class: 'zy-grid' }, list.map(function (p) {
      var year = clean(p.year), learn = clean(p.learn);
      return h('article', { class: 'zy-card m-juchang-prog' },
        h('h3', { class: 'zy-h3' }, txt(p.title)),
        year ? h('p', { class: 'zy-muted' }, year) : null,
        learn ? h('p', { class: 'zy-p' }, learn) : null
      );
    })));
    return sec;
  }

  /* ================= 5. 看剧找茬 ================= */
  function buildZhaocha() {
    var drama = h('input', { class: 'zy-input', id: 'juchang-zc-drama', type: 'text', maxlength: '40', placeholder: '例如：西游记' });
    var prob = h('textarea', { class: 'zy-textarea', id: 'juchang-zc-problem', rows: '3', maxlength: '300', placeholder: '例如：字幕把“景阳冈”写成了“景阳岗”' });
    var basis = h('textarea', { class: 'zy-textarea', id: 'juchang-zc-basis', rows: '3', maxlength: '300', placeholder: '例如：课本上写的是“冈”，我还查了字典' });
    function save() {
      var t = drama.value.trim(), p = prob.value.trim(), b = basis.value.trim();
      if (!p) { ZY.toast('先写下你发现的问题吧'); prob.focus(); return; }
      ZY.notes.add({
        kind: '找茬',
        title: '看剧找茬' + (t ? '：' + t : ''),
        body: '我发现的问题：' + p + (b ? '\n我的依据：' + b : ''),
        from: 'juchang'
      });
      ZY.toast('已收进笔记本');
      drama.value = ''; prob.value = ''; basis.value = '';
    }
    return h('section', { class: 'zy-block zy-stack' },
      h('p', { class: 'zy-eyebrow' }, '开放任务'),
      h('h2', { class: 'zy-h2' }, '看剧找茬'),
      h('p', { class: 'zy-lead' }, '古装剧也会出错：读错的字、写错的字、不合朝代的东西。发现了就记下来，再查查《新华字典》或问问老师。'),
      h('p', { class: 'zy-muted' }, '这里没有标准答案，重要的是你会去查、去想。'),
      h('div', { class: 'zy-card zy-stack m-juchang-form' },
        h('div', { class: 'zy-field' }, h('label', { for: 'juchang-zc-drama' }, '剧名'), drama),
        h('div', { class: 'zy-field' }, h('label', { for: 'juchang-zc-problem' }, '我发现的问题'), prob),
        h('div', { class: 'zy-field' }, h('label', { for: 'juchang-zc-basis' }, '我的依据'), basis),
        h('div', { class: 'zy-row' },
          h('button', { class: 'zy-btn zy-btn--primary', id: 'juchang-zc-save', type: 'button', onclick: save }, '收进笔记本'),
          h('button', { class: 'zy-btn zy-btn--ghost', type: 'button', onclick: function () { ZY.go('biji'); } }, '去笔记本看看')
        )
      )
    );
  }

  /* ================= 挂载 ================= */
  ZY.register({
    id: 'juchang',
    mount: function (el) {
      var data = (window.ZYDATA && window.ZYDATA.dramas) || {};
      if (Array.isArray(data)) data = { dramas: data }; // 容错：万一外壳直接挂的是剧目数组
      function ok(x) { return x && x.certain !== false && txt(x.title); }
      var dramas = Array.isArray(data.dramas) ? data.dramas.filter(ok) : [];
      var programs = Array.isArray(data.programs) ? data.programs.filter(ok) : [];

      el.appendChild(h('p', { class: 'zy-fine m-juchang-intro' }, '这里的电视剧只是拿来举例学字。有的剧更适合大一点的同学，看之前先问问爸爸妈妈。'));
      el.appendChild(buildDramas(dramas));
      el.appendChild(h('section', { class: 'zy-block zy-stack' },
        h('p', { class: 'zy-eyebrow' }, '小剧场'),
        h('h2', { class: 'zy-h2' }, '剧里的老规矩，来玩一玩'),
        h('div', { class: 'm-juchang-stage' }, buildClock(), buildPairing(), buildQuiz())
      ));
      el.appendChild(buildPrograms(programs));
      el.appendChild(buildZhaocha());
      startClock();
    },
    show: function () { startClock(); },
    hide: function () { stopClock(); }
  });
})();
