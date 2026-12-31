# 海棠 Not · 判断的痕迹

这是基于设计文稿制作的可直接打开的本地高保真 MVP。它把产品的四个核心原则落成了可操作的界面。

海棠 Not（Begonia Not）正在寻找一起构建这个项目的伙伴。如果你关心阅读、判断力、离线应用、手写交互、隐私或 AI 边界，欢迎参与讨论、提交 Issue 或贡献代码。请先阅读 [CONTRIBUTING.md](CONTRIBUTING.md)。

项目仓库位于 [github.com/TP5203344/HaiTang-NOT](https://github.com/TP5203344/HaiTang-NOT)。

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/TP5203344/HaiTang-NOT)

你也可以通过上面的按钮创建自己的 Netlify 预览站点，方便在提交 Issue 或 Pull Request 前体验界面。

## 已实现

- **高亮先留在“未消化”**。点击黄色高亮，右侧卡片可以继续写判断或请求追问。
- **判断笔记必须由人写下**。`写一条判断笔记` 和 `写成判断` 使用手动输入，不提供 AI 代写入口。
- **AI 只做提问者**。顶部“辅助”默认关闭。开启后，“追问提示”只生成可保存的问题候选，不生成摘要或答案。
- **判断的演化视图**。判断笔记可以打开形成时间轴，展示高亮、旁注和最终判断的演化。
- **悬而未决**。把“我还不知道”保留成一等状态，用户可以手动复查或标记为已核对。
- **原始序列与未归类状态**。`笔记脉络` 视图用 SVG 关系图展示判断、追问、未消化高亮和张力候选。
- **慢回顾**。`慢回顾` 视图展示曾经认真停留过的判断。
- **离线优先**。页面无外部依赖，操作数据保存在浏览器 `localStorage`，刷新后仍保留。
- **本地备份**。设置中可以导出和恢复 JSON 备份，数据始终由用户掌控。
- **本地搜索**。搜索会检索当前设备中的高亮、判断和追问卡片。
- **文本导入**。可以导入 `.txt` 或 `.md` 文件，导入文本的第一处内容会先进入“未消化”。
- **PWA 离线壳**。`manifest.webmanifest` 和 `sw.js` 已加入，部署到 HTTPS 后可以缓存核心界面。
- **品牌开场动画**。首次进入会看到海棠印记、判断轨道和产品主张，动画只在当前浏览器会话播放一次，支持跳过并尊重减少动态效果设置。

## 运行

直接双击 `index.html` 即可使用。也可以在当前目录启动项目自带的静态服务器：

```powershell
node server.mjs
```

再访问 `http://localhost:4173`。

生产部署可以直接使用仓库中的 `netlify.toml`。它将当前目录作为静态站点发布，并设置基础安全响应头。

可以运行无依赖的冒烟测试：

```powershell
node smoke-test.mjs
```

## 后续接入建议

当前版本故意把“认知体验”与后端分开，方便先验证产品交互。接入云端时建议保持以下边界：

1. 使用 Postgres 存储文档、标记、判断笔记、问题卡片和事件时间线。
2. 原始手写笔迹使用对象存储保存，OCR 作为可检索副本，永远不覆盖原始图像或笔画数据。
3. AI 接口只接收明确选择的文本片段和上下文，返回 `question_candidates`，禁止返回自动判断或自动归类结果。
4. 判断笔记增加 `local_only` 字段，默认不参与同步与导出。
5. 通过 PWA service worker 将阅读、记录、回顾做成可离线运行的应用。

## 核心数据模型草案

```text
Document
  id, title, source_uri, page_count, created_at

Highlight
  id, document_id, page, range, quote, status(unprocessed|processed), created_at

JudgementNote
  id, document_id, source_highlight_ids, content, local_only,
  created_at, updated_at, last_opened_at

QuestionCard
  id, document_id, source_highlight_ids, content, generated_by(ai), created_at

CognitionEvent
  id, note_id, event_type(open|edit|link|split|revisit), payload, occurred_at
```

Replit 当前未连接，因此本交付先以本地原型形式完成。Netlify、Neon、Supabase 和 Graphify 的云端接入需要在账号连接后再配置，避免把未授权的外部服务假设写进产品核心流程。
