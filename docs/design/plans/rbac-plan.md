# RBAC 授权模块实施计划（rbac-plan）

> **给执行者：** 本计划要求逐任务实施，每一步用 `- [ ]` 复选框跟踪。
> **本阶段约束：只产出设计文档，不编写任何业务代码。**

**Goal:** 把 `PROJECT_SPEC_V2.md` 中「权限点级（接口级）授权」落地为可执行方案——每个受保护接口挂 `require_permission("模块:操作")`，超管豁免，前端按权限码显隐菜单与按钮。

**Architecture:** 前后端分离（非单体）。后端 FastAPI + SQLAlchemy 2.0 async + Pydantic v2，采用**权限点（permission point）**模型：`User →(M:N) Role →(M:N) Permission`，接口通过 `Depends(require_permission("code"))` 守卫，权限校验的安全边界在后端；前端仅做显隐（体验层）。

**Tech Stack:** Python 3.13 / FastAPI / SQLAlchemy 异步 / Pydantic v2 / pytest + pytest-asyncio；前端 React 19（PC 端）+ TypeScript + Vite + Shadcn UI；静态原型 HTML + CSS + JavaScript。

**Spec:** `docs/prd/PROJECT_SPEC_V2.md`（第四章「授权模块」为核心来源）

**模块归属：** 后端无独立 `authorization` 目录——守卫放 `src/core/deps.py`，路由挂载分散在 `src/modules/*/api.py`，权限码数据在 `init_data.py`；前端在 `app/src/hooks/`、`app/src/services/`、`app/src/layouts/`、`app/src/pages/`。

**计划书范围说明（需求方要求「以各个模块独立创建计划书」）：** `docs/design/plans/` 下按三个设计维度各建一份模块计划书——`rbac-plan.md`（本文件，RBAC 授权模块的全量计划）、`architecture-plan.md`（架构设计）、`database-plan.md`（数据库设计：类图 + ER 模型）；UI 静态原型的设计见本文件 §4.2 与 `architecture-plan.md §5`。

---

## 0. 现状基线（读代码后确认，计划据此展开）

| 事实 | 来源 | 对计划的影响 |
|------|------|--------------|
| 登录已实现：验证码(Redis) → bcrypt 校验 → JWT(HS256, 30 分钟) | `src/modules/auth/service.py`、`src/utils/jwt_utils.py` | 认证定稿，本期只做**授权** |
| `get_current_user` 已实现：解析 `Authorization: Bearer` 的 `sub` 查 `User`，禁用/过期返回 401 | `src/core/deps.py:16-35` | 授权守卫直接复用它 |
| `User.roles`、`Role.permissions` 均为 `lazy="selectin"` 立即加载 | `src/modules/user/model.py:21`、`role/model.py:20` | 守卫内遍历权限码无额外 SQL |
| `user_roles` / `role_permissions` 复合主键关联表，FK `ondelete="CASCADE"` | `src/modules/role/model.py:7-34` | 无表结构变更，**不需要 Alembic 迁移** |
| 现有 12 条权限码含通配写法 `agent:*` `model:*` 等（`init_data.py:31-44` 实测 7 条具体码 + 5 条通配码；PRD §4.1 原文写 13 条，以代码实测为准） | `init_data.py:31-44 PERM_DEFS` | 需废弃通配码，改为具体 `模块:操作` 码 |
| 业务模块路由基本未挂登录/权限依赖（已挂 `get_current_user` 的仅两处：`user/api.py` 的 `/me`、`knowledge/api.py` 的 `upload_document`） | 各 `modules/*/api.py` | 本期需逐路由补齐鉴权 |
| `users/me` 返回 `UserRead`（id/username/email/is_active，无 roles/permissions） | `src/modules/user/api.py:46-51`、`schema.py:14` | 需扩展为 `UserMeRead` |
| `BaseModel` 自带 `id` BIGINT(sqllite 变体 INT) 自增 PK、`created_at`、`updated_at` | `src/core/base_model.py` | 物理模型公共列 |

---

## 1. Global Constraints（全局约束，来自 spec）

