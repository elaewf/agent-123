/* ==========================================================================
   辰光 Agent 平台 · 原型共享数据
   说明：以经典脚本方式挂载到 window.CG_DATA，便于直接双击打开 HTML
         （无需 HTTP 服务，避免 file:// 下的模块跨域限制）
   ========================================================================== */

(function (global) {
  'use strict';

  global.CG_DATA = {

    /* ---- 当前登录用户（超管） ------------------------------------------ */
    currentUser: {
      name: '林致远',
      account: 'admin',
      role: '超级管理员',
      initial: '林',
      isSuperuser: true
    },

    /* ---- 运营人员（权限对照页演示用，PRD §3.1 三种身份之一） -------------- */
    operatorUser: {
      name: '陈思远',
      account: 'chensiyuan',
      role: '运营人员',
      initial: '陈',
      isSuperuser: false
    },

    /* ---- 侧栏导航（与 PRD 7.2 路由清单一致） --------------------------- */
    nav: [
      { key: 'dashboard', label: '工作台', href: 'dashboard.html', icon: 'grid' },
      { group: '智能体' },
      { key: 'agents', label: 'Agent 管理', href: 'agents.html', icon: 'spark' },
      { key: 'models', label: '模型管理', href: 'models.html', icon: 'chip' },
      { key: 'prompts', label: 'Prompt 管理', href: 'prompts.html', icon: 'quote' },
      { group: '知识与工具' },
      { key: 'kb', label: '知识库', href: 'knowledge.html', icon: 'book' },
      { key: 'tools', label: '工具管理', href: 'tools.html', icon: 'wrench' },
      { group: '运营分析' },
      { key: 'conversations', label: '对话日志', href: 'conversations.html', icon: 'chat' },
      { key: 'analytics', label: '数据统计', href: 'analytics.html', icon: 'chart' },
      { group: '平台治理' },
      { key: 'system', label: '系统管理', href: 'system.html', icon: 'shield' },
      { key: 'authz', label: '权限视图', href: 'authz.html', icon: 'lock' }
    ],

    /* ---- 工作台指标 ----------------------------------------------------- */
    dashStats: [
      { label: '今日调用量', value: '48,216', unit: '次', delta: '+12.4%', dir: 'up', note: '较昨日' },
      { label: 'Token 消耗', value: '26.4', unit: 'M', delta: '+8.1%', dir: 'up', note: '较昨日' },
      { label: '费用估算', value: '1,842', unit: '元', delta: '-3.2%', dir: 'down', note: '较昨日' },
      { label: '活跃 Agent', value: '12', unit: '/ 16', delta: '持平', dir: 'flat', note: '近 7 天' }
    ],

    /* ---- 编排链路（签名元素：平台的真实结构） --------------------------- */
    chain: [
      { label: '模型', detail: '10 个可用', count: 10, status: 'ok' },
      { label: 'Prompt', detail: '10 个模板', count: 10, status: 'ok' },
      { label: '知识库', detail: '8 个库 · 2.1 万分段', count: 8, status: 'ok' },
      { label: '工具', detail: '8 个已注册', count: 8, status: 'ok' },
      { label: 'Agent', detail: '12 个运行中', count: 12, status: 'warn' }
    ],

    /* ---- 近 14 天趋势 --------------------------------------------------- */
    trend: [
      { day: '12-05', calls: 31200, cost: 1260 },
      { day: '12-06', calls: 34180, cost: 1382 },
      { day: '12-07', calls: 28940, cost: 1174 },
      { day: '12-08', calls: 36210, cost: 1466 },
      { day: '12-09', calls: 39480, cost: 1588 },
      { day: '12-10', calls: 33150, cost: 1341 },
      { day: '12-11', calls: 30620, cost: 1248 },
      { day: '12-12', calls: 41730, cost: 1684 },
      { day: '12-13', calls: 44260, cost: 1791 },
      { day: '12-14', calls: 38090, cost: 1533 },
      { day: '12-15', calls: 40120, cost: 1612 },
      { day: '12-16', calls: 45680, cost: 1834 },
      { day: '12-17', calls: 47150, cost: 1896 },
      { day: '12-18', calls: 48216, cost: 1842 }
    ],

    /* ---- Agent 调用排行 ------------------------------------------------- */
    topAgents: [
      { name: '客服工单分诊助手', calls: 12480, share: 100, cost: '486.2', rate: '98.6%' },
      { name: '合同条款审阅', calls: 8930, share: 72, cost: '612.8', rate: '96.1%' },
      { name: '营销文案生成', calls: 7240, share: 58, cost: '214.5', rate: '99.2%' },
      { name: '研发知识问答', calls: 5610, share: 45, cost: '178.9', rate: '94.7%' },
      { name: '财务报销预审', calls: 4180, share: 33, cost: '96.4', rate: '97.8%' }
    ],

    /* ---- 平台告警 ------------------------------------------------------- */
    alerts: [
      { level: 'warn', title: '模型响应延迟升高', detail: 'glm-4 近 1 小时 P95 延迟 3.8s，高于阈值 2.5s', time: '18 分钟前' },
      { level: 'info', title: '知识库重建完成', detail: '「产品手册 V3.2」已完成向量化，共 1,246 个分段', time: '1 小时前' },
      { level: 'warn', title: '工具调用失败率上升', detail: 'CRM 客户档案失败率 6.2%，建议检查上游接口凭证', time: '3 小时前' },
      { level: 'info', title: '额度提醒', detail: 'DeepSeek 供应商本月额度已使用 78%', time: '昨天 21:40' }
    ],

    /* ---- 供应商 --------------------------------------------------------- */
    providers: [
      { name: 'OpenAI', type: 'openai', endpoint: 'https://api.openai.com/v1', status: 'ok', models: 6 },
      { name: 'Anthropic', type: 'anthropic', endpoint: 'https://api.anthropic.com/v1', status: 'ok', models: 4 },
      { name: '阿里云百炼', type: 'aliyun', endpoint: 'https://dashscope.aliyuncs.com', status: 'ok', models: 5 },
      { name: '智谱 AI', type: 'custom', endpoint: 'https://open.bigmodel.cn/api/paas/v4', status: 'ok', models: 3 },
      { name: '本地推理集群', type: 'local', endpoint: 'http://10.20.8.14:8000/v1', status: 'warn', models: 2 }
    ],

    /* ---- 模型 ----------------------------------------------------------- */
    models: [
      { name: 'GPT-4o', modelId: 'gpt-4o', provider: 'OpenAI', caps: ['function_call', 'vision', 'streaming'], ctx: '128,000', inPrice: 5.0, outPrice: 15.0, status: 'ok', def: true },
      { name: 'GPT-4o mini', modelId: 'gpt-4o-mini', provider: 'OpenAI', caps: ['function_call', 'streaming'], ctx: '128,000', inPrice: 0.15, outPrice: 0.6, status: 'ok', def: false },
      { name: 'Claude 3.5 Sonnet', modelId: 'claude-3-5-sonnet-20241022', provider: 'Anthropic', caps: ['function_call', 'streaming'], ctx: '200,000', inPrice: 3.0, outPrice: 15.0, status: 'ok', def: false },
      { name: 'Claude 3.5 Haiku', modelId: 'claude-3-5-haiku-20241022', provider: 'Anthropic', caps: ['streaming'], ctx: '200,000', inPrice: 0.8, outPrice: 4.0, status: 'ok', def: false },
      { name: '通义千问 Qwen-Max', modelId: 'qwen-max', provider: '阿里云百炼', caps: ['function_call', 'streaming'], ctx: '32,000', inPrice: 0.8, outPrice: 2.0, status: 'ok', def: false },
      { name: '通义千问 Qwen-Plus', modelId: 'qwen-plus', provider: '阿里云百炼', caps: ['function_call', 'streaming'], ctx: '128,000', inPrice: 0.28, outPrice: 0.92, status: 'ok', def: false },
      { name: '智谱 GLM-4', modelId: 'glm-4', provider: '智谱 AI', caps: ['function_call', 'streaming'], ctx: '128,000', inPrice: 1.0, outPrice: 1.0, status: 'warn', def: false },
      { name: '智谱 GLM-4-Flash', modelId: 'glm-4-flash', provider: '智谱 AI', caps: ['streaming'], ctx: '128,000', inPrice: 0.05, outPrice: 0.05, status: 'ok', def: false },
      { name: 'DeepSeek Chat', modelId: 'deepseek-chat', provider: '本地推理集群', caps: ['function_call', 'streaming'], ctx: '64,000', inPrice: 0.05, outPrice: 0.28, status: 'ok', def: false },
      { name: 'DeepSeek Coder', modelId: 'deepseek-coder', provider: '本地推理集群', caps: ['function_call', 'streaming'], ctx: '128,000', inPrice: 0.14, outPrice: 0.28, status: 'idle', def: false }
    ],

    /* ---- Agent ---------------------------------------------------------- */
    agents: [
      { name: '客服工单分诊助手', type: '对话型', status: 'ok', model: 'GPT-4o', prompt: '工单分诊-标准版', kb: '售后知识库', tools: 3, rate: '98.6%', calls: 12480, version: 'v2.4' },
      { name: '合同条款审阅', type: '分析型', status: 'ok', model: 'Claude 3.5 Sonnet', prompt: '合同审阅-严谨版', kb: '法务条款库', tools: 2, rate: '96.1%', calls: 8930, version: 'v3.1' },
      { name: '营销文案生成', type: '创意型', status: 'ok', model: 'Qwen-Max', prompt: '文案生成-电商版', kb: '品牌语料库', tools: 1, rate: '99.2%', calls: 7240, version: 'v1.8' },
      { name: '研发知识问答', type: '对话型', status: 'ok', model: 'GPT-4o mini', prompt: '技术问答-简明版', kb: '研发文档库', tools: 4, rate: '94.7%', calls: 5610, version: 'v2.0' },
      { name: '财务报销预审', type: '分析型', status: 'draft', model: 'GLM-4', prompt: '报销规则-合规版', kb: '财务制度库', tools: 2, rate: '—', calls: 4180, version: 'v0.9' },
      { name: '招聘简历初筛', type: '分析型', status: 'ok', model: 'DeepSeek Chat', prompt: '简历初筛-岗位匹配', kb: '岗位说明书库', tools: 1, rate: '92.3%', calls: 3120, version: 'v1.2' },
      { name: '运维故障定位', type: '工作流型', status: 'warn', model: 'Qwen-Plus', prompt: '故障定位-排障树', kb: '运维手册库', tools: 5, rate: '89.4%', calls: 2260, version: 'v1.5' },
      { name: '会议纪要整理', type: '创意型', status: 'idle', model: 'Claude 3.5 Haiku', prompt: '纪要整理-要点式', kb: '—', tools: 0, rate: '97.1%', calls: 1840, version: 'v1.0' },
      { name: '政策解读助手', type: '对话型', status: 'ok', model: 'Claude 3.5 Haiku', prompt: '政策解读-通俗版', kb: '政策文件库', tools: 0, rate: '95.5%', calls: 1520, version: 'v1.3' },
      { name: '数据口径澄清', type: '对话型', status: 'ok', model: 'GPT-4o', prompt: '指标口径-定义式', kb: '指标字典库', tools: 2, rate: '93.8%', calls: 1180, version: 'v2.1' },
      { name: '售前方案草拟', type: '创意型', status: 'draft', model: 'Qwen-Plus', prompt: '方案草拟-行业版', kb: '方案模板库', tools: 1, rate: '—', calls: 640, version: 'v0.7' },
      { name: '舆情摘要推送', type: '工作流型', status: 'idle', model: 'GLM-4-Flash', prompt: '舆情摘要-日报式', kb: '舆情语料库', tools: 3, rate: '96.8%', calls: 520, version: 'v1.1' }
    ],

    /* ---- Agent 版本 ----------------------------------------------------- */
    agentVersions: [
      { version: 'v2.4', change: '接入 CRM 档案工具，调整分诊优先级规则', by: '李文博', at: '2026-12-18 08:52', current: true },
      { version: 'v2.3', change: '提示词改用工单分诊-标准版 v2.3', by: '李文博', at: '2026-12-15 15:20', current: false },
      { version: 'v2.2', change: '知识库切换为售后知识库并重建索引', by: '林致远', at: '2026-12-11 10:08', current: false },
      { version: 'v2.1', change: '新增敏感词检测工具', by: '王浩然', at: '2026-12-05 17:44', current: false }
    ],

    /* ---- Prompt --------------------------------------------------------- */
    prompts: [
      { name: '工单分诊-标准版', category: '客服', version: 'v2.3', vars: 5, tags: ['分类', '优先级'], status: 'ok', usage: 12480 },
      { name: '合同审阅-严谨版', category: '法务', version: 'v3.0', vars: 8, tags: ['风险', '条款'], status: 'ok', usage: 8930 },
      { name: '文案生成-电商版', category: '营销', version: 'v1.7', vars: 6, tags: ['种草', '标题'], status: 'ok', usage: 7240 },
      { name: '技术问答-简明版', category: '研发', version: 'v2.0', vars: 3, tags: ['RAG'], status: 'ok', usage: 5610 },
      { name: '报销规则-合规版', category: '财务', version: 'v0.9', vars: 4, tags: ['合规'], status: 'draft', usage: 4180 },
      { name: '简历初筛-岗位匹配', category: '人力', version: 'v1.2', vars: 7, tags: ['打分'], status: 'ok', usage: 3120 },
      { name: '故障定位-排障树', category: '运维', version: 'v1.4', vars: 9, tags: ['步骤'], status: 'warn', usage: 2260 },
      { name: '纪要整理-要点式', category: '通用', version: 'v1.0', vars: 2, tags: ['摘要'], status: 'ok', usage: 1840 },
      { name: '政策解读-通俗版', category: '通用', version: 'v1.3', vars: 4, tags: ['改写'], status: 'ok', usage: 1520 },
      { name: '指标口径-定义式', category: '数据', version: 'v2.1', vars: 5, tags: ['口径'], status: 'ok', usage: 1180 }
    ],

    /* ---- 知识库 --------------------------------------------------------- */
    knowledgeBases: [
      { name: '售后知识库', desc: '退换货、保修、安装与常见故障处理', embedding: 'text-embedding-3-large', docs: 86, segments: 4218, status: 'ok', size: '312 MB' },
      { name: '法务条款库', desc: '合同模板、法条释义与历史审阅意见', embedding: 'text-embedding-3-large', docs: 42, segments: 2860, status: 'ok', size: '198 MB' },
      { name: '研发文档库', desc: '架构设计、接口文档与故障复盘', embedding: 'bge-large-zh', docs: 128, segments: 6740, status: 'ok', size: '486 MB' },
      { name: '品牌语料库', desc: '品牌调性、优秀文案与禁用词表', embedding: 'bge-large-zh', docs: 34, segments: 1520, status: 'ok', size: '76 MB' },
      { name: '产品手册 V3.2', desc: '产品功能说明与操作指引', embedding: 'text-embedding-3-large', docs: 21, segments: 1246, status: 'info', size: '128 MB' },
      { name: '财务制度库', desc: '报销标准、审批权限与预算口径', embedding: 'bge-large-zh', docs: 18, segments: 940, status: 'ok', size: '52 MB' },
      { name: '岗位说明书库', desc: '各岗位职责、能力模型与面试题库', embedding: 'bge-large-zh', docs: 26, segments: 1180, status: 'ok', size: '64 MB' },
      { name: '运维手册库', desc: '部署流程、应急预案与巡检清单', embedding: 'bge-large-zh', docs: 39, segments: 2140, status: 'warn', size: '142 MB' }
    ],

    /* ---- 文档 ----------------------------------------------------------- */
    documents: [
      { name: '退换货政策（2026 版）.pdf', type: 'pdf', segments: 186, words: 42800, status: 'ok', at: '2026-12-14 10:22' },
      { name: '常见故障排查手册.docx', type: 'docx', segments: 242, words: 61500, status: 'ok', at: '2026-12-13 16:08' },
      { name: '安装视频文字稿.md', type: 'md', segments: 96, words: 18400, status: 'ok', at: '2026-12-12 09:41' },
      { name: '保修条款细则.pdf', type: 'pdf', segments: 74, words: 15200, status: 'ok', at: '2026-12-11 14:30' },
      { name: '客服话术规范.csv', type: 'csv', segments: 128, words: 8600, status: 'ok', at: '2026-12-10 11:05' },
      { name: '海外售后政策.html', type: 'html', segments: 58, words: 11200, status: 'info', at: '2026-12-18 08:12' },
      { name: '备件清单 2025.xlsx', type: 'xlsx', segments: 0, words: 0, status: 'warn', at: '2026-12-18 08:15' }
    ],

    /* ---- 分段 ----------------------------------------------------------- */
    segments: [
      { pos: 12, content: '自签收之日起 7 日内，商品未拆封且不影响二次销售的，可申请无理由退货。退回运费由用户承担。', words: 48, tokens: 62, hits: 284 },
      { pos: 13, content: '商品存在质量问题需退货的，自签收之日起 15 日内可申请，往返运费均由平台承担，需上传故障照片凭证。', words: 56, tokens: 71, hits: 412 },
      { pos: 14, content: '大家电类目安装后不支持无理由退货；如因安装导致的外观损伤，需在签收 48 小时内提交报备。', words: 52, tokens: 68, hits: 176 },
      { pos: 15, content: '定制类商品（刻字、改色、特殊尺寸）一经下单即进入生产，不支持无理由退货，质量问题除外。', words: 49, tokens: 64, hits: 98 },
      { pos: 16, content: '退款将在审核通过后 1-3 个工作日退回原支付渠道；使用优惠券的订单按实付金额退款。', words: 47, tokens: 61, hits: 331 }
    ],

    /* ---- 工具 ----------------------------------------------------------- */
    tools: [
      { name: '工单查询', type: 'HTTP API', desc: '按工单号或客户手机号查询工单状态', calls: 18420, rate: '99.4%', latency: '182 ms', status: 'ok' },
      { name: '订单核验', type: 'HTTP API', desc: '校验订单号与收货信息一致性', calls: 12680, rate: '98.8%', latency: '204 ms', status: 'ok' },
      { name: 'CRM 客户档案', type: 'HTTP API', desc: '读取客户等级、历史工单与投诉记录', calls: 8940, rate: '93.8%', latency: '412 ms', status: 'warn' },
      { name: '汇率换算', type: '内置函数', desc: '按当日中间价换算多币种金额', calls: 5620, rate: '100%', latency: '12 ms', status: 'ok' },
      { name: 'PDF 文本抽取', type: '自定义函数', desc: '从上传的 PDF 中抽取正文与表格', calls: 4180, rate: '97.2%', latency: '1.24 s', status: 'ok' },
      { name: '敏感词检测', type: '内置函数', desc: '按词表检测输出内容合规性', calls: 32860, rate: '99.9%', latency: '8 ms', status: 'ok' },
      { name: '发票验真', type: 'HTTP API', desc: '对接税务平台校验发票真伪', calls: 2140, rate: '95.1%', latency: '860 ms', status: 'ok' },
      { name: '知识库检索', type: '内置函数', desc: '按语义检索指定知识库分段', calls: 24610, rate: '99.1%', latency: '146 ms', status: 'ok' }
    ],

    /* ---- 对话日志 ------------------------------------------------------- */
    conversations: [
      { id: 'CV-20261218-0842', agent: '客服工单分诊助手', user: '张敏', turns: 6, tokens: 4820, cost: '0.19', dur: '18s', score: '满意', status: 'ok', at: '2026-12-18 09:12' },
      { id: 'CV-20261218-0839', agent: '合同条款审阅', user: '李文博', turns: 3, tokens: 12400, cost: '0.62', dur: '34s', score: '满意', status: 'ok', at: '2026-12-18 09:05' },
      { id: 'CV-20261218-0831', agent: '研发知识问答', user: '陈思远', turns: 8, tokens: 3260, cost: '0.08', dur: '22s', score: '一般', status: 'ok', at: '2026-12-18 08:58' },
      { id: 'CV-20261218-0824', agent: '运维故障定位', user: '王浩然', turns: 12, tokens: 9840, cost: '0.31', dur: '1m 12s', score: '—', status: 'warn', at: '2026-12-18 08:47' },
      { id: 'CV-20261218-0816', agent: '营销文案生成', user: '刘雨桐', turns: 2, tokens: 1840, cost: '0.05', dur: '9s', score: '满意', status: 'ok', at: '2026-12-18 08:36' },
      { id: 'CV-20261218-0808', agent: '财务报销预审', user: '赵雪', turns: 4, tokens: 2640, cost: '0.07', dur: '15s', score: '满意', status: 'ok', at: '2026-12-18 08:24' },
      { id: 'CV-20261217-1902', agent: '客服工单分诊助手', user: '孙倩', turns: 5, tokens: 3980, cost: '0.16', dur: '21s', score: '不满意', status: 'warn', at: '2026-12-17 19:41' },
      { id: 'CV-20261217-1884', agent: '招聘简历初筛', user: '周牧', turns: 2, tokens: 8420, cost: '0.11', dur: '27s', score: '满意', status: 'ok', at: '2026-12-17 18:12' },
      { id: 'CV-20261217-1871', agent: '政策解读助手', user: '吴桐', turns: 4, tokens: 2140, cost: '0.06', dur: '13s', score: '满意', status: 'ok', at: '2026-12-17 17:28' }
    ],

    /* ---- 对话链路追踪 --------------------------------------------------- */
    trace: [
      { step: '接收请求', detail: 'channel=web，user=张敏，session=CV-...0842', ms: 12, status: 'ok' },
      { step: '知识库检索', detail: '售后知识库 · top_k=5 · 命中 5 个分段', ms: 146, status: 'ok' },
      { step: '工具调用', detail: '工单查询(orderNo=SO-20261218-3312)', ms: 182, status: 'ok' },
      { step: '提示词构建', detail: '工单分诊-标准版 v2.3 · 注入 5 个变量', ms: 8, status: 'ok' },
      { step: '模型调用', detail: 'GPT-4o · 输入 3,240 / 输出 1,580 tokens', ms: 2410, status: 'ok' },
      { step: '响应返回', detail: '首字延迟 640 ms，共 3 段', ms: 640, status: 'warn' }
    ],

    /* ---- 对话消息 ------------------------------------------------------- */
    messages: [
      { role: 'user', text: '订单 SO-20261218-3312 客户要退货，说屏幕有亮点，怎么处理？', at: '09:12:04' },
      { role: 'assistant', text: '已核对该订单：签收时间 2026-12-16，商品为 55 英寸电视，属于质量问题场景。', at: '09:12:11', cite: '退换货政策（2026 版）.pdf · 分段 13' },
      { role: 'assistant', text: '处理建议：① 指引客户在 15 日内提交退货申请并上传亮点照片；② 往返运费由平台承担；③ 该订单已安装，需提醒客户保留原包装以便物流回收。', at: '09:12:22', cite: '常见故障排查手册.docx · 分段 41' }
    ],

    /* ---- 系统管理：用户 / 角色 / 权限 ---------------------------------- */
    users: [
      { username: 'admin', name: '林致远', email: 'admin@chenguang.ai', roles: ['admin'], status: 'ok', last: '2026-12-18 09:02' },
      { username: 'liwenbo', name: '李文博', email: 'liwenbo@chenguang.ai', roles: ['operator'], status: 'ok', last: '2026-12-18 08:41' },
      { username: 'zhangmin', name: '张敏', email: 'zhangmin@chenguang.ai', roles: ['operator'], status: 'ok', last: '2026-12-17 18:22' },
      { username: 'chensiyuan', name: '陈思远', email: 'chensiyuan@chenguang.ai', roles: ['operator'], status: 'ok', last: '2026-12-17 16:05' },
      { username: 'wanghaoran', name: '王浩然', email: 'wanghaoran@chenguang.ai', roles: ['operator'], status: 'ok', last: '2026-12-17 11:38' },
      { username: 'zhaoxue', name: '赵雪', email: 'zhaoxue@chenguang.ai', roles: ['operator'], status: 'idle', last: '2026-12-12 10:14' }
    ],

    roles: [
      { code: 'admin', name: '管理员', desc: '持有全部 26 条权限码', perms: 26, users: 1, system: true },
      { code: 'operator', name: '运营人员', desc: '仅持有只读类权限码，可查看列表与详情', perms: 3, users: 5, system: false }
    ],

    permissions: [
      { m: 'agent', code: 'agent:list', name: '查看 Agent' },
      { m: 'agent', code: 'agent:create', name: '创建 Agent' },
      { m: 'agent', code: 'agent:update', name: '修改 Agent' },
      { m: 'agent', code: 'agent:delete', name: '删除 Agent' },
      { m: 'agent', code: 'agent:control', name: '启停 / 发布 / 回滚' },
      { m: 'agent', code: 'agent:version', name: '查看 Agent 版本' },
      { m: 'model', code: 'model:list', name: '查看模型' },
      { m: 'model', code: 'model:manage', name: '模型与供应商管理' },
      { m: 'prompt', code: 'prompt:list', name: '查看 Prompt' },
      { m: 'prompt', code: 'prompt:manage', name: 'Prompt 管理' },
      { m: 'knowledge', code: 'knowledge:list', name: '查看知识库' },
      { m: 'knowledge', code: 'knowledge:manage', name: '知识库管理' },
      { m: 'tool', code: 'tool:list', name: '查看工具' },
      { m: 'tool', code: 'tool:manage', name: '工具管理' },
      { m: 'user', code: 'user:list', name: '查看用户' },
      { m: 'user', code: 'user:create', name: '创建用户' },
      { m: 'user', code: 'user:update', name: '修改用户' },
      { m: 'user', code: 'user:delete', name: '删除用户' },
      { m: 'user', code: 'user:assign', name: '分配用户角色' },
      { m: 'role', code: 'role:list', name: '查看角色' },
      { m: 'role', code: 'role:create', name: '创建角色' },
      { m: 'role', code: 'role:update', name: '修改角色' },
      { m: 'role', code: 'role:delete', name: '删除角色' },
      { m: 'role', code: 'role:assign', name: '分配角色权限' },
      { m: 'permission', code: 'permission:list', name: '查看权限' },
      { m: 'permission', code: 'permission:manage', name: '权限管理' }
    ],

    audit: [
      { at: '2026-12-18 09:14', user: '林致远', action: '修改角色权限', module: '角色管理', target: 'operator', ip: '10.20.6.31' },
      { at: '2026-12-18 08:52', user: '李文博', action: '发布 Agent 版本', module: 'Agent 管理', target: '客服工单分诊助手 v2.4', ip: '10.20.6.55' },
      { at: '2026-12-18 08:20', user: '林致远', action: '创建用户', module: '用户管理', target: 'zhaoxue', ip: '10.20.6.31' },
      { at: '2026-12-17 18:40', user: '王浩然', action: '上传知识库文档', module: '知识库', target: '运维手册库 / 巡检清单.pdf', ip: '10.20.7.02' },
      { at: '2026-12-17 16:12', user: '张敏', action: '启用工具', module: '工具管理', target: '发票验真', ip: '10.20.6.77' },
      { at: '2026-12-17 11:05', user: '林致远', action: '修改系统设置', module: '系统管理', target: '默认模型 → GPT-4o', ip: '10.20.6.31' }
    ],

    alertRules: [
      { name: '模型延迟超阈值', metric: 'P95 延迟', op: '>', threshold: '2.5 s', duration: '5 分钟', status: 'ok' },
      { name: '工具失败率偏高', metric: '失败率', op: '>', threshold: '5%', duration: '10 分钟', status: 'ok' },
      { name: '单日费用超预算', metric: '日费用', op: '>', threshold: '2,500 元', duration: '当日', status: 'warn' },
      { name: '知识库索引失败', metric: '失败文档数', op: '≥', threshold: '1', duration: '即时', status: 'ok' }
    ],

    apiKeys: [
      { name: '内部服务调用', prefix: 'cg-sk-9f2a', perms: ['agent:list', 'agent:control'], rate: '600 / min', calls: 128420, status: 'ok', at: '2026-11-02' },
      { name: '数据看板只读', prefix: 'cg-sk-71bd', perms: ['agent:list', 'model:list'], rate: '120 / min', calls: 31840, status: 'ok', at: '2026-11-18' },
      { name: '外部合作方-华东', prefix: 'cg-sk-4e08', perms: ['agent:list'], rate: '60 / min', calls: 6240, status: 'idle', at: '2026-12-06' }
    ],

    /* ---- 费用分析 ------------------------------------------------------- */
    costByModel: [
      { model: 'GPT-4o', cost: 682.4, calls: 12480, share: 100 },
      { model: 'Claude 3.5 Sonnet', cost: 512.8, calls: 8930, share: 75 },
      { model: 'Qwen-Max', cost: 246.5, calls: 7240, share: 36 },
      { model: 'GPT-4o mini', cost: 178.9, calls: 5610, share: 26 },
      { model: 'DeepSeek Chat', cost: 96.4, calls: 3120, share: 14 },
      { model: 'GLM-4-Flash', cost: 48.2, calls: 4180, share: 7 }
    ],

    /* ---- 效果评估 ------------------------------------------------------- */
    evaluation: [
      { agent: '客服工单分诊助手', samples: 240, relevance: '4.6', accuracy: '4.7', style: '4.5', ok: '96.2%' },
      { agent: '合同条款审阅', samples: 180, relevance: '4.4', accuracy: '4.6', style: '4.2', ok: '93.4%' },
      { agent: '营销文案生成', samples: 160, relevance: '4.7', accuracy: '4.4', style: '4.8', ok: '97.1%' },
      { agent: '研发知识问答', samples: 120, relevance: '4.2', accuracy: '4.5', style: '4.0', ok: '90.8%' }
    ],

    /* ---- 权限态对照（rbac-plan §4.2：管理员 vs 运营人员） ----------------- */
    authzMenu: [
      { label: '工作台', admin: true, operator: true },
      { label: 'Agent 管理', admin: true, operator: false },
      { label: '模型管理', admin: true, operator: false },
      { label: 'Prompt 管理', admin: true, operator: false },
      { label: '知识库', admin: true, operator: false },
      { label: '工具管理', admin: true, operator: false },
      { label: '对话日志', admin: true, operator: false },
      { label: '数据统计', admin: true, operator: false },
      { label: '系统管理', admin: true, operator: true }
    ],

    authzActions: [
      { page: 'Agent 管理', action: '新建 Agent', code: 'agent:create', admin: true, operator: false },
      { page: 'Agent 管理', action: '启动 / 停止', code: 'agent:control', admin: true, operator: false },
      { page: 'Agent 管理', action: '查看版本', code: 'agent:version', admin: true, operator: false },
      { page: '用户管理', action: '添加用户', code: 'user:create', admin: true, operator: false },
      { page: '用户管理', action: '分配角色', code: 'user:assign', admin: true, operator: false },
      { page: '角色管理', action: '创建角色', code: 'role:create', admin: true, operator: false },
      { page: '角色管理', action: '分配权限', code: 'role:assign', admin: true, operator: false },
      { page: '知识库', action: '创建知识库', code: 'knowledge:manage', admin: true, operator: false }
    ],

    /* ---- 鉴权判定演示 --------------------------------------------------- */
    authzTrace: {
      operatorPerms: ['user:list', 'role:list', 'permission:list'],
      denied: {
        request: 'POST /api/v1/agents',
        required: 'agent:create',
        held: '未持有',
        result: '40301 · 无操作权限',
        http: 'HTTP 200'
      }
    }
  };
})(window);
