# 辰光Agent平台 — 项目需求说明书 V3（全量 PRD）

> **文档定位**：本文档是辰光Agent平台的**全量需求基线**，由 V1（`docs/PROJECT_SPEC.md`，项目说明书）与 V2（`docs/prd/PROJECT_SPEC_V2.md`，RBAC 授权与智能助手增量）整合修订而成。
> **修订原则**：① 不保留增量补丁式表述，全篇为一份完整规格；② 凡 V1 中与当前代码不符的实现描述，一律**以当前代码为准**校正（校正点见附录 B）；③ 工程实现细节（目录结构、启动方式、开发约定）压缩至附录 A，正文聚焦需求。
> **读者**：产品/项目负责人、前后端开发、测试、验收人员。
> **日期**：2026-12-18

---

## 1. 文档说明

### 1.1 版本演进关系

| 版本 | 文件 | 性质 | 说明 |
|------|------|------|------|
| V1 | `docs/PROJECT_SPEC.md` | 项目说明书（需求 + 开发手册混合体） | 描述平台全貌与当时已实现范围 |
| V2 | `docs/prd/PROJECT_SPEC_V2.md` | 增量 PRD | 仅描述 RBAC 授权与智能助手两项新增需求 |
| **V3** | **`docs/prd/PROJECT_SPEC_V3.md`（本文档）** | **全量 PRD** | V1 + V2 整合，按当前代码校正，取代 V1/V2 作为需求基线 |

V1、V2 保留在仓库中作为历史记录，**不再作为实施依据**；任何需求冲突以本文档为准。

### 1.2 术语表

| 术语 | 含义 |
|------|------|
| Agent | 平台管理的 AI 智能体实体，含模型、提示词、知识库、工具等配置 |
| Provider | 模型供应商（OpenAI / Anthropic / 阿里云 / 本地部署等） |
| Prompt | 可复用的提示词模板，支持变量与版本管理 |
| 知识库 / RAG | 文档入库 → 分段 → 向量化 → 检索增强生成的完整链路 |
| Tool | 可供 Agent 调用的工具（内置 / HTTP API / 自定义函数） |
| 权限码 | `模块:操作` 形式的授权标识，如 `agent:create` |
| 权限点级鉴权 | 在受保护接口入口强校验权限码的授权机制（本期采用的粒度） |
| 超管 | `is_superuser=True` 的用户，跳过全部权限码校验 |

---

## 2. 项目概述与范围

### 2.1 产品定位

辰光Agent平台是一个**企业级 AI Agent 管理平台**，提供 Agent 全生命周期管理、知识库（RAG）管理、Prompt 工程、模型与供应商管理、工具编排、对话日志分析、数据统计与系统管理等能力。

### 2.2 架构约束（已冻结，不在本期变更范围）

| 维度 | 约束 |
|------|------|
| 总体架构 | **前后端分离**，非单体应用 |
| 前端 | React 生态，**仅 PC 端**；不含移动端（鸿蒙 / Android / iOS）与微信小程序 |
| 后端 | Python 3.13 + FastAPI（异步） + SQLAlchemy 2.0（异步 ORM） + Pydantic v2 |
| 前端技术栈 | React 19 + TypeScript 5.9（strict）+ Vite 7 + React Router v7 + Shadcn UI（Radix）+ Tailwind v4 |
| UI 设计方式 | 静态原型页（HTML + CSS + JavaScript），存于 `docs/ui/` |
| 关系数据库 | 本地开发 SQLite（`sqlite+aiosqlite`，文件 `chenguang.db`）；MySQL 经 `docker/docker-compose.yaml` 可选启用 |
| 缓存 | 本地开发 fakeredis（内存实现，接口与 Redis 一致）；Redis 经 docker-compose 可选启用 |
| 对象存储 | MinIO（知识库文档） |
| 数据库迁移 | Alembic（`env.py` 复用 `settings.DATABASE_URL`） |

### 2.3 当前实现状态（以代码为准）

**后端**：`src/modules/` 下 11 个模块全部已实现，路由均挂载于 `/api/v1`。

| 模块 | 路由前缀 | 状态 |
|------|---------|------|
| auth | `/auth` | ✅ 已实现 |
| captcha | `/captcha` | ✅ 已实现 |
| user | `/users` | ✅ 已实现 |
| role | `/roles` | ✅ 已实现 |
| permission | `/permissions` | ✅ 已实现 |
| provider | `/providers` | ✅ 已实现 |
| model | `/models` | ✅ 已实现 |
| prompt | `/prompts` | ✅ 已实现 |
| knowledge | `/knowledge-bases` | ✅ 已实现 |
| tool | `/tools` | ✅ 已实现 |
| agent | `/agents` | ✅ 已实现 |

**前端**：38 个页面组件已实现，业务模块页面已对接真实后端 API（`app/.env.local` 为 `VITE_USE_MOCK=false`）。

**未完成项**：

| 项 | 状态 |
|----|------|
| RBAC **授权**（权限点级接口鉴权） | ❌ 待实现（本期主体，见 4.2） |
| 权限码字典迁移（12 条 → 26 条） | ❌ 待实现（见 3.3） |
| 前端菜单/按钮按权限显隐 | ❌ 待实现 |
| 登录页静态原型 `v10_login.html`、权限态原型 `v11_rbac_authz.html` | ❌ 待产出 |
| 智能助手 | ❌ 规划中（见 4.14） |
| 对话日志 / 数据统计 / 系统管理扩展（API Key、审计、告警、设置） | ❌ 后端未实现（前端页面与 Mock 已就绪） |
| 前端表单校验（React Hook Form + Zod）、图表集成（Recharts） | ❌ 待完善 |

### 2.4 目标、非目标与反目标

