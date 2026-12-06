/* 创意工坊 gongfang：我来造字 / 我的印章 / 颜色里的汉字 */
(function () {
  'use strict';
  var ZY = window.ZY, h = ZY.h;

  // ---------- 小工具 ----------
  function cssVar(name, fallback) {
    try {
      var v = getComputedStyle(document.documentElement).getPropertyValue(name);
      v = (v || '').trim();
      return v || fallback;
    } catch (e) { return fallback; }
  }
  function storeGet(key, fb) {
    try { var v = ZY.store.get(key, fb); return v == null ? fb : v; } catch (e) { return fb; }
  }
  function storeSet(key, val) {
    try { ZY.store.set(key, val); } catch (e) { /* 存不了就算了 */ }
  }
  // 根据字符串得到固定的伪随机数（让印章斑驳在同样的设置下保持不变）
  function seeded(str) {
    var s = 2166136261;
    for (var i = 0; i < str.length; i++) { s ^= str.charCodeAt(i); s = Math.imul(s, 16777619); }
    return function () {
      s = Math.imul(s ^ (s >>> 15), 2246822507);
      s = Math.imul(s ^ (s >>> 13), 3266489909);
      s ^= s >>> 16;
      return (s >>> 0) / 4294967296;
    };
  }
  function onlyHan(str) {
    var m = String(str || '').match(/[一-鿿]/g);
    return m ? m.slice(0, 4) : [];
  }

  // ========== 一、我来造字 ==========
  var PARTS = ['氵', '木', '火', '土', '日', '月', '口', '目', '手', '心', '言', '金', '艹', '宀', '辶', '亻',
    '女', '子', '山', '石', '田', '雨', '鸟', '虫', '马', '鱼', '禾', '竹', '门', '犬', '大', '小', '不', '正', '力', '人'];

  // 真字表：结构和位置都要对（只收现代规范简体字形里确实成立的字）
  // 第 4 项：lr 左右结构（前左后右）/ tb 上下结构（前上后下）/ * 门字框、走之底这类半包围结构（两种结构都算，但部件位置要对：门在左或在上；走之在左，或另一个部件在上、走之在下）
  var REAL_LIST = [
    ['日', '月', '明', 'lr'], ['木', '木', '林', 'lr'], ['亻', '木', '休', 'lr'], ['小', '大', '尖', 'tb'],
    ['小', '土', '尘', 'tb'], ['田', '力', '男', 'tb'], ['女', '子', '好', 'lr'], ['不', '正', '歪', 'tb'],
    ['禾', '火', '秋', 'lr'], ['山', '石', '岩', 'tb'], ['口', '鸟', '鸣', 'lr'], ['门', '口', '问', '*'], ['日', '门', '间', '*'],
    ['人', '人', '从', 'lr'], ['火', '火', '炎', 'tb'],
    ['宀', '子', '字', 'tb'], ['宀', '女', '安', 'tb'], ['亻', '言', '信', 'lr'], ['艹', '田', '苗', 'tb'],
    ['力', '口', '加', 'lr'], ['口', '犬', '吠', 'lr'], ['雨', '田', '雷', 'tb'], ['禾', '子', '季', 'tb'], ['禾', '口', '和', 'lr'],
    ['门', '心', '闷', '*'], ['门', '人', '闪', '*'], ['门', '木', '闲', '*'], ['门', '马', '闯', '*'], ['女', '马', '妈', 'lr'],
    ['木', '目', '相', 'lr'], ['田', '心', '思', 'tb'], ['口', '口', '吕', 'tb'],
    // 再补一批孩子很容易拼出来的常见字，免得把“们”“吗”“李”这样的真字说成“新字”
    ['氵', '目', '泪', 'lr'], ['氵', '心', '沁', 'lr'], ['氵', '鱼', '渔', 'lr'], ['氵', '女', '汝', 'lr'], ['氵', '山', '汕', 'lr'],
    ['木', '土', '杜', 'lr'], ['木', '不', '杯', 'lr'], ['月', '月', '朋', 'lr'], ['月', '土', '肚', 'lr'], ['月', '力', '肋', 'lr'],
    ['火', '山', '灿', 'lr'], ['火', '土', '灶', 'lr'], ['亻', '火', '伙', 'lr'], ['土', '不', '坏', 'lr'], ['口', '土', '吐', 'lr'],
    ['口', '马', '吗', 'lr'], ['女', '口', '如', 'lr'], ['亻', '门', '们', 'lr'], ['亻', '山', '仙', 'lr'], ['亻', '子', '仔', 'lr'],
    ['亻', '田', '佃', 'lr'], ['亻', '犬', '伏', 'lr'], ['石', '马', '码', 'lr'], ['虫', '马', '蚂', 'lr'],
    ['木', '子', '李', 'tb'], ['木', '口', '杏', 'tb'], ['口', '木', '呆', 'tb'], ['土', '土', '圭', 'tb'], ['口', '力', '另', 'tb'],
    ['不', '口', '否', 'tb'], ['口', '虫', '虽', 'tb'], ['禾', '女', '委', 'tb'], ['禾', '日', '香', 'tb'], ['宀', '木', '宋', 'tb'],
    ['宀', '火', '灾', 'tb'], ['艹', '心', '芯', 'tb'], ['鱼', '日', '鲁', 'tb'], ['大', '田', '奋', 'tb'], ['大', '力', '夯', 'tb'],
    // 半包围结构（走之底、门字框）没法用“左右/上下”摆出来，两种摆法都算
    ['门', '虫', '闽', '*'], ['辶', '大', '达', '*'], ['辶', '不', '还', '*'], ['辶', '力', '边', '*']
  ];
  var REAL = {};
  // 原来不分先后，“木+亻”“大在上小在下”也会被说成“休”“尖”；现在左右/上下的位置也要对
  REAL_LIST.forEach(function (r) {
    if (r[3] === '*') {
      // 摆反了（如“人在左、门在右”）就不算，免得把孩子新造的字说成“闪”
      var enc = (r[0] === '门' || r[0] === '辶') ? r[0] : r[1], x = enc === r[0] ? r[1] : r[0];
      REAL[enc + '+' + x + '|lr'] = r[2];
      REAL[(enc === '辶' ? x + '+' + enc : enc + '+' + x) + '|tb'] = r[2];
    }
    else REAL[r[0] + '+' + r[1] + '|' + r[3]] = r[2];
  });
  function lookupReal(a, b, layout) {
    return REAL[a + '+' + b + '|' + (layout === 'tb' ? 'tb' : 'lr')] || null;
  }
  // 注意：表里既有会意字也有形声字，所以提示语统一说“这个字古人早就造出来了”，不提“会意”

  // 双 span 合成预览
  function composeBox(a, b, layout, size) {
    var box = h('div', {
      class: 'zy-tian gf-compose gf-compose--' + (layout === 'tb' ? 'tb' : 'lr'),
      style: 'width:' + size + 'px;font-size:' + size + 'px;',   // 高度由 aspect-ratio 决定，窄屏被 max-width 压缩时仍是正方形
      role: 'img',
      'aria-label': (a || '？') + (layout === 'tb' ? '在上、' : '在左、') + (b || '？') + (layout === 'tb' ? '在下' : '在右')
    });
    box.appendChild(h('span', { class: 'gf-part gf-part--1' + (a ? '' : ' is-empty') }, a || ''));
    box.appendChild(h('span', { class: 'gf-part gf-part--2' + (b ? '' : ' is-empty') }, b || ''));
    return box;
  }

  function buildZao() {
    var sel = [null, null];
    var layout = 'lr';
    var lastReal = null;

    var wrap = h('div', { class: 'zy-stack zy-stack--lg' });
    wrap.appendChild(h('p', { class: 'zy-lead' }, '古人把单人旁“亻”和“木”放在一起，造出了“休”。你也来当一回仓颉。'));

    // 部件盘
    var chipBtns = {};
    var pan = h('div', { class: 'gf-parts', role: 'group', 'aria-label': '部件盘' });
    PARTS.forEach(function (p) {
      var b = h('button', { type: 'button', class: 'zy-chip zy-kai gf-chip', 'aria-pressed': 'false', onclick: function () { pick(p); } }, p);
      chipBtns[p] = b;
      pan.appendChild(b);
    });

    // 结构
    var lrBtn = h('button', { type: 'button', class: 'zy-chip', 'aria-pressed': 'true', onclick: function () { setLayout('lr'); } }, '左右结构');
    var tbBtn = h('button', { type: 'button', class: 'zy-chip', 'aria-pressed': 'false', onclick: function () { setLayout('tb'); } }, '上下结构');

    // 两个格子
    var slot1 = h('button', { type: 'button', class: 'zy-btn gf-slot zy-kai', onclick: function () { sel[0] = null; refresh(); } });
    var slot2 = h('button', { type: 'button', class: 'zy-btn gf-slot zy-kai', onclick: function () { sel[1] = null; refresh(); } });
    var swapBtn = h('button', { type: 'button', class: 'zy-btn zy-btn--sm', onclick: function () { var t = sel[0]; sel[0] = sel[1]; sel[1] = t; refresh(); } }, '对调位置');
    var clearBtn = h('button', { type: 'button', class: 'zy-btn zy-btn--ghost zy-btn--sm', onclick: function () { sel = [null, null]; refresh(); } }, '清空重来');

    var previewHolder = h('div', { class: 'gf-preview-holder' });
    var checkBtn = h('button', { type: 'button', class: 'zy-btn zy-btn--primary', onclick: check }, '古人造过吗？');
    var checkMsg = h('div', { class: 'gf-check', 'aria-live': 'polite' });

    // 表单
    var inPy = h('input', { class: 'zy-input', id: 'gongfang-zao-pinyin', type: 'text', maxlength: '30', placeholder: '比如：xiū' });
    var inMean = h('input', { class: 'zy-input', id: 'gongfang-zao-meaning', type: 'text', maxlength: '60', placeholder: '这个字是什么意思' });
    var inWhy = h('textarea', { class: 'zy-textarea', id: 'gongfang-zao-why', rows: '3', maxlength: '300', placeholder: '为什么把这两个部件放在一起？' });
    var saveBtn = h('button', { type: 'button', class: 'zy-btn zy-btn--seal', onclick: save }, '收进我的造字本');

    var form = h('div', { class: 'zy-stack gf-form' },
      h('div', { class: 'zy-field' }, h('label', { for: 'gongfang-zao-pinyin' }, '读音（拼音）'), inPy),
      h('div', { class: 'zy-field' }, h('label', { for: 'gongfang-zao-meaning' }, '意思'), inMean),
      h('div', { class: 'zy-field' }, h('label', { for: 'gongfang-zao-why' }, '我为什么这样造'), inWhy),
      h('div', { class: 'zy-row' }, saveBtn)
    );

    var bookList = h('div', { class: 'zy-grid zy-grid--sm gf-book' });

    wrap.appendChild(h('div', { class: 'zy-card zy-stack' },
      h('h3', { class: 'zy-h3' }, '第一步：选两个部件'),
      h('p', { class: 'zy-muted' }, '点部件放进格子；点格子里的部件可以拿掉它。同一个部件可以用两次。'),
      pan
    ));

    wrap.appendChild(h('div', { class: 'zy-split' },
      h('div', { class: 'zy-card zy-stack' },
        h('h3', { class: 'zy-h3' }, '第二步：摆一摆'),
        h('div', { class: 'zy-row', role: 'group', 'aria-label': '选择结构' }, lrBtn, tbBtn),
        h('div', { class: 'zy-row' }, slot1, h('span', { class: 'gf-plus', 'aria-hidden': 'true' }, '+'), slot2),
        h('div', { class: 'zy-row' }, swapBtn, clearBtn),
        previewHolder,
        h('div', { class: 'zy-row' }, checkBtn),
        checkMsg
      ),
      h('div', { class: 'zy-card zy-stack' },
        h('h3', { class: 'zy-h3' }, '第三步：给新字起读音、说意思'),
        form
      )
    ));

    wrap.appendChild(h('div', { class: 'zy-stack' },
      h('h2', { class: 'zy-h2' }, '我的造字本'),
      bookList
    ));

    function pick(p) {
      if (!sel[0]) sel[0] = p;
      else if (!sel[1]) sel[1] = p;
      else { sel = [p, null]; }
      ZY.sfx('pluck');
      refresh();
    }
    function setLayout(l) {
      layout = l;
      lrBtn.setAttribute('aria-pressed', l === 'lr' ? 'true' : 'false');
      tbBtn.setAttribute('aria-pressed', l === 'tb' ? 'true' : 'false');
      refresh();
    }
    function refresh() {
      Object.keys(chipBtns).forEach(function (k) {
        chipBtns[k].setAttribute('aria-pressed', (sel[0] === k || sel[1] === k) ? 'true' : 'false');
      });
      slot1.textContent = sel[0] || '？';
      slot2.textContent = sel[1] || '？';
      slot1.setAttribute('aria-label', sel[0] ? ('第一个部件：' + sel[0] + '，点一下拿掉') : '第一个部件：还没选');
      slot2.setAttribute('aria-label', sel[1] ? ('第二个部件：' + sel[1] + '，点一下拿掉') : '第二个部件：还没选');
      previewHolder.textContent = '';
      previewHolder.appendChild(composeBox(sel[0], sel[1], layout, 200));
      checkMsg.textContent = '';
      checkMsg.className = 'gf-check';
      lastReal = null;
    }
    function check() {
      checkMsg.textContent = '';
      if (!sel[0] || !sel[1]) {
        checkMsg.appendChild(h('p', { class: 'zy-p' }, '先选好两个部件，再来查一查。'));
        return;
      }
      var real = lookupReal(sel[0], sel[1], layout);
      lastReal = real;
      if (real) {
        ZY.sfx('ok');
        checkMsg.className = 'gf-check is-ok';
        checkMsg.appendChild(h('div', { class: 'zy-row' },
          h('span', { class: 'gf-real zy-kai' }, real),
          h('p', { class: 'zy-p' }, '这个字古人早就造出来了，它就是“' + real + '”。')
        ));
        checkMsg.appendChild(h('div', { class: 'zy-row' },
          h('button', { type: 'button', class: 'zy-btn zy-btn--sm', onclick: function () { ZY.go('bishun', { char: real }); } }, '看笔顺'),
          ZY.ui.speakBtn(real)
        ));
      } else {
        ZY.sfx('page');
        checkMsg.className = 'gf-check';
        checkMsg.appendChild(h('p', { class: 'zy-p' }, '我的字表里没找到它，这是你的新字。给它起个读音、说说意思吧。'));
        checkMsg.appendChild(h('p', { class: 'zy-fine' }, '小提醒：字表只收了一部分常见字，说不定古人也造过呢。'));
      }
    }
    function save() {
      if (!sel[0] || !sel[1]) { ZY.toast('先选好两个部件'); return; }
      var real = lookupReal(sel[0], sel[1], layout);
      var item = {
        id: 'z' + Date.now(),
        a: sel[0], b: sel[1], layout: layout,
        pinyin: inPy.value.trim(), meaning: inMean.value.trim(), why: inWhy.value.trim(),
        real: real, time: Date.now()
      };
      var arr = storeGet('gongfang.zao', []);
      if (!Array.isArray(arr)) arr = [];
      arr.unshift(item);
      storeSet('gongfang.zao', arr);
      var body = item.a + ' + ' + item.b + '（' + (layout === 'tb' ? '上下结构' : '左右结构') + '）\n' +
        '读音：' + (item.pinyin || '还没想好') + '\n' +
        '意思：' + (item.meaning || '还没想好') + '\n' +
        '我为什么这样造：' + (item.why || '还没写') +
        (real ? '\n（这个字古人早就造出来了，它就是“' + real + '”。）' : '');
      try { ZY.notes.add({ kind: '造字', title: '我造的字：' + item.a + '+' + item.b, body: body, char: real || undefined, from: 'gongfang' }); } catch (e) { /* 忽略 */ }
      ZY.toast('已收进造字本和笔记本');
      if (!ZY.seals.award('gongfang-zao', '小仓颉')) ZY.sfx('stamp'); // 新印章时 award() 已经响过一次
      inPy.value = ''; inMean.value = ''; inWhy.value = '';
      renderBook();
    }
    function renderBook() {
      var arr = storeGet('gongfang.zao', []);
      if (!Array.isArray(arr)) arr = [];
      bookList.textContent = '';
      if (!arr.length) {
        bookList.appendChild(h('div', { class: 'zy-empty' }, '还没有造过字。选两个部件，造出你的第一个字吧。'));
        return;
      }
      arr.forEach(function (it) {
        // 存储里的旧数据/坏数据直接跳过，避免显示 undefined
        if (!it || typeof it !== 'object' || typeof it.a !== 'string' || typeof it.b !== 'string') return;
        var card = h('div', { class: 'zy-card gf-book-item zy-stack' },
          composeBox(it.a, it.b, it.layout, 96),
          h('p', { class: 'zy-kai gf-book-title' }, it.a + ' + ' + it.b),
          it.pinyin ? h('p', { class: 'zy-pinyin' }, String(it.pinyin)) : null,
          it.meaning ? h('p', { class: 'zy-p' }, '意思：' + it.meaning) : null,
          it.why ? h('p', { class: 'zy-muted' }, String(it.why)) : null,
          it.real ? h('p', { class: 'zy-fine' }, '这个字古人早就造出来了：' + String(it.real)) : null,
          h('div', { class: 'zy-row' },
            h('button', { type: 'button', class: 'zy-btn zy-btn--ghost zy-btn--sm', onclick: function () { del(it.id); } }, '删掉这个字'))
        );
        bookList.appendChild(card);
      });
    }
    function del(id) {
      ZY.dialog({
        title: '删掉这个字？',
        body: '删掉后，造字本里就看不到它了（笔记本里的记录还在）。',
        actions: [{ label: '先留着', value: false }, { label: '删掉', value: true, primary: true }]
      }).then(function (ok) {
        if (!ok) return;
        var arr = storeGet('gongfang.zao', []);
        if (!Array.isArray(arr)) arr = [];
        storeSet('gongfang.zao', arr.filter(function (x) { return x && x.id !== id; }));
        renderBook();
      });
    }

    refresh();
    renderBook();
    return wrap;
  }

  // ========== 二、我的印章 ==========
  function buildYin() {
    var SIZE = 240;
    var style = 'zhu';   // zhu 朱文 / bai 白文
    var shape = 'square';
    var wrap = h('div', { class: 'zy-stack zy-stack--lg' });
    wrap.appendChild(h('p', { class: 'zy-lead' }, '把你的名字或喜欢的词，刻成一枚自己的印章。'));

    var input = h('input', { class: 'zy-input zy-kai', id: 'gongfang-seal-text', type: 'text', maxlength: '8', value: '字游', placeholder: '1到4个汉字' });
    var hint = h('p', { class: 'zy-fine', 'aria-live': 'polite' });
    input.addEventListener('input', draw);

    var zhuBtn = h('button', { type: 'button', class: 'zy-chip', 'aria-pressed': 'true', onclick: function () { style = 'zhu'; sync(); } }, '朱文（红字）');
    var baiBtn = h('button', { type: 'button', class: 'zy-chip', 'aria-pressed': 'false', onclick: function () { style = 'bai'; sync(); } }, '白文（红底白字）');
    var sqBtn = h('button', { type: 'button', class: 'zy-chip', 'aria-pressed': 'true', onclick: function () { shape = 'square'; sync(); } }, '方印');
    var ciBtn = h('button', { type: 'button', class: 'zy-chip', 'aria-pressed': 'false', onclick: function () { shape = 'circle'; sync(); } }, '圆印');

    var canvas = h('canvas', { class: 'gf-canvas', width: String(SIZE), height: String(SIZE), role: 'img', 'aria-label': '印章预览' });
    var paper = h('div', { class: 'gf-paper', 'aria-label': '宣纸，盖好的印章会出现在这里' },
      h('p', { class: 'gf-paper-tip zy-muted' }, '宣纸'));
    var stampBtn = h('button', { type: 'button', class: 'zy-btn zy-btn--seal', onclick: stamp }, '盖章');

    var noteBtn = ZY.ui.noteBtn(function () {
      var chars = onlyHan(input.value).join('');
      if (!chars) { ZY.toast('先刻上 1 到 4 个汉字'); return null; }
      return {
        kind: '随笔',
        title: '我设计了一枚印章：' + chars,
        body: '印文：' + chars + '\n样式：' + (style === 'zhu' ? '朱文（红字）' : '白文（红底白字）') + '，' + (shape === 'square' ? '方印' : '圆印'),
        from: 'gongfang'
      };
    }, '收进笔记本');

    wrap.appendChild(h('div', { class: 'zy-split' },
      h('div', { class: 'zy-card zy-stack' },
        h('div', { class: 'zy-field' }, h('label', { for: 'gongfang-seal-text' }, '印文（名字或喜欢的词，1–4 个汉字）'), input),
        hint,
        h('div', { class: 'zy-row', role: 'group', 'aria-label': '朱文还是白文' }, zhuBtn, baiBtn),
        h('div', { class: 'zy-row', role: 'group', 'aria-label': '印章形状' }, sqBtn, ciBtn),
        h('div', { class: 'gf-canvas-wrap' }, canvas),
        h('div', { class: 'zy-row' }, stampBtn, noteBtn)
      ),
      h('div', { class: 'zy-stack' }, paper)
    ));

    wrap.appendChild(h('div', { class: 'zy-card zy-stack' },
      h('h3', { class: 'zy-h3' }, '印章小知识'),
      h('p', { class: 'zy-p' }, '传统印章上的字，一般从右往左、从上往下读：先读右边一列，再读左边一列。'),
      h('p', { class: 'zy-p' }, '字是红色的，叫“朱文”，也叫阳文；红底白字的，叫“白文”，也叫阴文。'),
      h('p', { class: 'zy-p' }, '传统印章多用篆书，所以刻印章又叫“篆刻”。这里为了好认，用的是楷体。')
    ));

    function sync() {
      zhuBtn.setAttribute('aria-pressed', style === 'zhu' ? 'true' : 'false');
      baiBtn.setAttribute('aria-pressed', style === 'bai' ? 'true' : 'false');
      sqBtn.setAttribute('aria-pressed', shape === 'square' ? 'true' : 'false');
      ciBtn.setAttribute('aria-pressed', shape === 'circle' ? 'true' : 'false');
      draw();
    }

    function draw() {
      var chars = onlyHan(input.value);
      var raw = String(input.value || '').replace(/\s/g, '');
      if (!raw) hint.textContent = '请输入 1 到 4 个汉字。';
      else if (!chars.length) hint.textContent = '印章里只能刻汉字哦。';
      else if ((raw.match(/[一-鿿]/g) || []).length > 4) hint.textContent = '印章最多刻 4 个字，只取前 4 个汉字。';
      else if (raw.length > chars.length) hint.textContent = '印章里只刻汉字，别的符号会被省掉。';
      else hint.textContent = '';
      canvas.setAttribute('aria-label', '印章预览：' + (chars.join('') || '空白') + '，' + (style === 'zhu' ? '朱文' : '白文') + (shape === 'square' ? '方印' : '圆印'));

      var dpr = Math.min(window.devicePixelRatio || 1, 3);
      canvas.width = Math.round(SIZE * dpr);
      canvas.height = Math.round(SIZE * dpr);
      canvas.style.width = SIZE + 'px';   // 高度交给 CSS（height:auto + aspect-ratio），窄屏缩小时不变形
      var ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, SIZE, SIZE);

      var red = cssVar('--zhu', '#C4372C');
      var font = cssVar('--font-kai', '') || '"Kaiti SC", STKaiti, KaiTi, serif';
      var rnd = seeded(chars.join('') + style + shape);
      var m = 14, c = SIZE / 2, r = c - m;

      // 印面外形
      ctx.fillStyle = red;
      ctx.strokeStyle = red;
      function outline() {
        ctx.beginPath();
        if (shape === 'circle') ctx.arc(c, c, r, 0, Math.PI * 2);
        else roundRect(ctx, m, m, SIZE - 2 * m, SIZE - 2 * m, 10);
      }
      if (style === 'bai') { outline(); ctx.fill(); }
      else { ctx.lineWidth = 10; outline(); ctx.stroke(); }

      // 文字区域
      var box;
      if (shape === 'circle') { var s = r * 1.42; box = { x: c - s / 2, y: c - s / 2, w: s, h: s }; }
      else { var pad = style === 'bai' ? 16 : 22; box = { x: m + pad, y: m + pad, w: SIZE - 2 * (m + pad), h: SIZE - 2 * (m + pad) }; }

      ctx.save();
      if (style === 'bai') { ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000'; }
      else ctx.fillStyle = red;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      var cells = layoutCells(chars.length, box);
      chars.forEach(function (ch, i) { drawChar(ctx, ch, cells[i], font); });
      ctx.restore();

      // 斑驳缺口：在印面上随机擦掉小点
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = '#000';
      var n = 70;
      for (var k = 0; k < n; k++) {
        var x = m + rnd() * (SIZE - 2 * m), y = m + rnd() * (SIZE - 2 * m);
        var rr = 0.6 + rnd() * 1.8;
        ctx.globalAlpha = 0.5 + rnd() * 0.5;
        ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fill();
      }
      // 边缘几个大一点的缺口
      for (var j = 0; j < 5; j++) {
        var ang = rnd() * Math.PI * 2, ex, ey;
        if (shape === 'circle') { ex = c + Math.cos(ang) * r; ey = c + Math.sin(ang) * r; }
        else {
          var side = Math.floor(rnd() * 4), t = m + rnd() * (SIZE - 2 * m);
          ex = side === 0 ? m : side === 1 ? SIZE - m : t;
          ey = side === 2 ? m : side === 3 ? SIZE - m : t;
        }
        ctx.globalAlpha = 1;
        ctx.beginPath(); ctx.arc(ex, ey, 2 + rnd() * 3.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    function roundRect(ctx, x, y, w, hh, rad) {
      ctx.moveTo(x + rad, y);
      ctx.lineTo(x + w - rad, y); ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
      ctx.lineTo(x + w, y + hh - rad); ctx.quadraticCurveTo(x + w, y + hh, x + w - rad, y + hh);
      ctx.lineTo(x + rad, y + hh); ctx.quadraticCurveTo(x, y + hh, x, y + hh - rad);
      ctx.lineTo(x, y + rad); ctx.quadraticCurveTo(x, y, x + rad, y);
      ctx.closePath();
    }

    // 排字：1 字居中；2 字上下；3 字右列 1、左列 2；4 字两列，从右往左、从上往下
    function layoutCells(n, b) {
      var hw = b.w / 2, hh = b.h / 2;
      var R = b.x + hw, L = b.x;
      if (n === 1) return [{ x: b.x, y: b.y, w: b.w, h: b.h }];
      if (n === 2) return [{ x: b.x, y: b.y, w: b.w, h: hh }, { x: b.x, y: b.y + hh, w: b.w, h: hh }];
      if (n === 3) return [{ x: R, y: b.y, w: hw, h: b.h }, { x: L, y: b.y, w: hw, h: hh }, { x: L, y: b.y + hh, w: hw, h: hh }];
      return [{ x: R, y: b.y, w: hw, h: hh }, { x: R, y: b.y + hh, w: hw, h: hh }, { x: L, y: b.y, w: hw, h: hh }, { x: L, y: b.y + hh, w: hw, h: hh }];
    }
    function drawChar(ctx, ch, cell, font) {
      var base = Math.min(cell.w, cell.h);
      var size = base * 0.92;
      var sx = 1, sy = 1;
      if (cell.w > cell.h) sx = Math.min(cell.w / cell.h, 1.5);
      if (cell.h > cell.w) sy = Math.min(cell.h / cell.w, 1.6);
      ctx.save();
      ctx.translate(cell.x + cell.w / 2, cell.y + cell.h / 2 + size * 0.04);
      ctx.scale(sx, sy);
      ctx.font = 'bold ' + size + 'px ' + font;
      ctx.fillText(ch, 0, 0);
      ctx.restore();
    }

    function stamp() {
      var chars = onlyHan(input.value);
      if (!chars.length) { ZY.toast('先刻上 1 到 4 个汉字'); return; }
      var url;
      try { url = canvas.toDataURL('image/png'); } catch (e) { url = null; }
      if (!url) { ZY.toast('这台设备暂时盖不了章'); return; }
      var tip = paper.querySelector('.gf-paper-tip');
      if (tip) tip.parentNode.removeChild(tip);
      var imgs = paper.querySelectorAll('.gf-stamp');
      if (imgs.length >= 6) paper.removeChild(imgs[0]);
      var left = 8 + Math.random() * 52, top = 6 + Math.random() * 50;
      var rot = (Math.random() * 10 - 5).toFixed(1);
      var img = h('img', {
        class: 'gf-stamp' + (ZY.reduced ? '' : ' is-drop'),
        src: url,
        alt: '盖在宣纸上的印章：' + chars.join(''),
        style: 'left:' + left.toFixed(1) + '%;top:' + top.toFixed(1) + '%;--gf-rot:' + rot + 'deg;'
      });
      paper.appendChild(img);
      if (!ZY.seals.award('gongfang-yin', '金石学徒')) ZY.sfx('stamp'); // 新印章时 award() 已经响过一次
    }

    draw();
    // 楷体字体加载完后重画一次，避免第一次画成默认字体
    try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw); } catch (e) { /* 忽略 */ }
    return wrap;
  }

  // ========== 三、颜色里的汉字 ==========
  var COLORS = [
    { name: '朱砂', py: 'zhū shā', hex: '#C4372C', accent: true, info: '朱砂是一种红色的矿石，古人用它做颜料和印泥。“朱”就是大红色。' },
    { name: '胭脂', py: 'yān zhi', hex: '#9D2933', accent: true, info: '胭脂是古人涂在脸颊和嘴唇上的红色化妆品。像胭脂那样的红色，就叫胭脂色。' },
    { name: '赭石', py: 'zhě shí', hex: '#9A6B3F', accent: true, info: '赭石是一种红褐色的矿物颜料。“赭”字本身就是红褐色的意思。' },
    { name: '藤黄', py: 'téng huáng', hex: '#D9A21B', accent: false, info: '藤黄来自一种树的树脂，是中国画常用的黄色颜料。它有毒，千万不能入口。' },
    { name: '缃色', py: 'xiāng sè', hex: '#D6B95E', accent: false, info: '缃是浅黄色。古时候用浅黄色的帛做书套，叫“缃帙”，后来也用“缃帙”来指书。' },
    { name: '石绿', py: 'shí lǜ', hex: '#2B8A78', on: '#247867', accent: true, info: '石绿是把孔雀石磨成粉做成的绿色颜料，青绿山水画里常常用到。' },
    // on：用作网站强调色时的色值。原色 #6B8E5A 太浅，白字按钮和淡底上的绿字看不清，所以换色时用深一点的竹青
    { name: '竹青', py: 'zhú qīng', hex: '#6B8E5A', on: '#5B784C', accent: true, info: '竹青是像竹子一样的青绿色。' },
    { name: '石青', py: 'shí qīng', hex: '#1F5E8A', accent: true, info: '石青是把蓝铜矿磨成粉做成的蓝色颜料，常和石绿一起画青绿山水。' },
    { name: '群青', py: 'qún qīng', hex: '#2E59A7', accent: true, info: '群青是一种浓重、鲜亮的蓝色。' },
    { name: '黛蓝', py: 'dài lán', hex: '#425066', accent: true, info: '黛是古代女子画眉的青黑色颜料。黛蓝就是深沉的蓝色。' },
    { name: '月白', py: 'yuè bái', hex: '#D6ECF0', accent: false, info: '月白不是纯白色，而是一种很淡很淡的蓝色。' },
    { name: '玄青', py: 'xuán qīng', hex: '#1B2A33', accent: false, info: '“玄”是黑中带红的颜色。《说文解字》里说：“黑而有赤色者为玄。”玄青是很深的黑色。' }
  ];
  // 老用户以前点过“石绿”或“恢复默认”，存的是旧的浅石绿 #2B8A78：打开时换成现在的默认色
  try {
    var oldAcc = ZY.store.get('accent', null);
    if (oldAcc && String(oldAcc.hex || '').toUpperCase() === '#2B8A78') ZY.setAccent('#247867', oldAcc.name || '石绿');
  } catch (e) { /* 忽略 */ }
  var SILK_ALL = ['红', '绿', '紫', '蓝', '黄', '青', '绛', '绯', '白', '黑', '缃', '缥'];
  var SILK_YES = { '红': 1, '绿': 1, '紫': 1, '绛': 1, '绯': 1, '缃': 1, '缥': 1 };

  function buildYanse() {
    var wrap = h('div', { class: 'zy-stack zy-stack--lg' });
    wrap.appendChild(h('p', { class: 'zy-lead' }, '中国的传统色，名字里都藏着汉字的故事。点一点色块看看。'));

    var grid = h('div', { class: 'gf-colors' });
    var detail = h('div', { class: 'zy-card zy-stack gf-color-detail', 'aria-live': 'polite' });
    var btns = [];
    COLORS.forEach(function (c, i) {
      var b = h('button', { type: 'button', class: 'gf-swatch', 'aria-pressed': 'false', onclick: function () { pickColor(i); } },
        h('span', { class: 'gf-swatch-chip', style: 'background:' + c.hex + ';', 'aria-hidden': 'true' }),
        h('span', { class: 'gf-swatch-name zy-kai' }, c.name),
        h('span', { class: 'zy-pinyin gf-swatch-py' }, c.py)
      );
      btns.push(b);
      grid.appendChild(b);
    });

    function pickColor(i) {
      var c = COLORS[i];
      btns.forEach(function (b, k) { b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
      detail.textContent = '';
      detail.appendChild(h('div', { class: 'zy-row' },
        h('span', { class: 'gf-detail-chip', style: 'background:' + c.hex + ';', 'aria-hidden': 'true' }),
        h('div', {},
          h('p', { class: 'zy-h3 zy-kai' }, c.name),
          h('p', { class: 'zy-pinyin' }, c.py),
          h('p', { class: 'zy-fine' }, '近似色值 ' + c.hex)
        )
      ));
      detail.appendChild(h('p', { class: 'zy-p' }, c.info));
      var row = h('div', { class: 'zy-row' });
      if (c.accent) {
        row.appendChild(h('button', { type: 'button', class: 'zy-btn zy-btn--primary', onclick: function () {
          ZY.setAccent(c.on || c.hex, c.name); ZY.sfx('ok'); ZY.toast('网站换上了' + c.name + '色');
        } }, '用这个颜色装点网站'));
      } else {
        row.appendChild(h('p', { class: 'zy-muted' }, '这个颜色太浅或太深，不适合做网站的强调色。'));
      }
      row.appendChild(h('button', { type: 'button', class: 'zy-btn zy-btn--ghost', onclick: resetAccent }, '恢复默认（石绿）'));
      detail.appendChild(row);
    }
    function resetAccent() { ZY.setAccent('#247867', '石绿'); /* 和 base.css 里默认的 --accent 一致 */ ZY.toast('已恢复石绿'); }

    detail.appendChild(h('p', { class: 'zy-muted' }, '点上面任意一个色块，这里会讲讲它名字里的字。'));
    detail.appendChild(h('div', { class: 'zy-row' },
      h('button', { type: 'button', class: 'zy-btn zy-btn--ghost', onclick: resetAccent }, '恢复默认（石绿）')));

    wrap.appendChild(h('div', { class: 'zy-stack' }, grid, h('p', { class: 'zy-fine' }, '色值为近似值，不同屏幕看起来会有点不一样。')));
    wrap.appendChild(detail);

    // 绞丝旁知识卡 + 小互动
    var found = {};
    var total = Object.keys(SILK_YES).length;
    var msg = h('p', { class: 'zy-p gf-silk-msg', 'aria-live': 'polite' }, '还要找 ' + total + ' 个。');
    var silkGrid = h('div', { class: 'gf-silk', role: 'group', 'aria-label': '找出绞丝旁的颜色字' });
    SILK_ALL.forEach(function (ch) {
      var b = h('button', { type: 'button', class: 'zy-chip zy-kai gf-silk-btn', 'aria-pressed': 'false' }, ch);
      b.addEventListener('click', function () {
        if (found[ch]) return;
        if (SILK_YES[ch]) {
          found[ch] = 1;
          b.setAttribute('aria-pressed', 'true');
          b.classList.add('is-ok');
          var left = total - Object.keys(found).length;
          if (left === 0) {
            ZY.sfx('ok');
            msg.textContent = '全找到了。你的眼睛真亮，七个带绞丝的字一个也没漏。';
          } else {
            ZY.sfx('pluck');
            msg.textContent = (ch === '紫' ? '对，“紫”的绞丝在下面，写成“糸”。' : '对，“' + ch + '”是绞丝旁。') + '还要找 ' + left + ' 个。';
          }
        } else {
          ZY.sfx('bad');
          b.classList.remove('is-bad');
          void b.offsetWidth;   // 让连续点错时抖动动画能重新播放
          b.classList.add('is-bad');
          msg.textContent = '“' + ch + '”没有绞丝旁，再看看别的字。';
          setTimeout(function () { b.classList.remove('is-bad'); }, 700);
        }
      });
      silkGrid.appendChild(b);
    });

    wrap.appendChild(h('div', { class: 'zy-card zy-stack' },
      h('p', { class: 'zy-eyebrow' }, '知识卡'),
      h('h3', { class: 'zy-h3' }, '颜色字为什么爱用绞丝旁'),
      h('p', { class: 'zy-p' }, '红、绿、紫、绛、绯、缃、缥——这些表示颜色的字都带绞丝（“纟”，在“紫”字里写成“糸”）。一般认为，这和古人给丝帛染色有关：这些字最早多是用来说染了色的丝帛的。'),
      h('div', { class: 'zy-divider' }),
      h('h3', { class: 'zy-h3' }, '小挑战：找出绞丝旁的颜色字'),
      silkGrid,
      msg
    ));

    return wrap;
  }

  // ---------- 注册 ----------
  ZY.register({
    id: 'gongfang',
    mount: function (el) {
      var panels = {
        zao: h('section', { class: 'gf-panel', 'aria-label': '我来造字' }, buildZao()),
        yin: h('section', { class: 'gf-panel', 'aria-label': '我的印章' }),
        yanse: h('section', { class: 'gf-panel', 'aria-label': '颜色里的汉字' })
      };
      var built = { zao: true };
      function showTab(id) {
        Object.keys(panels).forEach(function (k) { panels[k].hidden = k !== id; });
        if (!built[id]) {
          built[id] = true;
          panels[id].appendChild(id === 'yin' ? buildYin() : buildYanse());
        }
      }
      var tabs = ZY.ui.tabs([
        { id: 'zao', label: '我来造字' },
        { id: 'yin', label: '我的印章' },
        { id: 'yanse', label: '颜色里的汉字' }
      ], showTab, 'zao');
      el.appendChild(h('div', { class: 'gf-root zy-stack zy-stack--lg' },
        tabs, panels.zao, panels.yin, panels.yanse));
      showTab('zao');
    }
  });
})();
