/* Prompt 管理：列表 + 变量/版本详情面板 */
(function () {
  'use strict';

  var D = window.CG_DATA, CG = window.CG;

  CG.renderShell({
    active: 'prompts',
    title: 'Prompt 管理',
    crumbs: ['首页', '智能体', 'Prompt 管理']
  });

  var cols = [
    { label: '名称', render: function (r) {
      return '<span class="cell-name">' + CG.esc(r.name) + '</span>'
        + '<span class="cell-sub">' + r.tags.map(function (t) { return '#' + CG.esc(t); }).join(' ') + '</span>';
    } },
    { label: '分类', render: function (r) { return '<span class="tag">' + CG.esc(r.category) + '</span>'; } },
    { label: '版本', render: function (r) { return '<span class="mono small">' + CG.esc(r.version) + '</span>'; } },
    { label: '变量', cls: 'num', render: function (r) { return '<span class="mono">' + CG.esc(r.vars) + '</span>'; } },
    { label: '状态', render: function (r) {
      return r.status === 'draft' ? CG.pill('idle', '草稿')
        : r.status === 'warn' ? CG.pill('warn', '待复评') : CG.pill('ok', '已发布');
    } },
    { label: '调用次数', cls: 'num', render: function (r) { return '<span class="mono">' + CG.fmtInt(r.usage) + '</span>'; } },
    { label: '操作', cls: 'col-actions', render: function (r) {
      return '<span class="row-actions">'
        + '<button class="link-action" type="button" data-toast="已发布 ' + CG.esc(r.name) + ' 新版本" data-toast-kind="ok">发布</button>'
        + '<button class="link-action" type="button" data-toast="已打开 ' + CG.esc(r.name) + ' 编辑">编辑</button>'
        + '</span>';
    } }
  ];

  var host = document.getElementById('promptTable');
  host.innerHTML = CG.tableHTML(cols, D.prompts)
    + '<div class="empty empty-hint" hidden>没有匹配的 Prompt。</div>';

  CG.bindSearch('promptSearch', 'promptTable', function (n) {
    document.getElementById('promptCount').textContent = '筛选出 ' + n + ' 个模板';
  });

  /* 版本历史 */
  var versions = [
    { v: 'v2.3', note: '补充金额与时效的强制要求', by: '李文博', at: '12-15 15:20', cur: true },
    { v: 'v2.2', note: '变量 order_no 改为可选', by: '李文博', at: '12-09 10:41', cur: false },
    { v: 'v2.1', note: '增加「需要人工介入」兜底分支', by: '林致远', at: '11-28 16:32', cur: false },
    { v: 'v2.0', note: '重构为分诊专用模板', by: '林致远', at: '11-20 09:18', cur: false }
  ];

  document.getElementById('promptVersions').innerHTML = versions.map(function (x) {
    return '<li class="bar-row bar-row--plain">'
      + '<div class="row between gap-3">'
      + '<span><span class="mono small strong">' + CG.esc(x.v) + '</span>'
      + (x.cur ? ' <span class="tag tag--blue">当前</span>' : '')
      + '<span class="muted small note-inline">' + CG.esc(x.note) + '</span></span>'
      + '<span class="faint small nowrap">' + CG.esc(x.by) + ' · ' + CG.esc(x.at) + '</span>'
      + '</div></li>';
  }).join('');
})();