**目标**：
- 任何登录用户调用业务接口前，后端均能判定其是否持有对应权限码，无权限则拒绝
- 权限码体系可随新接口平滑扩展（新增接口挂新权限码，不改机制）
- 超级管理员不受权限码限制，保证系统可运维
- Agent / 模型 / Prompt / 知识库 / 工具菜单与操作按钮按权限显隐

**非目标**：
- 不做数据行级隔离、不做部门/组织维度的授权
- 不做 Token 刷新（refresh token），维持 30 分钟有效期
- 不做权限变更实时失效（变更在用户下次登录后生效）
- 不做审计日志增强（仍属待办，不在本期）

**反目标（做出来即视为失败）**：
- 前端「隐藏按钮」被当作权限保护 —— 若 API 层可绕过即失败
- 为每个接口发明独特权限码导致权限码爆炸 —— 必须收敛到 `模块:操作` 粒度

---

## 3. 角色与权限模型

### 3.1 角色定义

| 角色 | 标识 | 说明 |
|------|------|------|
| 超级管理员 | `is_superuser=True` | 跳过全部权限码校验 |
| 管理员 | 角色 `admin` | 持有全部权限码（26 条） |
| 运营人员 | 角色 `operator` | 持有只读类权限码（`user:list`、`role:list`、`permission:list`） |

> **说明**：演示账号 `admin`（`init_data.py:46` `ADMIN_CREDENTIALS`）**同时**具备 `is_superuser=True` 且绑定 `admin` 角色（`init_data.py:488,492`），并非两个独立账号。超管与管理员角色是同一账号的两个属性，鉴权时超管身份先短路放行。

### 3.2 权限模型

```
User ──M:N──> Role ──M:N──> Permission
    (user_roles)      (role_permissions)
```

- `user_roles`：用户—角色关联表，复合主键 `(user_id, role_id)`
- `role_permissions`：角色—权限关联表，复合主键 `(role_id, permission_id)`
- 关联关系均使用 `lazy="selectin"` 立即加载，保证鉴权时遍历权限码不产生额外查询

**鉴权判定顺序**：解析 JWT 得到当前用户 → `is_superuser` 为真则放行 → 否则取该用户全部角色的权限码并集 → 目标权限码 ∈ 集合则放行 → 否则拒绝。

### 3.3 权限码字典（目标态，26 条）

权限码格式 `模块:操作`。**目标态 26 条**如下：

| 模块 | 权限码 | 数量 | 说明 |
|------|--------|------|------|
| agent | `agent:list` `agent:create` `agent:update` `agent:delete` `agent:control` `agent:version` | 6 | 读；创建；修改；删除；启停/发布/回滚归 `control`；版本查看归 `version` |
| model | `model:list` `model:manage` | 2 | 读；增删改 + 供应商管理归 `manage` |
| prompt | `prompt:list` `prompt:manage` | 2 | 读；增删改/发布/回滚归 `manage` |
| knowledge | `knowledge:list` `knowledge:manage` | 2 | 读（含文档/分段只读、检索测试）；知识库增删改 + 文档上传/删除/重试 + 分段编辑/删除归 `manage` |
| tool | `tool:list` `tool:manage` | 2 | 读；增删改/测试归 `manage` |
| user | `user:list` `user:create` `user:update` `user:delete` `user:assign` | 5 | `assign` 对应 `PUT /users/{id}/roles` |
| role | `role:list` `role:create` `role:update` `role:delete` `role:assign` | 5 | `assign` 对应 `PUT /roles/{id}/permissions` |
| permission | `permission:list` `permission:manage` | 2 | 读；增删改归 `manage` |
| **合计** | | **26** | |

**约定**：
- 读操作统一 `xxx:list`（列表与详情共用），写操作按粗粒度 `xxx:manage` 收敛，仅 user / role 保留细分
- 现存的通配写法 `agent:*`、`model:*`、`prompt:*`、`knowledge:*`、`tool:*` **废弃**，改为上表具体权限码
- 权限码定义以 `init_data.py` 的 `PERM_DEFS` 为唯一数据源，本文档表格为设计基准

**迁移基线（校正说明）**：`init_data.py` 当前实际为 **12 条**（7 条具体码 `user:list` `user:create` `user:update` `user:delete` `role:list` `role:assign` `permission:list` + 5 条通配码）。从 12 条迁移到 26 条：保留 7 条、废弃并删除 5 条通配码、新增 19 条。角色绑定随之调整：`admin` 绑定全量 26 条，`operator` 绑定只读 3 条（`user:list`、`role:list`、`permission:list`）。

---

## 4. 功能需求

### 4.1 认证（登录）

**需求**：用户经验证码 + 账号密码登录，成功后持 JWT 访问受保护接口。

**流程**：
1. 前端 `GET /api/v1/captcha` 获取 4 位图片验证码（UUID key，缓存 5 分钟）
2. 前端 `POST /api/v1/auth/login` 提交 `{username, password, captcha_key, captcha_code}`
3. 后端校验验证码 → 校验密码（bcrypt）→ 校验账号启用状态
4. 成功签发 JWT（HS256，30 分钟有效期，`sub` = user_id），前端存 `localStorage`
5. 所有受保护接口携带 `Authorization: Bearer <token>`；401 时前端清 token 并跳转登录页

**验收基线**：
- AC-A1：错误密码 / 过期验证码 / 禁用账号登录，均返回业务错误码而非 500
- AC-A2：token 过期后任意受保护接口返回 401 错误码，前端跳转 `/login`

**已知缺陷（待整改）**：前端 `apiClient` 仅处理 HTTP 状态码 401，而后端业务异常以 HTTP 200 + `code` 返回，因此**业务码 401 不会触发跳转**。须扩展 `handleResponse` 显式判断 `json.code === 401` 与 `json.code === 40301`。

