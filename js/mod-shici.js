/* 《字游记》shici 诗词飞花令 —— 在课本古诗里认字 */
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
  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); }

  // 把一句诗拆成文本节点，令字（或要看的字）用 <em> 标出来
  function marked(text, key, cls) {
    var out = [];
    if (!key) return [text];
    var parts = text.split(key);
    for (var i = 0; i < parts.length; i++) {
      if (parts[i]) out.push(parts[i]);
      if (i < parts.length - 1) out.push(h('em', { class: cls || 'm-shici__hl' }, key));
    }
    return out;
  }
  function src(p) { return '《' + p.t + '》' + p.a + '（' + p.d + '）'; }

  // ---------- 诗句库 ----------
  // 全部出自统编版小学、初中语文教材里的必背古诗词；逐字核对过。
  // t 诗题  a 作者  d 朝代  s 学段
  var POEMS = [
    { x: '春眠不觉晓，处处闻啼鸟。', t: '春晓', a: '孟浩然', d: '唐', s: '小学' },
    { x: '夜来风雨声，花落知多少。', t: '春晓', a: '孟浩然', d: '唐', s: '小学' },
    { x: '桃花潭水深千尺，不及汪伦送我情。', t: '赠汪伦', a: '李白', d: '唐', s: '小学' },
    { x: '停车坐爱枫林晚，霜叶红于二月花。', t: '山行', a: '杜牧', d: '唐', s: '小学' },
    { x: '接天莲叶无穷碧，映日荷花别样红。', t: '晓出净慈寺送林子方', a: '杨万里', d: '宋', s: '小学' },
    { x: '感时花溅泪，恨别鸟惊心。', t: '春望', a: '杜甫', d: '唐', s: '初中' },
    { x: '国破山河在，城春草木深。', t: '春望', a: '杜甫', d: '唐', s: '初中' },
    { x: '床前明月光，疑是地上霜。', t: '静夜思', a: '李白', d: '唐', s: '小学' },
    { x: '小时不识月，呼作白玉盘。', t: '古朗月行（节选）', a: '李白', d: '唐', s: '小学' },
    { x: '春风又绿江南岸，明月何时照我还。', t: '泊船瓜洲', a: '王安石', d: '宋', s: '小学' },
    { x: '京口瓜洲一水间，钟山只隔数重山。', t: '泊船瓜洲', a: '王安石', d: '宋', s: '小学' },
    { x: '秦时明月汉时关，万里长征人未还。', t: '出塞', a: '王昌龄', d: '唐', s: '小学' },
    { x: '月落乌啼霜满天，江枫渔火对愁眠。', t: '枫桥夜泊', a: '张继', d: '唐', s: '小学' },
    { x: '明月几时有？把酒问青天。', t: '水调歌头（明月几时有）', a: '苏轼', d: '宋', s: '初中' },
    { x: '可怜九月初三夜，露似真珠月似弓。', t: '暮江吟', a: '白居易', d: '唐', s: '小学' },
    { x: '竹外桃花三两枝，春江水暖鸭先知。', t: '惠崇春江晚景', a: '苏轼', d: '宋', s: '小学' },
    { x: '等闲识得东风面，万紫千红总是春。', t: '春日', a: '朱熹', d: '宋', s: '小学' },
    { x: '野火烧不尽，春风吹又生。', t: '赋得古原草送别', a: '白居易', d: '唐', s: '小学' },
    { x: '迟日江山丽，春风花草香。', t: '绝句（迟日江山丽）', a: '杜甫', d: '唐', s: '小学' },
    { x: '不知细叶谁裁出，二月春风似剪刀。', t: '咏柳', a: '贺知章', d: '唐', s: '小学' },
    { x: '千磨万击还坚劲，任尔东西南北风。', t: '竹石', a: '郑燮', d: '清', s: '小学' },
    { x: '好雨知时节，当春乃发生。', t: '春夜喜雨', a: '杜甫', d: '唐', s: '小学' },
    { x: '随风潜入夜，润物细无声。', t: '春夜喜雨', a: '杜甫', d: '唐', s: '小学' },
    { x: '儿童散学归来早，忙趁东风放纸鸢。', t: '村居', a: '高鼎', d: '清', s: '小学' },
    { x: '长风破浪会有时，直挂云帆济沧海。', t: '行路难（其一）', a: '李白', d: '唐', s: '初中' },
    { x: '欲渡黄河冰塞川，将登太行雪满山。', t: '行路难（其一）', a: '李白', d: '唐', s: '初中' },
    { x: '白日依山尽，黄河入海流。', t: '登鹳雀楼', a: '王之涣', d: '唐', s: '小学' },
    { x: '两岸青山相对出，孤帆一片日边来。', t: '望天门山', a: '李白', d: '唐', s: '小学' },
    { x: '众鸟高飞尽，孤云独去闲。', t: '独坐敬亭山', a: '李白', d: '唐', s: '小学' },
    { x: '不识庐山真面目，只缘身在此山中。', t: '题西林壁', a: '苏轼', d: '宋', s: '小学' },
    { x: '会当凌绝顶，一览众山小。', t: '望岳', a: '杜甫', d: '唐', s: '初中' },
    { x: '荡胸生曾云，决眦入归鸟。', t: '望岳', a: '杜甫', d: '唐', s: '初中' },
    { x: '山重水复疑无路，柳暗花明又一村。', t: '游山西村', a: '陆游', d: '宋', s: '初中' },
    { x: '水光潋滟晴方好，山色空蒙雨亦奇。', t: '饮湖上初晴后雨', a: '苏轼', d: '宋', s: '小学' },
    { x: '白毛浮绿水，红掌拨清波。', t: '咏鹅', a: '骆宾王', d: '唐', s: '小学' },
    { x: '一水护田将绿绕，两山排闼送青来。', t: '书湖阴先生壁', a: '王安石', d: '宋', s: '小学' },
    { x: '日出江花红胜火，春来江水绿如蓝。', t: '忆江南', a: '白居易', d: '唐', s: '小学' },
    { x: '水何澹澹，山岛竦峙。', t: '观沧海', a: '曹操', d: '东汉', s: '初中' },
    { x: '秋风萧瑟，洪波涌起。', t: '观沧海', a: '曹操', d: '东汉', s: '初中' },
    { x: '清明时节雨纷纷，路上行人欲断魂。', t: '清明', a: '杜牧', d: '唐', s: '小学' },
    { x: '渭城朝雨浥轻尘，客舍青青柳色新。', t: '送元二使安西', a: '王维', d: '唐', s: '小学' },
    { x: '夜阑卧听风吹雨，铁马冰河入梦来。', t: '十一月四日风雨大作（其二）', a: '陆游', d: '宋', s: '初中' },
    { x: '君问归期未有期，巴山夜雨涨秋池。', t: '夜雨寄北', a: '李商隐', d: '唐', s: '初中' },
    { x: '黑云翻墨未遮山，白雨跳珠乱入船。', t: '六月二十七日望湖楼醉书', a: '苏轼', d: '宋', s: '小学' },
    { x: '窗含西岭千秋雪，门泊东吴万里船。', t: '绝句（两个黄鹂鸣翠柳）', a: '杜甫', d: '唐', s: '小学' },
    { x: '遥知不是雪，为有暗香来。', t: '梅花', a: '王安石', d: '宋', s: '小学' },
    { x: '孤舟蓑笠翁，独钓寒江雪。', t: '江雪', a: '柳宗元', d: '唐', s: '小学' },
    { x: '千山鸟飞绝，万径人踪灭。', t: '江雪', a: '柳宗元', d: '唐', s: '小学' },
    { x: '北风卷地白草折，胡天八月即飞雪。', t: '白雪歌送武判官归京', a: '岑参', d: '唐', s: '初中' },
    { x: '不畏浮云遮望眼，自缘身在最高层。', t: '登飞来峰', a: '王安石', d: '宋', s: '初中' },
    { x: '晴空一鹤排云上，便引诗情到碧霄。', t: '秋词（其一）', a: '刘禹锡', d: '唐', s: '初中' },
    { x: '山气日夕佳，飞鸟相与还。', t: '饮酒（其五）', a: '陶渊明', d: '东晋', s: '初中' },
    { x: '北国风光，千里冰封，万里雪飘。', t: '沁园春·雪', a: '毛泽东', d: '现代', s: '初中' }
  ];

  var LING = ['花', '月', '春', '风', '山', '水', '雨', '雪', '云', '鸟'];

  // 每个令字精选的句子（写句子开头几个字来指认；句子必须真的含令字，下面会再检查一遍）
  var PICK = {
    '花': ['桃花潭水', '停车坐爱', '接天莲叶', '感时花溅', '竹外桃花', '山重水复', '日出江花'],
    '月': ['床前明月', '小时不识', '春风又绿', '秦时明月', '月落乌啼', '明月几时', '可怜九月'],
    '春': ['春眠不觉', '国破山河', '等闲识得', '野火烧不', '迟日江山', '好雨知时', '竹外桃花'],
    '风': ['不知细叶', '千磨万击', '随风潜入', '儿童散学', '长风破浪', '秋风萧瑟', '夜来风雨'],
    '山': ['白日依山', '两岸青山', '不识庐山', '会当凌绝', '京口瓜洲', '山气日夕', '千山鸟飞'],
    '水': ['桃花潭水', '白毛浮绿', '一水护田', '水何澹澹', '水光潋滟', '山重水复', '日出江花'],
    '雨': ['清明时节', '渭城朝雨', '好雨知时', '夜阑卧听', '君问归期', '黑云翻墨', '夜来风雨'],
    '雪': ['窗含西岭', '遥知不是', '孤舟蓑笠', '北风卷地', '欲渡黄河', '北国风光'],
    '云': ['众鸟高飞', '不畏浮云', '晴空一鹤', '黑云翻墨', '长风破浪', '荡胸生曾'],
    '鸟': ['春眠不觉', '感时花溅', '众鸟高飞', '千山鸟飞', '山气日夕', '荡胸生曾']
  };
  var BY = {};
  LING.forEach(function (c) {
    BY[c] = [];
    PICK[c].forEach(function (head) {
      for (var i = 0; i < POEMS.length; i++) {
        if (POEMS[i].x.indexOf(head) === 0 && POEMS[i].x.indexOf(c) >= 0) { BY[c].push(POEMS[i]); return; }
      }
    });
  });

  // ---------- 诗里的古今字 ----------
  var GUJIN = [
    { x: '春眠不觉晓，处处闻啼鸟。', k: '晓', gu: '天刚亮的时候', jin: '知道，比如“家喻户晓”', t: '春晓', a: '孟浩然', d: '唐' },
    { x: '春眠不觉晓，处处闻啼鸟。', k: '闻', gu: '听见', jin: '用鼻子闻气味', t: '春晓', a: '孟浩然', d: '唐' },
    { x: '床前明月光，疑是地上霜。', k: '疑', gu: '好像', jin: '怀疑、不相信', t: '静夜思', a: '李白', d: '唐' },
    { x: '停车坐爱枫林晚，霜叶红于二月花。', k: '坐', gu: '因为', jin: '坐下', t: '山行', a: '杜牧', d: '唐' },
    { x: '儿童急走追黄蝶，飞入菜花无处寻。', k: '走', gu: '跑', jin: '一步一步地走路', t: '宿新市徐公店', a: '杨万里', d: '宋' },
    { x: '可怜九月初三夜，露似真珠月似弓。', k: '可怜', gu: '可爱', jin: '让人同情', t: '暮江吟', a: '白居易', d: '唐' },
    { x: '欲穷千里目，更上一层楼。', k: '穷', gu: '尽，看到尽头', jin: '没有钱，贫穷', t: '登鹳雀楼', a: '王之涣', d: '唐' },
    { x: '但使龙城飞将在，不教胡马度阴山。', k: '但', gu: '只，只要', jin: '“但是”，表示话要转个弯', t: '出塞', a: '王昌龄', d: '唐' },
    { x: '京口瓜洲一水间，钟山只隔数重山。', k: '间', gu: '隔开（这里读 jiàn）', jin: '中间、房间（读 jiān）', t: '泊船瓜洲', a: '王安石', d: '宋' },
    { x: '劝君更尽一杯酒，西出阳关无故人。', k: '更', gu: '再', jin: '更加，比如“更好”', t: '送元二使安西', a: '王维', d: '唐' },
    { x: '不知细叶谁裁出，二月春风似剪刀。', k: '裁', gu: '用剪刀剪出来', jin: '还常用在“裁判”“裁员”里', t: '咏柳', a: '贺知章', d: '唐' },
    { x: '春风又绿江南岸，明月何时照我还。', k: '绿', gu: '吹绿，使……变绿（颜色词当动词用）', jin: '绿色，是个颜色词', t: '泊船瓜洲', a: '王安石', d: '宋' }
  ];

  // ---------- 状态 ----------
  var root, tabsEl, panels = {}, cur = '花', curTab = 'feihua';
  var chipBtns = {}, feihuaBody, bestEl;

  // ================= 一、飞花令 =================
  function buildFeihua() {
    var p = h('div', { class: 'zy-stack zy-stack--lg' });
    p.appendChild(h('div', { class: 'm-shici__intro zy-card' },
      h('p', { class: 'zy-eyebrow' }, '什么是飞花令'),
      h('p', { class: 'zy-p' }, '飞花令是古人喝酒聚会时玩的文字游戏：先定一个字，大家轮流说出含这个字的诗句，接不上就算输。')
    ));

    var chips = h('div', { class: 'zy-row m-shici__chips', role: 'group', 'aria-label': '选一个令字' });
    LING.forEach(function (c) {
      var b = h('button', {
        class: 'zy-chip m-shici__chip', type: 'button', 'aria-pressed': c === cur ? 'true' : 'false',
        onclick: function () { pick(c); }
      }, c);
      chipBtns[c] = b;
      chips.appendChild(b);
    });
    p.appendChild(h('div', { class: 'zy-stack' },
      h('h2', { class: 'zy-h2' }, '选一个令字'),
      chips
    ));

    bestEl = h('span', { class: 'zy-muted' });
    p.appendChild(h('div', { class: 'zy-row' },
      h('button', { class: 'zy-btn zy-btn--primary', type: 'button', onclick: startRound }, '闯一轮（6 题）'),
      h('button', { class: 'zy-btn', type: 'button', onclick: showAll }, '看全部诗句'),
      bestEl
    ));

    feihuaBody = h('div', { class: 'm-shici__body', 'aria-live': 'polite' });
    p.appendChild(feihuaBody);
    updateBest();
    showAll();
    return p;
  }

  function pick(c) {
    if (!BY[c]) return;
    cur = c;
    LING.forEach(function (k) { chipBtns[k].setAttribute('aria-pressed', k === c ? 'true' : 'false'); });
    ZY.sfx('pluck');
    showAll();
  }

  function updateBest() {
    var best = ZY.store.get('shici.best', 0);
    bestEl.textContent = best ? '最好成绩：答对 ' + best + ' / 6' : '还没有闯过，试试看';
  }

  // —— 看全部 ——
  function showAll() {
    clear(feihuaBody);
    var list = BY[cur];
    feihuaBody.appendChild(h('p', { class: 'zy-muted' }, '含“' + cur + '”的课本名句，一共 ' + list.length + ' 句：'));
    var ul = h('ul', { class: 'm-shici__list' });
    list.forEach(function (p) {
      ul.appendChild(h('li', { class: 'zy-card m-shici__item' },
        h('p', { class: 'm-shici__line zy-kai' }, marked(p.x, cur)),
        h('p', { class: 'zy-muted m-shici__src' }, src(p), ' ', h('span', { class: 'zy-tag' }, p.s)),
        h('div', { class: 'zy-row' },
          ZY.ui.speakBtn(p.x),
          ZY.ui.noteBtn(function () {
            return { kind: '摘抄', title: '《' + p.t + '》' + p.a, body: p.x, char: cur, from: 'shici' };
          }, '收进笔记本')
        )
      ));
    });
    feihuaBody.appendChild(ul);
  }

  // —— 闯一轮 ——
  var round = null;
  function startRound() {
    var ch = cur;
    var own = shuffle(BY[ch]);
    while (own.length < 6) own = own.concat(shuffle(BY[ch]));
    var others = POEMS.filter(function (p) { return p.x.indexOf(ch) < 0; });
    var qs = own.slice(0, 6).map(function (right) {
      var wrong = shuffle(others).slice(0, 3);
      return { right: right, opts: shuffle([right].concat(wrong)) };
    });
    round = { ch: ch, qs: qs, i: 0, ok: 0 };
    ZY.sfx('page');
    renderQ();
  }

  function renderQ() {
    // 焦点原本在题目区里（“下一题”“再闯一轮”）时，重画后要把焦点接回来
    var lost = feihuaBody.contains(document.activeElement);
    clear(feihuaBody);
    var r = round, q = r.qs[r.i], done = false;
    var bar = h('div', { class: 'zy-progress', 'aria-hidden': 'true' }, h('i', { style: 'width:' + Math.round(r.i / 6 * 100) + '%' }));
    var info = h('div', { class: 'm-shici__info' });
    var okEl = h('span', { class: 'zy-muted' }, '已答对 ' + r.ok);
    var next = h('button', { class: 'zy-btn zy-btn--primary', type: 'button', hidden: 'hidden', onclick: function () {
      r.i++;
      if (r.i >= r.qs.length) finish(); else renderQ();
    } }, r.i === 5 ? '看成绩' : '下一题');

    var btns = q.opts.map(function (p) {
      var b = h('button', { class: 'zy-btn m-shici__opt', type: 'button' }, p.x);
      b.addEventListener('click', function () {
        if (done) return;
        done = true;
        var good = p === q.right;
        btns.forEach(function (o, idx) {
          o.disabled = true;
          if (q.opts[idx] === q.right) {
            o.classList.add('is-ok');
            clear(o);
            // 包成一个整体：按钮是弹性布局，散开的文字和 <em> 会被当成几块，令字两边多出空隙
            o.appendChild(h('span', {}, marked(q.right.x, r.ch)));
          }
        });
        if (good) {
          r.ok++;
          okEl.textContent = '已答对 ' + r.ok;
          ZY.sfx('ok');
          info.appendChild(h('p', { class: 'zy-p' }, '答对了！这一句里有“' + r.ch + '”。'));
        } else {
          b.classList.add('is-bad');
          ZY.sfx('bad');
          info.appendChild(h('p', { class: 'zy-p' }, '这句里没有“' + r.ch + '”。绿色、打 ✓ 的那句才是，找找“' + r.ch + '”在哪儿。'));
        }
        info.appendChild(h('div', { class: 'zy-row' },
          h('span', { class: 'zy-muted' }, src(q.right) + ' · ' + q.right.s),
          ZY.ui.speakBtn(q.right.x)
        ));
        next.hidden = false;
        next.focus();
      });
      return b;
    });

    feihuaBody.appendChild(h('div', { class: 'zy-card m-shici__play zy-stack' },
      h('div', { class: 'zy-row m-shici__bar' },
        h('span', { class: 'zy-eyebrow' }, '令字“' + r.ch + '” · 第 ' + (r.i + 1) + ' / 6 题'),
        okEl
      ),
      bar,
      h('p', { class: 'zy-p' }, '下面哪一句里有“' + r.ch + '”字？'),
      h('div', { class: 'm-shici__opts' }, btns),
      info,
      h('div', { class: 'zy-row' }, next)
    ));
    if (r.i > 0 || lost) btns[0].focus();
  }

  function finish() {
    var r = round;
    clear(feihuaBody);
    var best = ZY.store.get('shici.best', 0);
    if (r.ok > best) ZY.store.set('shici.best', r.ok);
    updateBest();
    // 结束页整块重画，原来的“看成绩”按钮没了；把焦点放到“再闯一轮”上，键盘和读屏用户不会掉回页面顶层
    var again = h('button', { class: 'zy-btn zy-btn--primary', type: 'button', onclick: startRound }, '再闯一轮');
    var msg = r.ok >= 5 ? '真厉害，你就是“飞花令主”。' : (r.ok >= 3 ? '不错，再来一轮能更好。' : '多读几遍“看全部”，再来挑战。');
    feihuaBody.appendChild(h('div', { class: 'zy-card m-shici__end zy-stack' },
      h('p', { class: 'zy-eyebrow' }, '令字“' + r.ch + '”闯关结束'),
      h('p', { class: 'm-shici__score zy-kai' }, '答对 ' + r.ok + ' / 6'),
      h('p', { class: 'zy-p' }, msg),
      h('div', { class: 'zy-row' },
        again,
        h('button', { class: 'zy-btn', type: 'button', onclick: showAll }, '看全部诗句')
      )
    ));
    again.focus();
    if (r.ok >= 5) {
      if (!ZY.seals.award('shici-feihua', '飞花令主')) ZY.sfx('stamp'); // 新印章时 award() 已经响过一次
    }
    round = null;
  }

  // ================= 二、诗里的古今字 =================
  function buildGujin() {
    var grid = h('div', { class: 'zy-grid m-shici__gj' });
    GUJIN.forEach(function (g) {
      grid.appendChild(h('article', { class: 'zy-card m-shici__gjcard' },
        h('p', { class: 'm-shici__gjline zy-kai' }, marked(g.x, g.k, 'm-shici__key')),
        h('p', { class: 'zy-muted m-shici__src' }, src(g)),
        h('dl', { class: 'm-shici__dl' },
          h('dt', {}, '诗里的“' + g.k + '”'),
          h('dd', {}, g.gu),
          h('dt', {}, '今天常用'),
          h('dd', {}, g.jin)
        )
      ));
    });
    return h('div', { class: 'zy-stack zy-stack--lg' },
      h('div', { class: 'zy-stack' },
        h('h2', { class: 'zy-h2' }, '诗里的字，古今不一样'),
        h('p', { class: 'zy-p' }, '同一个字，古人用的意思和我们今天常用的，有时差得很远。读诗时留心这些字，就不会读偏。解释都依照课本注释。'),
        h('div', { class: 'zy-row' },
          h('button', { class: 'zy-btn zy-btn--sm', type: 'button', onclick: function () { ZY.go('keben', { tab: 'junior' }); } }, '去“课本同步”看初中文言')
        )
      ),
      grid
    );
  }

  // ================= 三、我的诗签 =================
  var TONES = [
    { id: 'xuan', name: '宣纸' },
    { id: 'qing', name: '石青' },
    { id: 'lv', name: '石绿' },
    { id: 'zhe', name: '赭石' }
  ];

  function buildQian() {
    var saved = ZY.store.get('shici.qian', null) || {};
    var idx = typeof saved.i === 'number' && POEMS[saved.i] ? saved.i : 0;
    var tone = saved.tone || 'xuan';

    var sel = h('select', { class: 'zy-input m-shici__sel', id: 'm-shici-sel' });
    POEMS.forEach(function (p, i) {
      var o = h('option', { value: String(i) }, p.x + ' ——' + p.t);
      if (i === idx) o.selected = true;
      sel.appendChild(o);
    });

    var toneBtns = {};
    var toneRow = h('div', { class: 'zy-row', role: 'group', 'aria-label': '选底色' });
    TONES.forEach(function (t) {
      var b = h('button', {
        class: 'zy-chip m-shici__tone', type: 'button', 'aria-pressed': t.id === tone ? 'true' : 'false',
        onclick: function () { tone = t.id; draw(); }
      }, h('i', { class: 'm-shici__swatch m-shici__swatch--' + t.id, 'aria-hidden': 'true' }), t.name);
      toneBtns[t.id] = b;
      toneRow.appendChild(b);
    });

    var card = h('div', { class: 'm-shici__qian' });

    function draw() {
      var p = POEMS[idx];
      ZY.store.set('shici.qian', { i: idx, tone: tone });
      TONES.forEach(function (t) { toneBtns[t.id].setAttribute('aria-pressed', t.id === tone ? 'true' : 'false'); });
      card.className = 'm-shici__qian m-shici__qian--' + tone;
      clear(card);
      // 按逗号、句号分成几列
      var cols = p.x.match(/[^，。？！]+[，。？！]?/g) || [p.x];
      // 逗号句号单独包一层，换用带竖排标点的字体，才会落在字的右上角（问号叹号竖排本来就居中，不用换）
      var text = h('div', { class: 'm-shici__qtext zy-brush' }, cols.map(function (c) {
        return h('span', { class: 'm-shici__qcol' }, c.split(/([，。、；：])/).map(function (s, k) {
          return (k % 2) ? h('span', { class: 'm-shici__qp' }, s) : s;
        }).filter(Boolean));
      }));
      card.appendChild(text);
      card.appendChild(h('div', { class: 'm-shici__qsign zy-kai' }, '《' + p.t + '》 ' + p.d + ' · ' + p.a));
      card.appendChild(h('span', { class: 'zy-seal m-shici__qseal' }, '字游记'));
      card.setAttribute('role', 'img');
      card.setAttribute('aria-label', '诗签：' + p.x + ' 出自' + src(p));
    }

    sel.addEventListener('change', function () { idx = parseInt(sel.value, 10) || 0; draw(); });
    draw();

    return h('div', { class: 'zy-split m-shici__qwrap' },
      h('div', { class: 'zy-stack' },
        h('h2', { class: 'zy-h2' }, '做一张我的诗签'),
        h('p', { class: 'zy-p' }, '挑一句最喜欢的诗，配一种颜色，就成了一张竖着写的诗签，像古人夹在书里的那种。'),
        h('div', { class: 'zy-field' }, h('label', { for: 'm-shici-sel' }, '第一步：选一句诗'), sel),
        h('div', { class: 'zy-field' }, h('span', {}, '第二步：选底色'), toneRow),
        h('div', { class: 'zy-row' },
          h('button', { class: 'zy-btn', type: 'button', onclick: function () {
            idx = Math.floor(Math.random() * POEMS.length); sel.value = String(idx); ZY.sfx('page'); draw();
          } }, '随机来一句'),
          ZY.ui.noteBtn(function () {
            var p = POEMS[idx], tn = TONES.filter(function (t) { return t.id === tone; })[0];
            return { kind: '摘抄', title: '诗签 · 《' + p.t + '》' + p.a, body: p.x + '（' + (tn ? tn.name : '') + '底色诗签）', from: 'shici' };
          }, '收进笔记本')
        )
      ),
      h('div', { class: 'm-shici__qstage' }, card)
    );
  }

  // ================= 总装 =================
  function setTab(id) {
    if (!panels[id]) return;
    curTab = id;
    Object.keys(panels).forEach(function (k) { panels[k].hidden = k !== id; });
  }

  ZY.register({
    id: 'shici',
    mount: function (el, params) {
      root = el;
      panels.feihua = buildFeihua();
      panels.gujin = buildGujin();
      panels.qian = buildQian();
      tabsEl = ZY.ui.tabs([
        { id: 'feihua', label: '飞花令' },
        { id: 'gujin', label: '诗里的古今字' },
        { id: 'qian', label: '我的诗签' }
      ], setTab, 'feihua');
      el.appendChild(h('div', { class: 'zy-stack zy-stack--lg m-shici__wrap' },
        tabsEl,
        panels.feihua, panels.gujin, panels.qian
      ));
      setTab('feihua');
      this.show(params);
    },
    show: function (params) {
      if (!root) return;
      if (params && params.char && BY[params.char]) {
        if (tabsEl && tabsEl.select) tabsEl.select('feihua');
        setTab('feihua');
        if (params.char !== cur || round) { round = null; }
        cur = params.char;
        LING.forEach(function (k) { chipBtns[k].setAttribute('aria-pressed', k === cur ? 'true' : 'false'); });
        showAll();
      }
    },
    hide: function () { if (window.speechSynthesis) { try { window.speechSynthesis.cancel(); } catch (e) { /* 忽略 */ } } }
  });
})();
