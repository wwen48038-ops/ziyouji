/* 课本同步（keben）：把网站内容和统编版语文教材对上 */
(function () {
  'use strict';
  var ZY = window.ZY, h = ZY.h;

  // —— 小工具：容错 ——
  function arr(x) { return Array.isArray(x) ? x : []; }
  function ok(item) { return !!item && item.certain !== false; }
  function str(x) { return (x === undefined || x === null) ? '' : String(x); }
  function isObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  function chipBtn(label, pressed, onclick) {
    return h('button', { type: 'button', class: 'zy-chip', 'aria-pressed': pressed ? 'true' : 'false', onclick: onclick }, label);
  }
  function setPressed(list, target) {
    list.forEach(function (b) { b.setAttribute('aria-pressed', b === target ? 'true' : 'false'); });
  }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }
  function sfx(name) { try { ZY.sfx(name); } catch (e) { /* 静默 */ } }

  // 资料里夹带的“核实说明”括注（如“（新增，原四下课文）”“（已由教案资料核实）”）不给孩子看
  var NOTE_RE = /[（(][^（）()]*(核实|新增|旧版|新版|表述|替换|待核|教案|资料|记忆|一般理解|为准|原[一二三四五六七八九]?[上下])[^（）()]*[）)]/g;
  function clean(s) { return str(s).replace(/【[^】]*】/g, '').replace(NOTE_RE, '').trim(); }
  // 文字或对象都能取出一段文字
  function textOf(x) {
    if (typeof x === 'string' || typeof x === 'number') return clean(x);
    if (isObj(x) && x.certain !== false) return clean(x.text || x.title || x.char || x.word || '');
    return '';
  }
  // 给篇名加书名号（已带书名号的不重复加）
  function titleMark(t) {
    t = clean(t);
    if (!t) return '';
    if (/^(语文园地|口语交际|习作|快乐读书吧|综合性学习)/.test(t)) return t; // 这些是栏目名，不是篇名，不加书名号
    return /《/.test(t) ? t : '《' + t + '》';
  }
  // “1 桂花雨”→“第1课《桂花雨》”；“11 古诗三首·示儿”→“第11课 古诗三首《示儿》”
  function lessonLabel(s) {
    s = clean(s);
    var m = /^(\d+)\*?\s*(.+)$/.exec(s);
    var name = m ? m[2] : s;
    var dot = name.indexOf('·');
    var t = dot > 0 ? name.slice(0, dot) + titleMark(name.slice(dot + 1)) : titleMark(name);
    return m ? '第' + m[1] + '课' + (dot > 0 ? ' ' : '') + t : t;
  }
  function lessonNo(s) { var m = /^\s*(\d+)/.exec(str(s)); return m ? parseInt(m[1], 10) : 0; }
  function bookOf(c) {
    var s = str(c.book);
    return s.indexOf('下') >= 0 ? '下' : (s.indexOf('上') >= 0 ? '上' : '');
  }

  var GRADE_ORDER = ['一上', '一下', '二上', '二下', '三上', '三下', '四上', '四下', '五上', '五下', '六上', '六下'];
  var CN_NUM = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
  function cnNum(n) {
    n = parseInt(n, 10);
    if (!(n > 0)) return '';
    if (n <= 10) return CN_NUM[n];
    if (n < 20) return '十' + CN_NUM[n - 10];
    return String(n);
  }
  function editionTag(data, book) {
    var ed = isObj(data.g5_edition) ? str(data.g5_edition[book]) : '';
    return ed ? h('span', { class: 'zy-tag m-keben__ed' }, ed) : null;
  }

  /* ========== 一、五年级 ========== */
  var PAGE_CHARS = 60; // “全部”模式下每次最多先放这么多字，其余点“再显示”

  function buildG5(data) {
    var root = h('div', { class: 'zy-stack zy-stack--lg' });
    var g5 = isObj(data.g5) ? data.g5 : {};
    var allChars = arr(data.g5_chars).filter(function (c) { return ok(c) && c.char; });
    var book = '上';
    var unitFilter = 0; // 0 = 全部

    var bookTitle = h('div', { class: 'zy-row m-keben__booktitle' });
    var unitsBox = h('div', { class: 'zy-grid' });
    var filterRow = h('div', { class: 'zy-row', role: 'group', 'aria-label': '按单元筛选' });
    var groupsBox = h('div', { class: 'zy-stack zy-stack--lg m-keben__groups' });
    var moreBox = h('div', { class: 'zy-row' });
    var cardBox = h('div', { class: 'm-keben__charcard', 'aria-live': 'polite' });
    var charsSection = h('section', { class: 'zy-stack' },
      h('h3', { class: 'zy-h3' }, '本册重点字'),
      h('p', { class: 'zy-muted' }, '按课文排好了。点一个字，看看它怎么读、怎么组词。'),
      filterRow, groupsBox, moreBox);

    var chips = [];
    ['上', '下'].forEach(function (b) {
      var c = chipBtn(b + '册', b === book, function () {
        if (book === b) return;
        book = b; unitFilter = 0; setPressed(chips, c); render(); sfx('page');
      });
      chips.push(c);
    });

    // 没写 unit 的字：按课文序号到单元目录里找
    function unitOf(c) {
      var u = parseInt(c.unit, 10);
      if (u > 0) return u;
      var n = lessonNo(c.lesson);
      if (!n) return 0;
      var units = arr(g5[book]);
      for (var i = 0; i < units.length; i++) {
        var ls = arr(units[i] && units[i].lessons);
        for (var k = 0; k < ls.length; k++) {
          if (lessonNo(ls[k]) === n) return parseInt(units[i].unit, 10) || 0;
        }
      }
      return 0;
    }

    function makeGroups() {
      var map = {}, groups = [];
      allChars.forEach(function (c, i) {
        if (bookOf(c) !== book) return;
        var u = unitOf(c);
        var key = u + '|' + clean(c.lesson);
        if (!map[key]) {
          map[key] = { unit: u, lesson: str(c.lesson), no: lessonNo(c.lesson), order: i, chars: [] };
          groups.push(map[key]);
        }
        map[key].chars.push(c);
      });
      groups.sort(function (a, b) {
        var ua = a.unit || 999, ub = b.unit || 999;
        return (ua - ub) || ((a.no || 999) - (b.no || 999)) || (a.order - b.order);
      });
      return groups;
    }

    var tiles = [];
    function closeCard() {
      clear(cardBox);
      if (cardBox.parentNode) cardBox.parentNode.removeChild(cardBox);
      tiles.forEach(function (x) { x.classList.remove('is-on'); });
    }
    function renderCard(c, groupEl) {
      clear(cardBox);
      var lesson = clean(c.lesson);
      var info = h('div', { class: 'zy-stack m-keben__charinfo' },
        c.pinyin ? h('p', { class: 'zy-pinyin m-keben__py' }, str(c.pinyin)) : null,
        lesson ? h('p', { class: 'zy-p' }, (/^语文园地/.test(lesson) ? '出自：' : '所在课文：') + lessonLabel(lesson)) : null,
        c.word ? h('p', { class: 'zy-p' }, '常用词：', h('span', { class: 'zy-kai m-keben__word' }, str(c.word))) : null,
        h('div', { class: 'zy-row' },
          ZY.ui.speakBtn(str(c.word || c.char)),
          ZY.ui.favBtn(c.char),
          h('button', { type: 'button', class: 'zy-btn zy-btn--primary', onclick: function () { ZY.go('bishun', { char: c.char }); } }, '去笔顺堂描红'),
          h('button', { type: 'button', class: 'zy-btn zy-btn--ghost', onclick: closeCard }, '收起'))
      );
      cardBox.appendChild(h('div', { class: 'zy-card m-keben__charcard-in' },
        h('div', { class: 'm-keben__tianwrap' }, ZY.ui.tian(c.char, { size: 160, animate: true })),
        info));
      // 字卡放在被点的那一课下面，字多时不用滚回顶部
      groupEl.appendChild(cardBox);
      try { cardBox.scrollIntoView({ block: 'nearest', behavior: ZY.reduced ? 'auto' : 'smooth' }); } catch (e) { /* 旧浏览器忽略 */ }
    }

    function groupEl(g, showUnitHead) {
      var grid = h('div', { class: 'zy-grid zy-grid--chars' });
      var sec = h('section', { class: 'zy-stack m-keben__group' },
        showUnitHead ? h('p', { class: 'zy-eyebrow' }, g.unit ? '第' + cnNum(g.unit) + '单元' : '其他') : null,
        h('h4', { class: 'm-keben__lesson-title' }, g.lesson ? lessonLabel(g.lesson) : '其他课文'),
        grid);
      g.chars.forEach(function (c) {
        var t = ZY.ui.charTile(c.char, {
          pinyin: c.pinyin,
          onclick: function () {
            tiles.forEach(function (x) { x.classList.toggle('is-on', x === t); });
            renderCard(c, sec); sfx('pluck');
          }
        });
        tiles.push(t);
        grid.appendChild(t);
      });
      return sec;
    }

    function renderGroups(groups) {
      closeCard();
      clear(groupsBox); clear(moreBox); tiles = [];
      var list = unitFilter ? groups.filter(function (g) { return g.unit === unitFilter; }) : groups;
      var pos = 0, lastUnit = -1;
      function next() {
        var count = 0;
        while (pos < list.length && (count < PAGE_CHARS || unitFilter)) {
          var g = list[pos++];
          groupsBox.appendChild(groupEl(g, !unitFilter && g.unit !== lastUnit));
          lastUnit = g.unit;
          count += g.chars.length;
        }
        clear(moreBox);
        if (pos < list.length) {
          moreBox.appendChild(h('button', { type: 'button', class: 'zy-btn', onclick: function () { next(); sfx('page'); } },
            '再显示一些（还有 ' + (list.length - pos) + ' 课）'));
        }
      }
      next();
    }

    function render() {
      // 册标题 + 版本
      clear(bookTitle);
      bookTitle.appendChild(h('h3', { class: 'zy-h3' }, '五年级' + book + '册'));
      var tag = editionTag(data, book);
      if (tag) bookTitle.appendChild(tag);

      // 单元卡片
      clear(unitsBox);
      var units = arr(g5[book]).filter(isObj);
      if (!units.length) {
        unitsBox.appendChild(h('p', { class: 'zy-empty' }, '这一册的单元目录还在整理中。'));
      }
      units.forEach(function (u) {
        // 目录未核实的单元：只占个位置，不显示未核实的主题和课文，免得单元号断档
        if (!ok(u)) {
          unitsBox.appendChild(h('article', { class: 'zy-card m-keben__unit' },
            h('p', { class: 'zy-eyebrow' }, u.unit ? '第' + cnNum(u.unit) + '单元' : '单元'),
            h('p', { class: 'zy-fine' }, '这个单元的目录还在核对，请看你手里的课本。')));
          return;
        }
        var lessons = arr(u.lessons).map(clean).filter(Boolean);
        var theme = clean(u.theme).split(/[｜|]/);
        unitsBox.appendChild(h('article', { class: 'zy-card m-keben__unit' },
          h('p', { class: 'zy-eyebrow' }, u.unit ? '第' + cnNum(u.unit) + '单元' : '单元'),
          theme[0] ? h('h4', { class: 'zy-h3' }, theme[0].trim()) : null,
          theme[1] ? h('p', { class: 'zy-fine' }, theme.slice(1).join('｜').trim()) : null,
          lessons.length ? h('ul', { class: 'm-keben__lessons' }, lessons.map(function (l) { return h('li', {}, l); })) : null
        ));
      });

      // 重点字：按单元/课文分组
      var groups = makeGroups();
      charsSection.hidden = !groups.length;
      clear(filterRow);
      var unitNums = [];
      groups.forEach(function (g) { if (unitNums.indexOf(g.unit) < 0) unitNums.push(g.unit); });
      var realUnits = unitNums.filter(function (n) { return n > 0; });
      if (realUnits.length > 1) {
        var fchips = [];
        [0].concat(realUnits).forEach(function (n) {
          var b = chipBtn(n ? '第' + cnNum(n) + '单元' : '全部', n === unitFilter, function () {
            unitFilter = n; setPressed(fchips, b); renderGroups(groups); sfx('pluck');
          });
          fchips.push(b);
          filterRow.appendChild(b);
        });
      }
      filterRow.hidden = realUnits.length <= 1;
      renderGroups(groups);
    }

    root.appendChild(h('section', { class: 'zy-stack' },
      h('h2', { class: 'zy-h2' }, '五年级语文'),
      h('div', { class: 'zy-row', role: 'group', 'aria-label': '选择册次' }, chips),
      h('p', { class: 'zy-muted m-keben__edline' }, editionLine(data)),
      h('div', { class: 'zy-row' },
        h('span', { class: 'zy-fine' }, '想看别的年级，或者做单元小测？'),
        h('button', { type: 'button', class: 'zy-btn zy-btn--sm', onclick: function () { openTab('nianji', { grade: 5, term: book === '下' ? 'b' : 'a' }); sfx('page'); } }, '打开年级字表')),
      bookTitle,
      unitsBox));
    root.appendChild(charsSection);
    root.appendChild(buildBand(data));
    render();
    return root;
  }

  // 给孩子看的版本说明
  function editionLine(data) {
    // 数据里有写给读者的版本说明，就直接用它
    if (data.edition_note) return clean(data.edition_note);
    var ed = isObj(data.g5_edition) ? data.g5_edition : null;
    var parts = [];
    if (ed && ed['上']) parts.push('上册按' + str(ed['上']) + '整理');
    if (ed && ed['下']) parts.push('下册按' + str(ed['下']) + '整理');
    return (parts.length ? parts.join('，') + '。' : '') + '各地课本可能略有不同，以你手里的课本为准。';
  }

  // 把 hanzi_unit 的两种结构统一成 [{name, activities, readings}]
  function boardsOf(unit) {
    if (!unit || typeof unit !== 'object') return [];
    var list = Array.isArray(unit) ? unit : (Array.isArray(unit.boards) ? unit.boards : null);
    if (list) {
      return list.filter(isObj).map(function (b) { return { name: str(b.name || b.title), activities: b.activities, readings: b.readings }; });
    }
    return Object.keys(unit).filter(function (k) { return k.charAt(0) !== '_' && isObj(unit[k]); })
      .map(function (k) { return { name: k, activities: unit[k].activities, readings: unit[k].readings }; });
  }

  // 通栏用 100vw 计算宽度，会把竖向滚动条也算进去，页面因此横向多出半个滚动条宽。
  // 这里量出滚动条宽度交给 CSS 变量 --m-keben-sb，让通栏刚好铺满可见区域。
  var bandEl = null, bandWatch = false;
  function fitBand() {
    if (!bandEl) return;
    var sb = 0;
    try { sb = Math.max(0, window.innerWidth - document.documentElement.clientWidth); } catch (e) { sb = 0; }
    bandEl.style.setProperty('--m-keben-sb', sb + 'px');
  }
  function watchBand() {
    if (bandWatch) return;
    bandWatch = true;
    window.addEventListener('resize', fitBand);
    // 内容变长、滚动条出现或消失时，页面可见宽度会变
    if (typeof window.ResizeObserver === 'function') {
      try { new window.ResizeObserver(fitBand).observe(document.documentElement); } catch (e) { /* 忽略 */ }
    }
  }

  // 通栏深色带：五下第三单元
  function buildBand(data) {
    var unit = data.hanzi_unit;
    var band = h('section', { class: 'zy-band m-keben__band' });
    bandEl = band; watchBand();
    var inner = h('div', { class: 'zy-stack zy-stack--lg m-keben__band-in' },
      h('p', { class: 'zy-eyebrow' }, '综合性学习'),
      h('div', { class: 'zy-row m-keben__booktitle' },
        h('h2', { class: 'zy-h2' }, h('span', { style: 'display:inline-block' }, '五年级下册第三单元 ·'), ' ', h('span', { style: 'display:inline-block' }, '遨游汉字王国')),
        editionTag(data, '下')));
    var cols = h('div', { class: 'zy-split' });
    boardsOf(unit).forEach(function (part) {
      var acts = arr(part.activities).map(textOf).filter(Boolean);
      var reads = arr(part.readings).filter(function (r) { return isObj(r) && r.certain !== false && clean(r.title); });
      if (!acts.length && !reads.length) return;
      cols.appendChild(h('div', { class: 'zy-card zy-card--night zy-stack' },
        part.name ? h('h3', { class: 'zy-h3' }, part.name) : null,
        acts.length ? h('div', {},
          h('p', { class: 'zy-eyebrow' }, '活动'),
          h('ul', { class: 'm-keben__list' }, acts.map(function (a) { return h('li', {}, a); }))) : null,
        reads.length ? h('div', {},
          h('p', { class: 'zy-eyebrow' }, '阅读材料'),
          h('ul', { class: 'm-keben__list' }, reads.map(function (r) {
            var gist = clean(r.gist);
            var exs = arr(r.examples).map(textOf).filter(Boolean);
            return h('li', {},
              h('strong', {}, clean(r.title)),
              gist ? h('span', { class: 'm-keben__gist' }, '：' + gist) : null,
              exs.length ? h('span', { class: 'm-keben__gist m-keben__ex' }, '例：' + exs.join('、')) : null);
          }))) : null
      ));
    });
    if (cols.childNodes.length) inner.appendChild(cols);
    var note = isObj(unit) ? clean(unit.new_edition_note) : '';
    if (note) inner.appendChild(h('p', { class: 'zy-fine' }, note));
    var links = [
      ['猜字谜、歇后语', 'youxi'],
      ['看字体演变', 'ziyuan'],
      ['写研究报告', 'yanxue'],
      ['练字', 'bishun'],
      ['看剧学字', 'juchang']
    ];
    inner.appendChild(h('div', { class: 'zy-stack' },
      h('h3', { class: 'zy-h3' }, '在本站怎么玩'),
      h('div', { class: 'zy-row' }, links.map(function (l) {
        return h('button', { type: 'button', class: 'zy-btn', onclick: function () { ZY.go(l[1]); } }, l[0]);
      }))));
    band.appendChild(inner);
    return band;
  }

  /* ========== 二、小学各年级 ========== */
  function routeFor(text) {
    if (/象形|会意|形声|字族/.test(text)) return { id: 'ziyuan', label: '去字源馆' };
    if (/笔画|笔顺|书写|写字|书法/.test(text)) return { id: 'bishun', label: '去笔顺堂' };
    if (/谜|歇后语|谐音/.test(text)) return { id: 'youxi', label: '去游戏园' };
    return null;
  }
  function buildPrimary(data) {
    var root = h('div', { class: 'zy-stack zy-stack--lg' },
      h('h2', { class: 'zy-h2' }, '从一年级走到六年级'),
      h('p', { class: 'zy-lead' }, '每个年级的课本里，都藏着学汉字的小台阶。'));
    var items = arr(data.primary_links).filter(function (x) { return ok(x) && (x.lesson || x.teaches); });
    if (!items.length) { root.appendChild(h('p', { class: 'zy-empty' }, '各年级的对照内容还在整理中。')); return root; }
    function idx(g) { var i = GRADE_ORDER.indexOf(str(g)); return i < 0 ? 99 : i; }
    items = items.map(function (x, i) { return { x: x, i: i }; })
      .sort(function (a, b) { return (idx(a.x.grade) - idx(b.x.grade)) || (a.i - b.i); })
      .map(function (o) { return o.x; });
    root.appendChild(h('ol', { class: 'm-keben__timeline' }, items.map(function (x) {
      var lesson = clean(x.lesson), teaches = clean(x.teaches);
      var r = routeFor(lesson + teaches);
      // 说明里第一个带引号的单字（如“明”“青”“贝”），跳到字源馆时直接打开它
      var qm = /“([\u4e00-\u9fff])”/.exec(teaches);
      // 没有带引号的字时（如“象形字：口、耳、目……”），取冒号后面第一个字源馆里有的字
      if (!qm && r && r.id === 'ziyuan') {
        var zyChars = (window.ZYDATA && window.ZYDATA.ziyuan && Array.isArray(window.ZYDATA.ziyuan.chars)) ? window.ZYDATA.ziyuan.chars : [];
        var tail = teaches.split(/[：:]/).slice(1).join('');
        for (var qi = 0; qi < tail.length && !qm; qi++) {
          for (var qk = 0; qk < zyChars.length; qk++) {
            if (zyChars[qk] && zyChars[qk].char === tail.charAt(qi)) { qm = [tail.charAt(qi), tail.charAt(qi)]; break; }
          }
        }
      }
      if (r && r.id === 'ziyuan' && qm) r.ch = qm[1];
      return h('li', { class: 'm-keben__tl-item' },
        h('span', { class: 'm-keben__tl-grade' }, str(x.grade) || '—'),
        h('div', { class: 'zy-card m-keben__tl-card' },
          lesson ? h('h3', { class: 'zy-h3' }, lesson) : null,
          teaches ? h('p', { class: 'zy-p' }, teaches) : null,
          r ? h('button', { type: 'button', class: 'zy-btn zy-btn--sm', onclick: function () { ZY.go(r.id, r.ch ? { char: r.ch } : undefined); } }, r.label) : null));
    })));
    root.appendChild(h('div', { class: 'zy-row' },
      h('span', { class: 'zy-fine' }, '想知道每个年级、每一册要会写哪些字？'),
      h('button', { type: 'button', class: 'zy-btn zy-btn--sm', onclick: function () { openTab('nianji'); sfx('page'); } }, '打开年级字表')));
    return root;
  }

  /* ========== 三、初中文言 ========== */
  function quoteNodes(quote, ch) {
    quote = str(quote); ch = str(ch);
    if (!ch || quote.indexOf(ch) < 0) return [quote];
    var parts = quote.split(ch), out = [];
    parts.forEach(function (p, i) {
      if (p) out.push(p);
      if (i < parts.length - 1) out.push(h('mark', { class: 'm-keben__em' }, ch));
    });
    return out;
  }
  function buildJunior(data) {
    var root = h('div', { class: 'zy-stack zy-stack--lg' },
      h('h2', { class: 'zy-h2' }, '到了初中再相见'),
      h('p', { class: 'zy-lead' }, '小学认的字，到了初中读文言文还会再遇见，只是意思常常不一样。'));
    var cards = [];
    arr(data.junior_links).filter(ok).forEach(function (art) {
      arr(art.examples).forEach(function (ex) {
        if (!isObj(ex) || ex.certain === false || !ex.quote) return;
        cards.push({ ex: ex, title: titleMark(art.title), book: str(art.book) });
      });
    });
    if (!cards.length) { root.appendChild(h('p', { class: 'zy-empty' }, '初中文言的对照内容还在整理中。')); return root; }

    var types = [];
    cards.forEach(function (c) { var t = str(c.ex.type); if (t && types.indexOf(t) < 0) types.push(t); });
    var grid = h('div', { class: 'zy-grid' });
    var filter = '';
    var chips = [];
    if (types.length > 1) {
      [''].concat(types).forEach(function (t) {
        var b = chipBtn(t || '全部', t === filter, function () { filter = t; setPressed(chips, b); render(); });
        chips.push(b);
      });
      root.appendChild(h('div', { class: 'zy-row', role: 'group', 'aria-label': '按类型筛选' }, chips));
    }
    root.appendChild(h('p', { class: 'zy-muted' }, '点一下卡片，翻过来看古义和今义。'));
    root.appendChild(grid);

    function makeCard(c) {
      var ex = c.ex;
      var src = c.title + (c.book ? (c.title ? ' · ' : '') + c.book : '');
      var front = h('span', { class: 'm-keben__face m-keben__front' },
        ex.char ? h('span', { class: 'm-keben__big zy-kai' }, str(ex.char)) : null,
        h('span', { class: 'm-keben__quote zy-kai' }, quoteNodes(ex.quote, ex.char)),
        src ? h('span', { class: 'zy-muted' }, src) : null,
        h('span', { class: 'zy-fine' }, '点我翻面'));
      var back = h('span', { class: 'm-keben__face m-keben__back', 'aria-hidden': 'true' },
        ex.kid ? h('span', { class: 'm-keben__kid' }, str(ex.kid)) : null,
        ex.char ? h('span', { class: 'm-keben__big zy-kai' }, str(ex.char)) : null,
        ex.ancient ? h('span', { class: 'm-keben__line' }, h('b', {}, '古义：'), str(ex.ancient)) : null,
        ex.modern ? h('span', { class: 'm-keben__line' }, h('b', {}, '今义：'), str(ex.modern)) : null,
        ex.type ? h('span', { class: 'zy-tag' }, str(ex.type)) : null,
        h('span', { class: 'zy-fine' }, '再点翻回去'));
      // 不用 aria-label，让读屏软件读出卡片正面/背面的真实内容
      var btn = h('button', { type: 'button', class: 'm-keben__flip', 'aria-pressed': 'false' },
        h('span', { class: 'm-keben__flip-in' }, front, back));
      btn.addEventListener('click', function () {
        var on = !btn.classList.contains('is-flipped');
        btn.classList.toggle('is-flipped', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        front.setAttribute('aria-hidden', on ? 'true' : 'false');
        back.setAttribute('aria-hidden', on ? 'false' : 'true');
        sfx('page');
      });
      var note = ZY.ui.noteBtn(function () {
        return {
          kind: '摘抄',
          title: (ex.char ? '“' + str(ex.char) + '”' : '') + (c.title ? ' · ' + c.title : ''),
          body: str(ex.quote) + (ex.kid ? '\n' + str(ex.kid) : '') + (ex.ancient ? '\n古义：' + str(ex.ancient) : '') + (ex.modern ? '\n今义：' + str(ex.modern) : '') + (ex.type ? '\n类型：' + str(ex.type) : ''),
          char: str(ex.char),
          from: 'keben'
        };
      }, '收进笔记本');
      return h('div', { class: 'm-keben__flipcard zy-stack' }, btn, h('div', { class: 'zy-row' }, note));
    }
    function render() {
      clear(grid);
      cards.forEach(function (c) { if (!filter || str(c.ex.type) === filter) grid.appendChild(makeCard(c)); });
    }
    render();
    return root;
  }

  /* ========== 四、识字阶梯 ========== */
  var STEPS = [
    { stage: '第一学段', grades: '1～2年级', know: 1600, text: '认识常用汉字 1600 个左右，其中 800 个左右会写', cheer: '你正站在第一级台阶上。每天认几个字，很快就能自己读故事书了。' },
    { stage: '第二学段', grades: '3～4年级', know: 2500, text: '累计认识常用汉字 2500 个左右，其中 1600 个左右会写', cheer: '第二级台阶，字越认越多，试着自己查字典、读整本书吧。' },
    { stage: '第三学段', grades: '5～6年级', know: 3000, text: '累计认识常用汉字 3000 个左右，其中 2500 个左右会写', cheer: '第三级台阶，快到小学的顶啦。把容易写错的字收进生字本，多练几遍。' },
    { stage: '第四学段', grades: '7～9年级', know: 3500, text: '累计认识常用汉字 3500 个左右', cheer: '最高一级台阶。读文言文时，老朋友会换上新衣服出现，留心它们的古义。' }
  ];
  function stageOf(grade) { return grade <= 2 ? 0 : grade <= 4 ? 1 : grade <= 6 ? 2 : 3; }

  var favBound = false, paintFavRef = null;
  function buildLadder(data) {
    var root = h('div', { class: 'zy-stack zy-stack--lg' },
      h('h2', { class: 'zy-h2' }, '识字阶梯'),
      h('p', { class: 'zy-lead' }, '《义务教育语文课程标准（2022年版）》对每个学段的识字量都有要求，一级一级往上走。'));
    var curr = arr(data.curriculum).filter(function (c) { return ok(c) && c.quote; });
    function quoteFor(i) {
      var s = STEPS[i].stage;
      for (var k = 0; k < curr.length; k++) { if (str(curr[k].stage).indexOf(s) >= 0) return str(curr[k].quote); }
      return '';
    }

    var stepEls = [];
    var ladder = h('div', { class: 'm-keben__ladder', role: 'list' }, STEPS.map(function (s, i) {
      var el = h('div', { class: 'm-keben__step', role: 'listitem', style: 'height:' + (40 + i * 20) + '%' },
        h('span', { class: 'm-keben__step-num' }, String(s.know)),
        h('span', { class: 'm-keben__step-label' }, s.stage),
        h('span', { class: 'm-keben__step-grade' }, s.grades));
      stepEls.push(el);
      return el;
    }));

    var detailEls = [];
    var details = h('ol', { class: 'm-keben__steplist' }, STEPS.map(function (s, i) {
      var q = quoteFor(i);
      var li = h('li', { class: 'm-keben__stepinfo' },
        h('p', { class: 'zy-p' }, h('strong', {}, s.stage + '（' + s.grades + '）'), '：' + s.text + '。'),
        q ? h('p', { class: 'zy-fine' }, '课标要求：' + q.replace(/^“|”$/g, '')) : null);
      detailEls.push(li);
      return li;
    }));

    // 小互动：选年级
    var grade = parseInt(ZY.store.get('keben.grade', 5), 10);
    if (!(grade >= 1 && grade <= 9)) grade = 5;
    var cheer = h('p', { class: 'zy-p m-keben__cheer', 'aria-live': 'polite' });
    var favLine = h('p', { class: 'zy-muted' });
    var gchips = [];
    for (var g = 1; g <= 9; g++) {
      (function (n) {
        var b = chipBtn(CN_NUM[n] + '年级', n === grade, function () {
          grade = n; setPressed(gchips, b); ZY.store.set('keben.grade', n); paint(); sfx('pluck');
        });
        gchips.push(b);
      })(g);
    }
    function paint() {
      var si = stageOf(grade);
      stepEls.forEach(function (el, i) { el.classList.toggle('is-on', i === si); el.classList.toggle('is-past', i < si); });
      detailEls.forEach(function (el, i) { el.classList.toggle('is-on', i === si); });
      cheer.textContent = CN_NUM[grade] + '年级 · ' + STEPS[si].cheer;
    }
    function paintFav() {
      var n = 0;
      try { n = arr(ZY.fav.list()).length; } catch (e) { n = 0; }
      favLine.textContent = n ? '你的生字本里已经有 ' + n + ' 个字了。' : '你的生字本还是空的，看到想记住的字就点“加入生字本”吧。';
    }
    paint(); paintFav();
    paintFavRef = paintFav;
    // 只绑一次；万一 mount 被调用两次，回调也只会刷新最新那一份
    if (!favBound && typeof ZY.on === 'function') {
      favBound = true;
      ZY.on('fav', function () { if (paintFavRef) paintFavRef(); });
    }

    root.appendChild(h('div', { class: 'zy-split m-keben__ladder-wrap' },
      ladder,
      h('div', { class: 'zy-card zy-stack' },
        h('h3', { class: 'zy-h3' }, '我在哪一级？'),
        h('div', { class: 'zy-row', role: 'group', 'aria-label': '选择你的年级' }, gchips),
        cheer, favLine)));
    root.appendChild(details);
    root.appendChild(h('p', { class: 'zy-fine' }, '数字均为“左右”，出自《义务教育语文课程标准（2022年版）》。'));
    return root;
  }

  /* ========== 挂载 ========== */
  var tabsEl = null;
  var panels = {};
  function select(id) {
    if (!panels[id]) return;
    Object.keys(panels).forEach(function (k) { panels[k].hidden = k !== id; });
    ZY.store.set('keben.tab', id); // 记住停在哪个页签，刷新以后还回到这里
  }
  // 打开某个页签；去“年级字表”时可以带上 { grade: 3, term: 'a', char: '字' }
  function openTab(id, params) {
    if (!id || !panels[id]) return;
    select(id);
    if (tabsEl && tabsEl.select) tabsEl.select(id, true);
    if (id === 'nianji' && ZY.nianji) { try { ZY.nianji.show(params || {}); } catch (e) { /* 静默 */ } }
  }
  ZY.register({
    id: 'keben',
    mount: function (el, params) {
      clear(el); panels = {};
      var data = (window.ZYDATA && isObj(window.ZYDATA.textbook)) ? window.ZYDATA.textbook : {};
      var defs = [
        { id: 'g5', label: '五年级' },
        { id: 'nianji', label: '年级字表' },
        { id: 'primary', label: '小学各年级' },
        { id: 'junior', label: '初中文言' },
        { id: 'ladder', label: '识字阶梯' }
      ];
      var builders = {
        g5: function () { return buildG5(data); },
        nianji: function () {
          // 一到九年级字表：由 mod-nianji.js 画在这个容器里
          var box = h('div', { class: 'm-nianji zy-stack zy-stack--lg' });
          ZY.nianji.mount(box);
          return box;
        },
        primary: function () { return buildPrimary(data); },
        junior: function () { return buildJunior(data); },
        ladder: function () { return buildLadder(data); }
      };
      var body = h('div', { class: 'm-keben__body' + (ZY.reduced ? ' m-keben--reduced' : '') });
      defs.forEach(function (d) {
        var p;
        try { p = builders[d.id](); } catch (e) { p = h('p', { class: 'zy-empty' }, '这一栏暂时打不开，请稍后再试。'); }
        panels[d.id] = h('div', { class: 'm-keben__panel' }, p);
        panels[d.id].hidden = d.id !== 'g5';
        body.appendChild(panels[d.id]);
      });
      tabsEl = ZY.ui.tabs(defs, select, 'g5');
      el.appendChild(h('div', { class: 'zy-stack zy-stack--lg' }, tabsEl, body));
      openTab((params && params.tab) || ZY.store.get('keben.tab', ''), params); // 没指定页签时，回到上次停的那个
      fitBand();
    },
    show: function (params) {
      fitBand();
      openTab(params && params.tab, params);
    },
    hide: function () { try { if (ZY.nianji) ZY.nianji.hide(); } catch (e) { /* 静默 */ } }
  });
})();