### 4.2 授权（权限点级接口鉴权）

**机制**：新增依赖工厂 `require_permission(code)`，挂载于各模块路由入口。

```
@router.post("", dependencies=[Depends(require_permission("agent:create"))])
```

判定逻辑：`is_superuser` 放行 → 取当前用户全部角色的权限码并集 → 命中则放行 → 否则抛 `BizException(code=40301, message="无操作权限")`（HTTP 200 返回）。

**挂载规则**：
- 各模块读接口挂 `xxx:list`，写接口挂 `xxx:manage|create|update|delete|assign|control|version`
- `POST /auth/login`、`/captcha`、`/health` 保持匿名
- `GET /users/me` 仅需登录（`get_current_user`），**不挂权限码**（否则普通用户登录后拉取权限会死锁）

**错误码**：`40301` = 无操作权限。

### 4.3 用户管理

- 用户列表（分页搜索）、详情、创建、删除
- **修改用户**：`PUT /users/{id}` —— ⚠️ 当前代码**未实现**此接口（权限码 `user:update` 已规划）。**已决策：本期补充该接口**，语义为修改用户资料与启用状态，**不含改密与角色分配**
- 分配角色：`PUT /users/{id}/roles`
- 当前登录用户信息：`GET /users/me`，返回 `UserMeRead`，含 `roles` 与 `permissions`

**`GET /users/me` 响应扩展**：

```json
{
  "code": 200,
  "data": {
    "id": 1, "username": "admin", "email": "...", "is_superuser": true,
    "roles": [{"id": 1, "code": "admin", "name": "管理员"}],
    "permissions": ["user:list", "user:create", "agent:list", "..."]
  }
}
```

- `permissions` 为角色聚合后的去重权限码列表；`is_superuser` 用户返回全量码
- 前端在 `DashboardLayout` 挂载时拉取一次并存入上下文，不做实时推送；用户角色变更后需重新登录生效

### 4.4 角色管理

- 角色列表（分页搜索）、详情、创建、更新、删除
- 分配权限：`PUT /roles/{id}/permissions`

### 4.5 权限管理

- 权限列表（分页搜索）、详情、创建、更新、删除
- 权限编码建议格式 `模块:操作`

### 4.6 Agent 管理

- CRUD、分页搜索
- 生命周期控制：启动 / 停止
- 版本管理：发布版本、版本列表、回滚
- 配置项：模型与模型参数、系统提示词、知识库检索配置、工具列表、高级项（欢迎语、建议问题、超时）

### 4.7 模型与供应商管理

- 供应商 CRUD、连接测试（`POST /providers/{id}/test`）
- 模型 CRUD：模型标识、能力（function_call / vision / streaming）、上下文长度、输入/输出价格（`Numeric(10,6)`，每 1K tokens）、默认模型标记

### 4.8 Prompt 管理

- CRUD、分页搜索
- 变量管理（名称、类型、描述、默认值、是否必填）
- 版本管理：发布新版本、版本列表、回滚

### 4.9 知识库管理（RAG）

- 知识库 CRUD、分页搜索
- 分段策略与检索策略配置：`PUT /knowledge-bases/{id}/config`
- 文档管理：上传、列表、删除、失败重试（`POST .../documents/{doc_id}/retry`）
- 分段管理：按文档查询分段、分段列表（可按 `document_id` 过滤）、编辑、删除
- 检索测试：`POST /knowledge-bases/{id}/retrieval-test`
- 对象存储：文档落 MinIO

### 4.10 工具管理

- 工具注册 / CRUD、列表、详情
- 启用 / 禁用
- 测试调用（支持 JSON 参数）

### 4.11 对话日志

- 对话列表与详情、链路追踪（接收 → 检索 → 工具调用 → 提示词构建 → 模型调用 → 响应）
- 用量与费用统计（输入/输出 token）
- 标注、导出
- **状态**：后端未实现（前端页面与 Mock 已就绪）

### 4.12 数据统计

- 用量统计、费用分析、效果评估
- **状态**：后端未实现（前端页面与 Mock 已就绪）

### 4.13 系统管理扩展

- API Key 管理、审计日志、告警规则、系统配置
- **状态**：后端未实现（前端页面与 Mock 已就绪）

### 4.14 智能助手（规划中）

本期**不实现**，仅锁定范围，避免后续返工：

- **目标形态**：平台内嵌对话助手，可基于已配置 Agent 对话（选择 Agent 即调用其能力），支持多轮上下文
- **本期不做**：助手 UI、对话会话表、流式输出、助手自身权限点
- **预留约定**：权限码字典不占用 `assistant` 前段之外的语义；未来在 `modules/` 下新增 `assistant` 模块目录，遵循五件套规范
- **触发条件**：Agent 模块对话链路（调用模型）可用后

---

## 5. 接口规范

### 5.1 统一响应与分页

所有接口返回统一包装（业务异常同样以 HTTP 200 返回，错误信息在 `code`）：

```json
{ "code": 200, "message": "success", "data": { } }
```

分页响应的 `data`：

```json
{ "items": [], "total": 100, "page": 1, "page_size": 20 }
```

前端 `apiClient` 自动提取 `response.data` 字段。

### 5.2 错误码登记

**通用码**：

| code | 语义 |
|------|------|
| 200 | 成功 |
| 400 | 用户名已存在 / 邮箱已存在 / **角色已存在（`BizException` 未传 code，走默认值 400）** |
| 404 | 资源不存在 / 用户不存在 |
| 500 | 服务器内部错误 |
| 401 | 未登录 / token 过期 |
| **40301** | **无操作权限（本期新增）** |

**业务码（按模块分段，以代码实测为准）**：

