# 辰光Agent平台 — 项目需求说明书 V2（PRD）

> 本文档是 `docs/PROJECT_SPEC.md`（V1）的增量版需求说明书。
> 基线：V1 中已实现并测试通过的部分（认证、用户/角色/权限管理、业务模块 CRUD、前端对接）直接沿用，本文只做定稿与修订。
> 本次新增：**RBAC 授权（权限点级接口鉴权）**、**智能助手（占位，后续实现）**。
> 日期：2026-12-17

---

## 一、版本信息与范围声明

### 1.1 本次需求来源

| 编号 | 需求 | 状态 |
|------|------|------|
| R1 | RBAC 模块：认证（登录） | 已实现，本 PRD 定稿 |
| R2 | RBAC 模块：授权（资源操作权限判定） | **本次新增** |
| R3 | 智能助手 | **占位，后续版本实现**（见第九章） |

### 1.2 授权粒度决策（已确认）

采用 **权限点级（接口级）授权**：

- 每个受保护接口声明所需权限码（格式 `模块:操作`，如 `agent:create`），后端在接口入口强校验
- 前端根据当前用户持有的权限码集合，控制菜单项与操作按钮的显隐（前端仅为体验层，**安全边界在后端**）
- 明确**不做**：行级/数据级权限（如"仅可见自己创建的 Agent"），留给后续版本

### 1.3 目标与非目标

**目标（Goals）**：
- 任何登录用户调用业务接口前，后端均能判定其是否持有对应权限码，无权限则拒绝
- 权限码体系可随新接口平滑扩展（新增接口挂新权限码，不改机制）
- 超级管理员（`is_superuser=True`）不受权限码限制，保证系统可运维
- 前端系统管理页之外（Agent/模型/Prompt/知识库/工具菜单与按钮）按权限显隐

**非目标（Non-Goals）**：
- 不做数据行级隔离、不做部门/组织维度的授权
- 不做 Token 刷新（refresh token）机制，维持 30 分钟有效期现状
- 不做权限变更的实时失效（权限变更在用户下次登录后生效即可，见 4.4）
- 不做审计日志增强（现有审计需求仍在 V1 待办中，不在本期）

**反目标（Anti-Goals，做出来反而是失败）**：
- 前端"隐藏按钮"即视为有权限保护 —— 若 API 层可绕过则失败
- 为每个接口发明独特权限码导致权限码爆炸 —— 权限码必须收敛到 `模块:操作` 粒度

---

## 二、角色与用例

### 2.1 角色

| 角色 | 代码 | 说明 |
|------|------|------|
| 超级管理员 | `admin`（`is_superuser=True`） | 跳过全部权限码校验 |
| 管理员 | `admin` 角色 | 持有全部权限码（init_data 已定义） |
| 运营人员 | `operator` | 持有 `user:list`、`role:list`、`permission:list` 等只读权限码（可按需扩展） |

### 2.2 用例

**UC-1 认证（登录）** — 已实现，流程定稿：

1. 前端 `GET /api/v1/captcha` 获取 4 位图片验证码（UUID key，Redis 存 5 分钟）
2. 前端 `POST /api/v1/auth/login` 提交 `{username, password, captcha_key, captcha_code}`
3. 后端先校验验证码（一次即失效）→ 再校验密码（bcrypt）→ 校验账号启用状态
4. 成功签发 JWT（HS256，30 分钟有效期，`sub`=user_id），前端存 `localStorage`
5. 所有受保护接口携带 `Authorization: Bearer <token>`；401 时前端清 token 跳登录页

**UC-2 授权（权限判定）** — 本次新增，流程定稿：

1. 用户登录后，前端调 `GET /api/v1/users/me`，拿到该用户的**权限码列表** `permissions`（经角色聚合）
2. 前端按权限码渲染菜单/按钮（无 `agent:create` 则"新建 Agent"按钮不可见）
3. 用户触发操作 → 前端调 API → 后端在路由入口执行 `require_permission("agent:create")`：
   - 解析 token 得到当前用户 → 检查 `is_superuser` 为真则放行
   - 否则取用户角色的全部权限码，目标权限码 ∈ 集合则放行
   - 否则抛 `BizException(code=40301, message="无操作权限")`，HTTP 200 返回 `{"code":40301,...}`
4. 前端 apiClient 拦截非 200 业务码：40301 统一 toast "无权限执行该操作"

---

## 三、认证模块（R1，定稿）

沿用 V1 §3.5，无新增需求。补充两条验收基线：

- AC-A1：错误密码/过期验证码/禁用账号登录，均返回业务错误码而非 500
- AC-A2：token 过期后任意受保护接口返回 401 错误码，前端跳转 `/login`

---

## 四、授权模块（R2，新增）