- 权限码格式：`模块:操作`（如 `agent:create`），**禁止**使用 `*` 通配码（PRD §4.1）。
- 权限码定义**唯一数据源**：`init_data.py` 的 `PERM_DEFS`；PRD §4.1 表格为设计基准。
- 超级管理员（`is_superuser=True`）**跳过**全部权限码校验（PRD §1.3、§4.2）。
- 无权限统一抛 `BizException(code=40301, message="无操作权限")`，HTTP 200 返回 `{"code":40301,...}`（PRD §4.2、§6）。
- `auth/login`、`captcha` 保持匿名；`users/me` 仅需登录（不挂权限码）；health 匿名（PRD §4.2）。
- 不做行级/数据级权限；不做 refresh token；权限变更在**下次登录后生效**（前端不推送，PRD §1.3、§4.4）。
- 前端「隐藏按钮/菜单」只是体验层，**后端必须强校验**（安全边界在后端，PRD §1.3 反目标）。
- 后端风格：PEP 8/PEP 257、类型提示（Pydantic v2、SQLAlchemy 2.0 类型化）、`Depends` 注入、`BizException`。
- 提交为单行中文摘要；分支命名 `Feat_xxx`。
- **本阶段不写业务代码**，只产出设计文档。

---

## 2. Review Focus（spec 隐含、最容易咬人的点）

按「最可能先出问题」排序，每条都在任务中有对应测试/步骤：

1. **越权直达**：无权限用户在 UI 被隐藏按钮，但直接调 API 必须被拒（AC-R5）→ Task 3 集成测试。
2. **多角色权限并集**：一个用户挂多个角色时权限码取**并集**，任一角色含目标码即放行 → Task 1 单测。
3. **禁用账号**：`is_active=False` 用户即使持码也被 `get_current_user` 401 挡住（旧 token 不可用）→ Task 3 测试。
4. **超管误锁**：`is_superuser=True` 但角色未绑任何权限码时仍需放行 → Task 1 单测。
5. **`users/me` 聚合**：无角色用户返回 `permissions=[]`；多角色重复码去重；超管返回全量码 → Task 2 测试。

---

## 3. 架构设计

### 3.1 总体架构（前后端分离）

```
浏览器 PC (React 19 + TS + Vite)
   │  Authorization: Bearer <JWT>   （全部 /api/v1 受保护接口）
   ▼
FastAPI 应用 (src/main.py, 前缀 /api/v1)
   ├─ 中间件：LoggingMiddleware、CORSMiddleware
   ├─ 异常处理器：BizException → HTTP 200 + {code, message, data}
   └─ 路由层 modules/*/api.py
          │  Depends(require_permission("agent:create"))     ← 本次新增（横切面）
          │     ├─ Depends(get_current_user) → 校验 JWT → 加载 User（roles selectin → permissions selectin）
          │     └─ 判定：is_superuser 放行；否则 权限码 ∈ 角色权限码并集 ；否则 40301
          ▼
       Service → Repository → ORM Model → DB (SQLite 本地 / MySQL 可选)
```

**分层职责（授权相关）**

| 层 | 文件 | 职责 |
|----|------|------|
| 依赖层（横切） | `src/core/deps.py` | `get_current_user`（已有）、`require_permission(code)`（新增） |
| 异常常量 | `src/core/exceptions.py` | `ERR_PERMISSION_DENIED = 40301` |
| 路由层 | `src/modules/*/api.py` | 每个路由声明所需权限码（`dependencies=[Depends(...)]`） |
| 业务层 | `src/modules/*/service.py` | 不做权限判断（职责单一） |
| 数据层 | `src/modules/{user,role,permission}/model.py` | 权限数据模型（无表结构变更） |
| 数据初始化 | `init_data.py` | `PERM_DEFS` 权限码字典 + 角色绑定（幂等） |
| 用户信息接口 | `src/modules/user/api.py` + `schema.py` | `/users/me` 返回 `UserMeRead`（含 roles/permissions） |
| 前端权限层 | `app/src/hooks/usePermissions.ts` | `hasPerm` / `hasAnyPerm` |
| 前端显隐 | `app/src/layouts/DashboardLayout.tsx`、各页面 | 菜单/按钮条件渲染 |
| 前端拦截 | `app/src/services/api/client.ts` | 业务码 40301 → 提示「无权限执行该操作」 |

### 3.2 授权判定流程（时序）

