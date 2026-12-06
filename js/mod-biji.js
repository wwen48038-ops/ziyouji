/* 笔记本模块：我的笔记 / 生字本（间隔复习）/ 学霸笔记 / 印章墙 */
(function () {
  'use strict';
  var ZY = window.ZY, h = ZY.h;

  // 来源模块中文名
  var FROM_NAME = {
    ziyuan: '字源馆', bishun: '笔顺堂', keben: '课本同步', juchang: '剧里识字',
    youxi: '闯关游戏园', gongfang: '创意工坊', yanxue: '研学营', biji: '笔记本',
    shici: '诗词飞花令', shufa: '书法长廊', yanjiu: '研究依据'
  };
  var WRITE_KINDS = ['随笔', '摘抄', '发现'];
  var FILTER_KINDS = ['全部', '随笔', '摘抄', '发现', '造字', '研究', '找茬'];

  // 全部印章
  var SEALS = [
    { id: 'ziyuan-cai', name: '火眼识古文', how: '在字源馆“猜一猜”里，一轮 5 题答对 4 题以上' },
    { id: 'bishun-first', name: '初试笔墨', how: '在笔顺堂点“我来描一描”，描完第 1 个字' },
    { id: 'bishun-10', name: '笔耕不辍', how: '在笔顺堂描完 10 个不同的字' },
    { id: 'juchang-peidui', name: '知书达礼', how: '在剧里识字的“敬辞谦辞配对”里，把 8 组全部配对成功' },
    { id: 'youxi-zimi', name: '字谜小状元', how: '在闯关游戏园“猜字谜”关答对八成（10 题对 8 题）' },
    { id: 'youxi-xingjin', name: '火眼金睛', how: '在闯关游戏园“火眼金睛”关答对八成（10 题对 8 题）' },
    { id: 'youxi-pinzi', name: '拼字巧匠', how: '在闯关游戏园“拼字巧匠”关答对八成（10 题对 8 题）' },
    { id: 'youxi-xiehouyu', name: '妙语连珠', how: '在闯关游戏园“妙语连珠”关答对八成（10 题对 8 题）' },
    { id: 'youxi-duoyin', name: '多音字达人', how: '在闯关游戏园“多音字擂台”关答对八成（10 题对 8 题）' },
    { id: 'youxi-all', name: '汉字王国通关', how: '集齐闯关游戏园 5 关的印章' },
    { id: 'gongfang-zao', name: '小仓颉', how: '在创意工坊“我来造字”里，把造的字收进造字本' },
    { id: 'gongfang-yin', name: '金石学徒', how: '在创意工坊“我的印章”里盖出第一枚章' },
    { id: 'yanxue-report', name: '小小研究员', how: '在研学营“小小研究员”里定好题目、写下问题，一步步做到“生成研究报告”' },
    { id: 'yanxue-teach', name: '小先生', how: '在研学营“我当小老师”里抽一张任务卡，讲完勾上“我讲了”，再点“收进笔记本”' },
    { id: 'shici-feihua', name: '飞花令主', how: '在诗词飞花令里，一轮答对 5 题以上' },
    { id: 'shufa-yong', name: '永字八法', how: '在书法长廊把“永字八法”的八个笔法都点一遍' }
  ];

  // 学霸笔记（每张 4–8 行）
  var CARDS = [
    { title: '四种造字法', lines: [
      '象形：照着样子画出来。例：日、月、山、水。',
      '指事：在图形上加记号。例：上、下、本、刃。',
      '会意：几个字的意思合起来。例：休、明、林、看。',
      '形声：形旁表示意思，声旁表示读音。例：清、晴、睛。',
      '汉字里形声字最多。'
    ] },
    { title: '字体是怎么变的', lines: [
      '甲骨文：商代，刻在龟甲兽骨上。',
      '金文：商周，铸在青铜器上。',
      '小篆：秦代统一文字时用的字体。',
      '隶书：秦代已出现，汉代通行，横平竖直。',
      '楷书：萌芽于汉末，魏晋以后通行，一直用到今天。',
      '另有草书、行书，写起来快。'
    ] },
    { title: '笔顺七条规则', lines: [
      '先横后竖：十',
      '先撇后捺：人',
      '从上到下：三',
      '从左到右：川',
      '先外后内：月',
      '先外后内再封口：国',
      '先中间后两边：小'
    ] },
    { title: '常见形旁的意思', lines: [
      '氵—水　扌—手的动作　讠—说话',
      '忄—心情　木—树木　艹—植物',
      '钅—金属　月（多为肉月旁）—身体',
      '贝—钱财　饣—食物　纟—丝线',
      '辶—行走　宀—房屋　疒—疾病　灬—火'
    ] },
    { title: '容易混的偏旁', lines: [
      '衤衣字旁：5 画，比示字旁多一笔，多和衣服有关。例：裤、袜。',
      '礻示字旁：4 画，多和祭祀、祈福有关。例：祝、福。',
      '冫两点水：多和冰冷有关。氵三点水：多和水有关。',
      '阝在左（左耳旁）：由“阜”变来，多和山坡、地势有关。例：陡、阶。',
      '阝在右（右耳旁）：由“邑”变来，多和城镇、地名有关。例：都、邮。'
    ] },
    { title: '查字典的三种方法', lines: [
      '音序查字法：知道读音时用。',
      '部首查字法：认得字形、不知道读音时用。',
      '数笔画查字法：部首难找的“难检字”用。',
      '查到后看清页码，再翻到正文。'
    ] },
    { title: '汉字小档案', lines: [
      '目前发现的最早的成熟汉字是商代甲骨文，距今三千多年。',
      '汉字是世界上仍在使用的最古老的文字之一。',
      '《说文解字》是东汉许慎所著，是我国第一部系统分析字形、考究字源的字典。',
      '它把汉字分成 540 部来编排，开创了部首编排法。'
    ] }
  ];

  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function fmtTime(t) {
    if (!t) return '';
    var d = new Date(t);
    if (isNaN(d.getTime())) return '';
    var y = d.getFullYear() !== new Date().getFullYear() ? d.getFullYear() + '年' : '';
    return y + (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function noteMeta(n) {
    var parts = [];
    var t = fmtTime(n.time);
    if (t) parts.push(t);
    if (FROM_NAME[n.from]) parts.push('来自' + FROM_NAME[n.from]);
    return parts.join(' · ');
  }
  function fmtDay(t) {
    var d = new Date(t || 0);
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var that = new Date(d.getTime()); that.setHours(0, 0, 0, 0);
    var diff = Math.round((that - today) / 86400000);
    if (diff <= 0) return '今天复习';
    if (diff === 1) return '明天复习';
    return (d.getMonth() + 1) + '月' + d.getDate() + '日复习';
  }
  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); }
  // 存储里的数据可能被改坏：去掉 null 等非对象条目
  function safeList(fn) { try { var r = fn(); return Array.isArray(r) ? r.filter(function (x) { return x && typeof x === 'object'; }) : []; } catch (e) { return []; } }
  // 笔记字段统一整理成该有的类型，避免坏数据让排序或显示出错（不改动存储本身）
  function notesList() {
    return safeList(ZY.notes.list).map(function (n) {
      return {
        id: n.id, time: Number(n.time) || 0,
        kind: typeof n.kind === 'string' && n.kind ? n.kind : '随笔',
        title: n.title == null ? '' : String(n.title), body: n.body == null ? '' : String(n.body),
        char: typeof n.char === 'string' ? n.char : '', from: n.from
      };
    }).sort(function (a, b) { return b.time - a.time; });
  }
  // 生字本：只保留有字的条目
  function favList() {
    return safeList(ZY.fav.list).filter(function (f) { return typeof f.char === 'string' && f.char; });
  }
  function goChar(c) { ZY.go('bishun', { char: c }); }

  /* ---------------- 我的笔记 ---------------- */
  function buildNotes() {
    var root = h('div', { class: 'zy-stack zy-stack--lg' });
    var filter = '全部';

    // 新建表单
    function chipGroup(selected, onPick) {
      var wrap = h('div', { class: 'zy-row', role: 'group', 'aria-label': '笔记类型' });
      var cur = selected;
      WRITE_KINDS.forEach(function (k) {
        var b = h('button', { type: 'button', class: 'zy-chip', 'aria-pressed': k === cur ? 'true' : 'false',
          onclick: function () {
            cur = k;
            Array.prototype.forEach.call(wrap.children, function (c) { c.setAttribute('aria-pressed', c === b ? 'true' : 'false'); });
            onPick(k);
          } }, k);
        wrap.appendChild(b);
      });
      return wrap;
    }

    var newKind = '随笔';
    var tIn = h('input', { id: 'biji-title', class: 'zy-input', type: 'text', maxlength: '60', placeholder: '比如：今天认识了“休”字' });
    var bIn = h('textarea', { id: 'biji-body', class: 'zy-textarea', rows: '4', placeholder: '写下你的想法、摘抄或发现……' });
    var form = h('form', { class: 'zy-card zy-stack m-biji__form', onsubmit: function (e) {
      e.preventDefault();
      var title = tIn.value.trim(), body = bIn.value.trim();
      if (!title && !body) { ZY.toast('先写点什么再保存吧'); tIn.focus(); return; }
      ZY.notes.add({ kind: newKind, title: title || '（无标题）', body: body, from: 'biji' });
      tIn.value = ''; bIn.value = '';
      ZY.sfx('page'); ZY.toast('已收进笔记本');
    } },
      h('h3', { class: 'zy-h3' }, '写一条新笔记'),
      h('div', { class: 'zy-field' }, h('label', { for: 'biji-title' }, '标题'), tIn),
      h('div', { class: 'zy-field' }, h('label', { for: 'biji-body' }, '内容'), bIn),
      h('div', { class: 'zy-field' }, h('span', { id: 'biji-kind-label' }, '类型'), chipGroup(newKind, function (k) { newKind = k; })),
      h('div', { class: 'zy-row' }, h('button', { type: 'submit', class: 'zy-btn zy-btn--primary' }, '保存笔记'))
    );

    var tip = (ZY.store.persistent && !ZY.store.persistent())
      ? h('p', { class: 'zy-p m-biji__tip', role: 'note' }, h('b', null, '注意：'), '这个浏览器现在不能保存笔记（可能是隐私模式、内嵌页面或存储空间满了），笔记只在这次打开期间有效，关掉页面就没了。写完请点“复制全部笔记”，存到别处。')
      : h('p', { class: 'zy-fine m-biji__tip' }, '笔记保存在这台设备的这个浏览器里，换设备不会跟着走；重要的内容记得复制出来。');

    // 筛选 + 复制
    var filterRow = h('div', { class: 'zy-row', role: 'group', 'aria-label': '按类型筛选' });
    FILTER_KINDS.forEach(function (k) {
      filterRow.appendChild(h('button', { type: 'button', class: 'zy-chip', 'aria-pressed': k === filter ? 'true' : 'false', dataset: { k: k },
        onclick: function () {
          filter = k;
          Array.prototype.forEach.call(filterRow.children, function (c) { c.setAttribute('aria-pressed', c.dataset.k === k ? 'true' : 'false'); });
          renderList();
        } }, k));
    });
    var copyArea = h('div', { class: 'm-biji__copyarea' });
    var copyBtn = h('button', { type: 'button', class: 'zy-btn zy-btn--sm', onclick: copyAll }, '复制全部笔记');
    var list = h('div', { class: 'zy-stack m-biji__list' });

    function notesText() {
      var arr = notesList();
      return arr.map(function (n) {
        var head = '【' + (n.kind || '随笔') + '】' + (n.title || '') + (n.char ? '（' + n.char + '）' : '');
        return head + '\n' + (n.body || '') + '\n' + noteMeta(n);
      }).join('\n\n');
    }
    function copyAll() {
      clear(copyArea);
      var text = notesText();
      if (!text) { ZY.toast('还没有笔记可以复制'); return; }
      function fallback() {
        var ta = h('textarea', { class: 'zy-textarea', readonly: 'readonly', rows: '8', 'aria-label': '全部笔记文本' });
        ta.value = text;
        copyArea.appendChild(h('p', { class: 'zy-muted' }, '没能自动复制。文字已经放在下面的框里：电脑上按 Ctrl+C（苹果电脑按 ⌘+C）复制；手机上长按框里的文字，选“全选”再“复制”。'));
        copyArea.appendChild(ta);
        try { ta.focus(); ta.select(); } catch (e) { /* 忽略 */ }
      }
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () { ZY.toast('全部笔记已复制'); }, fallback);
        } else { fallback(); }
      } catch (e) { fallback(); }
    }

    // 正在编辑的笔记：id -> { t, b, getKind }。列表因 'notes' 事件重画时，用它恢复编辑框里没保存的字
    var editing = {}, keepDrafts = {}; // keepDrafts：被筛选暂时藏起来的编辑草稿

    function noteCard(n, draft) {
      var card = h('article', { class: 'zy-card m-biji__note' });
      function view() {
        delete editing[n.id];
        clear(card);
        var head = h('div', { class: 'zy-row m-biji__notehead' },
          h('span', { class: 'zy-tag' }, n.kind || '随笔'),
          h('h3', { class: 'zy-h3 m-biji__notetitle' }, n.title || '（无标题）'));
        var main = h('div', { class: 'm-biji__notemain' });
        if (n.char) {
          main.appendChild(h('button', { type: 'button', class: 'm-biji__notechar zy-kai', title: '去笔顺堂看“' + n.char + '”怎么写',
            'aria-label': '去笔顺堂看' + n.char + '的笔顺', onclick: function () { goChar(n.char); } }, n.char));
        }
        main.appendChild(h('p', { class: 'zy-p m-biji__notebody' }, n.body || ''));
        var meta = h('div', { class: 'zy-row m-biji__notemeta' },
          h('span', { class: 'zy-muted' }, noteMeta(n)),
          h('span', { class: 'm-biji__spacer' }),
          h('button', { type: 'button', class: 'zy-btn zy-btn--ghost zy-btn--sm', onclick: edit }, '编辑'),
          h('button', { type: 'button', class: 'zy-btn zy-btn--ghost zy-btn--sm', onclick: del }, '删除'));
        card.appendChild(head); card.appendChild(main); card.appendChild(meta);
      }
      function edit(d) {
        d = (d && d.isDraft) ? d : null; // 点“编辑”时传进来的是点击事件，不是草稿
        clear(card);
        var uid = 'biji-edit-' + String(n.id).replace(/[^\w-]/g, '');
        var kind = d ? d.kind : (n.kind || '随笔');
        var t = h('input', { id: uid + '-t', class: 'zy-input', type: 'text', maxlength: '60' }); t.value = d ? d.title : (n.title || '');
        var b = h('textarea', { id: uid + '-b', class: 'zy-textarea', rows: '5' }); b.value = d ? d.body : (n.body || '');
        var kindRow = WRITE_KINDS.indexOf(kind) >= 0 ? h('div', { class: 'zy-field' }, h('span', {}, '类型'), chipGroup(kind, function (k) { kind = k; })) : null;
        editing[n.id] = { t: t, b: b, getKind: function () { return kind; } };
        card.appendChild(h('form', { class: 'zy-stack', onsubmit: function (e) {
          e.preventDefault();
          delete editing[n.id]; // 先退出编辑态，再保存（保存会触发列表重画）
          var patch = { title: t.value.trim() || '（无标题）', body: b.value.trim(), kind: kind };
          ZY.notes.update(n.id, patch);
          // 正常情况下 'notes' 事件会重画整个列表；万一没触发，也先把这张卡片切回查看状态
          n.title = patch.title; n.body = patch.body; n.kind = patch.kind;
          if (card.isConnected) view();
          ZY.toast('已保存修改');
        } },
          h('div', { class: 'zy-field' }, h('label', { for: uid + '-t' }, '标题'), t),
          h('div', { class: 'zy-field' }, h('label', { for: uid + '-b' }, '内容'), b),
          kindRow,
          h('div', { class: 'zy-row' },
            h('button', { type: 'submit', class: 'zy-btn zy-btn--primary zy-btn--sm' }, '保存修改'),
            h('button', { type: 'button', class: 'zy-btn zy-btn--sm', onclick: view }, '取消'))));
        if (!d) { t.focus(); }
        else if (d.focus) {
          var f = d.focus === 'b' ? b : t;
          // 此时卡片还没放回页面，直接 focus 会失效；等它挂上去再把光标放回原处
          setTimeout(function () {
            try { if (f.isConnected) { f.focus(); if (d.sel != null) f.setSelectionRange(d.sel, d.sel); } } catch (e) { /* 忽略 */ }
          }, 0);
        }
      }
      function del() {
        ZY.dialog({ title: '删除这条笔记？', body: '删掉后就找不回来了。', actions: [
          { label: '先不删', value: false },
          { label: '删除', value: true, primary: true }
        ] }).then(function (ok) { if (ok) { ZY.notes.remove(n.id); ZY.toast('已删除'); } });
      }
      if (draft) edit(draft); else view();
      return card;
    }

    function renderList() {
      // 先把正在编辑的内容（含光标位置）存成草稿，重画后原样恢复，避免丢字、失焦
      var drafts = keepDrafts; keepDrafts = {};
      Object.keys(editing).forEach(function (id) {
        var e = editing[id], act = document.activeElement;
        var fk = act === e.t ? 't' : (act === e.b ? 'b' : null);
        var sel = null;
        try { if (fk) sel = (fk === 't' ? e.t : e.b).selectionStart; } catch (er) { sel = null; }
        drafts[id] = { isDraft: true, title: e.t.value, body: e.b.value, kind: e.getKind(), focus: fk, sel: sel };
      });
      editing = {};
      clear(list);
      var all = notesList();
      copyBtn.disabled = !all.length;
      if (!all.length) {
        list.appendChild(h('div', { class: 'zy-empty zy-stack' },
          h('p', { class: 'zy-p' }, '笔记本还是空的。可以这样开始：'),
          h('div', { class: 'zy-row' },
            h('button', { type: 'button', class: 'zy-btn zy-btn--sm', onclick: function () { ZY.go('ziyuan'); } }, '去字源馆收一个字的故事'),
            h('button', { type: 'button', class: 'zy-btn zy-btn--sm', onclick: function () { ZY.go('youxi'); } }, '去游戏园把错题收进来'),
            h('button', { type: 'button', class: 'zy-btn zy-btn--sm', onclick: function () { tIn.focus(); } }, '在这里写一句今天的发现'))));
        return;
      }
      var shown = filter === '全部' ? all : all.filter(function (n) { return n.kind === filter; });
      all.forEach(function (n) { if (drafts[n.id] && shown.indexOf(n) < 0) keepDrafts[n.id] = drafts[n.id]; });
      list.appendChild(h('p', { class: 'zy-muted' }, '共 ' + all.length + ' 条' + (filter === '全部' ? '' : '，“' + filter + '”' + shown.length + ' 条')));
      if (!shown.length) { list.appendChild(h('p', { class: 'zy-empty' }, '这一类还没有笔记。')); return; }
      shown.forEach(function (n) { list.appendChild(noteCard(n, drafts[n.id])); });
    }

    var tipFirst = tip.getAttribute('role') === 'note'; // 存不了时，提醒放到写笔记表单前面，一打开就能看到
    if (tipFirst) root.appendChild(tip);
    root.appendChild(form);
    root.appendChild(h('div', { class: 'zy-stack' },
      h('div', { class: 'zy-row m-biji__listhead' }, h('h2', { class: 'zy-h2' }, '我的笔记'), h('span', { class: 'm-biji__spacer' }), copyBtn),
      tipFirst ? null : tip, filterRow, copyArea, list));
    renderList();
    ZY.on('notes', renderList);
    return root;
  }

  /* ---------------- 生字本 ---------------- */
  function buildFav() {
    var root = h('div', { class: 'zy-stack zy-stack--lg' });
    var reviewBox = h('section', { class: 'zy-card zy-stack m-biji__review', 'aria-label': '今日复习' });
    var gridBox = h('div', { class: 'zy-stack' });
    var queue = null, idx = 0, okCount = 0, lastRound = '';

    function dueList() {
      var end = new Date(); end.setHours(24, 0, 0, 0); // 和格子上的“今天复习”一致：今天之内到期的都算
      return favList().filter(function (f) { return (f.due || 0) < end.getTime(); });
    }

    function renderReview() {
      clear(reviewBox);
      reviewBox.appendChild(h('h2', { class: 'zy-h2' }, '今日复习'));
      if (queue && idx < queue.length) { renderCard(); return; }
      if (queue && queue.length) {
        // 记下这一轮的成绩：之后生字本数据再变化重画时，这句话也不会被冲掉
        lastRound = '这一轮记住了 ' + okCount + ' 个，共 ' + queue.length + ' 个。';
        queue = null;
      }
      var due = dueList();
      if (!favList().length) {
        reviewBox.appendChild(h('p', { class: 'zy-muted' }, '生字本里还没有字，先去加几个吧。'));
      } else if (!due.length) {
        reviewBox.appendChild(h('p', { class: 'zy-p' }, '今天的字都复习完了。' + lastRound));
      } else {
        if (lastRound) reviewBox.appendChild(h('p', { class: 'zy-muted' }, lastRound));
        reviewBox.appendChild(h('p', { class: 'zy-p' }, '有 ' + due.length + ' 个字该复习了。'));
        reviewBox.appendChild(h('div', { class: 'zy-row' }, h('button', { type: 'button', class: 'zy-btn zy-btn--primary', onclick: function () {
          queue = due.map(function (f) { return f.char; }); idx = 0; okCount = 0; renderReview();
        } }, '开始复习')));
      }
    }

    function renderCard() {
      var c = queue[idx];
      var stage = h('div', { class: 'm-biji__stage' }, h('span', { class: 'm-biji__bigchar zy-kai', 'aria-label': '要复习的字：' + c }, c));
      var steps = h('div', { class: 'zy-stack' });
      var bar = h('div', { class: 'zy-progress', 'aria-hidden': 'true' }, h('i', { style: 'width:' + Math.round(idx / queue.length * 100) + '%' }));
      reviewBox.appendChild(h('p', { class: 'zy-muted' }, '第 ' + (idx + 1) + ' 张，共 ' + queue.length + ' 张'));
      reviewBox.appendChild(bar);
      reviewBox.appendChild(stage);
      reviewBox.appendChild(steps);

      function answer(ok) {
        // 复习途中这个字可能已被移出生字本：那就只往下翻，不再给它打卡
        try { if (ZY.fav.has(c)) ZY.fav.review(c, ok); } catch (e) { /* 忽略 */ }
        if (ok) okCount++;
        ZY.sfx(ok ? 'ok' : 'page');
        idx++;
        renderReview();
      }
      steps.appendChild(h('p', { class: 'zy-p' }, '先在心里读一读，再给它组个词。'));
      var showBtn = h('button', { type: 'button', class: 'zy-btn zy-btn--primary', onclick: function () {
        clear(stage);
        stage.appendChild(ZY.ui.tian(c, { size: 180, animate: true }));
        clear(steps);
        steps.appendChild(h('p', { class: 'zy-muted' }, '点一下田字格，就能播放笔顺，可以多看几遍。看完想一想：你记住了吗？'));
        var okBtn = h('button', { type: 'button', class: 'zy-btn zy-btn--primary', onclick: function () { answer(true); } }, '记住了');
        steps.appendChild(h('div', { class: 'zy-row' }, okBtn,
          h('button', { type: 'button', class: 'zy-btn', onclick: function () { answer(false); } }, '还不熟')));
        okBtn.focus();
      } }, '看笔顺');
      steps.appendChild(h('div', { class: 'zy-row' }, showBtn,
        ZY.canSpeak ? h('button', { type: 'button', class: 'zy-btn zy-btn--ghost', onclick: function () { ZY.speak(c); } }, '读一读') : null));
      if (idx > 0) { try { showBtn.focus(); } catch (e) { /* 忽略 */ } } // 翻到下一张时，键盘焦点跟过来
    }

    function renderGrid() {
      clear(gridBox);
      var all = favList().slice().sort(function (a, b) { return (a.due || 0) - (b.due || 0); });
      gridBox.appendChild(h('h2', { class: 'zy-h2' }, '我的生字（' + all.length + ' 个）'));
      if (!all.length) {
        gridBox.appendChild(h('div', { class: 'zy-empty zy-stack' },
          h('p', { class: 'zy-p' }, '在笔顺堂或课本同步里，点“加入生字本”，字就会来到这里。'),
          h('div', { class: 'zy-row' },
            h('button', { type: 'button', class: 'zy-btn zy-btn--sm', onclick: function () { ZY.go('bishun'); } }, '去笔顺堂'),
            h('button', { type: 'button', class: 'zy-btn zy-btn--sm', onclick: function () { ZY.go('keben'); } }, '去课本同步'))));
        return;
      }
      var grid = h('div', { class: 'zy-grid zy-grid--sm m-biji__favgrid' });
      all.forEach(function (f) {
        var lv = Math.max(1, Math.min(5, Math.round(Number(f.level)) || 1));
        var dots = h('span', { class: 'm-biji__dots', role: 'img', 'aria-label': '熟练度 ' + lv + ' / 5' });
        for (var i = 1; i <= 5; i++) dots.appendChild(h('i', { class: i <= lv ? 'is-on' : '' }));
        grid.appendChild(h('div', { class: 'zy-card m-biji__fav' },
          h('button', { type: 'button', class: 'm-biji__favchar zy-kai', 'aria-label': '去笔顺堂看' + f.char, onclick: function () { goChar(f.char); } }, f.char),
          dots,
          h('span', { class: 'zy-fine' }, fmtDay(f.due)),
          h('button', { type: 'button', class: 'zy-btn zy-btn--ghost zy-btn--sm', onclick: function () {
            ZY.fav.toggle(f.char); ZY.toast('“' + f.char + '”已移出生字本');
          } }, '移出生字本')));
      });
      gridBox.appendChild(grid);
    }

    root.appendChild(h('div', { class: 'zy-card zy-card--night m-biji__explain' },
      h('p', { class: 'zy-p' }, '刚学的字忘得最快。隔 1 天、2 天、4 天、7 天、15 天各看一眼，就能记得很牢。'),
      h('p', { class: 'zy-fine' }, '这叫“间隔复习”。每次选“记住了”，下次复习就往后推；选“还不熟”，就从头再来。')));
    root.appendChild(reviewBox);
    root.appendChild(gridBox);
    renderReview(); renderGrid();
    ZY.on('fav', function () {
      renderGrid();
      if (!queue) renderReview(); // 复习进行中不打断
    });
    return root;
  }

  /* ---------------- 学霸笔记 ---------------- */
  function buildCards() {
    var grid = h('div', { class: 'zy-grid' });
    CARDS.forEach(function (c, i) {
      grid.appendChild(h('article', { class: 'zy-card zy-stack m-biji__xb' },
        h('span', { class: 'zy-eyebrow' }, '学霸笔记 ' + (i + 1)),
        h('h3', { class: 'zy-h3' }, c.title),
        h('ul', { class: 'm-biji__xblist' }, c.lines.map(function (l) {
          // “氵—水　扌—手的动作”这类一行多组的：每组不拆行，免得偏旁和意思被折到两行
          if (l.indexOf('　') < 0) return h('li', null, l);
          var parts = [];
          l.split('　').forEach(function (p, j) {
            if (j) parts.push('　');
            parts.push(h('span', { class: 'm-biji__nw' }, p));
          });
          return h('li', null, parts);
        })),
        h('div', { class: 'zy-row' }, h('button', { type: 'button', class: 'zy-btn zy-btn--sm', onclick: function () {
          ZY.notes.add({ kind: '摘抄', title: c.title, body: c.lines.join('\n'), from: 'biji' });
          ZY.sfx('page'); ZY.toast('已抄进我的笔记');
        } }, '抄进我的笔记'))));
    });
    return h('div', { class: 'zy-stack' },
      h('p', { class: 'zy-lead' }, '把最常用的汉字知识整理成小卡片。觉得有用，就抄进自己的笔记本。'), grid);
  }

  /* ---------------- 印章墙 ---------------- */
  function buildSeals() {
    var root = h('div', { class: 'zy-stack' });
    var count = h('p', { class: 'zy-h3 m-biji__sealcount' });
    var wall = h('div', { class: 'zy-grid zy-grid--sm m-biji__wall' });
    function render() {
      var got = {};
      safeList(ZY.seals.list).forEach(function (s) { if (s && s.id) got[s.id] = s; });
      var n = SEALS.filter(function (s) { return got[s.id]; }).length;
      count.textContent = '已集 ' + n + ' / ' + SEALS.length + ' 枚';
      clear(wall);
      SEALS.forEach(function (s) {
        var g = got[s.id];
        // 竖排时一列只放得下 4 个字：5 个字的名字缩小一号排成一列，6 个字以上排成整齐的两列，避免剩一个字单独成列
        var len = Array.from(s.name).length;
        var nameCls = 'm-biji__sealname zy-brush' + (len >= 6 ? ' is-2col' : len === 5 ? ' is-long' : '');
        if (g) {
          var d = new Date(g.time || 0);
          wall.appendChild(h('div', { class: 'm-biji__slot' },
            h('div', { class: 'm-biji__seal is-got', role: 'img', 'aria-label': '已获得印章：' + s.name },
              h('span', { class: nameCls }, s.name)),
            h('span', { class: 'zy-fine' }, g.time ? (d.getMonth() + 1) + '月' + d.getDate() + '日获得' : '已获得')));
        } else {
          wall.appendChild(h('div', { class: 'm-biji__slot' },
            h('div', { class: 'm-biji__seal', role: 'img', 'aria-label': '未获得印章：' + s.name },
              h('span', { class: nameCls }, s.name)),
            h('span', { class: 'zy-fine' }, s.how)));
        }
      });
    }
    root.appendChild(count);
    root.appendChild(h('p', { class: 'zy-muted' }, '在各个展馆里完成挑战，就能得到朱砂印章。'));
    root.appendChild(wall);
    render();
    ZY.on('seals', render);
    return root;
  }

  /* ---------------- 挂载 ---------------- */
  var tabsEl = null;
  ZY.register({
    id: 'biji',
    mount: function (el) {
      var panes = {
        notes: buildNotes(),
        fav: buildFav(),
        cards: buildCards(),
        seals: buildSeals()
      };
      var body = h('div', { class: 'm-biji__pane' });
      Object.keys(panes).forEach(function (k) { panes[k].hidden = k !== 'notes'; body.appendChild(panes[k]); });
      var tabs = ZY.ui.tabs([
        { id: 'notes', label: '我的笔记' },
        { id: 'fav', label: '生字本' },
        { id: 'cards', label: '学霸笔记' },
        { id: 'seals', label: '印章墙' }
      ], function (id) {
        Object.keys(panes).forEach(function (k) { panes[k].hidden = k !== id; });
      }, 'notes');
      tabsEl = tabs; // 用闭包变量保存，不依赖 this 的指向
      el.appendChild(h('div', { class: 'zy-stack zy-stack--lg' }, tabs, body));
    },
    show: function (params) {
      if (params && params.tab && tabsEl && tabsEl.select) {
        try { tabsEl.select(params.tab); } catch (e) { /* 忽略 */ }
      }
    }
  });
})();