| 段位 | code | 语义 | 来源 |
|------|------|------|------|
| 认证与验证码 | 10001 | 验证码不存在或已过期 | `captcha/service.py:66` |
| | **10002** | **验证码错误**（同码在 `auth/service.py:33` 复用为「用户不存在」） | `captcha/service.py:69` |
| | 10002 | 用户不存在 | `auth/service.py:33` |
| | 10003 | 密码错误 | `auth/service.py:40` |
| | 10004 | 用户已被禁用 | `auth/service.py:36` |
| 权限 | 30001 | 权限码已存在 | `permission/service.py:19` |
| 用户 | 30001 | 用户不存在（分配角色时） | `user/service.py:41` |
| 角色 | 30002 | 有部分角色不存在 | `role/service.py` |
| | （默认 400） | 角色已存在（未显式传 code） | `role/service.py:19` |
| 权限 | 40003 | 权限不存在 | `core/exceptions.py:15` |
| 供应商 | 40001 | 供应商已存在 | `provider/service.py:18` |
| | 40002 | 供应商不存在 | `provider/service.py:36` |
| 模型 | 41001 | 模型已存在 | `model/service.py:38` |
| | 41002 | 供应商不存在 | `model/service.py:43` |
| | 41003 | 模型不存在 | `model/service.py:71` |
| Prompt | 42001 | Prompt 不存在 | `prompt/service.py:51` |
| | 42002 | 版本不存在 | `prompt/service.py:142` |
| 知识库 | 43001 | 知识库不存在 | `knowledge/service.py:50` |
| | 43002 | 不支持的文件类型 | `knowledge/service.py:133` |
| | 43002 | 文档不存在 | `knowledge/service.py:184,203` |
| | 43003 | 分段不存在 | `knowledge/service.py:249,261` |
| | 43011 | 只有失败的文档才能重试 | `knowledge/service.py:205` |
| 工具 | 44001 | 工具已存在 | `tool/service.py:36` |
| | 44002 | 工具不存在 | `tool/service.py:53` |
| Agent | 45001 | Agent 不存在 | `agent/service.py:51` |
| | 45002 | Agent 已在运行中 | `agent/service.py:104` |
| | 45003 | Agent 已停止 | `agent/service.py:116` |
| | 45004 | 版本不存在 | `agent/service.py:161` |

> 上表按「同一 code 被多个场景复用」逐条列出（而非归并），便于对照源码逐行核验。

| 段位 | code | 语义 |
|------|------|------|
| 认证与验证码 | 10001 | 验证码不存在或已过期 |
| | 10002 | 用户不存在 |
| | 10003 | 密码错误 |
| | 10004 | 用户已被禁用 |
| 角色/权限 | 30001 | 权限码已存在（与「用户不存在」同码） |
| | 30002 | 有部分角色不存在 |
| | 40003 | 权限不存在 |
| 供应商 | 40001 | 供应商已存在 |
| | 40002 | 供应商不存在 |
| 模型 | 41001 | 模型已存在 |
| | 41002 | 供应商不存在 |
| | 41003 | 模型不存在 |
| Prompt | 42001 | Prompt 不存在 |
| | 42002 | 版本不存在 |
| 知识库 | 43001 | 知识库不存在 |
| | 43002 | 不支持的文件类型 / 文档不存在 |
| | 43003 | 分段不存在 |
| | 43011 | 只有失败的文档才能重试 |
| 工具 | 44001 | 工具已存在 |
| | 44002 | 工具不存在 |
| Agent | 45001 | Agent 不存在 |
| | 45002 | Agent 已在运行中 |
| | 45003 | Agent 已停止 |
| | 45004 | 版本不存在 |

> **待整改项（错误码复用冲突）**：`10002` 同时用于「验证码错误」与「用户不存在」；`30001` 同时用于「权限码已存在」与「用户不存在（分配角色）」；`43002` 同时用于「不支持的文件类型」与「文档不存在」；`40002` 与 `41002` 均为「供应商不存在」；`42002` 与 `45004` 均为「版本不存在」；`role/service.py` 的「角色已存在」未传 code，走默认 400。建议实施期一并规整。

### 5.3 接口清单（按模块，以代码为准）

