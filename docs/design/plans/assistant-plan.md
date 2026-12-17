# 智能助手模块计划书（assistant-plan）

> **给执行者：** 本计划要求逐任务实施，每一步用 `- [ ]` 复选框跟踪。
> **本阶段约束：只产出设计文档，不编写任何业务代码。**

**Goal:** 按 `PROJECT_SPEC_V2.md` §九「智能助手（R3，占位）」锁定范围与预留约定：本期**不实现**，仅明确目标形态、不做清单、预留规则与触发条件，防止后续版本返工。

**Architecture:** 前后端分离不变。规划：后端新增 `src/modules/assistant/`（五件套），复用已有 `Agent` 对话链路；前端新增对话页；权限码按 `模块:操作` 规则扩展 `assistant:*`。

**Tech Stack（规划）：** FastAPI + SQLAlchemy async + Pydantic（后端，同现有）；React 19 + TS + Vite（前端，PC）。

**Spec:** `docs/prd/PROJECT_SPEC_V2.md` §1.1（R3 占位）、§九（智能助手占位）

**状态：** 🚧 占位计划 —— **本次需求对齐与设计阶段不实施**。实现条件见 §5。

---

## 1. Global Constraints（全局约束）

- 本期**不实现**：助手 UI、对话会话表、流式输出、助手自身权限点（PRD §九）。
- 权限码规则延续 PRD §4.1：后续版本引入 `assistant:*` 权限码（如 `assistant:list`、`assistant:chat`），写入 `init_data.py:PERM_DEFS` 为唯一数据源；**本期不得**预占其他模块的权限码前段。
- 后端模块目录约定：`src/modules/assistant/`，遵循五件套 `model.py / schema.py / repository.py / service.py / api.py`，路由挂 `/api/v1` 前缀并注册到 `src/main.py`。
- 所有新接口默认需要：`Depends(get_current_user)` + `Depends(require_permission("assistant:..."))`（后端强校验，前端显隐仅为体验，PRD §1.2）。
- 权限模型为**权限点级**（不做行级/数据级权限，PRD §1.2）——助手对话历史如需"仅本人可见"属后续版本单独决策，不在本期承诺。
- 本阶段只写文档，不写业务代码；交付走 `rongchuang-review-commit-push` 流程。

---

## 2. Review Focus（占位阶段需守住、后续最可能返工的点）

1. **范围蔓延**：占位阶段不应出现助手 UI/表/接口代码 → PRD §九 明令本期不做。
2. **权限码抢占**：不得把 `assistant` 以外的语义放进权限码字典（PRD §九 预留约定）。
3. **真实 LLM 调用依赖**：设计上需依赖 Agent 模块的对话链路（调模型）可用后才触发实现——避免在模型调用未就绪时硬做前端壳。
4. **多轮上下文与流式输出**：后续实现需决定是 SSE 还是轮询；本期不锁定细节，但需在后续版本计划中显式决策。
5. **对话表与现有「对话日志」页的关系**：PRD V1 待办里已有「对话日志」（只读分析）；助手新产生的会话需区分"助手实时对话"与"日志分析记录"的数据归属——后续版本前需对齐。

---

## 3. 架构设计（预留）

### 3.1 目标形态（PRD §九 原文要点）

> 平台内嵌对话助手，可基于已配置 Agent 对话（选择 Agent 即调 Agent 能力），支持多轮上下文。

### 3.2 规划模块结构（不实施）

```
src/modules/assistant/      # 后续版本新建，遵循五件套
├── model.py                # （后续）会话/消息表，继承 BaseModel
├── schema.py               # AssistantChatRequest / AssistantMessageRead
├── repository.py
├── service.py              # 调用 Agent 对话能力（复用 agent 模块）
└── api.py                  # 挂 /api/v1/assistants 等路由 + 权限守卫
app/src/pages/assistant/    # 后续版本新建；DashboardLayout 增加菜单（权限 assistant:list）
```

