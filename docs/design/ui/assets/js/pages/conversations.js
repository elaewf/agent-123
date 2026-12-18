/* 对话日志：会话列表、消息、链路追踪 */
(function () {
  'use strict';

  var D = window.CG_DATA, CG = window.CG;

  CG.renderShell({
    active: 'conversations',
    title: '对话日志',
    crumbs: ['首页', '运营分析', '对话日志']
  });

  var cols = [
    { label: '会话编号', render: function (r) {
      return '<a class="mono small" href="#session">' + CG.esc(r.id) + '</a>'
        + '<span class="cell-sub">' + CG.esc(r.at) + '</span>';
    } },
    { label: 'Agent', render: function (r) { return '<span class="cell-name">' + CG.esc(r.agent) + '</span>'; } },
    { label: '用户', key: 'user' },
    { label: '轮次', cls: 'num', render: function (r) { return '<span class="mono">' + CG.esc(r.turns) + '</span>'; } },
    { label: 'Token', cls: 'num', render: function (r) { return '<span class="mono">' + CG.fmtInt(r.tokens) + '</span>'; } },
    { label: '成本', cls: 'num', render: function (r) { return '<span class="mono">¥' + CG.esc(r.cost) + '</span>'; } },
    { label: '时长', cls: 'num', render: function (r) { return '<span class="mono">' + CG.esc(r.dur) + '</span>'; } },
    { label: '满意度', render: function (r) { return CG.scorePill(r.score); } },
    { label: '操作', cls: 'col-actions', render: function (r) {
      return '<span class="row-actions"><a class="link-action" href="#session">查看链路</a></span>';
    } }
  ];

  var host = document.getElementById('convTable');
  host.innerHTML = CG.tableHTML(cols, D.conversations)
    + '<div class="empty empty-hint" hidden>没有匹配的会话。</div>';

  CG.bindSearch('convSearch', 'convTable', function (n) {
    document.getElementById('convCount').textContent = '筛选出 ' + n + ' 条会话';
  });

  /* ---- 消息 ------------------------------------------------------------ */
  document.getElementById('msgList').innerHTML = D.messages.map(function (m) {
    var who = m.role === 'user' ? '用户' : '助手';
    return '<div class="msg' + (m.role === 'assistant' ? ' msg--assistant' : '') + '">'
      + '<div class="msg__who">' + who + '<span class="faint block-sub">' + CG.esc(m.at) + '</span></div>'
      + '<div class="msg__body">'
      + '<div class="msg__text">' + CG.esc(m.text) + '</div>'
      + (m.cite ? '<div class="msg__cite">'
        + '<svg class="rail__ico mark--sm" viewBox="0 0 24 24" aria-hidden="true">'
        + '<path d="M4 4h6a3 3 0 0 1 3 3v13a3 3 0 0 0-3-3H4z"/><path d="M20 4h-6a3 3 0 0 0-3 3v13a3 3 0 0 1 3-3h6z"/></svg>'
        + CG.esc(m.cite) + '</div>' : '')
      + '</div></div>';
  }).join('');

  /* ---- 链路追踪 -------------------------------------------------------- */
  document.getElementById('traceList').innerHTML = D.trace.map(function (t) {
    return '<div class="trace__item' + (t.status === 'warn' ? ' trace__item--warn' : '') + '">'
      + '<span class="trace__dot"></span>'
      + '<div class="trace__head"><b>' + CG.esc(t.step) + '</b>'
      + '<span class="trace__ms">' + CG.esc(t.ms) + ' ms</span></div>'
      + '<div class="trace__detail">' + CG.esc(t.detail) + '</div>'
      + '</div>';
  }).join('');
})();
