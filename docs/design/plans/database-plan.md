# 数据库设计计划书（database-plan）

> **给执行者：** 本计划要求逐任务实施，每一步用 `- [ ]` 复选框跟踪。
> **本阶段约束：只产出设计文档，不编写任何业务代码。**

**Goal:** 给出辰光Agent平台的**概念模型（类图）** 与 **物理模型（ER 模型）**，并锁定 RBAC 授权模块的数据设计（权限码字典、角色重绑、无 DDL 变更），作为实现与验收的数据库基线。

**Architecture:** 关系型数据库（本地默认 SQLite `chenguang.db`，可切 MySQL，SQLAlchemy 2.0 async + Alembic 迁移）；所有表继承 `BaseModel`（`id` 自增主键 + `created_at` + `updated_at`）。RBAC 采用经典三表 + 两张关联表模型。

**Tech Stack:** SQLAlchemy 2.0 (async, 类型化 `Mapped`) / aiosqlite / Alembic / MySQL(可选, asyncmy)；Pydantic v2 Schema 镜像。

**Spec:** `docs/prd/PROJECT_SPEC_V2.md`（§4 授权模块、§5 数据模型变更）、`docs/PROJECT_SPEC.md`（§5 数据模型速查）

---

## 1. Global Constraints（全局约束）

- 所有 ORM 模型继承 `src/core/base_model.py:BaseModel`，自动带 `id`（`BigInteger().with_variant(Integer, "sqlite")`，自增 PK）、`created_at`、`updated_at`（DB 维护）。
- 关联关系使用 `lazy="selectin"` 立即加载（`User.roles`、`Role.permissions`）。
- 表名小写下划线复数：`users` / `roles` / `permissions` / `user_roles` / `role_permissions`；业务表 `agents` / `agent_versions` / `model_providers` / `models` / `prompts` / `prompt_versions` / `knowledge_bases` / `documents` / `segments` / `tools`。
- 本次 V2 PRD §5 明确：**无表结构变更**，仅 `permissions`、`role_permissions` **数据层**变更；**不生成 Alembic 迁移**。
- 权限码 = `模块:操作`，`permissions.code` 唯一；禁止通配码（PRD §4.1）。
- 权限码定义唯一数据源 `init_data.py:PERM_DEFS`；数据初始化必须**幂等**（按 `code` 跳过已存在）。
- 外键删除策略沿用现状：级联删除表用 `ondelete="CASCADE"`，弱引用用 `ondelete="SET NULL"`（如 `agents.model_id`）。
- 本阶段只写文档，不写业务代码，不改 DDL。

---

## 2. Review Focus（最容易咬人的数据点）

1. **通配码清理**：旧 `agent:*` 等 5 条通配码已绑定在 `admin` 角色上；重绑时若只加新码不删旧码，`role_permissions` 会残留已删权限的外键 → 先解绑、再删权限、再绑新码。
2. **幂等重跑**：`init_data.py` 若按"表有数据就跳过"整体返回，则重跑后新增权限码不会写入 → 权限码种子需要**按 code 逐条 upsert**，不能只在空库时跑。
3. **多角色去重**：`GET /users/me` 的 `permissions` 是并集去重，不能只取第一个角色。
4. **代码/数据不一致（已决策）**：`user:update` 权限码在字典里，但现有 `users` 接口没有 `PUT /users/{id}` 实现 → 需求方已确认**实施阶段补充 `PUT /users/{id}` 接口**，字典与接口保持一致，无需删码。
5. **SQLite 自增**：新表必须继承 `BaseModel` 才会使用 `with_variant(Integer, "sqlite")`，直接写 `BigInteger` PK 在 SQLite 下不能自增。

---

## 3. 概念模型（类图）

### 3.1 RBAC 核心（本次变更范围）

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
    User "1..*" -- "1..*" Role : 拥有 (user_roles)
    Role "1..*" -- "0..*" Permission : 拥有 (role_permissions)