### 4.1 权限码字典

权限码 = `模块:操作`。本期落地以下权限码（在现有 13 条 `PERM_DEFS` 基础上扩展，`init_data.py` 同步更新）：

| 模块 | 权限码 | 说明 |
|------|--------|------|
| agent | `agent:list` `agent:create` `agent:update` `agent:delete` `agent:control` `agent:version` | 列表/详情读；创建；修改；删除；启停/发布/回滚归 `control`；版本查看归 `version` |
| model | `model:list` `model:manage` | 读；增删改+供应商管理归 `manage`（供应商接口共用 `model:manage`） |
| prompt | `prompt:list` `prompt:manage` | 读；增删改/发布/回滚归 `manage` |
| 知识库 | `knowledge:list` `knowledge:manage` | 读（含文档/分段只读、retrieval-test）；知识库增删改+文档上传/删除/重试+分段编辑/删除归 `manage` |
| tool | `tool:list` `tool:manage` | 读；增删改/测试归 `manage` |
| user | `user:list` `user:create` `user:update` `user:delete` `user:assign` | 现状保留，`assign` 对应 `PUT /users/{id}/roles` |
| role | `role:list` `role:create` `role:update` `role:delete` `role:assign` | `assign` 对应 `PUT /roles/{id}/permissions` |
| permission | `permission:list` `permission:manage` | 读；增删改归 `manage` |

约定：
- 读操作统一 `xxx:list`（列表+详情共用），写操作按粗粒度 `xxx:manage` 收敛，仅 user/role 保留细分
- 现有 13 条权限码中 `agent:*`、`model:*` 等通配写法**废弃**，改为上表具体权限码；admin 角色授予全量
- 权限码定义以 `init_data.py PERM_DEFS` 为唯一数据源，PRD 表格为设计基准

### 4.2 后端机制

**新增依赖工厂**（`src/core/deps.py`）：

