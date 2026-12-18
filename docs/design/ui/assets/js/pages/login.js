/* 登录页：验证码刷新、提交校验、跳转工作台 */
(function () {
  'use strict';

  var CG = window.CG;
  var CHARS = 'ABCDEFGHJKLMNPQRSTUVWXY3456789';
  var captchaBtn = document.getElementById('captchaImage');
  var form = document.getElementById('loginForm');
  var errorBox = document.getElementById('loginError');
  var errorText = document.getElementById('loginErrorText');
  var btn = document.getElementById('loginBtn');

  /* 登录页没有侧栏/顶栏，须显式挂载全局事件（toast、对话框等） */
  CG.bindGlobal();

  function refreshCaptcha() {
    var code = '';
    for (var i = 0; i < 4; i++) code += CHARS[Math.floor(Math.random() * CHARS.length)];
    captchaBtn.textContent = code;
    captchaBtn.dataset.code = code;
  }

  captchaBtn.addEventListener('click', refreshCaptcha);
  refreshCaptcha();

  function fail(code, message) {
    errorText.textContent = message + '（code ' + code + '）';
    errorBox.hidden = false;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    errorBox.hidden = true;

    var username = document.getElementById('username').value.trim();
    var password = document.getElementById('password').value;
    var captcha = document.getElementById('captcha').value.trim();

    if (!username || !password) return fail(400, '账号或密码不能为空');
    if (!captcha) return fail(10001, '验证码不存在或已过期');
    if (captcha.toUpperCase() !== captchaBtn.dataset.code) return fail(10002, '验证码错误');
    if (username !== 'admin' || password !== '123456') return fail(10003, '用户名或密码错误');

    /* 成功：模拟签发 JWT 后进入工作台 */
    btn.disabled = true;
    btn.textContent = '正在登录…';
    CG.toast('登录成功，正在进入工作台', 'ok');
    setTimeout(function () { location.href = 'dashboard.html'; }, 700);
  });
})();