```

**业务规则**
- 一个用户可有 0..N 个角色；一个角色可有 0..N 个权限码。
- 有效权限 = 用户所有角色权限码的**并集**（去重）。
- `is_superuser=True` → 视作持有全量权限码（跳过校验）。
- `last_login` 在登录成功时更新（`AuthService.login`）。

### 3.2 业务域概念关系（平台全景，供索引）

```mermaid
classDiagram
    class ModelProvider { +int id / +str name / +str type / +str status / +str endpoint }
    class LLMModel { +int id / +str name / +str model_id / +int provider_id / +int context_length }
    class Agent { +int id / +str name / +str type / +str status / +int model_id / +json config }
    class AgentVersion { +int id / +int agent_id / +str version / +bool is_current }
    class Prompt { +int id / +str name / +str category / +text content / +json variables }
    class PromptVersion { +int id / +int prompt_id / +str version / +text content / +bool is_current }
    class KnowledgeBase { +int id / +str name / +str status / +int document_count }
    class Document { +int id / +int knowledge_base_id / +str file_name / +str status / +str minio_path }
    class Segment { +int id / +int knowledge_base_id / +int document_id / +text content / +int position }
    class Tool { +int id / +str name / +str type / +str status / +json function_definition }

    ModelProvider "1" --> "0..*" LLMModel : 提供
    LLMModel "1" --> "0..*" Agent : 被引用(model_id)
    Agent "1" --> "0..*" AgentVersion : 版本
    Prompt "1" --> "0..*" PromptVersion : 版本
    KnowledgeBase "1" --> "0..*" Document : 包含
    Document "1" --> "0..*" Segment : 分段
    KnowledgeBase "1" --> "0..*" Segment : 归属
