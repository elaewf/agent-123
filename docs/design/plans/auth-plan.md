# 认证模块实施计划（auth-plan）

> **给执行者：** 本计划要求逐任务实施，每一步用 `- [ ]` 复选框跟踪。
> **本阶段约束：只产出设计文档，不编写任何业务代码。**

**Goal:** 按 `PROJECT_SPEC_V2.md` §三 将**认证（登录）**链路定稿：验证码 → 密码 → JWT 的现有实现保持不变，补齐 PRD 的两条验收基线（AC-A1 失败场景返回业务错误码、AC-A2 token 过期/未登录 401 且前端跳转 `/login`），并落一个登录页静态原型。

**Architecture:** 前后端分离。后端 `src/modules/auth`（登录）+ `src/modules/captcha`（验证码）+ `src/core/deps.py:get_current_user`（接口鉴权）；前端 `app/src/pages/Login.tsx` + `services/auth.ts` + `services/api/auth.ts` + `components/AuthGuard.tsx` + `services/api/client.ts`（token 注入 / 401 处理）。

**Tech Stack:** Python 3.13 / FastAPI / SQLAlchemy async / Pydantic v2 / PyJWT (HS256) / bcrypt / fakeredis（验证码）；前端 React 19 + TS + Vite + Shadcn UI；静态原型 HTML + CSS + JavaScript。

**Spec:** `docs/prd/PROJECT_SPEC_V2.md` §2.2 UC-1、§三（R1 认证定稿）

---

## 0. 现状基线（读代码后确认）

| 环节 | 现状 | 来源 |
|------|------|------|
| 获取验证码 | `GET /api/v1/captcha` → 4 位随机码 + UUID key，存 Redis `captcha:{uuid}`，TTL 5 分钟，返回 base64 图片 | `src/modules/captcha/service.py` |
| 校验验证码 | `POST /api/v1/captcha` 或登录内调用 `verify_captcha`：不存在/过期 → `code=10001`；不匹配 → `code=10002`；成功即删 key（一次失效） | `captcha/service.py:verify_captcha` |
| 登录 | `POST /api/v1/auth/login`：验证码 → 用户不存在(`10002`) → 禁用(`10004`) → 密码错误(`10003`) → 更新 `last_login` → 签发 JWT（HS256，30 分钟，`sub`=user.id） | `src/modules/auth/service.py`、`utils/jwt_utils.py` |
| 接口鉴权 | `get_current_user`：解析 `Authorization: Bearer` → `verify_jwt` → `db.get(User, user_id)`；失败/不存在/禁用 → `BizException(code=401)`（**HTTP 200** + body code=401）；无 Authorization 头 → `OAuth2PasswordBearer` 抛 HTTP 401 | `src/core/deps.py:16-35` |
| 前端登录页 | 用户名/密码/验证码 + 图片刷新 + 错误提示 + 登录中禁用态；失败后自动 `loadCaptcha()` 刷新验证码 | `app/src/pages/Login.tsx` |
| 前端路由守卫 | `AuthGuard`：`authService.isLoggedIn()`（localStorage 有 token）否则跳 `/login` | `app/src/components/AuthGuard.tsx` |
| 前端 401 处理 | `apiClient.handleResponse` 仅对 **HTTP status 401** 清 token 并跳 `/login`；业务码非 200 只抛 `Error(message)` | `app/src/services/api/client.ts:25-38` |

**发现的关键缺口（AC-A2）**：后端业务错误 `code=401` 走 `BizException` 返回 **HTTP 200**，前端 `client.ts` 的 `res.status === 401` 分支不会命中 → **token 过期时前端不会跳转 `/login`**。本计划 Task 2 补上「业务码 401 → 清 token + 跳 `/login`」。

---

## 1. Global Constraints（全局约束）

- 认证成功响应 `TokenResponse {access_token, token_type:"bearer"}`；JWT `sub` 必须为字符串（当前实现如此）。
- 错误码沿用现状：`10001` 验证码不存在或已过期；`10002` 验证码错误 / 用户不存在；`10003` 密码错误；`10004` 用户已被禁用；`401` 未登录或 token 已过期。
- 登录接口与验证码接口**保持匿名**（不挂 `get_current_user` / `require_permission`）。
- 验证码一次性：校验通过后删除 Redis key；有效期 5 分钟（`CAPTCHA_EXPIRE = 300`）。
- JWT：HS256，30 分钟过期（`jwt_utils.encode_jwt`），前端存 `localStorage` 的 `access_token`。
- 不做 refresh token（PRD §1.3 非目标）。
- 前端 401：清 token + 跳 `/login`；未登录访问受保护路由由 `AuthGuard` 跳转。
- 本阶段只写文档，不写业务代码；提交消息由用户指定。

