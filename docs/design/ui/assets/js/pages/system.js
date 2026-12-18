/* 系统管理：用户 / 角色 / 权限码 / API Key / 审计 / 告警规则 */
(function () {
  'use strict';

  var D = window.CG_DATA, CG = window.CG;

  CG.renderShell({
    active: 'system',
    title: '系统管理',
    crumbs: ['首页', '平台治理', '系统管理']
  });

  var ROLE_NAME = { admin: '管理员', operator: '运营人员' };

  /* ---- 各标签页的列定义 ------------------------------------------------ */
  var PAGES = {

    users: {
      note: '共 6 个用户',
      cols: [
        { label: '用户', render: function (r) {
          return '<span class="cell-name">' + CG.esc(r.name) + '</span>'
            + '<span class="cell-sub mono">' + CG.esc(r.username) + '</span>';
        } },
        { label: '邮箱', render: function (r) { return '<span class="mono small">' + CG.esc(r.email) + '</span>'; } },
        { label: '角色', render: function (r) {
          return r.roles.map(function (c) {
            return '<span class="tag tag--blue">' + CG.esc(ROLE_NAME[c] || c) + '</span>';
          }).join('');
        } },
        { label: '状态', render: function (r) {
          return r.status === 'idle' ? CG.pill('idle', '已禁用') : CG.pill('ok', '正常');
        } },
        { label: '最近登录', render: function (r) { return '<span class="mono small faint">' + CG.esc(r.last) + '</span>'; } },
        { label: '操作', cls: 'col-actions', render: function (r) {
          return '<span class="row-actions">'
            + '<button class="link-action" type="button" data-toast="已打开 ' + CG.esc(r.name) + ' 的角色分配">分配角色</button>'
            + '<button class="link-action" type="button" data-toast="已打开 ' + CG.esc(r.name) + ' 的资料编辑">编辑</button>'
            + '<button class="link-action link-action--muted" type="button" data-toast="已提交删除确认" data-toast-kind="warn">删除</button>'
            + '</span>';
        } }
      ],
      rows: D.users
    },

    roles: {
      note: '共 2 个角色',
      cols: [
        { label: '角色', render: function (r) {
          return '<span class="cell-name">' + CG.esc(r.name) + '</span>'
            + '<span class="cell-sub mono">' + CG.esc(r.code) + '</span>';
        } },
        { label: '说明', key: 'desc' },
        { label: '权限码', cls: 'num', render: function (r) {
          return r.perms >= 26 ? '<span class="mono">全部 26 条</span>'
            : '<span class="mono">' + CG.esc(r.perms) + ' 条</span>';
        } },
        { label: '关联用户', cls: 'num', render: function (r) { return '<span class="mono">' + CG.esc(r.users) + '</span>'; } },
        { label: '类型', render: function (r) {
          return r.system ? '<span class="tag">系统内置</span>' : '<span class="tag">自定义</span>';
        } },
        { label: '操作', cls: 'col-actions', render: function (r) {
          return '<span class="row-actions">'
            + '<button class="link-action" type="button" data-toast="已打开 ' + CG.esc(r.name) + ' 的权限分配">分配权限</button>'
            + '<button class="link-action" type="button" data-toast="已打开 ' + CG.esc(r.name) + ' 编辑">编辑</button>'
            + '</span>';
        } }
      ],
      rows: D.roles
    },

    perms: {
      note: '26 条权限码',
      cols: [
        { label: '模块', render: function (r) { return '<span class="tag tag--blue">' + CG.esc(r.m) + '</span>'; } },
        { label: '权限码', render: function (r) { return '<span class="mono small cell-name">' + CG.esc(r.code) + '</span>'; } },
        { label: '名称', key: 'name' },
        { label: 'admin', render: function () { return '<span class="pill pill--ok">已授予</span>'; } },
        { label: 'operator', render: function (r) {
          var readOnly = /:list$/.test(r.code) && /^(user|role|permission):/.test(r.code);
          return readOnly ? '<span class="pill pill--ok">已授予</span>' : '<span class="pill pill--idle">未授予</span>';
        } }
      ],
      rows: D.permissions
    },

    keys: {
      note: '共 3 个密钥',
      cols: [
        { label: '名称', render: function (r) {
          return '<span class="cell-name">' + CG.esc(r.name) + '</span>'
            + '<span class="cell-sub mono">' + CG.esc(r.prefix) + '••••••••</span>';
        } },
        { label: '权限范围', render: function (r) {
          return r.perms.map(function (p) { return '<span class="perm-chip">' + CG.esc(p) + '</span>'; }).join('');
        } },
        { label: '限流', cls: 'num', render: function (r) { return '<span class="mono">' + CG.esc(r.rate) + '</span>'; } },
        { label: '累计调用', cls: 'num', render: function (r) { return '<span class="mono">' + CG.fmtInt(r.calls) + '</span>'; } },
        { label: '状态', render: function (r) {
          return r.status === 'idle' ? CG.pill('idle', '已停用') : CG.pill('ok', '启用中');
        } },
        { label: '创建时间', render: function (r) { return '<span class="mono small faint">' + CG.esc(r.at) + '</span>'; } }
      ],
      rows: D.apiKeys
    },

    audit: {
      note: '近 2 天 6 条记录',
      cols: [
        { label: '时间', render: function (r) { return '<span class="mono small faint">' + CG.esc(r.at) + '</span>'; } },
        { label: '操作人', key: 'user' },
        { label: '动作', render: function (r) { return '<span class="cell-name">' + CG.esc(r.action) + '</span>'; } },
        { label: '模块', render: function (r) { return '<span class="tag">' + CG.esc(r.module) + '</span>'; } },
        { label: '对象', render: function (r) { return '<span class="mono small">' + CG.esc(r.target) + '</span>'; } },
        { label: '来源 IP', render: function (r) { return '<span class="mono small faint">' + CG.esc(r.ip) + '</span>'; } }
      ],
      rows: D.audit
    },

    alerts: {
      note: '4 条规则，1 条触发中',
      cols: [
        { label: '规则名称', render: function (r) { return '<span class="cell-name">' + CG.esc(r.name) + '</span>'; } },
        { label: '监控指标', key: 'metric' },
        { label: '条件', render: function (r) {
          return '<span class="mono">' + CG.esc(r.op) + ' ' + CG.esc(r.threshold) + '</span>';
        } },
        { label: '持续时间', render: function (r) { return '<span class="mono small">' + CG.esc(r.duration) + '</span>'; } },
        { label: '状态', render: function (r) {
          return r.status === 'warn' ? CG.pill('warn', '触发中') : CG.pill('ok', '正常');
        } },
        { label: '操作', cls: 'col-actions', render: function () {
          return '<span class="row-actions">'
            + '<button class="link-action" type="button" data-toast="已打开规则编辑">编辑</button>'
            + '</span>';
        } }
      ],
      rows: D.alertRules
    }
  };

  var panel = document.getElementById('sysPanel');
  var countEl = document.getElementById('sysCount');
  var searchEl = document.getElementById('sysSearch');
  var current = 'users';

  function render(tab) {
    current = tab;
    var cfg = PAGES[tab];
    panel.innerHTML = CG.tableHTML(cfg.cols, cfg.rows)
      + '<div class="empty empty-hint" hidden>没有匹配的记录。</div>';
    countEl.textContent = cfg.note;
    searchEl.value = '';
    searchEl.placeholder = '在「' + tab + '」中搜索…';
  }

  render('users');

  CG.bindTabs('sysTabs', render);

  /* 搜索：每个标签页重绑一次 */
  var searchBound = false;
  function bindSearchCurrent() {
    var rows = Array.prototype.slice.call(panel.querySelectorAll('tbody tr'));
    rows.forEach(function (tr) { tr.dataset.search = tr.textContent.toLowerCase(); });
  }

  searchEl.addEventListener('input', function () {
    var q = searchEl.value.trim().toLowerCase();
    var rows = panel.querySelectorAll('tbody tr');
    var shown = 0;
    Array.prototype.forEach.call(rows, function (tr) {
      var hit = !q || (tr.dataset.search || '').indexOf(q) !== -1;
      tr.hidden = !hit;
      if (hit) shown++;
    });
    var hint = panel.querySelector('.empty-hint');
    if (hint) hint.hidden = shown !== 0;
    countEl.textContent = q ? '筛选出 ' + shown + ' 条' : PAGES[current].note;
  });

  /* 每次切换后刷新搜索索引 */
  var observerTarget = panel;
  var mo = new MutationObserver(function () { bindSearchCurrent(); });
  mo.observe(observerTarget, { childList: true });
  bindSearchCurrent();
})();
