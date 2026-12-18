/* Agent 详情：版本时间轴 */
(function () {
  'use strict';

  var D = window.CG_DATA, CG = window.CG;

  CG.renderShell({
    active: 'agents',
    title: 'Agent 详情',
    crumbs: ['首页', '智能体', 'Agent 管理', '客服工单分诊助手']
  });

  document.getElementById('versionList').innerHTML = D.agentVersions.map(function (v) {
    return '<div class="trace__item' + (v.current ? '' : '') + '">'
      + '<span class="trace__dot"' + (v.current ? '' : ' dot--muted') + '></span>'
      + '<div class="trace__head"><b>' + CG.esc(v.version) + '</b>'
      + (v.current ? '<span class="tag tag--blue">当前</span>' : '')
      + '<span class="trace__ms">' + CG.esc(v.at) + '</span></div>'
      + '<div class="trace__detail">' + CG.esc(v.change) + '</div>'
      + '<div class="row gap-3 dim-8">'
      + '<span class="faint small">' + CG.esc(v.by) + '</span>'
      + (v.current ? '' : '<button class="link-action" type="button" data-toast="已回滚到 ' + CG.esc(v.version) + '" data-toast-kind="ok">回滚到此版本</button>')
      + '</div></div>';
  }).join('');
})();