```mermaid
sequenceDiagram
    participant B as 浏览器 (React)
    participant A as FastAPI 路由
    participant D as require_permission(code)
    participant G as get_current_user
    participant DB as Database
    B->>A: POST /api/v1/agents (Bearer JWT)
    A->>D: 依赖执行
    D->>G: 校验 token
    G->>DB: db.get(User, user_id)（roles→permissions selectin）
    G-->>D: User（禁用/不存在 → 401）
    alt user.is_superuser
        D-->>A: 放行
    else 权限码 ∈ {p.code | r in user.roles, p in r.permissions}
        D-->>A: 放行
    else
        D-->>A: raise BizException(40301, "无操作权限")
    end
    A-->>B: 200 {code:200,...} 或 200 {code:40301,...}
```

### 3.3 关键接口（实施签名）

> 设计示意（照录 PRD §4.2，实施以测试驱动为准，非本阶段交付代码）：

```python
# src/core/deps.py
def require_permission(code: str) -> Callable[..., Awaitable[User]]:
    """用法：@router.post("", dependencies=[Depends(require_permission("agent:create"))])"""
    async def checker(
        user: User = Depends(get_current_user),
        db: AsyncSession = Depends(get_db),
    ) -> User:
        if user.is_superuser:
            return user
        codes = {p.code for r in user.roles for p in r.permissions}
        if code not in codes:
            raise BizException(code=40301, message="无操作权限")
        return user
    return checker
```

- 守卫挂在路由 `dependencies`（或路由函数参数 `Depends`），**不改** service/repo 签名。
- 登录态失败由 `get_current_user` 抛 401（`BizException(code=401)`）。
- 错误码常量放 `src/core/exceptions.py`：`ERR_PERMISSION_DENIED = 40301`。

### 3.4 前端架构

- `app/src/hooks/usePermissions.ts`：`usePermissions()` 返回 `{ hasPerm(code), hasAnyPerm(codes[]) }`；在 `DashboardLayout` 挂载时调用 `GET /users/me` 拉取一次（不实时推送）。
- 超管（`is_superuser=true`）→ `hasPerm` 恒 `true`。
- `USE_MOCK=true` 时：mock 实现返回**全量权限码**，保证 mock 演示可操作。
- `apiClient.handleResponse`：业务码 `40301` → 提示「无权限执行该操作」（当前项目无 toast 库，**规划**用轻量页面级提示或 `alert`，实施时统一）。

---

## 4. UI 设计（页面设计 + 静态原型）

### 4.1 涉及页面（均为已有页面的**权限态**改造，不新增路由）

| 页面 | 改造内容 | 权限码 |
|------|----------|--------|
| 侧边栏（DashboardLayout） | 菜单项按权限显隐；系统管理组需任一权限 | `agent:list` `model:list` `prompt:list` `knowledge:list` `tool:list`；系统组：`user:list \| role:list \| permission:list` |
| 系统管理-用户管理 | 「添加用户」/「分配角色」/「删除」按钮 | `user:create` / `user:assign` / `user:delete` |
| 系统管理-角色管理 | 「创建角色」「编辑」「分配权限」「删除」 | `role:create` / `role:update` / `role:assign` / `role:delete` |
| 系统管理-权限管理 | 「创建权限」/「编辑」/「删除」 | `permission:manage` |
| Agent 列表 | 「新建Agent」「启停」「编辑」「删除」 | `agent:create` / `agent:control` / `agent:update` / `agent:delete` |
| 模型列表 / 供应商管理 | 「添加模型」「供应商管理」「编辑」「删除」「测试」 | `model:manage`（读为 `model:list`） |
| Prompt 列表 | 「创建Prompt」「发布」「编辑」「版本」「删除」 | `prompt:manage` |
| 知识库列表 | 「创建知识库」「配置」「删除」 | `knowledge:manage` |
| 工具列表 | 「创建工具」「启停」「编辑」「删除」 | `tool:manage` |
| 任意页面 | 收到 40301 → 顶部提示条「无权限执行该操作」 | — |

> 无权限时**不渲染**按钮（不做置灰）。`对话日志`、`数据统计`、系统管理的 api-keys/audit/alerts/settings 等**本期未定义权限码**，保持现状（登录可见）。

### 4.2 静态原型页设计（HTML + CSS + JavaScript）

