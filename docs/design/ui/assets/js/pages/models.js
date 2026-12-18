/* 模型管理：供应商表 + 模型表 */
(function () {
  'use strict';

  var D = window.CG_DATA, CG = window.CG;

  CG.renderShell({
    active: 'models',
    title: '模型管理',
    crumbs: ['首页', '智能体', '模型管理']
  });

  /* ---- 供应商 ---------------------------------------------------------- */
  var providerCols = [
    { label: '供应商', render: function (r) {
      return '<span class="cell-name">' + CG.esc(r.name) + '</span>'
        + '<span class="cell-sub">' + CG.esc(r.type) + '</span>';
    } },
    { label: '接入地址', render: function (r) {
      return '<span class="mono small">' + CG.esc(r.endpoint) + '</span>';
    } },
    { label: '模型数', cls: 'num', render: function (r) { return CG.esc(r.models); } },
    { label: '连接状态', render: function (r) { return CG.pill(r.status); } },
    { label: '操作', cls: 'col-actions', render: function (r) {
      return '<span class="row-actions">'
        + '<button class="link-action" type="button" data-toast="' + CG.esc(r.name) + ' 连接正常（耗时 218 ms）" data-toast-kind="ok">测试连接</button>'
        + '<button class="link-action" type="button" data-toast="已打开 ' + CG.esc(r.name) + ' 编辑表单">编辑</button>'
        + '<button class="link-action link-action--muted" type="button" data-toast="该供应商下仍有模型，不能删除" data-toast-kind="warn">删除</button>'
        + '</span>';
    } }
  ];

  document.getElementById('providerTable').innerHTML = CG.tableHTML(providerCols, D.providers);

  /* ---- 模型 ------------------------------------------------------------ */
  var modelCols = [
    { label: '模型', render: function (r) {
      return '<span class="cell-name">' + CG.esc(r.name) + '</span>'
        + '<span class="cell-sub mono">' + CG.esc(r.modelId) + '</span>';
    } },
    { label: '供应商', key: 'provider' },
    { label: '能力', render: function (r) {
      return r.caps.map(function (c) {
        return '<span class="tag' + (c === 'vision' ? ' tag--blue' : '') + '">' + CG.esc(c) + '</span>';
      }).join('');
    } },
    { label: '上下文', cls: 'num', render: function (r) {
      return '<span class="mono">' + CG.esc(r.ctx) + '</span>';
    } },
    { label: '输入 / 输出价', cls: 'num', render: function (r) {
      return '<span class="mono">' + CG.fmtPrice(r.inPrice) + ' / ' + CG.fmtPrice(r.outPrice) + '</span>';
    } },
    { label: '状态', render: function (r) {
      return CG.pill(r.status) + (r.def ? ' <span class="tag tag--blue">默认</span>' : '');
    } },
    { label: '操作', cls: 'col-actions', render: function (r) {
      return '<span class="row-actions">'
        + '<button class="link-action" type="button" data-toast="' + CG.esc(r.name) + ' 已设为默认模型">设为默认</button>'
        + '<button class="link-action" type="button" data-toast="已打开 ' + CG.esc(r.name) + ' 编辑表单">编辑</button>'
        + '</span>';
    } }
  ];

  var host = document.getElementById('modelTable');
  host.innerHTML = CG.tableHTML(modelCols, D.models)
    + '<div class="empty empty-hint" hidden>没有匹配的模型。</div>';

  CG.bindSearch('modelSearch', 'modelTable', function (n) {
    document.getElementById('modelCount').textContent = '筛选出 ' + n + ' 个模型';
  });
})();