**auth** `/api/v1/auth`
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/login` | 用户登录 |

**captcha** `/api/v1/captcha`
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `` | 获取验证码 |
| POST | `` | 验证验证码 |

**user** `/api/v1/users`
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `` | 创建用户 |
| GET | `/search` | 分页搜索用户 |
| GET | `/me` | 当前登录用户信息 |
| GET | `` | 用户列表 |
| GET | `/{user_id}` | 用户详情（含角色） |
| PUT | `/{user_id}/roles` | 分配角色 |
| GET | `/{user_id}/roles` | 用户角色列表 |
| DELETE | `/{user_id}` | 删除用户 |
| PUT | `/{user_id}` | 修改用户（**待实现**） |

**role** `/api/v1/roles`
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `` | 创建角色 |
| GET | `/search` | 分页搜索角色 |
| GET | `` | 角色列表 |
| GET | `/{role_id}` | 角色详情 |
| PUT | `/{role_id}` | 更新角色 |
| DELETE | `/{role_id}` | 删除角色 |
| PUT | `/{role_id}/permissions` | 分配权限 |

**permission** `/api/v1/permissions`
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `` | 创建权限 |
| GET | `/search` | 分页搜索权限 |
| GET | `` | 权限列表 |
| GET | `/{permission_id}` | 权限详情 |
| PUT | `/{permission_id}` | 更新权限 |
| DELETE | `/{permission_id}` | 删除权限 |

**provider** `/api/v1/providers`
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `` | 创建供应商 |
| GET | `` | 供应商列表 |
| GET | `/{provider_id}` | 供应商详情 |
| PUT | `/{provider_id}` | 更新供应商 |
| DELETE | `/{provider_id}` | 删除供应商 |
| POST | `/{provider_id}/test` | 测试连接 |

**model** `/api/v1/models`
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `` | 添加模型 |
| GET | `` | 模型列表 |
| GET | `/{model_id}` | 模型详情 |
| PUT | `/{model_id}` | 更新模型 |
| DELETE | `/{model_id}` | 删除模型 |

**prompt** `/api/v1/prompts`
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `` | 创建 Prompt |
| GET | `` | Prompt 列表 |
| GET | `/{prompt_id}` | Prompt 详情 |
| PUT | `/{prompt_id}` | 更新 Prompt |
| DELETE | `/{prompt_id}` | 删除 Prompt |
| POST | `/{prompt_id}/publish` | 发布新版本 |
| GET | `/{prompt_id}/versions` | 版本列表 |
| POST | `/{prompt_id}/rollback` | 回滚版本 |

**knowledge** `/api/v1/knowledge-bases`
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `` | 创建知识库 |
| GET | `` | 知识库列表 |
| GET | `/{kb_id}` | 知识库详情 |
| PUT | `/{kb_id}` | 更新知识库 |
| PUT | `/{kb_id}/config` | 更新分段/检索配置 |
| DELETE | `/{kb_id}` | 删除知识库 |
| POST | `/{kb_id}/documents` | 上传文档 |
| GET | `/{kb_id}/documents` | 文档列表 |
| DELETE | `/{kb_id}/documents/{doc_id}` | 删除文档 |
| POST | `/{kb_id}/documents/{doc_id}/retry` | 重试失败文档 |
| GET | `/{kb_id}/documents/{doc_id}/segments` | 文档分段列表 |
| GET | `/{kb_id}/segments` | 分段列表（可按 `document_id` 过滤） |
| PUT | `/{kb_id}/segments/{seg_id}` | 编辑分段 |
| DELETE | `/{kb_id}/segments/{seg_id}` | 删除分段 |
| POST | `/{kb_id}/retrieval-test` | 检索测试 |

**tool** `/api/v1/tools`
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `` | 注册工具 |
| GET | `` | 工具列表 |
| GET | `/{tool_id}` | 工具详情 |
| PUT | `/{tool_id}` | 更新工具 |
| DELETE | `/{tool_id}` | 删除工具 |
| POST | `/{tool_id}/enable` | 启用工具 |
| POST | `/{tool_id}/disable` | 禁用工具 |
| POST | `/{tool_id}/test` | 测试工具 |

**agent** `/api/v1/agents`
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `` | 创建 Agent |
| GET | `` | Agent 列表 |
| GET | `/{agent_id}` | Agent 详情 |
| PUT | `/{agent_id}` | 更新 Agent |
| DELETE | `/{agent_id}` | 删除 Agent |
| POST | `/{agent_id}/start` | 启动 Agent |
| POST | `/{agent_id}/stop` | 停止 Agent |
| POST | `/{agent_id}/publish` | 发布版本 |
| GET | `/{agent_id}/versions` | 版本列表 |
| POST | `/{agent_id}/rollback` | 回滚版本 |

**其他**：`GET /health`（健康检查）—— **挂在应用根路径，不在 `/api/v1` 前缀下**（`src/main.py:93`），返回 `{"status": "ok"}`。

### 5.4 接口 ↔ 权限码映射（本期落地目标）

| 模块 | 接口 | 权限码 |
|------|------|--------|
| auth / captcha / health | `POST /auth/login`、`/captcha`、`GET /health`（根路径） | 匿名 |
| user | `GET /users`、`/users/{id}`、`/users/search`、`/users/{id}/roles` | `user:list` |
| user | `GET /users/me` | 仅登录 |
| user | `POST /users` | `user:create` |
| user | `PUT /users/{id}`（待实现） | `user:update` |
| user | `DELETE /users/{id}` | `user:delete` |
| user | `PUT /users/{id}/roles` | `user:assign` |
| role | `GET /roles`、`/roles/search`、`/roles/{id}` | `role:list` |
| role | `POST /roles` | `role:create` |
| role | `PUT /roles/{id}` | `role:update` |
| role | `DELETE /roles/{id}` | `role:delete` |
| role | `PUT /roles/{id}/permissions` | `role:assign` |
| permission | `GET /permissions`、`/permissions/search`、`/permissions/{id}` | `permission:list` |
| permission | `POST/PUT/DELETE /permissions*` | `permission:manage` |
| agent | `GET /agents`、`/agents/{id}` | `agent:list` |
| agent | `GET /agents/{id}/versions` | `agent:version` |
| agent | `POST /agents` | `agent:create` |
| agent | `PUT /agents/{id}` | `agent:update` |
| agent | `DELETE /agents/{id}` | `agent:delete` |
| agent | `POST /agents/{id}/start` `stop` `publish` `rollback` | `agent:control` |
| model | `GET /models`、`/models/{id}` | `model:list` |
| model | `POST/PUT/DELETE /models*` | `model:manage` |
| provider | `GET /providers`、`/providers/{id}` | `model:list` |
| provider | `POST/PUT/DELETE /providers*`、`POST /providers/{id}/test` | `model:manage` |
| prompt | `GET /prompts`、`/prompts/{id}`、`/prompts/{id}/versions` | `prompt:list` |
| prompt | `POST/PUT/DELETE /prompts*`、`POST /prompts/{id}/publish` `rollback` | `prompt:manage` |
| knowledge | `GET /knowledge-bases`、`/{id}`、文档/分段列表、`POST .../retrieval-test` | `knowledge:list` |
| knowledge | `POST/PUT/DELETE /knowledge-bases*`、文档上传/删除/重试、分段编辑/删除 | `knowledge:manage` |
| tool | `GET /tools`、`/tools/{id}` | `tool:list` |
| tool | `POST/PUT/DELETE /tools*`、`POST /tools/{id}/enable` `disable` `test` | `tool:manage` |

> **口径说明**：V2 曾将 provider 的读接口与写操作整行归 `model:manage`；本版按「读操作统一 `xxx:list`」约定，将 provider **读**接口归 `model:list`，写操作归 `model:manage`（不改变 26 条字典）。

---

## 6. 数据模型

### 6.1 概念模型

```
【RBAC 域】
User ──M:N──> Role ──M:N──> Permission