### 3.3 权限码预留（不写入本期 `PERM_DEFS`）

| 权限码（规划） | 说明 |
|----------------|------|
| `assistant:list` | 查看助手入口/会话列表 |
| `assistant:chat` | 发起对话 |

> 本期 `init_data.py` 的 26 条字典中**不包含** `assistant:*`（PRD §九：本期不做助手自身的权限点）。

### 3.4 前端入口预留

- 菜单项「智能助手」本期**不加入** `DashboardLayout`。
- 后续版本挂权限码 `assistant:list` 显隐，与现有 RBAC 权限 Hook 复用。

---

## 4. UI 设计（后续版本规划草案，不产出原型）

- 后续原型文件建议命名：`docs/ui/v12_assistant.html`（HTML + CSS + JavaScript）。
- 草案布局（仅记录，不实施）：左侧 Agent 选择器（下拉）→ 中部对话消息列表（用户/助手气泡）→ 底部输入框 + 发送按钮；流式输出占位动画。
- 本期**不产出**该原型。

---

## 5. 数据库设计（预留）

### 5.1 概念模型（类图）

```mermaid
classDiagram
    class Agent {
        +int id
        +str name
        +str status
    }
    class AssistantConversation {
        <<后续版本引入>>
        +int id
        +int agent_id
        +int user_id
        +str title
        +datetime created_at
    }
    class AssistantMessage {
        <<后续版本引入>>
        +int id
        +int conversation_id
        +str role "user/assistant"
        +text content
        +datetime created_at
    }
    Agent "1" --> "0..*" AssistantConversation : 基于
    User "1" --> "0..*" AssistantConversation : 拥有
    AssistantConversation "1" --> "0..*" AssistantMessage : 包含
```

### 5.2 物理模型（ER 模型，后续版本）

```mermaid
erDiagram
    AGENTS ||--o{ ASSISTANT_CONVERSATIONS : based_on
    USERS ||--o{ ASSISTANT_CONVERSATIONS : owns
    ASSISTANT_CONVERSATIONS ||--o{ ASSISTANT_MESSAGES : has

    ASSISTANT_CONVERSATIONS {
        bigint id PK
        bigint agent_id FK "agents.id SET NULL 可空"
        bigint user_id FK "users.id CASCADE"
        string title "varchar(200)"
        datetime created_at
        datetime updated_at
    }
    ASSISTANT_MESSAGES {
        bigint id PK
        bigint conversation_id FK "assistant_conversations.id CASCADE"
        string role "varchar(20) user/assistant"
        text content
        datetime created_at
        datetime updated_at
    }
```

> 以上表结构为**后续版本**的设计预留（PRD §九 明确"本期不做对话会话表"）。本期**不建表、不生成 Alembic 迁移**。

---

## 6. 任务分解（占位确认）

### Task 1: 占位范围确认

- [x] Step 1: 锁定目标形态、不做清单、预留约定（§1、§3）
- [x] Step 2: 写入 PRD §九 并记录到本计划书
- [ ] Step 3: 用户审查确认占位边界（后续版本再展开）

### Task 2: 触发条件检查（后续）

- [ ] Step 1: 确认「Agent 模块对话链路（调模型）可用」（PRD §九 触发条件）
- [ ] Step 2: 达到条件后，基于 PRD §九 与本计划书 §3 起草 `assistant` 详细实施计划（含权限码 `assistant:*`）
- [ ] Step 3: 交付

---

## 7. 依赖与风险

- **硬依赖**：Agent 对话链路可用（当前 Agent 模块仅 CRUD/版本/启停，未实现真实模型调用 → 触发条件未满足）。
- **未决事项**（留待后续版本）：流式输出方案（SSE/轮询）、是否需 `assistant:*` 权限码分级、助手会话与「对话日志」模块的数据关系、是否支持多轮上下文持久化。
