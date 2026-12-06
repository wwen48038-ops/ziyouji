/* 书法长廊 shufa：五年级下册综合性学习“我爱你，汉字”·书法欣赏 */
(function () {
  'use strict';
  var ZY = window.ZY, h = ZY.h;

  // ---------- 内容（只写公认常识，传说一律注明“相传”） ----------
  var TABS = [
    { id: 'ti', label: '五种字体' },
    { id: 'yong', label: '永字八法' },
    { id: 'gushi', label: '书法家的故事' },
    { id: 'guiju', label: '写字的规矩' }
  ];

  var STYLES = [
    {
      name: '篆书', py: 'zhuàn shū',
      feat: '线条粗细均匀，转弯处圆圆的，整体端庄对称。',
      era: '大篆通行于商周；秦统一文字后，小篆成为标准字体。',
      who: '小篆以秦代李斯为代表，相传《泰山刻石》出自他手。'
    },
    {
      name: '隶书', py: 'lì shū',
      feat: '字形扁扁的，横平竖直；横画起笔像蚕头，收笔像燕尾，人称“蚕头燕尾”。',
      era: '秦代已经出现，汉代最为通行。',
      who: '汉代碑刻，如《曹全碑》《礼器碑》。'
    },
    {
      name: '楷书', py: 'kǎi shū',
      feat: '端正工整，一笔一画清清楚楚，是今天我们学写字的标准字体。',
      era: '汉末魏晋时出现，到唐代完全成熟，一直用到今天。',
      who: '欧阳询、颜真卿、柳公权、赵孟頫（fǔ）并称“楷书四大家”。',
      kai: true
    },
    {
      name: '行书', py: 'xíng shū',
      feat: '介于楷书和草书之间，笔画有连带，写得快，又容易认。',
      era: '汉末出现，东晋时期非常兴盛，今天手写也常用。',
      who: '王羲之《兰亭集序》，被称为“天下第一行书”。'
    },
    {
      name: '草书', py: 'cǎo shū',
      feat: '笔画连绵不断，省去很多笔画，写得最快，也最难认。',
      era: '汉代已经出现，唐代又有了奔放的“狂草”。',
      who: '唐代张旭、怀素，人称“颠张醉素”；怀素有《自叙帖》。'
    }
  ];

  // stroke：对应“永”字今天规范笔顺的第几笔（从 0 起）
  var FA = [
    { id: 'ce1', name: '侧', py: 'cè', bh: '点', stroke: 0,
      say: '点要侧着笔锋落下，像鸟儿侧身从高处落下，写得饱满有精神。' },
    { id: 'le', name: '勒', py: 'lè', bh: '横', stroke: 1,
      say: '横像勒住马的缰绳，向右稳稳地推过去，不能轻飘飘地一滑而过。' },
    { id: 'nu', name: '努', py: 'nǔ', bh: '竖', stroke: 1,
      say: '竖像拉开的弓，直中带一点点弯势，才显得挺拔有力。' },
    { id: 'ti', name: '趯', py: 'tì', bh: '钩', stroke: 1,
      say: '钩像抬脚一踢，笔锋先停一下蓄足力气，再快速挑出去。' },
    { id: 'ce2', name: '策', py: 'cè', bh: '提', stroke: 2,
      say: '这一笔像扬起马鞭轻轻一挥，起笔后向右上方仰起，轻快有力。' },
    { id: 'lve', name: '掠', py: 'lüè', bh: '长撇', stroke: 2,
      say: '长撇像手轻轻掠过头发，由重到轻，舒展流畅地撇出去。' },
    { id: 'zhuo', name: '啄', py: 'zhuó', bh: '短撇', stroke: 3,
      say: '短撇像小鸟啄米，下笔快，短而有力，干净利落。' },
    { id: 'zhe', name: '磔', py: 'zhé', bh: '捺', stroke: 4,
      say: '捺要由轻到重慢慢铺开，到末尾顿一顿，再向右轻轻出锋。' }
  ];
  var STROKE_NAME = ['第 1 笔：点', '第 2 笔：横折钩', '第 3 笔：横撇', '第 4 笔：撇', '第 5 笔：捺'];

  var STORIES = [
    {
      who: '王羲之', tag: '东晋 · 人称“书圣”',
      text: '相传王羲之练字非常勤奋，常在池边写字、洗笔，久了连池水都变黑了，宋代曾巩还写过一篇《墨池记》。又相传他在木板上写字，工匠削木板时发现墨迹渗进木头有三分深，于是有了成语“入木三分”。',
      learn: '好字是一笔一笔练出来的，功夫要下在平时。'
    },
    {
      who: '王献之', tag: '东晋 · 王羲之的儿子',
      text: '相传王献之小时候问父亲写好字的秘诀，王羲之指着院子里的十八口大缸说：写完这些缸里的水，你就知道了。王献之真的一缸一缸写下去，写完了十八缸水，后来也成了大书法家。',
      learn: '写好字没有捷径，坚持下去就是秘诀。'
    },
    {
      who: '怀素', tag: '唐代 · 草书名家',
      text: '怀素是唐代的一位和尚，小时候家里穷，买不起纸。相传他在住处旁种了许多芭蕉，摘下宽大的芭蕉叶当纸来练字，还把住处叫作“绿天庵（ān）”。后来他的草书写得又快又潇洒。',
      learn: '条件不好，也可以动脑筋想办法学习。'
    },
    {
      who: '智永', tag: '隋代 · 王羲之的后代',
      text: '智永是一位和尚，也是王羲之的后代。相传他在寺里的小楼上练字几十年，写秃的毛笔头装满了好几个大瓮（wèng）。他把这些笔头埋在一起，起名叫“退笔冢（zhǒng）”。',
      learn: '日积月累，一点一滴的练习会带来大进步。'
    },
    {
      who: '柳公权', tag: '唐代 · 楷书四大家之一',
      text: '柳公权的楷书瘦劲挺拔，很有骨力。据史书记载，皇帝问他怎样用笔才能写好字，他回答：“用笔在心，心正则笔正。”意思是写字先要心思端正，笔下的字才会端正。',
      learn: '写字和做人一样，先要把心摆正。'
    },
    {
      who: '颜真卿', tag: '唐代 · 楷书四大家之一',
      text: '颜真卿的楷书端庄雄伟、厚重大气。他为人刚正，安史之乱时带兵抵抗叛军；晚年面对叛将的威逼，也宁死不屈。人们常说他的字像他的人一样，正气凛然。',
      learn: '字如其人，练字也是在练做人的品格。'
    }
  ];

  var CHECKS = [
    { id: 'sit', label: '坐端正' },
    { id: 'hold', label: '握好笔' },
    { id: 'look', label: '看清范字再下笔' },
    { id: 'check', label: '写完对照检查' }
  ];

  // ---------- 状态 ----------
  var root = null, panel = null, tabsEl = null, current = 'ti';
  var panes = {};          // 每个栏目只建一次，切换时显示/隐藏
  var writer = null;       // 永字八法的 HanziWriter 实例（可能为 null）

  function stopWriter() {
    // pauseAnimation 只暂停，半截字会卡住；showCharacter 会取消动画并把整字摆好（同笔顺堂的做法）
    if (writer && writer.showCharacter) { try { writer.showCharacter({ duration: 0 }); } catch (e) { /* 忽略 */ } }
  }

  // ---------- 1. 五种字体 ----------
  function buildTi() {
    var cards = STYLES.map(function (s) {
      var sample = null;
      if (s.kai) {
        var box = h('div', { class: 'msf-sample zy-tian zy-kai', 'aria-label': '楷书示例：永' });
        Promise.resolve(ZY.stroke.static(box, '永', { size: 96 })).catch(function () {
          box.textContent = '永';
        });
        sample = h('div', { class: 'msf-sample-wrap' }, box, h('p', { class: 'zy-fine' }, '楷书示例：“永”'));
      } else {
        sample = h('p', { class: 'msf-tip zy-fine' }, '想看真迹，可以去博物馆，或翻翻《书法练习指导》。');
      }
      return h('article', { class: 'zy-card msf-ti' },
        h('div', { class: 'msf-ti__head' },
          h('h3', { class: 'zy-h3 zy-kai msf-ti__name' }, s.name),
          h('span', { class: 'zy-pinyin' }, s.py)
        ),
        h('p', { class: 'zy-p msf-ti__feat' }, s.feat),
        h('dl', { class: 'msf-dl' },
          h('dt', null, '大致年代'), h('dd', null, s.era),
          h('dt', null, '代表'), h('dd', null, s.who)
        ),
        sample
      );
    });
    return h('div', { class: 'zy-stack zy-stack--lg' },
      h('p', { class: 'zy-lead' }, '汉字从古到今换过好几身“衣服”。认识这五种字体，看书法作品时就知道它是哪一种了。'),
      h('div', { class: 'zy-grid msf-grid' }, cards),
      h('div', { class: 'zy-row' },
        h('button', { class: 'zy-btn zy-btn--primary', type: 'button', onclick: function () { ZY.go('ziyuan'); } }, '去字源馆看字体怎么演变')
      )
    );
  }

  // ---------- 2. 永字八法 ----------
  function buildYong() {
    var seen = ZY.store.get('shufa.yong', []);
    if (!Array.isArray(seen)) seen = [];

    var stage = h('div', { class: 'msf-stage' });
    var tian = h('div', { class: 'zy-tian msf-tian' }, stage);
    var noAnim = h('p', { class: 'zy-fine msf-noanim', hidden: true }, '暂时无法显示笔顺动画，先看右边的文字说明吧。');

    var info = h('div', { class: 'zy-card msf-info', 'aria-live': 'polite' },
      h('p', { class: 'zy-muted' }, '点上面的按钮，看看每一法写的是“永”字的哪一部分。')
    );
    var prog = h('p', { class: 'zy-fine msf-prog' });
    function updateProg() { prog.textContent = '已认识 ' + seen.length + ' / 8 法'; }
    updateProg();

    var btns = FA.map(function (f) {
      var b = h('button', {
        class: 'zy-chip msf-fa' + (seen.indexOf(f.id) !== -1 ? ' is-ok' : ''),
        type: 'button', 'aria-pressed': 'false',
        onclick: function () { pick(f, b); }
      }, h('span', { class: 'zy-kai msf-fa__name' }, f.name), h('span', { class: 'msf-fa__bh' }, '（' + f.bh + '）'));
      return b;
    });

    function pick(f, b) {
      btns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      ZY.sfx('pluck');
      if (writer) {
        stopWriter();
        // 若整字动画放到一半被打断，先把整字显示完整，再闪出这一笔
        try { if (writer.showCharacter) writer.showCharacter(); writer.highlightStroke(f.stroke); } catch (e) { /* 忽略 */ }
      }
      // 手机上田字格在按钮上方，点按钮时它常常已滚出屏幕：把它滚回来，才看得到闪红的那一笔
      try {
        var tr = tian.getBoundingClientRect();
        if (tr.top < 56 || tr.bottom > (window.innerHeight || 0)) tian.scrollIntoView({ block: 'start', behavior: ZY.reduced ? 'auto' : 'smooth' });
      } catch (e) { /* 忽略 */ }
      info.textContent = '';
      info.appendChild(h('div', { class: 'msf-info__head' },
        h('span', { class: 'zy-kai msf-info__char' }, f.name),
        h('span', { class: 'zy-pinyin' }, f.py),
        h('span', { class: 'zy-tag' }, f.bh)
      ));
      info.appendChild(h('p', { class: 'zy-p' }, f.say));
      info.appendChild(h('p', { class: 'zy-fine' }, '在今天的“永”字里，它属于' + STROKE_NAME[f.stroke] + '。'));
      if (seen.indexOf(f.id) === -1) {
        seen.push(f.id);
        ZY.store.set('shufa.yong', seen);
        b.classList.add('is-ok');
        updateProg();
      }
      if (seen.length >= FA.length) ZY.seals.award('shufa-yong', '永字八法');
    }

    var playBtn = h('button', { class: 'zy-btn zy-btn--primary', type: 'button', disabled: true, onclick: function () {
      if (!writer) return;
      stopWriter();
      try { writer.animateCharacter(); } catch (e) { /* 忽略 */ }
    } }, '播放整字笔顺');
    var goBtn = h('button', { class: 'zy-btn', type: 'button', onclick: function () {
      ZY.go('bishun', { char: '永' });
    } }, '去笔顺堂描红');

    // 创建大田字格里的 writer
    var size = 300;
    try {
      var w = (root && root.clientWidth) || 320;
      size = Math.max(200, Math.min((window.innerWidth || 1024) < 600 ? 240 : 320, w - 48));
    } catch (e) { /* 用默认尺寸 */ }
    tian.style.maxWidth = size + 'px';
    Promise.resolve(ZY.stroke.writer(stage, '永', {
      width: size, height: size, padding: Math.round(size * 0.06),
      showOutline: true, strokeAnimationSpeed: 1, delayBetweenStrokes: 300,
      strokeHighlightSpeed: 0.5   // 默认闪一下不到半秒，孩子看不清是哪一笔，放慢一些
    })).then(function (wr) {
      writer = wr || null;
      if (writer) playBtn.disabled = false;
      else { noAnim.hidden = false; stage.textContent = ''; stage.appendChild(h('div', { class: 'zy-stroke-fallback msf-fallback' }, '永')); }
    }, function () {
      writer = null;
      noAnim.hidden = false;
    });

    return h('div', { class: 'zy-stack zy-stack--lg' },
      h('div', { class: 'zy-card msf-explain' },
        h('p', { class: 'zy-p' }, '按今天的规范，“永”字一共 5 笔。古人觉得这个字里藏着楷书最基本的几种笔法，就把它分成八个动作来练，叫作“永字八法”。'),
        h('p', { class: 'zy-fine' }, '对应关系：第 1 笔点 = 侧；第 2 笔横折钩 = 勒 + 努 + 趯；第 3 笔横撇 = 策 + 掠；第 4 笔撇 = 啄；第 5 笔捺 = 磔。')
      ),
      h('div', { class: 'zy-split msf-yong' },
        h('div', { class: 'zy-stack msf-left' }, tian, noAnim,
          h('div', { class: 'zy-row msf-ctrl' }, playBtn, goBtn)
        ),
        h('div', { class: 'zy-stack' },
          h('div', { class: 'msf-fas' }, btns),
          prog,
          info
        )
      )
    );
  }

  // ---------- 3. 书法家的故事 ----------
  function buildGushi() {
    var cards = STORIES.map(function (s) {
      return h('article', { class: 'zy-card msf-story' },
        h('p', { class: 'zy-eyebrow' }, s.tag),
        h('h3', { class: 'zy-h3 zy-kai' }, s.who),
        h('p', { class: 'zy-p' }, s.text),
        h('p', { class: 'msf-learn' }, h('span', { class: 'zy-seal' }, '我学到了'), ' ', s.learn),
        h('div', { class: 'zy-row' },
          ZY.ui.noteBtn(function () {
            return { kind: '摘抄', title: '书法家的故事：' + s.who, body: s.text + '\n我学到了：' + s.learn, from: 'shufa' };
          }, '收进笔记本')
        )
      );
    });
    return h('div', { class: 'zy-stack zy-stack--lg' },
      h('p', { class: 'zy-lead' }, '每一位书法家背后，都有一段勤学苦练的故事。'),
      h('div', { class: 'zy-grid msf-grid' }, cards),
      h('p', { class: 'zy-fine' }, '注：标有“相传”的是流传下来的故事，不一定都是真事，但其中的道理值得学习。')
    );
  }

  // ---------- 4. 写字的规矩 ----------
  function buildGuiju() {
    var saved = ZY.store.get('shufa.check', {});
    if (!saved || typeof saved !== 'object') saved = {};

    var checkBtns = CHECKS.map(function (c) {
      var b = h('button', {
        class: 'msf-check' + (saved[c.id] ? ' is-on' : ''), type: 'button',
        'aria-pressed': saved[c.id] ? 'true' : 'false',
        onclick: function () {
          saved[c.id] = !saved[c.id];
          b.setAttribute('aria-pressed', saved[c.id] ? 'true' : 'false');
          b.classList.toggle('is-on', !!saved[c.id]);
          ZY.store.set('shufa.check', saved);
          ZY.sfx(saved[c.id] ? 'ok' : 'pluck');
          var all = CHECKS.every(function (x) { return saved[x.id]; });
          if (all && saved[c.id]) ZY.toast('都准备好了，开始练字吧');
        }
      }, h('span', { class: 'msf-check__box', 'aria-hidden': 'true' }), h('span', null, c.label));
      return b;
    });

    var resetBtn = h('button', { class: 'zy-btn zy-btn--ghost zy-btn--sm', type: 'button', onclick: function () {
      saved = {};
      ZY.store.set('shufa.check', saved);
      checkBtns.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); b.classList.remove('is-on'); });
    } }, '全部清空，明天再勾');

    var bao = [
      ['笔', '湖笔', '浙江湖州'], ['墨', '徽墨', '安徽徽州'],
      ['纸', '宣纸', '安徽宣州一带'], ['砚', '端砚', '广东肇庆，古称端州']
    ];

    return h('div', { class: 'zy-stack zy-stack--lg' },
      h('div', { class: 'zy-grid msf-grid' },
        h('section', { class: 'zy-card msf-rule' },
          h('p', { class: 'zy-eyebrow' }, '规矩一'),
          h('h3', { class: 'zy-h3' }, '写字姿势“三个一”'),
          h('ul', { class: 'msf-list' },
            h('li', null, h('b', null, '眼'), '离书本一尺'),
            h('li', null, h('b', null, '胸'), '离桌边一拳'),
            h('li', null, h('b', null, '手'), '离笔尖一寸')
          ),
          h('p', { class: 'zy-fine' }, '坐直、肩放平、两脚踏地，写久了也不容易累。')
        ),
        h('section', { class: 'zy-card msf-rule' },
          h('p', { class: 'zy-eyebrow' }, '规矩二'),
          h('h3', { class: 'zy-h3' }, '文房四宝'),
          h('p', { class: 'zy-p' }, '古人把笔、墨、纸、砚叫作“文房四宝”。'),
          h('div', { class: 'msf-bao' }, bao.map(function (b) {
            return h('div', { class: 'msf-bao__item' },
              h('span', { class: 'zy-kai msf-bao__char' }, b[0]),
              h('span', { class: 'msf-bao__name' }, b[1]),
              h('span', { class: 'zy-fine' }, b[2])
            );
          }))
        ),
        h('section', { class: 'zy-card msf-rule' },
          h('p', { class: 'zy-eyebrow' }, '规矩三'),
          h('h3', { class: 'zy-h3' }, '怎样欣赏一幅字'),
          h('ol', { class: 'msf-steps' },
            h('li', null, h('b', null, '看笔画：'), '粗细、轻重、快慢有没有变化。'),
            h('li', null, h('b', null, '看结构：'), '每个字是不是站得稳、搭配得匀称。'),
            h('li', null, h('b', null, '看布局：'), '整幅字的行距、留白、大小是不是和谐。')
          )
        )
      ),
      h('section', { class: 'zy-card zy-card--night msf-today' },
        h('p', { class: 'zy-eyebrow' }, '小清单'),
        h('h3', { class: 'zy-h3' }, '今天练字前'),
        h('div', { class: 'msf-checks' }, checkBtns),
        h('div', { class: 'zy-row' },
          h('button', { class: 'zy-btn zy-btn--primary', type: 'button', onclick: function () { ZY.go('bishun'); } }, '去笔顺堂练字'),
          resetBtn
        )
      )
    );
  }

  var BUILDERS = { ti: buildTi, yong: buildYong, gushi: buildGushi, guiju: buildGuiju };

  function render(id) {
    if (!BUILDERS[id]) id = 'ti';
    if (current === 'yong' && id !== 'yong') stopWriter();
    current = id;
    if (!panes[id]) {
      var pane = h('div', { class: 'msf-pane' });
      try { pane.appendChild(BUILDERS[id]()); } catch (e) {
        pane.appendChild(h('div', { class: 'zy-empty' }, '这一部分暂时打不开，换一栏看看。'));
      }
      panes[id] = pane;
      panel.appendChild(pane);
    }
    Object.keys(panes).forEach(function (k) { panes[k].hidden = (k !== id); });
  }

  function openParams(params) {
    var t = params && params.tab;
    if (t && BUILDERS[t]) {
      if (tabsEl && tabsEl.select) tabsEl.select(t);
      render(t);
      return true;
    }
    return false;
  }

  ZY.register({
    id: 'shufa',
    mount: function (el, params) {
      root = h('div', { class: 'msf-root zy-stack zy-stack--lg' });
      el.appendChild(root);
      panel = h('div', { class: 'msf-panel' });
      tabsEl = ZY.ui.tabs(TABS, function (id) { render(id); }, current);
      root.appendChild(h('div', { class: 'msf-tabs' }, tabsEl));
      root.appendChild(panel);
      if (!openParams(params)) render(current);
    },
    show: function (params) {
      if (!panel) return;
      openParams(params);
    },
    hide: function () { stopWriter(); }
  });
})();