【业务域】
Provider 1──N Model
Agent 1──N AgentVersion
Prompt 1──N PromptVersion
KnowledgeBase 1──N Document 1──N Segment
Tool（独立实体，经 Agent 配置引用）
Model / Prompt / KnowledgeBase / Tool ──> Agent（配置引用）
```

### 6.2 实体清单（15 张表 = 13 张实体表 + 2 张关联表）

| 表名 | 说明 | 关键字段 |
|------|------|---------|
| `users` | 用户 | username、email、hashed_password、is_active、is_superuser、last_login |
| `roles` | 角色 | code、name、description |
| `permissions` | 权限 | code、name、description |
| `user_roles` | 用户—角色关联 | `(user_id, role_id)` 复合主键 |
| `role_permissions` | 角色—权限关联 | `(role_id, permission_id)` 复合主键 |
| `model_providers` | 模型供应商 | name、type、status、endpoint |
| `models` | 模型 | name、model_id、provider_id(FK)、capabilities、context_length、input_price/output_price、currency、is_default |
| `prompts` | 提示词 | name、category、tags、content、variables、version、status |
| `prompt_versions` | 提示词版本 | prompt_id(FK)、version、content、changelog |
| `knowledge_bases` | 知识库 | name、status、embedding_model、分段/检索策略、统计字段 |
| `documents` | 知识库文档 | knowledge_base_id(FK)、file_name、file_type、status、minio_path、segment_count |
| `segments` | 文档分段 | knowledge_base_id(FK)、document_id(FK)、position、content、word_count、token_count、hit_count |
| `tools` | 工具 | name、type、status、config、function_definition |
| `agents` | Agent | name、type、status、model_id、config、version、success_rate、call_count_7d |
| `agent_versions` | Agent 版本快照 | agent_id(FK)、version、config、changelog、is_current |

### 6.3 约束与约定

| 项 | 约定 |
|----|------|
| 主键 | 所有实体表继承 `BaseModel`：`id` = `BigInteger().with_variant(Integer, "sqlite")` 自增 |
| 时间戳 | `BaseModel` 自带 `created_at`、`updated_at`（`server_default=func.now()` / `onupdate=func.now()`） |
| 外键删除 | 关联表外键 `ondelete="CASCADE"` |
| 价格精度 | 模型价格字段为 `Numeric(10, 6)`（每 1K tokens） |
| 本期变更 | **仅数据层**（`permissions`、`role_permissions` 数据），**无表结构变更、无 Alembic 迁移** |
| 初始化幂等 | `init_data.py` 需按 `code` 逐条 upsert；现有「按表计数整体跳过」的实现会导致重跑时新增权限码写不进去，须整改 |
| 权限聚合 | `GET /users/me` 的 `permissions` 为多角色并集去重，不能只取第一个角色 |

---

## 7. 前端设计

### 7.1 技术栈与分层

| 类别 | 技术 |
|------|------|
| 框架 | React 19 + TypeScript 5.9（strict） |
| 构建 | Vite 7 |
| 路由 | React Router v7 |
| UI | Shadcn UI（Radix）+ Tailwind CSS v4 + Lucide 图标 |
| 状态 | React `useState`（无全局状态库） |
| HTTP | 原生 `fetch` 封装（`services/api/client.ts`） |

**数据服务层（Mock/API 无缝切换）**：

```
app/src/services/
├── config.ts              # USE_MOCK 开关 + API_BASE
├── <module>.ts            # export const xxxService = USE_MOCK ? mock : api
├── mock/                  # Mock 实现（内存数据 + 模拟延迟）
└── api/                   # 真实 API 实现（经 apiClient）
```

当前 `app/.env.local`：`VITE_USE_MOCK=false`、`VITE_API_BASE=http://localhost:8080/api/v1`。`USE_MOCK` 仅在显式等于 `'false'` 时关闭。路径别名 `@/*` → `app/src/*`。

### 7.2 路由与页面清单

```
/login                                 → Login（独立页面，无侧边栏）
/                                      → DashboardLayout 包裹
  ├── /                                → Dashboard（工作台）
  ├── /profile                         → Profile
  ├── /settings                        → Settings
  ├── /agents                          → AgentList / create / :id / :id/edit / :id/test / :id/versions / :id/monitor
  ├── /models                          → ModelList
  ├── /models/providers                → ModelProviders
  ├── /prompts                         → PromptList / create / :id / :id/versions
  ├── /knowledge                       → KnowledgeList / create / :id / :id/documents / :id/segments / :id/test
  ├── /tools                           → ToolList / create / :id
  ├── /conversations                   → ConversationList / :id
  ├── /analytics                       → AnalyticsUsage / costs / evaluation
  └── /system                          → users / roles / permissions / api-keys / audit / alerts / settings
```

### 7.3 权限显隐（本期新增）

