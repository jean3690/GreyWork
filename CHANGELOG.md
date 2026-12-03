# 更新日志

本文件记录 GreyWork 每个版本的显著变更。格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，
版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

发版流程：新增条目补进对应版本标题下 → 打 `v*` 标签 → `.github/workflows/release.yml` 会自动从本文件
抽取该版本条目作为 Release 说明。**不要手改 Release 正文**，改这里。

## [0.21.1] - 2026-12-03

### 修复

- **侧栏账号入口**：未登录时头像改用用户图标，不再显示「未」字；显示名去除首尾空白，为空时回退邮箱；
  长名字悬停可看全名；窗口重新获得焦点时刷新账号状态，避免会话在别处变化后左下角仍停在旧值。
- **登出按钮图标**：从外链箭头改为退出图标，与「退出登录」语义一致。

### 工程

- 移除已无引用的 `userAccount.entry` 文案。
- 忽略 `.*.tmp.*` 本地临时脚本，避免误提交后被 `eslint .` 当源码解析、卡住 pre-push。

## [0.21.0] - 2026-12-03

### 变更与使用说明

- **移除本地 AI（RAG 语义检索与语音转写）**：设置中不再有「本地 AI」分区，宿主不再提供
  `llm_embed` / `llm_transcribe` / `rag_*` 命令，模型客户端移除向量化与转写接口；升级后首次启动
  会删除旧的 `rag_chunks` / `rag_meta` 表。聊天与远程助手不再注入工作区检索上下文，音频附件按普通
  文件路径引用发送。
- **侧栏左下角账号状态**：已登录显示显示名（为空时回退邮箱），未登录时明确显示「未登录」，点击仍可
  进入账号设置。

## [0.20.2] - 2026-12-03

### 修复

- **设置 → 关于的版本号**：宿主不再把版本写死为 `0.1.0`，改为读取随包分发的 `package.json`；
  发版时 `scripts/version-sync.mjs` 会同步宿主版本，关于卡与安装包 / Release 标签保持一致。
- **设置 → 技能首次打开报错**：`.agents/skills` 尚不存在时，Node 宿主返回的 `ENOENT` 与 Rust 宿主的
  `NotFound` 一样按空清单处理，不再显示红色错误。

## [0.20.1] - 2026-12-01

### 修复

- **云端任务的推理档位下发**：Java 统一模型网关调用不再把渲染端默认的 `auto` 原样写入
  `reasoning_effort`；只下发端点实际支持的档位，`auto` 与未知值不传，`max` 收敛为 `high`。

### 变更与使用说明

- `pnpm dev:all` 与 `pnpm dev:java-app` 新增 `--port` 指定 Java 后端端口；不指定时若默认端口被其他程序
  占用，会自动顺延到下一个空闲端口并同步回调地址 `GREY_PUBLIC_BASE_URL`。显式指定
  `--port` / `--backend-url` / `GREYWORK_CONTROL_URL` 时不会自动换端口。
- 补充毕业设计相关文档图表与数据库脚本，仅文档变更，不影响安装包功能。

## [0.20.0] - 2026-11-30

### 新增

- **云端定时任务结构化排期**：新建 / 编辑云端任务不再要求手写 Cron 表达式，可按「指定日期时间 /
  每天 / 每周 / 每月 / 每年 / 间隔 / 自定义 Cron」选择；提供星期多选、时间选择、人类可读排期描述，
  以及接下来 3 次触发预览。复杂表达式仍在自定义模式原样保留，一次性任务继续按服务器时区设定。

## [0.19.0] - 2026-11-26

### 新增

- **邮箱密码登录与开放注册**：客户端可用邮箱和密码连接 Java 控制面，没有账号可直接注册并登录；
  宿主保管登录凭据，不将令牌写入浏览器存储。
- **输入卡直接选择第三方模型**：「模型与后端」下拉并列展示已启用的模型供应商和 ACP 后端，
  选择模型供应商后自动切回 Local 并持久化选择，也可使用「自动（首个可用）」。

### 修复

- **重复的设置入口**：侧栏左下角移除独立设置按钮，只保留可进入账号设置的用户按钮。
- **表单周围的白色方框**：补齐共享主题的默认边框颜色，卡片与提示框不再误用文字色绘制边框；
  输入框、多行输入框与组合输入框移除额外的聚焦光圈，仅强调自身边框，并保留高对比度模式的焦点提示。

### 变更与使用说明

- **入场码链路下线**：移除入场码登录、运维台管理入口及相关接口；Java 启动时执行 V15 迁移，
  删除旧入场码表。升级后使用邮箱密码登录或开放注册，管理员仍使用配置的邮箱和密码登录。
- 第三方模型需先在「设置 → Agent」配置并启用供应商；当前直连协议为 OpenAI 兼容 Chat Completions。
- 对象存储仍需部署者显式配置 `GREY_S3_ENABLED=true`、可达的 S3 端点及访问凭证；
  本地 `.env` 不随安装包发布，运行 RustFS 容器不会自动启用 Java 存储模块。

## [0.18.1] - 2026-11-24

### 工程

- **忽略本地 Word 文档**：`.gitignore` 补上 `*.doc` / `*.docx`，`docs/` 下的毕业论文模板等本地文件
  不再出现在 `git status` 里。本版无功能变更，安装包与 0.18.0 等价。

## [0.18.0] - 2026-11-23

### 新增

- **Java 统一模型网关**：控制面新增 `/v1` 代理与按账号加密的供应商密钥，模型列表与对话通过
  `X-Grey-Provider` 固定上游；客户端新增「Java 统一模型网关」面板，Base URL 使用逻辑连接标识
  `greywork://java/<provider>`，凭据不下发到渲染端。
- **市场目录默认跟随控制面**：宿主新增 `market-sources` / `skills-market` 路由，MCP 与技能目录默认从
  Java 后端获取；Java 内置能力目录与可选 demo 测试包随 jar 分发。技能源新增 `backend` 类型作为默认源，
  第三方源保留但默认不启用，安装与更新按条目实际来源下载。
- **多设备显示偏好同步**：新增 `/api/sync/preferences`，只同步主题、明暗、字号、圆角和语言；
  账号页提供手动检查 / 推送 / 应用，应用前比对版本指纹，冲突时返回 `sync_conflict` 并保留本机改动。
- **设置侧栏按能力分组**：通用、智能体、扩展能力、连接与协作四组，标题栏搜索仍覆盖全部条目。
- **一键启动开发环境**：`pnpm dev:all` 读取 `back/grey/.env`，等待或复用健康后端后再起桌面端，
  只清理本脚本创建的进程；`pnpm dev:java-app` 提供 Java + Electron 热更开发形态。

### 修复

- **ACP agent 进程工作目录**：agent 进程按本次会话工作区启动（校验在授权面内），切换工作区时
  结束旧进程再重新启动并忽略过期进程事件；协作与编排子任务同样按各自工作区启动。

### 变更与使用说明

- 模型网关与市场目录需 Java 控制面可用；账号令牌只在宿主侧使用，第三方市场请求不带 token。
- 偏好同步仅覆盖显示相关白名单字段，同步基线按「服务器地址 + 用户 ID」隔离在本机，换号即丢弃旧请求。
- 接入方式与安全边界见 [控制面 API 说明](docs/control-plane-api.md) 与
  [云功能说明](docs/cloud-client.md)。

## [0.17.0] - 2026-11-19

### 新增

- **工作区云存储**：文件栏新增「云存储」入口，可跨子目录多选文件，上传到当前账号的私有空间；
  Java 控制面负责鉴权与元数据，文件通过预签名 URL 存入 RustFS / S3 兼容对象存储，支持下载和删除。
- **登录用户功能集中到「更多」**：提供网盘、文件型资料库、MCP / Skills 下载和云端定时任务；
  技能可下载 ZIP 或安装到当前工作区，MCP 可下载配置并通过确认表单添加，默认停用。
- **云端定时任务**：服务器排期，通过认证 SSE 通知唤醒客户端，保留轮询、认领租约和结果回执；
  每条任务可绑定执行设备，并选择「上线后补跑」或「离线跳过」。对话提案先进入云端编辑器确认，
  保存成功后才标记已创建。
- **账号资料与设备安全**：客户端支持修改昵称、查看设备、吊销其他设备及退出其他设备会话；
  运维台的用户管理拆分为独立的数据操作与详情组件，用户和设备 ID 按字符串传递，避免精度丢失。

### 修复

- **账号命令入口**：补齐宿主 manifest，设备列表、昵称保存和会话撤销经过真实 HTTP / dispatch 入口可调用。
- **技能安装记录与归属**：云端和市场安装共用落盘、忙态锁及安装记录；保存下载来源，更新不再沿用旧来源，
  安装时按当前工作区解析目录。
- **上传中切换账号**：票据、PUT、确认及失败清理绑定原会话；换号或断开时取消在途请求，不能用新账号处理旧票据。
- **任务提案竞态**：晚到的保存结果只确认原提案，不会错误标记或清空其他对话的提案。
- **CI 临时目录兼容性**：测试改用系统临时目录，不再依赖仅开发环境存在的 `/tmp/opencode` 路径。

### 变更与使用说明

- 移除客户端设置中的「服务」及旧云文档 / WebDAV 存储入口，保留本地 AI、MCP、Agent 和控制面设置。
- 云存储需在 Java 后端启用 `GREY_S3_ENABLED` 并配置 RustFS 地址和密钥；endpoint 必须同时能被服务器与客户端宿主访问。
  本次新增 V14 数据库迁移，为已有云端任务设置默认离线策略。
- **当前任务执行器仅支持客户端 OpenAI 兼容模型的单轮请求，不使用工具或 ACP**；资料库暂不进行 RAG 索引。
  旧本地任务数据保留，不会自动上传或删除，需在云端重新确认配置。