---

## 2. Review Focus（最容易咬人的点）

1. **业务码 401 ≠ HTTP 401**（见上）：后端 `BizException(401)` 是 HTTP 200，前端必须判 `json.code === 401`。→ Task 2。
2. **验证码错误时不删除 key**：`verify_captcha` 在「验证码错误」分支 raise 前没有 `delete`，同一 key 可被重复尝试（直到过期）——是否符合预期需评审确认（安全基线：错误即作废更好）。→ 见 Task 1 说明。
3. **`10002` 复用**：验证码错误与用户不存在同码——前端只能显示后端 message；若需区分需新增错误码（本期不改，PRD 未要求）。
4. **无 Authorization 头**：`OAuth2PasswordBearer` 抛的是 FastAPI 默认 HTTP 401（body 为 `{"detail": ...}`），与 `BizException` 的 HTTP 200 不同——前端按 status 401 处理已覆盖。
5. **已禁用用户持旧 token**：`get_current_user` 会再查库并检查 `is_active` → 返回 `code=401`；依赖 Task 2 的跳转才能生效。

---

## 3. 架构设计

### 3.1 登录时序

```mermaid
sequenceDiagram
    participant U as 浏览器 (Login.tsx)
    participant C as API /captcha
    participant A as API /auth/login
    participant S as AuthService
    participant R as Redis (fakeredis)
    participant DB as Database
    U->>C: GET /api/v1/captcha
    C->>R: SET captcha:{uuid}=code EX 300
    C-->>U: {key, image(base64)}
    U->>A: POST /api/v1/auth/login {username,password,captcha_key,captcha_code}
    A->>S: login(LoginRequest)
    S->>R: GET captcha:{key}（不存在/过期→10001；不等→10002；成功 DEL）
    S->>DB: UserRepository.get_by_username
    S->>S: 禁用→10004；bcrypt 校验失败→10003
    S->>DB: 更新 last_login
    S->>S: encode_jwt({sub, username, email}) 30min HS256
    S-->>A: TokenResponse
    A-->>U: {code:200, data:{access_token, token_type:"bearer"}}
    U->>U: tokenStorage.set(token) → navigate('/')
```

### 3.2 接口鉴权（受保护接口）

```mermaid
sequenceDiagram
    participant B as 浏览器 (apiClient)
    participant D as get_current_user
    participant DB as Database
    B->>D: 任意受保护请求 + Authorization: Bearer <token>
    alt 无 Authorization 头
        D-->>B: HTTP 401 (OAuth2PasswordBearer 默认)
    else token 非法/过期
        D-->>B: HTTP 200 {code:401, message:"未登录或 token 已过期"}    ← BizException
    else 用户不存在/禁用
        D-->>B: HTTP 200 {code:401, ...}
    else 合法
        D-->>B: User（roles selectin → permissions selectin）
    end
    B->>B: status==401 或 code==401 → 清 token 跳 /login（Task 2 补 code 分支）
```

### 3.3 认证相关接口清单（现状）

| 接口 | 方法 | 认证 | 成功响应 | 失败业务码 |
|------|------|------|----------|-----------|
| `/api/v1/captcha` | GET | 匿名 | `{key, image}` | — |
| `/api/v1/captcha` | POST | 匿名 | `true` | 10001 / 10002 |
| `/api/v1/auth/login` | POST | 匿名 | `{access_token, token_type}` | 10001/10002/10003/10004 |
| 任意受保护接口 | * | Bearer JWT | — | 401（无头为 HTTP 401） |

---

## 4. UI 设计（登录页 + 静态原型）

### 4.1 登录页设计（现状 `app/src/pages/Login.tsx`）

- **布局**：全屏浅色渐变背景（`from-blue-50 via-white to-purple-50`）居中竖排：品牌区（渐变圆角图标 + 「辰光 Agent」标题 + 副标题「企业级智能Agent管理平台」）→ 登录卡片（Card：标题「登录」+ 描述 + 表单）→ 版权行。
- **表单字段**：
  1. 用户名（User 图标前缀，placeholder「请输入用户名」，autocomplete）
  2. 密码（Lock 图标前缀，type=password）
  3. 验证码：输入框 + 验证码图片（点击刷新，`title="点击刷新验证码"`）+ 刷新按钮（RefreshCw，加载时旋转）+ 提示「点击验证码图片可刷新」