1. 新增权限服务：拉取 `GET /users/me` 的 `permissions`
2. 新增 Hook `usePermissions`：暴露 `hasPerm(code)`、`hasAnyPerm(codes[])`
3. `DashboardLayout` 侧边栏：系统管理组需任一 `user:list|role:list|permission:list` 才显示；Agent / 模型 / Prompt / 知识库 / 工具菜单各自需 `xxx:list`
4. 各页面操作按钮按 5.4 映射表挂 `hasPerm` 条件渲染；无权限时**不渲染**按钮（不做置灰）
5. `apiClient` 错误拦截扩展：`code === 40301` → toast「无权限执行该操作」；同时补 `code === 401` → 清 token 跳登录页（见 4.1 已知缺陷）
6. Mock 模式下权限 Hook 返回全量权限码

### 7.4 静态原型

- 现有原型：`docs/ui/v1_dashboard.html` ~ `v9_system.html`（中文内容，CSS 变量体系 `--sidebar-dark:#0F172A`、`--accent:#2563EB`）
- **本期新增（待产出）**：
  - `docs/ui/v10_login.html` —— 认证登录页
  - `docs/ui/v11_rbac_authz.html` —— 权限态对照页（管理员视图 vs 运营人员视图，菜单/按钮显隐 + 40301 提示）
- 设计规范：`docs/design/ui/ChenguangAgentDesign.md`；页面 DSL：`docs/ui/ChenguangAgentPrototype.json`

---

## 8. 验收标准

### 8.1 认证

| 编号 | 场景 | 期望 |
|------|------|------|
| AC-A1 | 错误密码 / 过期验证码 / 禁用账号登录 | 均返回业务错误码，非 500 |
| AC-A2 | token 过期后调用受保护接口 | 返回 401 错误码，前端跳转 `/login`（需先修复 4.1 所述缺陷） |

### 8.2 授权

| 编号 | 场景 | 期望 |
|------|------|------|
| AC-R1 | operator 调 `POST /api/v1/agents` | HTTP 200，body `code=40301`，未产生数据 |
| AC-R2 | admin（is_superuser）调任意接口 | 全部放行，无需持有权限码 |
| AC-R3 | admin 角色（非超管）调任意接口 | 放行（持有全量权限码） |
| AC-R4 | operator 登录后查看侧边栏 | 不显示 Agent/模型等菜单；用户管理入口可见，但「创建用户」按钮不可见 |
| AC-R5 | 无权限码用户直接调 API（绕过 UI） | 一律返回 40301 |
| AC-R6 | `GET /users/me` | 返回 `permissions` 数组，去重且非空（有角色的用户） |

### 8.3 测试要求

- 后端 pytest：`require_permission` 单测（超管放行 / 有码放行 / 无码拒绝 / 未登录 401）；抽 agent、user 两个模块做接口级集成测试
- 前端：暂无测试运行器，以 8.1 / 8.2 手工验收表为准

---

## 9. 交付物与实施顺序

### 9.1 交付物

| 产物 | 位置 | 说明 |
|------|------|------|
| 权限守卫依赖 | `src/core/deps.py` | `require_permission` |
| 修改用户接口 | `src/modules/user/` | 补 `PUT /users/{id}` |
| 各模块路由挂载 | `src/modules/*/api.py` | 按 5.4 映射 |
| `users/me` 扩展 | `src/modules/user/` | 返回 roles + permissions |
| 权限码数据 | `init_data.py` | 3.3 字典（26 条） |
| 前端权限 Hook / 服务 | `app/src/` | 见 7.3 |
| 静态原型 | `docs/ui/` | `v10_login.html`、`v11_rbac_authz.html` |
| 后端测试 | `test/` | 见 8.3 |

### 9.2 实施顺序

1. 后端：`require_permission` 依赖工厂 + 单测
2. 后端：`users/me` 扩展 roles / permissions；补 `PUT /users/{id}`
3. `init_data.py` 权限码字典扩充（12 → 26）+ 角色重绑（幂等按 code upsert）
4. 后端：全模块路由挂权限码（agent / model / provider / prompt / knowledge / tool / user / role / permission）
5. 前端：权限服务 + Hook + 菜单/按钮显隐 + 401/40301 拦截修复
6. 静态原型：`v10_login.html`、`v11_rbac_authz.html`
7. 验收：按第 8 章全表过一遍

---

## 附录 A：技术架构与开发约定

### A.1 目录结构

```
chenguang-agent-platform/
├── start.bat                # 一键启动（GBK 编码 + CRLF，勿改）
├── bootstrap_db.py          # 建库 / 迁移 / 损坏时备份重建
├── init_data.py             # 演示数据（幂等），PERM_DEFS 为权限码唯一数据源
├── requirements.txt
├── alembic/                 # 迁移脚本（env.py 异步引擎）
├── src/                     # 后端
│   ├── main.py              # 应用工厂：lifespan / CORS / 路由注册 / 异常处理
│   ├── core/                # config、base_model、base_repository、base_schema、deps、exceptions、logger
│   ├── infra/               # database（异步引擎+会话）、redis_cache、MinIO 客户端
│   ├── middlewares/         # LoggingMiddleware
│   ├── modules/             # 11 个业务模块（五件套）
│   └── utils/               # jwt_utils、password_utils
├── app/                     # 前端
│   └── src/{pages,services,components/ui,layouts,hooks}
├── docs/                    # PROJECT_SPEC.md(V1)、prd/、design/、ui/
└── test/                    # pytest 测试
```

### A.2 后端分层与模块规范

每个模块五件套：`model.py`（ORM） / `schema.py`（Pydantic） / `repository.py` / `service.py` / `api.py`。

```
API层 ← Depends(get_xxx_service)
  └── Service ← __init__(db: AsyncSession)
        └── Repository ← __init__(Model, db)
              └── BaseRepository[T]（通用 CRUD + get_page 分页搜索）
```

