/* 研究依据（yanjiu）：给老师和家长看的说明页——这个网站为什么这样设计 */
(function () {
  'use strict';
  var ZY = window.ZY, h = ZY.h;

  // 论文检索网站（{kw} 处替换为 encodeURIComponent 后的关键词）
  var SITES = [
    { name: '知网', tpl: 'https://kns.cnki.net/kns8s/defaultresult/index?kw={kw}' },
    { name: '万方', tpl: 'https://s.wanfangdata.com.cn/paper?q={kw}' },
    { name: '维普', tpl: 'https://www.cqvip.com/search?k={kw}' },
    { name: '百度学术', tpl: 'https://xueshu.baidu.com/s?wd={kw}' }
  ];
  var DEFAULT_KW = '字理识字';
  function siteUrl(tpl, kw) { return tpl.split('{kw}').join(encodeURIComponent(kw)); }
  function ext(href, text) {
    return h('a', { href: href, target: '_blank', rel: 'noopener noreferrer', class: 'm-yanjiu__link' }, text);
  }

  // ---------- 1. 每个栏目背后的道理 ----------
  var BASIS = [
    { col: '字源馆', go: [['ziyuan', '字源馆']], basis: '字理识字、汉字构形学',
      text: '讲清字形和意义的联系，帮助理解记忆。' },
    { col: '笔顺堂', go: [['bishun', '笔顺堂']], basis: '手写与识字的关系、多感官学习',
      text: '看笔顺动画、听读音、动手描红，看、听、写结合。' },
    { col: '课本同步', go: [['keben', '课本同步']], basis: '课程标准与统编教材',
      text: '学的就是课本里要求的字词和课文。' },
    { col: '剧里识字', go: [['juchang', '剧里识字']], basis: '情境学习',
      text: '在孩子熟悉的故事情境里遇见汉字。' },
    { col: '诗词飞花令', go: [['shici', '诗词飞花令']], basis: '课程标准：诵读、积累优秀诗文',
      text: '在课本里的古诗词中找字、认字，顺带积累诗句。2022 年版课标要求诵读优秀诗文，并附有背诵推荐篇目。',
      note: '“飞花令”这种玩法对识字有多大帮助，没有找到直接的研究，属于教学思路上的尝试。' },
    { col: '闯关游戏园', go: [['youxi', '闯关游戏园']], basis: '游戏化练习与即时反馈',
      text: '用小关卡做练习，答完马上知道对错。' },
    { col: '书法长廊', go: [['shufa', '书法长廊']], basis: '教育部《中小学书法教育指导纲要》（2013 年）',
      text: '认一认五种字体，看汉字的写法怎样一步步变过来。纲要对小学五、六年级的要求里有“初识篆、隶、草、楷、行五种字体，了解字体的大致演变过程”。',
      note: '在屏幕上看，代替不了动笔练字；这样看一看有多大效果，没有找到直接的研究。' },
    { col: '创意工坊、研学营', go: [['gongfang', '创意工坊'], ['yanxue', '研学营']], basis: '项目式学习、跨学科学习',
      text: '围绕一个小课题动手做、查资料、做展示。2022 年版课标设有“跨学科学习”任务群。' },
    { col: '笔记本·生字本', go: [['biji', '笔记本']], basis: '间隔复习',
      text: '生字隔几天再复习一次：记住了，间隔拉长；忘了，从头再来。',
      note: '复习间隔 1、2、4、7、15 天为经验做法。' }
  ];

  // 文献数据里有没有某方面的主题：页面说法要跟数据对得上（有就指给读者看，没有才说没有）
  function topicsLike(papers, re) {
    var out = [];
    papers.forEach(function (p) {
      var t = String(p.topic || '').trim();
      if (t && re.test(t) && out.indexOf(t) < 0) out.push(t);
    });
    return out;
  }
  function groupRef(topics) { return '“' + topics.join('”“') + '”' + (topics.length > 1 ? '几组' : '一组') + '文献'; }
  var GAPS = [
    { name: '剧里识字', re: /影视|情境/ },
    { name: '游戏园', re: /游戏/ }
  ];
  function caveatText(papers) {
    var have = [], none = [];
    GAPS.forEach(function (g) {
      var ts = topicsLike(papers, g.re);
      if (ts.length) have.push('“' + g.name + '”可参考下方' + groupRef(ts));
      else none.push('“' + g.name + '”');
    });
    if (!have.length) {
      return '其中' + none.join('和') + '的做法，目前直接对应的中文实证研究还不多，本页也暂未收录相关文献，属于教学思路上的尝试。';
    }
    var s = have.join('，') + '。这些多是相近领域的研究，并没有直接检验本站的做法';
    if (none.length) s += '。' + none.join('和') + '的做法，目前直接对应的中文实证研究还不多，本页也暂未收录相关文献';
    return s + '，所以这两个栏目目前都还属于教学思路上的尝试。';
  }
  function spacedNote(papers, note) {
    var ts = topicsLike(papers, /间隔|提取/);
    if (!ts.length) return note;
    return note + '分散复习、主动回忆的一般效果可参考下方' + groupRef(ts) + '（研究的对象和材料与本站不完全相同）。';
  }

  function secBasis(papers) {
    var rows = BASIS.map(function (r) {
      var note = r.note ? (r.go[0][0] === 'biji' ? spacedNote(papers, r.note) : r.note) : '';
      return h('tr', null,
        h('th', { scope: 'row', class: 'm-yanjiu__col' }, r.col),
        h('td', { 'data-label': '依据' }, r.basis),
        h('td', { 'data-label': '道理' }, r.text,
          note ? h('span', { class: 'm-yanjiu__note' }, note) : null),
        h('td', { class: 'm-yanjiu__go' }, r.go.map(function (g) {
          return h('button', {
            class: 'zy-btn zy-btn--sm', type: 'button',
            'aria-label': '去看看' + g[1],
            onclick: function () { ZY.go(g[0]); }
          }, r.go.length > 1 ? '去看看' + g[1] : '去看看');
        }))
      );
    });
    return h('section', { class: 'zy-block m-yanjiu__sec' },
      h('h2', { class: 'zy-h2' }, '每个栏目背后的道理'),
      h('p', { class: 'zy-p m-yanjiu__prose' }, '下表列出各栏目借鉴的教学思路和研究方向。它们说明设计的出发点，并不代表用了就一定见效。'),
      h('div', { class: 'm-yanjiu__tablewrap' },
        h('table', { class: 'm-yanjiu__table' },
          h('thead', null, h('tr', null,
            h('th', { scope: 'col' }, '栏目'),
            h('th', { scope: 'col' }, '依据'),
            h('th', { scope: 'col' }, '道理'),
            h('th', { scope: 'col' }, h('span', { class: 'm-yanjiu__sr' }, '前往')))),
          h('tbody', null, rows))),
      h('p', { class: 'zy-p m-yanjiu__prose m-yanjiu__caveat' }, caveatText(papers))
    );
  }

  // ---------- 2. 文献列表 ----------
  // 作者：顿号改成英文逗号；超过 3 人写前三人加“等”；去掉“（××学位论文）”“（导师：××）”之类的括注
  // 只在括号外拆分（括号里可能还有顿号）；含英文名时英文逗号属于名字本身，不当分隔符
  function fmtAuthors(a) {
    a = String(a || '').replace(/[（(][^）)]*(学位|硕士|博士|导师)[^）)]*[）)]/g, '').trim();
    if (!a) return '';
    var sepRe = /[A-Za-z]/.test(a) ? /[、，;；]/ : /[、，,;；]/;
    var list = [], buf = '', depth = 0;
    for (var i = 0; i < a.length; i++) {
      var ch = a.charAt(i);
      if (ch === '（' || ch === '(') depth++;
      else if ((ch === '）' || ch === ')') && depth > 0) depth--;
      if (depth === 0 && sepRe.test(ch)) { list.push(buf.trim()); buf = ''; } else { buf += ch; }
    }
    list.push(buf.trim());
    list = list.filter(Boolean);
    if (list.length > 3) list = list.slice(0, 3).concat('等');
    // 英文名自带逗号（如“Hou, F.”），人名之间改用分号，免得分不清
    var hasComma = list.some(function (n) { return n.indexOf(',') >= 0; });
    return list.join(hasComma ? '; ' : ', ');
  }
  // “第35卷第1期” → {vol:'35', no:'1'}；“第5期” → {vol:'', no:'5'}
  function issuePart(issue) {
    var vol = /第\s*(\d+)\s*卷/.exec(issue || '');
    var no = /第\s*(\d+)\s*期/.exec(issue || '');
    if (!no) return null;
    return { vol: vol ? vol[1] : '', no: no[1] };
  }
  function cite(p) {
    var a = fmtAuthors(p.authors);
    var t = String(p.title || '');
    var s = String(p.source || '').trim();
    var y = String(p.year || '');
    var iss = String(p.issue || '');
    var head = (a ? a + '. ' : '') + t;
    var ip = issuePart(iss);
    if (/硕士|博士|学位/.test(s)) {
      // 学位论文 [D]：学校, 年.
      var school = s.replace(/[（(][^）)]*[）)]/g, '').trim() || s;
      return head + '[D]. ' + school + (y ? ', ' + y : '') + '.';
    }
    if (/出版社/.test(s)) {
      return head + '[M]. ' + s + (y ? ', ' + y : '') + '.';
    }
    if (ip && !/出版|编|书局|印书馆/.test(s)) {
      // 期刊 [J]：刊名, 年, 卷(期).
      return head + '[J]. ' + s + (y ? ', ' + y : '') + (ip.vol ? ', ' + ip.vol : '') + '(' + ip.no + ').';
    }
    // 拿不准类型：不加标识
    var tail = [s, y].filter(Boolean).join(', ');
    var pages = /([\d]+\s*[–\-—]\s*[\d]+)\s*页/.exec(iss);
    return head + '. ' + tail + (pages ? ': ' + pages[1].replace(/\s/g, '') : (iss ? ', ' + iss : '')) + '.';
  }

  function secSearch() {
    var input = h('input', {
      id: 'yanjiu-kw', class: 'zy-input', type: 'text', value: DEFAULT_KW,
      autocomplete: 'off', enterkeyhint: 'search'
    });
    var links = SITES.map(function (s) { return ext(siteUrl(s.tpl, DEFAULT_KW), s.name); });
    function update() {
      var kw = String(input.value || '').trim() || DEFAULT_KW;
      links.forEach(function (a, i) { a.setAttribute('href', siteUrl(SITES[i].tpl, kw)); });
    }
    input.addEventListener('input', update);
    input.addEventListener('change', update);
    return h('div', { class: 'm-yanjiu__search' },
      h('h3', { class: 'zy-h3' }, '自己搜一搜'),
      h('div', { class: 'zy-field' },
        h('label', { for: 'yanjiu-kw' }, '输入关键词，再点下面的网站名（新窗口打开）'),
        input),
      h('p', { class: 'm-yanjiu__links' }, links),
      h('p', { class: 'zy-p m-yanjiu__prose m-yanjiu__small' },
        ext('https://www.ncpssd.cn/', '国家哲学社会科学文献中心'),
        '：公益性平台，可免费阅读部分论文（进入首页后自行检索）。'),
      h('p', { class: 'zy-p m-yanjiu__prose m-yanjiu__small' },
        '人在中国大陆以外时，知网的链接可能打不开或提示“不安全”，请改用',
        ext('https://oversea.cnki.net/', '知网海外版'),
        '（进入首页后自行检索）；万方和国家哲学社会科学文献中心在海外也可能连不上。'),
      h('p', { class: 'zy-fine m-yanjiu__prose' }, '以上是中国大陆常用的论文网站；知网、万方、维普的全文一般需要学校或图书馆账号。检索链接按各网站常见的网址格式生成，未逐一实测；打不开或搜不到时，请进网站首页手动检索。文献信息请以原文为准。')
    );
  }

  function paperItem(p) {
    var kw = String(p.title || '').trim();
    return h('li', { class: 'm-yanjiu__paper' },
      h('p', { class: 'm-yanjiu__cite m-yanjiu__prose' }, cite(p),
        p.confidence === '中' ? h('span', { class: 'zy-tag m-yanjiu__check' }, '信息待进一步核对') : null),
      p.gist ? h('p', { class: 'zy-p m-yanjiu__prose m-yanjiu__small' }, p.gist) : null,
      p.design_hint ? h('p', { class: 'zy-p m-yanjiu__prose m-yanjiu__small m-yanjiu__hint' },
        h('b', null, '对本站的启示：'), p.design_hint) : null,
      kw ? h('p', { class: 'm-yanjiu__links m-yanjiu__links--sm' },
        h('span', { class: 'zy-muted' }, '查原文：'),
        SITES.map(function (s) { return ext(siteUrl(s.tpl, kw), s.name); })) : null
    );
  }

  function secPapers(papers) {
    var groups = [], map = {};
    papers.forEach(function (p) {
      var t = String(p.topic || '').trim() || '其他';
      if (!map[t]) { map[t] = []; groups.push(t); }
      map[t].push(p);
    });
    return h('section', { class: 'zy-block m-yanjiu__sec' },
      h('h2', { class: 'zy-h2' }, '参考文献'),
      h('p', { class: 'zy-p m-yanjiu__prose' },
        '共收录 ' + papers.length + ' 篇，按主题分为 ' + groups.length + ' 组。每条附一句话概要和它对本站设计的启示；标“信息待进一步核对”的，作者、刊期等细节还需对照原文确认。'),
      secSearch(),
      papers.length ? groups.map(function (g) {
        return h('div', { class: 'm-yanjiu__group' },
          h('h3', { class: 'zy-h3' }, g),
          h('ol', { class: 'm-yanjiu__papers' }, map[g].map(paperItem)));
      }) : h('p', { class: 'zy-empty' }, '文献资料暂未载入。')
    );
  }

  // ---------- 3. 课标与教材 ----------
  function secCurriculum(tb) {
    var cur = (Array.isArray(tb.curriculum) ? tb.curriculum : []).filter(function (c) {
      return c && c.certain !== false && c.quote;
    });
    return h('section', { class: 'zy-block m-yanjiu__sec' },
      h('h2', { class: 'zy-h2' }, '课标与教材'),
      h('div', { class: 'm-yanjiu__alert m-yanjiu__prose', role: 'note' },
        h('b', null, '请注意：'),
        '教材正在换新版：五年级上册已于 2026 年秋季换用修订版，五年级下册的修订版要到 2027 年春季才启用。本站“课本同步”里的内容请以孩子手里的课本为准。'),
      cur.length ? h('div', { class: 'zy-stack' },
        h('p', { class: 'zy-p m-yanjiu__prose' }, '《义务教育语文课程标准（2022 年版）》对各学段识字量的要求：'),
        h('ul', { class: 'm-yanjiu__list m-yanjiu__prose' }, cur.map(function (c) {
          return h('li', null, h('b', null, (c.stage || '') + '：'), c.quote);
        })),
        h('p', { class: 'zy-fine m-yanjiu__prose' }, '数字均为“左右”的约数，以教育部发布的课标原文为准。')) : null,
      h('p', { class: 'zy-p m-yanjiu__prose' }, '本站以统编版语文五年级为主线，同时照顾小学其他年级和初中。'),
      tb.edition_note ? h('div', { class: 'm-yanjiu__edition m-yanjiu__prose' },
        h('p', { class: 'zy-eyebrow' }, '版本说明'),
        h('p', { class: 'm-yanjiu__edtext' }, String(tb.edition_note))) : null
    );
  }

  // ---------- 4. 怎么用 ----------
  function secHowto() {
    function card(title, sub, steps) {
      return h('div', { class: 'zy-card m-yanjiu__use' },
        h('h3', { class: 'zy-h3' }, title),
        sub ? h('p', { class: 'zy-muted' }, sub) : null,
        h('ol', { class: 'm-yanjiu__list' }, steps.map(function (s) { return h('li', null, s); })));
    }
    return h('section', { class: 'zy-block m-yanjiu__sec' },
      h('h2', { class: 'zy-h2' }, '怎么用'),
      h('div', { class: 'zy-grid' },
        card('课堂 10 分钟', '给老师', [
          '课前：在字源馆看一个字的演变。',
          '课中：用“猜一猜”做导入。',
          '课后：布置“小小研究员”小任务。'
        ]),
        card('家庭 15 分钟', '给家长', [
          '一起看一个字的故事。',
          '孩子在笔顺堂描红。',
          '孩子当小老师，把这个字讲一遍。'
        ]),
        card('自学路线', '按年级挑', [
          '低年级：字源馆的象形字 + 笔顺堂。',
          '中年级：形声字族 + 游戏园。',
          '高年级：课本同步 + 研学营。',
          '初中：课本同步里的初中文言 + 创意工坊。'
        ])
      )
    );
  }

  // ---------- 5. 说明与致谢 ----------
  function secThanks() {
    var items = [
      '笔顺动画使用开源项目 Hanzi Writer（MIT 许可），笔画数据来自 Make Me a Hanzi 项目，字形源自文鼎字体，按 Arphic Public License 授权；个别字的笔顺可能与现行规范有出入，请以课本和国家发布的《通用规范汉字笔顺规范》为准。',
      '笔顺堂里的基础字卡：课本写字表以外的字，拼音和组词是另外写的，逐条对照过词典；“字形”一栏（结构、偏旁的意思、哪一部分提示读音）整理自 Make Me a Hanzi 项目的字典数据（源自 Unihan 与 CJKlib，按 LGPL 许可提供），经过程序筛选和改写，拿不准的字宁可不说。这些说明都还没有请语文老师审校，和课本不一致时以课本为准。',
      '字源馆的古文字图形是手绘示意，不是拓片摹本；字源说法以通行观点为准，有争议处从简。',
      '背景音乐和音效由程序用五声音阶现场合成，是原创旋律。',
      '提到的影视剧只作教学举例，版权归原权利人；是否适合孩子观看请家长判断。',
      '笔记只保存在当前设备的浏览器里。',
      '内容由 AI 协助整理并经资料核对，仍可能有疏漏，欢迎指正。'
    ];
    return h('section', { class: 'zy-block m-yanjiu__sec' },
      h('h2', { class: 'zy-h2' }, '说明与致谢'),
      h('ul', { class: 'm-yanjiu__list m-yanjiu__prose' }, items.map(function (t) { return h('li', null, t); }))
    );
  }

  ZY.register({
    id: 'yanjiu',
    mount: function (el) {
      var D = window.ZYDATA || {};
      // papers 可能是 {papers:[...]} 或直接是数组，都兼容
      var P = D.papers;
      var papers = Array.isArray(P) ? P : (P && Array.isArray(P.papers) ? P.papers : []);
      papers = papers.filter(function (p) { return p && p.title; });
      var tb = D.textbook || {};
      el.appendChild(h('div', { class: 'm-yanjiu__root' },
        secBasis(papers),
        secPapers(papers),
        secCurriculum(tb),
        secHowto(),
        secThanks()
      ));
    }
  });
})();
