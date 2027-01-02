# 海棠 Not · 判断的痕迹

这是基于设计文稿制作的可直接打开的全栈 MVP。它把产品的四个核心原则落成了可操作的界面，并加入了本地后端、SQLite 数据库和前端同步层。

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
- **全栈同步**。通过项目自带的 Node 后端将工作区快照同步到 SQLite，后端不可用时自动退回本地草稿模式。当前活动文档会在重启后继续保持。
- **同步可控**。设置中可以关闭 SQLite 同步，关闭后只写入浏览器草稿。重新打开时会把当前本地草稿保存到本机 SQLite。
- **可替换数据库 adapter**。`db.mjs` 隐藏 SQLite 细节，前端只依赖快照和搜索接口，后续可以替换成 Neon 或 Supabase。
- **本地备份**。设置中可以导出和恢复 JSON 备份，数据始终由用户掌控。
- **本地搜索**。搜索会检索当前设备中的高亮、判断和追问卡片。
- **GitHub 对标改进**。新增 Markdown 判断档案导出、带来源的引用复制和 `Ctrl+K` / `⌘K` 快捷搜索，方便与其他本地知识工具互操作。完整对标记录见 [BENCHMARK.md](BENCHMARK.md)。
- **文本导入**。可以导入 `.txt` 或 `.md` 文件，完整正文会进入阅读区，第一处内容会先进入“未消化”。
- **多格式文件导入**。可以在浏览器本地提取 PDF、`.docx`、`.xlsx`、TXT 和 Markdown 的文字。旧版 `.doc` 会提示另存为 `.docx`，扫描型 PDF 会提示需要 OCR。
- **文档库**。已保存的文档会出现在文档库中，可以按标题或来源筛选，查看未消化、判断和追问统计，再切换到任意文档并恢复它自己的正文和笔记空间。
- **阅读内嵌工作区**。笔记脉络、慢回顾和悬而未决都收进阅读页右侧，不再占用主导航。开始页改为单张草稿纸，顶部有悬浮工具栏，底部提供本地录音栏。
- **PWA 离线壳**。`manifest.webmanifest` 和 `sw.js` 已加入，部署到 HTTPS 后可以缓存核心界面。
- **品牌开场动画**。首次进入会看到海棠印记、判断轨道和产品主张，动画只在当前浏览器会话播放一次，支持跳过并尊重减少动态效果设置。

## 运行

直接双击 `index.html` 即可使用。也可以在当前目录启动项目自带的静态服务器：

```powershell
node server.mjs
```

再访问 `http://localhost:4173`。

如果要在同一局域网中的手机或平板预览，可以让服务器监听局域网地址：

```powershell
$env:HOST='0.0.0.0'; node server.mjs
```

然后在电脑上查看局域网 IPv4 地址，并在平板浏览器打开 `http://电脑局域网地址:4173`。当前开发机示例地址是 `http://192.168.1.94:4173`。平板和电脑需要连接同一网络，Windows 防火墙也需要允许 Node.js 的局域网入站连接。

启动服务器后，应用会自动连接 SQLite。第一次启动会在 `data/haitang.sqlite` 创建数据库并写入演示工作区。数据库文件被 `.gitignore` 忽略，每个开发者都可以保留自己的本地数据。

## Android 原生安装包

项目包含一个 Android 原生 WebView 壳，原有阅读界面和本地文件导入逻辑会随 APK 一起打包。构建环境需要 Android SDK、Java 和 Gradle：

```powershell
cd native-android
gradle :app:assembleDebug
```

生成的开发版 APK 位于 `native-android/app/build/outputs/apk/debug/app-debug.apk`。连接已开启 USB 调试的 Android 平板后，可以使用：

```powershell
adb install -r native-android/app/build/outputs/apk/debug/app-debug.apk
```

仓库根目录的 `dist/haitang-not-android-debug.apk` 是本次构建并验证过的安装包。原生壳默认以本地资源运行，录音使用 Android 原生 `MediaRecorder` 并保存到平板的 `Download/海棠 Not`，SQLite 后端仍由电脑端 `server.mjs` 提供，应用在后端不可用时会继续使用本地草稿模式。

后端提供以下接口。

```text
GET    /api/health       检查后端和数据库
GET    /api/bootstrap    读取当前工作区快照
GET    /api/documents    读取文档列表和当前活动文档
GET    /api/documents/:id 读取指定文档和它的笔记空间
GET    /api/search?q=    搜索高亮、判断和追问
POST   /api/snapshot     写入前端工作区快照
POST   /api/documents    创建文本文档和首条未消化高亮
PATCH  /api/notes/:id    更新判断的悬而未决状态
```

前端先读取浏览器本地草稿，再尝试加载 `/api/bootstrap`。连接成功后，侧栏会显示 `SQLite · 已连接` 或 `SQLite · 已同步`。网络中断时仍可以继续使用本地模式。

生产部署可以直接使用仓库中的 `netlify.toml`。它将当前目录作为静态站点发布，并设置基础安全响应头。

可以运行无依赖的冒烟测试：

```powershell
node smoke-test.mjs
node integration-test.mjs
```

`integration-test.mjs` 会在临时 SQLite 目录中启动一个隔离的后端进程，验证健康检查、方法与请求体校验、种子数据、搜索、快照同步、状态更新和文档创建，测试结束后会自动清理临时数据。

## 全栈结构

```text
浏览器 UI
  └─ app.js 的快照接口
      └─ server.mjs 的 JSON 路由
          └─ db.mjs 的持久化接口
              └─ SQLite（data/haitang.sqlite）
```

`db.mjs` 是数据库 seam。它负责 schema、演示数据、事务、快照替换、搜索和事件记录。页面脚本不直接拼接 SQL，也不依赖 SQLite 的具体实现。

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
