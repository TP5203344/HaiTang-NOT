# 海棠 Not 软件设计

## 1. 产品定位

海棠 Not（Begonia Not）是一款以“判断痕迹”为核心资产的阅读与笔记工具。它服务于需要长期阅读、比较论证、形成个人观点的人群。产品的价值不是替用户产出更多内容，而是帮助用户保留从高亮到判断的形成过程。

### 设计原则

1. **认知摩擦可见**。高亮先进入“未消化”，不自动变成摘要或闪卡。
2. **判断归用户所有**。判断笔记提供清晰入口，但永远不由 AI 自动生成。
3. **AI 只做提问者**。AI 的产物是追问候选和张力候选，不能替用户确认结论。
4. **原始层不可压缩**。手写、旁注和事件时间线保留原始形态，文本化结果只是检索副本。
5. **离线优先**。AI 默认关闭，阅读、标记、判断和回顾在无网络时仍可工作。

## 2. MVP 范围

### 本次已完成

- 阅读页、笔记空间和文档元信息
- 未消化高亮卡片
- 手写判断笔记入口与判断编辑器
- AI 辅助开关与追问候选弹层
- 判断演化时间轴
- Markdown 判断档案导出、带来源的引用复制和 `Ctrl+K` / `⌘K` 快捷搜索
- 笔记脉络 SVG 关系图
- 未归类高亮列表与张力候选展示
- 慢回顾页面
- localStorage 持久化和无外部依赖运行
- 本地 JSON 备份导出与恢复
- 高亮、判断、追问的本地搜索
- `.txt` 和 `.md` 文本导入入口，正文会进入阅读区并保存到当前工作区
- PDF、`.docx` 和 `.xlsx` 本地文本提取，解析器随应用缓存，不自动上传原始文件
- SQLite 文档库和活动文档切换
- SQLite 同步开关，本地草稿可以独立运行
- 笔记脉络、慢回顾、悬而未决嵌入阅读页，开始页使用单张草稿纸和本地录音栏
- PWA manifest、Service Worker 和 Netlify 静态发布配置
- “悬而未决”状态页，保留未定型判断并支持人工核对

### 暂不实现

- 真实 PDF 解析、页面渲染和笔迹输入
- 多设备同步、账户体系和协作权限
- 云端模型调用
- 自动 OCR 与跨文档张力检测

这些功能需要在交互验证通过后再接入，避免基础体验被基础设施选择绑死。

## 3.1 创新功能：悬而未决

“悬而未决”是海棠对“我不知道”这一认知状态的产品化表达。它不是任务列表，也不要求用户尽快关闭问题。用户写下判断后，系统默认把它放在开放状态，提供两个手动动作。

- **查看演化**。回到高亮、旁注和判断形成过程。
- **标为已核对**。用户确认当前阶段已经形成足够稳定的判断，之后仍然可以重新打开。

这个功能遵循三个边界。

1. AI 不能替用户关闭开放状态。
2. 开放状态不产生排名、连续打卡或效率分数。
3. 计数只用于导航，不被解释为知识水平。

