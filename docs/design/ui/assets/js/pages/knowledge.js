/* 知识库：列表、文档、分段预览 */
(function () {
  'use strict';

  var D = window.CG_DATA, CG = window.CG;

  CG.renderShell({
    active: 'kb',
    title: '知识库',
    crumbs: ['首页', '知识与工具', '知识库']
  });

  /* ---- 知识库列表 ------------------------------------------------------ */
  var kbCols = [
    { label: '知识库', render: function (r) {
      return '<span class="cell-name">' + CG.esc(r.name) + '</span>'
        + '<span class="cell-sub">' + CG.esc(r.desc) + '</span>';
    } },
    { label: 'Embedding 模型', render: function (r) {
      return '<span class="mono small">' + CG.esc(r.embedding) + '</span>';
    } },
    { label: '文档', cls: 'num', render: function (r) { return '<span class="mono">' + CG.esc(r.docs) + '</span>'; } },
    { label: '分段', cls: 'num', render: function (r) { return '<span class="mono">' + CG.fmtInt(r.segments) + '</span>'; } },
    { label: '占用', cls: 'num', render: function (r) { return '<span class="mono">' + CG.esc(r.size) + '</span>'; } },
    { label: '状态', render: function (r) {
      if (r.status === 'info') return CG.pill('info', '索引重建中');
      if (r.status === 'warn') return CG.pill('warn', '部分失败');
      return CG.pill('ok');
    } },
    { label: '操作', cls: 'col-actions', render: function (r) {
      return '<span class="row-actions">'
        + '<button class="link-action" type="button" data-toast="已打开 ' + CG.esc(r.name) + ' 检索测试">检索测试</button>'
        + '<button class="link-action" type="button" data-toast="已触发 ' + CG.esc(r.name) + ' 索引重建" data-toast-kind="ok">重建</button>'
        + '</span>';
    } }
  ];

  var kbHost = document.getElementById('kbTable');
  kbHost.innerHTML = CG.tableHTML(kbCols, D.knowledgeBases)
    + '<div class="empty empty-hint" hidden>没有匹配的知识库。</div>';

  CG.bindSearch('kbSearch', 'kbTable', function (n) {
    document.getElementById('kbCount').textContent = '筛选出 ' + n + ' 个知识库';
  });

  /* ---- 文档列表 -------------------------------------------------------- */
  var docCols = [
    { label: '文档', render: function (r) {
      return '<span class="cell-name">' + CG.esc(r.name) + '</span>'
        + '<span class="cell-sub">' + CG.esc(r.type) + ' · ' + CG.esc(r.at) + '</span>';
    } },
    { label: '分段', cls: 'num', render: function (r) { return '<span class="mono">' + CG.esc(r.segments) + '</span>'; } },
    { label: '字数', cls: 'num', render: function (r) {
      return r.words ? '<span class="mono">' + CG.fmtInt(r.words) + '</span>' : '<span class="faint">—</span>';
    } },
    { label: '状态', render: function (r) {
      if (r.status === 'ok') return CG.pill('ok', '已完成');
      if (r.status === 'info') return CG.pill('info', '处理中');
      return CG.pill('warn', '失败');
    } },
    { label: '操作', cls: 'col-actions', render: function (r) {
      if (r.status === 'warn') {
        return '<span class="row-actions"><button class="link-action" type="button" '
          + 'data-toast="已重新提交该文档的处理任务" data-toast-kind="ok">重试</button></span>';
      }
      return '<span class="row-actions">'
        + '<button class="link-action" type="button" data-toast="已打开分段抽屉">分段</button>'
        + '</span>';
    } }
  ];

  document.getElementById('docTable').innerHTML = CG.tableHTML(docCols, D.documents);

  /* ---- 分段预览 -------------------------------------------------------- */
  document.getElementById('segmentList').innerHTML = D.segments.map(function (s) {
    return '<article class="panel-plain">'
      + '<div class="row between gap-3 mb-6">'
      + '<span class="mono small faint"># ' + CG.esc(s.pos) + '</span>'
      + '<span class="mono small muted">' + CG.esc(s.tokens) + ' tokens · 命中 ' + CG.esc(s.hits) + ' 次</span>'
      + '</div>'
      + '<p class="msg__text">' + CG.esc(s.content) + '</p>'
      + '</article>';
  }).join('');
})();