- 详细配置与执行语义见 [云功能说明](https://github.com/jean3690/GreyWork/blob/v0.17.0/docs/cloud-client.md)。

## [0.16.1] - 2026-11-17

### 修复

- **对话前选的模型被改回默认**：在首页 / 新对话里选好的模型与思考强度，发送首条消息时不再被
  `session/new` 的后端出厂值覆盖 —— 新建 ACP 会话按「工作区记忆 > 上一会话当前选择 > 全局默认」
  回填；跨 provider 或在候选列表里不存在的旧值会被跳过，不会让后端整条配置报错。

## [0.16.0] - 2026-11-17

### 新增

- **原生 Agent Loop 接管本机工具**：模型在 Node 宿主内自主推进回合，工具面锚定真实工作区 ——
  只读（读文件 / 列目录 / 最近提交 / 检索）、写工作区（按权限档位放行，写前弹确认卡）、
  执行命令（仅本机可信宿主 + full 档位，逐条确认）；技能以系统提示索引 + `read_skill`
  按需读全文，MCP 服务器探测 `tools/list` 后注册成函数。接入与权限说明见
  [docs/agent-loop.md](docs/agent-loop.md)。
- **长回合上下文预算**：超出预算时折叠较早的工具结果而不是删消息；预算按当前供应商的模型走，
  切换供应商时跟着换。
- **多供应商与第三方模型**：Agent 回合支持回退链（401 / 403 / 408 / 425 / 429 / 5xx 才切换）；
  供应商可直接填 API Key（存宿主 0600、不回显、优先于环境变量），改地址时迁移 key，
  上下文预算可按供应商配置；设置页新增「测试工具调用」，用合成工具验证参数生成、结果回填
  与最终回答，不触碰工作区。
- **模型兼容性参数**：默认流式，可关闭 SSE 走整包 JSON 响应；可追加顶层 JSON 请求参数
  （禁止覆盖 model / messages / tools / stream 等宿主管理字段，`null` 可移除不支持的采样字段）；
  Base URL 支持显式网关路径（`/compatible-mode/v1` 等），裸域名补 `/v1`，拒绝地址内账号密码与片段；
  连接 60s 超时与响应空闲超时分离，长时间持续输出不会被总时长误杀。
- **客户端用户账号**：设置与左下角「用户账号」可用入场码登录 Java 后端，展示用户、角色与当前设备；
  可刷新核验身份，退出需确认（先撤销服务端凭据，再清本机连接并停心跳 / 云端认领）。
  凭据只存宿主（0600），不进 Pinia / localStorage；环境变量接管连接时界面只读。
  见 [docs/client-account.md](docs/client-account.md)。
- **控制面能力目录**：技能与 MCP 预设入库，运维台可维护，工作台自动跟随；运维台新增能力目录页，
  并修复管理端雪花 ID 的精度丢失。

### 修复

- **静态托管安全与可靠性**：静态根和符号链接真实目标均校验目录边界，避免公开根外文件；
  URL 仅解码一次，支持中文 / 空格文件名并拒绝非法编码；HEAD 不再读取文件正文，流读取失败
  与客户端断连会正确回收；缓存策略不再受静态根的父目录是否叫 `assets` 影响。
- **回合取消**：获取请求句柄期间取消不再留下后台回合，`stop` 失败不会再冒出未处理拒绝；
  远程助手只把 `llm-error` 当失败，`llm-done` 正常收尾。

### 工程

- 补静态托管 HTTP 回归测试；workbench 测试并发限制为最多 4 个 worker，避免高并发下 DOM
  大列表 / 懒加载用例随机超时；覆盖率仅扫描代码文件，不再尝试解析运行日志。
- 更新 Electron / Node 开发与贡献文档，补上首次启动前的渲染层构建步骤，移除失效的 Rust / Tauri 指引。

## [0.15.0] - 2026-11-12

### 新增

- **CodeBuddy 按需下载后端**：不随安装包分发，设置页标「可安装」，点「安装」把固定版本
  （2.183.0）装进 `~/.greyWork/agents`，由宿主前置进 PATH 后按 `codebuddy --acp` 启动。
  新增宿主 `agent_install` 命令（服务端白名单 + 版本标记自动重装、并发去重、失败清理，
  仅可信本机宿主可调用）、`codebuddy` 内置白名单与 120s 冷启动握手档；装完行内出现
  「登录」按钮，把 CLI 送进内置 PTY 走它自己的 `/login` 认证流程。
- **消息通道运行时**：Rust 宿主删除后七条通道只剩内存桩（`*_status` 恒报 stopped、无
  `://state` / `://inbound` 事件、登出空实现），这次收拢进 `ChannelRuntime`（每通道
  AbortController、状态现算、归属人与联系人、登出清理），各协议拆成连接器（telegram
  长轮询、discord/qq Gateway、dingtalk Stream、feishu protobuf WS、wecom 订阅、
  wechat SDK 入站归一）。顺带补自配 ACP 后端的放行面：headless 用
  `GREYWORK_AGENT_PROGRAMS`（不读 DB）、可信宿主并上 DB 启用目录，agent 进程 cwd 改为授权根。
- **`dev:desktop-admin` 一键开发脚本**：同时起桌面端与运维台。

### 修复

- **Java 控制面**：排除 Spring Boot 默认的随机开发账号自动配置。
- **表格预览**：打开表格不再误标「未保存」。
- **Electron 构建产物**：从格式检查里排除 `build/` 产物，同时恢复源码的格式检查。

### 工程

- 清理 6 处 eslint warning；`disks-reclaim` 纳入旧版 Electron 安装包回收；
  删除 README-zh 重复的权限模型段落。

## [0.14.1] - 2026-11-10

### 修复

- **Docker 镜像构建**：`web` 阶段补 `python3 make g++`（根 install 会编译 `node-pty`），
  `pnpm deploy` 补 `--legacy`（pnpm v10 起要求 `inject-workspace-packages`）。

### 工程

- **Lint / Prettier 门禁恢复**：`scripts/` 改用独立 tsconfig，不再挤占 `allowDefaultProject`
  的 8 文件配额；ESLint 10 的 `preserve-caught-error` / `prefer-const` /
  `no-useless-assignment` 报错清零；顺带把格式漂移的 14 个文件按 prettier 归一。

## [0.14.0] - 2026-11-10

### 新增

- **对话页工具调用详情可读性**：改动 / 命令 / 输出 / 入参按片段分块，抬头标出在哪个文件上做了什么
  （写入 / 修改 / 删除 / 移动 / 读取 / 执行 + 路径）。diff 保留双列行号与语法高亮；命令以 `$`
  起头并按 shell 着色；输出与入参逐行给行号，输出按被读文件扩展名或 JSON 内容嗅探着色。

## [0.13.0] - 2026-11-08

### 修复

- **Windows 打包版双击图标没反应**：打包态的 sidecar 入口仍走 `requireRepoRoot()`，而安装目录里
  没有 `pnpm-workspace.yaml` → 启动链第一步就抛错，错误只写进 `logs/main.log`，窗口根本没建。
  现在打包态指向 `<resources>/host/dist/index.js`，且启动链失败会弹 `dialog.showErrorBox`。
- **首次启动生成凭据必定失败**：`hash-password` 原先把宿主入口 `.js` 当可执行文件 `execFile`，
  Windows 上直接 `ENOEXEC`。改为 `process.execPath` + `ELECTRON_RUN_AS_NODE`，与 sidecar 同一套拉法。

### 变更

- **安装包内置 Node 宿主**：新增 `scripts/electron-host-bundle.mjs`，用 `pnpm deploy --prod --legacy`
  把 `apps/host-node` 摊成「`dist` + 生产依赖」（含预编译 node-pty）落到 `resources/host/`；
  `electron-builder.yml` 同时移除指向已删除的 Rust 二进制的三处 `extraResources`。
  **0.12.0 的 Windows 安装包是坏的，请改用本版。**
- **`pnpm electron:dev:all` 恢复可用**：删 Rust 宿主时连带删了 `scripts/electron-dev.mjs`，根脚本
  一直是悬空引用。现按 Node 宿主重写（编译宿主 → 起 Electron，`--watch` 监听宿主的 .ts / .json）。

## [0.12.0] - 2026-11-05

### 新增

- **diff 视图行级语法高亮**：.diff/.patch 预览、git 变更/历史面板、工具调用改动三处共用
  一套离线高亮——复用 CodeMirror 的 lezer 解析器（不引 shiki），旧/新文本各自整篇解析后
  按行映射 token；配色沿用 TextViewer 的语义色令牌。单侧超过 2000 行自动退回纯文本 + 增删底色。

### 修复

- **ACP 回合产物扫描补回 Node 宿主**：Rust 宿主删除后 `prompt-done` 恒发 `files: []`，
  前端自动打开预览拿不到文件，agent 写出的文档不会弹面板。现按 mtime 扫工作区白名单文档
  （md/html/csv/xlsx/docx/pptx/pdf），成功回合随 `prompt-done` 广播，失败/取消不带；
  跳过依赖/构建/隐藏目录与符号链接。

## [0.11.0] - 2026-11-04

### 变更

- **后端从 Rust 全量迁到 Node 并删除 Rust 宿主**：189 条命令全部由 `apps/host-node` 承接
  （原 `apps/server` + `crates/greywork-host` + Cargo 工作区已删除），删库前双轨对照 117 项
  逐字节全绿；Electron sidecar 恒 spawn Node 宿主，Docker 镜像与 CI 全量切到 Node。
  命令契约元数据冻结在 `apps/host-node/src/command-manifest.json`。
- **Electron 升级到 45.2.2**（内置 Node 24.22 / Chrome 156）：宿主的 `node:sqlite` 由内置
  Node 直接满足；剪贴板图片读取迁移到 Electron 45 的异步 `clipboard.read()` API。
- **出站媒体补齐**：feishu（images/files）、discord（multipart 附件）、qq（官方分片上传四步）
  与 wechat、telegram 统一走 `channel_media_capabilities` 能力矩阵；新增 `GET /api/media`
  Range 分片，预览大视频不再全量读进内存。
- **表格解析**：`fs_read_sheet` 改用 `@e965/xlsx` + 自写 ODS 解析器，日期/时长显示口径
  与 calamine 对齐。
- **本机模型 agent 回合、MCP 客户端、office 云端预览/OAuth/LibreOffice 转 PDF** 等剩余命令面
  全部在 Node 宿主落地。

### 新增

- **运维台（`apps/admin`）**：Vue 3 + Vite + Element Plus 独立 SPA，构建产物写进
  `back/grey/src/main/resources/static/admin`，`mvn clean package` 的 jar 自带 `/admin`。
  七个页面：概览、用户与设备、入场码、宿主、通道绑定、模型与用量、审计日志。
- **管理员账号密码登录**：`POST /api/admin/auth/login`，bcrypt 存 `app_user.password_hash`；
  启动时按 `GREY_ADMIN_EMAILS` 建号并种 `GREY_ADMIN_PASSWORD`（留空随机打印日志）；
  改密入口 `POST /api/admin/auth/password`；失败限流与入场码分开计数。
- **控制面聚合接口**：`GET /api/admin/overview`、`/api/admin/hosts`、`/api/admin/channels`
  （含 `POST /api/admin/channels/{id}/status` 硬停用）、`/api/admin/llm/keys`、
  `/api/admin/llm/usage`；运维动作与管理员登录写入 `audit_log`。
- **默认配色 Codex**：新增 `codex` 单色配色并设为默认——中性黑白灰、反色主按钮（浅色近黑 /
  深色近白），彩色只留给状态、链接与 diff 增删。旧快照里作为默认的 `greywork` 一次性迁移到
  `codex`（`SavedSettings.themeMigrated`），用户此后手动切回 `greywork` 不会再被迁走。
- **输入卡底排**：attach / workspace / backend 在左，ACP 范围、模型、推理强度、计划开关、
  上下文占用环、发送在右；低频 ACP 选项收进 `…` 菜单，不再有第二张配置卡。上下文占用读 ACP
  `usage` 事件，无值时不渲染假 0%。
- **回合改动摘要**：回答末尾一行「改动了 N 个文件 +X −Y」，展开是文件清单，点文件进预览面板。
  同一路径多次写入用首末文本做一次 LCS，避免把中间态重复计进增删。
- **新对话空态**：`NewChatHero` 提供共享的标题与建议行，`/guid` 与 `/conversation/:id`
  的空对话共用同一形态。

- **Node 宿主骨架 `apps/host-node`（迁移起点）**：把 headless 宿主的 HTTP 面按 Rust 契约重建 ——
  8 条路由、cookie/Bearer 会话、argon2 PHC 校验、登录限流、静态托管缓存头、WS `host://hello`，
  以及从 Rust 导出的 189 条命令元数据（`available` 标出已迁移项）。已迁移
  `store_default_root` / `terminal_shells` / `fs_list_dir` / `fs_read_text_file`，
  未迁移命令回明确的 501 而不是假装可用。
  路径授权面同步落地（`~/.greyWork` 默认根 + `GREYWORK_WORKSPACE_ROOTS` 预置根 + 0600 账本），
  越界按路径分量判定；读写面共 8 条命令通过双轨对照，写面还比对落盘内容而不只是响应。
  数据面用 Node 内置 `node:sqlite`，迁移链与 Rust `schema.rs` 的 10 版逐条一致（PRAGMA 同为
  WAL / foreign_keys / busy_timeout），`db_settings_load` / `db_settings_sync` 已通过对照，
  Node 建的 `greywork.db` 可被 Rust 直接打开并读回设置。删除 / 改名 / 复制也按 Rust 的
  `movable_source` 规则迁移（不许动授权根、不许移进自身子树、撞名显式失败、跨设备降级为复制+删源）。
  `web_fetch` 迁移并保留整套 SSRF 加固（DNS 逐个校验 + 钉 IP + 每跳重校验 + 2MB 上限），
  环回地址的拒绝文案与 Rust 逐字一致。
  git 只读四条（`status` / `changes` / `diff` / `current_branch`）也已迁移：同一套授权根解析、
  argv 数组调用、`GIT_TERMINAL_PROMPT=0` 与 30s 超时杀进程组。真 PTY 终端也迁移完成
  （`node-pty`：输出 base64 原始字节经 `terminal://data` 推送、退出推 `terminal://exit`，
  会话不因前端断连回收），需要 `allowBuilds` 放开 node-pty 的编译脚本。二进制读取
  （`fs_read_binary`）与文件探测（`fs_probe_file`，UTF-8 / BOM / CRLF / 二进制占比）也已迁移，
  二进制结果按 `application/octet-stream` + `x-greywork-binary: 1` 回原始字节；顺带把未知命令的
  状态码从 400 修正为 404（与 `apps/server` 的路由层一致）。 `fs_read_media`（20MB 缺省、128MB 硬顶，超限报错不截断）与 `fs_write_binary`（base64 解码后
  ≤20MB）也一并迁移。RAG 的状态查询与清空、隔离工作树的列表/回收（只认带 provision 标记的快照、
  只允许删基目录之下）与 `check_update` 也已迁移。
  会话存储（`store_sessions_load/sync`、`attachments_prune_session`）按文件面迁移：默认
  `~/.greyWork/sessions` + 各工作区 `.greyWork/sessions`、`.ready` 就绪标记、`active.json`、
  「建目录」式跨进程锁（30s 陈旧接管）；写入遵循「内容相同跳过 / 磁盘更新记冲突不覆盖 /
  只删显式列出的 id」。
  新增 `pnpm host:parity` 双轨对照：同一份环境变量起两个宿主，逐命令比对状态码与响应体，
  迁移的每条命令都以它为准；可信宿主命令名单（`TRUSTED_HOST_ONLY`）也已按 Rust 同口径移植。
  方案、阶段与风险见 [docs/node-backend-migration.md](docs/node-backend-migration.md)；
  Electron 默认仍用 Rust 二进制。
- **插件类型包 `@greywork/plugin-types`**：把插件作者要面对的契约集中成一套零运行时类型——
  包清单 / 声明式页面 / 贡献面、worker 的 `greywork` 全局（registerAction / registerSchedule /
  registerPointer / call / setStatus）、渲染指令集与各能力签名。第三方作者可以先用
  `tsc --noEmit` 把插件写对再安装，而不是靠安装期被拒来试错。
- **运维台补存储与自动化**：`GET /api/admin/storage`（容量只算 ready、待确认上传单独计数、
  按种类分布、最近 100 个对象带归属邮箱）与 `GET /api/admin/automation`（任务数 / 启用数、
  到期积压、逾期未认领、7 天执行与失败率、最近 100 个任务）。两块都是只读视图——停掉别人的
  任务或删别人的对象不如直接禁用账号，运维台不变成第二个业务面。

### 变更

- **运维台按路由懒加载**：除登录页与外壳外，每个页面切到才拉；首屏 JS 从 345 KB 降到 282 KB
  （gzip），慢链路上切页有加载占位而不是白屏。
- **外壳与对话流改扁平**：标题栏 44px + 发丝下边框、workspace 面包屑改纯文本；侧栏 260px，
  品牌下直接是整行「新对话」；用户提示不再是右对齐气泡而是整行 soft block；思考与工具调用改
  静默披露行（左侧竖线）而不是卡片。

### 修正

- V10 迁移重复创建 `idx_user_identity_user`（V1 baseline 已建）导致 MySQL 1061、Flyway 启动失败。

## [0.10.0] - 2026-11-02

### 新增

- **桌面安装包内置运行时**：随包装上 MinGit（Windows）、`opencode`、`rg`、`fd`、`jq`，
  宿主把 `<runtime>/bin` 与 `<runtime>/git/cmd` 前置进 PATH（排在登录 shell 解析结果之前），
  于是从没配过开发机的电脑也能直接起 agent，git / 检索类工具也不再靠用户自装。探测与
  spawn 共用同一条 PATH（找得到就启动得了）；未取包的开发态与之前行为一致。版本与 sha256
  记在 `scripts/runtime-versions.json`，`pnpm run runtime:fetch` 按目标平台拉取并校验。
- **内置后端可一键登录**：设置页对内置 / 已装的后端给出「登录」按钮，关掉设置弹窗把
  agent 自己的登录命令（如 `opencode auth login`）敲进内置终端的真 PTY —— 交互式登录要 TTY，
  凭据仍由 agent 自己管（宿主不代存、不镜像模型供应商的 key）。状态文案同时多出「内置」
  一档，与「已安装」区分开。
- **插件能力 `mcp.connect`**：插件可以调用用户在设置页已配置的 MCP 服务器上的工具。manifest
  只能**按名字**引用服务器并显式列出工具（1-4 台、每台 1-16 个），连接参数与凭据全部由宿主
  从设置解析 —— 插件指定不了地址、也拿不到 key（初稿的「插件自带 server 配置」等于给它执行
  任意命令 / 自带凭据的权限，落地时收紧为按名引用）。只代理 http / stdio（sse 继续由 agent
  自己连）；arguments ≤ 16 KiB、30 次/分钟、30s 超时（封顶 60s），返回只给正文；宿主
  `plugin_mcp_call` 与前端 broker 各自复核一次工具白名单。

- **插件悬浮窗 v2**：`window` 声明增 `title` / `alwaysOnTop` / `opacity` / `multiple` 四个可选字段。
  标题缺省回落 manifest.name，不透明度夹在 0.2-1，置顶可在窗口头部的「钉住」按钮运行时切换；
  几何按窗口 label 存进 `plugin-window-bounds.json`，重开时拉回可见区（拔掉外接屏不会开到屏幕外）；
  `multiple: true` 时同一插件可开最多 4 个实例（标签 `plugin-window-<id>::<n>`），停用/卸载一次关全。
  窗口句柄仍不下放给插件，资格判定与 v1 一致。

- **插件命令面板条目**：`contributes.commands` 声明 `{ id, title, description?, mode? }`（1-16 条），
  条目进 ⌘K / 标题栏搜索的「插件命令」分组，命中后打开插件自己的页面；`id` 全局唯一（跨插件重名
  注册期即拒），`mode` 必须指向本包声明过的页面。刻意只做导航：面板可从任何页面唤起，那时目标页
  worker 还没装载，在面板里直接跑插件代码等于多一个常驻执行面。停用/卸载随 seam 快照立即消失。

- **插件右键菜单条目**：`contributes.contextMenu` 声明 `{ id, label, targets, mode? }`，targets 限
  `fileTree` / `preview` / `conversation` 三处（1-3 条，安装期白名单），条目以「插件」分组追加在宿主
  条目之后，只做导航（打开插件页），没有贡献时菜单逐字不变。id 跨插件唯一，停用/卸载随 seam 清理。

- **插件设置项**：`contributes.settingsSchema` 让插件把配置表单放进设置中心的新分区「插件配置」
  （与页面字段同一套 schema，≤16 条；text / number / toggle）。值写进插件自己的 `storage.kv`
  命名空间（key 即字段 key），插件代码用 `greywork.call("storage.kv", …)` 直接读到——不新建第二份
  存储，也就不会出现「设置页写一份、插件读另一份」。只列启用中的插件，写入复用同一套 JSON 安全与
  配额校验。

- **插件状态栏**：`contributes.statusBar` 声明 `{ id, label, mode? }`（≤8 条），宿主在窗口底部渲染
  一条细栏。初始文案来自 manifest，插件运行时用 `greywork.setStatus(id, text)` 更新（宿主只保留
  最近一条、限 80 字、滤控制字符，未声明的 id 直接丢弃）；点击条目跳插件页。只显示已激活插件，
  停用即消失。此前 P2 的「命令面板 / 右键菜单 / 设置项」同批已落地。

- **插件快捷键**：`contributes.keybindings` 声明 `{ id, key, mode? }`（≤8 条）。key 是「修饰键
  （mod / ctrl / alt / shift 按序，mod / ctrl / alt 至少其一）+ 小写字母 / 数字 / F1-F12（F 键可裸用）」，
  组合键全局唯一、注册期冲突即拒；命中后打开插件页（与命令 / 右键同一导航取舍）。
  宿主快捷键（mod+n、mod+b、mod+e、mod+`\`、mod+``、mod+1~4）始终优先。

### 改进

- **GIS 矢量预览补全**：geojson / shp 之外新增 **KML / KMZ / GPX / TopoJSON**（KMZ 用动态
  import 的 jszip 解包，TopoJSON 用 topojson-client 展开拓扑；jszip 不会进 MapViewer 的
  加载路径）。交互上补了点击要素看属性（字段、点要素经纬度、缩放到要素、复制属性）、悬停
  高亮、点 / 线 / 面图层单独显隐、鼠标经纬度读数（点击复制）。同时补了数据质控提示：空
  文件、geometry 为空或类型不认识的要素计数、shapefile 缺 `.prj`，以及坐标超出经纬度
  范围（UTM / 高斯等投影坐标）时**不再自动 fit**，而是提示补 `.prj` 或先用 GDAL 转 EPSG:4326。
- **CSV 表格新增「地图」模式**：表头认出经纬度列（lon / lng / longitude / lat / latitude /
  x / y / 经度 / 纬度）时，模式切换条多出「地图」，点位复用同一个 GIS 查看器（属性卡、图层
  开关、质控提示都在），坐标列以外的字段成为属性并补上的 CSV 行号 `_row`；认不出坐标列就
  不摆入口。缺少有效坐标的行会在图上提示跳过数量，表格本身不受影响。

### 新增

- **控制面运维面（/api/admin/**）**：`app_user` 增 `role`（user / admin），管理员来自
  `GREY_ADMIN_EMAILS` 邮箱名单——登录时定角色、启动时对已有账号对齐一次（只提不降）。端点：
  用户列表 / 启用禁用（禁用连带吊销会话）/ 踢下线、入场码签发（明文只回一次，库里存 sha256）/
  列表（只给哈希前缀）/ 撤销未使用的码。非管理员访问一律 403。
- **运维台页面**：控制面自带 `/admin`（同源单页、零构建），用入场码 + 管理员邮箱登录，提供用户
  搜索 / 启停 / 踢下线与入场码签发 / 撤销。不做成产品前端的一部分：产品侧目前没有控制面客户端，
  塞进去要先把登录态与 base URL 整套搬过来，而这页只有运维会开。

### 修复

- **控制面认证硬化**：`app_user.status` / `deleted_at` 以前只有字段没有读者——被禁用或删除的账号
  照样能登录、能调全部 API。现在登录（入场码 / OIDC 共用 `issueSession`）与每个带 token 的请求都会
  校验账号状态：禁用账号的存量 token 立即失效并回收，重新入场返回 403 `user_disabled`。
- **邮箱归一化**：入场码与 OIDC 两条路径统一 trim + 小写，并按 `LOWER(email)` 查找，`A@x.com` 与
  `a@x.com` 不再建出两个账号；大小写混杂的历史行会在下次登录时改写为归一化形式。
- **会话滑动续期**：token 的 TTL 从「登录后固定 30 天」改为**空闲超时**——设备有活动时随心跳
  （5 分钟节流）拉回满值，一直用的设备不会被突然登出；放着不用的仍照常过期。
- **设备数上限**：每用户默认 20 台（`GREY_MAX_DEVICES`），超出淘汰最久没出现的设备并吊销其会话，
  避免反复重装攒垃圾行、也让运维面的设备列表有意义。
- **自助退出设备**：新增 `DELETE /api/auth/sessions`（默认保留当前设备、`includeCurrent=true` 全撤），
  用户换手机 / 丢平板不必再找管理员踢下线。
- **入场码限流**：`/api/auth/enroll` 连续失败到阈值（默认 10 次 / 10 分钟，`GREY_ENROLL_MAX_FAILURES`
  可调）先返回 429 `enroll_rate_limited`；只对失败计数、成功即清零，多设备正常登录不受影响。

## [0.9.0] - 2026-10-26

### 新增

- **插件能力 `clipboard`**：读 / 写系统剪贴板，**读写默认不对称** —— 字符串形态的 `"clipboard"` 只给
  write，要读必须在 manifest 里声明 `ops: ["read"]`；单次 ≤ 64 KiB、每插件 1 分钟 20 次，审计只记
  长度（剪贴板内容绝不落日志）。至此 P1 判据「读工作区 README → LLM 总结 → 写入产物面板 → 一键
  复制」的四个动作全部可用。
- **插件能力 `artifacts.publish`**：插件能把文本产物（md / html / csv，单份 ≤ 256 KiB）送进产物
  面板 —— 宿主净化文件名后写 `plugins/<id>/`，再镜像到工作区 `artifacts/` 并广播事件（查看器
  自动开 tab）；HTML 由查看器去脚本渲染。
- **插件能力 `llm.chat`**：插件终于能做「智能动作」（摘要 / 分类 / 翻译）而拿不到任何密钥 ——
  manifest 用 `{ capability: "llm.chat", models: [...] }` 声明 1-8 条模型白名单（字符串形态在
  安装期直接拒绝），宿主按当前设置解析供应商后走新增的聚合式 `llm_chat_complete` 命令；prompt
  上限 8 KiB、每插件 10 分钟 20 次，全部调用进能力审计。
- **命令 `mcp_call`**：MCP 工具调用改由宿主代理执行，渲染端不再直连 MCP 服务 —— 插件与工作台的
  调用走同一条宿主通道，工具描述与结果都在宿主侧裁剪后才回传。
- **插件市场演示包成组上架**：新增动态壁纸（验证 render + 悬浮窗 + 叠加层三条链路）、`demo.brief`
  （一条动作串起读工作区 → LLM 总结 → 写产物 → 复制四个 P1 能力）与另外三个演示包，registry 与仓库
  对齐，downloadUrl 钉到清单所在提交，避免清单更新后安装包路径漂移。

### 改进

- **远程助手总览页补全**：重新进入页面时一次拉齐七条通道状态与媒体能力，并新增手动刷新入口；
  通道卡展示异常详情与最近消息时间；新增「最近活动」流，入站、出站与通道异常都能在页面回看。
  同时修复同名联系人跨通道时列表 key 冲突，以及 ACP 回复后端只显示 id、不显示名称的问题。

### 修复

- **WSLg 下桌面端偶发启动即崩（SIGSEGV）有了逃生舱**：WSLg 的 dzn（Vulkan-on-D3D12）不是合规实现，
  GPU 进程初始化失败时偶尔会把浏览器进程一起带崩 —— 终端里只剩一行 `Exiting GPU process`。
  新增 `GREYWORK_DISABLE_GPU=1`：置 1 关掉硬件加速、整窗软件渲染（圆角与透明仍然有效，代价是
  预览、终端这些面板吃 CPU）。默认不开，软件渲染对这类面板代价太大。
- **Windows 双击桌面端不再多出一个终端窗口**：sidecar（`greywork-server.exe`）是 console 子系统
  程序，而打包版主进程是 GUI 子系统、自身没有控制台，spawn 时 Windows 会给子进程新分配一个控制台
  窗口。spawn 选项补上 `windowsHide`（首启生成凭据时调 `hash-password` 的那次同理）。
- **自托管 Web / 浏览器态「添加工作区」不再点了没反应**：没有原生文件夹选择器时，原本回落到
  `window.prompt` 问路径，而 Chromium 已不实现 prompt（调用即抛错，界面毫无反馈）。改为应用内
  路径输入弹层（Enter 确认、Esc 取消、空白不可提交），提示里写明只有服务端已授权的路径可读。
- **特定 xlsx 表格预览崩溃**：工作簿里用绝对路径引用的表格 rel 会让 exceljs 解析失败，现按 Excel
  自身的行为兼容处理。
- **开发态 electron 起不来**：上次退出残留的 vite 还占着 dev 端口时，新起的实例会直接失败；现在
  先释放端口再启动。
- **托盘菜单「退出」真正退出应用**：主窗的关窗守卫在 `app.quit()` 时仍会拦下 close 事件、把窗口
  藏进托盘，没有窗口真正关闭，`will-quit` 便不触发 ——「退出」成了「再藏一次」。退出前先放行守卫。

### 性能

- **桌面端启动更快**：登录 shell 的 PATH 探测结果落盘缓存 24h，过期后后台刷新，不再每次启动都同步
  执行 `.bashrc` / `.zshrc`（nvm、conda 环境下可省几十到几百毫秒）；sidecar 健康检查从固定 150ms
  改为 25ms 起步退避，服务端通常 30ms 内就绪，不再白等一轮。
- **首屏按需加载**：权限浮层、手输路径弹层、搜索面板、更新对话框，以及演示管线里的
  xlsx / pptx / GenUI 引擎改为按需加载，入口 chunk 与首屏模块解析量同步下降。

## [0.8.0] - 2026-10-20

### 新增

- **Electron 单壳迁移**：删除 Tauri 壳与 OS 沙箱分支，桌面端统一到 Electron；新增宿主能力门面
  `@greywork/host-ipc`、sidecar 端口跨启动稳定与父死子死、退出守卫、导航 / IPC 加固、托盘在无窗口
  时重建主窗。打包与 CI 收敛到 Electron 单线，产出 macOS / Windows / Linux 安装包。
- **一个后端、多个前端**：新增浏览器端 `apps/web` 与共享 Vite 配置，前端能力由 `FrontSpec` 裁剪；
  Web 产物只包含其启用的特性 chunk（构建守卫 + e2e 覆盖），桌面端与 Web 端复用同一套壳层与后端。
- **交互式终端**：宿主 PTY 会话与 shell 命令运行器；终端面板支持左右分屏、面板高度持久化、输出
  查找、可点击链接、标签页快捷键与拖拽 / 重命名 / 中键关闭，渲染进程重载后自动接回仍在跑的会话。
- **预览增强**：新增 DXF 图纸预览（DWG 给出明确占位），统一滚轮缩放手感；Office 文档支持在原生
  viewer 与 LibreOffice 转换出的高保真 PDF 之间切换（详见下条）。
- **会话工作台**：输入卡支持待发队列、选区评论与消息回退；消息操作条新增编辑重发 / 重新生成 /
  删除，回合结束后展示总耗时，流式阶段的思考段与工具行带实时秒表；极简模式与标题栏 / 工作区分组
  历史联动。
- **自动化任务**：任务不再往当前对话灌消息，每个任务跑在专属会话并可绑定目标工作区；新增失败重试、
  通知、复制 / 批量操作 / 导入导出与运行记录。
- **插件能力与市场**：插件能力面、调度器、悬浮窗与市场示例包；新增 `workspace.read` 只读能力，
  市场注册表签名与能力声明继续收紧。
- **本地模型 agent 模式**：本地 LLM 支持只读工具循环（读文件 / 列目录 / git log）与工具调用流式解析。
- **宿主与服务端**：可信宿主、拾取授权、媒体流与通知事件；HTTP 连接复用、RAG 清理与检索提速；
  worktree 隔离快照携带 `.agents/skills`（含未提交技能）；host 拆分为分层子模块并加入分层守卫测试。

- **桌面主窗圆角**：macOS / Windows 11 沿用系统原生圆角（`roundedCorners`）；Linux 上因 Electron 30
  尚不支持该选项，主窗改为透明无边框窗口，由渲染端按「外观 → 圆角」旋钮裁圆角
  （`apps/desktop/src/window-frame.ts` + `theme/base.css`），最大化时自动归零以免四角漏出桌面。
  只作用于主窗，插件悬浮窗与 Web 端保持不变；Linux/X11 补了 `enable-transparent-visuals` 开关。

- **Office 文档「高保真(PDF)」预览（LibreOffice 本地转换）**：docx / pptx / 老格式（.doc / .ppt 等）
  现在可在原生 viewer 与 LibreOffice 转换出的 PDF 之间切换（viewer 工具栏的「原生 / 高保真(PDF)」）。
  - 高保真路径经宿主 `office_convert_to_pdf` 命令调起 `soffice --convert-to pdf`，字节直接交给既有
    `PdfViewer`，补上原生解析器缺失的页眉页脚 / 分栏 / 分页符 / 脚注等版式；转换失败一律回落原生 viewer 并提示。
  - 默认走高保真**当且仅当**宿主探测到可用的 soffice（`office_convert_info`）；桌面端探测系统安装的
    soffice，服务端 Docker 镜像已内置 `libreoffice-writer` + `libreoffice-impress` + `fonts-noto-cjk`。
  - `GREYWORK_SOFFICE_PATH` 可锁定到特定 soffice 可执行文件；指向不可用会记为「配置了但不可用」而非静默回落。
  - 表格族（xlsx / xls）**不**走转换：转 PDF 只会丢掉 Univer 的可交互表格与分析视图。

- **团队协作（Cowork）控制台重做 + 本轮能力勾选 + 队友提交**：起跑表单拆成「目标 / 成员 / 本轮能力」
  三张卡，运行中改成对话优先布局（群聊式时间线为主、邮件列表为次，右侧挂任务板），并新增提交卡。
  - **run 级能力**：起跑时可勾选本轮带给每个成员的 MCP 服务器与技能（默认跟设置里已启用 / 全量技能）；
    `startRun` 新增第 4 参 `CoworkRunOptions`，MCP 选择覆盖本轮的工具面，技能选择透传到
    `worktree_provision`（`skills` 入参）—— 修复了先前 `worktree` 隔离下成员会话拿不到
    **未提交** `.agents/skills` 的缺口（宿主把源工作区的技能符号链接进快照，见
    `crates/greywork-host/src/infra/worktree/skills.rs`）。运行头部展示本轮已声明 / 被后端跳过的服务器。
  - **队友提交**：协作成员跑在同一份隔离工作区、同一条 `greywork/<slug>-<hash>` 分支上，提交卡据此
    展示提交历史（作者、主题、「本轮」标记、分支名），起跑记基线、每回合刷新增量，点开按需拉 diff；
    非 git 工作区整段隐藏，协作照跑。

- **协议层子代理（ACP subagent sessions）**：支持 agent 内部委派的子代理经 `subagent_update`
  宣告的独立子会话（RFD: Subagent Sessions）。
  - **归属与状态**：会话头部新增子代理胶囊（`SubagentIndicator.vue`），展开可见每个子代理的标题、
    当前工作状态（running / idle / requires_action / unknown）、工具数与最新输出；无子代理时零渲染。
  - **收工通知**：子代理从运行态转入 idle 时按 `stopReason` 给出一次非侵入式通知（完成 / 取消 /
    出错），同一子代理重新开工后再收工可再次通知，幂等的 idle 快照不重复打扰。
  - **事件路由**：子代理自身的消息 / 思考 / 工具流量按 sessionId 归属其独立转录，不泄漏进主会话支架；
    宣告前的早到流量先缓冲、宣告到达后回放（缓冲溢出则整块回落主会话，不吞事件）；`session_message`
    / `session_message_chunk` 记为会话间消息。会话回收（stop / 换会话 / 重连）时子代理树整体失效。
  - **单独取消**：宣告了 `capabilities.cancel` 的子代理可从胶囊里单独取消——新增宿主命令
    `acp_cancel_session`（发 ACP `session/cancel` 指向子会话 id，不回收进程），桌面 / 远程传输均已接线。
  - 与应用层「编排子任务」（TeamView 看板，UI 主动拆解并行跑的独立会话）是两回事，两者可并存、按
    sessionId 分流。

- **ACP 会话生命周期补全**：恢复会话时按 agent 声明的能力择优——优先 `session/resume`
  （不重放历史，切回旧对话更快，也不会用回放抑制窗口吞掉恢复后的首条实时输出），不可用或失败
  再回落 `session/load`；两者都不支持仍静默回落 `session/new`，保证「发送必达」。切换对话时
  通过新增的宿主命令 `acp_close_session`（`session/close`）释放旧会话，agent 进程继续复用；
  未声明 `close` 的后端返回 `false`，按可选的资源回收静默跳过。`packages/acp` 传输层新增
  `closeSession`，桌面宿主与 WebSocket 远程传输均已接线。

- **ACP 旧版会话模式（session modes）**：agent 在 `session/new` / `session/load` /
  `session/resume` 回包中声明 `modes` 时，前端把它合成为一条「会话模式」选择器，复用既有
  config option 链路（工作区记忆 / 全局默认一并生效）；切换经新增宿主命令 `acp_set_mode`
  发 `session/set_mode`，agent 主动发出的 `current_mode_update` 也会回填选择器。
  已用 config option（`category: "mode"`）暴露模式的 agent 不会重复渲染；没有 `model`
  配置时模型胶囊保持只读占位，不再回落到任意 select 抢占模式 / 思考强度配置。

### 修复

- **CI 跨平台与 e2e 稳定性**：修正 Windows / macOS 上授权路径、终端 cwd 与 git `autocrlf` 导致的
  平台相关断言失败；web / desktop 冒烟 e2e 收尾时杀掉整个 dev server 进程组并显式退出，ACP 跨语言
  E2E 先等服务端退出再清理临时目录，避免 CI 空转超时。
- **ACP「停止生成」只发底层 `$/cancel_request`**：部分 agent 没实现这条 JSON-RPC 取消，用户点
  停止后回合仍会跑完。现在先发协议规定的 `session/cancel` 通知，再以 `$/cancel_request` 兜底；
  进程与会话保留，后续仍可继续 prompt。

## [0.7.0] - 2026-10-08

### 新增

- **本地 AI 设置页**（设置 → 本地 AI）：新增 `localAi` 分区（rag / stt，默认全关），读入时归一
  （非法值落默认、topK 夹区间）并随快照持久化。RAG 侧可配启用 / 供应商 / embedding 模型 / 注入
  片段数 / 索引根，并显示索引状态与「构建 / 全量重建 / 清空」（进度读 `rag://event`）；STT 侧可配
  启用 / 供应商 / whisper 模型，并如实说明需要本机先跑一个 OpenAI 兼容的 whisper 服务。同时补上
  本地模型链路的界面缺口：供应商列表行加启用开关（预设 Ollama 是 `enabled:false`，此前在 UI 上
  根本启用不了）、编辑表单加「拉取模型」按钮（`llm_list_models`，兼作连通性自检）与采样温度 /
  最大 token 输入（越界就地报错、不落库）。
- **本地 RAG 索引**（`crates/greywork-host/src/rag.rs`）：递归遍历授权根（不跟随符号链接，忽略
  `node_modules` / `target` 等目录，文本扩展名白名单 + NUL 嗅探，单文件 ≤1MB、文件数 ≤2 万），
  按行分块（1200 字符 / 200 重叠），批量调 `llm_embed`，向量以 float32 小端 BLOB 落 SQLite，检索
  为暴力余弦 top-K；单文件失败只跳过它，换 embedding 模型即整库失效重建。检索命中组装成「工作区
  检索」系统补充注入回合；未启用 / 无命中 / 出错一律返回空值，不拦回合。渲染端的注入逻辑抽成
  依赖注入的 `lib/local-ai.ts`（不做 Pinia store），会话切片与远程助手切片共用、便于单测。
- **本地模型链路补齐**（`packages/llm` + 宿主 `llm.rs`）：新增 `llm_list_models`（`GET /models`，
  兼容 `data[].id` 与 `models[].name`）、`llm_embed`（`POST /embeddings`，兼容三种响应形状）、
  `llm_transcribe`（`POST /audio/transcriptions`，multipart，音频从授权路径读取、20MB 上限）。
  思考链增量：解析 `delta.reasoning_content` / `delta.reasoning`（DeepSeek-R1、Qwen3、Ollama、
  vLLM），新增事件 kind `llm-thinking-delta`，与 ACP 思考段同一渲染；可选采样参数
  `temperature` / `max_tokens` 仅在显式设置时才写进请求体。命令表 154 → 161。
- **音频附件转写**：`audio` 附件转写成功即内联文本，失败回落路径引用（`transcribeAttachment` 带
  内存缓存）；会话切片与远程助手 LLM 回合两条路径都接入。

### 修复

- **打包态下预览面板只剩行号、没有正文**：桌面壳入口 `index.html` 里的首帧兜底底色写成了内联
  style，而 Tauri 打包时会给 HTML 里每个 style 元素注入 nonce、并把 `'nonce-…'` 追加进
  `style-src` —— 按 CSP 规范，`style-src` 一旦带 nonce，`'unsafe-inline'` 即失效，于是
  CodeMirror 运行时注入的布局样式被拦下：行号槽与正文从并排变成上下堆叠，正文被面板的
  `overflow-hidden` 裁掉，看上去「只有行号」。改为同源外链 `public/boot.css`（与 `boot.js` 同一
  套路，那条管的是 `script-src`），入口 HTML 不再含任何 style 元素，`'unsafe-inline'` 恢复生效。
  同一原因也会影响 Univer（xlsx）/ pdfjs / MapLibre 等运行时注入样式的库，一并修复。该 bug 只在
  **打包态**复现 —— dev 走 `devCsp`、服务端托管的 e2e 也不经过 Tauri 的 nonce 注入，两处都看不见。

### 工程

- **`greywork-host` 分层重构**：落地 `core / infra / services / app / channels` 五层目录，抽出
  `WorkspaceFs` / `WorkspaceAuthorizer` / `Embedder` / `ChannelHost` / `HostContext` 等 trait
  边界，命令层改经 `HostContext` 收口；把 `commands.rs`（957 行）、`feishu.rs`（2664）、`qq.rs`
  （2250）、`dingtalk.rs`（2155）、`wecom.rs`（1904）、`discord.rs`（1763）、`wechat.rs`（1657）、
  `telegram.rs`（1520）等巨型文件按领域拆成子模块，facade 定型（加法式 `pub use` 回根，调用方
  零改动）。
- **入口 HTML 的 CSP 守卫**：新增 `apps/desktop/tests/unit/index-html.test.ts`，断言入口 HTML 不含
  内联 style 元素、首帧底色走 `/boot.css`，钉住上面那条只在打包态复现的回归。

## [0.6.0] - 2026-09-30

### 新增

- **内嵌浏览器**：预览面板的抓取对话框加「正文 / 浏览器」双模式，浏览器模式把 URL 交给宿主里的
  原生子 webview —— 可登录、可交互、能访问本地 dev server，会话落在专用的 `browser-profile`
  目录（与主 webview 存储隔离）。子 webview 渲染的是**不可信远端内容**，故按不可信方隔离：
  不注册任何 capability、远端 origin 的 IPC 被 Tauri 按 origin 直接拒，`on_navigation` 只放行
  http/https/about/data/blob，新窗口 / 下载 / 权限请求一律拒。全应用只有 `gw-browser` 一个
  webview（跟随当前浏览器标签，换 URL 走导航而非重建，会话 / 滚动得以保留）；原生层永远压在
  主窗口 DOM 之上，检测到弹层就藏起来，避免弹层 / 右键菜单被整个盖住。命令表 145 → 154。
  Linux 上 Tauri 的 `Window::add_child` 会把子 webview 塞进主窗口默认 GtkBox、槽位坐标被 GTK
  布局吃掉，故 Linux 走 wry 直建进 `gtk::Fixed`；Windows / macOS 走 Tauri `add_child`
  （需 cargo `unstable` feature）。
- **3D 模型预览**（three.js）：glb / gltf 注册成新的 `3d` viewer，走媒体通道并带 `bytes` 偏好
  （GLTFLoader 要整份字节），额度 64MB。`.gltf` 引用外部 .bin / 贴图时给「导出成自包含 .glb」
  的出路提示而不是留一个空场景；切 tab / 卸载时逐项 dispose 几何 / 材质 / 贴图，避免显存泄漏。
- **GIS 矢量预览**（MapLibre GL）：geojson / shp 注册成新的 `gis` viewer，用空 style —— 不挂底图
  就没有任何外部请求，CSP 一行都不用改；要素按 `geometry-type` 分成点 / 线 / 面三层（一个集合里
  混着三种几何是常态），视野按数据包围盒自动 fit。shp 顺带读同目录 .prj / .dbf，读不到就降级为
  只画几何。刻意不收 `.json`（绝大多数是普通数据文件，归到 gis 会让它们失去代码视图）。
- **视频预览改走流式通道**：新增自定义 URI scheme `gwmedia://`，按 HTTP Range 以 1MB 分片供文件
  （支持后缀 range，MP4 的 moov atom 在文件尾时必需），授权复用
  `WorkspaceFsAccess::resolve_existing`、不另建白名单。此前的「整份读进内存再塞 blob URL」对真实
  视频不成立 —— IPC 传输加同步 `new Blob` 拷贝会冻住渲染进程、WebKit 还要缓冲完整个 blob 才
  起播（seek 基本失效）。宿主侧新增 `fs_read_media`（128MB 硬上限，超限报错而非截断，半个文件会
  以「格式损坏」出现、比大小报错难查）；`fs_read_binary` 的 20MB 契约不动。
- **内置技能机制**：随宿主二进制发布、不联网、不依赖用户配技能源的技能 —— 内容与宿主版本一起走，
  不会因为市场条目改名 / 下架而失效。`include_str!` 把内容嵌进二进制，`skills_bundled_list` 出
  目录、`skills_install_bundled` 按 id 写盘，写入复用市场安装的净化路径（抽成共用的
  `write_skill_snapshot`），不存在第二份会漂移的净化逻辑。首份内置技能 `ffmpeg-media`：ffprobe
  探测 → 截取 / 转码 / 抽帧 / 拼接 / 压缩 / 提音轨，产物落工作区可被预览层直接打开。插件市场
  「技能」区与 设置 → 技能 都新增「内置技能」区（未装显示安装、已装显示重新安装，二次确认后落盘）。
- **ACP 权限卡片全局化**：活跃态权限卡片原先只挂在 `ConversationView` 的输入区，而后台任务 / 远程
  助手 / 定时任务触发的权限请求、或用户停在引导页 / 团队 / 定时任务页时，界面上没有裁决入口 ——
  请求只能干等到 120s 超时被自动拒绝。新增 `PermissionPromptHost`，挂在 `Shell` 里、在读全局
  store 的 `pendingPermission`，任意路由都能看到并裁决。
- **品牌标识改为圆角方块**：源标识的白底满画布路径加一个 35% 圆角矩形裁切，favicon / 桌面图标 /
  应用内 `<img>` 都跟着圆、不再依赖使用方自己加 border-radius（各调用点的圆角值此前并不统一）；
  并按新标识重新生成全部桌面图标（icns / ico / png / Windows Store 全套）。

### 变更

- **引导页输入框收紧**：rows 3 → 2、`min-h` 88 → 60px（默认三行偏高，输入区下方留白明显）；
  会话搜索框 `h-7` → `h-6`（与同排其它小控件对齐）。两处都只改高度。
- **发布产物开启 LTO**：`[profile.release]` 加 `lto = true` / `opt-level = 3` / `panic = "abort"` /
  `strip = true`，换更小更快的发布产物（本仓没有任何 `catch_unwind` 依赖 `panic = "abort"`）。
  `[profile.dev]` 打开 `incremental = false` —— `target/debug/incremental` 实测占 33G / 512 个
  目录，而 cargo 从不回收旧的增量会话目录；代价是改 `greywork_host` 要全量重编。顺带修两处笔误：
  `opt-level = "3"`（字符串非法，cargo 拒绝解析整个 manifest）→ `3`、`trip` → `strip`。

### 修复

- **从托盘退出后下次启动窗口不出现**：`tauri.conf.json` 的主窗口是 `visible: false`（靠
  window-state 插件 `restore_state()` 里的 `show()` 显示），而插件默认的 `StateFlags::all()`
  含 VISIBLE —— 「关闭到托盘」退出时窗口是隐藏的，插件把 `visible: false` 写盘，下次启动
  `should_show = false`、永不 `show()`。改为排除 VISIBLE，并在 `setup` 末尾无条件 `show_main()`
  兜底（可见性由应用自己管）。
- **反复双击图标起多个进程**：窗口不出现时用户以为没启动、反复双击，每个进程各起一份托盘 / ACP
  宿主。引入 `tauri-plugin-single-instance`（插件要求**第一个**注册），第二次启动不再起进程，
  回调把已有窗口 show + unminimize + focus 叫回来。新增 drift 守卫
  `window_state_flags_exclude_visible` 钉住「可见性由应用自己管」，有人改回默认就会重新引入 bug。
- **「关闭即退出」点 × 无反应**：Tauri 只要发现渲染端注册了 `tauri://close-requested` 监听就
  无条件 `prevent_close()`，把「真的关掉」整个甩给 JS 包装层；而包装层在不 `preventDefault()`
  时的默认动作 `plugin:window|destroy` 渲染端并未被授权，于是窗口永不销毁。新增宿主命令
  `close_main_window` 把「隐藏还是真关」的判据收回宿主（仍是 `TrayState::should_hide_on_close()`
  单点真相），渲染端一律 `preventDefault()` 后请宿主收口；刻意**不**补
  `core:window:allow-destroy` —— 那会让「关闭到托盘」退化成「关闭即退出」。

### 工程

- **架构文档与注释更新**：补「3D 与 GIS：容器先于内容」与「媒体播放：流式而非缓冲」两节；更正
  viewer 分派、技能安装路径等过期描述（删掉不存在的 `skills-lock.json`、`host_exec.rs` 并非进程
  执行）；服务端 CSP 的 `worker-src` 注释补上 GIS 预览（MapLibre 也会建 blob Worker）。

## [0.5.0] - 2026-09-29

### 新增

- **新增 Liquid Glass 配色**：第六套 palette。面板表面改用半透明 `rgba` 填充，并叠一层背板模糊
  （`backdrop-filter: blur + saturate`）采样下层表面，读作磨砂玻璃。模糊只在
  `[data-palette="liquid-glass"]` 下挂到承载表面色的工具类上，其余 palette 的表面照旧不透明；
  画布底 `--ink` 刻意保持不透明，为模糊提供可采样的底色。`--glass-blur` / `--glass-saturate`
  是效果旋钮，与 `--gw-*` 同口径，不进主题令牌契约。
- **外观新增「无圆角 / 小圆角 / 大圆角」档位**：一个旋钮（`--gw-radius-scale`）管住全界面圆角，
  默认档即改造前的原值，行为逐像素不变。范围是**真·全局**而不只是 shadcn —— 改造前全仓 760 处
  `rounded-*` 里只有约 49 处走 shadcn 的 `--radius` 链，其余约 580 处是写死的 px。故一次性 codemod
  把 109 个 `.vue` 里的 577 处写死 px 圆角（含 `rounded-tr-[8px]` 这类方位形式）改写成
  `calc(Npx * var(--gw-radius-scale))`；shadcn 的 `--radius` 与派生的 `--radius-md/sm`、
  `input-group` 的 `calc(var(--radius) - 5px)` 一并接到同一变量，后者包一层 `max(0px, …)`——
  否则「无圆角」档会算出 CSS 非法的负半径、整条声明被丢弃。`rounded-full` / `rounded-none`
  是语义性的，不跟随旋钮。
- **圆角防回归守卫**（`scripts/radius-guard.mjs`，接进 `pnpm lint`）：写死的 `rounded-[8px]` 不报错
  也不红灯，它只是那一个控件悄悄不跟随设置 —— 这类静默失效直接拦在 lint 里，报错信息给出改法。
  于是 CI 的 lint job 与 `pre-push` 都覆盖，不新增钩子。
- **跨语言 ACP 门禁**：新增渲染端 `@agentclientprotocol/sdk` × 真 Rust 宿主的端到端链路
  （`createAcpClient` → host-ipc → 真 `greywork-server` → `AcpHost` → 假 agent），断言
  initialize → session/new → prompt → agent_message_chunk → prompt-done 全链路，外加三条反向守卫
  （transport 不得静默回落到 WebSocket 分支、白名单外程序被真实 `process_guard` 拒绝、流式 chunk
  必须早于 prompt-done）。此前两侧是两套独立实现、两条独立版本线，「各自编译过、单测过」并不代表
  接得上。跑在独立的 `test:integration`（刻意不进 `pnpm -r test` —— 那个 job 没有编译产物，也不该
  为它多编一次服务端），CI 另开 `acp-e2e` job 并复用既有的 Rust 缓存键（本仓缓存额度已顶到上限，
  按 job 名另起一个键会把 master 那份挤出去）。
- **宿主补 AcpHost 命令面直测**：`acp_start` / `acp_new_session` / `acp_send` / `acp_stop` 此前
  零覆盖 —— 原有 6 个 ACP 集成测试全部绕开 `AcpHost`、直接驱动 client 去连 agent，而前端唯一会走的
  正是这几个命令。

### 变更

- **依赖跨大版本批量刷新**（分五组，逐组独立验证）：
  - 前端：pinia 3→4、vue-router 4→5、@vueuse/core 14→15（仓库侧零代码改动，逐个核对过用法面）；
    eslint 9→10、@eslint/js 9→10、globals 16→17、lint-staged 16→17；vite 6→8、
    @vitejs/plugin-vue 5→6、vue-tsc 2→3；vitest 3→5；`lucide-vue-next` → `@lucide/vue`。
  - Rust：tauri 2.11.5 → 2.12.0（与前端 `@tauri-apps/api` 配对）、agent-client-protocol
    2.0.0 → 2.2.0（schema 1.5.0 → 1.9.1，补齐 ACP 两侧版本线）。
  - **vite 8 换掉了打包器**：Rolldown 取代 rollup/esbuild，构建 37s → 3.4s。它把默认
    `build.target` 从 es2020 档改成 `baseline-widely-available`（Safari 16.4），不写死就会
    **静默**把渲染端语法底线从 Safari 14 抬上去，故显式写回升级前那一档。
  - `lucide-vue-next` → `@lucide/vue` 是**换包名**而不是升版本：旧包上游已标 deprecated 且停在
    1.0.0，替代品是同一项目还在正常发版的新包名。22 个文件的 import 随之调整，
    `scripts/shadcn-sync.mjs` 里「把 `@lucide/vue` 改写成 `lucide-vue-next`」那条规则的前提反转，
    一并删除 —— 留着它只会把新生成的组件改回被弃用的包名。
  - 根 `engines.node` `>=20` → `>=22.22.1`（本批最紧的约束来自 lint-staged 17；CI 用 Node 24、
    本机 24.18，这条声明一直落后于事实）。
  - `@univerjs/*` 12 个包从 `^0.25.1` 改成精确 pin `0.25.1`：patch 键带精确版本而声明写 range，
    任何不做包名限定的依赖解析都会把 univer 抬到 0.25.2、patch 键随即失配，pnpm 以
    `ERR_PNPM_UNUSED_PATCH` 中止整条命令（已用裸 `pnpm update -r` 复现）。
  - eslint 10 的 recommended 集新增两条规则，逼出 3 处真实修复（包装超时错误时补回 `cause`、
    去掉两处 `let x: T | null = null` 的死初始化）。
- **mermaid 12 暂不升级**：评估时用真渲染冒烟发现 12.0.0 的新布局管线对图里的非 ASCII 标签
  （中文必中）执行 `btoa(JSON.stringify(points))` 会抛 `InvalidCharacterError`，整图渲染失败；
  `btoa` 是 Latin1-only 的，happy-dom 与真浏览器行为一致，不是测试环境的假象。原因与「等上游修掉
  后还需显式钉回 `layout: "dagre"` + `look: "classic"`」一并写进了门面的注释。
- **忽略清单与 `.dockerignore` 对齐**：`prettier --check .` / `eslint .` 此前每次都要把
  `.pnpm-store` 整棵走一遍 —— 那是历史遗留的仓库内 pnpm store（1GB / 4.7 万个哈希名文件），
  而当前 pnpm 用的是全局 store，仓库里没有任何配置引用它，等同孤儿。

### 修复

- **`pnpm -r test` 全过却以退出码 1 收场**：`Vitest caught 10 unhandled errors`，全部是
  `Cannot read properties of null (reading 'insertBefore')`。根因是两个测试文件用
  `document.body.innerHTML = ""` 清扫，把 DOM 整个抽走而**挂上去的组件树还活着** —— 悬着的延时
  回调（tooltip 的 300ms、右键菜单的关闭定时器）随后落地，组件照常 patch，容器已经是 null；用例
  本身仍是绿的，错误以 unhandled rejection 的形式把整轮测试染红。改用
  `enableAutoUnmount(afterEach)` 由 @vue/test-utils 真正卸载组件树（先清 body 再卸载反而会在
  unmount 里抛 `nextSibling` null，这个坑实际踩过）。
- **token-contract 的一条既有红**：`--glass-*` 是效果旋钮，但契约测试的豁免集只登记了 `--gw-*`，
  于是「`tokens.css` 里每个非结构变量都必须在契约内」那条反向断言失败。
- **vue-tsc 3 报出的 4 处 TS6133 里有一处是真死代码**：composer 的 `attachEl` 全仓没有任何读取
  （拖放命中判定走 `elementFromPoint(...).closest(...)`），连同 3 个调用方的声明与模板 ref 一并
  删除；另一处 `useUniverHost` 的 `host` 只是检查器看不到字符串绑定，为迎合检查器去窄化 composable
  的契约不值得，改成更该有的设计——元素 ref 归组件自己所有、传进 composable。
- **适配 vitest 5**：对齐 `coverage-v8`、修 `vi.fn` / `localStorage` 的用法、按 AST 精确重映射后
  重校覆盖率门槛；另修 mock Shell 懒加载子组件在 Windows 下环境拆除后动态导入报错。

### 工程

- **eslint 开 `--cache`**：类型感知 lint 那约 46s 是 12 个包各建一套 TS program 的开销、不是读盘，
  缓存落在 `node_modules/.cache/eslint/`（刻意不用默认的仓库根 `.eslintcache`，省得再往
  `.gitignore` 加一条）。本机冷跑 46.46s → 热跑 2.09s；CI 是全新 checkout，照旧每次冷跑全量，
  门禁不打折。`lint:fix` 保持不缓存。
- **`.ui-shots` 移出版本库**：UI 渲染自测的截图此前被误提交进 git，与 `.playwright*` 同性质
  （本地验证留痕；PNG 不适合 git delta，每张新截图都永久撑大所有 clone）。4 张历史截图删除，
  目录补进 `.gitignore` / `.prettierignore` / eslint 三份忽略清单。
- **新增磁盘回收脚本 `scripts/disks-reclaim.mjs`**（`pnpm disks` / `pnpm disks:reclaim`）：
  cargo 增量编译目录按 mtime 剪枝、docker 悬空镜像与构建缓存、`pnpm store prune` 三块，**默认
  dry-run**，要真删必须显式 `--apply`（docker 的卷另需 `--volumes`——匿名卷里可能有别的项目的
  数据，docker 判断不了）。起因是 dev 产物能长到几十 GB（实测 `target/debug` 66GB，其中增量目录
  33GB）而 cargo / docker / pnpm 都不会自动回收自己的陈旧缓存。
- **`.husky/pre-push` 在跑 clippy / test 前关掉增量编译**（`CARGO_INCREMENTAL=0`）：clippy 与 test
  的指纹互不相同，各自会建一整套增量会话目录，而 cargo 从不回收旧的，一次推送就能造出几百个
  （实测 515 个目录里，09-24 一天就 284 个）。只在钩子里关、日常开发照旧开着 —— cargo 只给
  workspace 成员与 path 依赖开增量，所以关掉不会让 `deps/` 里那 29.3G 失效，代价只是几个本仓
  crate 在推送前编一次。

## [0.4.0] - 2026-09-28

### 新增

- **web 端新增登出入口**：侧栏底部的占位「用户」行换成真实账户行——显示身份、点击直达助手页，
  服务端态再给一个登出按钮（桌面态无此概念，不渲染）。登出走 `POST /api/logout` 且二次确认；
  无论请求成败（含 401 与网络异常）本端都会把登录门重新关上——「登出的语义是本端不再持有会话」，
  不把「服务器没收到」当成「还登着」。
- **服务端命令目录与逐命令能力发现**：`GET /api/commands` 在既有元数据上新增 `available` 字段
  （「本宿主禁用」与 `desktopOnly` 的「任何宿主都没有」刻意分开）；渲染端新增命令能力表 store
  首用即拉、会话内缓存。能力值三态：`true` 放行、`false` 明确禁用、`null` 未知——读路径
  fail-open（未知不禁），服务端写路径 fail-closed（未知不写），语义由调用方各取所需。
- **云端 Office 预览**：新增「第三方服务」设置，可配置多家云端 Office（WPS / 腾讯文档等）的文档
  预览：选中文件由**宿主**按声明式配方上传到厂商接口，取回可内嵌的文档地址后在预览区用 iframe
  打开 —— 能看本地解析不了的大文档，且厂商凭证只经环境变量注入宿主、不进渲染端。宿主把真实的
  可内嵌白名单（`frame-src` 放行的 origin）回给渲染端，渲染端在**上传前**先判地址是否可内嵌、
  **取回后再判一次**，不可内嵌时直接回落到本地预览并点明被拦的 origin，避免「白屏且控制台之外
  无提示」。桌面壳的 CSP 写死在打包配置里，所以自定义厂商只在服务端态生效（服务端 CSP 由
  `GREYWORK_FRAME_ORIGINS` 启动时拼），设置页对此如实标注。
- **定时任务可交由服务端主执行**：新增 `GREYWORK_AUTOMATION_HOST_PRIMARY=1`，置位后宿主成为定时
  任务的**主执行者** —— 到点即由本进程执行，不再需要一台一直开着的电脑。默认仍与桌面端一致
  （宿主只在渲染端缺席 2 分钟后兜底认领），升级不会让既有部署突然自己跑任务；两种角色共用同一套
  行级原子认领，双执行防护不变。注意无人值守的模型凭证取自服务端进程的环境变量，容器里需在
  compose 注入，否则任务会以「无可用模型配置」失败。
- **服务端可容器化部署（web 端）**：新增多阶段 `Dockerfile`（Node 构建 SPA + Rust 编译
  `greywork-server`，最小 `debian-slim` 运行时）、`docker-compose.yml`、`.env.example` 与部署文档
  （docs/packaging.md）。二进制内置 `healthcheck` 子命令供容器 HEALTHCHECK（镜像不带 curl / wget）；
  监听非环回地址却未开 `secure_cookie` 时启动告警——提示前置 TLS 反代，避免登录凭据明文过网。
  compose 默认禁提权（`no-new-privileges`）；需要 agent 沙盒的 fs / full 两档时叠加
  `docker-compose.sandbox.yml`（代价与实测能力矩阵写在文件里）。另有独立的 Docker CI 只做
  「镜像能不能构建、起来后探针与 UI 是否正常」的冒烟。
- **服务端补齐安全响应头**：headless 服务端对每个响应加 `Content-Security-Policy`（对齐桌面 Tauri
  CSP，另放行入站视频 / 语音缩略图的 `media-src blob:`）、`X-Frame-Options: DENY`、
  `Referrer-Policy: no-referrer`、`Permissions-Policy`（相机 / 麦克风 / 定位等一律拒绝，唯独不碰
  `clipboard-*`——界面靠 `navigator.clipboard` 做复制按钮），并在开启 `secure_cookie`（即「已在 TLS
  反代之后」的信号）时下发 `Strict-Transport-Security`（此前只有 `nosniff` 与 `no-store`）——
  自托管 Web 端不再缺 CSP 与防点击劫持。策略与真实托管产物的一致性由 e2e 把关：真服务端托管
  构建产物，走登录门并依次打开 markdown / HTML / PDF / xlsx 四类预览，断言零 CSP 违规。
- **服务端态断线重连自动对齐状态**：web 端事件走一条 `/api/events` WebSocket 且不重放；断线重连时宿主
  先发 `host://hello`，远程助手 store 据此重拉各通道状态与媒体能力矩阵（跳过首帧连接），修掉重连后
  通道在线状态陈旧的问题（桌面端走 Tauri IPC，不受影响）。
- **企业微信入站语音接入**：企业微信「API 模式 · 长连接」的语音消息只下发转写文本
  （`voice.content`，没有可下载的原始音频），此前被当作不支持类型丢弃 —— 现按转写文本转达，
  远程助手可直接应答语音内容。其余通道的语音是可下载音频、走既有媒体收发；企业微信是唯一
  以转写文本承载语音的通道，故不进媒体能力矩阵。
- **微信远程助手支持图片与文件收发**：手机发来的图片 / 文件由宿主下载并用 AES-128-ECB 解密后
  落进收件目录，渲染端取走落进会话附件库，可直接喂给本机模型或 ACP 后端；反向也能把桌面端
  选中的文件、以及本回合产出的交付物加密上传后发回手机（单文件上限 20MB）。远程回合会告知
  模型「对方不在本机」，因此被要求发文件时不再答「文件已在本机」——它用回复末尾的 sendfile
  围栏点名要发的路径即可；可发范围限工作区与用户已授权的目录。
- **远程助手文件传送铺开到全部 7 条通道**：图片 / 文件收发从仅微信扩展到 Telegram / Discord /
  飞书 / QQ / 企业微信 / 钉钉，按各协议真实能力落地并在界面上如实标注 —— 前四条与 QQ 双向收发
  （QQ 出站走 4 步分片上传），企业微信收图片 / 文件但只能发图片（被动回复没有文件出口），
  钉钉只能收图片（sessionWebhook 没有媒体通道）。入站媒体由宿主下载后落进各通道自己的收件
  目录（企业微信还要按 `aeskey` 做 AES-256-CBC 解密），渲染端取走即删、交会话附件库；出站走
  统一的 `channel_send_media`，授权面与 20MB 上限在宿主侧一处把关。各通道协议端点手写，
  未引入第三方 Rust SDK（微信仍用 `wechatbot`）。
- **远程连接归入专属工作区**：所有通道的新联系人会话统一进入「远程助手」工作区，默认使用 `~/.greyWork/remote`（可自定义）；退出登录或清除凭证后重连会自动新开会话，普通断线重连保留上下文。
- **对话附件新增通用文件类型**：附件不再只认图片与文本，PDF / 压缩包 / Office 文档等一律收下
  并落盘（浏览器态无文件系统仍不收）。模型侧不内联内容，只递一条 `[文件：名字（本地路径：…）]`
  引用 —— 本机 ACP agent 可按路径直接读，纯 LLM 至少知道文件存在。
- **Office 文件可编辑并保存**：xlsx / docx / pptx 预览从只读改为可编辑，改动经 Ctrl+S 或工具栏
  保存按钮写回来源（磁盘或 VFS），标签页脏点与关闭前确认统一兜住未保存改动。
  - xlsx：延用 Univer 表格编辑，保存时 Univer 快照经 `univerWorkbookToXlsx` 反向序列化回 xlsx；
    **含图表 / 图片的表拒绝保存**（读入时图元已被剥离、exceljs 写入器也不写回，存下去会静默丢失），
    提示改用「用系统应用打开」。
  - docx / pptx：正文文本 run 就地可编辑，保存只对原 zip 里命中的 `w:t` / `a:t` 做文本补丁、
    其余字节原样保留（不改结构 / 样式 / 母版 / 媒体）；仅支持改文本，不支持增删段落或改版式。
- **文本 / 代码预览可就地编辑并保存**：`code` 与 `raw` 两类预览不再只读 —— CodeMirror 去掉
  `readOnly`、装上历史与键位表，改动经 Ctrl+S 或工具栏保存按钮写回磁盘 / VFS。两条前提由宿主
  探测决定：判为二进制的给占位（不去读内容），非 UTF-8 的保持只读并说明原因。
  - **编码与行尾保真**：读盘时 BOM 已被剥掉、CodeMirror 的 doc 一律用 `\n`，所以保存前按探测
    结果补回 BOM 与 `\r\n` —— 否则在 Windows 工作区里改一行会变成整文件行尾变更。
- **图片预览加缩放 / 平移 / 旋转**：工具栏加放大 / 缩小 / 适应 / 1:1 / 左转 / 右转，滚轮以指针
  为不动点缩放，放大后可拖拽平移；换图（revision 变化）时视图归位。变换全走 CSS transform，
  不重采样，所以放大是模糊的（换取不动 `<img>` 的布局盒与 `src`）。
- **PDF 预览加跳页与缩放**：工具栏加页码输入 / 上一页 / 下一页与缩放档位（1 倍 = 适应宽度），
  跳页时先补渲染到目标页。缩放落在渲染阶段而不是套 CSS transform —— 只有 canvas 的 CSS 尺寸
  跟着变，滚动区高度才是真实高度。
- **错误态与二进制占位给出「用系统应用打开」出口**：文本、图片、PDF、文档四个 viewer 的失败态
  统一挂一个兜底按钮（仅当 tab 有磁盘孪生路径时出现），大文件超限不再只是干瞪一行报错。
- **文件树支持新建 / 重命名 / 删除 / 复制 / 剪切粘贴**：宿主补了 5 个命令
  （`fs_create_file` / `fs_create_dir` / `fs_rename_path` / `fs_copy_path` / `fs_delete_path`），
  右键菜单按目标给「新建文件 / 新建文件夹 / 重命名 / 复制 / 剪切 / 粘贴 / 删除」。
  - 重命名**就地编辑**（整行换成输入框：`<input>` 不能嵌在 `<button>` 里，所以重命名期间
    该行整体让位，`data-ctx` 上移到行外层，改名时右键仍命中同一行）；新建走弹窗，删除走确认框。
  - 操作后只**重列受影响的目录**，仍然存在的节点对象原样接回去 —— 不能图省事调 `refresh()`，
    它会清空展开态，把用户刚整理好的树整棵折回去。
  - 已打开的预览 tab 会跟着改路径（改名 / 移动按前缀搬），删除则关掉受影响的 tab，
    否则编辑器下次保存会写回一个不存在的旧路径。
  - 边界：只作用于**授权根内**（单独授权的散文件不参与，避免「能删不能改名」的割裂）；
    `from` 一律取**条目自身**而不是符号链接目标（删软链不该删掉目标文件）；
    复制目录时跳过目录内的符号链接（不把根外内容搬进来）；跨分区移动**降级为「复制 + 删除」**
    （顺序是先复制成功再删源，中途失败最多留个多余副本，不会出现「源已删、目标残缺」；
    条目内含符号链接时拒绝降级，否则那些链接会被连同源一起抹掉）；目标已存在一律拒绝
    （Unix 的 `rename` 会静默覆盖）。
- **变更面板支持逐文件暂存与选择性提交**：列表拆成「已暂存 / 未暂存」两区（同一文件两侧都有
  改动时两个分区各出现一次），每行带暂存 / 取消暂存按钮，头部有全部暂存 / 全部取消，
  提交框主按钮**只提交已暂存**，另留一个「全部变更」保留旧的 `add -A` 行为。
  - 宿主侧 `git_changes` 改为**分侧上报**（`index` / `worktree` 各自的状态与行数，不再把两侧相加），
    `git_diff` 加 `staged` 参数并按侧取 diff（不再把两段拼在一起），新增 `git_stage` / `git_unstage`。
  - 取消暂存处理两个坑：**没有提交的仓库**没有 HEAD 可 reset，回落 `git rm --cached`；
    **重命名要成对处理**（新路径 + 旧路径一起 reset，否则索引里留一条删不掉的幽灵变更）。
  - 顺带修 `--numstat` 对重命名的解析：git 的花括号压缩形态（`dir/{old => new}.txt`）
    会被按 `=>` 切错，现在取到的是正确的新路径。
  - 面板文案全部转 i18n（此前整块是硬编码中文）。
- **变更面板新增「历史」页**：只读的提交列表（短 hash、主题、作者、时间、引用装饰），
  点一条就地展开该次提交的 diff；取满一页时给「加载更早的提交」按 `skip` 翻页。
  - 宿主新增 `git_log` / `git_show`：log 用 US/RS 控制字符当字段 / 记录分隔符（主题里含
    分隔符也不会错位），limit 默认 50、上限 200；show 用 `--format=` 压掉提交头，只回 diff 正文。
  - 没有提交的仓库返回空列表而不是报错；历史**惰性加载**（第一次切到该页才拉），
    提交 / 暂存后若历史已打开会自动重拉。
  - diff 的行级渲染抽成 `GitDiffBody.vue`，与变更页共用（两处各写一遍迟早会在行数上限
    与标记符上走岔）。
- **文件树支持键盘导航与拖拽移动**：焦点在某一行上时，方向键在行间移动焦点、右键展开 /
  进入子项、左键收起 / 回到父行、Home / End 跳首尾、F2 就地改名、Delete 走确认后删除、
  Ctrl+C / X / V 走应用内剪贴板（Enter / Space 不接管，交给 button 原生 click）。
  拖拽可把条目移到目录行（拖到文件行 = 移到它所在的目录）或空白区（= 移到根目录），
  拖进自己的子树、落到当前所在目录都会被拒绝，拖拽期间落点行高亮。

### 变更

- **服务端态的界面开始说实话**：更新检查、系统信息的门从「是不是 Tauri」换成「宿主命令可不可用」，
  浏览器预览态专属的早退不再误伤服务端；关于卡显示运行形态与服务端版本；沙盒与权限档位卡改按
  「钉住」判定——服务端把这两样钉在启动配置里时按钮禁用并说明「以服务端为准」，未钉住时照常可改
  （临时只读开关与档位按钮一并禁）。`sys_info` 如实回传钉住事实与宿主版本，桌面壳传自身状态，
  服务端取自启动配置、与沙盒覆盖逻辑同源。
- **agent 目录在服务端态只读**：`db_agents_sync` 被服务端禁用时，设置页与对话底栏的写入面都收起来
  （新增 / 编辑 / 启停不给点），并就地说明「改动只落在浏览器本地、会与服务端数据库悄悄分叉」；
  对话底栏选择未启用的后端也不再代用户顺手启用，让「尚未启用」错误就地可见。判据与写路径门同源
  （命令能力表），未来服务端放开该命令时前端零改动自动恢复可写；图标覆盖层不走这条命令，保持可改。
- **预览查看器与右侧面板外壳的文案接入 i18n**：DiffViewer / DocViewer / HtmlViewer /
  LegacyOfficeViewer / MarkdownViewer / SheetViewer / SlideViewer / PdfViewer 的加载、
  读取失败、解析失败、空态与工具条摘要，以及 PreviewSider 的区段标签、工具栏 / 标签的
  aria-label 与空态文案此前都是硬编码中文，现全部走 locales（en 同步补齐）。
  带变量的整句（「共 N 页」「仅显示前 N 行，共 M 行」）做成单键 + 参数，不把半句话拼在模板里。
- **微信通道的协议实现改为官方 Rust SDK（`wechatbot`）**：扫码登录（含配对码 / IDC 重定向 /
  已绑定复用）、长轮询收信、文本与媒体收发、CDN 上传下载、AES-128-ECB 加解密此前都是宿主
  手抄协议，现整条交给该 SDK；宿主只保留它管不到的那层 —— 状态机、凭证落盘（0600）、入站
  媒体落进收件目录等渲染端取走、Tauri 命令与事件、发送者策略。手写协议层连同 `aes` /
  `ecb` / `md-5` 三个依赖一并删除，换来的是：媒体上传按协议用 `upload_param` 拼地址、
  上传失败自动重试、超长文本自动分段、会话过期自动重登。
  随之的边界（SDK 不暴露 / 不提供，如实记下）：
  - 扫码界面不再有「已扫码待确认」中间态（SDK 只在拿到二维码时回调），
    `wechat_login_poll` 的产出只剩 wait / confirmed / expired；
  - 「正在输入」只能发不能撤（SDK 固定 status=1），取消在宿主侧是 no-op，指示器由微信自行超时；
  - 配对码登录要用户在手机上读码后填回本机，界面没有这个输入面 —— 遇到时记一行日志并让本次扫码失败；
  - 入站消息不再带 `messageId`（SDK 的线格式里没有该字段，渲染端本来也没读它）；
  - 入站媒体由 SDK 一次性收进内存，20MB 上限只能在落盘前按实际字节数拒绝；
  - 会话过期后的重登由 SDK 内部发起，那条路的二维码没有界面承载，宿主把这件事报成
    `paused` + 「登录态已过期，请重新扫码」。
  - 入站媒体只从固定 CDN 基址下载、出站只朝固定基址上传，服务端下发的任意 URL 不再参与
    取字节（SSRF 面因此消失）；登录下发的 `baseurl` 仍按「https + `qq.com` 域」校验，
    不合规即删掉刚落的凭证并丢弃 SDK 实例。

### 修复

- **HTTPS 部署下登出清不掉会话 cookie**：带 `Secure` 属性的 cookie 按 RFC 6265bis 只能被同样带
  `Secure` 的 `Set-Cookie` 覆盖，而清理用的 `Set-Cookie` 固定不带——TLS 反代之后登出后旧 cookie
  原样留在浏览器里。现与签发共用同一份 `secure_cookie` 配置，清理属性与签发必然一致。
- **opencode 2.0 下宿主权限裁决全线失效**：opencode 2.0 重命名了权限配置（`permission` 对象 +
  `bash` → `permissions` 数组 + `shell`），注入的 v1 形状被静默忽略、默认策略全 allow——agent
  对工具直接执行、从不发 `session/request_permission`，宿主的只读 / 工作区档位就没有裁决入口。
  预设与链路测试改为同时注入 v1 / v2 两种形状（两版本各读各的键互不冲突）。
- **git 查询不再可能永久挂起**：宿主跑 git 用的是 `Command::output()`，既没有超时窗口
  （巨型仓库 / 冷缓存 / 网络盘上的 `status`、`diff` 长时间不出结果时，渲染端会一直转圈），
  也会在管道写满而无人读时死锁。现在改成 spawn + 读线程抽干管道 + 主线程轮询退出状态：
  30 秒未退则整组杀进程并报错，让界面能恢复。
- **微信出站不再把「服务端拒绝」当成发送成功**：业务错误是随 HTTP 200 放在**响应体**里的
  （`ret` / `errcode` 非 0），只看 HTTP 状态会把被丢掉的消息当成功 —— 手机端收不到、桌面端
  却看得见回复。这条判定现由 SDK 统一做（非 0 业务码一律报错），宿主另给每条入站（发送者 /
  条目类型 / token 长度）与每条出站（「已回复」或失败原因）各记一行日志，便于定位
  「第一次能回、后面回不了」这类问题。
- **微信「第一条能回、后面回不了」**：微信的 `context_token` 按条颁发，复用旧 token 会被
  服务端静默丢弃；而自动回复原先在发信那一刻才去读 `peer.contextToken` —— 那永远是最新一条
  的值。第一条还没回完、第二条就到时，第一条的回复会占用第二条的 token，轮到第二条就成了复用。
  现在宿主按 `context_token` 记住每条入站消息，回信（文本与媒体）都走 SDK 的
  `reply` / `reply_media`，凭据与被回复的那条严格对应。
- **`fs_write_binary` 的上限按字节数判定**：此前拿 base64 编码串的长度去比 20MB，而 base64 会
  把载荷撑大约 4/3，导致 20MB 原始文件编码后约 27MB 被误拒，有效上限只有约 15MB。
- 微信入站过滤不再依赖协议里并不可靠的 `message_type`，改判 `item_list` 里是否含可识别的条目 ——
  否则纯媒体消息可能被整条丢弃。
- **切区段 / 切标签 / 关窗不再静默丢掉未保存的编辑**：此前只有「关标签」有确认，而区段切换与
  切标签都会卸载编辑器并注销它的保存器，关窗更是连问都不问 —— 在 xlsx / docx / pptx / 文本里
  改过的内容会无声消失。现在这几条离开路径共用一个策略：**先自动保存，全部成功才继续**，
  写不进去才弹确认（放弃并继续 / 取消），并在保存成功后给一条回执（自动写盘是用户没显式要求
  的动作，界面必须能区分「悄悄存了」与「悄悄没了」）。
  - 关窗走渲染端的 `onCloseRequested`（可就地拦下，无「标志还没推给宿主」的竞态）；托盘
    「退出应用」与 Cmd+Q 走的是 `app.exit`，绕过该事件，改由宿主在 `RunEvent::ExitRequested`
    里用渲染端同步过来的「有无未保存改动」标志拦一次。
  - 「关闭到托盘」为真时点 X 只是隐藏窗口，不丢数据也不弹窗，该分支优先。
- **未知扩展名的二进制文件不再被当文本读成满屏乱码**：`decode_text_bytes` 对非法字节只做
  U+FFFD 替换、从不报错，于是 `.zip` / `.exe` / `.woff` 打开就是一屏占位符，看着像文件坏了。
  宿主新增 `fs_probe_file`（只读前 8KB）判定「像不像二进制」「是不是 UTF-8」「BOM 与行尾」，
  预览据此改给占位；UTF-16 的「字符 + 0x00」交替形态被显式放行，不会误判成二进制。
- **窄屏自动折叠右栏不再丢未保存的改动**：模板里 `PreviewSider` 是 `v-if="preview.available"`，
  窗口变窄就整个卸载 —— 而卸载会注销预览编辑器的 saver，未保存的改动随之消失（与上一轮修的
  区段 / 标签切换是同一类问题，但那条路径当时漏了）。现在「从桌面变窄」先走一遍守卫：
  面板还挂着的状态下自动保存，全部成功才真的收起来；写不进去会挂起确认弹层。
  用户在窄屏选了「取消」之后不再反复追问，直到视口回到桌面重新武装。
- **切走 PDF 不再抛错，也不再漏 worker**：`PDFDocumentProxy.destroy()` 在 pdfjs v6 已被移除
  （只剩 `cleanup()`），预览关闭 / 切标签时那次调用于是抛 `destroy is not a function`，
  worker 一直没被释放 —— 每开一次 PDF 漏一个。现在改为持有加载任务并调它的 `destroy()`。
- **自托管 Web 端的 CSP 不再被自家脚本撞出违规**：`index.html` 里那段首帧主题脚本是内联的，
  在桌面壳与自托管服务端都不含 `'unsafe-inline'` 的策略下会被 `script-src` 拦掉（浅色用户
  会先闪一帧深色），已抽成同源外链 `boot.js`；ACP SDK 依赖的 zod v4 会在构造 schema 时探测
  `new Function` 以决定是否 JIT 编译校验器，这条探测同样会报 `script-src` 违规，现显式关掉
  JIT（校验行为不变）。两处都是「功能上会降级、但控制台与 CSP 报表里始终挂着假警报」的形态。

## [0.3.0] - 2026-09-21

### 新增

- **系统托盘**：托盘菜单可显示/隐藏主窗口、新建对话、打开设置、退出应用；Windows / macOS 上
  左键单击直接切换窗口显隐（Linux 的 `TrayIconEvent::Click` 不派发，走菜单项）。
- **关闭行为可选**（设置 · 系统）：默认「关闭到托盘」（点关闭只隐藏窗口，从托盘「退出应用」
  才真正退出），也可改为「关闭即退出」。窗口首次藏进托盘时发一条系统通知，避免「点关闭后
  应用像是消失了」。
- **全局右键菜单**：标题栏、侧栏导航、会话历史行、文件树、预览标签、预览空态、活动带标签、
  聊天消息各有贴合上下文的条目；输入框补上剪切 / 复制 / 粘贴 / 全选（自绘菜单会拦掉原生
  菜单，不补就没有编辑动作）。

### 变更

- 托盘菜单文案随界面语言切换：宿主不持有语言，文案由渲染端在启动水合与每次切语言时推送。
- 托盘不可用时（Linux 缺 AppIndicator 宿主等）「关闭到托盘」自动回落为「关闭即退出」，
  设置页也改为只给说明、不给无效档位 —— 否则窗口藏起来后没有任何入口能恢复。

### 修复

- **表单控件兜底 reset 与全局焦点环收进 `@layer base`**：此前它们是无层样式，会压过所有
  工具类（无层永远胜出，与特异度无关）。后果是约 20 处声明了 `.border` / `.bg-*` 的输入框
  实际渲染成无边框透明块、`.outline-none` 失效导致点一下冒直角蓝框、`.font-mono` 被
  `font-family: inherit` 压掉、`disabled:cursor-not-allowed` 被 `button { cursor: pointer }` 压掉。
  随之把三个输入框（对话 / 新建对话 / 远程会话）的焦点反馈移到外层卡片的 `focus-within`，
  文字区补一块可见的圆角底面 —— 内层不再自画描边后，得让「输入框」这个本体看得出来。
- 文件操作失败提示（用系统应用打开 / 在文件夹中显示）此前在文件树、预览侧栏、老格式
  Office 查看器里各硬编码一份中文，收口到 `fileOp.*` 并补齐中英文。
- macOS 上窗口隐藏到托盘后点 Dock 图标无法恢复：补 `RunEvent::Reopen` 处理。

## [0.2.0] - 2026-09-21

### 新增

- 预览支持**数据分析**：CSV 与 xlsx 的预览新增「表格 / 分析」模式切换，提供列统计摘要、
  图表（柱状 / 折线 / 饼图，ECharts 懒加载）、分组聚合与筛选排序。统计 / 图表 / 分组基于
  **全部已解析行**（含筛选后的行），数据网格沿用 500 行渲染上限 —— 看得少不等于算得少。
- 预览支持老格式 `.xls` / `.xlt`：由宿主用 calamine 按**内容**嗅探解析（扩展名被改错的
  OOXML 也能正确打开），不再只是「不支持预览」的占位提示。
- 远程助手 · QQ 通道支持「扫码创建机器人」：手机 QQ 扫码确认后，宿主直接把 AppID 与 AppSecret
  写入本机（0600），不必再去 QQ 开放平台抄密钥；手填凭证入口保留作兜底。
- 插件作者文档 `docs/plugin-authoring.md`、市场发布说明 `plugin-market/README.md`，以及可直接
  复制的插件包模板 `plugin-market/templates/`。
- `@greywork/core` 新增 `basename` / `extname` 两个路径工具：`\` 与 `/` 都认，`basename` 先剥
  尾部分隔符再取末段（与同文件的 `normalizePath` 同语义，故 `"reports/"` → `"reports"`），
  `extname` 不含点、不改大小写。
- 标题栏加 GitHub 入口与「检查更新」：GitHub 图标点开本项目仓库；检查更新对比当前版本与
  最新 Release 并展示新版发布说明，点「前往下载」用系统浏览器打开发布页手动安装。应用不
  内置原地升级（不做 minisign 签名、不产 `latest.json`），全平台走同一套手动下载流程。

### 变更

- 渲染端 7 份手写的 `basename` 副本收口到 `@greywork/core`。`lib/viewer.ts` 与 `lib/attachments.ts`
  保留原导出名转发，`stores/preview.ts`、`SheetViewer.vue`、`attachment-library.ts` 等调用方零改动。
- 扩展名一律从**路径末段**取。此前是对整条路径 `split(".").pop()`，目录名带点时会拿到
  `"v1.2/report"` → `"2/report"` 这类垃圾串，只是靠「命不中就回落 raw / octet-stream」掩盖着；
  现在 `kindOfPath`、`codeLanguageOfPath`、图片预览的 MIME 推断都只在末段上找点。
- 打包元数据补齐：`bundle.category`（deb 的 `.desktop` 从 `Categories=` 空值变为
  `Categories=Development;`，应用菜单里终于能归类）、`shortDescription` / `longDescription`
  （deb 的 `Description` 后面不再跟一行 `(none)`）、以及 `publisher` / `homepage` /
  `copyright` / `license`。各字段究竟落到哪个平台、哪些其实不落地，记在 `docs/packaging.md`。
- Windows 安装包语言设为 `["SimpChinese", "English"]`（Tauri 默认只有英文）。按系统语言自动选，
  zh-CN 命中中文、其余回落英文；不弹语言选择页。
- CI 新增 macOS job（`cargo clippy --locked` + `cargo test --locked` + vitest）。此前
  `#[cfg(target_os = "macos")]` 的用例（APFS 大小写折叠、路径比较）**只被编译、从未执行**：
  desktop 矩阵的 macOS 行只产包不跑测试。
- 插件能力授权改为**按插件粒度**：给 A 授权 `net.fetch` 不再顺带放行 B，插件中心按插件分别授权/
  撤销。旧版全局授权存档（v1）首次启动时自动迁移为按插件授权并写回新存档。
- 界面提示统一走 `Hint` 组件：剩余的原生 `title` 全部迁完，只有 `aria-label` 的纯图标按钮
  （定时任务的编辑 / 启停 / 删除、协作面板的移除成员、插件市场的刷新 / 注册表设置、通知卡的关闭）
  补上悬停提示。提示弹层加了 320px 宽度上限，长文案（完整路径、报错原文）改为按词换行，
  不再被拉成一条超出屏幕的窄条；键盘聚焦也能出提示。
- 引导页 / 对话页的输入卡文案、团队页「编排运行」段、插件市场「能力审计」段的硬编码中文收进 i18n。

### 修复

- deb 包补齐 Debian Policy 要求的三处，同时消除 lintian 对应的 E 级告警：`Section: devel`
  （`bundle.category` 并不填这个字段，它是 `bundle.linux.deb.section`）、`libc6` 依赖
  （Policy 8.6；`deb.depends` 是**追加**到自动算出的 `libwebkit2gtk-4.1-0, libgtk-3-0` 之后，
  不是替换），以及 `/usr/share/doc/grey-work/copyright`（Policy 12.5）。注意
  `bundle.licenseFile` 只被 NSIS 打包器读取，对 deb 无任何作用。
- 停用/卸载插件时回收其桌面悬浮窗（此前窗口会残留并继续渲染已停用的包）。
- 官方插件市场的强制签名校验改为 URL 归一化比较，`.../registry.json?x=1` 之类的变体不再被降级为
  「第三方免签」。
- 宿主 `plugin_window_open` 增加 `window.floating` 声明校验，与安装期校验、前端授权门禁三处一致。
- 卸载插件时清空其能力授权，避免重装同 id 的其它包继承旧授权。
- 补强插件包校验：mode 标题/heading/eyebrow 增加长度上界；`window` 声明必须同时声明
  `window.floating`。
- 清理插件系统死代码（未使用的窗口事件通道、渲染循环错误占位、旧版单计数器页面分支与
  `RenderFrameInput` 类型）。

## [0.1.1] - 2026-09-19

### 修复

- 修复只在 Windows CI 暴露的 6 个单测失败（均为测试对平台的隐性假设，非生产逻辑回归）：
  `process_guard` 的 `%` 断言按平台分叉（Windows 上 `npx` 经 `cmd /C` 中转、`%` 被拒为正确行为）；
  `sandbox` 的 `--ro-bind /usr` 断言限定 Linux；`acp_host` 探测按 PATHEXT 补可执行扩展名、扫描路径分隔符归一；
  `git` 含引号文件名用例限定类 Unix（`"` 在 Windows 文件名非法）；`http` 测试内 server 排空请求 + 优雅关闭，
  消除 Windows 上的 RST(10053)。

## [0.1.0] - 2026-09-17

首个公开版本：Tauri 2 桌面外壳 + Rust 宿主 + Vue 3 渲染层，三平台安装包（deb / NSIS / dmg）。

### 新增

**Agent 运行时**

- 接入 ACP（Agent Client Protocol）外部智能体：内置主流 agent 预设与本机安装探测，会话按对话隔离，
  可向 agent 声明 MCP 服务器。
- 会话配置项（模型 / 思考强度 / 会话模式）由后端探测得出，支持逐项覆盖；团队成员可各持一套配置。
- 本机模型管线：OpenAI 兼容流式供应商，自定义请求头支持 `{{ENV}}` 占位，可调思考强度。
- 权限模型三档（只读 / 工作区 / 完全访问）：宿主拦截越界路径与只读档下的写与执行；「始终允许」
  按工具类别在单次会话内记忆；每次裁决在消息流里留一条只读权限留痕，说明批了什么、谁批的、为什么没问。

**工作区**

- 授权工作区根目录：文件、Git、进程操作全部限定在解析出的根目录内，另配工作区 checkpoint。
- 真实 Git 面板：状态 / diff / 提交，一律经宿主 CLI，边界同上。
- 文件预览：文本（CodeMirror 6 多语言高亮）、Markdown、CSV、图片、PDF（带文本层，可划词复制并送进对话）、
  Office 文档（Univer 渲染 xlsx / docx / pptx）。
- 产物查看器支持多 tab；预览面板支持标签拖拽排序、中键关闭、滚动位置保持与异步骨架屏。
- 网页抓取 `web_fetch`：宿主侧安全抓取 + 前端正文提取，右栏预览可直接「发送到对话」。
- 选区注入：划词与表格选区都能带上下文送进对话。

**可扩展性**

- 基于 Cordis 微内核的插件运行时与声明式插件包（只含受限 JSON，不执行远端 JavaScript），能力需显式授权。
- 插件悬浮窗：透明底、无装饰、置顶、不占任务栏的宠物形态窗口，由声明了 render loop 的插件开启。
- 活动面板汇总会话中产生的产物。
- 市场收在一处：官方插件注册表（带签名 —— GitHub 账号失陷也无法投毒目录）、MCP Registry
  （npm / pypi 包一键登记）与 skills.sh 等技能源。
- Agent 技能放在 `.agents/skills/`，由 `skills-lock.json` 记录哈希锁定。

**对话之外**

- 定时任务：cron 或一次性触发；AI 可在回复里用 `schedule` 围栏提议任务，确认后才真正创建。
- 远程助手七条通道：微信（ClawBot / iLink）、钉钉、飞书、Telegram、QQ、Discord、企业微信 ——
  手机上也能使唤本机助手，凭证只存本机应用数据目录（`0600`），不进设置快照。
- 团队协作会话：多个成员跑同一任务。
- 多模态附件、斜杠命令与通知系统。
- 中英双语界面（zh-CN / en-US）；界面跑在浏览器里时宿主能力自动降级为只读提示。
- 壳层布局模式与左栏偏好持久化，`Ctrl+1~4` 一键切换。

### 修复

- ACP 会话串上下文：新建对话不再接着上一轮的上下文；同时修复 npx 型 agent 冷启动握手超时与超时进程回收。
- Markdown 代码块复制在 WKWebView / WebKitGTK 上静默失效 —— 补 ESLint 门禁挡住整类问题。
- 带图纸的 xlsx 预览失败 —— exceljs 补丁纳入版本控制。
- 修掉 ui-region 用例漏卸载导致的渲染循环定时器泄漏。

### 性能

- 磁盘二进制读取改走 `tauri::ipc::Response`，去掉 base64 的 33% 膨胀。
- pdf.js worker 换预压缩版，安装包 -1 MB。
- 路由视图懒加载 + 文档写入器延迟加载，启动解析量 -80%。
- 会话历史大列表切虚拟窗口；会话持久化弃用 deep watch，文件树改为线性构造。
- 启动打点基线：插件清单与挂载并发，不占关键路径。

### 工程

- 三平台打包矩阵（deb / nsis / dmg）与 `.github/workflows/ci.yml` 的 Rust 侧 fmt → clippy → test 门禁。
- 打 `v*` 标签触发发布工作流，产出三平台安装包并开一个 draft Release。
- Vitest 覆盖率纳入门禁；桌面端 renderer 全链路冒烟 e2e。
- 修掉一批只在 CI 或非 Linux 平台暴露的问题：依赖跑测机器全局 git 身份、glob 模式用原生分隔符导致
  Windows 构建失败、macOS 缺 `macos-private-api` 编译不过、构建脚本里 POSIX 风格的环境变量前缀。

**安装包**：Linux 用 `.deb`（`sudo dpkg -i` 或 `apt install ./`），Windows 用 NSIS 安装器，macOS 用 `.dmg`。

[0.5.0]: https://github.com/jean3690/GreyWork/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/jean3690/GreyWork/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/jean3690/GreyWork/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/jean3690/GreyWork/compare/v0.1.1...v0.2.0
[0.1.1]: https://github.com/jean3690/GreyWork/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/jean3690/GreyWork/releases/tag/v0.1.0