- `BaseModel`：`id`（自增 PK）、`created_at`、`updated_at`
- `BaseRepository[T]`：`get_by_id`、`get_all`、`create`、`update`、`delete`、`get_page(offset, limit, keyword, search_fields)`
- `ResponseSchema[T]` / `PageResult[T]`：统一响应与分页包装
- 异常：`BizException(code, message)`（HTTP 200 返回 business code）；未捕获异常 → 500
- 新增模块步骤：建目录 → 五件套 → `main.py` 注册路由 → `alembic/env.py` 导入模型 → 生成并执行迁移

### A.3 前端开发约定

- 命名：页面组件 PascalCase（`AgentList.tsx`）、服务与类型文件 camelCase（`agent.ts`）
- 新增页面：`pages/<module>/` 建组件 → `index.ts` 导出 → `App.tsx` 注册路由 → `DashboardLayout.tsx` 加菜单
- 新增服务：`services/types/<module>.ts` 定义类型 → `mock/` 与 `api/` 各实现 → `services/<module>.ts` 做切换导出
- 组件：PascalCase、单文件一组件；服务文件导出单例；API 类型镜像后端 Pydantic Schema
- ESLint 扁平配置；TS `strict` / `noUnusedLocals` / `noUnusedParameters` 均开启

### A.4 常用命令

| 任务 | 命令 |
|------|------|
| 一键启动 | `start.bat` |
| 后端开发服务器 | `uvicorn src.main:app --port 8080 --reload` |
| 前端开发服务器 | `cd app && npm run dev`（禁用 npm.ps1 时用 `npm.cmd run dev`） |
| 前端构建 / 检查 | `cd app && npm run build` / `npm run lint` |
| 后端测试 | `pytest`；单测 `pytest test/test_jwt.py::test_encode_jwt` |
| 生成 / 应用迁移 | `alembic revision --autogenerate -m "msg"` / `alembic upgrade head` |
| 可选基础设施 | `docker compose -f docker/docker-compose.yaml up -d` |

演示账号：`admin` / `123456`。

### A.5 环境配置

- 后端：复制 `.env.example` → `.env`；`core/config.py:get_settings()` 为 `lru_cache` 单例；本地 `DATABASE_URL` 硬编码 `sqlite+aiosqlite:///./chenguang.db`
- 前端：`app/.env.local` 当前设 `VITE_USE_MOCK=false`、`VITE_API_BASE=http://localhost:8080/api/v1`（代码默认值为 `/api`）

### A.6 关键依赖

| 端 | 包 |
|----|-----|
| 后端 | fastapi、uvicorn、sqlalchemy、aiosqlite/asyncmy、alembic、pydantic / pydantic-settings、redis、PyJWT、bcrypt、captcha + pillow、loguru、MinIO SDK |
| 前端 | react / react-dom、react-router-dom、radix-ui、tailwindcss、lucide-react、class-variance-authority + clsx + tailwind-merge、vite、typescript |

### A.7 提交与协作规范

- 提交为单行中文摘要；分支命名 `Feat_xxx`；PR 流程：Fork → 功能分支 → 提交 → 创建 PR
- 产物交付须走「审核—提交—推送」流程（`/rongchuang-review-commit-push`）

---

## 附录 B：变更记录

| 日期 | 版本 | 变更 |
|------|------|------|
| 2026-03-19 ~ 03-20 | V1 | 平台初版：认证 + 用户/角色/权限管理；前端全部页面 UI 与 Mock；业务模块页面对接新 API 类型；知识库完整功能（MinIO + 配置 + 分段预览）。详见 `docs/PROJECT_SPEC.md` 第十二章 |
| 2026-12-17 | V2 | 新增授权（权限点级接口鉴权）；认证定稿；智能助手占位；错误码 40301 |
| **2026-12-18** | **V3** | **V1 + V2 整合为全量 PRD；按当前代码校正 V1 中过时的实现描述（见下）** |

**V3 相较 V1/V2 的事实校正清单**：

| # | V1/V2 原描述 | V3 校正为 |
|---|-------------|----------|
| 1 | 数据库 MySQL（asyncmy）+ Redis | 本地 SQLite（aiosqlite）+ fakeredis；MySQL/Redis 经 docker-compose 可选 |
| 2 | Agent / 模型 / Prompt / 知识库 / 工具「❌ 待实现」 | 全部已实现（`src/modules/` 11 个模块） |
| 3 | 路由仅列 auth / captcha / users / roles / permissions | 补充 providers / models / prompts / knowledge-bases / tools / agents 全量清单 |
| 4 | 数据表仅列 5 张 | 校正为 15 张（13 实体 + 2 关联） |
| 5 | 前端默认 `VITE_USE_MOCK=true` | 当前 `app/.env.local` 为 `VITE_USE_MOCK=false`（已连真实后端） |
| 6 | 「现有 13 条权限码」 | 实测 12 条（7 具体 + 5 通配），目标态 26 条 |
| 7 | `PUT /users/{id}` 视为已存在 | 实际未实现，已决策本期补充 |
| 8 | 建库走 `alembic upgrade head` | 走 `bootstrap_db.py`（建库/迁移/损坏重建），Alembic 用于生成与应用迁移 |
| 9 | 前端 `ApiResponse.code: 0` 为成功 | 后端统一 `code: 200` |
| 10 | provider 读接口归 `model:manage` | 按「读=list」约定归 `model:list`（写操作仍为 `model:manage`） |

**新增待整改项**：错误码复用冲突（`10002`、`30001`、`43002`、`40002`/`41002`、`42002`/`45004`，以及 `role` 模块「角色已存在」未传 code 走默认 400）、`init_data.py` 幂等缺陷（按表计数跳过）、前端业务码 401 未处理。
