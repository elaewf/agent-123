/* 权限视图：菜单/按钮对照、越权响应、判定顺序 */
(function () {
  'use strict';

  var D = window.CG_DATA, CG = window.CG;

  CG.renderShell({
    active: 'authz',
    title: '权限视图',
    crumbs: ['首页', '平台治理', '权限视图']
  });

  function menuRow(item, allowed) {
    return '<li class="row between gap-3 authz-row">'
      + '<span class="' + (allowed ? 'strong' : 'faint') + '">' + CG.esc(item.label) + '</span>'
      + (allowed
          ? '<span class="pill pill--ok">可见</span>'
          : '<span class="pill pill--idle">已隐藏</span>')
      + '</li>';
  }

  function actionRow(item, allowed) {
    return '<li class="row between gap-3 authz-row">'
      + '<span class="' + (allowed ? '' : 'faint') + '">' + CG.esc(item.page) + ' · ' + CG.esc(item.action) + '</span>'
      + '<span class="row gap-2">'
      + '<span class="perm-chip' + (allowed ? '' : ' perm-chip--off') + '">' + CG.esc(item.code) + '</span>'
      + (allowed ? '<span class="pill pill--ok">渲染</span>' : '<span class="pill pill--idle">不渲染</span>')
      + '</span></li>';
  }

  /* ---- 管理员视图 ------------------------------------------------------ */
  document.getElementById('adminMenu').innerHTML = D.authzMenu.map(function (m) {
    return menuRow(m, m.admin);
  }).join('');

  document.getElementById('adminActions').innerHTML = D.authzActions.map(function (a) {
    return actionRow(a, a.admin);
  }).join('');

  /* ---- 运营人员视图 ---------------------------------------------------- */
  var operatorMenuRows = D.authzMenu.map(function (m) { return menuRow(m, m.operator); }).join('');
  document.getElementById('operatorMenu').innerHTML = operatorMenuRows;
  document.getElementById('operatorMenuCount').textContent =
    D.authzMenu.filter(function (m) { return m.operator; }).length + ' / ' + D.authzMenu.length;

  document.getElementById('operatorActions').innerHTML = D.authzActions.map(function (a) {
    return actionRow(a, a.operator);
  }).join('');
  document.getElementById('operatorActionCount').textContent =
    D.authzActions.filter(function (a) { return a.operator; }).length + ' / ' + D.authzActions.length;

  document.getElementById('operatorPerms').innerHTML = D.authzTrace.operatorPerms.map(function (p) {
    return '<span class="perm-chip">' + CG.esc(p) + '</span>';
  }).join('');

  /* ---- 越权响应 -------------------------------------------------------- */
  var d = D.authzTrace.denied;
  document.getElementById('denyBox').innerHTML =
    '请求　' + CG.esc(d.request) + '\n'
    + '需要　' + CG.esc(d.required) + '\n'
    + '持有　' + CG.esc(d.held) + '\n'
    + '返回　' + CG.esc(d.http) + '  { "code": 40301, "message": "无操作权限" }';

  /* ---- 判定顺序 -------------------------------------------------------- */
  var steps = [
    { step: '解析 Token', detail: 'Authorization: Bearer <token> → 取出 sub（user_id）', ms: 3, status: 'ok' },
    { step: '超管短路', detail: 'is_superuser = false → 继续判定', ms: 0, status: 'ok' },
    { step: '聚合权限码', detail: 'user.roles[*].permissions[*].code → 3 条（并集去重）', ms: 1, status: 'ok' },
    { step: '命中判定', detail: 'agent:create ∈ 集合 ？ 否', ms: 0, status: 'warn' },
    { step: '拒绝', detail: 'raise BizException(code=40301, message="无操作权限")', ms: 0, status: 'warn' }
  ];

  document.getElementById('authzTraceList').innerHTML = steps.map(function (t) {
    return '<div class="trace__item' + (t.status === 'warn' ? ' trace__item--warn' : '') + '">'
      + '<span class="trace__dot"></span>'
      + '<div class="trace__head"><b>' + CG.esc(t.step) + '</b>'
      + '<span class="trace__ms">' + (t.ms ? t.ms + ' ms' : '—') + '</span></div>'
      + '<div class="trace__detail">' + CG.esc(t.detail) + '</div>'
      + '</div>';
  }).join('');
})();