- **状态**：提交中（输入禁用、按钮文案「登录中...」）；错误提示条（`bg-red-50 border-red-200`，显示后端 message）；成功 → `navigate('/', {replace:true})`；失败 → 显示错误并自动刷新验证码。
- **校验**：用户名/密码为空 → 「请输入用户名和密码」；验证码为空 → 「请输入验证码」。
- **Mock 模式**：验证码本地生成 4 位并直接显示（划线样式），登录不校验后端。

### 4.2 静态原型页设计（HTML + CSS + JavaScript）

- **原型文件**：`docs/ui/v10_login.html`（延续 `docs/ui/v1..v9` 命名，本页为登录页，编号在业务页之前）。
- **风格**：与 `docs/ui/v9_system.html` 同一套 CSS 变量（`--accent:#2563EB`、`--border:#E2E8F0`、`--danger:#EF4444`、`--radius-lg:8px`），单文件纯静态。
- **结构**：
  ```
  body(渐变背景) → .login-wrap (居中 400px)
      ├─ .brand  (Logo 方块 + 标题「辰光 Agent」+ 副标题)
      ├─ .login-card
      │    ├─ h2 登录  +  p.subtitle 使用您的账户登录平台
      │    ├─ label+input 用户名
      │    ├─ label+input 密码
      │    ├─ 验证码行：input + .captcha-box（SVG/文字模拟）+ 刷新按钮
      │    ├─ .error-box（默认隐藏；JS 注入文案）
      │    └─ button.btn-primary.w-full 登录
      └─ footer © 2025 辰光 Agent. All rights reserved.
  ```
- **交互（JS）**：
  - 点击验证码/刷新按钮 → 重新生成 4 位随机码（纯前端演示）。
  - 提交：空值 → 错误条对应文案；验证码不匹配 → 「验证码错误」并刷新；否则按钮禁用 + 文案「登录中...」→ 1 秒后 `.error-box` 显示「登录成功（原型演示）」。
- **目视验收**：与 React 登录页布局一致；错误条样式与 `badge danger-bg` 主色系一致；移动端不在范围内（仅 PC，最小宽度 1024px 正常显示）。

---

## 5. 数据库设计

### 5.1 概念模型（类图）

```mermaid
classDiagram
    class User {
        +int id
        +str username
        +str email
        +str hashed_password
        +bool is_active
        +bool is_superuser
        +datetime last_login
    }
    class Role {
        +int id
        +str code
        +str name
    }
    class Captcha {
        <<Redis 临时对象, TTL 300s>>
        +str key "captcha:{uuid}"
        +str code "4位字符"
    }
    User "1" -- "*" Role : 拥有 (user_roles)
    User ..> Captcha : 登录时校验（非持久化）
```

- 认证涉及的持久化实体仅 `users`（与 `roles` 关联）；验证码不落库，存 Redis（TTL 5 分钟），登录校验即删。
- 认证字段：`username`（唯一，登录标识）、`hashed_password`（bcrypt）、`is_active`（禁用即拒登）、`last_login`（每次成功登录更新）。

### 5.2 物理模型（ER 模型）

```mermaid
erDiagram
    USERS ||--o{ USER_ROLES : has
    ROLES ||--o{ USER_ROLES : has

    USERS {
        bigint id PK "自增"
        string username UK "varchar(50) 索引"
        string email UK "varchar(100) 索引"
        string hashed_password "varchar(255) bcrypt"
        boolean is_active "默认 true"
        boolean is_superuser "默认 false"
        datetime last_login "可空; 登录成功更新"
        datetime created_at
        datetime updated_at
    }
    ROLES {
        bigint id PK
        string code UK "varchar(100)"
        string name "varchar(100)"
        string description "varchar(200) 可空"
        datetime created_at
        datetime updated_at
    }
    USER_ROLES {
        bigint user_id PK,FK "users.id CASCADE"
        bigint role_id PK,FK "roles.id CASCADE"
    }
```

**Redis 键设计**：`captcha:{uuid}` → 4 位验证码（大小写不敏感比较），TTL 300 秒，校验成功即 `DEL`；键前缀常量 `CaptchaService.CAPTCHA_KEY_PREFIX`。无 DDL 变更、无 Alembic 迁移。

---

## 6. 任务分解

### Task 1: 认证后端验收测试（AC-A1）

