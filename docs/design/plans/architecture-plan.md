# 系统架构设计计划书（architecture-plan）

> **给执行者：** 本计划要求逐任务实施，每一步用 `- [ ]` 复选框跟踪。
> **本阶段约束：只产出设计文档，不编写任何业务代码。**

**Goal:** 沉淀本项目「前后端分离（非单体）」的架构决策与分层规范，作为 RBAC 授权、智能助手等后续模块的统一架构依据。

**Architecture:** 浏览器端 React 19 SPA ↔ HTTP/JSON ↔ 后端 FastAPI（Python 3.13）+ SQLAlchemy 2.0 async + Pydantic v2；关系库（本地 SQLite，可选 MySQL）+ 内存缓存 fakeredis（接口同 Redis）+ 可选 MinIO 对象存储。

**Tech Stack:** 后端 Python 3.13 / FastAPI / SQLAlchemy 异步 / Pydantic v2 / Alembic / Loguru / PyJWT / bcrypt；前端 React 19 + TypeScript 5.9 + Vite 7 + React Router v7 + Shadcn UI (Radix) + Tailwind v4 + Lucide；文档/原型 HTML+CSS+JavaScript。

**Spec:** `docs/prd/PROJECT_SPEC_V2.md`（§1.2 架构前提：前后端分离）、`docs/PROJECT_SPEC.md`（V1 架构基线）

---

## 0. 已冻结的架构约束（需求方已确认，不可变更）

| 维度 | 约定 |
|------|------|
| 架构形态 | **前后端分离**，不是单体应用 |
| 前端 | React 生态，**PC 端**；**不做**移动端（鸿蒙/Android/iOS）、**不做**微信小程序 |
| 后端 | Python + FastAPI + SQLAlchemy + Pydantic |
| UI 设计 | 用原型设计工具/静态页面设计——**HTML + CSS + JavaScript** 静态原型 |
| 数据库设计 | 概念模型（**类图**）+ 物理模型（**ER 模型**） |

## 1. Global Constraints（全局约束）

- 后端分层：`api.py`(路由) → `service.py`(业务) → `repository.py`(数据) → `model.py`(ORM)；每模块五件套 `model/schema/repository/service/api`；全部路由挂 `/api/v1` 前缀。
- 依赖注入：`Depends`；异常 `BizException(code, message)` → HTTP 200 + `{code, message, data}`；成功码 `200`。
- 分页：`PageParams`（page/page_size/keyword，page_size ≤ 100）→ `PageResult<T>`（items/total/page/page_size）。
- 认证：JWT `Authorization: Bearer <token>`，HS256，30 分钟有效期，`get_current_user` 在 `src/core/deps.py`。
- 前端路径别名 `@/` → `app/src/`；服务层 `USE_MOCK`（仅显式 `'false'` 时为真实后端）切换 mock/api；`apiClient` 自动解析 `data` 字段、注入 token、401 跳 `/login`。
- 前端 TS 严格模式：`strict`、`noUnusedLocals`、`noUnusedParameters`。
- 后端无全局 pytest 配置；异步测试需 `@pytest.mark.asyncio`。
- 数据库本地免 Docker：SQLite 文件 `chenguang.db`（`config.py:DATABASE_URL`）；缓存 fakeredis。
- **本阶段只写文档，不写业务代码。**

## 2. Review Focus（架构隐含、最容易咬人的点）

1. **跨域来源**：`main.py` 的 CORS `allow_origins` 仅 `localhost:3000/5173`；前端换端口/域名即登录失败，需在 `.env` 或配置说明中明确。
2. **前端 API 前缀一致性**：`app/.env.local` 为 `http://localhost:8080/api/v1`，代码默认 `/api`；新增接口时必须沿用 `/api/v1`。
3. **权限守卫必须挂在路由层而非 service**：避免 service 被其他 service 调用时重复校验。
4. **无表结构变更时不得生成 Alembic 迁移**（本次 RBAC 属数据初始化），避免空迁移污染历史。
5. **本地 SQLite 与 MySQL 兼容**：`BaseModel.id` 用 `BigInteger().with_variant(Integer, "sqlite")`，新表必须继承 `BaseModel` 才能兼容 SQLite 自增。

