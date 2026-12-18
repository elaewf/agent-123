/* Agent 管理页面：列表、搜索、状态筛选、行内操作 */
(function () {
  'use strict';

  var D = window.CG_DATA, CG = window.CG;

  CG.renderShell({
    active: 'agents',
    title: 'Agent 管理',
    crumbs: ['首页', '智能体', 'Agent 管理']
  });

  var TYPE_PILL = {
    '对话型': 'info', '分析型': 'ok', '创意型': 'ok', '工作流型': 'warn'
  };

  var columns = [
    { label: 'Agent', render: function (r) {
      return '<span class="cell-name">' + CG.esc(r.name) + '</span>'
        + '<span class="cell-sub">' + CG.esc(r.type) + ' · ' + CG.esc(r.version) + '</span>';
    } },
    { label: '状态', render: function (r) { return CG.pill(r.status); } },
    { label: '模型', key: 'model' },
    { label: '提示词', render: function (r) { return '<span class="mono small">' + CG.esc(r.prompt) + '</span>'; } },
    { label: '知识库', render: function (r) {
      return r.kb === '—' ? '<span class="faint">未接入</span>' : CG.esc(r.kb);
    } },
    { label: '工具', cls: 'num', render: function (r) {
      return r.tools ? CG.esc(r.tools) + ' 个' : '<span class="faint">—</span>';
    } },
    { label: '成功率', cls: 'num', render: function (r) {
      return r.rate === '—' ? '<span class="faint">—</span>' : '<span class="mono">' + CG.esc(r.rate) + '</span>';
    } },
    { label: '7 日调用', cls: 'num', render: function (r) {
      return '<span class="mono">' + CG.fmtInt(r.calls) + '</span>';
    } },
    { label: '操作', cls: 'col-actions', render: function (r) {
      var running = r.status === 'ok';
      return '<span class="row-actions">'
        + (running
            ? '<button class="link-action" type="button" data-toast="已停止 ' + CG.esc(r.name) + '" data-toast-kind="ok">停止</button>'
            : '<button class="link-action" type="button" data-toast="已启动 ' + CG.esc(r.name) + '" data-toast-kind="ok">启动</button>')
        + '<button class="link-action" type="button" data-toast="已发布 ' + CG.esc(r.name) + ' 新版本">发布</button>'
        + '<a class="link-action" href="agent-detail.html">详情</a>'
        + '</span>';
    } }
  ];

  var host = document.getElementById('agentTable');
  host.innerHTML = CG.tableHTML(columns, D.agents)
    + '<div class="empty empty-hint" hidden>没有匹配的 Agent，试试更短的关键词。</div>';

  var countEl = document.getElementById('agentCount');
  var searchEl = document.getElementById('agentSearch');
  var emptyHint = host.querySelector('.empty-hint');

  /* 给数据行打上状态标记，供筛选使用 */
  var rows = Array.prototype.slice.call(host.querySelectorAll('tbody tr'));
  rows.forEach(function (tr, i) {
    var a = D.agents[i];
    tr.dataset.status = a ? a.status : '';
    tr.dataset.search = tr.textContent.toLowerCase();
    tr.classList.add('row-click');
    tr.addEventListener('click', function (e) {
      if (e.target.closest('button, a')) return;
      location.href = 'agent-detail.html';
    });
  });

  /* 搜索与状态筛选叠加：单一入口统一计算，避免互相覆盖 */
  var activeStatus = 'all';

  function applyFilters() {
    var q = searchEl.value.trim().toLowerCase();
    var shown = 0;
    rows.forEach(function (tr) {
      var byStatus = activeStatus === 'all' || tr.dataset.status === activeStatus;
      var byKeyword = !q || (tr.dataset.search || '').indexOf(q) !== -1;
      var hit = byStatus && byKeyword;
      tr.hidden = !hit;
      if (hit) shown++;
    });
    if (emptyHint) emptyHint.hidden = shown !== 0;
    countEl.textContent = (q || activeStatus !== 'all')
      ? '筛选出 ' + shown + ' 个 Agent'
      : '共 ' + D.agents.length + ' 个 Agent';
  }

  searchEl.addEventListener('input', applyFilters);

  CG.bindSeg('agentFilter', function (value) {
    activeStatus = value;
    applyFilters();
  });
})();
