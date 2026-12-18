/* 数据统计：费用趋势、模型归集、效果评估、调用量对比 */
(function () {
  'use strict';

  var D = window.CG_DATA, CG = window.CG;

  CG.renderShell({
    active: 'analytics',
    title: '数据统计',
    crumbs: ['首页', '运营分析', '数据统计']
  });

  /* ---- 费用趋势（面积图） ---------------------------------------------- */
  CG.areaChart('costChart', D.trend.map(function (t) {
    return { label: t.day, value: t.cost };
  }), { label: '近 14 天费用趋势' });

  /* ---- 调用量对比（柱状图，取后 7 天） --------------------------------- */
  CG.columnChart('callChart', D.trend.slice(7).map(function (t) {
    return { label: t.day.slice(3), value: t.calls };
  }), { label: '近 7 天调用量' });

  /* ---- 费用按模型归集 -------------------------------------------------- */
  CG.barList('costList', D.costByModel.map(function (c) {
    return {
      name: c.model,
      share: c.share,
      note: '¥' + CG.fmtPrice(c.cost) + ' · ' + CG.fmtInt(c.calls) + ' 次'
    };
  }));

  /* ---- 效果评估 -------------------------------------------------------- */
  var cols = [
    { label: 'Agent', render: function (r) { return '<span class="cell-name">' + CG.esc(r.agent) + '</span>'; } },
    { label: '抽样', cls: 'num', render: function (r) { return '<span class="mono">' + CG.esc(r.samples) + '</span>'; } },
    { label: '相关性', cls: 'num', render: function (r) { return '<span class="mono">' + CG.esc(r.relevance) + '</span>'; } },
    { label: '准确性', cls: 'num', render: function (r) { return '<span class="mono">' + CG.esc(r.accuracy) + '</span>'; } },
    { label: '表达', cls: 'num', render: function (r) { return '<span class="mono">' + CG.esc(r.style) + '</span>'; } },
    { label: '可用率', cls: 'num', render: function (r) {
      return '<span class="mono">' + CG.esc(r.ok) + '</span>';
    } }
  ];

  document.getElementById('evalTable').innerHTML = CG.tableHTML(cols, D.evaluation);

  /* ---- 时间范围切换：仅演示交互 ---------------------------------------- */
  CG.bindSeg('rangeSeg', function (v) {
    var days = parseInt(v, 10);
    var slice = D.trend.slice(-days);
    CG.areaChart('costChart', slice.map(function (t) {
      return { label: t.day, value: t.cost };
    }), { label: '费用趋势' });
    CG.columnChart('callChart', D.trend.slice(-7).map(function (t) {
      return { label: t.day.slice(3), value: t.calls };
    }), { label: '调用量' });
    CG.toast('已切换到近 ' + days + ' 天口径');
  });
})();