---

## 3. 架构总体设计

### 3.1 系统上下文图

```
┌────────────────────────── 浏览器 (PC, React SPA) ─────────────────────────┐
│  pages/*  ──useEffect──▶ services/<module>.ts (USE_MOCK ? mock : api)      │
│                                │                                            │
│                                ▼                                            │
│                          services/api/client.ts  ── fetch ──▶ HTTP/JSON    │
└────────────────────────────────────────────────────────────────────────────┘
                                     │  /api/v1/**
                                     ▼
┌──────────────────────────── 后端 FastAPI (src/) ──────────────────────────┐
│ main.py: CORS → LoggingMiddleware → 异常处理器 → include_router(/api/v1)   │
│ modules/<m>/api.py ──Depends(get_current_user / require_permission)──▶     │
│       │                                                                    │
│       ▼                                                                    │
│ modules/<m>/service.py ─▶ repository.py ─▶ SQLAlchemy AsyncSession         │
│                                │                                           │
│                    ┌───────────┴───────────┐                               │
│                    ▼                       ▼                               │
│         SQLite (chenguang.db)     fakeredis（验证码）                       │
│         可切换 MySQL             可选 MinIO（知识库文件）                    │
└────────────────────────────────────────────────────────────────────────────┘
```

### 3.2 后端分层（每模块五件套）

| 层 | 文件 | 职责 | 约束 |
|----|------|------|------|
| 路由层 | `api.py` | 接收请求、声明权限（`dependencies`）、封装 `ResponseSchema` | 不写业务逻辑 |
| 业务层 | `service.py` | 业务校验/编排、ORM↔Schema 转换 | 不做鉴权 |
| 数据层 | `repository.py` | 继承 `BaseRepository[T]`，特定查询 | 不返回 Schema |
| ORM | `model.py` | 继承 `BaseModel`（id/created_at/updated_at） | 关系用 `lazy="selectin"` |
| Schema | `schema.py` | Pydantic：XxxCreate/XxxUpdate/XxxRead | `model_config={"from_attributes": True}` |

**横切关注点**：`src/core/deps.py`（`get_current_user`、新增 `require_permission(code)`、`PageParams`）、`src/core/exceptions.py`（`BizException` + 错误码常量）、`src/core/base_schema.py`（`ResponseSchema`/`PageResult`）、`src/core/base_repository.py`、`src/middlewares/logging.py`。

### 3.3 前端分层

| 层 | 路径 | 职责 |
|----|------|------|
| 路由 | `app/src/App.tsx` | `/login` 公开；其余 `<AuthGuard><DashboardLayout/></AuthGuard>` |
| 布局 | `app/src/layouts/DashboardLayout.tsx` | 侧边栏/面包屑/用户菜单/`<Outlet/>`；本次增强按权限显隐菜单 |
| 页面 | `app/src/pages/<module>/` | 列表/详情/创建/版本等；调用 service 单例 |
| 服务 | `app/src/services/<module>.ts` | `USE_MOCK ? mock : api` 切换导出 |
| API | `app/src/services/api/<module>.ts` + `client.ts` | fetch 封装；自动注入 `Authorization`；401→`/login`；业务码非 200 抛错 |
| 权限层（新增） | `app/src/hooks/usePermissions.ts` | `hasPerm` / `hasAnyPerm`（数据来自 `GET /users/me`） |
| UI 组件 | `app/src/components/ui/*` | Shadcn/Radix 组件 |

### 3.4 技术选型与理由

