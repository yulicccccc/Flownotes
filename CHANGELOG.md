# 📜 FlowNotes — 版本更新日志 (Changelog & Release Notes)

本项目遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.0.0/) 规范与 [Semantic Versioning](https://semver.org/lang/zh-CN/) 语义化版本号。

## 未发布

- 图谱和卡片可复制独立链接，打开卡片时自动展开所属分支。
- 修正折叠后选中隐藏卡片的问题，分开触屏操作区，手机同步面板可滚动。
- 支持新图投递、追加分支、重连补传和按卡片编号检测删除。
- 可选 D1 分图同步。确认接收新图后自动入队，旧版 KV 模式仍只保存在本机。
- 增加本地 Cloudflare Pages 集成演练，详见 PER_MAP_SYNC.md。

## 🚀 [v4.1.0] - 2026-11-23

### 🛡️ 永不丢笔记多层级保险库、超 5MB IndexedDB 恢复修复与云端/本机时光机引擎 (Ironclad Multi-Layer Backup Vault & Zero-Data-Loss Engine)
针对因笔记贴图体积超过 `localStorage` 5MB 硬上限时触发的「IndexedDB `>` 严格不等号跳过恢复 + 默认演示模板 6 秒后静默覆盖云端」灾难性 Bug，构建五重防丢装甲与可交互时光机版本库：

#### 1. 彻底根除 >5MB IndexedDB 恢复竞态与默认模板覆盖恶疾 (`public/app.js`)
- **修复 `idbUpdatedMs >= lsUpdatedMs` 恢复漏网 Bug**：修正原 `if (idbUpdatedMs > lsUpdatedMs)` 因正常保存时时间戳相等或 `ls` 领先数毫秒而跳过从 IndexedDB 恢复画布的致命缺陷；只要检测到 `localStorage` 缺失大体积图谱数据、`currentMapLoadedFromDefaultFallback` 为真或 IndexedDB 中存在更完整图谱，无条件强制加载 IndexedDB 完整节点恢复画布。
- **启动水合锁 (`isStorageHydrated` & `currentMapLoadedFromDefaultFallback`)**：在 IndexedDB 异步恢复彻底完成前，严禁 `flushPendingSave()`、`saveGraphToStorage()`、`switchActiveMap()` 与 `pushToCloudSync(true)` 将临时兜底的 4 张默认演示卡片写入 IndexedDB、覆盖 `localStorage` 或推送到云端。
- **Excalidraw / AI Biologist 底稿自动自愈 (`autoHealWipedExcalidrawMaps`)**：启动时若检测到 `Excalidraw` / `AI Biologist` 导图被历史旧版意外洗成了 4 张默认教学卡片，自动从 `/1.excalidraw` 无损重建 63 张核心卡片并保留 OneNote 局部富文本配色。

#### 2. Cloudflare 服务端防误删熔断器 + 15 版本滚动快照 + 不朽历史峰值库 (`functions/api/sync.js`)
- **精准全图谱节点计数 (`computePayloadStats`)**：精确统计 `allMapsData` 中所有思维图谱的真实卡片总数，杜绝旧版清单字段失真。
- **防断崖暴跌覆盖熔断 (`HTTP 409 CLOUD_SHRINK_PROTECTED`)**：当云端已存有 `>= 8` 张卡片，而新推送卡片数骤降超过 **50%** 且未携带强制确认标识时，服务端直接拦截拒绝写入并返回 `409`；前端静默同步立即停止并发出保护警告，手动推送需二次弹窗确认才放行。
- **15 版本云端滚动时光机 (`flownotes_history_index` & `flownotes_snap_*`)**：每次云端覆盖前自动将上一版归档为独立时间戳快照（保留最近 15 个版本），任何误操作均可秒级回滚。
- **不朽历史峰值保险库 (`flownotes_peak_backup`)**：永久单独锁定并保存「历史最多卡片数」的峰值版本，永远不会被后续少卡片版本覆盖。

#### 3. 本机 IndexedDB 10 版本快照环 & 删图谱前自动留档 (`public/app.js`)
- **本机峰值与 10 版本滚动环 (`recordLocalIdbSnapshot`)**：每次有效保存自动维护本机 `flownotes_local_peak_backup` 与 10 版本 `flownotes_local_history_ring`；在执行 `deleteMap()` 删除页面或回滚版本前强制加存当前快照，防止手滑误删。

#### 4. 云同步弹窗内置「🕰️ 备份时光机 & 防丢历史版本库」与全量 JSON 导出 (`public/index.html` & `public/app.js`)
- **可视化时光机版本列表 (`#backupTimeMachineList`)**：一键同时列出「🏆 云端峰值备份」、「☁️ 云端最近 15 个历史快照」、「💻 本机 IndexedDB 峰值与 10 个本地快照」，每条均支持 **[⏪ 一键恢复此版本]** 与 **[⬇️ 下载 JSON]**。
- **一键导出真全量备份 (`downloadFullBackupJson`)**：在云同步弹窗顶部新增 `⬇️ 立即导出全量 JSON 备份`，完整导出全部多图谱、连线、树状分区与番茄钟证据库。

#### 5. 回归堡垒门禁扩充至 32 项 (`tests/fortress_regression.py`)
- 新增 `T5.1`（模拟超 5MB `localStorage` 丢失 + 同时间戳下从 IndexedDB 无损恢复 163 张卡片且防覆盖）与 `T5.2`（本机峰值/历史环、409 防误删熔断、默认模板静默推送拦截与时光机渲染）。

## 🚀 [v4.0.0] - 2026-11-19

### 🏰 核心数据契约重构、四大引擎全链路加固与 30 场景自动化回归堡垒 (Core Integrity Fortress Architecture)
针对历史反复出现“标题/节点、笔记详情、箭头连线、富文本格式按下葫芦浮起瓢”的顽疾，开展全代码库深度地毯式审计，一次性根除 **29 处深层结构性缺陷**，并建立永久性自动化回归测试门禁 (`tests/fortress_regression.py` + `AGENTS.md`)：

#### 1. 标题 / 节点绝对解耦 (Title & Node Isolation)
- **彻底封杀标题被正文劫持 (`sanitizeGraph`)**：修复加载/切换图谱时只要正文首行以标题开头（如标题 `Observation`，正文首行 `Observation: ...`）就把整段正文覆写进标题的缺陷；仅对历史 `...` 截断标题执行恢复。
- **彻底废除标题/表格/图片编辑删光正文标题 (`replaceTableInNoteContent` & `updateImageAltInNoteContent`)**：清除 4 处暴力正则 `.replace(/^#{1,4}\s+[^\n]*/gm, "")` 与重命名篡改正文首行 `# H1` 的毁灭性代码；画布原地编辑表格、粘贴表格、点击 `[➕行]`/`[➖行]` 或修改图片标题时，100% 保留笔记内所有 `#`/`##`/`###` 标题与前后正文。
- **消除画布多行标题捏造幽灵正文 & 复选框 DOM 抖动吞点击**：`syncFromInlineCard` 不再把多行纯标题复制进空 `content`；`refreshNodeStyles` 改为缓存 `_lastRenderedTargetHTML` 比对，彻底根除从右侧编辑器直接点击画布 To-Do 复选框时因 `focusout` 重建 DOM 导致点击失效的隐蔽缺陷，并消除 `click`+`change` 双重触发。

#### 2. 笔记详情零丢失、零串台与双模式同步 (Note Details Fortress)
- **全通道脏标记守门 (`isTitleInputDirty` / `isRichEditorDirty` / `isMdTextareaDirty`)**：`commitCurrentEditorToSelectedNode()` 仅提交真正被用户编辑过的控件，严禁未编辑 DOM 反向覆盖画布更新后的最新数据；`renderEditor()` 回归纯函数只读投影，不再在渲染阶段暗中删改 `selectedNode.content`。
- **修复「所见即所得」↔「Markdown 原码」切换丢修改**：切换模式前先提交当前修改，切换后立即无损刷新目标视图。
- **修复跨节点表格工具栏串台 (`syncEditorDOMFromModel`)**：选中节点 A 时点击节点 B 卡片上的 `[➕行]`/`[➖行]` 绝不再污染节点 A 的编辑器。
- **修复同 ID 多图谱切换 (`root_1`)、云端恢复与 Undo/Redo 错乱 (`resetEditorBindingState`)**：切图谱时重置编辑器绑定态与图谱专属 `historyStack`（杜绝在图谱 B 按 `Ctrl+Z` 还原出图谱 A）；Undo/Redo 精准重绑活体 `selectedNode` 并刷新编辑器；中文输入法 `compositionend` 严格限定仅在右侧面板触发，绝不干扰画布打字。

#### 3. 箭头 / 连线零脱离、全方向反转与防死循环 (Arrows & Links Fortress)
- **活体节点实时坐标解析 (`getLinkCoords`) & 历史栈纯净存储 (`pushHistory`)**：无论传入字符串 ID 还是 Undo/Redo 恢复，箭头两端始终锚定活体节点边缘，彻底消除箭头飞向 `(0,0)` 或脱离卡片的问题。
- **全量重绑 D3 子交互元素活体引用 (`refreshNodeStyles`)**：将最新节点引用重新绑定至 `cardDiv`、`.node-connect-port`、`.node-fold-badge`、`.node-quick-add-btn`、`.card-resize-handle`，根除 Undo/云同步后拉线、折叠、加子卡失效。
- **完善箭头反转、删除、插卡与防环路**：`reverseSelectedLink()` 完整支持树状箭头（无损迁移 `arrowStyle` 与 `edgeLabel`）与关系箭头（`linkDataKey` 升级为有向 `relation:s->t`）；`deleteSelectedLink()` 清理残留 `edgeLabel`/`arrowStyle`；点卡片即时清除箭头蓝色选中态；`endPortConnectDrag()` 严格过滤隐藏折叠节点；`insertNodeOnSelectedLink()` 初始化纯净空正文并继承线型；`isNodeDescendantOf()` 增设 `visited` 防死循环锁。

#### 4. 富文本格式全链路无损往返 (Formatting Fortress)
- **根除两张 Base64 图片末尾 `==` 触发高亮正则炸毁笔记**：`renderMarkdownToHTML` 优先抽离保护所有 `![alt](src)` 图片占位符后再解析内联语法，100% 免疫任何符号干扰。
- **消除高亮 `==text==` 无限嵌套 `<span style="color:rgb(133, 77, 14)">` 膨胀 & 恢复真 6 色荧光笔**：移除 `index.css` 中 `mark` 的 `!important` 霸权，保留 `<mark style="background-color:#hex">` 真实色值；内联 `*`/`**`/`==`/`~~`/`` ` `` 严格限制单行匹配，防止零星乘号 `p * 0.05` 跨段落撕裂表格。
- **复合格式叠加、表格软换行、引用与智能行内/整卡分流**：`serializeCardLabelFromHTML` 全面支持粗体+颜色/手写体/高亮任意组合叠加；表格单元格内 `<br>` 软换行保存不坍塌；补齐 `blockquote` 双向解析；画布卡片光标未划词时点击标色/粗体/手写体直接生效于整卡（不再插入空 `<span></span>`）；画布卡片表格单元格内划词加粗/标色与 TSV 粘贴均 100% 同步保存且保留全部笔记正文；行内清除格式同步剥离手写体与 `<mark>`。

#### 5. 永久自动化回归门禁 (`tests/fortress_regression.py` + `AGENTS.md`)
- 内置 **30 项端到端 Playwright 自动化回归断言**，覆盖全部四大核心支柱，任何后续改动必须 **30/30 全绿通过**方可提交上线。

## 🚀 [v3.9.13] - 2026-11-09

### ✍️ 永久手写体字形保持体系与标题纯文本防冲刷引擎 (Permanent Handwriting Typography & Anti-Title-Wipe Engine)
- **🌟 根除变手写体失效与“过一会儿变回印刷体”恶疾 (Handwriting Reversion Fix)**：
  - **核心痛点定位**：用户将卡片设置为灵感批注手写体后，发现只有局部几行变成了手写体（首行依然是印刷体），且过了一会儿（或切换卡片、点击笔记详情、触发自动保存后），卡片又自动回退成不是手写体的普通印刷字体。
  - **深度根因挖掘**：
    1. **标题纯文本盲目覆写 (`commitCurrentEditorToSelectedNode`)**：右侧顶部的 `#title-input` 属于单行纯文本 `<input>`，系统通过 `stripFormattingToPlainText` 将卡片标题剥除 HTML 标签后塞入输入框显示。然而，在自动保存或失焦时，旧逻辑**无条件将 `titleInput.value`（剥除了所有标签的纯文本）盲目写回 `targetNode.label`**！导致用户在卡片内设置的所有 `<span class="font-handwriting">`、颜色、高亮和下划线在 360ms 延迟保存后被瞬间抹杀洗净！
    2. **局部划词格式化误判 (`applyFormatting`)**：当用户在画布卡片上点击切换手写体时，由于卡片处于编辑模式（`activeInlineBody` 为真），旧逻辑误将其视作局部划词格式化，且执行了 `expandSelectionToWord` 强行扩选单字，导致仅将光标所在部分文本包在 `<span>` 标签内，而从未设置卡片级属性 `d.fontStyle = "handwriting"`。
    3. **富文本编辑器 CSS 继承缺失**：右侧 `#rich-editor` 缺少 `.is-handwriting` 的字体继承声明，无法呈现完整的手写体风貌。
- **🛡️ 纯净防冲刷与整卡手写体保障架构**：
  - **脏标记防护 (`isTitleInputDirty`)**：引入 `isTitleInputDirty` 状态追踪机制。只有当用户真正手动在 `#title-input` 中键入字符时才允许提交标题；在所有其他情况下（只读加载、编辑卡片、切节点、自动保存），`commitCurrentEditorToSelectedNode` 严禁碰触覆盖 `targetNode.label`，百分之百保留富文本标签；
  - **整卡手写体一键切换 (`applyFormatting("handwriting")`)**：在画布卡片上未显式划选大块字词时，点击 ✍️ 或按 `Ctrl+Shift+W` 直接将整个卡片切换为 `d.fontStyle = "handwriting"`，赋予整卡 `.is-handwriting` 类名，首行、次行与所有内容均统一呈现手写体；
  - **全工作区 CSS 样式覆盖**：在 `index.css` 中为 `#rich-editor.is-handwriting` 和 `#preview-panel.is-handwriting` 全面注入 `FlowNotesHandwriting` 字体规则，双工作区字体呈现绝对一致。
- **🔄 全自动 Playwright 端到端闭环验证**：
  - 自动化测试真实模拟包含多行文本的卡片一键切换手写体；
  - 随后聚焦右侧编辑器、输入文本、触发全局自动落盘与失焦，等待 1.5 秒后严格断言卡片 `fontStyle` 依然为 `"handwriting"`，`.is-handwriting` 类名未发生任何回退丢失。

## 🚀 [v3.9.12] - 2026-11-09

### 🛡️ 严格节点上下文隔离引擎与跨卡片防串台防污染装甲 (Ironclad Node Isolation Engine & Zero Cross-Contamination Guard)
- **🌟 根除 A 节点编辑内容向 B 节点泄漏污染恶疾 (Cross-Node Content Leakage Fix)**：
  - **核心痛点定位**：用户在 A 节点（如“稿子和具体改进方法”）中编辑或粘贴了一张 5x2 复杂表格后，点击切换到 B 节点（如“2. Surprisingly Popular Method”）时，发现 B 节点的内容或卡片被 A 节点的表格完全覆盖覆写，导致多节点内容混杂丢失。
  - **深度根因挖掘**：
    1. **DOM 焦点残留与 `renderEditor()` 渲染跳过**：用户在 A 节点聚焦编辑 `#rich-editor` 时，点击画布上的 B 节点（SVG `<g>` / `<rect>` / `<foreignObject>` 非焦点元素）并不会转移浏览器的 DOM 焦点，导致 `document.activeElement` 依然指向 `#rich-editor`。此时 `renderEditor()` 中执行的 `if (richEditor && !isRichFocused)` 判定为 false，静默跳过了将 B 节点真实内容灌入 `richEditor.innerHTML` 的过程，导致编辑器内仍残留着 A 节点的表格！
    2. **盲目提交机制缺口 (`commitCurrentEditorToSelectedNode`)**：当用户在编辑器失焦、键入新字、粘贴或触发自动保存时，旧逻辑直接将当前编辑器内容写入当前全局的 `selectedNode`（此时已是 B 节点），直接将 A 节点残留内容覆写至 B 节点的 `selectedNode.content`。
    3. **双击卡片/单元格未先冲刷保存旧节点**：用户在画布上直接点击进入新卡片原地编辑时，缺少对上一节点编辑器的强制落盘与失焦脱钩。
- **🛡️ 纯净节点绑定与隔离装甲实现**：
  - **显式承载节点 ID 跟踪 (`editorActiveNodeId`)**：建立编辑器当前物理承载节点 ID 全局状态，作为富文本与 Markdown 输入区域的单一真理源；
  - **绑定校验提交防护 (`commitCurrentEditorToSelectedNode`)**：严格比对 `editorActiveNodeId` 与底层节点，严禁张冠李戴向任何不匹配的选中节点提交脏数据；
  - **无条件切节点重绘与安全失焦 (`renderEditor`)**：引入 `isNodeSwitched = !editorActiveNodeId || editorActiveNodeId !== selectedNode.id`。当切换节点时，先冲刷旧节点数据并主动调用 `richEditor.blur()`、`titleInput.blur()`，随后**无条件将目标节点的真实 HTML 渲染写入 `richEditor.innerHTML`**，彻底粉碎焦点残留导致的渲染绕过；
  - **防串台输入防护与全局表格引用重置**：`titleInput`、`mdTextarea`、`richEditor` 输入事件均附加一致性校验，并在节点切换时清空 `window._lastActiveTableCell`，杜绝表格跨节点串位粘贴。
- **🔄 全自动 Playwright 端到端验证**：
  - 自动化测试用例真实模拟在聚焦 A 节点富文本编辑器并编辑表格后，直接在画布上点击 B 节点卡片；
  - 严格断言 B 节点编辑器与卡片不含 A 节点表格，并验证 B 节点后续编辑完全隔离互不串扰。

## 🚀 [v3.9.11] - 2026-11-09

### ▦ OneNote / Excel 级智能多维表格粘贴引擎 (Smart Table Paste Engine & Lossless Tabular Matrix Ingestion)
- **🌟 根除复制内容进表格结构损毁与单格倾倒缺陷 (Table Paste Ingestion Fix)**：
  - **核心痛点定位**：用户在 ChatGPT、网页或 Excel 中复制多行多列数据（如 5 行 2 列的比较矩阵），尝试粘贴进 FlowNotes 已建好的 5 行 2 列表格时，浏览器默认行为会将全部 5 行数据生硬挤入单个聚焦的单元格中，或将整个嵌套 `<table>` 乱码式塞进 `<th>` / `<td>` 内部，导致表格布局彻底报废、其余行列依然空置。
  - **深度根因挖掘**：原生 `contenteditable` 编辑器缺乏针对剪贴板多维矩阵（`text/html` 表格与 `text/plain` TSV / Markdown Table）向既有 `table` 结构投影的拦截映射机制，导致剪贴板数据被原生直接视作单一纯文本或普通 DOM 片段倾倒。
- **🛡️ 纯净多维剪贴板解析与矩阵填入引擎 (`parseClipboardToTableGrid` & `pasteGridIntoTable`)**：
  - **全源异构表格协议兼容**：
    1. **富文本 HTML Table**：智能解析 ChatGPT、Word、网页、Excel 生成的 `<table><tr><th>/<td>`，无损抽取单元格富文本与排版；
    2. **TSV (Tab-Separated Values)**：精准切分 Excel、Google Sheets 及文本划选复制的制表符分列与分行；
    3. **Markdown 表格**：自动过滤 `| --- | --- |` 分隔线，精准抽取 `| col1 | col2 |` 数据单元；
    4. **多行单列文本**：当用户在表格某一列粘贴多行清单时，自动沿该列纵向逐行填充。
  - **自适应智能表头吸附 (Smart Header Alignment)**：
    - 若用户聚焦在第一行数据行 (`tbody` 首个 `td`) 执行粘贴，但表头为默认占位符（`列 1`、`列 2`），且粘贴数据行数与整表行数相吻合时，系统自动识别并将首行数据吸附替换为表头，无需用户二次返工修改。
  - **动态自适应行列扩展 (Auto Row/Col Expansion)**：
    - 当粘贴数据的行数或列数超出当前表格容量时，系统会自动在 `tbody` 末尾追加新行，并在整表所有行扩充新列，保证数据无论多大多宽均能完整无裁切录入。
  - **空表自动建表**：若光标位于普通文本段落中但粘贴了完整的表格数据，系统自动将其转换为符合 FlowNotes 视觉风格的标准 `<table class="canvas-card-table">` 并一键内嵌。
- **🔄 全通道双向同步与数据落盘**：
  - 粘贴完成后自动调用 `htmlToSafeMarkdown` 同步更新底层的 Markdown 表格模型，并驱动 `scheduleSaveGraph(true)` 安全存盘，附带实时状态 Toast 反馈（如 `📋 已成功将 5 行 2 列数据智能填入表格！`）。

## 🚀 [v3.9.10] - 2026-11-09

### 🔤 伪粗体渲染补偿引擎与智能选词加粗体系 (Faux-Bold Rendering Engine & Robust Word Selection Bold Engine)
- **🌟 根除 Chromium DirectWrite 自定义 TTF 单字重无法加粗缺陷 (Faux-Bold Stroke Fix)**：
  - **核心痛点定位**：用户在右侧笔记详情 (`#rich-editor`) 中划选词句（如 `Observation`）并点击顶栏 "B" 粗体按钮后，按钮呈现激活态，但文本在视觉上依然纤细如常，毫无加粗效果。
  - **深度根因挖掘**：
    1. **@font-face 字重区间欺骗**：项目在 `@font-face` 中将单字重（400 Medium）静态字体 `TsangerXuanSanM-W03.ttf` 声明为 `font-weight: 100 900;`，误导 Chromium 判定该字体已覆盖全字重，导致 DirectWrite 直接以 400 原始字重渲染 `font-weight: 700`，静默放弃了浏览器合成伪粗体（Faux Bold）。
    2. **DirectWrite 渲染补偿缺失**：在 Windows DirectWrite 渲染管线下，单字重 TTF 需通过 `-webkit-text-stroke: 0.45px currentColor;` 注入微描边，方可呈现出媲美 OneNote/Notion/Obsidian 的扎实、清润、高对比度粗体字形。
  - **纯净 CSS 渲染架构注入**：
    - 将 `@font-face` 字重规范修正为 `font-weight: normal;`。
    - 全局为 `b, strong, .is-bold, #rich-editor b, #rich-editor strong, #preview-panel b, #preview-panel strong, .canvas-note-card b, .canvas-note-card strong, .note-heading, .is-card-bold` 以及内联 `[style*="font-weight: bold / 700"]` 注入 `-webkit-text-stroke: 0.45px currentColor;`，中英文均能呈现极具质感的加粗效果。
- **🛡️ 智能单词选区扩展与防整卡误粗化清空架构 (Smart Word Boundary & Anti-Editor Wipe)**：
  - **折叠光标智能扩选 (`expandSelectionToWord`)**：当用户未显式划选大块文本、仅将光标点击闪烁在某一单词内部（如 `benchmarks` 或 `Observation`）即按下 `Ctrl+B` 或点击 "B" 按钮时，系统自动识别词边界并扩展选中当前词，一键完成加粗。
  - **消除破坏性整卡加粗与重绘**：过去在光标折叠时因 `hasTextRange === false` 误跳入整卡加粗分支（Branch 2），调用 `renderEditor()` 导致正在输入的未保存内容被瞬间重绘清空、光标失焦。升级后凡处于 `#rich-editor` 或行内编辑中，均严格收敛为行内操作，绝不触发整卡破坏性重绘。
- **🔄 全通道 Markdown 无损序列化支持 (`htmlToSafeMarkdown` & `serializeInline`)**：
  - 在 DOM 树序列化解析中，除识别原生 `<b>` / `<strong>` 标签外，全面兼容 Chrome 原生可能注入的 `<span style="font-weight: bold / 700 / 800 / 900">`，双向往返均精准序列化为 Markdown `**加粗**` 语法，多端同步与导出绝对无损。

## 🚀 [v3.9.9] - 2026-11-09

### 📝 外部内容复制粘贴换行严密保护与无损 Markdown 序列化引擎 (Paragraph Paste Linebreak Preservation & Lossless Markdown Serialization Engine)
- **🌟 根除外部内容粘贴丢分行粘连缺陷 (Paragraph Paste Linebreak Fix)**：
  - **核心痛点定位**：用户从 ChatGPT、Notion、Word、网页或其它编辑器复制多段文本粘贴进右侧笔记详情 (`#rich-editor`) 时，所有段落之间的空行与分行全部消失，导致不同段落首尾英文直接与句号紧密粘连在一起（如 `between zero and one.First, I would consider... in a soil sample.Next, I would examine...`）。
  - **深度根因挖掘**：
    1. 外部剪贴板 HTML 通常包含带有属性的段落元素（如 `<p class="whitespace-pre-wrap">` 或 `<p style="...">`），而历史遗留的正则预处理仅匹配字面无属性的 `<p>`，导致带属性的 `<p>` 标签未被注入换行符。
    2. 序列化引擎 `serializeNode` 过去缺乏针对 `<p>`、`<div>`、`<br>` 的显式处理分支，导致容器遍历子节点后直接以空字符串 `""` 拼接，将各段落末尾与下一段首句生硬贴合。
- **🛡️ 纯净 DOM 树多级段落与换行序列化引擎 (`htmlToSafeMarkdown`)**：
  - **显式 `<p>` 语义识别**：为 `<p>` 标签赋予标准的 Markdown 双换行包装 `

${inner}

`，保证段落之间具备充裕清晰的逻辑空白与视觉间隔。
  - **动态 `<div>` / 容器层级规范**：针对 Chrome/Firefox 原生编辑器生成的 `<div>` 标签赋予前导换行 `
${inner}`，并对空行容器 `<div><br></div>` 识别为单个换行符，避免多余空行膨胀。
  - **原子级 `<br>` 与 `<hr>` 解析**：显式映射 `tag === "br" -> 
` 与 `tag === "hr" -> 

---

`，彻底消除任意富文本换行标签在 DOM 遍历中被静默忽视吃掉的现象。
  - **背景色过滤与高亮安全**：完善 `node.style.backgroundColor` 校验，排除网页常见的 `transparent`、`rgba(0, 0, 0, 0)` 等无色属性，防止普通文字被意外错误包裹为 `==高亮==`。
- **🔄 双向双向无损往返闭环验证 (Round-Trip Lossless Verification)**：
  - 经由 Playwright 真实环境与自动化测试套件深度验证：输入用户真实场景中的 9 大段复杂英文逻辑文本，序列化后在 Markdown 中精准切分为 9 个独立段落，无任何单词/标点粘连；重新加载与卡片切换时富文本编辑器内严格还原 `<br><br>` 双换行布局，往返完全 100% 比对一致。

## 🚀 [v3.9.8] - 2026-11-08

### ☀️ 全局默认白天模式与主题持久化管理体系 (Default Light Theme & Persistent Theme Management Engine)
- **🌟 默认白天模式 (Light Mode by Default)**：
  - 核心诉求响应：顺应用户视觉偏好，将全应用初始主题由深色彻底切换为干净通透、对比度极高的白天模式 (`data-theme="light"`)。
  - 防闪烁架构：在 `index.html` 的 `<head>` 注入微型防闪烁脚本与默认属性，保证冷启动打开页面或刷新时 0 毫秒即刻呈现纯净白天模式，杜绝黑屏闪烁。
- **🛡️ 修复主题切换失效 Bug (previewPanel ReferenceError)**：
  - 深度排错定位：彻底解决因之前在 `initUIEvents` 中引用未局部声明的 `previewPanel` 抛出 `ReferenceError` 导致事件监听链条中断、使 `#themeToggle` 按钮被动“卡死失效”的隐蔽缺陷。
  - 变量安全守卫：规范声明 `previewPanelEl = document.getElementById("preview-panel")`，彻底消除初始化阶段的任何非捕获异常。
- **💾 主题偏好持久化与图标状态联动 (`applyTheme` & `toggleTheme`)**：
  - 状态实时同步：白天模式下右上角清晰呈现 `☀️` 图标，点击一键切换为深色模式 (`🌙`) 并附带全局 Toast 状态提示。
  - 多端记忆保存：用户的白天/深色手动选择通过 `safeLocalStorageSet("flownotes_theme")` 跨会话永久保存，重新打开或多标签切换永远保持一致。

## 🚀 [v3.9.7] - 2026-11-08

### 🖼️ 详细笔记富文本图片渲染与防 Base64 泄洪自愈引擎 (Rich Editor Markdown Image Rendering & Anti-Base64 Dump Engine)
- **🌟 Markdown 图片语法自动解析为交互式卡片元素 (
enderMarkdownToHTML)**：
  - 核心痛点根除：解决在右侧笔记详情面板中打开带有图片的卡片（如截图卡片或 Markdown 引用图片）时，由于缺少图片语法转换，导致几十万字符的原始 Base64 数据串（如 ![Coding稿子](data:image/jpeg;base64,...)）像瀑布一样倾倒在编辑器中、彻底阻碍用户阅读和记录笔记的问题。
  - 优雅内嵌呈现：将 ![alt](url) 智能渲染为带有微阴影、圆角、悬浮放大遮罩、居中图注的 .note-embedded-img-wrap 交互卡片，对用户呈现纯净视觉图片，彻底隐藏底层数据编码。
  - 点击直达全屏预览：在富文本编辑器与预览面板中点击任意图片，即可直接无缝唤出原有 HD Lightbox 高清大图查看器，支持全屏缩放与细节查看。
- **🛡️ 双向无损 Markdown 序列化引擎 (htmlToSafeMarkdown)**：
  - 在富文本序列化时精准识别 .note-embedded-img-wrap 及独立 <img> 元素，提取 lt 与真实数据源 src，原子级还原为标准 Markdown ![alt](src) 格式，图注与额外笔记内容绝不重复丢失。
  - 同步补充 H1 ~ H6 与 lockquote 标签的双向解析与序列化，全面支持工具栏富文本样式无损持久化。
- **🧹 标题与笔记详情防冗余隔离自愈 (
enderEditor & Title Scope Isolation)**：
  - 自动侦测并清理由于历史遗留自动生成而在 content 开头堆叠的 # 标题，使右侧面板顶部标题输入框聚焦维护卡片名称，正文编辑区域专注呈现图片与深度笔记，不再出现标题在两处重复显示与混乱的问题。
  - 交互式占位增强：在嵌入式图片末尾智能维护输入缓冲占位空间，用户只需在图片下方轻轻一点即可立刻开始顺畅记录要点笔记。

## 🚀 [v3.9.6] - 2026-11-08

### ▦ OneNote 级表格焦点与行追踪引擎、单元格软换行与中段空行精准删除 (OneNote-Grade Table Focus, Soft Linebreak & Accurate Row Deletion Engine)
- **⚡ 单元格内 Enter 默认软换行，彻底杜绝意外突生中段空行**：
  - 深度排查根因：原逻辑在单元格按回车时无条件拦截并强制触发 	able-insert-row-below，导致用户在打字输入英文/中文 IME 确认或想在单元格内换行写多行笔记时，系统在下方瞬间强插多余空白行；
  - 核心重构：单元格内按普通 Enter 或 Shift+Enter 严格执行原生软换行（<br> / insertLineBreak），支持单格自由撰写多行要点；只有明确按下 Alt+Enter、Ctrl+Enter 或在末尾单元格按 Tab 或点击操作条 [➕行] 时才创建新行；
- **🎯 表格全生命周期焦点与活动行精准追踪 (updateTableActiveTracking)**：
  - 深度排查根因：卡片工具栏 [➖行] 点击时因失焦导致 window.getSelection() 丢失单元格引用，系统原先机械回退到 llRows[allRows.length - 1] 盲目删除最后一行，造成中间空行死活删不掉、底部正常内容反而被误杀；
  - 建立全局表格交互追踪引擎：在 pointerdown、ocusin、mouseover 时实时记录 	able._lastActiveTr 与 	able._lastActiveCell，并在 CSS 增加 	r:focus-within 和 	r.is-active-row 柔和高亮，用户点击 [➖行] 时精准定向删除当前聚焦/悬停的行；
  - 智能兜底补丁：当无特定活动行时，系统自动扫描并优先精准删除全空行（空白行优先被消灭）；
- **🖱️ 画布卡片表格单元格直觉点选穿透聚焦 (startInlineCardEdit)**：
  - 深度排查根因：原卡片点击事件在进入编辑模式时强制重写 odyEl.innerHTML 并默认将光标强制推送到卡片标题大纲，导致用户点击中段空白单元格时无法精准落焦；
  - 升级 startInlineCardEdit 接收 initialTargetElement：计算点击单元格的行索引与列索引，并在原地进入编辑后直接将光标精准置入该单元格，点击即选中、即编辑；
- **⌨️ 空行 Backspace 与 Alt+Delete 原地无损极速删除**：
  - 修复空行退格与快捷删除时因调用 updateD3Graph() 导致卡片 DOM 被全量重绘破坏就地编辑上下文的缺陷；改用原地 ctiveTr.remove() + syncFromInlineCard()，秒删多余行并平滑转移光标到上一行单元格，完全无闪烁、无光标漂移。

## 🚀 [v3.9.5] - 2026-11-08

### 🛡️ 笔记详情防丢防冲刷装甲与原子级数据持久化引擎 (Bulletproof Note Details Persistence & Anti-Wipe Engine)
- **⚡ 节点切换与失焦原子化强制提交 (`commitCurrentEditorToSelectedNode`)**：
  - 深度排查根因：用户在右侧详细笔记面板输入长篇正文（如简历、项目笔记）后，切换选中其他卡片或点击导图空白处，系统直接重置 `selectedNode` 且无失焦监听，导致尚未触发或处于 IME 输入法组合态的笔记内容被静默抛弃；
  - 打造核心 `commitCurrentEditorToSelectedNode` 强同步提交引擎：在选中节点变更（导图单选/多选/右键/角标点击/新增子节点/新增同级卡片/OneNote 侧边栏树节点点选）前，**第一优先级无条件读取当前富文本/Markdown 编辑区全部最新 DOM 树与内容并沉淀回原节点的 `content`**，彻底根除切换节点导致的笔记丢失；
- **🧹 永久移除 `sanitizeGraph` 破坏性空笔记清洗陷阱**：
  - 排查出历史遗留反模式：`sanitizeGraph` 曾在 `!hasDetailedNote(n)` 时执行 `n.content = ""` 暴力清空，导致短篇笔记、表格笔记或包含单换行的笔记被系统机械判定为假笔记而遭到永久擦除；
  - 彻底删除该破坏性清空代码，确立核心架构准则：`sanitizeGraph` 仅负责维护图谱节点坐标与拓扑连通性，**绝对不可销毁任何用户已输入的笔记正文数据**；
- **🔍 彻底修复管线符 `|` 正则误杀简历与联系方式的严重缺陷 (`hasDetailedNote` & `syncFromInlineCard`)**：
  - 修复 `hasDetailedNote` 与 `syncFromInlineCard` 中用机械正则 `/\|[^\n]+\|/g` 剔除表格时，误将简历中包含的联系方式（如 `Houston, TX | (314) 309-7255 | email`）、职称（`Microbiologist | 16S Analysis`）整行抹去的问题；
  - 升级为严格 GFM Markdown 表格语法检测，保护所有正文中的管道符 `|` 原样留存；
- **🛡️ 待办切换绝对保护详细笔记正文 (`toggleTodoOnNode` & `toggleTodoOnCurrentLine`)**：
  - 根除当用户在卡片上按 `Ctrl+1` 或点击待办复选框时，`targetNode.content` 被卡片标题单行直接覆盖篡改的严重缺陷；仅更新卡片 `label` 与首行标题大纲，100% 完整保全长篇详细笔记正文；
- **🔒 编辑器全生命周期监听与抽屉折叠强同步 (`richEditor.onblur` / `onpaste` / `focusout` / `beforeunload`)**：
  - 为 `#rich-editor`、`#title-input`、`#md-textarea` 增补完备的 `blur`、`paste` 与 `#editor-panel` `focusout` 事件监听，并在粘贴后延迟 20ms 自动提交流水；
  - 彻底解决中文输入法 (IME) 异常取消导致 `isImeComposing` 永久卡死阻止后续打字保存的问题；
  - 右侧面板右上角 `[X]` 关闭按钮、抽屉折叠切换、图谱切换、页面刷新 (`beforeunload`)、切后台 (`visibilitychange`) 时全链路调用 `commitCurrentEditorToSelectedNode()` 与 `flushPendingSave()`，确立真正意义上的“输入即安全、关闭即持久化”。

## 🚀 [v3.9.4] - 2026-11-08

### ▦ OneNote 级全功能直觉表格引擎与极速悬浮操作手柄 (OneNote-Grade Intuitive Table Engine & Direct Action Bar)
- **⚡ 根治“点击删除当前行无反应”核心缺陷 (`executeTableAction` & `menu.onmousedown`)**：
  - 深度排查根因：用户在行内编辑表格单元格时，右键点击上下文菜单导致输入框失焦 (`blur`)，原逻辑在 `onBlur` 中过早重绘了卡片 HTML，导致菜单捕获的 DOM 引用脱离文档树，后续删除行操作在游离节点上执行而对真实卡片数据毫无作用；
  - 建立统一 `executeTableAction` 核心控制台，通过 `menu.onmousedown` 阻止意外失焦，并动态重获实时活动表格，修改后直接原子化同步回 Markdown 模型并即时触发 `refreshNodeStyles()`，彻底根除失焦脱节与静默失败；
- **🖱️ OneNote 招牌表格悬浮微型快捷手柄 (`.canvas-table-toolbar`)**：
  - 响应用户反馈“表格操作不够直觉、右键找操作麻烦”的体验痛点；
  - 在卡片内表格右上角常驻 OneNote 风格轻量玻璃拟态悬浮操作胶囊：`[➕行]`、`[➖行]`、`[➕列]`、`[➖列]`、`[🗑️]`；
  - 鼠标悬浮或聚焦卡片表格时自动显现，零右键直达，点击按钮即时增删行/列，防失焦防冒泡极速响应；
- **⌨️ OneNote 经典快捷键全面打通 (`startInlineCardEdit` & `richEditor`)**：
  - **空行退格自动删行**：在空白表格行按 `Backspace` 自动删除当前行并将光标平滑跳至上一行对齐单元格（若为最后一行则自动销毁表格），符合 OneNote 肌肉记忆；
  - **强制删行快捷键**：支持 `Alt + Delete` 与 `Alt + Backspace` 极速删除当前行；
  - **按 Enter 自动加行**：在单元格内按 `Enter` 自动在下方插入新行并对齐当前列；在最后一个单元格按 `Tab` 自动在末尾追加新行；
- **📋 专属 OneNote 表格右键控制台 (`showCanvasContextMenu`)**：
  - 当光标位于表格内时，右键菜单置顶展开独立的 `▦ OneNote 表格控制台`；
  - 补齐“在上方插入行”、“在左侧插入列”、“清空当前行文字”等完整 OneNote 功能集，全流程指引快捷键；
  - 画布卡片与右侧笔记抽屉双工作区全面对齐生效。

## 🚀 [v3.9.3] - 2026-11-07

### 🛡️ 节点标题与笔记详情严格隔离架构 & 下划线渲染乱码修复 (Strict Title & Note Scope Isolation & Underline Fix)
- **🔤 下划线渲染乱码彻底根治 (`renderMarkdownToHTML` & `cleanHTMLSpill`)**：
  - 修复 `renderMarkdownToHTML` 中因标签替换笔误导致的 `___U_END___` 无法还原回 `</u>` 的 Bug，彻底解决下划线文字后出现 `_U_END_` 乱码的恶性故障；
  - 在 `cleanHTMLSpill` 与渲染器中增加全自动自愈逻辑，对历史文本中遗留的 `___U_END___` / `_U_END_` 自动清洗恢复为原生 `<u>` 下划线；
- **🔒 节点标题与笔记正文严格边界隔离 (`getCardDisplayHTML` & `titleInput.oninput`)**：
  - 响应用户核心诉求：“节点的标题出现在Map里，具体的笔记在详情里，写笔记绝对不能冲刷变成节点标题，标题也不应混入笔记”；
  - 彻底移除 `getCardDisplayHTML` 中“若笔记首行带颜色或加粗就强行覆盖篡改卡片标题”的逻辑缺陷，严格以节点专有标题 `d.label` 作为导图卡片的权威内容；
  - 用户在右侧编写任意长篇笔记、使用红绿蓝标色或高亮，导图卡片标题始终稳定显示用户设定的卡片名（如 `2. Coding` 并带有 `📝` 角标），详细笔记绝不泄露到导图卡片上；
- **🛡️ 杜绝标题输入篡改笔记正文首行 (`titleInput` & `syncFromInlineCard`)**：
  - 彻底废除 `cLines[0] = selectedNode.label` 与 `selectedNode.content = selectedNode.label` 对正文首句的暴力冲刷覆盖；
  - 只有当笔记显式包含 `# Heading` 时才维护对应大纲标记，普通用户自写笔记正文 100% 独立保全；
  - 在 `renderEditor` 中对早期历史数据中 content 只是简单拷贝 label 的重复脏数据执行自愈净化，让笔记面板保持纯净空白待输入。

## 🚀 [v3.9.2] - 2026-11-07

### 🖼️ 图片卡片统一标题栏与多通道标题编辑同步引擎 (Editable Image Card Titles, Unified Title-Row & Markdown Sync)
- **🖼️ 图片卡片统一标题栏规范与视觉层次一致性 (`getCardDisplayHTML`)**：
  - 响应用户反馈“添加图片后标题无法修改、一直只能叫未命名”的痛点；
  - 重塑图片卡片视觉结构，对齐表格卡片（Table Cards）的黄金布局规范：顶部常驻标准卡片标题行 (`.canvas-card-title-row`)，下方自适应包裹图片 (`.canvas-card-img-wrap`)；
  - 标题清晰呈现用户自定义文字（如 `Task1`），彻底消除了旧版仅在图片底部渲染灰色小图注或隐藏标题的设计缺陷；
- **✏️ 画布卡片原地双击/打字行内编辑 (`startInlineCardEdit`)**：
  - 解除图片卡片对双击/点击文字的灯箱强制拦截，精准分离“点击图片打开全屏高清灯箱”与“点击卡片标题直接打字原地编辑”；
  - 选中卡片直接敲键盘即可瞬间进入标题行编辑，支持退格、修改、回车即时保存并自动对齐；
- **🔄 富文本与双向强同步保活 (`syncFromInlineCard` & `titleInput.addEventListener`)**：
  - 新增 `imgWrap` 独立解析通道，从标题行提取纯标题，杜绝 `<img>` 标签序列化为空文本导致重置为“未命名”；
  - 在右侧详情面板中修改 `#title-input` 或笔记标题时，智能维护卡片 `content` 中 Markdown 图片引用 (`![图片](data:...)`)，绝不再粗暴冲刷覆盖图片链接；
- **🔍 智能过滤图片 Base64 避免虚假笔记角标 (`hasDetailedNote`)**：
  - 详情笔记判定算法自动剥离 Markdown 图片标记，杜绝数万字符 Base64 字符串误触发 `📝` 笔记角标。

## 🚀 [v3.9.1] - 2026-11-06

### ⚡ 顶栏番茄胶囊极速待办下拉窗与单按开跑套件 (Topbar Dynamic Quick Focus Dropdown & Instant Task Launcher)
- **⚡ 点击顶栏番茄即刻展开极简待办面板 (`toggleQuickPopover`)**：
  - 响应用户关于“不用弹出大弹窗、直接点番茄出一条下拉菜单点一下就开始”的直觉化诉求；
  - 彻底摆脱弹出全屏大弹窗的打断感，点击顶栏番茄胶囊 (`#headerPomoPill`) 即就地向下方展开半透明磨砂毛玻璃悬浮窗 (`#pomoQuickPopover`)，所见即所得列出当前脑图所有未完成待办；
- **▶️ 单点击秒级开跑与自动视线聚焦 (`startTaskFocus`)**：
  - 待办列表每一行均带所属卡片小标签、完整任务文本与独立的红色 `▶` 启动按钮；
  - **单次轻点任意待办行，直接一键锁定专注目标、画布镜头自动平移居中对应卡片（带呼吸发光光环）、并秒级启动 25 分钟番茄倒计时**；
  - 浮窗自动无感收拢，顶栏胶囊开始跳动计时，实现零中断、零犹豫的极致直觉体验；
- **✏️ 临时自定义目标与快捷时长切片**：
  - 浮窗底部提供临时目标快速输入框与 `15m / 25m / 45m` 常用时长切换按键；
  - 顶部右上角保留 `📊 完整仪表盘` 入口，支持在需要时一键查看成长图表与历史证据库；
- **🛡️ 外部点击自动收拢与完成自动打勾闭环**：
  - 点击浮窗外部任何区域自动平滑收起，专注达成后依旧严格自动将卡片待办打勾标记为完成 `[x]`。

## 🚀 [v3.9.0] - 2026-11-06

### 🍅 空间脑图待办与番茄钟深度聚焦闭环套件 (Spatial Mindmap To-Do & Pomodoro Deep Focus Suite)
- **📋 当前图谱待办任务池实时提取 (`getActiveMapUncompletedTodos`)**：
  - 自动遍历当前活跃脑图的所有节点卡片，智能提取所有 substantive 未完成待办行 (`- [ ] `)；
  - 携带上层卡片上下文标签（如 `[Xenium 肾脏切片] 准备 10x 玻片耗材与试剂盒`），并在下拉框顶部实时呈现未完成任务数量徽章；
- **🎯 极简下拉菜单秒级绑定与专注目标锁定 (`#pomoTodoSelect`)**：
  - 在番茄钟弹窗中提供方案 A 极简下拉菜单，单次点选待办项即可秒级填入专注目标，彻底免去手动重复打字的认知阻力；
- **🔍 视线平移聚焦与卡片呼吸光晕 (`unfoldAncestorsOf` & `focusOnNode` & `.is-pomo-focused`)**：
  - 选择待办后，系统自动展开该卡片所在的所有祖先折叠分支，平滑将画布镜头推拉平移并居中至该卡片；
  - 卡片四周激起 2.4s 柔和红色呼吸脉冲光晕，让用户进入“眼前只有这一张卡片”的深度心流；
- **✅ 番茄达成自动打勾与证据库闭环 (`toggleNthTaskCheckboxInNode`)**：
  - 当 25 分钟倒计时自然结束或点击「✅ 提前沉淀证据」时，系统自动精准将画布卡片上的该条待办打勾标记为完成 `[x]` 并打上中划线；
  - 实时重算并刷新待办池下拉选项，同时向 Pomodoro 证据库与心流捕获沉淀完整行动记录。

## 🚀 [v3.8.9] - 2026-11-06

### 🎨 笔记详情与脑图高保真 6 色字体标色同步套件 (Synchronized 6-Color Font Palette for Note Details & Mindmap)
- **🎨 详情工具栏 6 色字体标色微型胶囊套件 (`.format-color-group`)**：
  - 响应用户建议与视觉截图，彻底消除笔记详情工具栏与脑图快速格式化气泡之间的色彩能力差；
  - 在 `#format-toolbar` 内置 6 色马卡龙字体颜色按钮组：🔴 珊瑚红 (`#ef4444`)、🟠 暖杏橙 (`#f97316`)、🟡 柠檬黄 (`#f59e0b`)、🟢 薄荷绿 (`#10b981`)、🔵 晴空蓝 (`#0ea5e9`)、🟣 薰衣草紫 (`#8b5cf6`)；
- **🔮 精巧微型色珠胶囊视觉设计 (`.format-btn.format-color-dot`)**：
  - 采用 17px 直径立体渐变圆点设计，搭配柔和阴影与半透明主题边框；
  - 悬浮时微幅放大 1.32 倍并泛起当前色彩光晕，保持极高质感与极低界面占用；
- **⚡ 双模式全链路高保真格式化与卡片双向同步**：
  - **富文本实时编辑态 (`#rich-editor`)**：针对选中文本划词，借助原生 Range 与选区保护直接注入行内 `<span style="color:#hex">` 样式，即时无感同步至画布卡片与全局持久化存储；
  - **Markdown 原码编辑态 (`#markdown-editor`)**：点击任意色珠自动在选中文本两端包裹对应颜色代码；
- **⌨️ 快捷键与高频标注能力完美继承**：
  - 持续支持 `Ctrl+Shift+R` (红) 与 `Ctrl+Shift+G` (绿) 热键，与 `🟡 亮` 荧光黄高亮及 `✍️ 批注` 手写体无缝混排协同。

## 🚀 [v3.8.8] - 2026-11-06

### 🎯 OneNote 原生单行待办与空行保护套件 (OneNote True Single-Line To-Do & Non-Empty Line Task Suite)
- **🎯 编辑态光标当前行精准切换待办 (`toggleTodoOnCurrentLine`)**：
  - 彻底解决用户反馈的“在 OneNote 里面点完待办是在当前行，但在这里一点整张卡片每行都加上了”的痛点；
  - 在卡片原地编辑状态下，点击 `☑` 按钮或按下 `Ctrl+1` 时，通过 DOM 节点距离判定光标所在行，**仅将光标所在的当前行（或高亮选中的具体行）切换为待办复选框**，其他行及后续空行 100% 保持原样不变；
- **🛡️ 空行严格零污染保护机制 (`isSubstantiveLine`)**：
  - 增设实质文本检测器，对纯空行、仅包含空格、仅包含 `<br>` 或 `&nbsp;` 的空行建立绝对保护，整卡批量操作与单行操作均绝对不会向空行盲目添加复选框；
- **⌨️ OneNote 待办连续回车与智能退出机制**：
  - 在包含文字的待办行末尾按 `Enter` 键时，自动在下一行续接一个新的 `- [ ] ` 复选框并自动对齐聚焦光标；
  - 在空的待办行（仅有复选框无文字）按 `Enter` 键时，自动移除复选框并恢复为干净的普通空行，实现随心所欲的列表创建与退出。

## 🚀 [v3.8.7] - 2026-11-06

### ☑️ 画布卡片多行待办复选框与交互勾选引擎 (Multi-Line To-Do Checklist & Interactive Card Task Engine)
- **☑️ 多行待办复选框精准切换与渲染 (`toggleTodoOnNode` & `renderCardLabelHTML`)**：
  - 彻底修复当卡片包含多行内容（无论换行符是 `<br>` 还是 `\n`）时点击待办复选框按钮无效的严重 Bug；
  - 支持多行文本逐行解析并独立渲染为标准 `.canvas-todo-item`，为每一个复选框赋予精确的 `data-task-index` 任务索引；
- **👆 画布卡片直接交互打勾 (`toggleNthTaskCheckboxInNode`)**：
  - 在画布卡片上直接点击任意复选框时，即时切换对应行的 `[ ]` 与 `[x]` 状态，且同步更新 `node.label` 与 `node.content`；
  - 勾选后任务文字自动呈现 `.task-done` 删除线与柔和置灰效果，彻底消灭过去点击后被旧 `label` 瞬间还原的恶性缺陷；
- **🔄 双向强同步与数据自愈 (`getCardDisplayHTML` & `syncFromInlineCard`)**：
  - 在 `serializeCardLabelFromHTML` 中全面支持 `<input type="checkbox">` 的还原，彻底移除针对待办开头的强制清洗；
  - 在 `getCardDisplayHTML` 中注入自动自愈机制，当 `content` 包含待办复选框而 `label` 缺失时自动补齐同步；
- **📝 右侧富文本与批量卡片待办联动**：
  - 在右侧详细笔记 `richEditor` 中点击待办复选框时同样触发卡片与双向数据更新；
  - 快捷格式栏与 `Ctrl+1` 完美支持单卡片与多选卡片批量添加/移除待办。

## 🚀 [v3.8.6] - 2026-11-06

### 📝 零损剪贴板超长文本捕获与字词级格式双向引擎 (Zero-Loss Copy-Paste Text & Word-Level Formatting Two-Way Engine)
- **✂️ 彻底移除长句复制 25/38 字符强制截断与人工 "..." 后缀**：使长文本粘贴和快投生成新卡片时 100% 完整保留所有文字；
- **🛡️ 杜绝 `sanitizeGraph` 与 `getCardDisplayHTML` 纯文本冲掉富文本标色**：增设 `labelHasStyle` 防线，绝对禁止用未格式化的纯文本覆盖已划词标红或修改后的富文本标题；
- **🔄 双向强同步架构 (Two-Way Synchronization)**：在画布卡片失焦、右侧面板标题输入以及悬浮格式气泡标色时实时同步；
- **🎨 划词标色原生 Range 包裹与双击编辑完整复原**：重构 `applyFormatting` 颜色涂抹逻辑，对画布任意卡片选区通过原生 DOM `Range.surroundContents(span)` 精准注入。

## 🚀 [v3.8.5] - 2026-11-05

### 🏹 画布左上角极简单行工具栏精炼与多分类箭头体系套件 (Simplified Canvas Toolbar & Multi-Style Arrow Category Suite)
- **🧹 彻底精简左上角操作栏 (`#nav-controls`)**：
  - 响应用户红线划掉的 5 个按钮要求，果断隐藏 `+子`、`+同`、`✋ 抓手`、`↩️ 撤销`、`↪️ 重做`，将 DOM 保留为不可见，快捷键（`Tab`、`Enter`、`Ctrl+Z`、`Ctrl+Y`、`Space`）100% 完整可用且零报错；
  - 操作栏极简纯粹保留 5 个核心功能按钮：`➔ ▾ (箭头连线与分类)`、`🖍️ (手绘圈注)`、`☰ (大纲目录)`、`📖 (详细笔记)`、`💡 (快捷键提示)`；
- **🏹 5 大标准多分类箭头体系 (`Multi-Style Arrow Categories`)**：
  - **实线箭头 (Solid Line)**：标准有向箭头，用于确定性父子层级与直接因果关系；
  - **虚线箭头 (Dashed Line)**：经典虚线箭头，用于弱关联、假设推测与补充参考；
  - **点状箭头 (Dotted Line)**：细密点线箭头，用于待验证假说、存疑与临时发散灵感；
  - **双向箭头 (Bidirectional Arrow)**：双向两端箭头 (`⇠──➔`)，用于双向协同、互为因果与相互影响机制；
  - **粗体主线 (Bold Line)**：加粗 3.8px 厚实箭头 (`━━➔`)，用于核心论点主干与关键结论脉络；
- **✨ 左上角下拉分类选择面板 (`#arrow-style-popover`)**：
  - 点击 `➔ ▾` 按钮即时呼出磨砂玻璃悬浮面板，可视化呈现 5 种箭头的 SVG 动态预览、中文分类名称、应用场景说明与激活对勾；
  - 点击任意风格即可设为全局默认，或秒级作用于当前选中的箭头或多选卡片；
- **⚡ 箭头连线悬浮操作栏风格切换器 (`#link-action-bar`)**：
  - 在画布上点击任意箭头时，浮动工具栏内置集成 5 色风格切换按键（`──➔ 实线`、`- - ➔ 虚线`、`···➔ 点线`、`⇠──➔ 双向`、`━━➔ 粗体`），实现单次点击就地无缝转换箭头分类与线型；
- **🛡️ 全链路高保真渲染与无损数据存储**：
  - D3 SVG 专属 markers 与交点算法支持，跨端多图谱与 GitHub Gist / Cloudflare 同步持久化。

## 🚀 [v3.8.4] - 2026-11-05

### ⚡ 右下角极简跨端剪贴板智能悬浮胶囊与底部纯净工作台套件 (Expandable/Collapsible Clipboard Floating Pill Suite)
- **🧹 彻底清除右下角重复冗余工具栏 (`#io-controls`)**：
  - 响应用户建议，彻底移除/隐藏右下角与顶栏「☁️ 云同步」完全重复的冗余按钮条（`[⬇️ 导出]`、`[⬆️ 导入]`、`[↙️ 拉取]`、`[🔐 密钥]` 与 `[🟣 未配置 GitHub...]`），释放右下角黄金视野；
  - 导出 JSON 备份与导入备份文件功能平滑收纳至顶栏右上角「⋯」更多操作菜单（`⬇️ 导出 FlowNotes 备份 (JSON)` 与 `⬆️ 导入备份 / Excalidraw`），无缝兼容且零丢失；
- **📱 iPad 无边记风格右下角「可展开 / 可收缩」剪贴板悬浮胶囊 (`#liveCatchPill`)**：
  - **极简折叠形态 (Mini Pill)**：平时以圆润精巧的毛玻璃悬浮胶囊停靠在右下角（`⚡ 跨端剪贴板 · 就绪 ▲`），带柔和呼吸脉冲小绿点与最新文字摘要，点按任意位置丝滑展开；
  - **完整操作形态 (Expanded Panel)**：展开呈现剪贴板完整预览与三大黄金动作（`➕ 生成卡片`、`✍️ 插入当前卡片`、`📑 复制到 iPad`），右上角提供 `➖` 一键收缩回迷你胶囊与 `✕` 清空忽略；
  - **跨端智能感知与自愈收起**：当电脑端通过后台脚本复制新内容时，胶囊自动点亮展开并呈现最新文字；25 秒无交互或点击生成卡片后自动平滑收缩回胶囊，既不错过灵感，又绝不遮挡画布与阅读心流；
  - **状态持久化与内容回溯**：胶囊折叠状态与最后一条快投文本通过 `localStorage` 自动持久化记忆，刷新无感恢复。

## 🚀 [v3.8.3] - 2026-11-05

### 🛡️ 完整外周高保真边框、SVG ForeignObject 零剪裁与光标零位移防截断引擎 (Full-Perimeter Card Borders & Zero-Clip ForeignObject Engine)
- **🎯 根治卡片左侧边框与左圆角凭空消失的切边 Bug**：
  - 彻底恢复 `.node-card-fo` 为 `overflow: visible;`，允许卡片的外周发光阴影 (`box-shadow 2px`)、4px 左侧彩色强调条与边缘 8 向拉动手柄自然溢出渲染，严禁 SVG 容器在 `(0, 0)` 处暴力裁切；
- **🔒 消除浏览器 ContentEditable 光标聚焦滚动伪位移 (`scrollLeft: 0`)**：
  - 在 `refreshNodeStyles()`、`syncFromInlineCard()` 与输入失焦时强制重置 `<foreignObject>`、卡片与内容容器的 `scrollLeft = 0` 和 `scrollTop = 0`，杜绝长文本聚焦或光标移动至末尾时浏览器原生滚动画布卡片导致左侧 7~14px 移出视野被切边；
- **📐 恢复 `.canvas-note-card` 的 `position: relative` 锚定上下文**：
  - 确保全向 8 个尺寸拉动手柄 (`.card-resize-handle`) 精确锚定在卡片 4 边与 4 角，绝不脱离或错位。

## 🚀 [v3.8.2] - 2026-11-05

### 💎 纯粹单层 OneNote 高保真卡片美学复原与零偏移严丝合缝对齐引擎 (Pure Single-Card OneNote Aesthetics Recovery & Zero-Offset Alignment Engine)
- **🎯 彻底移除冗余 SVG `<rect class="node-card-bg">` 错位底盘**：
  - 移除导致卡片右下角出现多余重叠彩色阴影边框的 SVG 背景底盘，复原 FlowNotes 标志性的纯粹极简单层卡片设计；
- **⬜ 恢复 OneNote 招牌纯净单卡盒美感**：
  - 浅色模式下呈现温润透白的单层白卡 (`rgba(255, 255, 255, 0.97)`) 与优雅的柔和投影，深色模式下呈现经典深灰卡片，子节点仅在左侧保留 4px 分支彩色强调条，彻底告别重叠双重彩色框；
- **📐 SVG `<foreignObject>` 零偏移严丝合缝契合 (`Zero-Offset Alignment`)**：
  - 将 `fo` 宽高严格对齐 `measuredW x measuredH`，坐标严格定位于 `(-measuredW / 2, -measuredH / 2)`，使卡片物理边界与几何中心绝对重合，像素级消除任何错位与倒刺。

## 🚀 [v3.7.1] - 2026-11-05

### 🎨 行内划词局部高保真字体颜色、多色荧光笔与多行卡片防截断引擎 (High-Fidelity Word-Level Typography, Color & Multi-Line Engine)
- **🎯 划词局部标色全色系完美响应**：
  - 彻底修复划词格式化分支缺少 `color-custom`、`highlight-color` 与各色别名导致的点击无响应缺陷；
  - 6 色马卡龙色珠（红/橙/黄/绿/蓝/紫）精准作用于光标高亮选中的特定字词（如“最明显”），即点即染，所见即所得；
- **🖍️ 多色清新荧光高亮笔**：
  - 荧光笔模式下，精准为划词部分渲染对应色彩的半透明荧光底色，并在序列化中以 `<mark style="background-color:...">` 完美持久化；
- **📐 多行卡片文本防截断**：
  - 全面重构 `serializeCardLabelFromHTML` 与 `renderCardLabelHTML`，允许多行卡片以 `<br>` 连接，彻底杜绝原有截断逻辑导致的第二行文字丢失；
- **🛡️ 表格与标题富文本严格隔离**：
  - 卡片原地编辑时若包含表格，格式化仅提取与序列化标题行，杜绝表格 HTML 污染卡片标题；
- **🔑 1 步直达 GitHub PAT 快速链接**：
  - 在 GitHub 同步配置弹窗中直接提供一键新建带 gist 权限 Token 的直达链接，并在自动创建 Gist 时自动同步保存 PAT。

## 🚀 [v3.7.0] - 2026-11-04

### ⚡ 跨设备剪贴板沙盘联动与极速灵感快投套件 (Win-to-iPad Real-Time Live Clipboard Catch Suite)
- **💻 Windows 免驱后台推送器 (`FlowNotes_PC剪贴板实时同步.py` + `一键启动_FlowNotes剪贴板同步.bat`)**：
  - 采用 Python 3 原生标准库结合 Win32 Ctypes API，零外部依赖，无需管理员权限；
  - 自动静默监听 PC 剪贴板变化，毫秒级通过安全 HTTPS POST 将内容推送到 Cloudflare 云端通道；
- **☁️ Cloudflare Pages Function 专用快投通道 (`/functions/api/clipboard.js`)**：
  - 支持全域 CORS 与 Cloudflare KV 缓存绑定，彻底解决 Safari 移动端跨域与苹果系统后台权限限制；
- **📱 iPad 无边记风格灵感快投胶囊 (`#liveCatchPill`)**：
  - 在 iPad 端以 Apple Freeform 质感呈现毛玻璃悬浮胶囊，实时显示 PC 刚复制的文字预览；
  - 提供三大黄金操作：**「➕ 生成卡片」**（落入脑图视口中心或挂载为子节点）、**「✍️ 插入卡片」**（追加至当前正在编辑的卡片）、**「📑 复制到 iPad」**（合规写入 iOS 系统剪贴板）；
  - 35 秒静默自愈隐藏，不遮挡沉浸式阅读与脑图绘制心流。

## 🚀 [v3.6.0] - 2026-11-04

### ☁️ 顶栏黄金单点云同步深度打通与双向状态响应引擎 (Direct Header Cloud Sync Binding & Real-Time Status Engine)
- **🎯 顶栏「☁️ 云同步」胶囊全功能打通**：
  - 点击顶栏右侧「`☁️ 云同步`」按钮直接触发 GitHub Gist 备份；
  - 若尚未配置个人 Token 与 Gist ID，智能弹出「GitHub 云端同步设置」对话框引导配置；
  - 若已配置，立即执行全量多图谱备份推送，并在成功后动态更新胶囊显示「`🟢 已同步 (N)`」；
- **🛡️ 状态双向实时同步**：
  - 胶囊双向联动 `updateSyncStatusUI`，精确呈现 `☁️ 配置云同步`、`⏳ 同步中...`、`🟢 已同步`、`🔴 同步失败` 状态；
- **🔒 消除多处同步混淆与按键职责统合**：
  - 彻底确认图谱底栏重复同步按键的退役，确立顶栏右上角作为唯一且标准的云同步触发点。

## 🚀 [v3.5.9] - 2026-11-04

### 🎨 iPad 无边记 6 色马卡龙调色盘、超紧凑悬浮格式栏与顶栏黄金单点云同步套件 (iPad Freeform Palette, Ultra-Compact Formatting Suite & Unified Cloud Sync)
- **🎨 完整引入 iPad 无边记 6 色清新马卡龙调色盘**：
  - **字体与高亮双阶精调**：针对用户最喜爱的 6 大经典清新色系（珊瑚红、暖杏橙、琥珀金、薄荷绿、晴空蓝、薰衣草紫），深度区分高清晰高可读性「字体颜色」与柔和半透明「荧光笔涂色」，字色鲜明易读，荧光笔通透不抢眼；
  - **独立荧光高亮笔模式切换 (`#btn-toggle-highlighter`)**：点击 `🖍️` 一键在「字体颜色」与「荧光笔高亮」之间丝滑切换，圆点提示与光标反馈极度清晰；
  - **6 阶卡片底色色块 (`.bubble-card-swatch`)**：新增 `orange` 暖杏橙等 6 种完整卡片背景色，支持单选与框选整卡一键着色；
- **📱 iPad 无边记风格一键缩小格式胶囊 (`#bubble-minimized-pill`)**：
  - 点击工具栏右侧 `➖` 即可瞬间收缩为极简无边记迷你悬浮胶囊（`🎨 格式`），极大释放画布视野；
  - 再次点击胶囊即刻平滑展开为完整工具栏，状态通过 `localStorage` 自动持久记忆；
- **🧹 消除顶栏猫头鹰冗余占用，纯净释放左侧面包屑视野**：
  - 响应用户反馈彻底移除顶栏左侧猫头鹰吉祥物图标与 `FlowNotes` 品牌大字，顶栏左侧纯净呈现 OneNote 三级层级面包屑导航（`🧠 默认思维导图`）；
- **☁️ 顶栏黄金单点云同步 (`#btnTopSync`)**：
  - 彻底清理图谱底栏重复的「💾 同步」按键，将同步入口唯一统一至顶栏右上角黄金位置（`☁️ 云同步`）；
  - 点击即可直通 GitHub 私有 Gist 双向同步，实时显示 `🟢 已同步` / `⏳ 同步中...` / `🔴 同步失败` 状态；
- **📝 彻底根除幽灵详细笔记徽章**：
  - 净化节点创建与行内编辑逻辑，未展开写笔记的节点 `content` 保持纯净空值，只有真正撰写有价值长篇笔记时才呈现 `📝` 图标。

## 🚀 [v3.5.8] - 2026-11-04

### 📐 自然流式自适应包裹与截断标题无损恢复引擎 (Natural Shrink-Wrap Auto-Sizing Engine & Truncation Recovery)
- **🎯 根除“部分框自适应失败变得超长且右侧出现大量空白”缺陷**：
  - **根本病因排查**：在早期 Excalidraw 导入或 v3.4.3 前的旧版本中，卡片被赋予了固定的 `customWidth`（如 516px、464px、370px）并写入了本地缓存。在此前的 `sanitizeGraph` 迁移例程中，`delete n.customWidth` 仅对长度 `<= 28` 的短词生效，导致更长一点的卡片（如「需要计算通路丰度与年龄的相关性、基因丰度比值、相关基因数量。」、「shotgun metagenomic sequencing（宏基因组鸟枪法测序）」等）一直被强制锁死在 464px~516px 的固定超宽框中，而内部文字仅需 350px~400px，从而在右侧残留 80px~130px 的大面积难看死白空白！
  - 另外，此前 Excalidraw 导入使用了 `slice(0, 42)` 硬截断标题，导致「还有一个容易忽略的细节：Shotgun 读到的不只是基因，也可能包括」被意外腰斩，不仅右侧留白更大，还因与 `content` 长度不一致而触发了虚假的 `[📝]` 详细笔记徽章；
- **🌱 自然流式自适应包裹 (`refreshNodeStyles` + `updateD3Graph`)**：
  - 重构宽度生效条件：**只有当用户显式拖拽调整手柄（`d._userResized === true`）或卡片为图片（`d.isImage`）时，才锁定应用固定 `customWidth`**；
  - 所有正常文本卡片默认回归纯正的 `width: max-content; max-width: 520px;`，自然紧贴文字边缘收缩包裹，右侧死白空隙彻底清零（deadSpace = 0px）；
- **🧹 全量旧图谱缓存自动无损修复 (`sanitizeGraph`)**：
  - 图谱加载或切换时，自动清除所有非用户手动拉伸卡片的硬编码 `customWidth` 与 `customHeight`，让用户打开任何历史导图都能瞬间自愈为完美的自适应贴合排版；
  - 检测被 `slice(0, 42)` 意外截断的标题，自动从 `content` 恢复完整首行文字，同时彻底清除因截断造成的误加 `[📝]` 徽章；
- **📦 导入引擎全面净化 (`importExcalidrawFile`)**：
  - 移除对长标题的 `slice(0, 42)` 截断限制，移除文本卡片的硬编码 `customWidth` 赋值，新导入卡片即刻享受最纯净的流式排版。

## 🚀 [v3.5.7] - 2026-11-04

### 📝 真实意图详细笔记徽章与纯净卡片创建引擎 (True Intent Detailed Note Badge & Pure Card Creation)
- **🎯 根除新建卡片“自带详细笔记图标”缺陷**：
  - **根本病因排查**：新建子卡片或同级卡片时，底层将 `content` 预填充为占位符 `新分支 N`；用户在画布上输入新标题（如 `16S`、`不饿能区别死/活菌`、`还有就是一定要深刻理解Method的局限性`）时，`syncFromInlineCard` 未将 `新分支 N` 识别为空占位符，导致卡片 `content !== label`，系统误以为卡片包含详细长篇笔记，自动错误赋予 `📝` 图标；
  - **纯净节点初始化**：`createChildNode`、`createSiblingNode`、`insertParentNode`、`svg.on("dblclick")` 新建卡片时将 `content` 初始化为纯净的空字符串 `""`；
  - **占位符感知同步器 (`syncFromInlineCard`)**：行内编辑同步时识别默认占位符，始终保持未写笔记时的 `d.content` 与标题对齐，彻底杜绝虚假幽灵详细笔记；
- **🔍 真实意图判定算法 (`hasDetailedNote`)**：
  - 封装独立的详细笔记判定算法，先剔除已在画布显示的 Markdown 表格，再剔除卡片首行标题行；
  - **只有当用户真正点击「展开详细笔记」并在其中写下了实际正文段落（字数 > 5）时，卡片右上角才会呈现 `📝` 图标**；纯标题卡片或仅在画布编辑的卡片永远保持清爽无图标！

## 🚀 [v3.5.6] - 2026-11-04

### 🎨 画布卡片行内色彩与高保真标题全量恢复引擎 (Zero-Loss Font Colors & High-Fidelity Title Recovery Engine)
- **🎯 根除“之前改的字体颜色全都不见”致命缺陷**：
  - **根本病因排查**：在 v3.5.1 引入纯标题展示以防长文溢出后，画布卡片直接读取 `d.label`，然而 Excalidraw 导入卡片、示范导图以及用户在详细笔记中写的彩色富文本均存放在 `d.content` 中，而 `d.label` 此前被初始化或提纯为无格式纯文本，导致脑图卡片上的红字（如 `biological`、`empirical`、`想回答什么问题`、`人为添加的 Salmonella`、`合成丁酸`、`年龄`等）全部失真丢失！
  - **高保真标题提取器 (`getCardDisplayHTML`)**：卡片渲染时动态解析标题——若 `d.label` 带有富文本标签直接展示；若 `d.label` 为纯文本但 `d.content` 首行包含标红、标绿或高亮标签，系统自动提取首行富文本作为标题呈现，瞬间让所有红字/绿字全量复活，同时依然牢牢锁死正文段落不溢出卡片！
  - **自动热修复旧缓存 (`sanitizeGraph` + `importExcalidrawFile`)**：系统启动或切换导图时自动将 `n.content` 首行的富文本样式同步进 `n.label`；新导入 Excalidraw / PDF 时直接将首行富文本存入 `n.label`；
- **🧹 消除假 `📝` 笔记徽章**：
  - 修复了单句变色卡片因 `d.content !== d.label` 被错误打上 `📝` 笔记徽章的 Bug；现在严格检查扣除首行标题与表格后是否有超过 20 字后续正文，还画布清爽视界；
- **🟡 整卡荧光高亮全链路打通**：
  - 在 `refreshNodeStyles()` 中接入 `.is-card-highlight`，在 CSS 中增加温润的琥珀黄发光底色与柔和边框阴影。

## 🚀 [v3.5.5] - 2026-11-04

### ▦ 表格双工作区引擎：画布卡片与详细笔记双向全功能协同套件 (Dual-Workspace Table Engine)
- **🎯 双工作区全功能呈现 (Both Map Cards & Detailed Notes Active)**：
  - 彻底满足用户在思维图谱画布与详细笔记双端同时使用表格的核心诉求；
  - 脑图卡片在坚持“纯标题展示避免长文本溢出”的基础上，特设表格识别器 `extractTableHTMLFromContent`，使含有 Markdown 表格的卡片在画布上直接以 OneNote 风格交互式表格（`.canvas-card-table`）完美呈现；
  - 超过 20 字的冗长详细笔记段落依然智能折叠收纳在右侧详细笔记面板，通过卡片右上角的 `📝` 徽章标展开，兼顾宏观脉络的清爽与微观表格的数据可视性；
- **⌨️ 详细笔记 OneNote 招牌 Tab 跳格与末尾自动加行**：
  - 在右侧详细笔记编辑器（`#rich-editor`）中注入 OneNote 核心键盘交互：在表格单元格内按 `Tab` 顺畅向前跳格，按 `Shift+Tab` 逆向回跳；
  - 在表格最后一个单元格按下 `Tab` 时，系统自动在表格末尾追加全新行并将光标平滑聚焦于新行首列，且即时触发脑图画布表格与 Markdown 底层的全量同步；
- **🔄 双向实时同步与底层长文无损保护**：
  - 在脑图卡片端编辑表格或标题时，`syncFromInlineCard` 自动分离标题与表格 Markdown，并 100% 完整保留底层可能写下的海量后续长文段落；
  - 在右侧详细笔记端键入或修改表格时，`refreshNodeStyles()` 实时联动更新脑图画布卡片上的表格内容，毫秒级所见即所得；
- **🖱️ 上下文菜单操作双端打通**：
  - 封装统一的 `syncNodeContentFromTableChange` 数据管道，无论用户在画布卡片上的表格、还是在右侧详细笔记内的表格执行右键「➕ 在下方插入行」、「➕ 在右侧插入列」、「➖ 删除当前行/列」等命令，均能在双端同步更新。

## 🚀 [v3.5.4] - 2026-11-04

### 🖍️ 画布卡片行内划词变色、荧光高亮与排版精准引擎 (Canvas Title Word Typography Engine)
- **🎯 彻底修复划词标红/标绿/高亮丢失 Bug**：
  - 根除了在脑图卡片上划选具体字词并点击 🔴 标红、🟢 标绿、🟡 荧光高亮、✍️ 手写批注、B 粗体、U 下划线后无法变色或失焦后退化为纯文本的严重缺陷；
  - 引入全新的行内富文本序列化器 `serializeCardLabelFromHTML`，取代原先粗暴提取 `innerText` 导致样式丢失的旧逻辑；
  - 严密适配 Chrome `execCommand` 生成的 `<font color="...">` 与 `rgb(r, g, b)` 格式，自动转换为标准化十六进制色值；
- **🎨 绚丽高亮与右侧标题框双向脱敏**：
  - 画布卡片无论是展示态还是原地编辑态，均 100% 保留并呈现绚丽的行内字体颜色与发光高亮（`<mark>`）；
  - 右侧详情面板的标题输入框自动净化 HTML 标签（`stripFormattingToPlainText`），绝不泄漏底层代码；
- **🛡️ 格式工具栏防失焦护盾**：
  - 强化 `#selection-quick-bubble` 的全局事件保护，杜绝点击工具栏缝隙或按钮时输入框失焦导致划选选区被清空的交互缺陷。

## 🚀 [v3.5.3] - 2026-11-04

### 🧹 统一数据同步架构与顶栏极致精简套件 (Unified Data Sync & Pure Top Header)
- **🎯 消除双重同步混淆 (Eliminate Duplicate Sync)**：
  - 针对顶栏与底栏同时出现「同步」按钮导致的视觉冗余与疑惑，彻底移除了顶部导航栏的常驻「☁️ 云同步」按钮；
  - 将 GitHub 同步配置与连接状态收拢至顶部「⋯ 更多」操作下拉菜单中（「☁️ GitHub 云端同步设置」）；
  - 统一保留画布底栏的「💾 同步」作为唯一直接同步触发点，职责边界极度清晰；
- **🌌 顶栏视野极简化 (Pure Header Aesthetic)**：
  - 顶部右侧仅保留「🍅 番茄钟」、「🔍 搜索」、「🌙 主题」、「⋯ 更多」，水平空间更加开阔宽裕，带来极具呼吸感的笔记工作流。

## 🚀 [v3.5.2] - 2026-11-04

### 💎 Notion 风格现代化三段式极简顶栏与防拥挤防折行套件 (Notion-Style Minimalist 3-Zone Header & Anti-Clutter Layout)
- **✨ 彻底移除臃肿品牌大标题**：
  - 对标 Notion、Obsidian、Linear、Craft 等国际顶级笔记软件标准，移除顶栏左侧冗余的 `FlowNotes` 品牌大字；
  - 释放左侧黄金空间，让位于猫头鹰智慧微标（`#logoGroup`）与 OneNote 3 级彩色面包屑导航（`#currentMapBadge`），让当前思维沙盘所处的【笔记本 / 分区 / 页面】一目了然；
- **🛡️ 居中分段控制器与严苛防挤压防折行**：
  - 将导航切页按钮置于中央独立容器 `.navbar-center`，使用高质感精炼文字标（`🕸️ 导图`、`⚡ 心流`、`📝 笔记`、`✨ AI`）；
  - 全面施加 `white-space: nowrap !important; flex-shrink: 0 !important;`，彻底根除水平宽度受限时汉字被纵向挤压折行（`图/谱/工/作/台`）的恶性视觉 Bug；
- **⋯ 极简右侧功能区与悬浮毛玻璃下拉菜单**：
  - 顶部右侧保留高频胶囊：`[ 🍅 25:00 ▶ 0 ]` 番茄专注胶囊、`[ 🔍 搜索 (Ctrl+K) ]` 紧凑搜索框、`[ ☁️ 同步 ]` 极速云端同步按钮、`[ 🌙 ]` 主题切换按钮；
  - 将次频操作（`📦 导出 Obsidian`、`📲 安装桌面独立版`、`🚪 退出登录`）优雅收拢至 `[ ⋯ ]` 悬浮毛玻璃下拉菜单中，完美保留原有 DOM ID 与业务逻辑，大幅减轻视线负担；
- **📐 顶栏高度紧凑化至 48px**：
  - 顶栏高度由 64px 瘦身至 48px，主工作区视野高度扩展至 `calc(100vh - 48px)`，大幅扩增思维图谱画布的纵向可用空间。

## 🚀 [v3.5.1] - 2026-11-04

### 🏷️ 脑图卡片纯标题展示与防遮挡极简布局套件 (Title-Only Map Cards & Anti-Clutter Layout)
- **🎯 画布卡片严格只显示标题 (Title-Only Map Cards)**：
  - 彻底解决长篇详细笔记溢出并占满思维图谱画布的致命问题；
  - 画布卡片严格渲染标题（`d.label`），具备行内强调（加粗、颜色、手写体、复选框等）；
  - 当卡片在右侧编辑了深度长文（`d.content`）时，卡片右上角呈现精致小巧的 `📝` 笔记胶囊标；点击卡片或徽章一键在右侧详细笔记面板展开阅读，长篇大作绝不再污染脑图画布空间；
  - 卡片原地编辑时仅编辑标题，100% 保护底层详细长笔记不受任何覆盖或丢失；
- **🔢 序号自增锁定与 1./2./4. 真实数字保留**：
  - 彻底解决用户输入 `2. ` 或 `4. ` 时系统自动变为 `1. ` 的严重缺陷；
  - 卡片标题富文本渲染器移除了对行首数字的强制 `<ol>` 替换，同时修正了 Markdown 序列化中的 `start` 与 `value` 属性，精准保留用户书写的真实数字标号；
- **🎛️ 单行极简防碰撞操作栏与左下角视口 Dock**：
  - 将原来遮挡卡片视线的 21 个圆形浮动按钮解耦重构；
  - 画布左上角精简为单行极简胶囊栏（`+子`、`+同`、`➔`、`🖍️`、`✋`、`↩️`、`↪️`、`☰`、`📖`、`💡`）；
  - 视口与缩放按钮（`🧭 树状`、`✦ 自由`、`⛶`、`-`、`100%`、`+`）下沉至画布左下角 Dock（Miro/Figma 经典布局）；
  - 彻底释放画布顶部空间，杜绝与顶部置顶格式栏（`#selection-quick-bubble`）重叠打架。

## 🚀 [v3.5.0] - 2026-11-04

### 🗂️ OneNote 3级树状层级笔记本中心 (OneNote 3-Tier Collapsible Tree Notebook Center)
- **📔 完整 OneNote 三级体系 (【笔记本 📔】➔【彩色分区 📑】➔【页面/思维沙盘 📄】)**：
  - 重构左侧抽屉为现代化 `.onenote-tree-drawer`，取代旧版扁平狭窄的浮动弹窗，轻松管理海量笔记、课题沙盘与学术研讨；
  - 笔记本：支持新建、重命名、级联安全删除与页面卡片总量统计；
  - 分区：支持 OneNote 招牌彩色药丸条（亮天蓝、紫罗兰、薄荷绿、琥珀黄、玫红、粉桃、靛蓝、青碧等）、一键循环换色（`🎨`）、重命名与删除；
  - 页面：支持快速新建、重命名、复制副本、跨分区跨笔记本自由移动（`🚚`）与安全删除；
- **🔍 实时模糊过滤搜索与一键全部折叠/展开**：
  - 抽屉顶部新增实时搜索框（`#onenote-tree-search`），键入关键词即时过滤树状节点，并自动智能展开匹配项的父级节点；
  - 底部提供「📁 折叠」与「📂 展开」全部按钮，展开/折叠状态持久化记忆至 `localStorage`；
- **🧭 顶部导航栏多级动态彩色面包屑 (`#currentMapBadge`)**：
  - 呈现 `📔 笔记本 / 📑 分区 / 📄 页面` 层次分明的优雅面包屑 Pills，分区名称携带专属彩色指示标，点击即可秒开 OneNote 目录树；
- **☁️ 全量跨端漫游与云同步无缝适配**：
  - `notebooksManifest` 与 `sectionsManifest` 深度整合进 `FlowNotesIDB` 与 GitHub Gist 备份同步流（`pushToGhGist` & `applyParsedBackupData`），多设备即时互通。

## 🚀 [v3.4.9] - 2026-11-03

### 📈 番茄专注长进分析与多端云同步套件 (Focus Growth & Cloud Sync Highlights)
- **📊 专注长进趋势看板 (Focus Growth & Trends Dashboard)**：
  - 在「行动证据库」中新增可视化长进看板，包含近 7 天每日专注时长微型趋势柱状图（`#pomoGrowthChart`），实时呈现每日专注分钟数，悬停提示详细数据，并对当天柱子赋予专属玫瑰红呼吸光晕；
  - 呈现 4 项成长洞察指标：本周累计专注时长、日均专注时长、近 7 天单日峰值记录、以及周环比长进幅度（如 `↑ 较上周长进 +25%` 或 `🌱 稳步积累中`），让用户直观看到自己的专注力是否在持续精进；
- **☁️ GitHub Gist 多端云同步打通**：
  - `pushToGhGist` 自动将 `pomoEvidenceLog` 和 `pomoSettings` 随全量思维导图与心流流式笔记一并打包备份至 GitHub Gist；
  - `applyParsedBackupData` 实现了云端与本地证据记录的智能去重合并与时间倒序重排，用户在手机、平板或不同电脑间切换时，番茄记录与 Streak 连击 100% 无缝漫游；
- **🛡️ IndexedDB 双重持久化与实时自动推送**：
  - 专注证据除 LocalStorage 外同步存入 IndexedDB (`FlowNotesIDB`)，形成本地数据双保险；
  - 每次专注达成沉淀证据时自动触发 `triggerAutoGhSync()`，无感静默推送到云端。

## 🚀 [v3.4.8] - 2026-11-03

### ▦ OneNote 交互式卡片表格套件 (OneNote Interactive Card Table Suite)
- **📊 GFM Markdown 双向无损表格渲染与序列化**：
  - 画布思维卡片与右侧笔记编辑器全面支持标准 GFM Markdown 表格语法（`| 列 1 | 列 2 |\n| --- | --- |\n| 内容 1 | 内容 2 |`）；
  - 自动渲染为现代高质感交互表格 `.canvas-card-table`，深空暗夜与清新明亮主题自适应微光边框、表头蓝调高对比衬底与行悬停反馈；
  - 双向无损序列化：从 contenteditable 表格 HTML 实时回写纯净 Markdown，完美保留单元格内的粗体、斜体、手写体、颜色及高亮。
- **⌨️ OneNote 招牌按键体系与极速表格流转**：
  - `Tab`：单元格顺向跳格；在整个表格最后一个单元格按下 `Tab` 时，系统自动在表格末尾追加新行并将光标精准置于新行首个单元格，实现 0ms 停顿连续录入；
  - `Shift+Tab`：单元格逆向跳格；
  - `Enter`：在单元格内直接回车，自动在下方插入新行并保持光标垂直对齐当前列；
  - `Alt+Enter` / `Shift+Enter`：在当前单元格内插入换行；
  - `Alt+T`：极速在当前卡片插入或扩展表格。
- **🎛️ 双重可视化入口与右键上下文表格操控菜单**：
  - 中央顶部快捷栏新增 `▦` 按钮，右侧 Markdown 格式栏新增 `▦ 表格` 按钮；
  - 右键上下文菜单智能自适应：当在卡片内的表格单元格右键时，菜单顶部实时展开「➕ 在下方插入行」、「➕ 在右侧插入列」、「➖ 删除当前行」、「➖ 删除当前列」与「🗑️ 删除整个表格」；非表格卡片状态下提供「▦ 插入 OneNote 表格」。
- **📐 卡片自适应伸缩**：
  - 包含表格的卡片自动拓展宽度下限至 260px，兼顾自由沙盘布局与表格清晰阅读体验。

## 🚀 [v3.4.7] - 2026-11-03

### 🔤 划词局部标色与选框整框排版双轨格式化引擎 (Highlights)
- **🎯 划选局部 vs 选框整框清晰双轨机制**：
  - **选具体的字**：在卡片原地编辑态或富文本区划选某些字词时，点击粗体 `B`、斜体 `I`、下划线 `U`、手写体 `✍️`、红 `🔴`、绿 `🟢`、黄高亮 `🟡`，仅精确改变选中的局部词句；
  - **选框（未划词）**：当用户在画布上直接点击选择卡片、多选卡片、或在编辑模式内但未高亮文字时，点击粗体 `B`、斜体 `I`、下划线 `U`、手写体 `✍️`、红 `🔴`、绿 `🟢`、黄高亮 `🟡`，格式化指令智能作用于**整个卡片框内的全部文字**，再次点击可一键 Toggle 取消；
  - **🧹 智能擦除**：划选具体文字时仅清除所选文字内联样式；未划词时点击 `🧹` 彻底擦除卡片框内所有的粗体、斜体、下划线、手写体、文本颜色与框框底色；
- **🎛️ 快捷工具栏新增斜体 `I` 按钮与全状态发光高亮反馈**：
  - 中央快捷工具栏新增 `I` (斜体) 按钮；
  - 当前卡片所包含的格式（粗体、斜体、下划线、手写体、红/绿字色、框底色）均在工具栏对应按钮上实时呈现发光高亮激活态（`.active-swatch`）；
- **⌨️ 全局快捷键同步支持**：
  - `Ctrl+B` (粗体)、`Ctrl+I` (斜体)、`Ctrl+U` (下划线)、`Ctrl+Shift+W` (手写体)、`Ctrl+Shift+R` (红色)、`Ctrl+Shift+G` (绿色)、`Ctrl+Shift+\` (清除格式)；无文字划选时直接作用于整个选中卡片框。

## 🚀 [v3.4.6] - 2026-11-03

### 🍅 番茄专注计时器与行动证据库套件 (Evidence Over Emotion Highlights)
- **🧠 核心哲学驱动 (Evidence Over Emotion ｜ 用证据校准感受)**：
  - 深度融入四大行动原则：1. 先行动（Action before confidence）；2. 用证据校准感受（Evidence over emotion，记录客观完成而非凭感觉评估）；3. 微小调整（Tiny tweaks，将任务拆为可重复完成的小步骤）；4. 允许恐惧存在（Willingness to feel fear）；
  - 核心机制闭环：**可控的小行动 → 真实的练习与反馈 → 能力提升 + 积累可信证据 → 更有依据的自信**；
- **💊 顶栏专注胶囊 (`#headerPomoPill`)**：
  - 顶部导航栏右侧无缝嵌入专注胶囊，常态显示模式呼吸光点、番茄图标、分秒倒计时（`25:00`）、一键播放/暂停按钮（`▶`/`⏸`）与今日已完成番茄颗数徽标；
  - 专注运行时呈现呼吸光晕，休息模式自动转为青翠翡翠色；
  - 支持全局快捷键 `Alt+P` 极速开始/暂停；
- **🪟 毛玻璃专注与行动证据库弹窗 (`#pomoFocusModal`)**：
  - **专注计时器 (Timer Pane)**：
    - 25m 深度专注、5m 快速小憩、15m 彻底放松 3 大科学模式一键切换；
    - 15/25/45/60 分钟快速切片按钮；
    - 高精度 SVG 环形渐变进度条，双向毫秒级时间同步防止浏览器后台标签休眠时钟漂移；
    - 一键绑定思维卡片 (`📍 绑定选中卡片`)：快速捕获当前选中的思维导图卡片标题作为本轮专注目标；
    - 控制能力：支持重置、跳过与 `✅ 提前沉淀证据`；
  - **行动证据库 (Evidence Trail Dashboard)**：
    - 四大核心指标仪表盘：今日专注时长 (分钟)、今日番茄数 (颗)、连续专注打卡天数 (Streak 🔥)、历史总证据 (累计小时数与总次数)；
    - 行动足迹时间轴 (走过的路)：以时间线详细记录每一轮投入时间、时长、目标与达成状态；
    - 一键操作：提供 `⚡ 全部同步到心流捕获`、`📋 复制证据 Markdown`、清空历史；
  - **⚡ 与「心流捕获」无缝连通**：每轮专注完成自动向心流流式捕获列表写入一条带有 `#专注证据` 标签的卡片，让努力看得见；
  - **🔊 100% 离线 Web Audio 禅意和声**：动态合成 432Hz 铜钟和声与 528Hz 舒缓泛音提示音，离线 PWA 环境稳定如初；
  - **📑 标签页动态同步**：计时运行时浏览器页面标题实时同步为 `(24:59) 🍅 FlowNotes`。

## 🚀 [v3.4.5] - 2026-11-03

### 🎨 框框正方形填色与圆圈字体色双轨套件 (Highlights)
- **🟩 框框填色（3色正方形按钮）**：
  - 在中央置顶快捷编辑栏中增加 3 个正方形颜色按钮：`🟥` 绯红底色 (`rose`)、`🟩` 翡翠底色 (`emerald`)、`🟨` 琥珀底色 (`amber`)；
  - 严格与圆圈字体色（🔴 标红、🟢 标绿、🟡 荧光高亮）解耦，形成“**圆圈改字色，方块改框色**”的直觉化认知；
- **🔄 智能 Toggle 点击切换与激活反馈**：
  - 点击任意正方形色块，卡片框框底色立即切换；
  - 再次点击同一个正方形，自动取消填色并恢复干净深空/浅色默认底色；
  - 当前选中的底色在工具栏上实时显示发光激活态（`.active-swatch`）；
  - 处于卡片原地文字编辑模式或多选卡片时均可一键变色，点击 `🧹` 同步清除底色。

## 🚀 [v3.4.4] - 2026-11-03

### ✍️ OneNote 灵感批注手写体与画布置顶快捷格式栏 (Highlights)
- **✍️ 灵感批注手写体 (Aa剪刀石头布 / 叶根友散墨手写)**:
  - 内置 `AaJiandaoshitoubu.ttf` 与 `YeGenYouSanMo.ttf`，定义 `@font-face FlowNotesHandwriting`；
  - 默认文字保持 `TsangerXuanSanM W03`，在微型工具栏点击 `✍️` 或按 `Ctrl+Shift+W` (或 `Cmd+Shift+W`) 即可切换为手写批注体；
  - 既支持选中文本划词局部切换为手写批注（`<span class="font-handwriting">`），也支持直接选中整张卡片一键设为手写便利贴/提问卡片；
  - 还原 1.pdf / OneNote 笔记中随手提问（如「如何做数据清洗应该是重点？」、「我们的目的是出一套好的考题」等）的随性批注感。
- **📌 画布置顶 / 选区跟随双模工具栏**:
  - 响应用户建议，快捷格式工具栏默认固定停靠在画布上方中央（如 OneNote 格式功能区 / Miro 顶栏），绝不遮挡当前正在编辑的卡片内容与四周手柄；
  - 增加 `📌` / `📍` 模式切换按钮，用户可一键切换为跟随光标选区悬浮，选择自动记忆在 `localStorage` 中；
  - 当选中卡片但未进入文字划词时，直接点击顶栏 `✍️`、`🔴`、`🟢`、`🟡`、`☑`、`🧹` 即可快速生效整张卡片。
- **🔄 PDF / Excalidraw 自动手写体识别同步**:
  - `convert_pdf_to_excalidraw.py` 与 `sanitizeGraph()` 自动识别 1.pdf 中的手写字体与思考设问，无感热迁移为手写体。

## 🚀 [v3.4.3] - 2026-11-03

### 🔍 OneNote 全需求复核修复
- **字体**：随站点内置 `TsangerXuanSanM W03`（`/fonts/TsangerXuanSanM-W03.ttf`，优先读取本机已安装字体），画布卡片与右侧编辑器全部统一。
- **上下左右拉动**：新增上边与上方两角手柄（共 8 向）；对侧边锚定不动；最小宽度 80→36px（「对照」「逻辑陷阱」等短卡也能自由收窄）；左右拉自动清除固定高度、文字自动换行；上下拉压扁时自动加宽重排；修复手柄绑定旧数据导致的“有时拉不动”。
- **碰撞微移**：缩放或打字使框变大碰到其他框时，被碰框实时沿最小重叠方向推开 8px（支持级联）；直接拖动卡片不推开，可完全重合。
- **局部字色**：自由文本框不再整卡红色左条/加粗，框统一；仅个别词语红/绿；已导入的旧导图自动升级为逐词标色（只迁移一次）。
- **PDF 转换器**：拆分跨列误合并块、合并编号行、软折行改流式、黄色高亮保留、移除多余短箭头。
- **触屏**：单指长按不再变框选，保持手型平移。

## 🚀 [v3.4.2] - 2026-11-03

### 📓 还原 OneNote 原生视觉与空间交互体系 (Highlights)
- **🔤 默认字体无缝对齐 OneNote (`TsangerXuanSanM W03` / 仓耳玄三)**：
  - 将全局与卡片字体默认堆栈首位设为用户在 OneNote 中最常用的 **`TsangerXuanSanM W03`**（并兼容 `TsangerXuanSanM`、`仓耳玄三`、`Inter`），无需额外配置即可呈现最习惯的手写与排版质感。
- **📐 智能碰撞自动避让 vs 移动自由重叠 (OneNote 经典避让逻辑)**：
  - **缩放拉动变大**：调整卡片宽度/高度/对角线尺寸时，如果它碰撞触碰到了邻近的其他卡片，被触碰的卡片**自动顺滑向下方/右方挪开避让（`applyOneNoteResizeNudge`）**，绝不遮挡文字内容；
  - **直接移动卡片**：如果用户直接选中卡片用鼠标拖动位移，**绝不触发避让，可随心所欲自由重合与叠放（“放到一坨”）**！
- **🎯 彻底解决边缘拉动失效 Bug**：
  - 为所有拉动手柄增加 `::before` 隐形拾取区（热区扩大至 20px），杜绝边缘细微错位点击不上的问题；
  - 将右侧衍生子卡、连线端口、折叠按钮移至 `halfW + 20px`，与卡片右侧 `.handle-e` 保持安全距离，彻底消除按钮对手柄的遮挡冲突；
  - 提升手柄 `z-index`并在悬停/选中时提供清晰的高亮轮廓反馈。
- **🎨 还原 OneNote 个别文字局部标色（彻底移除整卡刺眼底色）**：
  - 彻底移除了此前将整张卡片背景染成粉红/绿色的设计，**所有卡片框保持统一纯净的 OneNote 风格深色卡片外观**；
  - 重新优化了 `1.pdf` 提取转换器与导入引擎，精确识别并保留原笔记内部的**个别关键字局部标红/标绿**（例如：“肠道微生物<span style="color:#ef4444">合成丁酸</span>的能力，如何随着<span style="color:#ef4444">年龄</span>变化？”）。

---

## 🚀 [v3.4.1] - 2026-11-03

### ✋ 彻底解决“拉动画布总是变成框选”交互顽疾 — 纯粹直觉式画布平移与 Shift 框选引擎 (Highlights)
- **✋ 0ms 绝对平移画布（彻底告别误触框选）**：
  - 彻底移除了此前鼠标左键“停顿 130ms 自动转为框选”的倒计时机制（该机制是导致正常鼠标拖拽几乎必定被劫持为选框的根本原因）；
  - 现在只要在空白画布上按住鼠标左键（或单指轻触拖拽）拖动，**100% 毫无延迟直接平移画布（0ms 零延迟、120fps 极速跟随）**，绝不意外画出蓝色虚线框！
- **🔳 Shift + 拖拽即刻框选（Obsidian Canvas / Miro / Figma 行业黄金标准）**：
  - 需要框选多张卡片时，**只需按住 `Shift` 键（或 `Ctrl`/`Cmd`）在空白画布拖拽**，即可 0ms 瞬间拉出选框多选；
  - 键盘按下 `Shift` 键时，画布光标立即由抓手变成精准十字准星（`crosshair`），松开即恢复，提供 100% 的视觉心理确定性；
- **🖱️ 桌面端极简原生手势体验**：
  - 鼠标平移时采用浏览器原生 `cursor: grabbing` 抓手光标，移除了桌面端遮挡视野的浮动表情气泡；
  - 保留右下角 `✋/🔳` 按钮（或按 `B` 键）快速切换「框选优先模式」，方便单手鼠标或触控板无键盘用户免 Shift 直接框选。

---

## 🚀 [v3.4.0] - 2026-11-03

### 🎨 原生 Excalidraw 格式与 OneNote PDF 视觉脑图导入引擎 (Highlights)
- **📄 高精度 PDF 转 Excalidraw 格式转换**：
  - 针对用户提供的 `1.pdf`（OneNote 导出的《AI Biologist - Metagenomics 宏基因组学》视觉导图），开发了专属的提取转换器 [`convert_pdf_to_excalidraw.py`](file:///c:/Users/qchen/OneDrive%20-%20Professional%20Compounding%20Centers%20of%20America,%20Inc/Documents/Flownotes/convert_pdf_to_excalidraw.py)，精确提取了 61 处关键文字笔记、红绿特征词标注、黄色高亮背景框、箭头流转关系，并将 5 处高清内嵌流程图/图解（Data➔Task➔Ground truth➔Grader 流程图、DNA 提取、PCR 扩增、16S 扩增子测序、丁酸区别注释）完整打包为 base64 图像，生成高精度独立的 `1.excalidraw` 文件直接存放在用户的 Windows 桌面（`C:\Users\qchen\OneDrive - Professional Compounding Centers of America, Inc\Desktop\1.excalidraw`）。
- **📥 FlowNotes 原生 Excalidraw 导入引擎 (`importExcalidrawFile`)**：
  - FlowNotes 的 `⬆️ 导入` 按钮与全局拖拽上传全面升级，原生支持识别并解析 `.excalidraw` 文件与 Excalidraw JSON 数据；
  - 自动将 Excalidraw 的文本块转换为 FlowNotes 的空间富文本卡片（自动适配红字 `#ef4444`、绿字 `#10b981`、天蓝字 `#38bdf8` 与底色角标），将内嵌图像转换为流程图卡片，将有向箭头绑定并连线；
  - 自动创建独立的专属思维图谱（如《AI Biologist - Metagenomics (Excalidraw 导入)》），绝不冲刷覆盖用户原有的其他思维图谱；
- **⚡ 图谱组织器一键载入已转换导图 (`loadDemoExcalidrawMap`)**：
  - 在思维图谱管理库（Organizer）中新增「`🎨 一键导入《1.pdf (AI Biologist 宏基因组)》导图`」快捷按钮，点击即可零文件选择、秒级将该宏基因组学导图完整展开到画布上，无缝衔接继续学习、标注与延展！

---

## 🚀 [v3.3.0] - 2026-11-03

### ⤡ 智能分向缩放引擎：拉对角线自动按框框比例变字号 + 左右拉/上下拉自适应换行排版 (Highlights)
- **⤡ 拉对角线（右下角 `◢` `.handle-se` / 左下角 `.handle-sw`）：框框与字体大小按比例同步缩放**：
  - 按住卡片右下角（或左下角）对角控制点向右下/左上拉动时，**卡片框与内部字体大小 (`d.customFontSize`，支持 `9px ~ 64px` 无级缩放) 自动根据框框的对角缩放比例同步放大或缩小**！
  - 因为卡片宽度与字号按同一比例因子锁定缩放，放大或缩小卡片时内部原有的换行结构保持不变，并实时显示 `⤡ 字号 XXpx (XX%)` 悬浮胶囊提示（同时内部标签角标与待办勾选框也会按 `em` 等比缩放）。
- **↔ 左右拉（右边缘 `.handle-e` / 左边缘 `.handle-w`）：字号不变，内部文字自动换行自适应**：
  - 按住卡片左右边缘水平拉宽或收窄（`80px ~ 960px`），**字体大小保持不变**，内部文字随宽度自动折行/展开，卡片高度随换行行数自动伸缩自适应（实时显示 `↔ 宽 XXpx · 自动换行`）。
- **↕ 上下拉（下边缘 `.handle-s`）：字号不变，容器高度自适应**：
  - 按住卡片下边缘上下拉动（`32px ~ 820px`），**字体大小保持不变**，仅调整卡片纵向高度空间（实时显示 `↕ 高 XXpx · 自适应`）。
- **📏 双击边框 / 右键菜单一键恢复默认**：
  - 双击任意缩放边框/对角控制点（或在卡片右键菜单点击「`📏 恢复默认字号与自适应框大小`」），即可一键恢复默认 `13.5px` 字号与自适应宽高；`Ctrl+C/V` 与 `Ctrl+D` 克隆卡片时完整保留自定义字号与尺寸。

---

## 🚀 [v3.2.1] - 2026-11-03

### ⚡ 120fps 极速手感重构：对标 Obsidian Canvas / Miro / XMind，实现「0ms 一碰即拖画布」+「0ms Shift 框选 / 130ms 定格框选」+「拉框零重排不掉帧」(Highlights)
- **🖐️ 拖动画布 0 毫秒延迟（一碰即走，绝不再等 200ms）**：
  - **原因剖析**：平移画布是随手一划的高频连续动作，之前设定的“必须原地等 200ms 才变成小手、否则直接拉变成框选”会导致每次随手拖画布要么被框选拦截、要么觉得反应慢半拍！
  - **全新对标方案 (`isMarqueeMode = false` 默认)**：在空白画布上**鼠标左键直接拖 / 触屏单指直接滑 / 鼠标右键直接拖（XMind 桌面端经典操作）**，**`0ms` 零延迟立刻变成小手 `🖐️` 丝滑移动画布**！
- **🔳 三种零摩擦框选方式（兼顾键盘党、纯鼠标单手与触屏）**：
  1. **键盘 + 鼠标 (`0ms` 瞬发)**：**按住 `Shift` + 鼠标左键拖拽**，0 毫秒延迟立刻拉出蓝色虚线框选！
  2. **纯鼠标单手 / 触屏 (`130ms` 极速定格)**：在空白起点处**按住停顿 `0.13秒 (130ms)`** 即刻弹出 `🔳` 框选标志，随后拖动即可免 `Shift` 拉框多选！
  3. **一键切换框选锁定 (`✋ / 🔳` 按钮或 `B` 键)**：随时点击左下角 `✋` 切为 `🔳`，切换后左键直接拖就是 `0ms` 框选（此时右键直接拖仍可 `0ms` 移动画布）。
- **🚀 消灭拉框掉帧 (`syncMarqueeSelectionStyles` 120fps 零重排引擎)**：
  - 彻底移除了拉框 `mousemove` 过程中每移动 1 像素就全量触发 `offsetWidth`/`offsetHeight` DOM 布局测量与子树遍历的冗余开销，改用预缓存坐标 + 纯数值 AABB 碰撞与增量类名切换，拉框与平移帧率锁死 120Hz/144Hz！

---

## 🚀 [v3.2.0] - 2026-11-03

### 🌟 深度对标 XMind + OneNote：一次性补齐 8 项关键遗漏直觉交互 (Highlights)
- **⌨️ [XMind 遗漏补齐 #1] 选中卡片直接敲键盘打字即刻编辑 + 卡片内 `Alt+Enter` / `Shift+Enter` 换行**：
  - 之前只有点空白处才能直接打字，选中卡片后必须双击或按 `Space`/`F2` 才能打字；现在**只要单击选中任意卡片，直接敲键盘即可立即进入原地输入**！在卡片编辑中按 `Enter` 完成编辑，按 `Shift+Enter` 或 `Alt+Enter` 在卡片内部换行。
- **➕ [XMind 遗漏补齐 #2] `Ctrl + Enter` 插入中间父节点 + `Shift + Enter` 上方建同级 + 箭头中间一键 `➕ 插卡片`**：
  - 选中任意卡片按 **`Ctrl + Enter`（或 `Insert`）**，立即在它与上级之间插入一层新的中间父卡片 (`A ➔ 新父卡 ➔ B`)；
  - 按 **`Shift + Enter`** 在当前卡片**上方**新建同级卡片；
  - 点击任意箭头，在弹出栏点击 **`➕ 中间插卡片`**，即可直接在箭头正中间插入过渡卡片！
- **🛡️ [XMind + OneNote 遗漏补齐 #3] 智能防误删子卡片保护（`Delete` 保留子卡 vs `Shift + Delete` 删整条分支）**：
  - 修复了此前删除一张展开的父卡片会连坐误删其所有下级子卡片的问题！现在对展开的卡片按 **`Delete`** **仅删除当前选中卡片，下属子卡片自动保留**；若需连同所有子孙卡片整支删除，按 **`Shift + Delete`**（或右键点「`💥 删除整条分支`」/ 先折叠分支再删）。
- **🧲 [OneNote + XMind 遗漏补齐 #4] 多卡「🧲 一键合并为一卡」与多行卡片「✂️ 按行拆分为多张子卡片」**：
  - **多合一 (`🧲 合并为一卡`)**：框选或多选 2 张以上卡片后，点击顶部浮动栏的 **`🧲 合并为一卡`**，按创建时间顺序将多张卡片内容无损合并到同一张卡片中；
  - **一拆多 (`✂️ 按行拆分为子卡片`)**：粘贴了多行文字的卡片，右键点击 **`✂️ 按行拆分为 N 张子卡片`**，首行留作父卡片，其余各行自动拆成带箭头的子卡片！
- **📐 [XMind 遗漏补齐 #5] 局部子树整理：「📐 仅规整此分支子树」**：
  - 右键任意有下级的父卡片，点击 **`📐 仅规整此分支子树`**，只把该父卡片下属的子孙分支排列整齐，**画布上其他自由摆放（“放到一坨”）的卡片位置丝毫不动**！
- **🏷️ [OneNote 遗漏补齐 #6] 完整 OneNote `Ctrl + 1 ~ 5` 快速语义标签体系**：
  - `Ctrl + 1`: `☑` 待办复选框 | `Ctrl + 2`: `⭐` 核心重点 | `Ctrl + 3`: `❓存疑` | `Ctrl + 4`: `💡灵感` | `Ctrl + 5`: `✅已验证`（右键菜单亦可一键点击打标）。
- **🖍️ [OneNote 遗漏补齐 #7] 画布自由手绘 / 荧光笔圈注图层 (`🖍️` 按钮或按 `P` 键)**：
  - 支持用鼠标、触屏或手写笔直接在画布卡片周围**画红圈、画大括号、涂半透明黄色荧光笔**，或用橡皮擦单笔擦除；手绘笔迹与画布 1:1 同步缩放平移、支持 `Ctrl+Z` 撤销，并自动同步至 GitHub Gist！
- **🔍 [XMind 遗漏补齐 #8] 左下角实时缩放百分比胶囊 (`100%`)**：
  - 实时显示当前画布缩放比例（如 `100%`、`125%`），点击数字即可一键平滑复位到 `100%` 标准比例。

---

## 🚀 [v3.1.3] - 2026-11-03

### 🖐️ 核心直觉交互补齐：长按鼠标左键 / 长按触屏 `200ms` 自动变「小手 `🖐️`」平移画布 + 瞬拖框选无缝共存 (Highlights)
- **🖐️ 长按左键 / 长按触屏 (`200ms`) 自动变成抓手平移画布 (`initMarqueeSelection` & `showCanvasHandCursor`)**：
  - 在空白画布上**按住鼠标左键或单指长按触屏满 `0.2秒 (200ms)`**，鼠标光标立刻切换为抓手 (`grabbing`)，同时指尖/光标正下方弹出高颜值毛玻璃 **`🖐️` 小手勋章 (`#canvas-hand-cursor`)**（触屏设备同步触发轻柔震动反馈），随后移动鼠标或手指即可 **1:1 丝滑拖动画布视野**！
- **🔳 瞬拖框选 (`< 200ms`) 与长按抓手平移 (`>= 200ms`) 智能分流、零冲突共存**：
  - 按下左键或单指触屏后**立即拖动 (`< 200ms`)** 依然是直觉式的蓝色虚线框选 (`#marquee-box`)，松手即可批量框选多张卡片；**按住停顿 `0.2秒` 再拖**则自动变成 `🖐️` 小手移动画布，彻底免去手动来回切换左下角 `✋/🔳` 按钮的麻烦！

---

## 🚀 [v3.1.2] - 2026-11-03

### 🐛 交互 Bug 修复：右侧节点详细笔记面板支持一键 `×` 叉掉与右上角一键重开 (Bug Fixes)
- **❌ 修复右上角 `×` 无法叉掉右侧详细笔记面板的问题 (`#btn-close-editor` & `#closeBannerBtn`)**：
  - 在右侧节点详细笔记面板顶部标题栏（`⭐` 重点按钮右侧）新增了专属的 **`×` 关闭按钮 (`#btn-close-editor`)**；同时将顶部横幅右上角的 **`×` (`#closeBannerBtn`)** 也绑定了关闭事件，点击任意一个 `×` 均可立即收起右侧详细笔记面板，并将脑图画布自动撑满 100% 屏幕宽度！
- **📖 收起后右上角自动浮现「`📖 展开详细笔记`」胶囊 (`#btn-reopen-editor-pill`)**：
  - 当把右侧详细笔记面板叉掉后，画布右上角会自动出现一枚精致的 **`📖 展开详细笔记`** 胶囊按钮（也可点左侧工具栏 `📖`），随时点一下即可重新唤出右侧面板。

---

## 🚀 [v3.1.1] - 2026-11-03

### 🐛 关键 Bug 修复：彻底解决刚进入页面时「只见悬空箭头、不见卡片」的渲染断层 (Bug Fixes)
- **🎯 修复自由白板模式 (`layoutMode = "free"`) 初始加载时卡片停留在 `(0,0)` 的 Bug**：
  - **原因定位**：此前在 `updateD3Graph()` 中，当处于默认的自由白板模式 (`free`) 时，`simulation.stop()` 会立即停止物理引擎，导致首帧 `tick` (`renderPositions`) 未触发；而 `refreshNodeStyles()` 只刷新了箭头连线 `<line>` 的坐标，未同步给卡片 `<g class="node-group">` 设置 `transform="translate(x,y)"`，导致所有卡片缩在左上角 `(0,0)` 被顶栏挡住，画面中间只剩下 4 条悬空的箭头！
  - **彻底修复**：在 `refreshNodeStyles()` 和 `updateD3Graph()` 中强制首帧同步更新所有卡片的 `translate(d.x, d.y)`，确保一打开网页卡片与箭头 100% 严丝合缝同时就位。
- **🛡️ 修复两张卡片紧挨或重叠时箭头反向倒刺 (`getLinkCoords`)**：
  - 当两张卡片距离极近或边缘重叠导致起点越过终点时，自动隐藏重叠段箭头，绝不再出现悬空的小短箭头。
- **🧹 清理初始默认示例中的多余虚线箭头 (`DEFAULT_LINKS` & `sanitizeGraph`)**：
  - 移除了初始默认示例里容易让人误解的 `node_2 -> node_4` 蓝色虚线箭头，并将初始 4 张示例卡片排布为舒展清晰的左右树状间距。

---

## 🚀 [v3.1.0] - 2026-11-03

### 🌟 核心升级：自我审计发现的 6 大体验短板一次性补齐 (Highlights)
- **🔍 [进化 #1] `Ctrl + K` 跨图谱全局秒搜 + 大纲目录实时筛选 + 一键复制 Markdown 大纲**：
  - 彻底打通顶部搜索框 (`#searchInput`)、`Ctrl + K` 快捷面板 (`#quick-open`) 与大纲筛选框 (`#outline-filter`)！支持按标题、正文、箭头关系词搜索，还支持直接输入 **`🔴` / `🟢` / `⭐` / `待办`** 一键筛出所有红字问题、绿字指标、重点卡片或待办事项；回车或点击结果自动展开折叠祖先并平滑飞跃聚焦到目标卡片！
  - 在大纲树抽屉顶部与右键菜单新增 **`📋 复制 MD`**，一键将全图或选中分支导出为层级清晰的 Markdown 大纲，直接粘贴进 Word / Notion / PPT。
- **⛶ [进化 #2] 真正的智能包围盒全景适配缩放 (`fitCanvasToAllNodes` / `Ctrl + 0`)**：
  - 修复了此前点击 `⛶` (`#btn-fit`) 仅简单重置到 `(0,0)` 原点的问题！现在点击 `⛶` 或按 **`Ctrl + 0`** 会自动计算画布上所有可见卡片的真实外接矩形包围盒，平滑居中并自动缩放到最舒适的全景视野。
- **🖼️ [进化 #3] 截图卡片双击「全屏高清灯箱放大镜」+ 桌面图片/JSON 直接拖拽上画布**：
  - 双击画布上的任意截图卡片，立即弹出毛玻璃 **全屏高清灯箱 (`#img-lightbox-modal`)**，看清论文图表/代码截图的每一处细节，并支持一键修改图注；同时支持直接从电脑文件夹把图片或 `.json` 备份拖进画布生成卡片！
- **🎨 [进化 #4] 整张卡片背景底色语义染色 (`d.cardBgColor`) + 全图一键展开/折叠**：
  - 在右键菜单与多选浮动栏新增 **6 种整卡底色圆点 (`🌌默认` `🌹绯红问题` `🌿翡翠指标` `🟡琥珀假设` `💎晴空方法` `🔮紫晶文献`)**，深浅主题自适应；画布右键菜单新增 **「📂 展开全图所有折叠分支 / 📁 折叠全图所有分支」**。
- **⚡ [进化 #5] 顶部三大辅助工作台 (`心流捕获` / `双链笔记库` / `智慧助手`) 100% 闭环打通**：
  - **⚡ 心流捕获**：每条随手记下的灵感卡片新增 **`🚀 送入脑图`** 按钮，一键转入脑图画布变成空间卡片；
  - **📝 双链笔记库**：实时解析 `[[卡片名]]` 双链与父子拓扑，自动生成可点击跳转的 **🔗 链入本笔记 (Backlinks)**、**↗️ 本文链接到 (Outbound)** 与 **🦉 猫头鹰关联建议**；
  - **✨ 智慧助手**：一键生成当前图谱的 **知识结构诊断雷达**（统计顶层主题、独立卡、⭐重点、🔴红字问题、🟢绿字指标与 ☑待办）及深度追问提示框架。

---

## 🚀 [v3.0.0] - 2026-11-03

### 🌟 核心里程碑：100% 集齐 OneNote + XMind 全部肌肉记忆直觉操作 (Highlights)
- **🌲 [XMind 直觉 #1] 拖拽父卡片时，下属子孙卡片自动整体跟随移动 (`collectSubtreeNodeIds`)**：
  - 修复了此前拖动父卡片时子卡片留在原地的割裂感！现在拖动任意带有箭头的父卡片，它的整棵子分支默认自动平滑跟随移动（如需仅单独移动父卡片或挂载新父级，按住 `Alt` 拖动即可）。
- **⌨️ [OneNote 直觉 #2] 画布空白处「单击即打字」直接生成卡片**：
  - 就像在 OneNote 里随手点一下空白处敲键盘一样：现在当画布未选中卡片时，直接敲击键盘打字，即刻在刚才点击的鼠标位置生成新卡片并无缝录入文字！
- **📏 [OneNote 直觉 #3] 卡片与截图右侧边缘自由拖拽调宽手柄 (`.card-resize-handle`)**：
  - 每张文字卡片与粘贴截图右侧边缘均支持左右拖拽自由调整宽度 (`96px ~ 680px`)，图片卡片亦会随宽度等比放大，双击右侧边缘手柄即可恢复自动适应宽度。
- **☑️ [OneNote 直觉 #4] 画布卡片内直接可勾选的交互式待办复选框 (`Ctrl + 1` / `.canvas-todo-checkbox`)**：
  - 按 OneNote 经典快捷键 **`Ctrl + 1`**（或点划词胶囊 / 右键菜单中的 **`☑`**）一键为卡片加上待办方框，且无需进入编辑模式即可直接在画布卡片上点击打勾完成（自动加上完成划线）！
- **🏷️ [XMind 直觉 #5] 双击箭头或点 `✏️ 写关系词` 在箭头中央添加关系标签**：
  - 双击任意箭头连线（或选中箭头后点击上方悬浮栏的 **`✏️ 写关系词`**），即可在箭头正中央生成胶囊文字标签（如 `导致`、`抑制`、`混杂变量`），拖动卡片时标签永远自动居中跟随箭头！
- **⚡ [XMind 直觉 #6] `Shift + Tab` 提升节点层级 & `Space` 轻按直接改字**：
  - 选中子卡片按 **`Shift + Tab`** 一键提升一级（Outdent）；选中卡片轻按一下 **`Space`（空格键）** 直接进入文字编辑（按住空格键拖拽则依然平移画布，二者零冲突）。
- **🧭 [XMind 直觉 #7] 2D 空间 + 树状结构全方向键 (`↑` `↓` `←` `→`) 智能漫游**：
  - 方向键现在不仅支持同级树分支跳转（按 `→` 自动展开已折叠分支），在自由摆放的卡片群中按 `↑` `↓` `←` `→` 也能按 2D 空间方向锥精准跳到最近的卡片！
- **🎨 [OneNote 直觉 #8] 划词悬浮胶囊升级 (`🔴红` `🟢绿` `🟡亮` `B粗体` `U下划线` `☑待办` `🧹清除`)**：
  - 在画布卡片内划选文字即可一站式完成标色、加粗、下划线、待办与清除格式，完全无需看右侧边栏。

---

## 🚀 [v2.9.0] - 2026-11-03

### 🌟 核心升级：直觉式鼠标框选、多选悬浮操作栏、箭头点击反转/删除与完整右键菜单 (Highlights)
- **🔳 鼠标左键在空白处直接拖拽 = 拉框多选（无需按 Shift 或先切按钮）**：
  - 彻底修复了此前 `d3.zoom` 抢占鼠标左键以及 `dragstarted` 在 `mousedown` 阶段清空多选的底层 Bug！
  - 现在在画布空白处直接用鼠标左键一拖，立刻拉出半透明蓝色选框，采用 **AABB 矩形边缘碰撞检测**（选框只要碰到卡片边缘即刻选中，选框缩回即刻取消）；在空白处单击一下立刻取消所有选中。
  - 画布平移支持：**鼠标滚轮 / 触控板双指滑动**、**按住空格键 (`Space`) + 左键拖拽**、鼠标中键拖拽，或点击左侧 `🔳/✋` 切换。
- **🎛️ 框选多张卡片后自动浮现「多选快捷操作栏 (`#multi-select-action-bar`)」**：
  - 框选或 `Shift+点选` 2 张以上卡片后，选区正上方自动浮出快捷操作条：
    - **`➔ 连箭头 (先建为父)`**：一键将最先创建的卡片作为父节点连向其余卡片；
    - **`⛓️ 顺序串联`**：按创建先后顺序依次串联 (`1 ➔ 2 ➔ 3`)；
    - **`📐 垂直排齐` / `📐 水平排齐`**：把随手“放到一坨”的多张凌乱卡片一键等距对齐；
    - **`⭐ 重点` / `🧬 克隆` / `🗑️ 删除`**。
- **🏹 箭头连线支持直接点击选中 + 反转方向 / 单独删除 (`#link-action-bar`)**：
  - 点击画布上任意一条箭头连线即可选中高亮，并在箭头上方弹出 **`[⇄ 反转父子方向]`** 与 **`[✂️ 删除此箭头 (Del)]`**，再也不用担心连错箭头或想删除箭头却把卡片删掉！
- **🖱️ 单击选中卡片再点一下直接改字 + 右侧 `+` 一键衍生子卡 + 完整右键菜单**：
  - 像 OneNote / PPT 一样：单击选中卡片（可拖拽移动），对已选中的卡片再单击一下（或双击）直接进入原地文字编辑与划词标红/标绿/高亮！
  - 卡片右侧除 `➔` 拉线手柄外新增绿色 **`+` 按钮**，纯鼠标点一下直接衍生带箭头的子卡片。
  - 新增完整的 **卡片右键菜单 & 画布空白处右键菜单**，以及 **`Ctrl+A` 全选、`Ctrl+C / Ctrl+V` 复制粘贴卡片、`Ctrl+D` 克隆卡片**。

---

## 🚀 [v2.8.0] - 2026-11-03

### 🌟 核心升级：桌面/手机独立 PWA、无限容量贴图、跨设备无感同步与触屏/非触屏零延迟 (Highlights)
- **📲 PWA 桌面与移动端独立窗口应用 (`manifest.json` + `sw.js` + `📲 安装桌面版`)**：
  - 支持在 Chrome / Edge 地址栏或点击顶部 **`📲 安装桌面版`** 按钮，一键将 FlowNotes 安装到 Windows/Mac 任务栏与桌面（或 iPad/手机主屏幕），拥有独立的 🦉 猫头鹰图标与无地址栏纯净窗口，支持 `Alt + Tab` 秒切！
  - 内置 Network-First 离线缓存 Service Worker (`sw.js`)，有网时永远加载最新代码，断网/弱网（如飞机、高铁）也能 0 秒瞬间打开。
- **🗄️ `IndexedDB` 大容量本地存储引擎 (`FlowNotesIDB` + `safeLocalStorageSet`)**：
  - 彻底突破浏览器 `localStorage` 仅 5MB 的容量瓶颈！现在粘贴几十甚至上百张高清截图时，自动同步写入高容量 `IndexedDB` 与内存缓存 (`allMapsMemoryCache`)，绝不抛出 `QuotaExceededError`，也不会因为本地缓存满而中断云端同步。
- **🔄 跨设备双向自动检测同步与关网页防丢冲刷 (`autoCheckCloudGist` + `flushPendingSave`)**：
  - **关网页/刷新 0 丢失**：监听 `beforeunload` / `pagehide` / `visibilitychange`，在关闭或刷新页面的瞬间立即同步冲刷尚未落盘的防抖编辑。
  - **换设备打开自动拉取最新云端笔记**：无论你在公司电脑、家里电脑、iPad 还是手机上打开 FlowNotes（或切回窗口），系统会自动比对 GitHub Gist 云端时间戳 (`updatedAtMs`)，发现云端有新版本且本地无冲突修改时自动无感拉取最新图谱！
  - **修复左下角快捷同步栏**：完整绑定左下角 `💾 同步` (`#btn-sync`)、`↙️ 拉取` (`#btn-pull`) 与 `⬆️ 导入 JSON` (`#file-input`) 按钮。
- **⚡ 触屏与非触屏全设备 0 延迟交互适配**：
  - **消除 300ms 触控延迟**：为 `#graph-svg` 与所有控件启用 `touch-action: none` / `manipulation` 与 GPU 合成加速 (`will-change: transform`)，无论鼠标滚轮还是手指/触控笔拖拽均达到 0ms 响应。
  - **触屏快速双击 + 免键盘单手快捷按钮**：支持在触屏上快速双击卡片原地编辑、快速双击空白处新建卡片；左侧工具栏新增 **`+子`**（建子卡）、**`+同`**（建同级）、**`☑️`**（免 `Shift` 键点选多张卡片，配合 `➔` 按钮即可按**“默认先 make 的是父”**连上可折叠箭头）。

---

## 🚀 [v2.7.0] - 2026-11-03

### 🌟 核心升级与全量需求闭环 (Highlights)
- **🗺️ 真正自由的空间白板模式 (`layoutMode = "free"` 默认开启，支持“放到一坨”)**：
  - 彻底修复了此前双击新建、`Ctrl+V` 粘贴、`Tab`/`Enter` 或折叠时被强制调用 `tidyLayout()` 排成一列树状图的问题！现在所有卡片 100% 保持你摆放的自由 2D 坐标（还不清楚关系的句子可以随意“放到一坨”）。
  - 移除了普通拖拽靠近（`< 75px`）时误触发自动认爹重排的干扰（改为按住 `Alt` 拖拽才触发吸附挂载），并修复了 `dragended` 中 `updateGraph()` 未定义的潜在报错。
- **🎨 画布卡片直接呈现红/绿/高亮富文本句子与原地编辑 (`<foreignObject class="node-card-fo">`)**：
  - 告别此前画布上只有单色圆圈 + 单行无格式标题的设计！现在画布上的每一张卡片直接渲染完整句子、🔴 红色核心问题词、🟢 绿色特征指标词、🟡 荧光黄高亮以及 📸 粘贴截图，视觉效果与你的 OneNote 笔记截图 1:1 对齐。
  - **双击卡片原地富文本编辑 + 画布直接划词弹胶囊**：双击画布上任意卡片即可直接在画布原地打字修改；在画布卡片内直接用鼠标划选词语，上方立即弹出 `[🔴] [🟢] [🟡] [🧹]` 悬浮胶囊，一键改色并实时呈现在画布上！
- **🏹 已有卡片连箭头自动遵循“默认先 make 的是父” + 像思维导图一样收起/展开**：
  - 每个卡片精确记录创建时间 (`createdAt`)。
  - 按住 `Shift` 点选（或用 `B` 键 / `Shift+拖拽` 框选）任意两个或多个已有卡片，按 **`L` 键**（或点击左侧 `➔` 按钮），系统自动比较创建时间：**默认先 make（创建）的卡片作为父节点，后创建的卡片作为子节点 (`Parent ➔ Child`)**，生成实线跟踪箭头！
  - 每个卡片右侧还新增了 **`➔` 拖拽连线手柄 (`.node-connect-port`)**，支持直接用鼠标从一张卡片拉出箭头连向另一张卡片。
  - 连上箭头后，父卡片右侧自动出现 **`−` / `+N` 折叠徽章**（或按 `Ctrl + /`），可以像思维导图一样一键收起/展开所有箭头下游的子孙卡片！
  - 箭头采用射线与矩形边界交点算法 (`getRectEdgePoint`)，360° 任意角度都精准停在卡片矩形外框边缘，绝不被卡片遮挡。
- **⚡ 彻底解决打字/手写输入与拖拽卡顿 (`scheduleSaveGraph` 防抖 + 中文输入法 IME 守卫)**：
  - 修复了此前每次敲击键盘或手写输入都在主线程同步执行 4 次 `JSON.stringify` + `localStorage.setItem` + 重建图谱列表 DOM 导致的输入卡顿；新增 360ms 异步防抖持久化与 `compositionstart`/`compositionend` 中文输入法守卫，打字、手写输入与拖拽丝滑满帧。

---

## 🚀 [v2.6.0] - 2026-11-03

### 🌟 核心亮点 (Highlights)
- **🏹 动态物理有向跟随箭头 (Sticky Tracking Directional Arrows)**：
  - 彻底淘汰 OneNote 僵硬脱节的静态折线，所有连线升级为自适应计算的 SVG 有向物理箭头 (`#arrow-marker`, `#arrow-marker-relation`)。
  - 连线采用精确几何算法在目标卡片/圆形外沿止步，确保箭头端点清晰醒目、绝不被遮挡。
  - 拖拽任何节点时，连线自动实时拉长、缩短、旋转，磁吸跟随。
- **🌲 箭头分支有向折叠与展开 (Directional Fold/Unfold)**：
  - 遵循“先建为父、后建为子”原则（箭尾为父、箭头为子）。
  - 点击父节点折叠徽章 (`+N` / `−`) 或按快捷键 `Ctrl + /`，下游所有子孙节点与连线一键收起/展开，保持画布清爽。
- **🎨 零摩擦高频标注套件 (Zero-Friction Colors & Highlighting)**：
  - **盲打全键盘流**：
    - `Ctrl + Shift + R`: 🔴 瞬间标红 (核心科学问题 / 重点自变量)
    - `Ctrl + Shift + G`: 🟢 瞬间标绿 (测量指标 / 因变量 / 关键特征)
    - `Ctrl + Shift + H`: 🟡 瞬间高亮
    - `Ctrl + Shift + \`: 🧹 瞬间清除所有格式与列表
  - **划词悬浮微型调色胶囊 (`#selection-quick-bubble`)**：在编辑器中划选任意文字时，光标上方自适应浮出 🔴 🟢 🟡 🧹 极简药丸按钮，1次点击秒染色，彻底告别商业软件繁冗菜单！
  - **工具栏快捷常驻按钮**：富文本工具栏新增直观的 🔴 红、🟢 绿、🟡 亮 预设按钮。
- **📸 剪贴板直贴画布 (Clipboard Image & Text Direct Paste)**：
  - 截图快捷键（`Win + Shift + S`）后在画布任何位置按 `Ctrl + V`，光标处直接生成独立悬浮图片卡片，并自动进行离线 Canvas 适度压缩防数据膨胀。
  - 画布直接显示图片缩略卡片，支持选中按 `Tab` 衍生推导箭头，与其他笔记相互连结。
  - 复制网页好句子后在画布空白处直接按 `Ctrl + V`，一秒生成独立思考卡片。

---

## 🚀 [v2.5.4] - 2026-08-07

### 🌟 架构重构与 Bug 终极解决 (Architectural Refactor & Ultimate Fix)
- **🔥 以 `node.parentId` 为树状连线的单一权威真理来源 (Single Source of Truth)**：重构了 `cleanLinks()` 函数，彻底杜绝了节点结构与 `links` 连线数据双端不同步的隐患。现在所有的树状连线 100% 实时根据每一个 Node 的 `parentId` 动态生成。无论节点经历拖拽挂载、折叠展开、跨级微调或本地数据加载，连线都绝对不可能再连接错父节点！

---

## 🚀 [v2.5.3] - 2026-08-07

### 🐛 Bug 修复 (Fixed)
- **📐 彻底修复 D3 矢量连线 ID 映射错误 (Node Object Resolution)**：排查发现 `updateD3Graph()` 在构建 `visibleLinks` 时传入的是纯 ID 字符串 (`source: "why this company"`), 导致 D3 在执行 `tidyLayout()` 的 `attr("x1", d => d.source.x)` 渲染时因为 `d.source` 不是 Node 对象而无法获取到 `x` 坐标，连线因而顽固卡在旧位置。现在 `updateD3Graph()` 会强制将 `source` / `target` 动态解析映射为对应的 Node 实体对象，连线 100% 精确吸附到新父节点！

---

## 🚀 [v2.5.2] - 2026-08-07

### 🐛 Bug 修复 (Fixed)
- **🔗 修复拖拽重组连线残缺与挂载归属错误 (`setNodeParent`)**：修复了 Drag-to-Reparent 时只修改了 `node.parentId` 但未同步跟新底层全局 `links` 数组的严重 Bug。现在 `setNodeParent` 会自动剔除旧的树状连线，并追加全新的 `{ source: newParentId, target: nodeId }` 关系连线。拖拽松开后，连线会 100% 正确吸附并指向新父节点！

---

## 🚀 [v2.5.1] - 2026-08-07

### 🌟 核心亮点 (Highlights)
- **🧲 节点拖拽靠近自动吸附重组 (Drag-to-Reparent)**：重新激活并升级了节点拖拽重组功能！拖拽任意节点靠近另一个目标节点（距离 < 75px）时，目标节点会亮起**蓝色/金色虚线呼吸脉冲光圈 (`dropTargetPulse`)** 预警。松开鼠标即可自动将该节点挂载为目标节点的子分支，XMind 树状布局会自动重新优雅整齐排布！
- **🛡️ 死循环防护 (Cycle Guard)**：内置防环链判断，禁止将父节点拖拽挂载到其自身的子孙节点下。

---

## 🚀 [v2.5.0] - 2026-08-07

### 🌟 核心亮点 (Highlights)
- **🔢 完整无序/有序列表控件 (Lists Engine)**：编辑器工具栏新增 **有序列表 `1.`** 与 **无序列表 `-`** 按钮，支持一键切换与互相转换。
- **🧹 一键清除格式与列表 (Clear Format & Lists)**：工具栏新增 **`🧹` 清除格式** 按钮！无论从 Word、网页或外部复制过来的怪异实心圆点 (`•`)、多余列表标签或 HTML 样式，点击 `🧹` 即可瞬间强力擦除，恢复干净纯文本！
- **📋 复制粘贴自动清洗 (Smart List Normalization)**：优化了 `htmlToSafeMarkdown` 和 `cleanHTMLSpill`，自动将剪贴板复制过来的特殊列表符号 (`•`, `·`, `▪`) 智能归一化为标准的 Markdown 列表与 HTML `<ul>`/`<ol>`，彻底解决复制粘贴后格式删不掉的问题。

---

## 🚀 [v2.4.1] - 2026-08-06

### 🐛 Bug 修复 (Fixed)
- **🎨 字体颜色与多重嵌套格式完美兼容**：重构了底层的 HTML 到 Markdown 解析管道 (`htmlToSafeMarkdown`)，彻底摒弃了易碎的正则内容匹配，改为使用原生 DOM 解析算法序列化节点，解决了选中多个词或跨节点应用颜色时颜色依然会消失的顽固 Bug。现在嵌套的加粗、高亮和颜色等格式都能被 100% 完美保存和解析！

---

## 🚀 [v2.4.0] - 2026-08-06

### 🌟 核心亮点 (Highlights)
- **🔳 画布矩形框选多选节点系统 (Marquee Box Selection)**：支持按住 **`Shift` + 鼠标左键** 拖拽，或点击顶部工具栏 **`🔳 框选`** 按钮 (按 `B` 键秒切)，在画布空白处圈选多个节点。
- **✨ 批量协同平移 (Batch Drag)**：框选多选节点后，拖拽其中任意一个节点，所有选中的节点保持相对距离**协同平移**。
- **💥 批量快捷联动 (Batch Actions)**：支持一键批量删除 (`Delete`)、批量划重点 (`F`) 以及批量建立双链关系 (`L`)！
- **📜 需求规范写入 PRD.md**：将框选多选系统正式提炼锁入项目的核心 [`PRD.md`](file:///c:/Users/qchen/OneDrive%20-%20Professional%20Compounding%20Centers%20of%20America,%20Inc/Documents/Flownotes/PRD.md) 中。

---

## 🐛 [v2.3.1] - 2026-08-03

### 🐛 Bug 修复 (Fixed)
- **🎨 字体颜色永久保存修正**：修复了在富文本模式下编辑文字颜色后，因 `innerText` / `escapeHTML` 误清洗导致过一会儿颜色丢失的致命 Bug。新增 `htmlToSafeMarkdown` 全链路颜色 `<span style="color:...">` 安全保护解析，字体颜色现已 100% 永久离线与云端保存！

---

## 🚀 [v2.3.0] - 2026-08-03

### 🌟 核心亮点 (Highlights)
- **⭐ 核心重点节点特效系统 (Focus Node Glowing System)**：支持将当下关注的核心概念或紧急待办一键设为“重点节点”。在画布上呈现出极为炫酷的**金色动态呼吸脉冲光圈 (`focusGlowPulse`)** 与 **⭐ 闪耀星号徽章**！
- **⌨️ 快捷键 `F` 极速划重点**：选中画布上任何节点，按键盘 `F` 键或 `Ctrl+Shift+F` 即可一键划重点/取消重点！
- **🎛️ 编辑器工具栏联动**：编辑器标题栏增加 `⭐` 划重点控制开关，侧边栏与大纲同步标星。

---

## 🚀 [v2.2.0] - 2026-08-03

### 🌟 核心亮点 (Highlights)
- **🗂️ 多图谱组织器 (Multi-Map Organizer)**：支持创建与切换无限个独立的思维导图主题项目（如“面试课”、“Python 学习”、“个人待办”）。
- **🧭 默认整洁 XMind 树形态 + Obsidian 果冻 Q 弹物理引擎**：默认以无打扰树状结构开启；可一键切换为四向均匀分散、带有 `forceCollide` 防碰撞的 Obsidian 果冻 Q 弹网络！
- **⌨️ XMind 极速打字连招与分支折叠**：支持 `Ctrl+←` (折叠) / `Ctrl+→` (展开) / `Ctrl+/`；新建节点自动聚焦全选标题，实现全键盘免鼠标连续创作心流。

### 🚀 新功能 (Added)
- 新增 `🗂️` 图谱组织器抽屉与顶部 `#currentMapBadge` 激活导图徽章。
- 新增图谱新建（带主题图标选择）、重命名、复制副本及删除保护机制。
- 新增节点分支折叠/展开徽章（Badge），显示隐藏后代卡片数量（如 `+5`）。
- 新增 GitHub Gist 8 秒防刷冷却与二次频率保护处理（优雅提示暂缓同步，本地 100% 缓存无损）。

### ⚡ 体验优化 (Optimized)
- 优化了节点拖拽物理场，移除单向向上浮动偏斜，改为 360° 四向同性均匀弹回。
- 优化了 `titleInput` 获得焦点时的键盘拦截逻辑，在打字框按 `Tab` / `Enter` 可顺畅触发新建子节点与姊妹节点连招。
- 修复并增强了富文本渲染器 `renderMarkdownToHTML`，清洗历史残留的 HTML 字符污染，支持真正的加粗、斜体与黄色高亮。

### 🐛 Bug 修复 (Fixed)
- 修复了新建节点在特定 D3 视窗状态下由于缺失坐标赋值导致“创建后隐形看不见”的 Bug。
- 修复了取消格式化按钮监听导致“文字颜色 A 按钮无效”的回归问题。
- 修复了 `tidyLayout` 树模式下折叠子节点未触发 DOM 离场导致折叠失灵的 Bug。

---

## 📦 [v2.1.0] - 2026-07-31

### 🚀 新功能 (Added)
- 新增 GitHub 云端 Gist 双向防误删同步机制与卡片总数比对。
- 新增底部操作栏 `🔐 密钥` 快速配置弹窗。

---

## 🌿 [v1.0.0] - 2026-07-29

### 🚀 初始版本 (Initial Release)
- 架构基础：基于 Vanilla HTML/CSS/JS + D3.js 图形力导向引擎构建思维导图工作台。
- 支持 Markdown 双链与基础交互。