```python
def require_permission(code: str):
    """接口级权限守卫。用法：
    @router.post("", dependencies=[Depends(require_permission("agent:create"))])
    """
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

**挂载规则**：
- 每个模块 `api.py` 的**写操作与读操作**分别挂 `module:manage|create|...` 与 `module:list`
- `auth/login`、`captcha` 保持匿名（现状）
- `users/me` 仅需登录（`get_current_user`），不挂权限码
- health 检查保持匿名

**错误码**：40301 = 无操作权限（新增，登记到 V1 §3.5 错误码体系）。

### 4.3 接口与权限码映射（全量）

| 接口 | 所需权限码 |
|------|-----------|
| `GET /users`、`GET /users/{id}`、`GET /users/search`、`GET /users/me` | `user:list`（me 仅登录） |
| `POST /users` | `user:create` |
| `PUT /users/{id}` | `user:update` |
| `DELETE /users/{id}` | `user:delete` |
| `PUT /users/{id}/roles` | `user:assign` |
| `GET /roles`、`/roles/search`、`/roles/{id}` | `role:list` |
| `POST /roles` | `role:create` |
| `PUT /roles/{id}` | `role:update` |
| `DELETE /roles/{id}` | `role:delete` |
| `PUT /roles/{id}/permissions` | `role:assign` |
| `GET /permissions`、`/permissions/search`、`/permissions/{id}` | `permission:list` |
| `POST/PUT/DELETE /permissions` | `permission:manage` |
| `GET /agents`、`/agents/{id}` | `agent:list` |
| `GET /agents/{id}/versions` | `agent:version` |
| `POST /agents` | `agent:create` |
| `PUT /agents/{id}` | `agent:update` |
| `DELETE /agents/{id}` | `agent:delete` |
| `POST /agents/{id}/start|stop|publish|rollback` | `agent:control` |
| `GET /models`、`/models/{id}` | `model:list` |
| 模型写操作 + `GET/POST/PUT/DELETE /providers` | `model:manage` |
| `GET /prompts`、`/prompts/{id}`、`/prompts/{id}/versions` | `prompt:list` |
| Prompt 写操作（含发布/回滚/变量） | `prompt:manage` |
| `GET /knowledge-bases`、`/{id}`、文档/分段列表、`POST .../retrieval-test` | `knowledge:list` |
| 知识库写操作（含文档上传/删除/重试、分段编辑/删除） | `knowledge:manage` |
| `GET /tools`、`/tools/{id}` | `tool:list` |
| 工具写操作（含测试调用） | `tool:manage` |

> 注：上表以各模块 `api.py` 实际路由为准，实现时逐路由核对挂载。

### 4.4 用户侧接口扩展

`GET /api/v1/users/me` 响应 `UserRead` 扩展：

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
- 前端在 `DashboardLayout` 挂载时拉取一次，存入 React 上下文（`usePermissions` Hook），**不**做权限变更的实时推送；用户修改角色后需重新登录生效（文档明确说明即可）

### 4.5 前端改造

1. 新增 `services/permission.ts`（或并入 `system.ts`）：拉取 `users/me` 的 `permissions`
2. 新增 `hooks/usePermissions.ts`：暴露 `hasPerm(code)`、`hasAnyPerm(codes[])`
3. `DashboardLayout` 侧边栏菜单：系统管理组需任一 `user:list|role:list|permission:list` 才显示；Agent/模型/Prompt/知识库/工具菜单各自需 `xxx:list`
4. 各页面操作按钮按 4.3 映射表挂 `hasPerm` 条件渲染；无权限时不渲染按钮（不做置灰）
5. apiClient 错误拦截扩展：`code === 40301` → toast "无权限执行该操作"（现有 401 拦截保留）

### 4.6 验收标准

| 编号 | 场景 | 期望 |
|------|------|------|
| AC-R1 | operator 调 `POST /api/v1/agents` | HTTP 200，body `code=40301`，未产生数据 |
| AC-R2 | admin（is_superuser）调任意接口 | 全部放行，无需持有权限码 |
| AC-R3 | admin 角色（非超管）调任意接口 | 放行（持有全量权限码） |
| AC-R4 | operator 登录 | 侧边栏不显示 Agent/模型等菜单；`user` 管理入口可见，但"创建用户"按钮不可见 |
| AC-R5 | 无权限码直接调 API（绕过 UI） | 一律 40301 |
| AC-R6 | `users/me` | 返回 `permissions` 数组，去重且非空（有角色的用户） |

### 4.7 测试要求

- 后端 pytest：`require_permission` 单测（超管放行/有码放行/无码拒绝/未登录 401）；抽 2 个模块（agent、user）做接口级集成测试
- 前端：无测试运行器（沿用 V1 现状），以手工验收表 4.6 为准

---

## 五、数据模型变更

| 变更 | 说明 |
|------|------|
| `permissions` 表数据 | `init_data.py` 按 4.1 字典扩充权限码，废弃通配码；需幂等（已存在的码跳过） |
| `role_permissions` 数据 | admin 角色重绑全量码；operator 保留只读码 |
| 无表结构变更 | User/Role/Permission ORM 不动，无需 Alembic 新迁移（仅数据层 `init_data.py` 调整） |

---

## 六、错误码登记（增量）

| code | 语义 | 场景 |
|------|------|------|
| 401 | 未登录/token 过期 | 现状保留 |
| **40301** | 无操作权限 | 本次新增 |

---

## 七、交付物清单

| 产物 | 位置 | 说明 |
|------|------|------|
| 权限守卫依赖 | `src/core/deps.py` | `require_permission` |
| 各模块路由挂载 | `src/modules/*/api.py` | 按 4.3 映射 |
| `users/me` 扩展 | `src/modules/user/` | 返回 roles + permissions |
| 权限码数据 | `init_data.py` | 4.1 字典 |
| 前端权限 Hook/服务 | `app/src/` | 4.5 |
| 后端测试 | `test/` | 4.7 |

---

## 八、实施顺序（供后续 Plan 参考）

1. 后端：`require_permission` + 单测
2. 后端：`users/me` 扩展 roles/permissions
3. `init_data.py` 权限码字典扩充 + 重绑角色
4. 后端：全模块路由挂权限（agent/model/prompt/knowledge/tool/user/role/permission）
5. 前端：权限服务 + Hook + 菜单/按钮显隐 + 40301 拦截
6. 验收：按 4.6 全表手工过一遍

---

## 九、智能助手（R3，占位）

本期**不实现**，仅锁定范围，避免后续返工：

- **目标形态**：平台内嵌对话助手，可基于已配置 Agent 对话（选择 Agent 即调 Agent 能力），支持多轮上下文
- **本期不做**：助手 UI、对话会话表、流式输出、助手自身的权限点（后续版本将引入 `assistant:*` 权限码与 `conversations` 相关表）
- **本期预留**（零成本约定，写在此处防止未来偏离）：
  - 权限码字典中不占用 `assistant` 前段之外的语义；后续版本按 4.1 同样规则扩展
  - `modules/` 下未来新增 `assistant` 模块目录，遵循五件套规范
- 触发实现的条件：Agent 模块对话链路（调模型）可用后

---

## 十、变更记录

| 日期 | 版本 | 变更 |
|------|------|------|
| 2026-03-19 ~ 03-20 | V1 | 见 PROJECT_SPEC.md 第十二章 |
| 2026-12-17 | V2 | 新增授权（权限点级接口鉴权）；认证定稿；智能助手占位；错误码 40301 |