| 关注点 | 选型 | 理由 |
|--------|------|------|
| 异步 Web | FastAPI + Uvicorn | 原生异步、Pydantic 校验、OpenAPI 文档 |
| ORM | SQLAlchemy 2.0 async (`asyncio`) | 类型化 Mapped、`selectin` 立即加载 |
| 校验/配置 | Pydantic v2 + pydantic-settings | 统一 schema 与 `.env` |
| 迁移 | Alembic | 仅在有表结构变更时生成 |
| 认证 | PyJWT + bcrypt | 无状态 JWT、bcrypt 哈希 |
| 缓存 | fakeredis（接口同 redis.asyncio） | 本地零依赖；线上可换 Redis |
| 前端 | React 19 + TS + Vite + React Router v7 | 满足 PC SPA 要求 |
| UI | Shadcn UI + Tailwind v4 + Lucide | 现有组件体系，不新增 UI 库 |
| 状态 | React 上下文 + 自定义 Hooks（不引入全局状态库） | 现状；权限数据规模小 |

### 3.5 部署与运行（环境）

| 任务 | 命令 |
|------|------|
| 一键启动 | `start.bat`（须 **GBK + CRLF**） |
| 后端开发服务器 | `uvicorn src.main:app --port 8080 --reload` |
| 前端开发服务器 | `cd app && npm run dev`（或 `npm.cmd run dev`） |
| 前端构建/检查 | `cd app && npm run build` / `npm run lint` |
| 后端测试 | `pytest` |
| 迁移 | `alembic revision --autogenerate -m "msg"` + `alembic upgrade head` |
| 可选基础设施 | `docker compose -f docker/docker-compose.yaml up -d` |
| 健康检查 | `GET http://localhost:8080/health` |

前后端之间仅通过 **HTTP/JSON + `/api/v1` 前缀 + JWT Bearer** 通信；无服务端模板渲染、无 WebSocket（本期）。

---

## 4. 数据库设计（架构视角）

### 4.1 概念模型（类图）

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
        +str description
    }
    class Permission {
        +int id
        +str code
        +str name
        +str description
    }
    User "1" -- "*" Role : 拥有
    Role "1" -- "*" Permission : 拥有
