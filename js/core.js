/* 《字游记》外壳：模块注册与切换、存储、笔记/生字本/印章、笔顺数据、通用小部件 */
(function () {
  'use strict';
  var ZY = window.ZY = window.ZY || {};
  window.ZYDATA = window.ZYDATA || {};
  var doc = document;

  /* ---------- 减少动效 ---------- */
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  ZY.reduced = !!(mq && mq.matches);
  if (mq) {
    var onMq = function (e) { ZY.reduced = e.matches; };
    if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq);
  }

  /* ---------- DOM 小工具 ---------- */
  var PROPS = { value: 1, checked: 1, disabled: 1, selected: 1, hidden: 1, readOnly: 1, indeterminate: 1 };
  function append(el, c) {
    if (c == null || c === false || c === true) return;
    if (Array.isArray(c)) { for (var i = 0; i < c.length; i++) append(el, c[i]); return; }
    if (c.nodeType) el.appendChild(c); else el.appendChild(doc.createTextNode(String(c)));
  }
  function h(tag, props) {
    var el = doc.createElement(tag), k, v;
    if (props) {
      for (k in props) {
        if (!Object.prototype.hasOwnProperty.call(props, k)) continue;
        v = props[k];
        if (v == null) continue;
        if (k === 'class' || k === 'className') { if (v) el.className = v; }
        else if (k === 'style') { if (typeof v === 'string') el.style.cssText = v; else { for (var s in v) el.style[s] = v[s]; } }
        else if (k === 'dataset') { for (var d in v) el.dataset[d] = v[d]; }
        else if (k === 'text') el.textContent = v;
        else if (k.slice(0, 2) === 'on' && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
        else if (k === 'htmlFor') el.setAttribute('for', v);
        else if (PROPS[k]) el[k] = v;
        else if (k === 'readonly') el.readOnly = !!v;
        else if (v === false) { if (k.slice(0, 5) === 'aria-') el.setAttribute(k, 'false'); }
        else if (v === true) el.setAttribute(k, k.slice(0, 5) === 'aria-' ? 'true' : '');
        else el.setAttribute(k, String(v));
      }
    }
    for (var i = 2; i < arguments.length; i++) append(el, arguments[i]);
    if (tag === 'button' && !el.getAttribute('type')) el.setAttribute('type', 'button');
    return el;
  }
  ZY.h = h;
  function first(ch) { return ch ? Array.from(String(ch))[0] : ''; }
  function cssVar(name, fb) {
    try { var v = getComputedStyle(doc.documentElement).getPropertyValue(name).trim(); return v || fb; } catch (e) { return fb; }
  }
  ZY.cssVar = cssVar;

  /* ---------- 事件 ---------- */
  var listeners = {};
  ZY.on = function (ev, fn) {
    (listeners[ev] = listeners[ev] || []).push(fn);
    return function () { var a = listeners[ev] || [], i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); };
  };
  function emit(ev, data) {
    (listeners[ev] || []).slice().forEach(function (fn) { try { fn(data); } catch (e) { if (window.console) console.error(e); } });
  }
  ZY.emit = emit;

  /* ---------- 存储（localStorage 不可用时退回内存） ---------- */
  var mem = {}, LS = null, memOnly = {}, saveWarned = false;
  try { LS = window.localStorage; LS.setItem('zyj.__t', '1'); LS.removeItem('zyj.__t'); } catch (e) { LS = null; }
  // 第一次存不进去时提醒一次（隐私模式、内嵌页面、存储已满）
  function warnNoSave() {
    if (saveWarned) return; saveWarned = true;
    setTimeout(function () { ZY.toast(LS ? '这台设备的存储空间满了：刚才的内容只能留到关掉页面为止，重要的请先复制出来。' : '这里现在保存不了内容（可能是隐私模式或内嵌页面）：笔记、进度只在这次打开期间有效，关掉页面就没了，重要的请先复制出来。', { ms: 7000 }); }, 0);
  }
  ZY.store = {
    // 能不能长久保存（关掉页面后还在）：各版块可据此给出提示
    persistent: function () { for (var x in memOnly) return false; return !!LS; },
    get: function (k, fb) {
      try {
        var raw = (LS && !memOnly[k]) ? LS.getItem('zyj.' + k) : mem[k];
        if (raw == null) return fb;
        var v = JSON.parse(raw);
        return v == null ? fb : v;
      } catch (e) { return fb; }
    },
    set: function (k, v) {
      var raw;
      try { raw = JSON.stringify(v); } catch (e) { return v; }
      mem[k] = raw;
      if (!LS) warnNoSave();
      try { if (LS) { LS.setItem('zyj.' + k, raw); delete memOnly[k]; } } catch (e2) { memOnly[k] = 1; warnNoSave(); /* 存不下就只留在内存，之后读也读内存里的新值 */ }
      return v;
    }
  };

  /* ---------- 轻提示与对话框 ---------- */
  var toastBox;
  ZY.toast = function (msg, opts) {
    opts = opts || {};
    if (!toastBox) { toastBox = h('div', { class: 'zy-toasts', role: 'status', 'aria-live': 'polite' }); doc.body.appendChild(toastBox); }
    var t = h('div', { class: 'zy-toast' + (opts.seal ? ' zy-toast--seal' : '') }, opts.seal ? h('b', null, '印') : null, String(msg));
    toastBox.appendChild(t);
    while (toastBox.children.length > 3) toastBox.removeChild(toastBox.firstChild);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, opts.ms || 2800);
  };
  ZY.dialog = function (o) {
    o = o || {};
    return new Promise(function (resolve) {
      var last = doc.activeElement;
      var actions = (o.actions && o.actions.length) ? o.actions : [{ label: '知道了', value: true, primary: true }];
      // 换到别的版块（如按浏览器/手机的返回键）时，按“取消”关掉弹窗，免得它留在别的版块上
      var offRoute = ZY.on('route', function () { close(null); });
      function close(v) {
        offRoute();
        doc.removeEventListener('keydown', onKey, true);
        if (mask.parentNode) mask.parentNode.removeChild(mask);
        try { if (last && last.focus) last.focus(); } catch (e) {}
        resolve(v);
      }
      function onKey(e) {
        if (e.key === 'Escape') { e.preventDefault(); close(null); return; }
        if (e.key !== 'Tab') return; // Tab 键只在对话框里转圈，不跑到遮罩后面
        var f = box.querySelectorAll('button,a[href],input,select,textarea,[tabindex]:not([tabindex="-1"])');
        if (!f.length) return;
        var a = f[0], z = f[f.length - 1];
        if (!box.contains(doc.activeElement)) { e.preventDefault(); a.focus(); }
        else if (e.shiftKey && doc.activeElement === a) { e.preventDefault(); z.focus(); }
        else if (!e.shiftKey && doc.activeElement === z) { e.preventDefault(); a.focus(); }
      }
      var btns = actions.map(function (a) {
        return h('button', { class: 'zy-btn' + (a.primary ? ' zy-btn--primary' : ''), onclick: function () { close(a.value); } }, a.label);
      });
      var box = h('div', { class: 'zy-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': o.title || '提示' },
        o.title ? h('h2', { class: 'zy-dialog__title' }, o.title) : null,
        o.body ? (o.body.nodeType ? o.body : h('p', { class: 'zy-p' }, String(o.body))) : null,
        h('div', { class: 'zy-dialog__actions' }, btns));
      var mask = h('div', { class: 'zy-dialog__mask', onclick: function (e) { if (e.target === mask) close(null); } }, box);
      doc.body.appendChild(mask);
      doc.addEventListener('keydown', onKey, true);
      var focusBtn = btns[btns.length - 1];
      for (var i = 0; i < actions.length; i++) if (actions[i].primary) focusBtn = btns[i];
      // 有“先不删 / 先留着”这类取消按钮（value 为 false 或空）时，默认聚焦它：误按回车不会直接执行删除、清空
      if (actions.length > 1) for (var j = 0; j < actions.length; j++) if (actions[j].value === false || actions[j].value == null) { focusBtn = btns[j]; break; }
      try { focusBtn.focus(); } catch (e) {}
    });
  };

  /* ---------- 声音 ---------- */
  ZY.sfx = function (name) { try { if (ZY.audio && ZY.audio.sfx) ZY.audio.sfx(name); } catch (e) {} };
  var canSpeak = false;
  try { canSpeak = !!(window.speechSynthesis && window.SpeechSynthesisUtterance); } catch (e) { canSpeak = false; }
  ZY.canSpeak = canSpeak;
  ZY.speak = function (text) {
    if (!canSpeak || !text) return false;
    try {
      var s = window.speechSynthesis;
      s.cancel();
      var u = new window.SpeechSynthesisUtterance(String(text));
      u.lang = 'zh-CN'; u.rate = 0.85;
      var vs = s.getVoices ? s.getVoices() : [];
      for (var i = 0; i < vs.length; i++) {
        var l = (vs[i].lang || '').replace('_', '-').toLowerCase();
        if (l === 'zh-cn' || l.indexOf('zh-hans') === 0 || l === 'cmn-hans-cn') { u.voice = vs[i]; break; }
      }
      s.speak(u);
      return true;
    } catch (e) { return false; }
  };

  /* ---------- 笔记 / 生字本 / 印章 ---------- */
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  var notes = ZY.store.get('notes', []);
  notes = Array.isArray(notes) ? notes.filter(function (n) { return n && typeof n === 'object'; }) : []; // 存储里混进坏条目时先滤掉
  function saveNotes() { ZY.store.set('notes', notes); emit('notes', notes.slice()); }
  ZY.notes = {
    add: function (n) {
      n = n || {};
      var note = { id: uid(), time: Date.now(), kind: n.kind || '随笔', title: String(n.title || ''), body: String(n.body || ''), char: first(n.char), from: n.from || '' };
      notes.unshift(note); saveNotes(); return note;
    },
    list: function () { return notes.slice(); },
    update: function (id, patch) {
      for (var i = 0; i < notes.length; i++) if (notes[i].id === id) {
        for (var k in patch) if (k !== 'id' && Object.prototype.hasOwnProperty.call(patch, k)) notes[i][k] = patch[k];
        saveNotes(); return notes[i];
      }
      return null;
    },
    remove: function (id) { var n0 = notes.length; notes = notes.filter(function (x) { return x.id !== id; }); if (notes.length !== n0) saveNotes(); }
  };

  var DAY = 86400000, GAPS = [1, 2, 4, 7, 15];
  var favs = ZY.store.get('fav', []);
  favs = Array.isArray(favs) ? favs.filter(function (f) { return f && typeof f.char === 'string'; }) : [];
  favs.forEach(function (f) { if (!(f.level >= 1)) f.level = 1; if (f.due == null || !isFinite(f.due)) f.due = f.added || Date.now(); }); // 旧条目缺字段时补默认值
  function saveFav() { ZY.store.set('fav', favs); emit('fav', ZY.fav.list()); }
  function favIdx(ch) { for (var i = 0; i < favs.length; i++) if (favs[i].char === ch) return i; return -1; }
  ZY.fav = {
    has: function (ch) { return favIdx(first(ch)) >= 0; },
    toggle: function (ch) {
      ch = first(ch); if (!ch) return false;
      var i = favIdx(ch);
      if (i >= 0) { favs.splice(i, 1); saveFav(); return false; }
      favs.unshift({ char: ch, added: Date.now(), level: 1, due: Date.now() }); saveFav(); return true;
    },
    list: function () { return favs.map(function (f) { return { char: f.char, added: f.added, level: f.level, due: f.due }; }); },
    review: function (ch, ok) {
      var i = favIdx(first(ch)); if (i < 0) return null;
      var f = favs[i];
      if (ok) { f.due = Date.now() + GAPS[Math.min(GAPS.length, Math.max(1, f.level)) - 1] * DAY; f.level = Math.min(5, f.level + 1); }
      else { f.level = 1; f.due = Date.now(); }
      saveFav(); return { char: f.char, level: f.level, due: f.due };
    }
  };

  var seals = ZY.store.get('seals', []);
  seals = Array.isArray(seals) ? seals.filter(function (s) { return s && s.id; }) : [];
  ZY.seals = {
    has: function (id) { return seals.some(function (s) { return s.id === id; }); },
    award: function (id, name) {
      if (!id || ZY.seals.has(id)) return false;
      seals.push({ id: id, name: name || id, time: Date.now() });
      ZY.store.set('seals', seals); emit('seals', ZY.seals.list());
      ZY.toast('获得印章：' + (name || id), { seal: true, ms: 3600 });
      ZY.sfx('stamp');
      return true;
    },
    list: function () { return seals.map(function (s) { return { id: s.id, name: s.name, time: s.time }; }); }
  };

  // 另一个标签页改了笔记/生字本/印章：重新读进来，免得这边下次保存时把那边的新内容覆盖掉
  window.addEventListener('storage', function (e) {
    var k = e.key, v;
    if (k === 'zyj.notes') { v = ZY.store.get('notes', []); notes = Array.isArray(v) ? v.filter(function (n) { return n && typeof n === 'object'; }) : []; emit('notes', notes.slice()); }
    else if (k === 'zyj.fav') { v = ZY.store.get('fav', []); favs = Array.isArray(v) ? v.filter(function (f) { return f && typeof f.char === 'string'; }) : [];
      favs.forEach(function (f) { if (!(f.level >= 1)) f.level = 1; if (f.due == null || !isFinite(f.due)) f.due = f.added || Date.now(); }); // 同步进来的条目缺字段时也补默认值
      emit('fav', ZY.fav.list()); }
    else if (k === 'zyj.seals') { v = ZY.store.get('seals', []); seals = Array.isArray(v) ? v.filter(function (s) { return s && s.id; }) : []; emit('seals', ZY.seals.list()); }
  });

  /* ---------- 强调色 ---------- */
  ZY.setAccent = function (hex, name) {
    if (!/^#[0-9a-fA-F]{6}$/.test(String(hex || ''))) return;
    doc.documentElement.style.setProperty('--accent', hex);
    ZY.store.set('accent', { hex: hex, name: name || '' });
    emit('accent', { hex: hex, name: name || '' });
  };
  (function () { var a = ZY.store.get('accent', null); if (a && /^#[0-9a-fA-F]{6}$/.test(a.hex || '')) doc.documentElement.style.setProperty('--accent', a.hex); })();

  /* ---------- 笔顺数据（按码位分块，用 <script> 懒加载，双击打开本地文件也能用） ---------- */
  var chunks = {}, waits = {};
  var NS = 'http://www.w3.org/2000/svg';
  ZY.stroke = { _ids: null };
  ZY.stroke._chunk = function (id, data) { chunks[id] = data || {}; };
  function loadChunk(id) {
    if (chunks[id]) return Promise.resolve(chunks[id]);
    if (ZY.stroke._ids && ZY.stroke._ids.indexOf(id) < 0) return Promise.resolve({});
    if (waits[id]) return waits[id];
    waits[id] = new Promise(function (resolve) {
      var s = doc.createElement('script');
      s.src = 'data/strokes/k' + id + '.js';
      s.async = true;
      s.onload = function () { resolve(chunks[id] || {}); };
      s.onerror = function () { delete waits[id]; resolve({}); };
      doc.head.appendChild(s);
    });
    return waits[id];
  }
  ZY.stroke.data = function (ch) {
    ch = first(ch);
    if (!ch) return Promise.resolve(null);
    var cp = ch.codePointAt(0);
    if (cp < 0x2E80 || cp > 0x9FFF) return Promise.resolve(null);
    return loadChunk(cp >> 7).then(function (c) { return (c && c[ch]) || null; });
  };
  function fallback(el, ch, size) {
    el.textContent = '';
    el.appendChild(h('span', { class: 'zy-stroke-fallback', style: 'font-size:' + Math.round((size || 120) * 0.74) + 'px;width:' + (size || 120) + 'px;height:' + (size || 120) + 'px' }, ch));
  }
  ZY.stroke.fallback = fallback;
  function svgEl(tag, attrs) { var e = doc.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); return e; }
  var clipN = 0;
  ZY.stroke.static = function (el, ch, o) {
    o = o || {}; ch = first(ch);
    var size = o.size || el.clientWidth || 120;
    return ZY.stroke.data(ch).then(function (d) {
      if (!d || !d.strokes) { fallback(el, ch, size); return false; }
      el.textContent = '';
      var n = d.strokes.length, partial = o.upTo != null, upTo = partial ? Math.max(0, Math.min(n, o.upTo)) : n;
      var color = o.color || 'currentColor', hi = o.highlight || cssVar('--zhu', '#C4372C');
      var svg = svgEl('svg', { width: size, height: size, viewBox: '0 0 1024 1024', role: 'img', 'aria-label': partial ? ('“' + ch + '”写到第 ' + upTo + ' 笔') : ch });
      var g = svgEl('g', { transform: 'scale(1,-1) translate(0,-900)' });
      for (var i = 0; i < n; i++) {
        var p;
        if (i >= upTo) {
          if (o.ghost === false) continue;
          p = svgEl('path', { d: d.strokes[i], fill: color, 'fill-opacity': '0.1' });
        } else {
          var isLast = partial && i === upTo - 1 && o.highlightLast !== false;
          p = svgEl('path', { d: d.strokes[i], fill: isLast ? hi : color });
          if (isLast && o.animateLast && !ZY.reduced && d.medians && d.medians[i]) {
            var id = 'zyclip' + (++clipN), cp = svgEl('clipPath', { id: id });
            cp.appendChild(svgEl('path', { d: d.strokes[i] }));
            g.appendChild(cp);
            var m = d.medians[i], dd = '', len = 0;
            for (var j = 0; j < m.length; j++) {
              dd += (j ? 'L' : 'M') + m[j][0] + ' ' + m[j][1];
              if (j) len += Math.sqrt(Math.pow(m[j][0] - m[j - 1][0], 2) + Math.pow(m[j][1] - m[j - 1][1], 2));
            }
            len = Math.ceil(len) + 220;
            p = svgEl('path', { d: dd, fill: 'none', stroke: hi, 'stroke-width': '220', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'clip-path': 'url(#' + id + ')', 'stroke-dasharray': len + ' ' + len, 'stroke-dashoffset': String(len) });
            p.style.transition = 'stroke-dashoffset ' + Math.max(380, Math.round(len * 0.9)) + 'ms cubic-bezier(.3,.6,.3,1)';
            (function (path) { requestAnimationFrame(function () { requestAnimationFrame(function () { path.setAttribute('stroke-dashoffset', '0'); }); }); })(p);
          }
        }
        g.appendChild(p);
      }
      svg.appendChild(g); el.appendChild(svg);
      return true;
    });
  };
  ZY.stroke.writer = function (el, ch, opts) {
    ch = first(ch); opts = opts || {};
    var w = opts.width || el.clientWidth || 160;
    return ZY.stroke.data(ch).then(function (d) {
      if (!d || !window.HanziWriter) { fallback(el, ch, w); return null; }
      el.textContent = '';
      var o = {
        width: w, height: opts.height || w, padding: Math.round(w * 0.05),
        strokeColor: cssVar('--ink', '#18262B'), outlineColor: 'rgba(24,38,43,.13)', radicalColor: null,
        highlightColor: cssVar('--zhu', '#C4372C'), drawingColor: cssVar('--qing', '#1F5E8A'), drawingWidth: Math.max(6, Math.round(w / 16)),
        showOutline: true, showCharacter: true, strokeAnimationSpeed: 1, delayBetweenStrokes: 240,
        showHintAfterMisses: 2, highlightOnComplete: true,
        charDataLoader: function (c, done) { ZY.stroke.data(c).then(function (x) { if (x) done(x); }); }
      };
      for (var k in opts) if (Object.prototype.hasOwnProperty.call(opts, k) && opts[k] !== undefined && k !== 'fluid') o[k] = opts[k];
      try {
        var wr = window.HanziWriter.create(el, ch, o);
        // fluid：让画出来的字跟着外框一起缩放（只用于“只看不描”的地方；描红要按真实尺寸算手指位置）
        if (opts.fluid) {
          var svg = el.querySelector('svg');
          if (svg) { svg.setAttribute('viewBox', '0 0 ' + o.width + ' ' + o.height); svg.style.width = '100%'; svg.style.height = '100%'; svg.style.display = 'block'; }
        }
        return wr;
      } catch (e) { fallback(el, ch, w); return null; }
    });
  };

  /* ---------- 通用小部件 ---------- */
  var ui = ZY.ui = {};
  ui.tian = function (ch, o) {
    o = o || {}; ch = first(ch);
    var size = o.size || 160;
    var box = h(o.animate ? 'button' : 'div', { class: 'zy-tian' + (o.mi ? ' zy-tian--mi' : ''), style: 'width:' + size + 'px;max-width:100%;flex:0 0 auto', 'aria-label': o.animate ? ('“' + ch + '”的笔顺，点一下重播') : ch });
    var inner = h('div', { style: 'width:100%;height:100%' });
    box.appendChild(inner);
    requestAnimationFrame(function () {
      var w = box.clientWidth || size;
      if (o.animate) {
        ZY.stroke.writer(inner, ch, { width: w, height: w, fluid: true }).then(function (wr) {
          if (!wr) return;
          var play = function () { try { wr.animateCharacter(); } catch (e) {} };
          box.addEventListener('click', play);
          if (!ZY.reduced) setTimeout(play, 250);
        });
      } else ZY.stroke.static(inner, ch, { size: w });
    });
    return box;
  };
  ui.charTile = function (ch, o) {
    o = o || {};
    return h('button', { class: 'zy-char', onclick: o.onclick || null, 'aria-label': ch + (o.pinyin ? ' ' + o.pinyin : '') },
      h('span', { class: 'zy-char__zi' }, ch), o.pinyin ? h('span', { class: 'zy-char__py' }, o.pinyin) : null);
  };
  ui.favBtn = function (ch) {
    ch = first(ch);
    var btn = h('button', { class: 'zy-btn zy-btn--sm' });
    function paint() { var on = ZY.fav.has(ch); btn.textContent = on ? '已在生字本' : '加入生字本'; btn.setAttribute('aria-pressed', on ? 'true' : 'false'); btn.classList.toggle('is-on', on); }
    btn.addEventListener('click', function () { var on = ZY.fav.toggle(ch); ZY.toast(on ? '“' + ch + '”已加入生字本' : '“' + ch + '”已移出生字本'); ZY.sfx('page'); });
    var misses = 0, off = ZY.on('fav', function () { if (!btn.isConnected) { if (++misses > 3) off(); return; } misses = 0; paint(); });
    paint();
    return btn;
  };
  ui.speakBtn = function (text) {
    if (!canSpeak) return h('span', { hidden: true });
    return h('button', { class: 'zy-btn zy-btn--sm', onclick: function () { ZY.speak(text); }, 'aria-label': '读一读：' + text }, '读一读');
  };
  ui.noteBtn = function (fn, label) {
    label = label || '收进笔记本';
    var btn = h('button', { class: 'zy-btn zy-btn--sm' }, label);
    btn.addEventListener('click', function () {
      if (btn.getAttribute('aria-disabled') === 'true') return; // 刚存过：1.8 秒内再点不重复存
      var n = null;
      try { n = typeof fn === 'function' ? fn() : fn; } catch (e) { n = null; }
      if (!n) return;
      ZY.notes.add(n); ZY.toast('已收进笔记本'); ZY.sfx('page');
      btn.textContent = '已收进'; btn.setAttribute('aria-disabled', 'true');
      setTimeout(function () { btn.textContent = label; btn.removeAttribute('aria-disabled'); }, 1800);
    });
    return btn;
  };
  ui.tabs = function (items, onChange, activeId) {
    items = items || [];
    var cur = activeId || (items[0] && items[0].id);
    var btns = {};
    var bar = h('div', { class: 'zy-tabs', role: 'tablist' });
    function paint() { items.forEach(function (it) { var on = it.id === cur; btns[it.id].setAttribute('aria-selected', on ? 'true' : 'false'); btns[it.id].tabIndex = on ? 0 : -1; }); }
    function select(id, silent) {
      if (!btns[id]) return;
      var changed = id !== cur; cur = id; paint();
      try { if (btns[id].scrollIntoView && bar.scrollWidth > bar.clientWidth) btns[id].scrollIntoView({ block: 'nearest', inline: 'center' }); } catch (e) {}
      if (!silent && changed && typeof onChange === 'function') onChange(id);
    }
    items.forEach(function (it, i) {
      var b = h('button', { class: 'zy-tab', role: 'tab', onclick: function () { select(it.id); } }, it.label);
      b.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        var nx = items[(i + d + items.length) % items.length];
        select(nx.id); btns[nx.id].focus();
      });
      btns[it.id] = b; bar.appendChild(b);
    });
    paint();
    // 右边还有选项没露出来时加 is-more（CSS 做右缘渐隐），提示可以横着滑
    var more = function () { bar.classList.toggle('is-more', bar.scrollWidth - bar.clientWidth - bar.scrollLeft > 4); };
    bar.addEventListener('scroll', more, { passive: true });
    try { if (window.ResizeObserver) new window.ResizeObserver(more).observe(bar); else window.addEventListener('resize', more); } catch (e) {}
    try { if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(more); } catch (e) {}
    // 页签条外面包一层，挂“‹”“›”提示（页签条自己有渐隐遮罩、又会横着滚，提示挂在它身上会被遮掉或跟着滚走）
    var box = h('div', { class: 'zy-tabsbox' }, bar);
    var hint = function () { var l = bar.scrollLeft > 4; bar.classList.toggle('is-less', l); box.classList.toggle('is-less', l); box.classList.toggle('is-more', bar.scrollWidth - bar.clientWidth - bar.scrollLeft > 4); };
    bar.addEventListener('scroll', hint, { passive: true });
    try { if (window.ResizeObserver) new window.ResizeObserver(hint).observe(bar); else window.addEventListener('resize', hint); } catch (e) {}
    try { if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(hint); } catch (e) {}
    box.select = bar.select = select;
    box.current = bar.current = function () { return cur; };
    return box;
  };

  /* ---------- 模块注册与切换 ---------- */
  var MODS = ZY.MODS = [
    { id: 'home', nav: '卷首' },
    { id: 'ziyuan', nav: '字源', station: '第一站', title: '字源馆', glyph: '源', lead: '每个字都是一幅画。看看它三千年前长什么样。' },
    { id: 'bishun', nav: '笔顺', station: '第二站', title: '笔顺堂', glyph: '笔', lead: '一笔一画看清楚，再亲手描一遍。' },
    { id: 'keben', nav: '课本', station: '第三站', title: '课本同步', glyph: '课', lead: '跟着统编语文课本走：五年级为主，一到九年级要会写的字都能查。' },
    { id: 'juchang', nav: '剧场', station: '第四站', title: '剧里识字', glyph: '剧', lead: '古装剧里藏着不少汉字知识，边看边学。' },
    { id: 'shici', nav: '诗词', station: '第五站', title: '诗词飞花令', glyph: '诗', lead: '在课本古诗里找字、认字，玩一轮飞花令。' },
    { id: 'youxi', nav: '闯关', station: '第六站', title: '闯关游戏园', glyph: '关', lead: '字谜、形近字、拼字、歇后语、多音字，五关等你来闯。' },
    { id: 'shufa', nav: '书法', station: '第七站', title: '书法长廊', glyph: '书', lead: '五种字体、永字八法，还有书法家练字的故事。' },
    { id: 'gongfang', nav: '工坊', station: '第八站', title: '创意工坊', glyph: '创', lead: '造一个自己的字，刻一枚自己的印。这里没有标准答案。' },
    { id: 'yanxue', nav: '研学', station: '第九站', title: '研学营', glyph: '研', lead: '像研究员一样提问、调查、写报告，再把学到的讲给别人听。' },
    { id: 'biji', nav: '笔记', station: '第十站', title: '笔记本', glyph: '记', lead: '收来的字、写下的发现、集到的印章，都在这里。' },
    { id: 'yanjiu', nav: '给老师家长', station: '附 · 给老师和家长', title: '研究依据', glyph: '据', lead: '这个网站为什么这样设计：课标、教材和论文里的依据。', aside: true }
  ];
  var modMap = Object.create(null), registry = {}, mounted = {}, sections = {}, navBtns = {}, params = {}, current = null, booted = false;
  MODS.forEach(function (m) { modMap[m.id] = m; });

  ZY.register = function (m) {
    if (!m || !m.id) return;
    registry[m.id] = m;
    if (booted && current === m.id) activate(m.id);
  };
  function activate(id) {
    var m = registry[id], sec = sections[id];
    if (!m || !sec) return;
    var body = sec.querySelector('.zy-mod__body') || sec, p = params[id] || {};
    params[id] = null;
    if (!mounted[id]) {
      mounted[id] = true;
      try { if (m.mount) m.mount(body, p); }
      catch (e) {
        if (window.console) console.error(e);
        body.appendChild(h('div', { class: 'zy-empty' }, '这一站暂时打不开，换一站看看吧。（' + (e && e.message ? e.message : '未知错误') + '）'));
      }
    }
    try { if (m.show) m.show(p); } catch (e2) { if (window.console) console.error(e2); }
  }
  function route(id, quiet) {
    if (!modMap[id]) id = 'home';
    if (current === id) { activate(id); return; }
    if (current && registry[current] && registry[current].hide) { try { registry[current].hide(); } catch (e) {} }
    /* 除了要看的这一站，其余全部收起（直接用带栏目名的网址打开、或刷新页面时，卷首也要收起） */
    for (var sid in sections) { if (sid !== id && sections[sid]) sections[sid].hidden = true; }
    current = id;
    var sec = sections[id];
    if (sec) {
      sec.hidden = false;
      if (!ZY.reduced && booted) { sec.classList.remove('is-enter'); void sec.offsetWidth; sec.classList.add('is-enter'); }
    }
    for (var k in navBtns) { if (k === id) navBtns[k].setAttribute('aria-current', 'page'); else navBtns[k].removeAttribute('aria-current'); }
    if (navBtns[id] && navBtns[id].scrollIntoView && booted) { try { navBtns[id].scrollIntoView({ block: 'nearest', inline: 'center' }); } catch (e) {} }
    if (id === 'home' && booted) { try { var nl = doc.getElementById('zy-nav-list'); if (nl) nl.scrollLeft = 0; } catch (e) {} } // 回卷首时导航滑回开头
    if (!quiet) { try { window.scrollTo(0, 0); } catch (e) {} }
    activate(id);
    emit('route', id); // 先通知（弹窗会在这里关闭并归还焦点），再检查焦点是否落空
    var ae = doc.activeElement; // 焦点若落空或留在已隐藏的版块里，移到新版块标题上
    if (booted && sec && (!ae || ae === doc.body || (ae.closest && ae.closest('[hidden]')))) { var t1 = sec.querySelector('h1'); if (t1) { t1.tabIndex = -1; try { t1.focus({ preventScroll: true }); } catch (e) {} } }
  }
  ZY.current = function () { return current; };
  ZY.go = function (id, p) {
    if (!modMap[id]) id = 'home';
    params[id] = p || {};
    route(id);
    try { if ((location.hash || '').slice(1) !== id) location.hash = id; } catch (e) {}
  };
  window.addEventListener('hashchange', function () {
    var id = (location.hash || '').slice(1) || 'home';
    if (!modMap[id]) id = 'home'; // 乱写的地址回到卷首
    if (id !== current) route(id);
  });

  /* ---------- 滚动联动 ---------- */
  var scrubs = [], ticking = false;
  function runScrubs() {
    ticking = false;
    var vh = window.innerHeight || doc.documentElement.clientHeight;
    for (var i = 0; i < scrubs.length; i++) {
      var s = scrubs[i];
      if (!s.el.isConnected || s.el.offsetParent === null && getComputedStyle(s.el).position !== 'fixed') continue;
      var r = s.el.getBoundingClientRect();
      if (r.bottom < -vh || r.top > vh * 2) continue;
      var through = Math.max(0, Math.min(1, (vh - r.top) / (vh + r.height)));
      var pinned = r.height > vh ? Math.max(0, Math.min(1, -r.top / (r.height - vh))) : through;
      try { s.fn(through, pinned, r, vh); } catch (e) { if (window.console) console.error(e); }
    }
  }
  function askScrub() { if (!ticking) { ticking = true; requestAnimationFrame(runScrubs); } }
  ZY.scrub = function (el, fn) { scrubs.push({ el: el, fn: fn }); askScrub(); };
  window.addEventListener('scroll', askScrub, { passive: true });
  window.addEventListener('resize', askScrub);
  ZY.on('route', function () { setTimeout(askScrub, 30); });

  /* ---------- 启动 ---------- */
  ZY.boot = function () {
    if (booted) return;
    var main = doc.getElementById('zy-main'), nav = doc.getElementById('zy-nav-list');
    sections.home = doc.getElementById('mod-home');
    var stations = MODS.filter(function (m) { return m.id !== 'home'; });
    stations.forEach(function (m, i) {
      var prev = stations[i - 1], next = stations[i + 1];
      var sec = h('section', { class: 'zy-mod m-' + m.id, id: 'mod-' + m.id, hidden: true, 'aria-label': m.title },
        h('header', { class: 'zy-modhead' },
          h('span', { class: 'zy-modhead__glyph', 'aria-hidden': 'true' }, m.glyph),
          h('div', { class: 'zy-wrap zy-modhead__in' },
            h('p', { class: 'zy-eyebrow' }, m.station),
            h('h1', { class: 'zy-modhead__title' }, m.title),
            h('p', { class: 'zy-lead' }, m.lead))),
        h('div', { class: 'zy-wrap' },
          h('div', { class: 'zy-mod__body' }),
          h('footer', { class: 'zy-modfoot' },
            prev ? h('button', { class: 'zy-btn zy-btn--ghost', onclick: function () { ZY.go(prev.id); } }, '← ' + prev.title) : h('button', { class: 'zy-btn zy-btn--ghost', onclick: function () { ZY.go('home'); } }, '← 回到卷首'),
            next ? h('button', { class: 'zy-btn', onclick: function () { ZY.go(next.id); } }, '下一站：' + next.title + ' →') : h('button', { class: 'zy-btn', onclick: function () { ZY.go('home'); } }, '回到卷首'))));
      sections[m.id] = sec;
      if (main) main.appendChild(sec);
      if (nav) {
        if (m.aside) nav.appendChild(h('span', { class: 'zy-nav__sep', 'aria-hidden': 'true' }));
        var b = h('button', { class: 'zy-nav__link', onclick: function () { ZY.go(m.id); } }, m.nav);
        navBtns[m.id] = b; nav.appendChild(b);
      }
    });
    var brand = doc.getElementById('zy-brand');
    if (brand) brand.addEventListener('click', function () { ZY.go('home'); });
    if (nav && nav.parentNode) { // 导航右边还有栏目时，显示一个“›”提示可以往右滑
      var navMore = function () { nav.parentNode.classList.toggle('is-more', nav.scrollWidth - nav.clientWidth - nav.scrollLeft > 4); };
      nav.addEventListener('scroll', navMore, { passive: true });
      window.addEventListener('resize', navMore);
      // 键盘焦点落到导航按钮上时，把它整个滑进可见区，并让开两边渐隐和“‹”“›”占的 34px
      nav.addEventListener('focusin', function (e) {
        var b = e.target; if (!b || b === nav || !b.getBoundingClientRect) return;
        var r = b.getBoundingClientRect(), n = nav.getBoundingClientRect(), x = nav.scrollLeft;
        if (r.right > n.right - 34) x += r.right - (n.right - 34); else if (r.left < n.left + 34) x -= n.left + 34 - r.left;
        if (x !== nav.scrollLeft) nav.scrollLeft = Math.max(0, x); // 直接跳到位，不做平滑动画
      });
      setTimeout(navMore, 0);
      // 导航左边有栏目被滑走时，加 is-less，在导航列表左缘显示“‹”（--nav-l 是列表左缘的位置，品牌字宽度会变，所以每次现量）
      var navLess = function () { var p = nav.parentNode; p.style.setProperty('--nav-l', nav.offsetLeft + 'px'); p.classList.toggle('is-less', nav.scrollLeft > 4); };
      nav.addEventListener('scroll', navLess, { passive: true });
      window.addEventListener('resize', navLess);
      setTimeout(navLess, 0);
      try { if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(navMore); } catch (e) {}
    }
    doc.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-go]') : null;
      if (t) { e.preventDefault(); ZY.go(t.getAttribute('data-go')); }
    });
    var player = doc.getElementById('zy-player');
    if (player && ZY.audio && ZY.audio.mountPlayer) { try { ZY.audio.mountPlayer(player); } catch (e) { if (window.console) console.error(e); } }
    if (!ZY.offline) {
      var l = doc.createElement('link'); l.rel = 'stylesheet';
      l.href = 'https://fonts.googleapis.com/css2?family=Ma+Shan+Zheng&family=Noto+Serif+SC:wght@400;600;900&display=swap';
      doc.head.appendChild(l);
    }
    registry.home = registry.home || { id: 'home' };
    var start = (location.hash || '').slice(1);
    route(modMap[start] ? start : 'home', true);
    booted = true;
    askScrub();
    // 直接打开或刷新某一站时，把导航滑到当前这一站（手机上导航放不下全部栏目）
    setTimeout(function () {
      try {
        var b = navBtns[current];
        if (nav && b) nav.scrollLeft += b.getBoundingClientRect().left - nav.getBoundingClientRect().left - (nav.clientWidth - b.offsetWidth) / 2;
      } catch (e) {}
    }, 0);
  };
})();