**Files:**
- Create: `test/test_auth_login.py`
- （不改业务代码；若评审要求「验证码错误即作废」再改 `captcha/service.py`）

**Interfaces:**
- Consumes: `AuthService.login(LoginRequest) -> TokenResponse`、`CaptchaService.verify_captcha`、`BizException(code, message)`

**测试清单（AC-A1：失败场景返回业务错误码而非 500）**

| 用例 | 输入 | 期望 |
|------|------|------|
| 验证码不存在/过期 | 任意不存在的 `captcha_key` | `BizException.code == 10001` |
| 验证码错误 | 正确 key + 错误 code | `BizException.code == 10002` |
| 用户不存在 | 正确验证码 + 不存在的 username | `BizException.code == 10002` |
| 密码错误 | 正确验证码 + 错误密码 | `BizException.code == 10003` |
| 用户被禁用 | `is_active=False` 的正确账号 | `BizException.code == 10004` |
| 登录成功 | 正确验证码+账号+密码 | 返回 `access_token`，`last_login` 更新 |
| 验证码一次性 | 同一 key 连续用两次 | 第二次 `10001` |

- [x] Step 1: 用例清单定稿（上表）
- [ ] Step 2: 写测试（pytest-asyncio + 内存/临时 SQLite + fakeredis）
- [ ] Step 3: 运行 `pytest test/test_auth_login.py -v` → PASS（当前实现预期已满足；若失败则按实际缺陷修）
- [ ] Step 4: 提交（commit 由用户指定）

### Task 2: 前端业务码 401 处理（AC-A2）

**Files:**
- Modify: `app/src/services/api/client.ts`

**设计说明：**

```ts
// handleResponse 内，在判断 res.status === 401 之后：
// const json = await res.json();
// if (json.code === 401) { tokenStorage.remove(); window.location.href = '/login'; throw new Error(json.message || '未登录或 token 已过期') }
```

- 保持原有 HTTP 401 分支不变；补业务码 401 分支（后端 `BizException(code=401)` 是 HTTP 200）。
- 登录接口 `services/api/auth.ts` 的 `rawPost` 不走 `ApiClient`——登录失败的 `1000x` 业务码由 Login.tsx catch 显示错误，无需改。

- [x] Step 1: 定位缺口并给出改法（见 §0、§3.2）
- [ ] Step 2: 实现 `client.ts` 业务码 401 分支
- [ ] Step 3: `cd app && npm run lint && npm run build` 通过
- [ ] Step 4: 手工验证：token 置过期 → 任意接口 → 跳回 `/login`
- [ ] Step 5: 提交（commit 由用户指定）

### Task 3: 登录页静态原型 `docs/ui/v10_login.html`

- [x] Step 1: 页面布局/交互/状态设计（见 §4.2）
- [ ] Step 2: 产出 `docs/ui/v10_login.html`（HTML+CSS+JS，对齐 v9 的 CSS 变量）
- [ ] Step 3: 浏览器打开目视核对（默认态 / 错误态 / 登录中态）
- [ ] Step 4: 提交（commit 由用户指定）

### Task 4: 验收（PRD §三）

| 编号 | 场景 | 期望 |
|------|------|------|
| AC-A1 | 错误密码 / 过期验证码 / 禁用账号登录 | 业务错误码（10003/10001/10004），非 500 |
| AC-A2 | token 过期后任意受保护接口 | 返回 `code=401`，前端清 token 并跳 `/login` |

- [ ] Step 1: 逐条验收并记录
- [ ] Step 2: 全部通过后收尾

---

## 7. 风险登记

| 风险 | 说明 | 缓解 |
|------|------|------|
| 业务码/HTTP 状态混用 | 后端 401 走 HTTP 200，前端易漏判 | Task 2 显式处理 `json.code === 401` |
| 验证码错误可重试 | 错误分支未删 key，5 分钟内可复用同一验证码 key 暴力试 | 评审确认是否改为「校验即删」；本期 PRD 未要求，先按现状 |
| 无 refresh token | 30 分钟需重新登录 | PRD 明确非目标 |
| 测试依赖外部服务 | 登录测试需 DB/Redis | 用临时 SQLite + fakeredis，不依赖 Docker |
| 与 rbac-plan 同改 `client.ts` | 本 Task 2 与 rbac-plan Task 6 都改 `client.ts` 的 `handleResponse` | 实施顺序 auth 先行、rbac 随后合入，避免互相覆盖 |