```

> 其余业务模块（Agent/Model/Prompt/Knowledge/Tool/Session 等）的概念模型与物理模型见 `database-plan.md`。

### 4.2 物理模型（ER 模型）

```mermaid
erDiagram
    USERS ||--o{ USER_ROLES : has
    ROLES ||--o{ USER_ROLES : has
    ROLES ||--o{ ROLE_PERMISSIONS : has
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : has

    USERS {
        bigint id PK
        varchar(50) username UK
        varchar(100) email UK
        varchar(255) hashed_password
        boolean is_active
        boolean is_superuser
        datetime last_login
        datetime created_at
        datetime updated_at
    }
    ROLES {
        bigint id PK
        varchar(100) code UK
        varchar(100) name
        varchar(200) description
        datetime created_at
        datetime updated_at
    }
    PERMISSIONS {
        bigint id PK
        varchar(100) code UK
        varchar(100) name
        varchar(200) description
        datetime created_at
        datetime updated_at
    }
    USER_ROLES {
        bigint user_id PK,FK
        bigint role_id PK,FK
    }
    ROLE_PERMISSIONS {
        bigint role_id PK,FK
        bigint permission_id PK,FK
    }
```

### 4.3 数据边界

- 连接串：`sqlite+aiosqlite:///./chenguang.db`（本地默认）；MySQL 通过 `docker-compose.yaml` 可选。
- 主键：`BaseModel.id` = `BigInteger().with_variant(Integer, "sqlite")`，自增；公共时戳 `created_at`、`updated_at`（`server_default=func.now()` / `onupdate=func.now()`）。
- 初始化幂等：`init_data.py` 按表计数跳过；本次仅数据层变更（`permissions`/`role_permissions`），**无 DDL、无 Alembic 迁移**。

---

## 5. UI 设计（原型工具与页面清单）

- **原型形式**：静态 HTML + CSS + JavaScript（单文件、无构建依赖），存放 `docs/ui/`。
- **现有原型**：`v1_dashboard.html` ~ `v9_system.html`（中文内容，CSS 变量体系 `--sidebar-dark:#0F172A`、`--accent:#2563EB` 等）。
- **本次新增原型**：`v10_login.html`（认证登录页，见 `auth-plan.md` Task 3）与 `v11_rbac_authz.html`（RBAC 授权权限态对照页：管理员视图 vs 运营人员视图，菜单/按钮显隐 + 40301 提示，见 `rbac-plan.md §4.2`）。
- **设计规范**：`docs/design/ui/ChenguangAgentDesign.md`；页面 DSL：`docs/ui/ChenguangAgentPrototype.json`。

**页面与路由清单（现状，供原型对照）**：`/login`；工作台 `/`；Agent `/agents`（create/:id/edit/test/versions/monitor）；模型 `/models`、`/models/providers`；Prompt `/prompts`（create/:id/versions）；知识库 `/knowledge`（create/:id/documents/segments/test）；工具 `/tools`（create/:id）；对话日志 `/conversations`、`/conversations/:id`；数据统计 `/analytics`（costs/evaluation）；系统管理 `/system/{users,roles,permissions,api-keys,audit,alerts,settings}`。

---

## 6. 模块计划书索引

| 模块 | 计划书 | 说明 |
|------|--------|------|
| RBAC 授权 | `docs/design/plans/rbac-plan.md` | 权限点级接口鉴权（本期实施） |
| RBAC 认证（登录） | `docs/design/plans/auth-plan.md` | 认证链路定稿 + AC-A1/AC-A2 补缺 + 登录页原型 |
| 系统架构 | `docs/design/plans/architecture-plan.md`（本文件） | 前后端分离架构、技术选型、原型规范 |
| 数据库 | `docs/design/plans/database-plan.md` | 概念模型（类图）+ 物理模型（ER 模型） |
| 智能助手 | `docs/design/plans/assistant-plan.md` | 占位计划（PRD 第九章，本期不实施） |

---

## 7. 任务分解

> 文档-only 阶段：`[x]` 已完成的设计条目，`[ ]` 留待实施。

### Task 1: 架构基线文档

- [x] Step 1: 冻结架构约束（前后端分离 / React PC / FastAPI / HTML+CSS+JS 原型）
- [x] Step 2: 输出分层职责、技术选型、部署命令（本文件 §3）
- [x] Step 3: 输出索引（§6）
- [ ] Step 4: 与团队评审并确认（用户审查）

### Task 2: 原型规范落地

- [x] Step 1: 明确静态原型存放规范 `docs/ui/vN_<name>.html`
- [ ] Step 2: 产出 `docs/ui/v11_rbac_authz.html`（见 rbac-plan Task 7）
- [ ] Step 3: 目视核对并提交（commit 由用户指定）

### Task 3: 架构守门（实施阶段）

- [ ] Step 1: 在 CI/本地自检：`app.routes` 非匿名路由必须带权限守卫（对应 rbac-plan 风险 1）
- [ ] Step 2: `npm run lint && npm run build` 通过
- [ ] Step 3: `pytest` 通过

---

## 8. 风险登记

| 风险 | 说明 | 缓解 |
|------|------|------|
| 单体化倾向 | 后续把模板渲染/服务端会话引入后端，破坏分离 | 架构评审：后端仅提供 JSON API |
| 移动端范围蔓延 | 需求出现小程序/App | PRD 已冻结 Non-Goals，明确拒绝变更 |
| CORS/端口 | 前端换端口无法调用 | 环境变量 `APP_CORS_ORIGINS` 说明（实施时补） |
| 原型与实现漂移 | 原型是独立 HTML，易与 React 实现不一致 | 原型先于页面改造，作为验收目视依据 |