- **原型文件**：`docs/ui/v11_rbac_authz.html`（延续 `docs/ui/v1..v9` 命名）。
- **风格**：复用 `docs/ui/v9_system.html` 的 CSS 变量体系（`--sidebar-dark:#0F172A`、`--accent:#2563EB`、`.sidebar`/`.sidebar-nav`/`.card`/`.btn-primary`/`.badge` 等），纯静态单文件，无构建依赖。
- **页面结构**：顶部切换条（两个视图并列/切换）：
  1. **管理员视图**：侧边栏 8 个菜单全可见；用户管理页展示「添加用户」「分配角色」「删除」。
  2. **运营人员视图**（operator）：侧边栏仅「工作台」「系统管理-用户管理/角色管理/权限管理」；页面上无「添加用户」按钮；点击被隐藏按钮对应的操作入口（模拟）→ 顶部出现 40301 提示条「无权限执行该操作」。
- **交互（JS）**：切换视图按钮 → 按 mock 权限集合 `data-perm` 属性动态 `hidden` 菜单/按钮 → 展示「有权限 / 无权限」对照文本。
- **验收目视点**：管理员与 operator 的菜单差异、按钮差异、40301 提示条样式与其他原型一致。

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
        +datetime created_at
        +datetime updated_at
        +permission_codes() set[str]
    }
    class Role {
        +int id
        +str code
        +str name
        +str description
        +datetime created_at
        +datetime updated_at
    }
    class Permission {
        +int id
        +str code
        +str name
        +str description
        +datetime created_at
        +datetime updated_at
    }
    User "1" -- "*" Role : 拥有 (user_roles)
    Role "1" -- "*" Permission : 拥有 (role_permissions)
