/* 工具管理：列表、类型筛选 */
(function () {
  'use strict';

  var D = window.CG_DATA, CG = window.CG;

  CG.renderShell({
    active: 'tools',
    title: '工具管理',
    crumbs: ['首页', '知识与工具', '工具管理']
  });

  var TYPE_TAG = { 'HTTP API': 'tag--blue', '内置函数': '', '自定义函数': '' };

  var cols = [
    { label: '工具', render: function (r) {
      return '<span class="cell-name">' + CG.esc(r.name) + '</span>'
        + '<span class="cell-sub">' + CG.esc(r.desc) + '</span>';
    } },
    { label: '类型', render: function (r) {
      return '<span class="tag ' + (TYPE_TAG[r.type] || '') + '">' + CG.esc(r.type) + '</span>';
    } },
    { label: '7 日调用', cls: 'num', render: function (r) { return '<span class="mono">' + CG.fmtInt(r.calls) + '</span>'; } },
    { label: '成功率', cls: 'num', render: function (r) { return '<span class="mono">' + CG.esc(r.rate) + '</span>'; } },
    { label: '平均延迟', cls: 'num', render: function (r) { return '<span class="mono">' + CG.esc(r.latency) + '</span>'; } },
    { label: '状态', render: function (r) {
      return r.status === 'warn' ? CG.pill('warn', '成功率偏低') : CG.pill('ok', '已启用');
    } },
    { label: '操作', cls: 'col-actions', render: function (r) {
      return '<span class="row-actions">'
        + '<button class="link-action" type="button" data-toast="已打开 ' + CG.esc(r.name) + ' 测试面板">测试</button>'
        + '<button class="link-action" type="button" data-toast="' + CG.esc(r.name) + ' 已停用">停用</button>'
        + '</span>';
    } }
  ];

  var host = document.getElementById('toolTable');
  host.innerHTML = CG.tableHTML(cols, D.tools)
    + '<div class="empty empty-hint" hidden>没有匹配的工具。</div>';

  var countEl = document.getElementById('toolCount');
  var searchEl = document.getElementById('toolSearch');
  var emptyHint = host.querySelector('.empty-hint');
  var activeType = 'all';

  var rows = Array.prototype.slice.call(host.querySelectorAll('tbody tr'));
  rows.forEach(function (tr, i) {
    tr.dataset.type = D.tools[i] ? D.tools[i].type : '';
    tr.dataset.search = tr.textContent.toLowerCase();
  });

  /* 关键词与类型筛选叠加：单一入口统一计算，避免互相覆盖 */
  function applyFilters() {
    var q = searchEl.value.trim().toLowerCase();
    var shown = 0;
    rows.forEach(function (tr) {
      var byType = activeType === 'all' || tr.dataset.type === activeType;
      var byText = !q || tr.dataset.search.indexOf(q) !== -1;
      var hit = byType && byText;
      tr.hidden = !hit;
      if (hit) shown++;
    });
    if (emptyHint) emptyHint.hidden = shown !== 0;
    countEl.textContent = (q || activeType !== 'all')
      ? '筛选出 ' + shown + ' 个工具'
      : '共 ' + D.tools.length + ' 个工具';
  }

  CG.bindSeg('toolFilter', function (v) { activeType = v; applyFilters(); });

  searchEl.addEventListener('input', applyFilters);
})();