Firecrawl 检索到的公开实践也支持这组边界。Recall 的产品文档将复习统计视为辅助信号，并强调不确定材料应该产生澄清或不确定性记录。[Recall PRD](https://github.com/stefanjenss/recall/blob/main/docs/PRD.md) TeachBack 将离线核心、主动回忆、可选 AI 和信心跟踪分开设计。[TeachBack](https://devpost.com/software/teachback-find-the-gaps-in-what-you-think-you-know) OpenAeon 的记忆研究把“观察到的内容”和“不断演化的相信”分开保存。[Workspace Memory Research](https://docs.openaeon.ai/experiments/research/memory) 这些做法共同指向一个方向，系统应该帮助用户回看判断的变化，而不是替用户宣布判断已经完成。

## 3.2 品牌开场动画

开场动画用一段约 4.2 秒的短序列建立产品气质。枝干从左下角向右上角生长，海棠花沿枝干依次绽放，最后显出“先停下来，再形成判断”的主张。枝干表达思考会回看、会改变，也允许保留没有完成的部分。

- 只在当前浏览器会话的第一次进入播放，避免每次切换页面都打断阅读。
- “跳过开场”和 `Esc` 都可以立即进入开始页。
- `prefers-reduced-motion` 开启时缩短过渡并取消大幅动态，保留品牌识别和进入反馈。

## 3. 用户主流程

### 阅读与高亮

1. 用户打开文档，默认处于“纯笔记”状态。
2. 用户标记文本，标记显示为“已标记 · 未消化”。
3. 用户可以继续阅读，也可以在笔记卡片上选择“写成判断”或“追问提示”。

### 写判断

1. 用户打开判断编辑器。
2. 系统展示来源高亮和提示语，但不提供生成按钮。
3. 用户手动输入判断并保存。
4. 原始高亮保留，判断笔记增加形成时间线。

### 请求追问

1. 用户主动打开顶部“辅助”开关。
2. 用户点击“追问提示”。
3. 系统显示 2–3 个问题候选。
4. 用户选择要保存的候选，候选进入追问卡片。
5. 问题留在卡片中，系统不自动生成回答。

### 回看与脉络

- “笔记脉络”展示用户标记的原始顺序和已确认的判断关系。
- “慢回顾”优先展示用户曾经反复停留或修改过的判断。
- “判断的演化”按高亮、旁注、最终判断展示形成过程。

## 4. 信息架构

```text
海棠 Not
├── 阅读
│   ├── 文档页
│   ├── 高亮状态
│   └── 笔记空间
├── 笔记脉络
│   ├── 判断地图
│   ├── 未归类标记
│   └── 张力候选
├── 慢回顾
│   └── 复习卡片
├── 悬而未决
│   ├── 开放判断
│   ├── 判断演化
│   └── 人工核对
└── 设置
    ├── AI 能力开关
    ├── 本地资产
    └── 导出与同步
```

## 5. 技术架构

### 当前原型

```text
浏览器
  ├── index.html      页面结构
  ├── styles.css      视觉系统与响应布局
  ├── app.js          状态、交互、视图切换
  └── localStorage    本地笔记状态
```

当前实现采用原生 HTML、CSS 和 JavaScript，便于直接打开、审阅和迁移，不依赖构建链或第三方 CDN。

`manifest.webmanifest` 和 `sw.js` 提供了 PWA 外壳。通过 HTTPS 部署后，核心页面可以缓存并在网络断开时继续打开。当前缓存策略只覆盖应用壳，用户的判断数据仍保存在浏览器本地存储中。

### 生产版建议

```text
PWA 客户端
  ├── 本地 SQLite / IndexedDB
  ├── Service Worker
  ├── PDF 渲染与笔迹层
  └── AI Gateway（仅在用户主动启用时调用）

应用 API
  ├── 文档与标记服务
  ├── 判断事件服务
  ├── 同步服务
  └── 追问候选服务

数据层
  ├── Postgres 元数据
  ├── 对象存储原始笔迹
  └── 本地加密缓存
```

## 6. 数据模型

```sql
Document(
  id uuid primary key,
  title text not null,
  source_uri text,
  page_count integer,
  created_at timestamptz not null,
  updated_at timestamptz not null
)

Highlight(
  id uuid primary key,
  document_id uuid references Document(id),
  page integer not null,
  range_json jsonb not null,
  quote text not null,
  status text check (status in ('unprocessed', 'processed')),
  created_at timestamptz not null
)

JudgementNote(
  id uuid primary key,
  document_id uuid references Document(id),
  content text not null,
  source_highlight_ids uuid[] not null default '{}',
  status text check (status in ('open', 'settled')) not null default 'open',
  local_only boolean not null default true,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  last_opened_at timestamptz
)

QuestionCard(
  id uuid primary key,
  document_id uuid references Document(id),
  content text not null,
  source_highlight_ids uuid[] not null default '{}',
  generated_by text check (generated_by in ('ai', 'user')),
  created_at timestamptz not null
)

CognitionEvent(
  id uuid primary key,
  note_id uuid,
  event_type text check (event_type in ('open', 'edit', 'link', 'split', 'revisit')),
  payload jsonb not null default '{}',
  occurred_at timestamptz not null
)
```

`CognitionEvent` 是“判断的演化”所需的核心数据。它记录用户何时打开、修改、连接或重新访问一条判断，和普通编辑历史分开。

## 7. AI 边界

### 允许

- 基于用户主动选择的高亮和指定上下文生成追问候选
- 检测两条标记之间可能存在的张力，并把它标记为候选
- 对原始手写层进行 OCR，作为检索索引

### 禁止

- 自动生成判断笔记
- 自动覆盖用户原始笔迹
- 默认上传全量文档、全量笔记或判断事件
- 未经用户确认自动归类、自动建立双向链接
- 以统计、排名或连续打卡激励判断笔记数量

AI 返回值建议约束为：

```json
{
  "question_candidates": [
    {"text": "作者在这里的结论，依赖了前面哪一个假设？", "source": "ai"}
  ],
  "disclaimer": "候选问题，不包含回答或判断"
}
```

## 8. 外部服务接入策略

这次交付没有写入外部服务密钥，也没有假设用户已经连接某个云账号。接入时可以按下面顺序完成：

1. **Replit** 用于创建和运行前端工程，先保持与当前静态原型相同的交互。
2. **Netlify** 用于发布 PWA 静态资源和边缘入口。
3. **Neon 或 Supabase** 用于 Postgres 元数据和 Row Level Security。两者选择其一，避免同时维护两套主数据库。
4. **Supabase Storage 或 Netlify Blobs** 用于原始笔迹文件。判断笔记的 `local_only` 资产默认不进入同步队列。
5. **Graphify** 用于将已确认的节点关系接入外部知识图谱时，必须保留“未确认”的候选状态，不能直接把 AI 建议当成用户关系。

当前会话中 Replit 未连接，Netlify、Neon、Supabase 和 Graphify 也没有可用的已授权项目，因此本地 MVP 先把接口边界和数据模型固定下来，没有伪造云端部署结果。

## 9. 验收标准

- 关闭 AI 后，阅读、标记、写判断、脉络和慢回顾仍可使用。
- 新高亮进入未消化列表，不自动变成判断或摘要。
- 保存判断后，未消化数量减少，判断数量增加，原始高亮来源可见。
- 开启 AI 后，追问弹层只能保存问题候选，不显示答案生成入口。
- 判断演化视图至少显示高亮、旁注和最终判断三个阶段。
- 刷新页面后，当前本地笔记和 AI 开关状态仍在。
- 网络断开时，静态页面仍能打开，核心本地状态仍可读写。
- 设置可以导出本地 JSON 备份，并能恢复同一格式的备份。
- 搜索可以检索本地高亮、判断和追问卡片。
- HTTPS 部署后，manifest、Service Worker 和应用壳可以被浏览器识别。