```

- 约束：用户-角色 M:N；角色-权限 M:N；权限码全局唯一；角色编码全局唯一；用户名/邮箱唯一。
- `permission_codes()` 语义：遍历 `roles[*].permissions[*].code` 去重；`is_superuser` 返回全量。

### 5.2 物理模型（ER 模型）

```mermaid
erDiagram
    USERS ||--o{ USER_ROLES : has
    ROLES ||--o{ USER_ROLES : has
    ROLES ||--o{ ROLE_PERMISSIONS : has
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : has

    USERS {
        bigint id PK "自增主键"
        varchar(50) username UK "用户名"
        varchar(100) email UK "邮箱"
        varchar(255) hashed_password "bcrypt 哈希"
        boolean is_active "是否启用 默认 true"
        boolean is_superuser "是否超管 默认 false"
        datetime last_login "最后登录时间 可空"
        datetime created_at "创建时间"
        datetime updated_at "更新时间"
    }
    ROLES {
        bigint id PK
        varchar(100) code UK "角色编码 admin/operator"
        varchar(100) name "角色名称"
        varchar(200) description "描述 可空"
        datetime created_at
        datetime updated_at
    }
    PERMISSIONS {
        bigint id PK
        varchar(100) code UK "权限码 模块:操作"
        varchar(100) name "权限名称"
        varchar(200) description "描述 可空"
        datetime created_at
        datetime updated_at
    }
    USER_ROLES {
        bigint user_id PK,FK "→ users.id ON DELETE CASCADE"
        bigint role_id PK,FK "→ roles.id ON DELETE CASCADE"
    }
    ROLE_PERMISSIONS {
        bigint role_id PK,FK "→ roles.id ON DELETE CASCADE"
        bigint permission_id PK,FK "→ permissions.id ON DELETE CASCADE"
    }
```

**索引与约束**：`users.username`（unique, index）、`users.email`（unique, index）、`roles.code`（unique）、`permissions.code`（unique）；`user_roles`(user_id, role_id) 复合 PK；`role_permissions`(role_id, permission_id) 复合 PK。类型说明：`id` 为 `BigInteger().with_variant(Integer, "sqlite")`，本地 SQLite 自动降级为 INTEGER 以支持自增（见 `src/core/base_model.py`）。

### 5.3 本次数据变更（无 DDL）

| 变更 | 说明 |
|------|------|
| `permissions` 行数据 | `init_data.py` 的 `PERM_DEFS` 替换为 8 模块 **26 条**权限码（见下表），删除通配码 `agent:*`、`model:*`、`prompt:*`、`knowledge:*`、`tool:*` |
| `role_permissions` 行数据 | `admin` 角色绑定**全量 26 条**；`operator` 保持 `user:list`、`role:list`、`permission:list` |
| DDL | **无表结构变更**，不需要 Alembic 迁移 |
| 幂等 | 按 `code` 跳过已存在；历史通配码从 `role_permissions` 解除后删除（`init_data.py` 幂等脚本处理） |

**权限码字典（26 条，设计基准）**

| 模块 | 权限码（数量） |
|------|----------------|
| agent | `agent:list` `agent:create` `agent:update` `agent:delete` `agent:control` `agent:version`（6） |
| model | `model:list` `model:manage`（2） |
| prompt | `prompt:list` `prompt:manage`（2） |
| knowledge | `knowledge:list` `knowledge:manage`（2） |
| tool | `tool:list` `tool:manage`（2） |
| user | `user:list` `user:create` `user:update` `user:delete` `user:assign`（5） |
| role | `role:list` `role:create` `role:update` `role:delete` `role:assign`（5） |
| permission | `permission:list` `permission:manage`（2） |

---

## 6. 任务分解

> 任务按 TDD 组织。当前为**文档-only**阶段：`[x]` 表示本次文档阶段已完成的设计条目，`[ ]` 留待实施阶段。

### Task 1: `require_permission` 依赖工厂

**Files:**
- Modify: `src/core/deps.py`、`src/core/exceptions.py`
- Test: `test/test_require_permission.py`

**Interfaces:**
- Produces: `require_permission(code: str) -> Callable`，用法 `dependencies=[Depends(require_permission("agent:create"))]`
- Produces: `ERR_PERMISSION_DENIED = 40301`（`src/core/exceptions.py`）

- [x] Step 1: 守卫函数签名与判定逻辑定稿（见 §3.3）
- [ ] Step 2: 写失败测试：超管放行 / 有码放行 / 无码 40301 / 未登录 401 / 多角色并集
- [ ] Step 3: 实现 `require_permission`
- [ ] Step 4: 运行 `pytest test/test_require_permission.py -v` → PASS
- [ ] Step 5: 提交（commit 消息由用户指定）

### Task 2: `users/me` 扩展 roles + permissions

**Files:**
- Modify: `src/modules/user/schema.py`、`src/modules/user/api.py`
- Test: `test/test_user_authz.py`

**Interfaces:**
- Produces: `UserMeRead`：`id, username, email, is_active, is_superuser, roles: list[RoleRead], permissions: list[str]`

**设计说明（示意，照录 PRD §4.4，非本阶段交付代码）：**

```python
class UserMeRead(BaseModel):
    id: int
    username: str
    email: str
    is_active: bool
    is_superuser: bool
    roles: list[RoleRead] = []
    permissions: list[str] = []
    model_config = {"from_attributes": True}
```

- `permissions` = 角色权限码并集去重排序；`is_superuser=True` 返回全量权限码。
- 响应 JSON 见 PRD §4.4 样例（`is_superuser`、`roles[]`、`permissions[]`）。

- [x] Step 1: `UserMeRead` 字段与聚合规则定稿（见 §5.1、PRD §4.4）
- [ ] Step 2: 写失败测试（去重、无角色 `[]`、超管全量）
- [ ] Step 3: 实现 `/me` 聚合
- [ ] Step 4: 运行 `pytest test/test_user_authz.py -v` → PASS
- [ ] Step 5: 提交（commit 由用户指定）

### Task 3: 各模块路由挂权限码（PRD §4.3 全量映射）

**Files:**
- Modify: `src/modules/agent/api.py`、`model/api.py`、`provider/api.py`、`prompt/api.py`、`knowledge/api.py`、`tool/api.py`、`user/api.py`、`role/api.py`、`permission/api.py`
- Test: `test/test_agent_authz.py`、`test/test_user_authz.py`

**Interfaces:**
- Consumes: Task 1 的 `require_permission(code)`

**逐路由映射（实施时严格对照）**

| 模块 | 路由 | 权限码 |
|------|------|--------|
| agent | `GET /agents`、`GET /agents/{id}` | `agent:list` |
| agent | `GET /agents/{id}/versions` | `agent:version` |
| agent | `POST /agents` | `agent:create` |
| agent | `PUT /agents/{id}` | `agent:update` |
| agent | `DELETE /agents/{id}` | `agent:delete` |
| agent | `POST /agents/{id}/start` `stop` `publish` `rollback` | `agent:control` |
| model | `GET /models`、`GET /models/{id}` | `model:list` |
| model | `POST/PUT/DELETE /models*` | `model:manage` |
| provider | `GET /providers`、`GET /providers/{id}` | `model:list` |
| provider | `POST/PUT/DELETE /providers*`、`POST /providers/{id}/test` | `model:manage` |

> 口径说明：PRD §4.3 将 provider 读接口与写操作整行归 `model:manage`，本表按 PRD §4.1「读操作统一 `xxx:list`」约定将 provider **读**接口归 `model:list`（更贴合语义，且不改变 26 条字典）；实施时以本表为准。
| prompt | `GET /prompts`、`GET /prompts/{id}`、`GET /prompts/{id}/versions` | `prompt:list` |
| prompt | `POST/PUT/DELETE /prompts*`、`POST /prompts/{id}/publish` `rollback` | `prompt:manage` |
| knowledge | `GET /knowledge-bases`、`GET /{id}`、文档/分段列表 GET、`POST .../retrieval-test` | `knowledge:list` |
| knowledge | `POST/PUT/DELETE /knowledge-bases*`、`POST .../documents`、`DELETE .../documents/{id}`、`POST .../retry`、`PUT/DELETE .../segments/{id}` | `knowledge:manage` |
| tool | `GET /tools`、`GET /tools/{id}` | `tool:list` |
| tool | `POST/PUT/DELETE /tools*`、`POST /tools/{id}/enable` `disable` `test` | `tool:manage` |
| user | `GET /users`、`GET /users/{id}`、`GET /users/search`、`GET /users/{id}/roles` | `user:list` |
| user | `POST /users` | `user:create` |
| user | `PUT /users/{id}` | `user:update` |
| user | `DELETE /users/{id}` | `user:delete` |
| user | `PUT /users/{id}/roles` | `user:assign` |
| user | `GET /users/me` | 仅登录（不挂权限码） |
| role | `GET /roles`、`/roles/search`、`/roles/{id}` | `role:list` |
| role | `POST /roles` | `role:create` |
| role | `PUT /roles/{id}` | `role:update` |
| role | `DELETE /roles/{id}` | `role:delete` |
| role | `PUT /roles/{id}/permissions` | `role:assign` |
| permission | `GET /permissions`、`/permissions/search`、`/permissions/{id}` | `permission:list` |
| permission | `POST/PUT/DELETE /permissions*` | `permission:manage` |

- **匿名保留**：`POST /auth/login`、`GET/POST /captcha`、`GET /health`。
- **已确认（需求方决策，2026-12-17）**：`user/api.py` 当前**没有** `PUT /users/{user_id}` 实现（PRD §4.3 表中列出），落地 `user:update` 时**补充 `PUT /users/{user_id}` 接口**（修改用户信息：nickname/email/启用状态等，不含改密与角色分配），保持权限码字典 26 条不变。

- [x] Step 1: 逐路由核对映射表（本次文档阶段完成，基于各 `modules/*/api.py` 实际路由）
- [ ] Step 2: 写集成测试：operator 调 `POST /agents` → 40301；admin 放行（AC-R1/R2/R3/R5）
- [ ] Step 3: 按表挂载全部权限码
- [ ] Step 4: 运行 `pytest test/test_agent_authz.py test/test_user_authz.py -v` → PASS
- [ ] Step 5: 提交（commit 由用户指定）

### Task 4: 权限码数据（`init_data.py`）与角色重绑

**Files:**
- Modify: `init_data.py`

- [x] Step 1: 26 条权限码字典定稿（见 §5.3）
- [ ] Step 2: 修改 `PERM_DEFS` 与角色绑定（幂等：按 code 跳过已存在，废弃通配码解绑并删除）
- [ ] Step 3: 重跑 `init_data.py` 验证幂等
- [ ] Step 4: 提交（commit 由用户指定）

### Task 5: 前端权限层（Hook + 服务类型）

**Files:**
- Create: `app/src/hooks/usePermissions.ts`
- Modify: `app/src/services/api/system.ts`（`getCurrentUser` 返回类型含 `is_superuser`、`roles`、`permissions`）

- [x] Step 1: Hook 接口与加载时机定稿（见 §3.4）
- [ ] Step 2: 实现 Hook + 类型扩展（mock 模式返回全量码）
- [ ] Step 3: `npm run build`、`npm run lint` 通过
- [ ] Step 4: 提交（commit 由用户指定）

### Task 6: 前端菜单/按钮显隐 + 40301 拦截

**Files:**
- Modify: `app/src/layouts/DashboardLayout.tsx`、`app/src/services/api/client.ts`、各列表页（见 §4.1 表格）

- [x] Step 1: 菜单/按钮权限映射与拦截方式定稿（见 §4.1、§3.4）
- [ ] Step 2: 实现侧边栏菜单显隐（系统管理组：`user:list|role:list|permission:list` 任一）
- [ ] Step 3: 实现各页面按钮条件渲染（无权限不渲染）
- [ ] Step 4: 实现 `40301` 拦截提示「无权限执行该操作」
- [ ] Step 5: `npm run lint && npm run build` 通过
- [ ] Step 6: 提交（commit 由用户指定）

### Task 7: 静态原型页 `docs/ui/v11_rbac_authz.html`

**Files:**
- Create: `docs/ui/v11_rbac_authz.html`

- [x] Step 1: 原型页布局/交互设计定稿（见 §4.2）
- [ ] Step 2: 按 §4.2 产出静态 HTML + CSS + JS 原型
- [ ] Step 3: 浏览器打开目视核对两视图对照
- [ ] Step 4: 提交（commit 由用户指定）

### Task 8: 验收（人工逐条，对应 PRD §4.6）

| 编号 | 场景 | 期望 |
|------|------|------|
| AC-R1 | operator 调 `POST /api/v1/agents` | HTTP 200，body `code=40301`，未产生数据 |
| AC-R2 | admin（is_superuser）调任意接口 | 全部放行 |
| AC-R3 | admin 角色（非超管）调任意接口 | 放行（持全量码） |
| AC-R4 | operator 登录 | 侧边栏不显示 Agent/模型等菜单；可见用户管理但「添加用户」按钮不可见 |
| AC-R5 | 无权限码直接调 API（绕过 UI） | 一律 40301 |
| AC-R6 | `users/me` | 返回 `permissions` 数组，去重且非空（有角色的用户） |

- [ ] Step 1: 逐条跑验收表并记录
- [ ] Step 2: 全部通过后收尾

---

## 7. 依赖顺序与风险

```
Task 1 (守卫) → Task 2 (me) → Task 3 (路由挂码) → Task 4 (权限码数据)
                                        Task 5 (前端Hook) → Task 6 (显隐/拦截) → Task 7 (原型) → Task 8 (验收)
```

- **风险 1：路由挂载遗漏**（66 条手工挂）。缓解：§6 Task 3 全量映射表 + 建议实施阶段加启动自检（遍历 `app.routes`，非匿名路由必须含权限守卫依赖）。
- **风险 2：前端 mock 模式**：mock 登录无后端，权限 Hook 需在 mock 下返回全量码。
- **风险 3：`users/me` 误挂权限码** → 普通用户登录后拉权限死锁（必须只挂 `get_current_user`）。
- **风险 4（已决策）：`PUT /users/{id}` 现有代码缺失** → 需求方已确认**补接口**（实施阶段新增 `PUT /users/{user_id}`，挂 `user:update`），权限码字典保持不变。

---

## 8. 交付物清单（对照 PRD §7）

| 产物 | 位置 | 状态 |
|------|------|------|
| 权限守卫依赖 | `src/core/deps.py` | 设计已定，待实施 |
| 各模块路由挂载 | `src/modules/*/api.py` | 映射表已定，待实施 |
| `users/me` 扩展 | `src/modules/user/` | 设计已定，待实施 |
| 权限码数据 | `init_data.py` | 字典已定，待实施 |
| 前端权限 Hook/服务 | `app/src/` | 设计已定，待实施 |
| 后端测试 | `test/` | 用例已定，待实施 |
| UI 静态原型 | `docs/ui/v11_rbac_authz.html` | 设计已定，待实施 |
