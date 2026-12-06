/* 《字游记》基础字卡：凡是有笔顺的字，都给出拼音、一个组词和字形结构的简短说明。
   数据：
     window.ZYDATA.gradeChars  小学十二册的课本写字表：这些字的拼音、组词、小提示以它为准
     window.ZYDATA.ziCards     写字表以外的常用字（data/zi-cards.js，拼音和组词是另外写的）
     window.ZYDATA.ziStruct    字形结构（data/zi-struct.js，整理自开源字典 Make Me a Hanzi，LGPL）
   用法：
     ZY.zika.info(字)   → { ch, py, word, note, tip, kind, simp, book, lines }，什么都没有时返回 null
     ZY.zika.lines(字)  → 字形结构的一两句话（数组，可能是空的）
     ZY.zika.node(字, { head: 要不要在卡片顶上再写一遍这个字和拼音 }) → 可以直接放进页面的一块字卡，没有内容时返回 null
   字形结构的句子是程序拼出来的，拼法和 tools/build_zika.py 里的 lines() 一模一样（改一边要改另一边）。 */
(function () {
  'use strict';
  var ZY = window.ZY, h = ZY.h;
  var NUM = ['一', '二', '三', '四', '五', '六'];
  var PRIMARY = ['p1a', 'p1b', 'p2a', 'p2b', 'p3a', 'p3b', 'p4a', 'p4b', 'p5a', 'p5b', 'p6a', 'p6b'];
  var POS = { lr: ['左边', '右边'], ud: ['上面', '下面'], lmr: ['左边', '中间', '右边'], umd: ['上面', '中间', '下面'], q: ['外面', '里面'], b: ['外面', '里面'] };
  var LAB = { lr: '左右结构', ud: '上下结构', lmr: '左中右结构', umd: '上中下结构', q: '全包围结构', b: '半包围结构', p: '品字形结构' };
  var gradeIdx = null;

  function D() { return window.ZYDATA || {}; }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function own(o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); }
  function first(v) { return v ? (Array.from(String(v))[0] || '') : ''; }
  /* 和年级字表里的写法保持一致：“第 2 课 落花生”“语文园地一” */
  function lessonName(l) { return (l && l.no && /^\d+$/.test(String(l.no)) ? '第 ' + l.no + ' 课 ' : (l && l.no ? l.no + ' ' : '')) + ((l && l.title) || ''); }

  /* 课本写字表：每个字第一次出现的那一处（一年级上册排在最前） */
  function gradeIndex() {
    if (gradeIdx) return gradeIdx;
    var idx = Object.create(null), g = D().gradeChars, books = (g && g.books) || {};
    PRIMARY.forEach(function (k) {
      var b = books[k];
      arr(b && b.units).forEach(function (u) {
        arr(u && u.lessons).forEach(function (l) {
          arr(l && l.chars).forEach(function (c) {
            if (!c || !c[0] || idx[c[0]]) return;
            idx[c[0]] = { py: c[1] || '', word: c[2] || '', tip: c[3] || '', g: b.grade, t: b.term, lesson: lessonName(l) };
          });
        });
      });
    });
    if (g && g.books) gradeIdx = idx;      // 数据还没到位时不记下来，下次再建
    return idx;
  }

  /* 字形结构：一两句话 */
  function lines(ch) {
    var T = D().ziStruct, r = T && own(T.d, ch) ? T.d[ch] : null;
    if (!r) return [];
    var code = r[0], parts = Array.from(String(r[2] || ''));
    var sem = r.length > 3 ? r[3] : -1, pho = r.length > 4 ? r[4] : -1, phoPy = r[5] || '', lvl = r[6] || 0;
    var names = T.names || {}, cats = T.cats || {}, show = T.show || {}, nameonly = arr(T.nameonly);
    if (code === 'p') return [LAB.p + '：由三个“' + parts[0] + '”组成。'];
    if (!POS[code]) return [];
    function key(i) { return parts[i] === '阝' ? (i === 0 ? '阝L' : '阝R') : parts[i]; }
    function ptxt(i) {
      var p = parts[i], nm = names[key(i)] || '';
      if (nameonly.indexOf(p) >= 0) return nm;
      return '“' + (show[p] || p) + '”' + (nm ? '（' + nm + '）' : '');
    }
    var l1 = (r[1] ? LAB[code] + '：' : '') + parts.map(function (p, i) { return POS[code][i] + ptxt(i); }).join('，') + '。';
    var cl = [];
    if (sem >= 0 && cats[key(sem)]) cl.push(cats[key(sem)]);
    if (pho >= 0) cl.push('“' + (show[parts[pho]] || parts[pho]) + '”（' + phoPy + '）提示读音' + (lvl === 3 ? '（韵母相同）' : ''));
    return cl.length ? [l1, cl.join('；') + '。'] : [l1];
  }

  function info(ch) {
    ch = first(ch);
    if (!ch) return null;
    var g = gradeIndex()[ch], cards = D().ziCards, c = cards && own(cards.d, ch) ? cards.d[ch] : null;
    var out = { ch: ch, py: '', word: '', note: '', tip: '', kind: '', simp: '', book: null, lines: lines(ch) };
    if (g) { out.py = g.py; out.word = g.word; out.tip = g.tip; out.book = { g: g.g, t: g.t, lesson: g.lesson }; }
    else if (c) { out.py = c[0] || ''; out.word = c[1] || ''; out.note = c[2] || ''; out.kind = c[3] || ''; out.simp = c[4] || ''; }
    else if (!out.lines.length) return null;
    return out;
  }

  function row(label, body, cls) {
    return h('div', { class: 'zy-zika__row' + (cls ? ' ' + cls : '') }, h('dt', { class: 'zy-zika__k' }, label), h('dd', { class: 'zy-zika__v' }, body));
  }

  function node(ch, opts) {
    opts = opts || {};
    var it = info(ch);
    if (!it) return null;
    ch = it.ch;
    var rows = [], fine = '';
    if (it.kind === 't' && it.simp) {
      rows.push(row('说明', [
        h('span', null, '“' + ch + '”是“' + it.simp + '”的繁体字，现在写作“' + it.simp + '”。'),
        h('button', { class: 'zy-btn zy-btn--sm', onclick: function () { ZY.go('bishun', { char: it.simp }); } }, '看简体字“' + it.simp + '”')
      ]));
    }
    if (it.word) rows.push(row('组词', [h('b', { class: 'zy-kai zy-zika__word' }, it.word), ZY.ui.speakBtn(it.word)]));
    if (it.note) rows.push(row('说明', it.note));
    if (it.lines.length) rows.push(row('字形', it.lines.map(function (s) { return h('span', { class: 'zy-zika__line' }, s); })));
    if (it.tip) rows.push(row('留心', it.tip));
    if (it.book) {
      rows.push(row('课本', [
        h('span', null, NUM[it.book.g - 1] + '年级' + (it.book.t === 'b' ? '下册' : '上册') + (it.book.lesson ? ' · ' + it.book.lesson : '') + '（要求会写的字）'),
        opts.nolink ? null : h('button', { class: 'zy-btn zy-btn--sm zy-btn--ghost', onclick: function () { ZY.go('keben', { tab: 'nianji', grade: it.book.g, term: it.book.t, char: ch }); } }, '到年级字表里看')
      ]));
    }
    if (!rows.length && !(opts.head && it.py)) return null;
    if (it.book) {
      if (it.lines.length) fine = '“字形”这一栏是程序根据开源字典整理的，没有请语文老师审校过；和课本、老师讲的不一样时，以课本和老师为准。';
    } else if (it.kind === 'p' || it.kind === 't') {
      fine = '这条说明是另外写的，没有请语文老师审校过，仅供参考。';
    } else {
      fine = '这张字卡是程序整理的：读音和组词对照过词典' + (it.lines.length ? '，字形说明取自开源字典' : '') + '，都没有请语文老师审校过。和课本、老师讲的不一样时，以课本和老师为准。';
    }
    return h('section', { class: 'zy-zika', 'aria-label': '“' + ch + '”的字卡' },
      opts.head ? h('div', { class: 'zy-zika__head' },
        h('span', { class: 'zy-kai zy-zika__zi' }, ch),
        it.py ? h('span', { class: 'zy-pinyin zy-zika__py' }, it.py) : null,
        it.kind === 'p' ? h('span', { class: 'zy-tag' }, '偏旁部件') : null) : null,
      rows.length ? h('dl', { class: 'zy-zika__list' }, rows) : null,
      fine ? h('p', { class: 'zy-fine zy-zika__fine' }, fine) : null);
  }

  ZY.zika = { info: info, lines: lines, node: node };
})();
