/* ==========================================================================
   辰光 Agent 平台 · 原型交互层
   侧栏 / 顶栏渲染、表格、图表、浮层、提示
   经典脚本，挂载到 window.CG
   ========================================================================== */

(function (global) {
  'use strict';

  var D = global.CG_DATA;

  /* ======================================================================
     图标（内联 SVG，描边风格统一 stroke-width 1.6）
     ====================================================================== */
  var ICONS = {
    grid: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z"/>',
    spark: '<path d="M12 3v5M12 16v5M3 12h5M16 12h5M6.5 6.5l3 3M14.5 14.5l3 3M17.5 6.5l-3 3M9.5 14.5l-3 3"/>',
    chip: '<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4"/>',
    quote: '<path d="M9 7H5a2 2 0 0 0-2 2v3h4v4H5a2 2 0 0 1-2-2"/><path d="M19 7h-4a2 2 0 0 0-2 2v3h4v4h-2a2 2 0 0 1-2-2"/>',
    book: '<path d="M4 4h6a3 3 0 0 1 3 3v13a3 3 0 0 0-3-3H4z"/><path d="M20 4h-6a3 3 0 0 0-3 3v13a3 3 0 0 1 3-3h6z"/>',
    wrench: '<path d="M14.7 6.3a4 4 0 0 0 5 5L21 21H3l6.3-9.7a4 4 0 0 0 5.4-5z"/>',
    chat: '<path d="M21 12a8 8 0 0 1-8 8H7l-4 3V12a8 8 0 0 1 8-8h2a8 8 0 0 1 8 8z"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.4 8.2-8 9-4.6-.8-8-4-8-9V6z"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>',
    bell: '<path d="M18 15V10a6 6 0 1 0-12 0v5l-2 3h16z"/><path d="M10 21h4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    download: '<path d="M12 3v12M7 11l5 5 5-5M4 21h16"/>',
    refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5"/>',
    play: '<path d="M7 4l12 8-12 8z"/>',
    pause: '<path d="M9 4v16M15 4v16"/>',
    check: '<path d="M5 12l5 5L19 7"/>',
    warn: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/>',
    clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    filter: '<path d="M3 5h18l-7 8v6l-4-2v-4z"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    cog: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>'
  };

  function icon(name, cls) {
    return '<svg class="' + (cls || 'rail__ico') + '" viewBox="0 0 24 24" aria-hidden="true">'
      + (ICONS[name] || '') + '</svg>';
  }

  /* ======================================================================
     工具函数
     ====================================================================== */

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function fmtInt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function fmtPrice(n) { return Number(n).toFixed(2); }

  var STATUS_TEXT = { ok: '正常', warn: '异常', info: '处理中', idle: '已停用', draft: '草稿' };

  function pill(status, text) {
    return '<span class="pill pill--' + status + '">' + esc(text || STATUS_TEXT[status] || status) + '</span>';
  }

  function scorePill(score) {
    if (score === '满意') return '<span class="pill pill--ok">满意</span>';
    if (score === '一般') return '<span class="pill pill--info">一般</span>';
    if (score === '不满意') return '<span class="pill pill--warn">不满意</span>';
    return '<span class="faint">—</span>';
  }

  /* ======================================================================
     骨架：侧栏 + 顶栏
     ====================================================================== */

  function renderRail(activeKey, opts) {
    opts = opts || {};
    var host = document.getElementById('rail');
    if (!host) return;

    var items = D.nav.map(function (item) {
      if (item.group) return '<li class="rail__group">' + esc(item.group) + '</li>';
      var current = item.key === activeKey ? ' aria-current="page"' : '';
      return '<li><a class="rail__link" href="' + item.href + '"' + current + '>'
        + icon(item.icon) + '<span>' + esc(item.label) + '</span></a></li>';
    }).join('');

    host.innerHTML =
      '<div class="rail__brand">'
      + '<div class="rail__mark">辰</div>'
      + '<div class="rail__name">辰光 Agent<span>企业级智能体平台</span></div>'
      + '</div>'
      + '<nav aria-label="主导航"><ul class="rail__nav">' + items + '</ul></nav>'
      + '<div class="rail__foot">'
      + '<b>环境</b> 本地开发<br><b>版本</b> ' + esc(opts.version || 'v3.0 · 原型') + '<br>'
      + '<b>后端</b> ' + esc(opts.api || 'localhost:8080 / api/v1')
      + '</div>';
  }

  function renderTopbar(cfg) {
    var host = document.getElementById('topbar');
    if (!host) return;
    var user = cfg.user || D.currentUser;
    var crumbs = (cfg.crumbs || []).map(function (c, i) {
      var last = i === (cfg.crumbs.length - 1);
      return last ? '<b>' + esc(c) + '</b>' : '<span>' + esc(c) + '</span><span aria-hidden="true">›</span>';
    }).join('');

    host.innerHTML =
      '<div class="topbar__title">' + esc(cfg.title || '') + '</div>'
      + '<div class="crumb">' + crumbs + '</div>'
      + '<div class="topbar__spacer"></div>'
      + '<span class="topbar__env">' + icon('check', 'rail__ico') + ' 已连接后端</span>'
      + '<button class="btn btn--ghost btn--sm" type="button" data-action="alerts">'
      + icon('bell', 'rail__ico') + ' 3</button>'
      + '<div class="topbar__user">'
      + '<span class="avatar">' + esc(user.initial) + '</span>'
      + '<span>' + esc(user.name) + '<span class="faint small"> · ' + esc(user.role) + '</span></span>'
      + '</div>';
  }

  function renderShell(cfg) {
    renderRail(cfg.active, cfg.rail);
    renderTopbar(cfg);
    bindGlobal();
  }

  /* ======================================================================
     表格
     ====================================================================== */

  /* columns: [{key, label, cls, render(row)->html}] */
  function tableHTML(columns, rows, opts) {
    opts = opts || {};
    var head = columns.map(function (c) {
      return '<th' + (c.cls ? ' class="' + c.cls + '"' : '') + '>' + esc(c.label) + '</th>';
    }).join('');

    var body = rows.map(function (row) {
      var tds = columns.map(function (c) {
        var v = c.render ? c.render(row) : esc(row[c.key]);
        return '<td' + (c.cls ? ' class="' + c.cls + '"' : '') + '>' + v + '</td>';
      }).join('');
      return '<tr' + (opts.rowAttr ? ' ' + opts.rowAttr(row) : '') + '>' + tds + '</tr>';
    }).join('');

    if (!rows.length) {
      return '<table class="table"><thead><tr>' + head + '</tr></thead></table>'
        + '<div class="empty">' + esc(opts.emptyText || '没有匹配的记录') + '</div>';
    }

    return '<div class="table-wrap"><table class="table"><thead><tr>' + head
      + '</tr></thead><tbody>' + body + '</tbody></table></div>';
  }

  /* 搜索过滤：按 data-search 属性包含匹配 */
  function bindSearch(inputId, tableHostId, onCount) {
    var input = document.getElementById(inputId);
    var host = document.getElementById(tableHostId);
    if (!input || !host) return;

    var rows = Array.prototype.slice.call(host.querySelectorAll('tbody tr'));
    rows.forEach(function (tr) { tr.dataset.search = tr.textContent.toLowerCase(); });

    input.addEventListener('input', function () {
      var q = input.value.trim().toLowerCase();
      var shown = 0;
      rows.forEach(function (tr) {
        var hit = !q || tr.dataset.search.indexOf(q) !== -1;
        tr.hidden = !hit;
        if (hit) shown++;
      });
      var emptyHint = host.querySelector('.empty-hint');
      if (emptyHint) emptyHint.hidden = shown !== 0;
      if (onCount) onCount(shown);
    });
  }

  /* 分段控件（筛选切换） */
  function bindSeg(segId, onPick) {
    var seg = document.getElementById(segId);
    if (!seg) return;
    seg.addEventListener('click', function (e) {
      var btn = e.target.closest('button');
      if (!btn) return;
      Array.prototype.forEach.call(seg.querySelectorAll('button'), function (b) {
        b.setAttribute('aria-pressed', String(b === btn));
      });
      if (onPick) onPick(btn.dataset.value);
    });
  }

  /* ======================================================================
     图表（纯 SVG，无第三方依赖）
     ====================================================================== */

  /* 面积折线图 */
  function areaChart(hostId, points, opts) {
    var host = document.getElementById(hostId);
    if (!host || !points.length) return;
    opts = opts || {};

    var W = opts.width || 720;
    var H = opts.height || 220;
    var padL = 48, padR = 12, padT = 16, padB = 28;
    var max = Math.max.apply(null, points.map(function (p) { return p.value; })) * 1.12;
    var innerW = W - padL - padR;
    var innerH = H - padT - padB;

    var xs = points.map(function (_, i) {
      return padL + (innerW * i) / Math.max(1, points.length - 1);
    });
    var ys = points.map(function (p) { return padT + innerH * (1 - p.value / max); });

    var line = xs.map(function (x, i) { return (i ? 'L' : 'M') + x.toFixed(1) + ' ' + ys[i].toFixed(1); }).join(' ');
    var area = line + ' L' + xs[xs.length - 1].toFixed(1) + ' ' + (padT + innerH)
      + ' L' + xs[0].toFixed(1) + ' ' + (padT + innerH) + ' Z';

    /* 横向刻度线 */
    var gridLines = [0, .25, .5, .75, 1].map(function (r) {
      var y = padT + innerH * r;
      var val = Math.round(max * (1 - r));
      return '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1)
        + '" class="chart__grid"/>'
        + '<text x="' + (padL - 8) + '" y="' + (y + 3.5).toFixed(1) + '" class="chart__tick" text-anchor="end">'
        + fmtInt(val) + '</text>';
    }).join('');

    var dots = xs.map(function (x, i) {
      return '<circle cx="' + x.toFixed(1) + '" cy="' + ys[i].toFixed(1) + '" r="2.6" class="chart__dot"/>';
    }).join('');

    var labels = points.map(function (p, i) {
      if (i % 2 !== 0 && i !== points.length - 1) return '';
      return '<text x="' + xs[i].toFixed(1) + '" y="' + (H - 8) + '" class="chart__tick" text-anchor="middle">'
        + esc(p.label) + '</text>';
    }).join('');

    host.innerHTML = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="'
      + esc(opts.label || '趋势图') + '" preserveAspectRatio="none">'
      + '<defs><linearGradient id="' + hostId + '-fill" x1="0" y1="0" x2="0" y2="1">'
      + '<stop offset="0%" stop-color="#2E86E8" stop-opacity=".28"/>'
      + '<stop offset="100%" stop-color="#2E86E8" stop-opacity="0"/></linearGradient></defs>'
      + gridLines
      + '<path d="' + area + '" fill="url(#' + hostId + '-fill)"/>'
      + '<path d="' + line + '" class="chart__line"/>'
      + dots + labels + '</svg>';
  }

  /* 横向条形列表 */
  function barList(hostId, rows) {
    var host = document.getElementById(hostId);
    if (!host) return;
    host.innerHTML = rows.map(function (r) {
      return '<li class="bar-row">'
        + '<div class="bar-row__top"><span class="strong">' + esc(r.name) + '</span>'
        + '<span class="num muted">' + esc(r.note) + '</span></div>'
        + '<div class="bar"><span class="bar__fill ' + shareClass(r.share) + '"></span></div>'
        + '</li>';
    }).join('');
  }

  /* 条形宽度按 5% 档位取预定义类，避免在 HTML 里写内联样式 */
  function shareClass(share) {
    var n = parseFloat(share);
    if (!isFinite(n)) n = 0;
    n = Math.max(0, Math.min(100, Math.round(n)));
    return 'share-' + (Math.round(n / 5) * 5);
  }

  /* 柱状图 */
  function columnChart(hostId, points, opts) {
    var host = document.getElementById(hostId);
    if (!host || !points.length) return;
    opts = opts || {};
    var W = opts.width || 720, H = opts.height || 200;
    var padL = 44, padR = 12, padT = 14, padB = 30;
    var max = Math.max.apply(null, points.map(function (p) { return p.value; })) * 1.15;
    var innerW = W - padL - padR, innerH = H - padT - padB;
    var step = innerW / points.length;
    var bw = Math.min(30, step * 0.52);

    var grid = [0, .5, 1].map(function (r) {
      var y = padT + innerH * r;
      return '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" class="chart__grid"/>'
        + '<text x="' + (padL - 8) + '" y="' + (y + 3.5).toFixed(1) + '" class="chart__tick" text-anchor="end">'
        + fmtInt(Math.round(max * (1 - r))) + '</text>';
    }).join('');

    var bars = points.map(function (p, i) {
      var h = innerH * (p.value / max);
      var x = padL + step * i + (step - bw) / 2;
      var y = padT + innerH - h;
      return '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1)
        + '" height="' + h.toFixed(1) + '" rx="3" class="chart__bar"/>'
        + '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (H - 10) + '" class="chart__tick" text-anchor="middle">'
        + esc(p.label) + '</text>';
    }).join('');

    host.innerHTML = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="'
      + esc(opts.label || '柱状图') + '" preserveAspectRatio="none">' + grid + bars + '</svg>';
  }

  /* ======================================================================
     浮层与提示
     ====================================================================== */

  function openDialog(id) {
    var d = document.getElementById(id);
    if (!d) return;
    d.hidden = false;
    var focusable = d.querySelector('button, input, select, textarea, a[href]');
    if (focusable) focusable.focus();
  }

  function closeDialog(id) {
    var d = document.getElementById(id);
    if (d) d.hidden = true;
  }

  var toastSeq = 0;
  function toast(message, kind) {
    var host = document.getElementById('toasts');
    if (!host) return;
    var el = document.createElement('div');
    el.className = 'toast' + (kind ? ' toast--' + kind : '');
    el.setAttribute('role', 'status');
    el.innerHTML = icon(kind === 'warn' ? 'warn' : 'check', 'rail__ico')
      + '<span>' + esc(message) + '</span>';
    host.appendChild(el);
    toastSeq++;
    setTimeout(function () { el.remove(); }, 3200);
  }

  /* ======================================================================
     全局事件绑定
     ====================================================================== */

  var bound = false;
  function bindGlobal() {
    if (bound) return;
    bound = true;

    document.addEventListener('click', function (e) {
      var opener = e.target.closest('[data-dialog]');
      if (opener) { e.preventDefault(); openDialog(opener.dataset.dialog); return; }

      var closer = e.target.closest('[data-close]');
      if (closer) { e.preventDefault(); closeDialog(closer.dataset.close); return; }

      var overlay = e.target.classList && e.target.classList.contains('overlay');
      if (overlay) { overlay.hidden = true; return; }

      var t = e.target.closest('[data-toast]');
      if (t) { e.preventDefault(); toast(t.dataset.toast, t.dataset.toastKind); return; }

      /* 无权限操作演示：返回 40301 */
      var deny = e.target.closest('[data-deny]');
      if (deny) {
        e.preventDefault();
        toast('无权限执行该操作（code 40301）', 'warn');
        return;
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        Array.prototype.forEach.call(document.querySelectorAll('.overlay:not([hidden])'), function (o) {
          o.hidden = true;
        });
      }
    });
  }

  /* ======================================================================
     面板切换（系统管理页 Tab）
     ====================================================================== */

  function bindTabs(listId, onPick) {
    var list = document.getElementById(listId);
    if (!list) return;
    list.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-tab]');
      if (!btn) return;
      Array.prototype.forEach.call(list.querySelectorAll('button[data-tab]'), function (b) {
        b.setAttribute('aria-selected', String(b === btn));
      });
      onPick(btn.dataset.tab);
    });
  }

  /* ======================================================================
     导出
     ====================================================================== */

  global.CG = {
    icon: icon,
    esc: esc,
    fmtInt: fmtInt,
    fmtPrice: fmtPrice,
    pill: pill,
    scorePill: scorePill,
    renderShell: renderShell,
    tableHTML: tableHTML,
    bindSearch: bindSearch,
    bindSeg: bindSeg,
    bindTabs: bindTabs,
    areaChart: areaChart,
    columnChart: columnChart,
    barList: barList,
    openDialog: openDialog,
    closeDialog: closeDialog,
    bindGlobal: bindGlobal,
    toast: toast
  };
})(window);
