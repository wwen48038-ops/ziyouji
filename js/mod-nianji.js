/* 《字游记》年级字表：一到九年级，按册、按单元看课本要求会写的字。
   它不是单独的一站，而是“课本同步”里的一个页签：由 mod-keben.js 调用 ZY.nianji.mount(容器)。
   数据：window.ZYDATA.gradeChars（data/grade-chars.js，由 tools/build_data.py 生成）。
   小学：课文目录、写字表对照国家中小学智慧教育平台的电子课本整理；
   初中：文言例句、易错字词在同一平台的电子课本里核对过。
   课本的整张词语表、课下注释的原文不放进网站；拼音、组词、提示和白话解释是另外写的。 */
(function () {
  'use strict';
  var ZY = window.ZY, h = ZY.h;
  var NUM = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];
  var PRIMARY = ['p1a', 'p1b', 'p2a', 'p2b', 'p3a', 'p3b', 'p4a', 'p4b', 'p5a', 'p5b', 'p6a', 'p6b'];
  var root = null, els = {}, sel = { g: 0, t: 'a', u: 0 }, quiz = null, opener = null;

  function data() { var d = window.ZYDATA && window.ZYDATA.gradeChars; return (d && d.books) ? d : { books: {} }; }
  function key(g, t) { return (g <= 6 ? 'p' : 'j') + g + t; }
  function book(g, t) { return data().books[key(g, t)] || null; }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function clear(el) { while (el && el.firstChild) el.removeChild(el.firstChild); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function bookName(g, t) { return NUM[g - 1] + '年级' + (t === 'a' ? '上册' : '下册'); }
  function lessonName(l) { return (l && l.no && /^\d+$/.test(String(l.no)) ? '第 ' + l.no + ' 课 ' : (l && l.no ? l.no + ' ' : '')) + ((l && l.title) || ''); }
  function unitChars(u) { var out = []; arr(u && u.lessons).forEach(function (l) { arr(l.chars).forEach(function (c) { out.push({ c: c[0], p: c[1] || '', w: c[2] || '', t: c[3] || '', lesson: lessonName(l) }); }); }); return out; }
  function bookCount(b) { var n = 0; arr(b && b.units).forEach(function (u) { n += unitChars(u).length; }); return n; }
  function hasBook(g, t) { var b = book(g, t); return !!(b && (arr(b.units).length || arr(b.classical).length || arr(b.words).length)); }
  function unitLabel(u, i) { return (u && u.label) || ('第' + (NUM[((u && u.unit) || i + 1) - 1] || ((u && u.unit) || i + 1)) + '单元'); }
  /* 书名号：篇名里自带书名号的（如“阿长与《山海经》”），外面套一层时里面改成单书名号 */
  function shu(t) { t = String(t || ''); return '《' + t.replace(/《/g, '〈').replace(/》/g, '〉') + '》'; }
  function lessonLabel(s) {
    s = String(s || '');
    var m = /^(\d+)\s+(.+)$/.exec(s);
    return m ? '第 ' + m[1] + ' 课' + shu(m[2]) : (s ? shu(s) : '');
  }

  function pickDefault() {
    var saved = ZY.store.get('nianji.sel', null);
    if (saved && saved.g >= 1 && saved.g <= 9 && (saved.t === 'a' || saved.t === 'b') && hasBook(saved.g, saved.t)) { sel.g = saved.g; sel.t = saved.t; sel.u = saved.u || 0; return; }
    var order = [5, 3, 4, 6, 2, 1, 7, 8, 9];
    for (var i = 0; i < order.length; i++) for (var k = 0; k < 2; k++) {
      var t = k ? 'b' : 'a';
      if (hasBook(order[i], t)) { sel.g = order[i]; sel.t = t; sel.u = 0; return; }
    }
    sel.g = 5; sel.t = 'a'; sel.u = 0;
  }
  function save() { ZY.store.set('nianji.sel', { g: sel.g, t: sel.t, u: sel.u }); }

  /* ---------- 顶部：选年级、选册 ---------- */
  function renderPickers() {
    clear(els.grades); clear(els.terms);
    for (var g = 1; g <= 9; g++) (function (g) {
      var has = hasBook(g, 'a') || hasBook(g, 'b');
      els.grades.appendChild(h('button', {
        type: 'button', class: 'zy-chip' + (has ? '' : ' m-nianji__dim'), 'aria-pressed': sel.g === g ? 'true' : 'false',
        onclick: function () { sel.g = g; if (!hasBook(g, sel.t) && hasBook(g, sel.t === 'a' ? 'b' : 'a')) sel.t = sel.t === 'a' ? 'b' : 'a'; sel.u = 0; quiz = null; save(); ZY.sfx('page'); showChar(null); render(); }
      }, NUM[g - 1] + '年级'));
    })(g);
    [['a', '上册'], ['b', '下册']].forEach(function (p) {
      els.terms.appendChild(h('button', {
        type: 'button', class: 'zy-chip' + (hasBook(sel.g, p[0]) ? '' : ' m-nianji__dim'), 'aria-pressed': sel.t === p[0] ? 'true' : 'false',
        onclick: function () { sel.t = p[0]; sel.u = 0; quiz = null; save(); ZY.sfx('page'); showChar(null); render(); }
      }, p[1]));
    });
  }

  /* ---------- 查一个字在哪一册 ---------- */
  function findAll(ch) {
    var out = [], bs = data().books;
    PRIMARY.forEach(function (k) {
      var b = bs[k];
      arr(b && b.units).forEach(function (u, i) {
        unitChars(u).forEach(function (c) { if (c.c === ch) out.push({ g: b.grade, t: b.term, u: i, c: c }); });
      });
    });
    return out;
  }
  function firstHan(v) {
    return Array.from(String(v || '').replace(/\s+/g, '')).filter(function (x) { return /[㐀-鿿]/.test(x); })[0] || '';
  }
  function jump(hit) { sel.g = hit.g; sel.t = hit.t; sel.u = hit.u; quiz = null; save(); render(); showChar(hit.c); }
  function doFind() {
    var ch = firstHan(els.findInput.value);
    clear(els.findOut);
    if (!ch) { els.findOut.appendChild(h('span', { class: 'zy-muted' }, '先输入一个汉字。')); return; }
    var hits = findAll(ch);
    if (!hits.length) {
      els.findOut.appendChild(h('span', { class: 'zy-muted' }, '小学十二册的写字表里没有“' + ch + '”。它可能只要求会认，或者是初中才学的字。'));
      els.findOut.appendChild(h('button', { type: 'button', class: 'zy-btn zy-btn--sm', onclick: function () { ZY.go('bishun', { char: ch }); } }, '去笔顺堂看看这个字'));
      // 写字表里没有的字，也给一张基础字卡（拼音、组词、字形）
      var zk = ZY.zika ? ZY.zika.node(ch, { head: true }) : null;
      if (zk) els.findOut.appendChild(zk);
      return;
    }
    els.findOut.appendChild(h('span', { class: 'zy-muted' }, '“' + ch + '”要求会写，在：'));
    hits.forEach(function (hit) {
      els.findOut.appendChild(h('button', { type: 'button', class: 'zy-chip', onclick: function () { ZY.sfx('page'); jump(hit); } }, bookName(hit.g, hit.t) + ' · ' + hit.c.lesson));
    });
    if (hits.length > 1) els.findOut.appendChild(h('span', { class: 'zy-fine' }, '（这个字在不止一册的写字表里出现，多半是因为课本正在换新版。）'));
    if (hits.length === 1) jump(hits[0]);
  }

  /* ---------- 字卡 ---------- */
  /* from：点的是哪个字块。字卡排在字表上面，用键盘往下按 Tab 走不到它，所以打开后把焦点放到字卡上；“收起”时再放回那个字块 */
  function showChar(c, from) {
    clear(els.card);
    if (!c) { els.card.hidden = true; opener = null; return; }
    els.card.hidden = false;
    opener = from || null;
    var say = c.w || c.c;
    var zx = ZY.zika ? ZY.zika.lines(c.c) : [];
    els.card.appendChild(h('div', { class: 'zy-card m-nianji__card' },
      h('div', { class: 'm-nianji__tian' }, ZY.ui.tian(c.c, { size: 168, animate: true })),
      h('div', { class: 'zy-stack m-nianji__info' },
        h('div', { class: 'zy-row' },
          h('span', { class: 'zy-kai m-nianji__big' }, c.c),
          c.p ? h('span', { class: 'zy-pinyin' }, c.p) : null,
          h('span', { class: 'zy-tag' }, '点田字格看笔顺')),
        c.w ? h('p', { class: 'zy-p' }, '组词：', h('b', { class: 'zy-kai' }, c.w)) : null,
        c.lesson ? h('p', { class: 'zy-muted' }, '出自：' + c.lesson) : null,
        zx.length ? h('p', { class: 'zy-muted m-nianji__zixing' }, '字形：' + zx.join(''), h('span', { class: 'zy-fine' }, '（程序整理，未经老师审校）')) : null,
        c.t ? h('p', { class: 'm-nianji__tip' }, h('span', { class: 'zy-seal' }, '留心'), ' ' + c.t) : null,
        h('div', { class: 'zy-row' },
          ZY.ui.speakBtn(say), ZY.ui.favBtn(c.c),
          h('button', { type: 'button', class: 'zy-btn zy-btn--sm zy-btn--primary', onclick: function () { ZY.go('bishun', { char: c.c }); } }, '去笔顺堂描红'),
          h('button', { type: 'button', class: 'zy-btn zy-btn--sm zy-btn--ghost', onclick: function () {
            var fk = focusKey(), back = opener;
            showChar(null);
            if (back && root && root.contains(back)) { try { back.focus({ preventScroll: true }); } catch (e) {} } else refocus(fk);
          } }, '收起')))));
    if (from) { try { els.card.focus({ preventScroll: true }); } catch (e) {} }
    try { els.card.scrollIntoView({ block: 'nearest', behavior: ZY.reduced ? 'auto' : 'smooth' }); } catch (e) {}
  }

  function addAll(list, label) {
    var n = 0;
    list.forEach(function (c) { if (!ZY.fav.has(c.c)) { ZY.fav.toggle(c.c); n++; } });
    ZY.toast(n ? '已把' + label + '的 ' + n + ' 个字加入生字本' : label + '的字都已经在生字本里了');
  }

  /* ---------- 小学：单元和课文 ---------- */
  function renderPrimary(b) {
    var units = arr(b.units);
    if (sel.u >= units.length) sel.u = 0;
    var u = units[sel.u];
    var chips = h('div', { class: 'zy-row m-nianji__units', role: 'group', 'aria-label': '选单元' }, units.map(function (x, i) {
      return h('button', { type: 'button', class: 'zy-chip', 'aria-pressed': i === sel.u ? 'true' : 'false', title: x.theme || '', onclick: function () { sel.u = i; quiz = null; save(); showChar(null); render(); } }, unitLabel(x, i));
    }));
    els.body.appendChild(chips);
    if (!u) { els.body.appendChild(h('div', { class: 'zy-empty' }, '这一册的单元还在整理。')); return; }

    var all = unitChars(u);
    els.body.appendChild(h('div', { class: 'zy-row m-nianji__unithead' },
      h('h3', { class: 'zy-h3' }, unitLabel(u, sel.u) + (u.theme ? ' · ' + u.theme : '')),
      h('span', { class: 'zy-muted' }, all.length ? '要会写 ' + all.length + ' 个字' : '没有要求会写的字'),
      all.length >= 4 ? h('button', { type: 'button', class: 'zy-btn zy-btn--sm zy-btn--primary', onclick: function () { startQuiz(all); } }, '单元小测') : null,
      all.length ? h('button', { type: 'button', class: 'zy-btn zy-btn--sm', onclick: function () { addAll(all, '本单元'); } }, '全部加入生字本') : null));

    if (!all.length) {
      var kinds = arr(u.lessons).map(function (l) { return l.type; });
      els.body.appendChild(h('p', { class: 'zy-muted' }, kinds.indexOf('汉语拼音') >= 0 ? '这个单元学汉语拼音，课本没有安排要会写的字。' : '课本的写字表里，这个单元没有安排要会写的字。'));
    }
    arr(u.lessons).forEach(function (l) {
      var cs = arr(l.chars);
      var isGarden = l.type === '语文园地';
      var head = h('div', { class: 'zy-row m-nianji__lhead' },
        l.no ? h('span', { class: 'zy-tag' }, String(l.no)) : null,
        h('h4', { class: 'm-nianji__ltitle' }, l.title || ''),
        l.type && l.type !== '精读' && !isGarden ? h('span', { class: 'zy-tag' }, l.type) : null);
      var box = h('div', { class: 'm-nianji__lesson' }, head);
      if (cs.length) {
        box.appendChild(h('div', { class: 'zy-grid zy-grid--chars' }, cs.map(function (c) {
          var o = { c: c[0], p: c[1] || '', w: c[2] || '', t: c[3] || '', lesson: lessonName(l) };
          return ZY.ui.charTile(o.c, { pinyin: o.p, onclick: function (ev) { ZY.sfx('pluck'); showChar(o, ev && ev.currentTarget); } });
        })));
      } else if (all.length) {
        box.appendChild(h('p', { class: 'zy-fine' }, l.type === '略读' ? '略读课文，没有要求会写的字。' : '这一课没有要求会写的字。'));
      }
      els.body.appendChild(box);
    });

    var ex = arr(u.extras);
    if (ex.length) {
      els.body.appendChild(h('p', { class: 'zy-row m-nianji__extras' }, h('span', { class: 'zy-fine' }, '这个单元还有：'), ex.map(function (x) { return h('span', { class: 'zy-tag' }, x); })));
    }
  }

  /* ---------- 单元小测：看拼音和词语，想汉字 ---------- */
  function startQuiz(all) {
    /* 没有组词的字（如“哦”）不进小测：题面只剩拼音和一个空格，同音字都说得通 */
    var pool = shuffle(all.filter(function (c) { return c.p && c.w; })).slice(0, 10);
    if (pool.length < 2) { ZY.toast('这个单元的字太少，直接点字看笔顺吧'); return; }
    quiz = { list: pool, i: 0, right: 0, miss: [], shown: false };
    render();
    try { els.body.scrollIntoView({ block: 'start', behavior: ZY.reduced ? 'auto' : 'smooth' }); } catch (e) {}
  }
  function blanked(c) {
    var w = c.w || '';
    var i = w.indexOf(c.c);
    if (i < 0) return [h('span', { class: 'm-nianji__blank' }, '（　）')];
    /* 组词里这个字出现两次（如“妈妈”“星星”）时每处都挖空，免得另一处直接露出答案 */
    return w.split(c.c).reduce(function (out, part, k) { if (k) out.push(h('span', { class: 'm-nianji__blank' }, '（　）')); if (part) out.push(part); return out; }, []);
  }
  function renderQuiz() {
    var q = quiz, box = h('div', { class: 'zy-card m-nianji__quiz' });
    els.body.appendChild(box);
    if (q.i >= q.list.length) {
      var miss = q.miss;
      box.appendChild(h('p', { class: 'zy-eyebrow' }, '小测完成'));
      box.appendChild(h('p', { class: 'zy-h3' }, q.list.length + ' 个字，写对 ' + q.right + ' 个'));
      if (miss.length) {
        box.appendChild(h('p', { class: 'zy-p' }, '还不熟的字：', h('span', { class: 'zy-kai m-nianji__miss' }, miss.map(function (c) { return c.c; }).join('　'))));
        box.appendChild(h('div', { class: 'zy-row' },
          h('button', { type: 'button', class: 'zy-btn zy-btn--primary', onclick: function () { addAll(miss, '还不熟'); } }, '把这 ' + miss.length + ' 个字加入生字本'),
          h('button', { type: 'button', class: 'zy-btn', onclick: function () { quiz = null; render(); } }, '回到字表')));
      } else {
        box.appendChild(h('p', { class: 'zy-p' }, '全部写对，这个单元的字你都拿下了。'));
        box.appendChild(h('div', { class: 'zy-row' }, h('button', { type: 'button', class: 'zy-btn zy-btn--primary', onclick: function () { quiz = null; render(); } }, '回到字表')));
      }
      ZY.sfx(miss.length ? 'page' : 'ok');
      return;
    }
    var c = q.list[q.i];
    box.appendChild(h('div', { class: 'zy-row m-nianji__qtop' },
      h('p', { class: 'zy-eyebrow' }, '单元小测 · 第 ' + (q.i + 1) + ' / ' + q.list.length + ' 个'),
      h('button', { type: 'button', class: 'zy-btn zy-btn--sm zy-btn--ghost', onclick: function () { quiz = null; render(); } }, '不测了')));
    box.appendChild(h('div', { class: 'zy-progress' }, h('i', { style: 'width:' + Math.round(q.i / q.list.length * 100) + '%' })));
    box.appendChild(h('p', { class: 'm-nianji__qpy' }, c.p));
    box.appendChild(h('p', { class: 'zy-kai m-nianji__qword' }, blanked(c)));
    if (!q.shown) {
      box.appendChild(h('p', { class: 'zy-muted' }, '先在本子上写一写，或者用手指在桌上写，再看答案。'));
      box.appendChild(h('div', { class: 'zy-row' },
        ZY.ui.speakBtn(c.w || c.c),
        h('button', { type: 'button', class: 'zy-btn zy-btn--primary', onclick: function () { q.shown = true; render(); } }, '写好了，看答案')));
    } else {
      box.appendChild(h('div', { class: 'm-nianji__qans' }, ZY.ui.tian(c.c, { size: 150, animate: true })));
      if (c.t) box.appendChild(h('p', { class: 'm-nianji__tip' }, h('span', { class: 'zy-seal' }, '留心'), ' ' + c.t));
      box.appendChild(h('div', { class: 'zy-row' },
        h('button', { type: 'button', class: 'zy-btn zy-btn--primary', onclick: function () { q.right++; q.i++; q.shown = false; ZY.sfx('ok'); render(); } }, '我写对了'),
        h('button', { type: 'button', class: 'zy-btn', onclick: function () { q.miss.push(c); q.i++; q.shown = false; ZY.sfx('bad'); render(); } }, '还不会')));
    }
  }

  /* ---------- 初中：文言字卡、易错字词 ---------- */
  function hl(quote, word) {
    quote = String(quote || ''); word = String(word || '');
    var i = word ? quote.indexOf(word) : -1;
    if (i < 0) return [quote];
    return [quote.slice(0, i), h('mark', { class: 'm-nianji__hl' }, word), quote.slice(i + word.length)];
  }
  function textTitle(t) { var s = String((t && t.title) || ''); return s.indexOf('《') === 0 ? s : shu(s); }
  function renderJunior(b) {
    var cl = arr(b.classical), ws = arr(b.words), rel = arr(b.related), inb = arr(b.inbook);
    els.body.appendChild(h('p', { class: 'zy-p' }, '小学认的字，到初中读文言文还会再遇见，只是意思常常不一样。先看原句猜一猜，再点卡片翻过来。'));
    if (cl.length) {
      els.body.appendChild(h('h3', { class: 'zy-h3' }, '文言里的字'));
      cl.forEach(function (t) {
        var exs = arr(t.examples);
        if (!exs.length) return;
        var name = textTitle(t);
        els.body.appendChild(h('div', { class: 'm-nianji__text' },
          h('div', { class: 'zy-row' },
            t.no ? h('span', { class: 'zy-tag' }, '第 ' + t.no + ' 课') : null,
            h('h4', { class: 'm-nianji__ltitle' }, name),
            t.group ? h('span', { class: 'zy-muted' }, t.group) : null,
            t.author ? h('span', { class: 'zy-muted' }, t.author) : null),
          h('div', { class: 'zy-grid' }, exs.map(function (e) {
            var back = h('div', { class: 'm-nianji__back', hidden: true },
              h('p', null, h('b', null, '句中的意思：'), e.a || ''),
              e.m ? h('p', null, h('b', null, '现在常用的意思：'), e.m) : null);
            var btn = h('button', { type: 'button', class: 'zy-card zy-card--lift m-nianji__ex', 'aria-expanded': 'false', onclick: function () {
              var open = back.hidden; back.hidden = !open; btn.setAttribute('aria-expanded', open ? 'true' : 'false'); if (open) ZY.sfx('page');
            } },
              h('span', { class: 'zy-row' }, h('span', { class: 'zy-kai m-nianji__exzi' }, e.c || ''), e.t ? h('span', { class: 'zy-tag' }, e.t) : null),
              h('span', { class: 'zy-kai m-nianji__quote' }, hl(e.q, e.c)),
              back,
              h('span', { class: 'zy-fine' }, '点一下，看意思'));
            return h('div', { class: 'zy-stack m-nianji__excell' }, btn,
              ZY.ui.noteBtn(function () { return { kind: '摘抄', title: name + '里的“' + (e.c || '') + '”', body: (e.q || '') + '\n句中的意思：' + (e.a || '') + (e.m ? '\n现在常用的意思：' + e.m : ''), char: String(e.c || '').length === 1 ? e.c : '', from: 'keben' }; }));
          }))));
      });
    }
    if (ws.length) {
      els.body.appendChild(h('h3', { class: 'zy-h3' }, '课文里容易写错、读错的词'));
      els.body.appendChild(h('div', { class: 'zy-grid zy-grid--sm' }, ws.map(function (w) {
        return h('div', { class: 'zy-card m-nianji__word' },
          h('p', { class: 'zy-kai m-nianji__wzi' }, w.w || ''),
          w.p ? h('p', { class: 'zy-pinyin' }, w.p) : null,
          w.t ? h('p', { class: 'zy-muted' }, w.t) : null,
          w.l ? h('p', { class: 'zy-fine' }, lessonLabel(w.l)) : null);
      })));
    }
    if (inb.length) {
      els.body.appendChild(h('div', { class: 'm-nianji__points' },
        h('p', { class: 'zy-eyebrow' }, '这一册的文言文和古诗词课（按课本目录）'),
        h('ul', { class: 'zy-p' }, inb.map(function (x) { return h('li', null, (x.no ? '第 ' + x.no + ' 课　' : '') + (x.title || '')); }))));
    }
    if (rel.length) {
      els.body.appendChild(h('div', { class: 'zy-card m-nianji__points' },
        h('p', { class: 'zy-eyebrow' }, '这一册里和语言文字有关的活动'),
        h('ul', { class: 'zy-p' }, rel.map(function (r) { return h('li', null, h('b', null, r.item || ''), r.teaches ? '：' + r.teaches : ''); }))));
    }
    if (!cl.length && !ws.length && !rel.length) els.body.appendChild(h('div', { class: 'zy-empty' }, '这一册还在整理。'));
  }

  /* ---------- 总渲染 ---------- */
  /* render() 会整块重画，用键盘（或鼠标）点的那个按钮被换掉后焦点会掉到页面最上面：重画后把焦点放回同一组里同名的按钮 */
  function focusKey() {
    var a = document.activeElement;
    if (!root || !a || a === els.findInput || !root.contains(a)) return null;
    var g = a.closest && a.closest('[role="group"]');
    return { g: g ? g.getAttribute('aria-label') : '', t: a.textContent };
  }
  function refocus(k) {
    if (!k || !root || (document.activeElement && document.activeElement !== document.body && root.contains(document.activeElement))) return;
    var el = k.g ? [].filter.call(root.querySelectorAll('[role="group"][aria-label="' + k.g + '"] button'), function (b) { return b.textContent === k.t; })[0] : null;
    el = el || root.querySelector('.m-nianji__quiz .zy-btn--primary') || root.querySelector('.m-nianji__units [aria-pressed="true"]') || root.querySelector('[aria-label="选年级"] [aria-pressed="true"]');
    if (el) { try { el.focus({ preventScroll: true }); } catch (e) {} }
  }
  function render() { var fk = focusKey(); draw(); refocus(fk); }
  function draw() {
    if (!root) return;
    renderPickers();
    clear(els.head); clear(els.body);
    var b = book(sel.g, sel.t);
    var name = bookName(sel.g, sel.t);
    if (!b || !hasBook(sel.g, sel.t)) {
      els.card.hidden = true;
      els.body.appendChild(h('div', { class: 'zy-empty' }, name + '的字表还在整理，先看看别的年级吧。'));
      return;
    }
    var n = sel.g <= 6 ? (b.total || bookCount(b)) : 0;
    els.head.appendChild(h('div', { class: 'zy-row m-nianji__bookhead' },
      h('span', { class: 'zy-brush m-nianji__bookname' }, name),
      b.edition ? h('span', { class: 'zy-tag' }, b.edition) : null,
      b.source === 'official' ? h('span', { class: 'zy-tag m-nianji__okk' }, '已对照官方电子课本') : null,
      n ? h('span', { class: 'zy-muted' }, '这一册要会写 ' + n + ' 个字') : null));
    if (b.edition_note) els.head.appendChild(h('p', { class: 'zy-fine m-nianji__src' }, b.edition_note));
    if (b.url) els.head.appendChild(h('p', { class: 'zy-fine m-nianji__src' },
      h('a', { href: b.url, target: '_blank', rel: 'noopener noreferrer' }, '在国家中小学智慧教育平台翻看这一册电子课本'), '（教育部办的免费网站）'));
    if (quiz && sel.g <= 6) { els.card.hidden = true; renderQuiz(); return; }
    if (sel.g <= 6) renderPrimary(b); else { els.card.hidden = true; renderJunior(b); }
  }

  function footText() {
    var d = data(), tot = d.primary_total, uniq = d.primary_unique;
    var s = '小学十二册的课文目录和写字表，是对照国家中小学智慧教育平台的电子课本整理、核对的，每册的字数和课本上印的总数一致';
    if (tot) s += '（十二册加起来 ' + tot + ' 个' + (uniq && uniq < tot ? '，其中 ' + (tot - uniq) + ' 个字在两册里各出现一次，多数是因为新旧两版课本正在交替' : '') + '）';
    s += '。初中的文言例句、易错字词也在同一平台的电子课本里查对过。';
    return s;
  }

  ZY.nianji = {
    mount: function (el) {
      root = el; els = {}; quiz = null;
      clear(el);
      els.grades = h('div', { class: 'zy-row', role: 'group', 'aria-label': '选年级' });
      els.terms = h('div', { class: 'zy-row', role: 'group', 'aria-label': '选上册或下册' });
      els.findInput = h('input', { class: 'zy-input m-nianji__findinput', type: 'text', maxlength: '4', placeholder: '输入一个字', 'aria-label': '输入一个汉字，查它在哪一册要求会写',
        onkeydown: function (e) { if (e.key === 'Enter') { e.preventDefault(); doFind(); } } });
      els.findOut = h('div', { class: 'zy-row m-nianji__findout', 'aria-live': 'polite' });
      els.head = h('div', { class: 'zy-stack m-nianji__head' });
      els.card = h('div', { class: 'm-nianji__cardwrap', hidden: true, tabindex: '-1' });
      els.body = h('div', { class: 'zy-stack zy-stack--lg m-nianji__body' });
      el.appendChild(h('div', { class: 'zy-stack' },
        h('h2', { class: 'zy-h2' }, '一到九年级字表'),
        h('p', { class: 'zy-lead' }, '课本要求会写的字，一册一册、一个单元一个单元地看。点一个字，看笔顺、听读音、记提示。'),
        els.grades, els.terms,
        h('div', { class: 'zy-row m-nianji__find' },
          h('span', { class: 'zy-fine' }, '想知道某个字哪一册要会写？'), els.findInput,
          h('button', { type: 'button', class: 'zy-btn zy-btn--sm', onclick: doFind }, '查一查'), els.findOut)));
      el.appendChild(els.head);
      el.appendChild(els.card);
      el.appendChild(els.body);
      el.appendChild(h('p', { class: 'zy-fine m-nianji__foot' },
        footText(),
        '拼音、组词、小提示和字义的白话解释是另外加的，不是课本原文；字卡里“字形”一行是程序根据开源字典整理的，未经老师审校。教材正在分年级换新版（四、五、六年级和九年级的下册 2027 年春换），请以手里的课本为准。'));
      pickDefault();
      render();
    },
    /* params：{ grade: 1–9, term: 'a' | 'b', char: '某个字' }，都可以不给 */
    show: function (params) {
      if (!root) return;
      params = params || {};
      var changed = false, g = parseInt(params.grade, 10);
      if (g >= 1 && g <= 9) {
        sel.g = g; sel.t = params.term === 'b' ? 'b' : 'a';
        if (!hasBook(g, sel.t) && hasBook(g, sel.t === 'a' ? 'b' : 'a')) sel.t = sel.t === 'a' ? 'b' : 'a';
        sel.u = 0; changed = true;
      }
      var ch = params.char ? firstHan(params.char) : '';
      if (ch) {
        var hits = findAll(ch);
        if (hits.length) {
          // 同一个字在几册里都有时，优先打开指定的那一册
          var pick = null;
          if (changed) hits.forEach(function (x) { if (!pick && x.g === sel.g && x.t === sel.t) pick = x; });
          jump(pick || hits[0]);
          return;
        }
      }
      if (changed) { quiz = null; showChar(null); save(); render(); }
    },
    hide: function () { try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {} }
  };
})();
