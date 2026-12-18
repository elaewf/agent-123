/* 工作台页面：指标卡、编排链路、趋势图、告警、排行、最近发布 */
(function () {
  'use strict';

  var D = window.CG_DATA, CG = window.CG;

  CG.renderShell({
    active: 'dashboard',
    title: '工作台',
    crumbs: ['首页', '工作台']
  });

  /* ---- 指标卡 ---------------------------------------------------------- */
  var dirText = { up: '↑', down: '↓', flat: '→' };
  document.getElementById('statCards').innerHTML = D.dashStats.map(function (s) {
    return '<article class="stat">'
      + '<div class="stat__label">' + CG.esc(s.label) + '</div>'
      + '<div class="stat__value">' + CG.esc(s.value) + '<small>' + CG.esc(s.unit) + '</small></div>'
      + '<div class="stat__foot"><span class="delta delta--' + s.dir + '">'
      + dirText[s.dir] + ' ' + CG.esc(s.delta) + '</span><span>' + CG.esc(s.note) + '</span></div>'
      + '</article>';
  }).join('');

  /* ---- 编排链路（签名元素） -------------------------------------------- */
  document.getElementById('chainTrack').innerHTML = D.chain.map(function (n) {
    return '<div class="chain__node">'
      + '<div class="chain__label"><span class="chain__dot chain__dot--' + n.status + '"></span>'
      + CG.esc(n.label) + '</div>'
      + '<div class="chain__count">' + CG.esc(n.count) + '</div>'
      + '<div class="chain__detail">' + CG.esc(n.detail) + '</div>'
      + '</div>';
  }).join('');

  /* ---- 趋势图 ---------------------------------------------------------- */
  CG.areaChart('trendChart', D.trend.map(function (t) {
    return { label: t.day, value: t.calls };
  }), { label: '近 14 天调用次数趋势' });

  /* ---- 告警列表 -------------------------------------------------------- */
  document.getElementById('alertList').innerHTML = D.alerts.map(function (a) {
    return '<div class="msg alert-inline">'
      + '<div class="alert-inline__mark">'
      + '<span class="chain__dot chain__dot--' + (a.level === 'warn' ? 'warn' : 'ok') + '"></span></div>'
      + '<div class="msg__body">'
      + '<div class="row between gap-3"><span class="strong">' + CG.esc(a.title) + '</span>'
      + '<span class="faint small nowrap">' + CG.esc(a.time) + '</span></div>'
      + '<div class="msg__text muted small dim-4">' + CG.esc(a.detail) + '</div>'
      + '</div></div>';
  }).join('');

  /* ---- 调用排行 -------------------------------------------------------- */
  CG.barList('topList', D.topAgents.map(function (a) {
    return {
      name: a.name,
      share: a.share,
      note: CG.fmtInt(a.calls) + ' 次 · 成功率 ' + a.rate
    };
  }));

  /* ---- 最近发布 -------------------------------------------------------- */
  var releases = [
    { obj: 'Agent · 客服工单分诊助手', ver: 'v2.4 发布', by: '李文博', at: '12-18 08:52' },
    { obj: '知识库 · 产品手册 V3.2', ver: '重建索引中', by: '林致远', at: '12-18 08:12' },
    { obj: 'Prompt · 工单分诊-标准版', ver: 'v2.3 发布', by: '李文博', at: '12-15 15:20' },
    { obj: 'Agent · 运维故障定位', ver: 'v1.5 发布', by: '王浩然', at: '12-14 17:06' },
    { obj: '模型 · 智谱 GLM-4', ver: '价格调整', by: '林致远', at: '12-13 11:24' }
  ];

  document.getElementById('releaseRows').innerHTML = releases.map(function (r) {
    return '<tr>'
      + '<td class="cell-name">' + CG.esc(r.obj) + '</td>'
      + '<td>' + CG.esc(r.ver) + '</td>'
      + '<td>' + CG.esc(r.by) + '</td>'
      + '<td class="num faint">' + CG.esc(r.at) + '</td>'
      + '</tr>';
  }).join('');
})();
