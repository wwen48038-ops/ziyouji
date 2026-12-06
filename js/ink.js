/* 《字游记》首页背景：程序化“青绿山水”长卷（Canvas 2D，不用图片、不用外部库）
 * 用法：var hd = ZY.ink.mount(canvas, { seed: 7, mode: 'night'|'paper', layers: 5, moon: true, birds: true });
 *       hd.setProgress(p)  // p∈[0,1]，各层按远近做视差横移
 *       hd.resize() / hd.destroy()
 */
(function () {
  'use strict';
  var ZY = window.ZY = window.ZY || {};

  /* ---------- 小工具 ---------- */

  // 伪随机数发生器（mulberry32）：同一个种子永远得到同一串数，保证“同 seed 同一幅画”
  function mulberry32(a) {
    a = a >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(e0, e1, x) { var t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); }

  // 颜色：读取设计令牌（CSS 变量），读不到就用默认值
  function hexToRgb(hex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
    if (!m) { return null; }
    var n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function token(name, fallback) {
    var v = '';
    try { v = getComputedStyle(document.documentElement).getPropertyValue(name); } catch (e) { v = ''; }
    return hexToRgb(v) || hexToRgb(fallback);
  }
  function mix(c1, c2, t) { return [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)]; }
  function rgba(c, a) {
    return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a == null ? 1 : a) + ')';
  }

  // 一维数值噪声 + 分形叠加（多个八度）
  function makeNoise(rand) {
    var tab = new Float32Array(256);
    for (var i = 0; i < 256; i++) { tab[i] = rand(); }
    return function (x) {
      var i0 = Math.floor(x), f = x - i0, u = f * f * (3 - 2 * f);
      var a = tab[i0 & 255], b = tab[(i0 + 1) & 255];
      return a + (b - a) * u; // 0..1
    };
  }
  function fbm(noise, x, oct, gain) {
    var sum = 0, amp = 1, norm = 0, f = 1;
    for (var o = 0; o < oct; o++) {
      sum += (noise(x * f + o * 17.31) * 2 - 1) * amp;
      norm += amp; amp *= gain; f *= 2.03;
    }
    return sum / norm; // 约 -1..1
  }

  var EMPTY = { setProgress: function () {}, resize: function () {}, destroy: function () {} };

  /* ---------- 主体 ---------- */

  function mount(canvas, opts) {
    if (!canvas || !canvas.getContext) { return EMPTY; }
    var ctx = null;
    try { ctx = canvas.getContext('2d'); } catch (e) { ctx = null; }
    if (!ctx) { return EMPTY; }

    opts = opts || {};
    var seed = opts.seed == null ? 7 : (opts.seed | 0);
    var mode = opts.mode === 'paper' ? 'paper' : 'night';
    var nLayers = clamp(opts.layers == null ? 5 : (opts.layers | 0), 1, 6); // 天空 1 + 山 ≤6 → 每帧 drawImage ≤ 7 次
    var wantMoon = opts.moon !== false;
    var wantBirds = opts.birds !== false;

    var C = {
      paper: token('--paper', '#F1EEE3'), paper2: token('--paper-2', '#E6E3D3'),
      ink: token('--ink', '#18262B'), night: token('--night', '#0E1D24'), night2: token('--night-2', '#15303A'),
      onNight2: token('--on-night-2', '#A9B7B4'),
      qing: token('--qing', '#1F5E8A'), lv: token('--lv', '#2B8A78'), zhe: token('--zhe', '#9A6B3F'), jin: token('--jin', '#C6A15B')
    };
    var isNight = mode === 'night';

    // 底色随高度变化（夜：玄青→深青→玄青，底部回到 --night，方便与下一屏衔接；纸：宣纸）
    var bgStops = isNight
      ? [[0, C.night], [0.62, C.night2], [1, C.night]]
      : [[0, C.paper2], [0.45, C.paper], [1, C.paper]];
    function bgAt(f) {
      for (var i = 1; i < bgStops.length; i++) {
        if (f <= bgStops[i][0]) {
          var a = bgStops[i - 1], b = bgStops[i];
          return mix(a[1], b[1], (f - a[0]) / (b[0] - a[0]));
        }
      }
      return bgStops[bgStops.length - 1][1];
    }

    var W = 0, H = 0, dpr = 1, scale = 1, MARGIN = 0, LW = 0;
    var sky = null;       // { cv, top, h }
    var layers = [];      // [{ cv, top, t }]
    var progress = 0, raf = 0, timer = 0, dead = false, ro = null;

    function newCanvas(wCss, hCss) {
      var cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.ceil(wCss * scale));
      cv.height = Math.max(1, Math.ceil(hCss * scale));
      return cv;
    }

    /* --- 生成一层山脊线 --- */
    function buildRidge(i, rand) {
      var t = nLayers === 1 ? 1 : i / (nLayers - 1); // 0 最远 → 1 最近
      var noise = makeNoise(rand);
      var baseY = H * (0.56 + 0.22 * t);
      var amp = H * (0.05 + 0.15 * t);
      var wl = W * (0.55 - 0.25 * t);         // 主波长：远层长（平缓），近层短（起伏多）
      var gain = 0.42 + 0.14 * t;
      var step = 2;
      var n = Math.ceil(LW / step) + 1;
      var ys = new Float32Array(n);

      // 主峰：多在两侧
      var peaks = [];
      var np = t < 0.3 ? 1 : (t < 0.7 ? 2 : 3);
      for (var k = 0; k < np; k++) {
        var side = (k + i) % 2 === 0 ? 0 : 1;
        var u = side === 0 ? lerp(-0.05, 0.28, rand()) : lerp(0.72, 1.05, rand());
        peaks.push({
          u: u,
          h: H * (0.08 + 0.2 * t) * lerp(0.6, 1, rand()),
          w: W * lerp(0.05, 0.1, rand()) * (1.3 - 0.5 * t)
        });
      }

      for (var j = 0; j < n; j++) {
        var x = j * step;
        var uu = (x - MARGIN) / W;            // 对应可视区的横向位置（0 左 1 右）
        var side2 = Math.abs(uu - 0.5);
        var sw = 0.45 + 0.55 * smooth(0.12, 0.5, side2); // 中间低、两侧高
        var v = fbm(noise, x / wl, 5, gain);
        // 近层加一点“脊状”噪声，让山更峭
        var rd = 1 - Math.abs(noise(x / (wl * 0.35) + 50) * 2 - 1);
        var hgt = amp * (0.55 + 0.75 * v + 0.35 * t * rd) * sw;
        for (var q = 0; q < peaks.length; q++) {
          var pk = peaks[q], d = (uu - pk.u) * W / pk.w;
          var bump = 1 - d * d;
          if (bump > 0) { hgt += pk.h * Math.pow(bump, 1.6) * (0.85 + 0.3 * v); }
        }
        var y = baseY - Math.max(0, hgt);
        // 中部偏上留白给大标题：中间区域的山不许太高（软限制）
        var lim = H * lerp(0.45, 0.2, smooth(0.18, 0.42, side2));
        if (y < lim) { y = lim - (lim - y) * 0.35; }
        ys[j] = y;
      }
      return { t: t, ys: ys, step: step, baseY: baseY, amp: amp, peaks: peaks };
    }
    function ridgeAt(r, x) {
      var j = clamp(Math.round(x / r.step), 0, r.ys.length - 1);
      return r.ys[j];
    }
    function ridgePath(c, r) {
      c.beginPath();
      c.moveTo(0, r.ys[0]);
      for (var j = 1; j < r.ys.length; j++) { c.lineTo(j * r.step, r.ys[j]); }
    }

    /* --- 松树剪影 --- */
    function drawPine(c, x, y, size, rand, col) {
      c.save();
      c.strokeStyle = col; c.fillStyle = col; c.lineCap = 'round';
      var lean = (rand() - 0.5) * size * 0.25;
      c.lineWidth = Math.max(1.2, size * 0.04);
      c.beginPath();
      c.moveTo(x, y + 2);
      c.quadraticCurveTo(x + lean * 1.6, y - size * 0.5, x + lean, y - size);
      c.stroke();
      var tiers = 4 + Math.floor(rand() * 2);
      for (var k = 0; k < tiers; k++) {
        var f = 0.32 + 0.68 * (k / (tiers - 1));          // 从下往上
        var cy = y - size * f;
        var cx = x + lean * f + (k % 2 ? 1 : -1) * size * 0.06;
        var rw = size * (0.34 - 0.22 * (k / tiers)) * lerp(0.85, 1.15, rand());
        var rh = size * 0.07;
        c.beginPath();
        c.ellipse(cx, cy, rw, rh, (rand() - 0.5) * 0.25, 0, Math.PI * 2);
        c.fill();
        // 枝干
        c.lineWidth = Math.max(0.8, size * 0.02);
        c.beginPath();
        c.moveTo(x + lean * f, cy + rh);
        c.lineTo(cx + (k % 2 ? rw : -rw) * 0.7, cy + rh * 0.3);
        c.stroke();
      }
      c.restore();
    }

    /* --- 渲染一层山到离屏画布 --- */
    function renderLayer(i, rand) {
      var r = buildRidge(i, rand);
      var t = r.t;
      var minY = H;
      for (var j = 0; j < r.ys.length; j++) { if (r.ys[j] < minY) { minY = r.ys[j]; } }
      var isNear = i === nLayers - 1;
      var top = Math.max(0, Math.floor(minY - (isNear ? H * 0.12 : H * 0.03)));
      var cv = newCanvas(LW, H - top);
      var c = cv.getContext('2d');
      if (!c) { return null; }
      c.setTransform(scale, 0, 0, scale, 0, -top * scale);

      // 颜色：远层更融入底色（空气透视），纸本整体更淡
      var bgMid = bgAt((r.baseY) / H);
      var fadeK = isNight ? lerp(0.55, 0.1, t) : lerp(0.78, 0.45, t);
      var topCol = mix(i % 2 === 0 ? C.qing : C.lv, i % 2 === 0 ? C.lv : C.qing, 0.25 + 0.35 * t);
      topCol = mix(topCol, bgMid, fadeK);
      var zheCol = mix(C.zhe, bgMid, fadeK + (isNight ? 0.08 : 0.05));
      var botCol = bgAt(clamp((r.baseY + H * 0.2) / H, 0, 1));

      // 1) 山体：自上而下渐变 石青/石绿 → 赭石 → 底色
      ridgePath(c, r);
      c.lineTo(LW, H); c.lineTo(0, H); c.closePath();
      var g = c.createLinearGradient(0, minY, 0, Math.min(H, r.baseY + H * 0.2));
      g.addColorStop(0, rgba(topCol));
      g.addColorStop(0.5, rgba(mix(topCol, zheCol, 0.6)));
      g.addColorStop(0.75, rgba(zheCol));
      g.addColorStop(1, rgba(botCol));
      c.fillStyle = g;
      c.fill();

      // 2) 沿山脊加几道青绿色带（裁剪在山体内），让峰顶始终是青绿
      c.save();
      ridgePath(c, r);
      c.lineTo(LW, H); c.lineTo(0, H); c.closePath();
      c.clip();
      c.lineJoin = 'round';
      var band = r.amp * 0.9 + 6;
      var bandCol = mix(i % 2 === 0 ? C.qing : C.lv, bgMid, fadeK * 0.85);
      for (var b = 0; b < 4; b++) {
        ridgePath(c, r);
        c.strokeStyle = rgba(bandCol, isNight ? 0.22 : 0.18);
        c.lineWidth = band * (1 - b * 0.22);
        c.stroke();
      }

      // 3) 主峰皴线：几组平行的短斜线
      if (t >= 0.35) {
        var cunCol = isNight ? mix(C.ink, C.night, 0.3) : C.ink;
        for (var p = 0; p < r.peaks.length; p++) {
          var pk = r.peaks[p];
          var px = pk.u * W + MARGIN;
          var groups = 10 + Math.floor(t * 14);
          for (var q = 0; q < groups; q++) {
            var gx = px + (rand() - 0.5) * pk.w * 1.5;
            var ry = ridgeAt(r, gx);
            var gy = ry + 6 + rand() * pk.h * 0.7;
            var slope = (ridgeAt(r, gx + 6) - ridgeAt(r, gx - 6)) / 12;
            var ang = Math.atan(slope) + (gx < px ? 0.35 : -0.35);
            var len = lerp(6, 15, rand()) * (0.6 + 0.6 * t);
            var dx = Math.cos(ang) * len, dy = Math.sin(ang) * len;
            var lines = 2 + Math.floor(rand() * 3);
            c.lineWidth = 0.9;
            c.lineCap = 'round';
            for (var m = 0; m < lines; m++) {
              var ox = gx + m * 2.6, oy = gy + m * 2.2;
              c.strokeStyle = rgba(cunCol, (isNight ? 0.42 : 0.28) * (0.6 + 0.4 * t));
              c.beginPath(); c.moveTo(ox, oy); c.lineTo(ox + dx, oy + dy); c.stroke();
            }
            if (isNight && rand() < 0.4) { // 偶尔一笔泥金，增加金碧感
              c.strokeStyle = rgba(C.jin, 0.22);
              c.beginPath(); c.moveTo(gx - 1.5, gy - 1.5); c.lineTo(gx - 1.5 + dx * 0.8, gy - 1.5 + dy * 0.8); c.stroke();
            }
          }
        }
      }
      c.restore();

      // 4) 泥金勾山脊
      ridgePath(c, r);
      c.lineJoin = 'round';
      c.strokeStyle = rgba(C.jin, (isNight ? 0.35 + 0.35 * t : 0.32 + 0.3 * t));
      c.lineWidth = isNight ? 1 : 0.9;
      c.stroke();

      // 5) 近景松树
      if (isNear) {
        var pineCol = isNight ? rgba(mix(C.night, C.ink, 0.4), 0.92) : rgba(mix(C.ink, C.lv, 0.2), 0.72);
        var spots = [0.06 + rand() * 0.06, 0.15 + rand() * 0.05, 0.86 + rand() * 0.08];
        for (var s = 0; s < spots.length; s++) {
          var sx = spots[s] * W + MARGIN;
          drawPine(c, sx, ridgeAt(r, sx) + 3, H * lerp(0.06, 0.1, rand()), rand, pineCol);
        }
      }

      // 6) 雾带（压在本层下部，夹在两层之间）
      if (!isNear) {
        var fogCol = isNight ? mix(C.onNight2, C.night2, 0.35) : C.paper;
        var fy = r.baseY + r.amp * 0.15;
        var fh = H * (0.07 + 0.05 * rand());
        var fa = isNight ? 0.2 : 0.6;
        var fg = c.createLinearGradient(0, fy - fh, 0, fy + fh);
        fg.addColorStop(0, rgba(fogCol, 0));
        fg.addColorStop(0.5, rgba(fogCol, fa));
        fg.addColorStop(1, rgba(fogCol, 0));
        c.fillStyle = fg;
        c.fillRect(0, fy - fh, LW, fh * 2);
        // 几团椭圆雾气
        var blobs = 3 + Math.floor(rand() * 3);
        for (var f = 0; f < blobs; f++) {
          var bx = rand() * LW, by = fy + (rand() - 0.5) * fh, br = W * lerp(0.12, 0.25, rand());
          c.save();
          c.translate(bx, by); c.scale(1, 0.22);
          var rg = c.createRadialGradient(0, 0, 0, 0, 0, br);
          rg.addColorStop(0, rgba(fogCol, fa * 0.9));
          rg.addColorStop(1, rgba(fogCol, 0));
          c.fillStyle = rg;
          c.fillRect(-br, -br, br * 2, br * 2);
          c.restore();
        }
      }

      // 7) 底部 25% 渐融入底色（每层都做，保证任何缝隙下面都是干净的底色）
      var y0 = H * 0.75;
      var bg2 = c.createLinearGradient(0, y0, 0, H);
      bg2.addColorStop(0, rgba(bgAt(0.75), 0));
      bg2.addColorStop(0.55, rgba(bgAt(0.89), 0.7));
      bg2.addColorStop(1, rgba(bgAt(1), 1));
      c.fillStyle = bg2;
      c.fillRect(0, y0, LW, H - y0 + 1);

      return { cv: cv, top: top, t: t };
    }

    /* --- 天空层：月亮 + 远飞的小鸟 --- */
    function renderSky(rand) {
      var h = H * 0.5;
      var cv = newCanvas(LW, h);
      var c = cv.getContext('2d');
      if (!c) { return null; }
      c.setTransform(scale, 0, 0, scale, 0, 0);
      if (wantMoon) {
        var mx = MARGIN + W * 0.8, my = H * 0.17, R = Math.max(14, Math.min(W, H) * 0.045);
        var moonCol = isNight ? [233, 217, 166] : mix(C.jin, C.paper, 0.55);
        var glow = c.createRadialGradient(mx, my, R * 0.6, mx, my, R * 4.5);
        glow.addColorStop(0, rgba(moonCol, isNight ? 0.22 : 0.18));
        glow.addColorStop(1, rgba(moonCol, 0));
        c.fillStyle = glow;
        c.fillRect(mx - R * 5, my - R * 5, R * 10, R * 10);
        c.beginPath(); c.arc(mx, my, R, 0, Math.PI * 2);
        c.fillStyle = rgba(moonCol, isNight ? 0.88 : 0.55);
        c.fill();
        // 一缕云遮月
        c.save();
        c.translate(mx + R * 0.3, my + R * 0.55); c.scale(1, 0.18);
        var cg = c.createRadialGradient(0, 0, 0, 0, 0, R * 2.6);
        var cloudCol = isNight ? C.night2 : C.paper;
        cg.addColorStop(0, rgba(cloudCol, 0.7)); cg.addColorStop(1, rgba(cloudCol, 0));
        c.fillStyle = cg; c.fillRect(-R * 3, -R * 3, R * 6, R * 6);
        c.restore();
      }
      if (wantBirds) {
        var nb = 3 + Math.floor(rand() * 3);
        var cx = MARGIN + W * lerp(0.6, 0.7, rand()), cy = H * lerp(0.24, 0.3, rand());
        c.strokeStyle = isNight ? rgba(C.onNight2, 0.7) : rgba(C.ink, 0.6);
        c.lineCap = 'round';
        for (var k = 0; k < nb; k++) {
          var bx = cx + k * W * 0.022 + (rand() - 0.5) * W * 0.02;
          var by = cy - k * H * 0.012 + (rand() - 0.5) * H * 0.02;
          var s = lerp(4, 8, rand()) * clamp(W / 1000, 0.7, 1.4);
          c.lineWidth = 1.1;
          c.beginPath(); // 两笔“人”字形
          c.moveTo(bx - s, by - s * 0.25);
          c.quadraticCurveTo(bx - s * 0.45, by - s * 0.55, bx, by);
          c.quadraticCurveTo(bx + s * 0.5, by - s * 0.6, bx + s * 1.05, by - s * 0.15);
          c.stroke();
        }
      }
      return { cv: cv, top: 0, h: h };
    }

    /* --- 整体渲染（只在 mount / resize 时做） --- */
    function freeAll() {
      for (var i = 0; i < layers.length; i++) { if (layers[i]) { layers[i].cv.width = layers[i].cv.height = 0; } }
      layers = [];
      if (sky) { sky.cv.width = sky.cv.height = 0; sky = null; }
    }
    function build() {
      if (dead) { return; }
      var w = canvas.clientWidth | 0, h = canvas.clientHeight | 0;
      if (w <= 0 || h <= 0) { return; } // 尺寸为 0：等下一次 resize
      W = w; H = h;
      dpr = clamp(window.devicePixelRatio || 1, 1, 2);
      MARGIN = Math.round(W * 0.15);
      LW = W + MARGIN * 2;                // 比可视区宽约 30%，留出视差余量
      // 离屏层的分辨率：控制每层像素总量，避免大屏占用过多内存
      scale = Math.min(dpr, Math.sqrt(5e6 / Math.max(1, LW * H)));
      scale = Math.max(0.75, scale);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      freeAll();
      var rand = mulberry32(seed * 2654435761 + 12345);
      try {
        sky = renderSky(rand);
        for (var i = 0; i < nLayers; i++) { layers.push(renderLayer(i, mulberry32(seed * 977 + i * 7919 + 1))); }
      } catch (e) { /* 绘制异常时保持安静，至少显示底色 */ }
      compose();
    }

    /* --- 合成（每帧只做 drawImage，≤ 7 次） --- */
    function compose() {
      raf = 0;
      if (dead || W <= 0 || H <= 0) { return; }
      var p = ZY.reduced ? 0 : clamp(+progress || 0, 0, 1);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var g = ctx.createLinearGradient(0, 0, 0, H);
      for (var s = 0; s < bgStops.length; s++) { g.addColorStop(bgStops[s][0], rgba(bgStops[s][1])); }
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      if (sky) {
        var sdx = -MARGIN - p * W * 0.04, sdy = p * H * 0.03;
        ctx.drawImage(sky.cv, sdx, sdy, LW, sky.h);
      }
      for (var i = 0; i < layers.length; i++) {
        var L = layers[i];
        if (!L) { continue; }
        var f = 0.12 + 0.88 * Math.pow(L.t, 1.3); // 远层动得少，近层动得多
        var dx = -MARGIN * (1 - f) - 2 * MARGIN * f * p; // p=0 → 0，p=1 → -2*MARGIN（不会露边）
        ctx.drawImage(L.cv, dx, L.top, LW, H - L.top);
      }
    }

    function schedule() {
      if (raf || dead) { return; }
      if (window.requestAnimationFrame) { raf = window.requestAnimationFrame(compose); }
      else { raf = setTimeout(compose, 16); }
    }

    function onResize() {
      if (timer) { clearTimeout(timer); }
      timer = setTimeout(function () {
        timer = 0;
        // 尺寸和像素比都没变（如手机地址栏收起/弹出）就不整幅重画
        if (layers.length && (canvas.clientWidth | 0) === W && (canvas.clientHeight | 0) === H && clamp(window.devicePixelRatio || 1, 1, 2) === dpr) { return; }
        build();
      }, 200);
    }

    window.addEventListener('resize', onResize);
    // 画布本身尺寸变化（例如从隐藏到显示）也重新渲染
    if (window.ResizeObserver) {
      try {
        var lastW = -1, lastH = -1;
        ro = new ResizeObserver(function () {
          var w = canvas.clientWidth | 0, h = canvas.clientHeight | 0;
          if (w === lastW && h === lastH) { return; }
          lastW = w; lastH = h;
          if (w !== W || h !== H) { onResize(); }
        });
        ro.observe(canvas);
      } catch (e) { ro = null; }
    }

    build();

    return {
      setProgress: function (p) {
        p = clamp(+p || 0, 0, 1);
        if (p === progress && layers.length) { return; } // 进度没变（如卷首已滚出视野）就不重画
        progress = p;
        if (ZY.reduced && layers.length) { return; } // 减少动效：保持静态画面
        schedule();
      },
      resize: function () { if (timer) { clearTimeout(timer); timer = 0; } build(); },
      destroy: function () {
        dead = true;
        window.removeEventListener('resize', onResize);
        if (ro) { try { ro.disconnect(); } catch (e) {} ro = null; }
        if (timer) { clearTimeout(timer); timer = 0; }
        if (raf) {
          if (window.cancelAnimationFrame) { window.cancelAnimationFrame(raf); } else { clearTimeout(raf); }
          raf = 0;
        }
        freeAll();
      }
    };
  }

  ZY.ink = { mount: mount };
})();
