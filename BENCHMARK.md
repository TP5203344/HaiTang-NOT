# GitHub 对标研究

本文件记录海棠 Not 在 2027-01-01 对公开 GitHub 项目的功能对标。排名按 GitHub 页面当时显示的 star 数排序，选择标准是和阅读、批注、个人知识管理或研究工作流的相关性。Star 数会变化，这份排名用于产品决策，不作为永久榜单。

## 高相关高星项目

| 排名 | 项目 | GitHub star | 值得借鉴的能力 | 海棠 Not 的取舍 |
| --- | --- | ---: | --- | --- |
| 1 | [AFFiNE](https://github.com/toeverything/AFFiNE) | 83.5k | 知识库、规划、创作合一，隐私优先，工作区和协作能力清晰 | 借鉴工作区边界，暂不引入完整协作平台 |
| 2 | [AppFlowy](https://github.com/AppFlowy-IO/AppFlowy) | 81.2k | 开源 Notion 替代、项目和 Wiki 结合、AI 协作 | 借鉴本地控制和模块化，保留 AI 只提问的产品边界 |
| 3 | [Joplin](https://github.com/laurent22/joplin) | 57.9k | 多端同步、Markdown、导入导出、Web Clipper、插件生态 | 先完成 Markdown 导出和本地数据一致性，再接云同步 |
| 4 | [SiYuan](https://github.com/siyuan-note/siyuan) | 47.9k | 块级引用、双向链接、PDF 标注关联、OCR、闪卡和移动端 | 借鉴来源锚点和证据链，不把用户判断自动变成知识块 |
| 5 | [Logseq](https://github.com/logseq/logseq) | 46.1k | 隐私优先、本地知识库、块级记录、图谱和大纲工作流 | 借鉴快捷入口和结构化回看，保留海棠的慢阅读节奏 |
| 6 | [Trilium](https://github.com/TriliumNext/Trilium) | 39.8k | 层级笔记、属性、关系、历史和自托管 | 借鉴文档层级与历史可追溯性，暂不加入复杂脚本系统 |
| 7 | [Linkwarden](https://github.com/linkwarden/linkwarden) | 20.9k | 网页保存、截图/PDF/HTML 归档、全文检索、收藏夹和移动端 | 借鉴来源保存和搜索，网页归档留到 URL 文档阶段 |
| 8 | [Zettlr](https://github.com/Zettlr/Zettlr) | 14.1k | Markdown 写作、引用管理、学术工作流和出版导出 | 借鉴 Markdown 互操作和引用复制 |
| 9 | [Sioyek](https://github.com/ahrm/sioyek) | 10.1k | 面向教材和论文的 PDF 阅读、快速定位、研究型阅读体验 | 借鉴研究阅读的定位思路，真实 PDF 解析仍是下一阶段 |
| 10 | [Hypothesis](https://github.com/hypothesis/h) | 3.2k | 开放式网页批注、可复用注释、来源上下文和协作 | 借鉴“批注必须带来源”，公开协作需要权限系统后再做 |

## 直接参考项目

[Research Helper](https://github.com/ResearchHelper/research-helper) 的星标数量较小，但与海棠的研究阅读场景非常接近。它提供内置 PDF 阅读器、PDF 批注、Markdown/Excalidraw 笔记、项目和笔记关联，因此作为 PDF 交互设计的直接参考。

## 已吸收的优点

### 来源证据优先

高亮、判断和追问都保留来源文档与原始引用。当前新增“复制引用”动作，复制内容包含文档标题、来源、页码、原始引用和用户判断。

### 可迁移的数据

当前新增 Markdown 导出。导出的 Markdown 包含文档正文、未消化高亮、判断笔记、悬而未决状态和追问候选。JSON 备份仍然保留，两个格式承担不同用途。

### 快捷工作流

新增 `Ctrl+K` 或 `⌘K` 快捷搜索，减少在阅读、判断和文档库之间移动的成本。

### 保持认知边界

对标项目普遍提供自动标签、摘要或 AI 生成。海棠保留一个更窄的边界，AI 可以提出问题，来源和判断仍由用户确认。自动化能力不会覆盖原始高亮或判断笔记。

## 暂不照搬的能力

- 多人实时协作需要账户、权限、冲突解决和审计日志。
- 真实 PDF 标注需要页面坐标、原始文件和渲染引擎。
- OCR 需要本地模型、资源管理和可逆的文本副本。
- 全量知识图谱和语义搜索需要索引生命周期与隐私设置。
- 云端 AI 需要用户授权、配额、失败重试和数据范围确认。

这些能力会在数据边界和交互验收明确后再接入，避免用基础设施替换产品判断。
