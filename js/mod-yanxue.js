/* 研学营 yanxue：小小研究员 / 汉字 × 各学科 / 我当小老师 / 没有标准答案 */
(function () {
  'use strict';
  var ZY = window.ZY, h = ZY.h;

  // ---------- 小工具 ----------
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  // label 关联：用 htmlFor 属性直接设置，不依赖 ZY.h 对 for 的处理
  function labelFor(id, text, cls) {
    var lab = h('label', cls ? { class: cls } : {}, text);
    lab.htmlFor = id;
    return lab;
  }
  function field(id, labelText, control, hint) {
    return h('div', { class: 'zy-field' },
      labelFor(id, labelText),
      control,
      hint ? h('span', { class: 'zy-fine' }, hint) : null);
  }
  function str(v) { return typeof v === 'string' ? v : ''; }
  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); }

  // ================= 1. 小小研究员 =================
  var TOPICS = [
    { id: 'sign', label: '街头招牌用字调查', subject: '街头招牌用字情况' },
    { id: 'typo', label: '作业本里的错别字', subject: '作业本里的错别字' },
    { id: 'name', label: '我的姓氏从哪里来', subject: '我的姓氏的来历' },
    { id: 'dialect', label: '家乡话里的有趣说法', subject: '家乡话里的有趣说法' },
    { id: 'own', label: '自己定题目', subject: '' }
  ];
  var METHODS = [
    { id: 'book', label: '查书和字典' },
    { id: 'ask', label: '请教老师长辈' },
    { id: 'look', label: '实地观察记录' },
    { id: 'net', label: '在家长陪同下上网查' }
  ];
  var STEPS = ['选题', '我的问题', '我的方法', '记录表', '结论和建议', '生成报告'];

  function defaultDraft() {
    return { step: 0, topic: '', own: '', questions: ['', '', ''], methods: [], rows: [{ where: '', what: '', fix: '' }], conclusion: '' };
  }
  function loadDraft() {
    var d = ZY.store.get('yanxue.draft', null);
    var base = defaultDraft();
    if (!d || typeof d !== 'object' || Array.isArray(d)) return base;
    for (var k in base) { if (d[k] === undefined || d[k] === null) d[k] = base[k]; }
    function str(v) { return typeof v === 'string' ? v : ''; }
    // 旧草稿或被改坏的数据：统一整理成字符串，避免后面 .trim() 出错
    d.topic = str(d.topic); d.own = str(d.own); d.conclusion = str(d.conclusion);
    if (!Array.isArray(d.questions)) d.questions = base.questions;
    d.questions = d.questions.slice(0, 3).map(str);
    while (d.questions.length < 3) d.questions.push('');
    if (!Array.isArray(d.methods)) d.methods = [];
    if (!Array.isArray(d.rows) || !d.rows.length) d.rows = base.rows;
    d.rows = d.rows.map(function (r) {
      r = r && typeof r === 'object' ? r : {};
      return { where: str(r.where), what: str(r.what), fix: str(r.fix) };
    });
    d.step = Math.max(0, Math.min(STEPS.length - 1, d.step | 0));
    return d;
  }

  function subjectOf(d) {
    if (d.topic === 'own') return (d.own || '').trim().replace(/^关于/, '').replace(/的研究(报告)?$/, '');
    for (var i = 0; i < TOPICS.length; i++) if (TOPICS[i].id === d.topic) return TOPICS[i].subject;
    return '';
  }

  function buildReport(d) {
    var subj = subjectOf(d) || '（题目还没定）';
    var nums = ['1', '2', '3'];
    var lines = [];
    lines.push('关于' + subj + '的研究报告');
    lines.push('');
    lines.push('一、问题的提出');
    var qs = d.questions.filter(function (q) { return q && q.trim(); });
    if (qs.length) qs.forEach(function (q, i) { lines.push(nums[i] + '. ' + q.trim()); });
    else lines.push('（还没有写下问题）');
    lines.push('');
    lines.push('二、研究方法');
    var ms = METHODS.filter(function (m) { return d.methods.indexOf(m.id) > -1; }).map(function (m) { return m.label; });
    lines.push(ms.length ? ms.join('、') + '。' : '（还没有选择方法）');
    lines.push('');
    lines.push('三、资料整理');
    var rows = d.rows.filter(function (r) { return (r.where + r.what + r.fix).trim(); });
    if (rows.length) {
      rows.forEach(function (r, i) {
        lines.push((i + 1) + '. 在哪里发现：' + (r.where.trim() || '—') +
          '；看到的写法或现象：' + (r.what.trim() || '—') +
          '；正确写法或我的解释：' + (r.fix.trim() || '—') + '。');
      });
    } else lines.push('（记录表还是空的）');
    lines.push('');
    lines.push('四、研究结论');
    lines.push((d.conclusion || '').trim() || '（还没有写结论）');
    return lines.join('\n');
  }

  function buildResearcher() {
    var d = loadDraft();
    var root = h('div', { class: 'zy-stack yx-wizard' });
    var save = function () { ZY.store.set('yanxue.draft', d); };

    var stepper = h('ol', { class: 'yx-steps', 'aria-label': '研究步骤' });
    var body = h('div', { class: 'zy-card yx-stepbody' });
    var nav = h('div', { class: 'zy-row yx-nav' });

    function go(n) {
      d.step = Math.max(0, Math.min(STEPS.length - 1, n));
      save(); render();
      ZY.sfx('page');
      var t = body.querySelector('input,textarea') || body.querySelector('button');
      if (t && t.focus) { try { t.focus({ preventScroll: true }); } catch (e) { t.focus(); } }
    }

    function renderStepper() {
      clear(stepper);
      STEPS.forEach(function (s, i) {
        var btn = h('button', {
          class: 'yx-step' + (i === d.step ? ' is-on' : '') + (i < d.step ? ' is-done' : ''),
          'aria-label': '第 ' + (i + 1) + ' 步：' + s,
          onclick: function () { go(i); }
        }, h('span', { class: 'yx-step__n' }, String(i + 1)), h('span', { class: 'yx-step__t' }, s));
        // 不把 null 交给 ZY.h，只在当前步骤上手动设置
        if (i === d.step) btn.setAttribute('aria-current', 'step');
        stepper.appendChild(h('li', {}, btn));
      });
    }

    function stepTopic() {
      var wrap = h('div', { class: 'zy-stack' },
        h('h3', { class: 'zy-h3' }, '① 选一个题目'),
        h('p', { class: 'zy-muted' }, '挑一个你真的好奇的问题，研究起来才有劲。'));
      var row = h('div', { class: 'zy-row', role: 'group', 'aria-label': '研究题目' });
      var ownBox = h('div', {});
      TOPICS.forEach(function (t) {
        var chip = h('button', {
          class: 'zy-chip', id: 'yanxue-topic-' + t.id, 'aria-pressed': d.topic === t.id ? 'true' : 'false',
          onclick: function () {
            d.topic = t.id; save();
            Array.prototype.forEach.call(row.children, function (b) { b.setAttribute('aria-pressed', b === chip ? 'true' : 'false'); });
            renderOwn();
          }
        }, t.label);
        row.appendChild(chip);
      });
      function renderOwn() {
        clear(ownBox);
        if (d.topic !== 'own') return;
        var inp = h('input', { class: 'zy-input', id: 'yanxue-own-topic', type: 'text', maxlength: '40', placeholder: '例如：小区里的错别字', value: d.own });
        inp.addEventListener('input', function () { d.own = inp.value; save(); });
        ownBox.appendChild(field('yanxue-own-topic', '我的题目：关于……的研究', inp));
      }
      renderOwn();
      wrap.appendChild(row);
      wrap.appendChild(ownBox);
      return wrap;
    }

    function stepQuestions() {
      var wrap = h('div', { class: 'zy-stack' },
        h('h3', { class: 'zy-h3' }, '② 我想弄明白的问题'),
        h('p', { class: 'zy-muted' }, '写 1 到 3 个就够了。问题越具体，越好研究。'));
      var eg = ['例如：街上的招牌里有没有写错的字？', '例如：哪些字最容易写错？', '例如：写错的原因是什么？'];
      [0, 1, 2].forEach(function (i) {
        var id = 'yanxue-q' + (i + 1);
        var inp = h('input', { class: 'zy-input', id: id, type: 'text', maxlength: '80', placeholder: eg[i], value: d.questions[i] || '' });
        inp.addEventListener('input', function () { d.questions[i] = inp.value; save(); });
        wrap.appendChild(field(id, '问题 ' + (i + 1) + (i === 0 ? '' : '（可不填）'), inp));
      });
      return wrap;
    }

    function stepMethods() {
      var wrap = h('div', { class: 'zy-stack' },
        h('h3', { class: 'zy-h3' }, '③ 我用的方法'),
        h('p', { class: 'zy-muted' }, '可以多选。'));
      var list = h('div', { class: 'yx-checks' });
      METHODS.forEach(function (m) {
        var id = 'yanxue-method-' + m.id;
        var cb = h('input', { type: 'checkbox', id: id });
        cb.checked = d.methods.indexOf(m.id) > -1;
        cb.addEventListener('change', function () {
          var at = d.methods.indexOf(m.id);
          if (cb.checked && at < 0) d.methods.push(m.id);
          if (!cb.checked && at > -1) d.methods.splice(at, 1);
          save();
        });
        list.appendChild(h('div', { class: 'yx-check' }, cb, labelFor(id, m.label)));
      });
      wrap.appendChild(list);
      wrap.appendChild(h('p', { class: 'zy-seal yx-safe' }, '外出调查请和家长或同学一起。'));
      return wrap;
    }

    function stepTable() {
      var wrap = h('div', { class: 'zy-stack' },
        h('h3', { class: 'zy-h3' }, '④ 记录表'),
        h('p', { class: 'zy-muted' }, '每发现一处，就添一行。'));
      var list = h('div', { class: 'zy-stack yx-rows' });
      function renderRows() {
        clear(list);
        d.rows.forEach(function (r, i) {
          var n = i + 1;
          function inp(key, lab, ph) {
            var id = 'yanxue-row' + n + '-' + key;
            var el = h('input', { class: 'zy-input', id: id, type: 'text', maxlength: '80', placeholder: ph, value: r[key] || '' });
            el.addEventListener('input', function () { r[key] = el.value; save(); });
            return field(id, lab, el);
          }
          list.appendChild(h('div', { class: 'yx-row' },
            h('div', { class: 'yx-row__head' },
              h('span', { class: 'zy-eyebrow' }, '第 ' + n + ' 条'),
              h('button', {
                class: 'zy-btn zy-btn--ghost zy-btn--sm', 'aria-label': '删除第 ' + n + ' 条记录',
                onclick: function () {
                  d.rows.splice(i, 1);
                  if (!d.rows.length) d.rows.push({ where: '', what: '', fix: '' });
                  save(); renderRows();
                  // 删除后把焦点放到“添加一行”按钮，键盘用户不会迷路
                  var add = wrap.querySelector('#yanxue-add-row');
                  if (add) add.focus();
                  ZY.toast('已删除第 ' + n + ' 条');
                }
              }, '删除这一行')),
            h('div', { class: 'yx-row__grid' },
              inp('where', '在哪里发现', '例如：学校门口的小吃店'),
              inp('what', '看到的写法或现象', '例如：“饺子”写成“交子”'),
              inp('fix', '正确写法或我的解释', '例如：应写“饺子”'))));
        });
      }
      renderRows();
      wrap.appendChild(list);
      wrap.appendChild(h('div', { class: 'zy-row' }, h('button', {
        class: 'zy-btn', id: 'yanxue-add-row',
        onclick: function () {
          d.rows.push({ where: '', what: '', fix: '' }); save(); renderRows();
          var last = list.lastChild && list.lastChild.querySelector('input');
          if (last) last.focus();
        }
      }, '＋ 添加一行')));
      return wrap;
    }

    function stepConclusion() {
      var ta = h('textarea', { class: 'zy-textarea', id: 'yanxue-conclusion', rows: '5', maxlength: '600',
        placeholder: '例如：街头招牌大多数用字规范，但也有少数写错或乱用繁体字。建议店主……' });
      ta.value = d.conclusion;
      ta.addEventListener('input', function () { d.conclusion = ta.value; save(); });
      return h('div', { class: 'zy-stack' },
        h('h3', { class: 'zy-h3' }, '⑤ 我的结论和建议'),
        h('p', { class: 'zy-muted' }, '根据记录表，说说你发现了什么，再提一两条建议。'),
        field('yanxue-conclusion', '结论和建议', ta));
    }

    function stepReport() {
      var text = buildReport(d);
      var pre = h('pre', { class: 'yx-report', id: 'yanxue-report', tabindex: '0', 'aria-label': '研究报告预览' });
      pre.textContent = text;
      // 至少定了题目、写了一个问题，才算真的做了研究：空草稿直接点到第 6 步不发章，并提示缺什么
      var missing = [];
      if (!subjectOf(d)) missing.push('题目（第 1 步）');
      if (!d.questions.some(function (q) { return q && q.trim(); })) missing.push('至少一个问题（第 2 步）');
      var hint = missing.length
        ? h('p', { class: 'zy-p yx-missing', role: 'status' }, '还差：' + missing.join('、') + '。补上以后再来生成报告，就能得到“小小研究员”印章。')
        : null;
      // award 自己会播盖章音效，这里不再重复播放
      if (!missing.length) ZY.seals.award('yanxue-report', '小小研究员');
      function selectPre() {
        try {
          var range = document.createRange();
          range.selectNodeContents(pre);
          var sel = window.getSelection();
          sel.removeAllRanges(); sel.addRange(range);
        } catch (e) { /* 忽略 */ }
      }
      function fallback() {
        selectPre();
        // 新接口不可用（如 file:// 或沙盒里）时，试试老办法复制选中的文字
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
        ZY.toast(ok ? '报告已复制' : '已帮你选中全文，请长按或按 Ctrl+C（苹果电脑按 ⌘+C）复制');
      }
      return h('div', { class: 'zy-stack' },
        h('h3', { class: 'zy-h3' }, '⑥ 我的研究报告'),
        h('p', { class: 'zy-muted' }, '这是按课本范例的格式排好的。想改哪里，点上面的步骤回去改就行。'),
        hint,
        h('div', { class: 'zy-card yx-paper' }, pre),
        h('div', { class: 'zy-row' },
          h('button', {
            class: 'zy-btn zy-btn--primary', id: 'yanxue-copy',
            onclick: function () {
              try {
                if (navigator.clipboard && navigator.clipboard.writeText) {
                  navigator.clipboard.writeText(text).then(function () { ZY.toast('报告已复制'); }, fallback);
                } else fallback();
              } catch (e) { fallback(); }
            }
          }, '复制报告'),
          h('button', {
            class: 'zy-btn', id: 'yanxue-save-report',
            onclick: function () {
              ZY.notes.add({ kind: '研究', title: text.split('\n')[0], body: text, from: 'yanxue' });
              ZY.toast('已收进笔记本');
            }
          }, '收进笔记本'),
          h('button', {
            class: 'zy-btn zy-btn--ghost', id: 'yanxue-new',
            onclick: function () {
              ZY.dialog({ title: '开始新的研究？', body: '现在的草稿会被清空。', actions: [
                { label: '先不了', value: false }, { label: '清空重来', value: true, primary: true }] })
                .then(function (ok) { if (ok) { d = defaultDraft(); go(0); } });
            }
          }, '开始新研究')));
    }

    var builders = [stepTopic, stepQuestions, stepMethods, stepTable, stepConclusion, stepReport];
    function render() {
      renderStepper();
      clear(body);
      body.appendChild(builders[d.step]());
      clear(nav);
      if (d.step > 0) nav.appendChild(h('button', { class: 'zy-btn', onclick: function () { go(d.step - 1); } }, '上一步'));
      if (d.step < STEPS.length - 1) nav.appendChild(h('button', {
        class: 'zy-btn zy-btn--primary', onclick: function () { go(d.step + 1); }
      }, d.step === STEPS.length - 2 ? '生成研究报告' : '下一步'));
      nav.appendChild(h('span', { class: 'zy-fine' }, '草稿会自动保存，刷新也不会丢。'));
    }

    root.appendChild(h('p', { class: 'zy-lead' }, '像语文课本“遨游汉字王国”综合性学习那样，做一个关于汉字的小研究，最后写成一份简单的研究报告。'));
    root.appendChild(stepper);
    root.appendChild(body);
    root.appendChild(nav);
    render();
    return root;
  }

  // ================= 2. 汉字 × 各学科 =================
  function taskCard(eyebrow, title, intro, inner) {
    return h('article', { class: 'zy-card yx-task' },
      h('span', { class: 'zy-eyebrow' }, eyebrow),
      h('h3', { class: 'zy-h3' }, title),
      intro ? h('p', { class: 'zy-p' }, intro) : null,
      inner);
  }

  function cardMath() {
    // 以黑体印刷字形为准、没有争议的左右对称字（“山”“丰”在不同字体里两边略有差别，已去掉）
    var SYM = '中田日十口目王工土回'.split('');
    // 明显不对称的字（“火”的两点在黑体里看着接近对称，容易引起争论，换成“七”）
    // “水”撇捺不严格对称、容易引起争论，换成明显不对称的“马”
    var ASYM = '马七月手力女'.split('');
    // 16 个字：10 个对称 + 6 个不对称，打乱顺序
    var chars = shuffle(SYM.concat(ASYM));
    var found = 0;
    var msg = h('p', { class: 'zy-muted', 'aria-live': 'polite' }, '左右对称的字一共有 ' + SYM.length + ' 个，找到了 0 个。');
    var grid = h('div', { class: 'yx-chargrid' });
    chars.forEach(function (c) {
      var b = h('button', { class: 'yx-char', 'aria-label': c, onclick: function () {
        if (b.getAttribute('aria-disabled') === 'true') return;
        if (SYM.indexOf(c) > -1) {
          b.classList.add('is-ok'); b.setAttribute('aria-disabled', 'true'); found++; ZY.sfx('ok');
          msg.textContent = found === SYM.length ? '全找到了。对折一下，左右两边能重合，就是左右对称。' : '左右对称的字一共有 ' + SYM.length + ' 个，找到了 ' + found + ' 个。';
        } else {
          b.classList.add('is-bad'); ZY.sfx('bad');
          msg.textContent = '“' + c + '”左右两边不一样' + (found === SYM.length ? '。对称的字你已经全找到了。' : '，再看看别的。');
          setTimeout(function () { b.classList.remove('is-bad'); }, 700);
        }
      } }, c);
      grid.appendChild(b);
    });
    return taskCard('× 数学', '对称的字', '数学课学过轴对称。点出左右对称的字。（以这里显示的黑体印刷字为准，看大体形状，手写体不算。）',
      h('div', { class: 'zy-stack' }, grid, msg));
  }

  function cardScience() {
    var TERMS = ['立春', '雨水', '惊蛰', '春分', '清明', '谷雨', '立夏', '小满', '芒种', '夏至', '小暑', '大暑',
      '立秋', '处暑', '白露', '秋分', '寒露', '霜降', '立冬', '小雪', '大雪', '冬至', '小寒', '大寒'];
    var RAIN = ['雨水', '谷雨', '白露', '寒露', '霜降', '小雪', '大雪'];
    var found = 0;
    var msg = h('p', { class: 'zy-muted', 'aria-live': 'polite' }, '一共有 ' + RAIN.length + ' 个，找到了 0 个。');
    var grid = h('div', { class: 'yx-terms' });
    TERMS.forEach(function (t) {
      var b = h('button', { class: 'zy-chip', onclick: function () {
        if (b.getAttribute('aria-disabled') === 'true') return;
        if (RAIN.indexOf(t) > -1) {
          b.classList.add('is-ok'); b.setAttribute('aria-pressed', 'true'); b.setAttribute('aria-disabled', 'true'); found++; ZY.sfx('ok');
          msg.textContent = found === RAIN.length
            ? '全找到了。雨字头的字，比如雨、雪、霜、露、雷、雾，意思大多和天气有关。'
            : '一共有 ' + RAIN.length + ' 个，找到了 ' + found + ' 个。';
        } else {
          ZY.sfx('bad'); b.classList.add('is-bad');
          msg.textContent = '“' + t + '”里没有雨字头的字' + (found === RAIN.length ? '。带雨字头的你已经全找到了。' : '。');
          setTimeout(function () { b.classList.remove('is-bad'); }, 700);
        }
      } }, t);
      grid.appendChild(b);
    });
    return taskCard('× 科学', '节气里的雨字头', '二十四节气记录了一年里天气和物候的变化。点出名字里带“雨字头”的节气（“雨”字本身也算）。',
      h('div', { class: 'zy-stack' }, grid, msg));
  }

  function cardHistory() {
    var RIGHT = ['甲骨', '青铜器', '竹简木牍', '丝帛', '纸'];
    var order = shuffle(RIGHT);
    while (order.join() === RIGHT.join()) order = shuffle(RIGHT);
    var list = h('ol', { class: 'yx-order' });
    var msg = h('p', { class: 'zy-muted', 'aria-live': 'polite' }, '用“上移”“下移”排一排，大致最早的放最上面。排对了，这里会告诉你。');
    function move(i, dir) {
      var j = i + dir;
      if (j < 0 || j >= order.length) return;
      var t = order[i]; order[i] = order[j]; order[j] = t;
      ZY.sfx('pluck'); render(i, j);
    }
    function render(from, to) {
      clear(list);
      var done = order.join() === RIGHT.join();
      order.forEach(function (name, i) {
        var up = h('button', { class: 'zy-btn zy-btn--sm', 'aria-label': '把' + name + '上移', onclick: function () { move(i, -1); } }, '上移');
        var down = h('button', { class: 'zy-btn zy-btn--sm', 'aria-label': '把' + name + '下移', onclick: function () { move(i, 1); } }, '下移');
        up.disabled = i === 0 || done;
        down.disabled = i === order.length - 1 || done;
        list.appendChild(h('li', { class: 'yx-order__item' + (done ? ' is-ok' : '') },
          h('span', { class: 'yx-order__name zy-kai' }, name),
          h('span', { class: 'yx-order__btns' }, up, down)));
      });
      if (to !== undefined) {
        var li = list.children[to];
        var bs = li ? li.querySelectorAll('button') : [];
        // 优先聚焦同方向按钮；到顶/到底被禁用时，改聚焦另一个，避免键盘焦点丢失
        var btn = to < from ? (bs[0] && !bs[0].disabled ? bs[0] : bs[1]) : (bs[1] && !bs[1].disabled ? bs[1] : bs[0]);
        if (btn && !btn.disabled) btn.focus();
        else if (done) { msg.setAttribute('tabindex', '-1'); msg.focus(); }
      }
      if (done) {
        ZY.sfx('ok');
        msg.textContent = '排对了。其中有些材料曾经同时使用，这里排的是大致先后。有了又轻又便宜的纸，知识才传得更远。（三年级下册《纸的发明》）';
      }
    }
    render();
    return taskCard('× 历史', '字写在哪儿', '古人把字写在不同的东西上。按出现的大致先后排一排。',
      h('div', { class: 'zy-stack' }, list, msg));
  }

  function cardIT() {
    var inp = h('input', { class: 'zy-input', id: 'yanxue-code-input', type: 'text', maxlength: '4', value: '字', autocomplete: 'off' });
    var out = h('p', { class: 'yx-code', 'aria-live': 'polite' });
    function show() {
      var chars = Array.from(inp.value.trim());
      if (!chars.length) { out.textContent = '先输入一个汉字。'; return; }
      var c = chars[0];
      var cp = c.codePointAt(0);
      var hex = cp.toString(16).toUpperCase();
      while (hex.length < 4) hex = '0' + hex;
      // 粗略判断是不是汉字（含生僻字所在的扩展区，码位可能是 5 位，如 U+20000）
      var han = (cp >= 0x3400 && cp <= 0x9FFF) || (cp >= 0xF900 && cp <= 0xFAFF) || (cp >= 0x20000 && cp <= 0x3FFFF);
      out.textContent = c + ' → U+' + hex + '（十进制：' + cp + '）' + (han ? '' : '　这好像不是汉字');
    }
    inp.addEventListener('input', function (e) { if (!e.isComposing) show(); });
    inp.addEventListener('compositionend', show);
    show();
    return taskCard('× 信息科技', '汉字的身份证', '电脑里每个字都有一个编号，叫“码位”，就像字的身份证号。',
      h('div', { class: 'zy-stack' },
        field('yanxue-code-input', '输入一个汉字', inp),
        out,
        h('p', { class: 'zy-fine' }, '这套编号叫 Unicode（统一码），现在世界上绝大多数电脑和手机都用它。'),
        h('p', { class: 'zy-p' }, '王选院士主持研制了汉字激光照排系统，让汉字印刷告别了“铅与火”的铅字排版。')));
  }

  function cardMusic() {
    var NOTES = [
      { c: '宫', py: 'gōng', s: 'do', k: 'gong' }, { c: '商', py: 'shāng', s: 're', k: 'shang' }, { c: '角', py: 'jué', s: 'mi', k: 'jue' },
      { c: '徵', py: 'zhǐ', s: 'sol', k: 'zhi' }, { c: '羽', py: 'yǔ', s: 'la', k: 'yu' }];
    var row = h('div', { class: 'yx-notes' });
    var tip = h('p', { class: 'zy-muted', 'aria-live': 'polite' }, (ZY.audio && ZY.audio.supported && !ZY.audio.supported()) ? '这台设备放不出声音，点一点可以看看每个音的读法。' : '点一点，听听五个音。');
    NOTES.forEach(function (n) {
      row.appendChild(h('button', { class: 'yx-note', 'aria-label': n.c + '，' + n.py + '，' + n.s, onclick: function () {
        // ZY.sfx('pluck') 只会随机弹一个音；音频模块若提供 ZY.audio.note 就弹对应的那个音
        try {
          if (ZY.audio && typeof ZY.audio.note === 'function') ZY.audio.note(n.k); else ZY.sfx('pluck');
        } catch (e) { /* 静默 */ }
        var mute = ZY.audio && typeof ZY.audio.supported === 'function' && !ZY.audio.supported() ? '（这台设备暂时放不出声音。）' : '';
        tip.textContent = mute + (n.c === '角' ? '“角”在这里读 jué，不读 jiǎo。'
          : n.c === '徵' ? '“徵”在这里读 zhǐ，不读 zhēng。'
          : n.c + '（' + n.py + '）相当于简谱里的 ' + n.s + '。');
      } },
        h('span', { class: 'zy-pinyin' }, n.py),
        h('span', { class: 'yx-note__c zy-kai' }, n.c),
        h('span', { class: 'zy-fine' }, n.s)));
    });
    return taskCard('× 音乐', '宫商角徵羽', '古人用五个字给五个音起名字，叫“五音”。',
      h('div', { class: 'zy-stack' }, row, tip,
        h('p', { class: 'zy-fine' }, '网站右下角的背景音乐，就是用这五个音编的。')));
  }

  function cardArt() {
    return taskCard('× 美术', '方寸之间刻汉字', '印章常常是把字刻在小小的石头上，再印到纸上。书法、国画上常常盖着红红的印章。',
      h('div', { class: 'zy-row' }, h('button', { class: 'zy-btn zy-btn--primary', onclick: function () { ZY.go('gongfang'); } }, '去创意工坊刻一方印')));
  }

  function buildSubjects() {
    return h('div', { class: 'zy-stack' },
      h('p', { class: 'zy-lead' }, '汉字不只在语文课里。到数学、科学、历史、信息科技、音乐、美术课上找找它。'),
      h('div', { class: 'zy-grid yx-tasks' }, cardMath(), cardScience(), cardHistory(), cardIT(), cardMusic(), cardArt()));
  }

  // ================= 3. 我当小老师 =================
  var TEACH = [
    { t: '给家人讲讲“休”为什么是人靠着树。', char: '休' },
    { t: '教弟弟妹妹写“火”的笔顺。', char: '火', bishun: true },
    { t: '讲讲“清、晴、睛、请、情”这五个字有什么相同和不同。' },
    { t: '告诉爸爸妈妈“清平乐”的“乐”怎么读、为什么。' },
    { t: '讲讲为什么很多表示颜色的字都带“丝”（绞丝旁“纟”或底下的“糸”，比如红、绿、紫）。' },
    { t: '给家人讲讲“日”“月”这两个字最早是怎么画出来的。', char: '日' },
    { t: '讲讲“木、林、森”三个字有什么关系。', char: '林' },
    { t: '教家人认几个雨字头的字，说说它们为什么大多和天气有关。' },
    { t: '讲讲“采”字：上面的“爫”（爪字头，像一只手）和下面的“木”合起来是什么意思。', char: '采' },
    { t: '讲讲为什么“妈”是女字旁，又读 mā。' },
    { t: '讲讲“从”和“众”为什么都是用“人”拼出来的。', char: '众' },
    { t: '讲一讲“仓颉造字”的传说，记得告诉对方这是传说。' }
  ];

  function buildTeacher() {
    var current = null, lastIdx = -1, bag = [];
    var cardBox = h('div', { class: 'zy-card zy-card--night yx-teachcard', 'aria-live': 'polite' },
      h('p', { class: 'zy-muted' }, '点下面的按钮，抽一张任务卡。'));
    var cbs = [
      { id: 'yanxue-teach-told', label: '我讲了' },
      { id: 'yanxue-teach-got', label: '对方听懂了' },
      { id: 'yanxue-teach-asked', label: '对方问了我一个问题' }
    ].map(function (c) { var el = h('input', { type: 'checkbox', id: c.id }); return { el: el, node: h('div', { class: 'yx-check' }, el, labelFor(c.id, c.label)) }; });
    var ta = h('textarea', { class: 'zy-textarea', id: 'yanxue-teach-question', rows: '3', maxlength: '300', placeholder: '对方问了什么？你是怎么回答的？' });

    function draw() {
      var i;
      // 洗牌抽法：一轮 12 张都抽到才重新洗，且新一轮第一张不和上一张相同
      if (!bag.length) { bag = shuffle(TEACH.map(function (x, k) { return k; })); if (bag[bag.length - 1] === lastIdx && bag.length > 1) bag.unshift(bag.pop()); }
      i = bag.pop();
      lastIdx = i; current = TEACH[i];
      ZY.sfx('page');
      clear(cardBox);
      cardBox.appendChild(h('span', { class: 'zy-eyebrow' }, '任务卡'));
      cardBox.appendChild(h('p', { class: 'yx-teachcard__t' }, current.t));
      if (current.char) {
        cardBox.appendChild(h('div', { class: 'zy-row' },
          current.bishun
            ? h('button', { class: 'zy-btn zy-btn--sm', onclick: function () { ZY.go('bishun', { char: current.char }); } }, '先去笔顺堂看看“' + current.char + '”')
            : h('button', { class: 'zy-btn zy-btn--sm', onclick: function () { ZY.go('ziyuan', { char: current.char }); } }, '先去字源馆查查“' + current.char + '”')));
      }
      cbs.forEach(function (c) { c.el.checked = false; });
      ta.value = '';
    }

    function saveIt() {
      if (!current) { ZY.toast('先抽一张任务卡'); return; }
      var done = cbs.filter(function (c) { return c.el.checked; }).map(function (c) { return c.node.textContent; });
      var body = '任务：' + current.t + '\n完成情况：' + (done.length ? done.join('、') : '还没开始') +
        (ta.value.trim() ? '\n对方问了：' + ta.value.trim() : '');
      ZY.notes.add({ kind: '随笔', title: '我当小老师', body: body, char: current.char || '', from: 'yanxue' });
      ZY.toast('已收进笔记本');
      // 真的讲过了才发印章
      if (cbs[0].el.checked) ZY.seals.award('yanxue-teach', '小先生');
    }

    return h('div', { class: 'zy-stack' },
      h('p', { class: 'zy-lead' }, '能把一个知识讲给别人听，自己才算真懂。这个办法叫“费曼学习法”。'),
      h('div', { class: 'zy-row' }, h('button', { class: 'zy-btn zy-btn--seal', id: 'yanxue-draw', onclick: draw }, '抽一张任务卡')),
      cardBox,
      h('div', { class: 'zy-card zy-stack' },
        h('div', { class: 'yx-checks' }, cbs.map(function (c) { return c.node; })),
        field('yanxue-teach-question', '对方问了什么', ta),
        h('div', { class: 'zy-row' }, h('button', { class: 'zy-btn zy-btn--primary', id: 'yanxue-teach-save', onclick: saveIt }, '收进笔记本'))));
  }

  // ================= 4. 没有标准答案 =================
  var OPEN = [
    '如果给“手机”造一个字，你会怎么造？',
    '你觉得“笑”像不像在笑，“哭”像不像在哭？为什么？',
    '假如世界上没有汉字，我们的生活会变成什么样？',
    '你最喜欢哪个字的样子？为什么？',
    '汉字写了三千多年还在用，你觉得靠的是什么？',
    '现在用手机、电脑就能打字，我们还需要用笔写字吗？',
    '如果能给一个字换个样子，你想改哪个字？怎么改？',
    '给你的名字里的一个字画一幅画，你会画什么？'
  ];

  function buildOpen() {
    var saved = ZY.store.get('yanxue.open', {});
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) saved = {};
    // 第 8 题已换成新题目：清掉旧题留下的回答，免得答非所问
    if (!saved.v2) { delete saved[7]; saved.v2 = true; ZY.store.set('yanxue.open', saved); }
    var grid = h('div', { class: 'zy-grid' });
    OPEN.forEach(function (q, i) {
      var id = 'yanxue-open-' + (i + 1);
      var ta = h('textarea', { class: 'zy-textarea', id: id, rows: '4', maxlength: '500', placeholder: '写下你的想法……' });
      ta.value = typeof saved[i] === 'string' ? saved[i] : '';
      ta.addEventListener('input', function () { saved[i] = ta.value; ZY.store.set('yanxue.open', saved); });
      var kept = ''; // 刚收进笔记本的那段话：没有改动就再点，不重复存
      grid.appendChild(h('article', { class: 'zy-card zy-stack yx-open' },
        h('span', { class: 'zy-eyebrow' }, '问题 ' + (i + 1)),
        labelFor(id, q, 'yx-open__q'),
        ta,
        h('div', { class: 'zy-row' }, h('button', { type: 'button', class: 'zy-btn zy-btn--sm', onclick: function () {
          var txt = ta.value.trim();
          if (!txt) { ZY.toast('先写几句再收进笔记本'); ta.focus(); return; }
          if (txt === kept) { ZY.toast('这段话已经在笔记本里了'); return; }
          ZY.notes.add({ kind: '随笔', title: q, body: txt, from: 'yanxue' });
          kept = txt;
          ZY.toast('已收进笔记本');
        } }, '收进笔记本'))));
    });
    return h('div', { class: 'zy-stack' },
      h('p', { class: 'zy-lead' }, '这里没有对错，言之有理就好。大胆想，认真写理由。'),
      grid);
  }

  // ================= 挂载 =================
  ZY.register({
    id: 'yanxue',
    mount: function (el) {
      var TABS = [
        { id: 'research', label: '小小研究员', build: buildResearcher },
        { id: 'subjects', label: '汉字 × 各学科', build: buildSubjects },
        { id: 'teach', label: '我当小老师', build: buildTeacher },
        { id: 'open', label: '没有标准答案', build: buildOpen }
      ];
      var panels = {};
      var holder = h('div', { class: 'yx-panels' });
      function select(id) {
        TABS.forEach(function (t) {
          if (t.id === id && !panels[id]) {
            panels[id] = h('section', { class: 'yx-panel', 'aria-label': t.label }, t.build());
            holder.appendChild(panels[id]);
          }
          if (panels[t.id]) panels[t.id].hidden = t.id !== id;
        });
        ZY.store.set('yanxue.tab', id);
      }
      var start = ZY.store.get('yanxue.tab', 'research');
      if (!TABS.some(function (t) { return t.id === start; })) start = 'research';
      var tabs = ZY.ui.tabs(TABS.map(function (t) { return { id: t.id, label: t.label }; }), select, start);
      el.appendChild(h('div', { class: 'zy-stack zy-stack--lg' }, tabs, holder));
      select(start);
    }
  });
})();
