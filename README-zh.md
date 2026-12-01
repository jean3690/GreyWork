# GreyWork

[English](README.md) | **简体中文**

[![CI](https://github.com/jean3690/GreyWork/actions/workflows/ci.yml/badge.svg)](https://github.com/jean3690/GreyWork/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![Electron](https://img.shields.io/badge/Electron-45-47848F)
![Vue 3](https://img.shields.io/badge/Vue-3-42B883)

面向开发者的桌面优先 AI Agent 工作台 —— 用代码、图表与多智能体协作来思考。

GreyWork 把外部编码智能体（走 **Agent Client Protocol**）与本机 OpenAI 兼容模型收进同一个工作台：
带工具时间线与权限门禁的对话、受授权的工作区与文件预览 / Git、插件 · MCP · 技能市场、自动化任务，
以及七条消息通道 —— 在手机上也能使唤本机助手。

## 功能

**Agent 运行时**

- ACP（Agent Client Protocol）后端：接入外部智能体、管理会话、向 agent 声明 MCP 服务器；
  会话配置项（模型 / 思考强度 / 会话模式）由后端探测得出，也能逐项覆盖。
- 本机模型管线：OpenAI 兼容的第三方供应商，支持自定义网关路径、请求头、JSON 参数与流式开关；
  原生 Agent Loop 可自主调用工具，接入与权限说明见 [docs/agent-loop.md](docs/agent-loop.md)。
- 权限模型：三档（只读 / 工作区 / 完全访问），宿主拦截越界路径与只读档下的写 / 执行操作；
  「始终允许」按工具类别在单次会话内记忆；每次裁决都在消息流里留一条只读**权限留痕**，
  说明批了什么、谁批的、为什么没问。
- **开箱可用**：安装包内置一套运行时（Windows 上是 MinGit，另有 `opencode` / `rg` / `fd` / `jq`），
  由宿主前置进 PATH，从没配过开发机的电脑也能直接起 agent。这类后端在设置页标「内置」，
  自身的交互式登录（`opencode auth login`）从设置行一键送进真 PTY。
- **按需下载**：不随安装包分发的后端（如 CodeBuddy）在设置页标「可安装」，点一下把固定版本
  装进 `~/.greyWork/agents`（需本机 Node 22+ / npm 与联网），之后由宿主前置进 PATH 即可启用；
  装完会出现「登录」按钮，把 agent 送进内置终端，在其中用 `/login` 完成认证。

**工作区**

- 授权工作区根目录：文件、Git、进程操作全部限定在解析出的根目录内。
- 文件预览覆盖文本（CodeMirror 6，多语言高亮）、Markdown、CSV、图片、PDF 与 Office 文档；
  预览面板支持标签拖拽排序、中键关闭与异步骨架屏。
- Git 经宿主 CLI 提供，严格限制在工作区内。

**可扩展性**

- 插件运行时基于 Cordis 微内核，能力**按插件**显式授权；声明式插件包只含受限 JSON，不执行远端 JavaScript。
- 插件作者指南见 [docs/plugin-authoring.md](docs/plugin-authoring.md)，参考实现（worker 代码）在
  `packages/workbench/tests/unit/plugins/fixtures/`。
- 远端插件市场已下线（无注册表地址、无在线安装）；插件随应用内置，或由宿主数据目录里已有的包加载。
  MCP Registry 与 skills.sh 两个安装源仍保留。
- Agent 技能装在 `.agents/skills/`，由 ACP agent 在下次会话原生读取。

**对话之外**

- 自动化任务：cron 或一次性触发；AI 还能在回复里用 `schedule` 围栏提议任务，确认后才真正创建。
- 远程助手：微信（ClawBot / iLink）、钉钉、飞书、Telegram、QQ、Discord、企业微信；
  凭证只存在本机应用数据目录（0600），不进设置快照。
- 团队协作会话：多个成员跑同一任务，各自可配 ACP 会话配置。
- 活动面板汇总会话中产生的产物。

**平台**

- Electron 桌面外壳（Linux / macOS / Windows）+ headless Node 宿主（`apps/host-node`）+ Vue 3 渲染层。
- **一个后端、多个前端**：除桌面端 SPA 外，`apps/web` 是浏览器前端，通过 `FrontSpec` 契约声明
  更窄的特性集（不装托盘、不注册通道监听）；两端消费同一份 `@greywork/workbench` 源码与同一套服务端 API。
- **独立的 Java 控制面**（`back/grey`）：账号与设备、通道绑定、模型网关、对象存储、自动化；
  自带运维台（`apps/admin`，Vue 3 + Element Plus），账号密码登录，所有运维动作留审计。
- 中英双语界面（zh-CN / en-US）；界面跑在浏览器里时，宿主能力自动降级为只读提示。

## 技术栈

| 层次   | 选型                                                                                          |
| ------ | --------------------------------------------------------------------------------------------- |
| 桌面端 | Electron 壳 + headless Node 宿主（`apps/host-node` sidecar；`node:sqlite`、`ws`、`node-pty`） |
| 界面   | Vue 3、Vite、Pinia、vue-router、vue-i18n、Tailwind、shadcn-vue（reka-ui）                     |
| 编辑   | CodeMirror 6、Univer（表格 / 文档）                                                           |
| 插件   | Cordis 微内核                                                                                 |
| 控制面 | Spring Boot 4、MyBatis-Plus、MySQL、Redis、Flyway；运维台 Vue 3 + Vite + Element Plus         |
| 工程   | pnpm workspace、TypeScript、Vitest（node + dom 两个 project）、ESLint、Prettier               |

## 目录结构

```
greyWork/
├── apps/
│   ├── desktop/              # 桌面端渲染层 SPA（Vite + Vue；Electron 壳与服务端静态托管共用）
│   ├── web/                  # 浏览器前端（同一份 workbench，更窄的 FrontSpec）
│   ├── electron/             # Electron 壳：主进程 + preload + sidecar 编排
│   ├── host-node/            # headless Node 宿主（sidecar）：命令面 / WS 事件 / 静态托管
│   └── admin/                # 控制面运维台 SPA（Vue 3 + Element Plus；独立于 workbench）
├── back/
│   └── grey/                 # Java 控制面：认证 / 通道 / 模型网关 / 存储 / 自动化 / 运维台后端
├── packages/
│   ├── core/                 # 共享类型与数学工具（零依赖）
│   ├── editor/               # 文件系统、Git、CodeMirror 抽象
│   ├── agents/               # Agent 领域逻辑（角色、事件、编排）
│   ├── llm/                  # LLM 供应商客户端（OpenAI 兼容流 → IPC；含本机 agent 回合）
│   ├── acp/                  # Agent Client Protocol 客户端（宿主命令 + WebSocket）
│   ├── shell/                # 供应商注册表与传输数据面
│   ├── host-ipc/             # 宿主命令桥（invoke / 剪贴板 / 窗口门面）
│   ├── plugin-types/         # 面向作者的插件类型（manifest / worker / render）
│   ├── plugins/              # 技能源适配器与插件类型
│   ├── cowork/               # 协作工作区引擎
│   ├── vite-config/          # 共享 Vite 配置工厂（base / 资源 / dev 代理）
│   └── workbench/            # 统一 UI 包（外壳、视图、插件运行时）
└── .agents/skills/           # 已安装的 agent 技能（由 ACP agent 原生读取）
```

依赖方向由 ESLint 强制：叶子包只依赖 `@greywork/core`（或零依赖），`workbench` 负责组合，
且 `packages/` 一律不得反向依赖 `apps/`。

完整依赖图与宿主模块划分见 [docs/architecture.md](docs/architecture.md)；全部文档入口见
[docs/README.md](docs/README.md)。

## 快速开始

```bash
# 前置
#   Node >= 22.22.1，pnpm >= 9（建议 corepack）

git clone https://github.com/jean3690/GreyWork.git
cd GreyWork
pnpm install
pnpm build:desktop     # 首次启动需生成静态入口；之后渲染层由 Vite 热更新
pnpm electron:dev:all   # 编译 Node 宿主再起桌面端（首次 / 改过宿主代码用这个）
pnpm electron:dev       # 只起 Electron：直接用已有的 apps/host-node/dist
```

纯浏览器预览（无宿主）用 `pnpm dev` 起桌面端渲染层的 Vite 开发服务器；`pnpm dev:web` 起浏览器
前端（`apps/web`，端口 1421），两端可同时运行。

控制面（Java 后端 `back/grey`）自带运维台：先在 `back/grey` 下 `./mvnw spring-boot:run`，
再 `pnpm dev:admin` 打开 `http://localhost:5174/admin/`；或者 `pnpm build:admin` 后直接访问
`http://localhost:8080/admin`。管理员账号与初始密码来自 `GREY_ADMIN_EMAILS` /
`GREY_ADMIN_PASSWORD`，详见 [docs/control-plane-auth.md](docs/control-plane-auth.md)。

## 常用命令

### 一键启动 Java + 桌面客户端

```bash
pnpm dev:all
```

脚本 `scripts/start-dev.mjs` 自动加载 `back/grey/.env`（终端环境优先，不覆盖文件），检查 Java
控制面，未运行时用 Maven 启动并等待就绪，再构建桌面界面、Node 宿主和 Electron，打开客户端。
Java 运维台直接访问启动日志中的 `/admin` 地址，不另外启动管理端 Vite。
`.env` 按 `KEY=value` 读取，不执行其中的 Shell 命令，Java 配置不会下发给桌面客户端。
环境变量中的账号 token 只有在原 `GREYWORK_CONTROL_URL` 与目标地址一致时才继承；切换后端地址
不会把旧 token 转发到新服务器，也不会清除应用里已有的账号配置，请在账号页手动接入目标服务器。

首次需要 Node 22.22+、pnpm、JDK 25 和 Docker（或已配置的外部 MySQL / Redis）；先执行
`pnpm install`。如需配置管理员/模型网关，可手动从 `back/grey/.env.example` 创建
`back/grey/.env`；脚本不会生成、覆盖或旋转管理员密码与 `GREY_MASTER_KEY`。

- `pnpm dev:all --skip-build`：刚构建过时快速启动，缺少产物会报错。
- `pnpm dev:all --no-backend`：只复用已有 Java 后端。
- `pnpm dev:all --backend-url http://192.168.1.10:8080`：复用指定后端，不启动该地址上的服务。
- `pnpm dev:all --backend-only`：只启动/检查 Java。
- `pnpm dev:all --port 8081`：固定 Java 端口；不指定时，端口被其他程序占用会自动顺延到下一个空闲端口。
- `pnpm dev:all --timeout 600`：首次下载后端依赖时增加等待时间。
- `pnpm dev:all --help`：查看帮助。

默认使用已构建 SPA，不启动 Vite 1420，因此这条命令没有渲染层热更新；开发热更仍用原来的
`pnpm electron:dev:all`。启动前请退出旧桌面客户端，以便新构建生效。健康的已有 Java 后端会被
复用，修改过 Java 源码时应自行停止并重启旧后端。

Ctrl+C 只停止本次脚本启动的进程组，不按端口杀进程、不删除数据。默认将 Docker 依赖生命周期设为
`start-only`，保留 MySQL / Redis / RustFS；如终端或 `.env` 显式配置了 Spring 的生命周期则遵循该配置。
脚本验证可运行 `pnpm test:startup`，不需要启动实际 Java/Electron。

| 命令                    | 说明                                                                   |
| ----------------------- | ---------------------------------------------------------------------- |
| `pnpm dev`              | 桌面端渲染层 Vite 开发服务器（预览态）                                 |
| `pnpm dev:web`          | 浏览器前端 Vite 开发服务器（`apps/web`）                               |
| `pnpm dev:admin`        | 运维台 Vite 开发服务器（`apps/admin`，5174）                           |
| `pnpm electron:dev`     | 桌面应用（复用已有的宿主构建产物）                                     |
| `pnpm electron:dev:all` | 先编译 `apps/host-node` 再起桌面应用；`--watch` 改宿主代码自动重编重启 |
| `pnpm lint`             | 全仓 ESLint                                                            |
| `pnpm format`           | Prettier 写入（`format:check` 仅校验）                                 |
| `pnpm typecheck`        | 全 workspace TypeScript 检查                                           |
| `pnpm test`             | 各 package 跑 Vitest                                                   |
| `pnpm build`            | 构建两个前端（`build:desktop` / `build:web`）                          |
| `pnpm build:admin`      | 运维台产物写入后端 resources（随 jar 发布）                            |
| `pnpm electron:package` | 构建桌面安装包（AppImage / NSIS / dmg）                                |
| `pnpm check`            | `typecheck` + `build`                                                  |

无头宿主在 `apps/host-node`（TypeScript / ESM）：单包校验用
`pnpm --filter @greywork/host-node typecheck` / `test`；开发时 `pnpm electron:dev:all --watch`
会在宿主源码变动后重编并重启 Electron。

各平台出什么包、代码签名还差什么，见
[docs/packaging.md](docs/packaging.md)。

## 测试与 CI

- Vitest 分 `node`（纯逻辑）与 `dom`（组件行为）两个 project，覆盖率阈值按包配置。
- `.github/workflows/ci.yml` 与本地钩子同构，web 侧检查拆成 4 个并行 job（lint / typecheck / 测试 /
  渲染层构建 + 前端包体守卫），墙钟取最慢的一个而不是各步之和；另有 web 与 desktop 前端预览链的
  headless Chromium 冒烟 job，以及三平台 Electron 打包矩阵（壳单测 → `electron:prep` →
  `package:dir`）。
- 打 `v*` 标签触发 `.github/workflows/release.yml`：三平台出 Electron 安装包（AppImage / NSIS / dmg）
  并开一个 draft Release，正文自动取自 [CHANGELOG.md](CHANGELOG.md) 里该版本的条目；
  三个平台都成功后取消 draft 即发布。
- 控制面（`back/grey`）用 `./mvnw test`：`ControlPlaneApiTest` 通过 Testcontainers 起
  MySQL / Redis / RustFS，盖到认证、通道、模型网关、存储、自动化与运维面；首次运行需要拉镜像。
- 钩子让 CI 不是第一个发现问题的地方：pre-commit 跑 `lint-staged`，pre-push 跑
  `pnpm lint && pnpm -r test`。

## 安全模型

GreyWork 把渲染层当作对原生宿主不可信：

- 声明式插件包只含受限 JSON，无法执行远端 JavaScript。
- 插件能力授权是显式的，并在宿主边界校验。
- 工作区根目录授权限定文件、Git 与进程执行范围。
- 自由进程执行走沙箱与守卫。
- 通道与模型供应商凭证以 `0600` 存放在应用数据目录，且不进设置快照。
- 应用窗口配置了严格 CSP。

## 贡献

提交规范、钩子与评审流程见 [.github/CONTRIBUTING.md](.github/CONTRIBUTING.md)。UI 改动需附实测说明；
架构与设计决策分别写在 [docs/architecture.md](docs/architecture.md) 与
[docs/ui-design.md](docs/ui-design.md)。

## 许可

[MIT](LICENSE)