```

> Agent 的 `config` JSON 内含引用的 Prompt / 知识库 / 工具配置（弱引用，无物理外键）。

---

## 4. 物理模型（ER 模型）

### 4.1 RBAC 表（本次相关，全部为已有结构，无 DDL 变更）

```mermaid
erDiagram
    USERS ||--o{ USER_ROLES : has
    ROLES ||--o{ USER_ROLES : has
    ROLES ||--o{ ROLE_PERMISSIONS : has
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : has

    USERS {
        bigint id PK "自增"
        string username UK "varchar(50) 索引"
        string email UK "varchar(100) 索引"
        string hashed_password "varchar(255) bcrypt"
        boolean is_active "默认 true"
        boolean is_superuser "默认 false"
        datetime last_login "可空"
        datetime created_at "server_default now()"
        datetime updated_at "onupdate now()"
    }
    ROLES {
        bigint id PK "自增"
        string code UK "varchar(100) admin/operator"
        string name "varchar(100)"
        string description "varchar(200) 可空"
        datetime created_at
        datetime updated_at
    }
    PERMISSIONS {
        bigint id PK "自增"
        string code UK "varchar(100) 模块:操作"
        string name "varchar(100)"
        string description "varchar(200) 可空"
        datetime created_at
        datetime updated_at
    }
    USER_ROLES {
        bigint user_id PK,FK "users.id ON DELETE CASCADE"
        bigint role_id PK,FK "roles.id ON DELETE CASCADE"
    }
    ROLE_PERMISSIONS {
        bigint role_id PK,FK "roles.id ON DELETE CASCADE"
        bigint permission_id PK,FK "permissions.id ON DELETE CASCADE"
    }
```

**索引/约束汇总**

| 表 | 约束 |
|----|------|
| `users` | PK `id`；UNIQUE `username`（index）；UNIQUE `email`（index） |
| `roles` | PK `id`；UNIQUE `code` |
| `permissions` | PK `id`；UNIQUE `code` |
| `user_roles` | 复合 PK (`user_id`,`role_id`)；FK→users/roles ON DELETE CASCADE（天然防重） |
| `role_permissions` | 复合 PK (`role_id`,`permission_id`)；FK→roles/permissions ON DELETE CASCADE |

### 4.2 业务表（沿用现状，本期不变更）

```mermaid
erDiagram
    MODEL_PROVIDERS ||--o{ MODELS : provides
    MODELS ||--o{ AGENTS : "model_id (SET NULL)"
    AGENTS ||--o{ AGENT_VERSIONS : has
    PROMPTS ||--o{ PROMPT_VERSIONS : has
    KNOWLEDGE_BASES ||--o{ DOCUMENTS : has
    DOCUMENTS ||--o{ SEGMENTS : has
    KNOWLEDGE_BASES ||--o{ SEGMENTS : has

    MODEL_PROVIDERS {
        bigint id PK
        string name "varchar(100)"
        string type "varchar(50) openai/anthropic/..."
        string status "varchar(50)"
        string endpoint "varchar(500)"
        text api_key "可空"
        string description "varchar(500) 可空"
        datetime created_at
        datetime updated_at
    }
    MODELS {
        bigint id PK
        string name "varchar(100)"
        string model_id "varchar(100)"
        bigint provider_id FK "model_providers.id CASCADE"
        string capabilities "varchar(500) 可空"
        int context_length
        string status "varchar(50)"
        decimal input_price "Numeric(10,6)"
        decimal output_price "Numeric(10,6)"
        string currency "varchar(10)"
        boolean is_default
        text description "可空"
        datetime created_at
        datetime updated_at
    }
    AGENTS {
        bigint id PK
        string name "varchar(200)"
        text description "可空"
        string type "varchar(50)"
        string status "varchar(50) 默认 draft"
        bigint model_id FK "models.id SET NULL 可空"
        json config "可空"
        decimal success_rate "Numeric(5,2)"
        int call_count_7d
        string version "varchar(50)"
        string created_by "varchar(100) 可空"
        datetime created_at
        datetime updated_at
    }
    AGENT_VERSIONS {
        bigint id PK
        bigint agent_id FK "agents.id CASCADE"
        string version "varchar(50)"
        json config "可空"
        string changelog "varchar(500) 可空"
        boolean is_current
        string published_by "varchar(100) 可空"
        datetime published_at "可空"
        datetime created_at
        datetime updated_at
    }
    PROMPTS {
        bigint id PK
        string name "varchar(200)"
        string description "varchar(500) 可空"
        string category "varchar(50)"
        json tags "可空"
        text content
        json variables "可空"
        string version "varchar(50)"
        string status "varchar(50)"
        string created_by "varchar(100) 可空"
        datetime created_at
        datetime updated_at
    }
    PROMPT_VERSIONS {
        bigint id PK
        bigint prompt_id FK "prompts.id CASCADE"
        string version "varchar(50)"
        text content
        string changelog "varchar(500) 可空"
        boolean is_current
        string published_by "varchar(100) 可空"
        datetime published_at "可空"
        datetime created_at
        datetime updated_at
    }
    KNOWLEDGE_BASES {
        bigint id PK
        string name "varchar(200)"
        string description "varchar(500) 可空"
        string status "varchar(50)"
        int document_count
        int segment_count
        string embedding_model "varchar(100)"
        string chunk_method "varchar(20)"
        int chunk_size
        int chunk_overlap
        string retrieval_strategy "varchar(20)"
        int top_k
        float similarity_threshold
        string created_by "varchar(100) 可空"
        datetime created_at
        datetime updated_at
    }
    DOCUMENTS {
        bigint id PK
        bigint knowledge_base_id FK "knowledge_bases.id CASCADE"
        string file_name "varchar(500)"
        string file_type "varchar(50)"
        string file_size "varchar(50) 可空"
        string minio_path "varchar(1000) 可空"
        string status "varchar(50)"
        int segment_count
        int word_count
        text error_message "可空"
        string uploaded_by "varchar(100) 可空"
        datetime processed_at "可空"
        datetime created_at
        datetime updated_at
    }
    SEGMENTS {
        bigint id PK
        bigint knowledge_base_id FK "knowledge_bases.id CASCADE"
        bigint document_id FK "documents.id CASCADE"
        int position
        text content
        int word_count
        int token_count
        int hit_count
        datetime created_at
        datetime updated_at
    }
    TOOLS {
        bigint id PK
        string name UK "varchar(200) 唯一"
        text description "可空"
        string type "varchar(50)"
        string status "varchar(50)"
        json config "可空"
        json function_definition "可空"
        int call_count_7d
        decimal success_rate "Numeric(5,2)"
        int avg_latency
        string created_by "varchar(100) 可空"
        datetime created_at
        datetime updated_at
    }
```

**表清单（15 张）**

| 领域 | 表 | 说明 |
|------|----|------|
| RBAC | `users` `roles` `permissions` `user_roles` `role_permissions` | 本次授权模块的数据对象 |
| 模型 | `model_providers` `models` | 供应商 → 模型 |
| Agent | `agents` `agent_versions` | 引用 `models.id`（SET NULL） |
| Prompt | `prompts` `prompt_versions` | 版本快照 |
| 知识库 | `knowledge_bases` `documents` `segments` | 文档级联删分段 |
| 工具 | `tools` | 名称唯一 |

> 注：V1 待实现模块中的 `conversations`、`api_keys`、`audit_logs`、`alert_rules`、`system_settings` 尚未建表；PRD V2 第九章明确「智能助手」相关 `conversations` 表在后续版本引入，本期不设计 DDL。

---

## 5. 本次数据变更设计（V2 PRD §5）

### 5.1 `permissions` 权限码字典（26 条，替换现有 12 条）

| 模块 | 权限码 | 名称（建议） |
|------|--------|--------------|
| agent | `agent:list` `agent:create` `agent:update` `agent:delete` `agent:control` `agent:version` | 查看Agent / 创建Agent / 修改Agent / 删除Agent / 启停发布回滚 / 版本查看 |
| model | `model:list` `model:manage` | 查看模型 / 模型管理（含供应商） |
| prompt | `prompt:list` `prompt:manage` | 查看Prompt / Prompt管理 |
| knowledge | `knowledge:list` `knowledge:manage` | 查看知识库 / 知识库管理 |
| tool | `tool:list` `tool:manage` | 查看工具 / 工具管理 |
| user | `user:list` `user:create` `user:update` `user:delete` `user:assign` | 查看用户 / 创建用户 / 修改用户 / 删除用户 / 分配角色 |
| role | `role:list` `role:create` `role:update` `role:delete` `role:assign` | 查看角色 / 创建角色 / 修改角色 / 删除角色 / 分配权限 |
| permission | `permission:list` `permission:manage` | 查看权限 / 权限管理 |

**废弃（旧 12 条中的通配码）**：`agent:*`、`model:*`、`prompt:*`、`knowledge:*`、`tool:*`。

### 5.2 角色绑定

| 角色 | 绑定权限 |
|------|----------|
| `admin`（管理员） | 全量 26 条 |
| `operator`（运营人员） | `user:list` `role:list` `permission:list` |

### 5.3 初始化与幂等（`init_data.py`）

```
1) 删除旧通配码：
   DELETE FROM role_permissions WHERE permission_id IN (SELECT id FROM permissions WHERE code IN ('agent:*', ...))
   DELETE FROM permissions WHERE code IN ('agent:*','model:*','prompt:*','knowledge:*','tool:*')
2) 按 code upsert 26 条权限（存在则更新 name/description，不存在则插入）
3) admin 角色：绑定 26 条中所有未绑定的（幂等 INSERT，复合主键防重）
4) operator 角色：确保只读 3 条已绑定
```

### 5.4 数据校验（验收查询）

- `SELECT COUNT(*) FROM permissions` → 26（不含通配码）
- `SELECT COUNT(*) FROM role_permissions rp JOIN roles r ON rp.role_id=r.id WHERE r.code='admin'` → 26
- `SELECT COUNT(*) FROM role_permissions rp JOIN roles r ON rp.role_id=r.id WHERE r.code='operator'` → 3
- `SELECT code FROM permissions WHERE code LIKE '%:*'` → 无 `*` 结尾

---

## 6. 任务分解

> 文档-only 阶段：`[x]` 已完成的设计条目，`[ ]` 留待实施。

### Task 1: RBAC 概念模型 + 物理模型

- [x] Step 1: 梳理 RBAC 实体与关系（§3.1、§4.1）
- [x] Step 2: 核对现有 ORM 字段/约束（`user/role/permission/model.py`）并输出 ER（§4.1）
- [ ] Step 3: 评审确认（用户审查）

### Task 2: 业务域 ER 模型

- [x] Step 1: 输出业务表 ER（§4.2，基于现有 `modules/*/model.py`）
- [ ] Step 2: 后续模块（智能助手）建表时在此增补 `conversations`/`messages` 设计

### Task 3: 权限码数据变更方案

- [x] Step 1: 26 条字典 + 角色绑定（§5.1、§5.2）
- [x] Step 2: 幂等清理/upsert 步骤（§5.3）与校验 SQL（§5.4）
- [ ] Step 3: 实施到 `init_data.py`（对应 `rbac-plan.md` Task 4）
- [ ] Step 4: 重跑 `init_data.py` 并执行 §5.4 校验 → 期望值全部吻合
- [ ] Step 5: 提交（commit 由用户指定）

### Task 4: 迁移策略确认

- [x] Step 1: 确认本次无 DDL → **不生成 Alembic 迁移**
- [ ] Step 2: 实施阶段已确认补 `PUT /users/{id}` 接口，仍无表结构变更，无需迁移
- [ ] Step 3: 交付

---

## 7. 依赖顺序与风险

```
Task 1/2（模型文档）→ Task 3（权限码数据方案）→ Task 4（迁移策略）→ 实施（rbac-plan Task 4）
```

| 风险 | 说明 | 缓解 |
|------|------|------|
| 通配码残留 | 只删权限不删 `role_permissions` → 外键错误/脏数据 | §5.3 步骤 1 先删关联 |
| 幂等失败 | 现有 `seed_auth` 按 User 计数跳过 → 重跑不生效 | 权限码种子拆成按 code upsert 的独立函数 |
| `user:update` 无接口 | 字典与接口不一致 | 已决策：实施阶段补 `PUT /users/{id}` 接口，字典保持不变 |
| SQLite 自增 | `BigInteger` 在 SQLite 不自增 | 一律继承 `BaseModel`（已含 variant） |
| 权限变更生效时延 | 前端不推送，改角色需重登录 | PRD 已明确，文档/提示语说明 |
