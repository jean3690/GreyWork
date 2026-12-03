/**
 * 命令面：元数据在 `command-manifest.json`，实现在下方 `HANDLERS`。
 *
 * Rust 宿主删除后这份清单是静态手工维护的：新增命令要**同时**在 manifest 加条目、在
 * `HANDLERS` 注册实现，否则 `/api/commands` 不暴露（404 / available:false）。
 * P0 只迁了 `store_default_root` 这一条叶子命令，用来打通「HTTP → 分发 → 返回 JSON」的管线。
 * 未迁移的命令在 `/api/commands` 里标 `available: false`，前端据此灰显，避免「点了才报错」。
 */
import manifest from "./command-manifest.json" with { type: "json" };

import { installAgent } from "./agent-install.js";
import { shellCatalog } from "./shell-catalog.js";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { detectPrograms } from "./acp-probe.js";
import { skillsInstall, skillsUninstall } from "./skills.js";
import { fetchPage } from "./web-fetch.js";
import { checkUpdate } from "./update.js";
import type { AgentProvider, AutomationRunInput, AutomationTask, Db, TeamRun } from "./db.js";
import {
  gitChanges,
  gitCommit,
  gitCurrentBranch,
  gitDiff,
  gitLog,
  gitShow,
  gitStage,
  gitStatus,
  gitBranchList,
  gitUnstage,
  runGit,
} from "./git.js";
import os from "node:os";
import { ragIndexBuild, ragSearch } from "./rag.js";
import { listWorktrees, provisionWorktree, releaseWorktree, restoreWorktree, snapshotWorktree } from "./worktree.js";
import {
  chatComplete,
  embed,
  listModels,
  probeAgentModel,
  transcribe,
  type ChatRequestOptions,
  type LlmChatMessage,
  type LlmStreamHost,
} from "./llm.js";
import type { AgentProviderTarget, AgentStartArgs, LlmAgentHost } from "./llm-agent.js";
import type { AgentMcpServer } from "./agent-mcp.js";
import type { AcpHost } from "./acp.js";
import { validateDirKey } from "./plugin-market.js";
import { getBot } from "./wechat-channel.js";
import { saveChannelCredentials, loadChannelCredentials } from "./channel-credentials.js";
import { telegramSend } from "./channel-telegram.js";
import { readSheet, type ReadSheetArgs } from "./sheet.js";
import { mcpCall, mcpProbe, mcpSearch, pluginMcpCall } from "./mcp.js";
import { clearSecret, listSecrets, moveSecret, setSecret } from "./llm-secrets.js";
import {
  convertToPdf,
  discoverSoffice,
  hostInfo,
  oauthBegin,
  oauthLogout,
  oauthStatus,
  oauthSubmit,
  openPreview,
  type OAuthClientArgs,
  type OfficeRecipe,
} from "./office.js";
import {
  channelMediaCapabilities,
  channelTakeMedia,
  dingtalkRegisterBegin,
  dingtalkRegisterCancel,
  dingtalkRegisterPoll,
  feishuRegisterBegin,
  feishuRegisterCancel,
  feishuRegisterPoll,
  prepareOutbound,
  qqRegisterBegin,
  qqRegisterCancel,
  qqRegisterPoll,
  sendMediaVia,
  telegramBotLink,
  wechatLoginCancel,
  wechatLoginPoll,
  wechatLoginQr,
  wechatSendTyping,
} from "./channels.js";
import type { EventBus } from "./events.js";
import type { ChannelRuntime } from "./channel-runtime.js";
import { ControlPlaneError, type ControlPlaneRuntime } from "./control-plane.js";
import type { SessionFileStore, WorkspaceDir } from "./session-store.js";
import type { RagIndexHost } from "./rag.js";
import type { TerminalHost } from "./terminal.js";
import type { WorkspaceAccess } from "./workspace-access.js";
import { uploadWorkspaceFile } from "./cloud.js";
import { marketOrigin } from "./market-sources.js";
import { searchSkills } from "./skills-market.js";
import { javaGatewayProvider, type ModelGatewaySession } from "./model-gateway.js";

/**
 * 宿主版本：读随包分发的 `package.json`（开发态是 `apps/host-node`，打包态是 `resources/host`）。
 *
 * 别再写死：发版只改根 `package.json`，`scripts/version-sync.mjs` 会把版本同步到本包，
 * 关于卡（`sys_info.version`）才能和安装包 / Release 标签一致。
 */
const HOST_VERSION = (() => {
  try {
    const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { version?: unknown };
    return typeof pkg.version === "string" && pkg.version ? pkg.version : "0.0.0";
  } catch {
    return "0.0.0";
  }
})();

export interface CommandMeta {
  name: string;
  auth: "required" | "none";
  desktopOnly: boolean;
  binary: boolean;
}

export interface CommandView extends CommandMeta {
  /** 在本宿主是否可调用：非桌面专属 **且** 已迁移到 Node。 */
  available: boolean;
}

export const COMMANDS: readonly CommandMeta[] = manifest as CommandMeta[];

/**
 * 可信宿主才放行的命令（与 apps/server/src/policy.rs 的 `TRUSTED_HOST_ONLY` 同名单）。
 * 这些是「只要能开终端就等于拿到本机任意代码执行」的面，网络暴露部署必须关掉。
 */
const TRUSTED_HOST_ONLY = new Set([
  "agent_install", // 下载并执行 npm 包，与「能开终端」同一量级，服务端不暴露
  "db_agents_sync",
  "fs_authorize_drop_paths",
  "fs_authorize_picked_paths",
  "shell_run",
  "terminal_close",
  "terminal_list",
  "terminal_open",
  "terminal_resize",
  "terminal_shells",
  "terminal_write",
]);

export function isDenied(name: string, trustedHost: boolean): boolean {
  return !trustedHost && TRUSTED_HOST_ONLY.has(name);
}

/** 命令实现拿到的宿主上下文（只放已迁移能力，避免半迁移状态下出现半初始化的对象）。 */
export interface CommandContext {
  access: WorkspaceAccess;
  bus: EventBus;
  extraPrograms(trustedHost: boolean): string[];
  db: Db;
  acp: AcpHost;
  rag: RagIndexHost;
  store: SessionFileStore;
  dataDir: string;
  llm: LlmStreamHost;
  llmAgent: LlmAgentHost;
  terminal: TerminalHost;
  /** 七条消息通道的连接状态机与生命周期。 */
  channels: ChannelRuntime;
  /** 控制面接入（桌面端 ↔ back/grey）：状态、配置、手动跑一轮。 */
  controlPlane: ControlPlaneRuntime;
  trustedHost: boolean;
}

type Handler = (args: unknown, ctx: CommandContext) => Promise<unknown>;

/** 已迁移命令的实现表。键必须是 manifest 里存在的名字（有单测兜住）。 */
const HANDLERS = new Map<string, Handler>();

/** 读入参里的 path：与 Rust 的 `PathArg` 同口径（缺字段直接报错，不做兜底）。 */
function pathArg(args: unknown): string {
  const value = (args as { path?: unknown } | null)?.path;
  if (typeof value !== "string" || value === "") {
    throw new CommandError(400, "缺少参数 path");
  }
  return value;
}

/**
 * 缺必填字段：与 Rust serde 的解析错误同文案（parity 逐字节对照依赖它）。
 * Rust 对必填字段缺失报首个缺失字段名，字段顺序按结构体声明。
 */
function missingField(name: string): CommandError {
  return new CommandError(400, "命令参数解析失败: missing field `" + name + "`");
}

HANDLERS.set("store_default_root", async (_args, ctx) => ctx.access.root);
HANDLERS.set("terminal_shells", async () => shellCatalog());
HANDLERS.set("fs_list_dir", async (args, ctx) => ctx.access.listDir(pathArg(args)));
HANDLERS.set("fs_read_text_file", async (args, ctx) => ctx.access.readTextFile(pathArg(args)));
HANDLERS.set("fs_read_binary", async (args, ctx) => new BinaryOutput(ctx.access.readBinary(pathArg(args))));
HANDLERS.set("fs_probe_file", async (args, ctx) => ctx.access.probeFile(pathArg(args)));
HANDLERS.set("fs_read_media", async (args, ctx) => {
  const maxBytes = (args as { maxBytes?: unknown } | null)?.maxBytes;
  return new BinaryOutput(ctx.access.readMedia(pathArg(args), maxBytes));
});
HANDLERS.set("fs_write_binary", async (args, ctx) => {
  const data = (args as { dataBase64?: unknown } | null)?.dataBase64;
  if (typeof data !== "string") throw new CommandError(400, "缺少参数 dataBase64");
  ctx.access.writeBinary(pathArg(args), data);
  return null;
});
HANDLERS.set("fs_write_text_file", async (args, ctx) => {
  const content = (args as { content?: unknown } | null)?.content;
  if (typeof content !== "string") throw new CommandError(400, "缺少参数 content");
  ctx.access.writeTextFile(pathArg(args), content);
  return null;
});
HANDLERS.set("fs_ensure_dir", async (args, ctx) => {
  ctx.access.ensureDir(pathArg(args));
  return null;
});
HANDLERS.set("fs_create_file", async (args, ctx) => {
  ctx.access.createFile(pathArg(args));
  return null;
});
HANDLERS.set("fs_create_dir", async (args, ctx) => {
  ctx.access.createDir(pathArg(args));
  return null;
});
HANDLERS.set("fs_delete_path", async (args, ctx) => {
  ctx.access.deletePath(pathArg(args));
  return null;
});
/** 改名 / 复制共用入参：`{ from, to }`，两边都必须是字符串。 */
function transferArgs(args: unknown): { from: string; to: string } {
  const value = args as { from?: unknown; to?: unknown } | null;
  if (typeof value?.from !== "string" || typeof value?.to !== "string") {
    throw new CommandError(400, "缺少参数 from / to");
  }
  return { from: value.from, to: value.to };
}
HANDLERS.set("fs_rename_path", async (args, ctx) => {
  const { from, to } = transferArgs(args);
  ctx.access.renamePath(from, to);
  return null;
});
HANDLERS.set("fs_copy_path", async (args, ctx) => {
  const { from, to } = transferArgs(args);
  ctx.access.copyPath(from, to);
  return null;
});
/** git 入参：`{ root }`（授权根内的目录）。 */
function rootArg(args: unknown): string {
  const value = (args as { root?: unknown } | null)?.root;
  if (typeof value !== "string" || value === "") {
    throw new CommandError(400, "缺少参数 root");
  }
  return value;
}

HANDLERS.set("git_status", async (args, ctx) => gitStatus(ctx.access, rootArg(args)));
HANDLERS.set("git_changes", async (args, ctx) => gitChanges(ctx.access, rootArg(args)));
HANDLERS.set("git_diff", async (args, ctx) => {
  const value = args as { root?: unknown; path?: unknown; staged?: unknown } | null;
  const root = rootArg(args);
  const filePath = typeof value?.path === "string" && value.path !== "" ? value.path : null;
  return gitDiff(ctx.access, root, filePath, value?.staged === true);
});
HANDLERS.set("git_current_branch", async (args, ctx) => gitCurrentBranch(ctx.access, rootArg(args)));

HANDLERS.set("terminal_list", async (_args, ctx) => ctx.terminal.list());
HANDLERS.set("terminal_open", async (args, ctx) => ctx.terminal.open((args ?? {}) as never));
HANDLERS.set("terminal_write", async (args, ctx) => {
  const value = args as { sessionId?: unknown; data?: unknown } | null;
  if (typeof value?.sessionId !== "string" || typeof value?.data !== "string") {
    throw new CommandError(400, "缺少参数 sessionId / data");
  }
  ctx.terminal.write(value.sessionId, value.data);
  return null;
});
HANDLERS.set("terminal_resize", async (args, ctx) => {
  const value = args as { sessionId?: unknown; cols?: unknown; rows?: unknown } | null;
  if (typeof value?.sessionId !== "string") throw new CommandError(400, "缺少参数 sessionId");
  ctx.terminal.resize(value.sessionId, value.cols, value.rows);
  return null;
});
HANDLERS.set("terminal_close", async (args, ctx) => {
  const value = args as { sessionId?: unknown } | null;
  if (typeof value?.sessionId !== "string") throw new CommandError(400, "缺少参数 sessionId");
  ctx.terminal.close(value.sessionId);
  return null;
});

HANDLERS.set("rag_index_build", async (args, ctx) => {
  const value = args as {
    root?: unknown;
    baseUrl?: unknown;
    model?: unknown;
    apiKeyEnv?: unknown;
    headers?: unknown;
    force?: unknown;
  } | null;
  if (typeof value?.root !== "string" || typeof value?.baseUrl !== "string" || typeof value?.model !== "string") {
    throw new CommandError(400, "缺少参数 root / baseUrl / model");
  }
  return ragIndexBuild(ctx.bus, ctx.access, ctx.db, ctx.rag, {
    root: value.root,
    baseUrl: value.baseUrl,
    model: value.model,
    apiKeyEnv: typeof value.apiKeyEnv === "string" ? value.apiKeyEnv : null,
    headers: (value.headers ?? undefined) as Record<string, string> | undefined,
    force: value.force === true,
  });
});
HANDLERS.set("rag_search", async (args, ctx) => {
  const value = args as {
    query?: unknown;
    baseUrl?: unknown;
    model?: unknown;
    apiKeyEnv?: unknown;
    headers?: unknown;
    topK?: unknown;
  } | null;
  if (typeof value?.query !== "string" || typeof value?.baseUrl !== "string" || typeof value?.model !== "string") {
    throw new CommandError(400, "缺少参数 query / baseUrl / model");
  }
  return ragSearch(ctx.rag, {
    query: value.query,
    baseUrl: value.baseUrl,
    model: value.model,
    apiKeyEnv: typeof value.apiKeyEnv === "string" ? value.apiKeyEnv : null,
    headers: (value.headers ?? undefined) as Record<string, string> | undefined,
    topK: value.topK,
  });
});

HANDLERS.set("rag_status", async (_args, ctx) => {
  const stats = ctx.db.ragStats();
  const model = ctx.db.ragMetaGet("rag.embedding.model");
  const dimRaw = ctx.db.ragMetaGet("rag.embedding.dim");
  const dim = dimRaw !== null && /^\d+$/.test(dimRaw) ? Number(dimRaw) : null;
  return { chunks: stats.chunks, files: stats.files, model, dim };
});
HANDLERS.set("rag_clear", async (_args, ctx) => {
  ctx.db.ragClear();
  return null;
});

HANDLERS.set("worktree_list", async (_args, ctx) => listWorktrees(ctx.access));
HANDLERS.set("worktree_provision", async (args, ctx) => {
  const value = args as { source?: unknown; prepare?: unknown; skills?: unknown } | null;
  if (typeof value?.source !== "string") throw new CommandError(400, "缺少参数 source");
  const skills = Array.isArray(value.skills) ? (value.skills as string[]) : null;
  return provisionWorktree(ctx.access, value.source, value.prepare === true, skills);
});
HANDLERS.set("worktree_snapshot", async (args, ctx) => {
  const root = (args as { root?: unknown } | null)?.root;
  if (typeof root !== "string") throw new CommandError(400, "缺少参数 root");
  return snapshotWorktree(ctx.access, root);
});
HANDLERS.set("worktree_restore", async (args, ctx) => {
  const value = args as { root?: unknown; reference?: unknown } | null;
  if (typeof value?.root !== "string" || typeof value?.reference !== "string") {
    throw new CommandError(400, "缺少参数 root / reference");
  }
  restoreWorktree(ctx.access, value.root, value.reference);
  return null;
});
HANDLERS.set("worktree_release", async (args, ctx) => {
  const root = (args as { root?: unknown } | null)?.root;
  if (typeof root !== "string") throw new CommandError(400, "缺少参数 root");
  await releaseWorktree(ctx.access, root, runGit);
  return null;
});
HANDLERS.set("skills_install", async (args) => {
  const value = args as { workspaceRoot?: unknown; skillId?: unknown; files?: unknown } | null;
  if (typeof value?.workspaceRoot !== "string" || typeof value?.skillId !== "string" || !Array.isArray(value.files)) {
    throw new CommandError(400, "缺少参数 workspaceRoot / skillId / files");
  }
  return skillsInstall(value.workspaceRoot, value.skillId, value.files as { path: string; contents: string }[]);
});
HANDLERS.set("skills_uninstall", async (args) => {
  const value = args as { workspaceRoot?: unknown; skillId?: unknown } | null;
  if (typeof value?.workspaceRoot !== "string" || typeof value?.skillId !== "string") {
    throw new CommandError(400, "缺少参数 workspaceRoot / skillId");
  }
  skillsUninstall(value.workspaceRoot, value.skillId);
  return null;
});

// 插件运行时：plugin_fs = 插件私有 KV 存储（<dataDir>/plugins/<pluginId>/storage/）。
// 与 Rust 的 plugin_fs.rs 同语义：path 净化后限制在插件根内，read/write/remove 三操作。
HANDLERS.set("plugin_fs", async (args, ctx) => {
  const value = args as { pluginId?: unknown; op?: unknown; path?: unknown; data?: unknown } | null;
  if (typeof value?.pluginId !== "string" || typeof value?.op !== "string" || typeof value?.path !== "string") {
    throw new CommandError(400, "缺少参数 pluginId / op / path");
  }
  validateDirKey(value.pluginId, "plugin id");
  const pluginRoot = path.join(ctx.dataDir, "plugins", value.pluginId, "storage");
  const target = path.resolve(pluginRoot, value.path);
  if (!target.startsWith(pluginRoot + path.sep) && target !== pluginRoot) {
    throw new Error("路径未获用户授权");
  }
  mkdirSync(pluginRoot, { recursive: true });
  switch (value.op) {
    case "read":
      return readFileSync(target, "utf8");
    case "write":
      writeFileSync(target, String(value.data ?? ""), "utf8");
      return { ok: true };
    case "remove":
      rmSync(target);
      return { ok: true };
    default:
      throw new Error(`unknown plugin_fs op: ${value.op}`);
  }
});
// plugin_workspace：只做形态校验，返回授权根清单。
HANDLERS.set("plugin_workspace", async (args, ctx) => {
  const pluginId = (args as { pluginId?: unknown } | null)?.pluginId;
  validateDirKey(typeof pluginId === "string" ? pluginId : "", "plugin id");
  return { roots: ctx.access.authorizedRoots() };
});
// plugin_notify：推通知给前端（由渲染端的事件系统消费）。
HANDLERS.set("plugin_notify", async (args, ctx) => {
  const value = args as { pluginId?: unknown; title?: unknown; body?: unknown } | null;
  if (typeof value?.pluginId !== "string" || typeof value?.title !== "string" || typeof value?.body !== "string") {
    throw new CommandError(400, "缺少参数 pluginId / title / body");
  }
  if (value.title.length > 64 || value.body.length > 240) throw new Error("标题或正文超长");
  ctx.bus.broadcast("plugin://notify", { pluginId: value.pluginId, title: value.title, body: value.body });
  return { sent: true, title: value.title, body: value.body };
});

HANDLERS.set("plugin_market_list_installed", async (_args, ctx) => {
  const { listInstalledAt } = await import("./plugin-market.js");
  return listInstalledAt(path.join(ctx.dataDir, "plugins"));
});
HANDLERS.set("office_convert_info", async () => {
  // soffice 解析顺序：显式配置 → PATH → macOS 应用包（启动后缓存）。
  return discoverSoffice().info();
});
HANDLERS.set("office_preview_open", async (args, ctx) => {
  // 云端预览：宿主把文件推给厂商 API，换回可嵌入的文档地址。
  const value = args as { path?: unknown; recipe?: unknown; credentialEnv?: unknown; headers?: unknown; oauth?: unknown } | null;
  if (!value || typeof value.path !== "string") throw missingField("path");
  if (value.recipe === null || typeof value.recipe !== "object") throw missingField("recipe");
  const recipe = value.recipe as Partial<OfficeRecipe>;
  if (
    typeof recipe.method !== "string" ||
    typeof recipe.url !== "string" ||
    typeof recipe.body !== "string" ||
    typeof recipe.viewUrlPointer !== "string"
  ) {
    throw new CommandError(400, "缺少参数 recipe.method / url / body / viewUrlPointer");
  }
  return openPreview(ctx.dataDir, ctx.access, {
    path: value.path,
    recipe: {
      method: recipe.method,
      url: recipe.url,
      body: recipe.body,
      fileField: typeof recipe.fileField === "string" ? recipe.fileField : null,
      contentType: typeof recipe.contentType === "string" ? recipe.contentType : null,
      credentialHeader: typeof recipe.credentialHeader === "string" ? recipe.credentialHeader : null,
      viewUrlPointer: recipe.viewUrlPointer,
    },
    credentialEnv: typeof value.credentialEnv === "string" ? value.credentialEnv : null,
    headers: (value.headers ?? null) as Record<string, string> | null,
    oauth: (value.oauth ?? null) as OAuthClientArgs | null,
  });
});
HANDLERS.set("office_oauth_begin", async (args) => {
  // 拼授权页地址 + 生成一次性 state（渲染端保管，宿主无在飞会话）。
  const value = args as { client?: unknown } | null;
  if (!value || value.client === null || typeof value.client !== "object") throw missingField("client");
  return oauthBegin({ client: value.client as OAuthClientArgs });
});
HANDLERS.set("office_oauth_submit", async (args, ctx) => {
  // 交回调换 token 并落盘：先解析回调、再取密钥、最后才发请求。
  const value = args as { client?: unknown; callback?: unknown; expectedState?: unknown } | null;
  if (!value || value.client === null || typeof value.client !== "object") throw missingField("client");
  if (typeof value.callback !== "string") throw missingField("callback");
  return oauthSubmit(ctx.dataDir, {
    client: value.client as OAuthClientArgs,
    callback: value.callback,
    expectedState: typeof value.expectedState === "string" ? value.expectedState : null,
  });
});
HANDLERS.set("office_oauth_status", async (args, ctx) => {
  // 查某 client 的授权状态（查不到 = 未授权，不是错误）。
  const value = args as { clientId?: unknown } | null;
  if (typeof value?.clientId !== "string") throw missingField("clientId");
  return oauthStatus(ctx.dataDir, { clientId: value.clientId });
});
HANDLERS.set("office_oauth_logout", async (args, ctx) => {
  // 退出登录：清掉该 client 的令牌。
  const value = args as { clientId?: unknown } | null;
  if (typeof value?.clientId !== "string") throw missingField("clientId");
  oauthLogout(ctx.dataDir, { clientId: value.clientId });
  return null;
});
HANDLERS.set("office_convert_to_pdf", async (args, ctx) => {
  // 本地 LibreOffice headless 转换：授权先于一切，产物回裸 PDF 字节。
  const value = args as { path?: unknown } | null;
  if (typeof value?.path !== "string") throw missingField("path");
  return new BinaryOutput(await convertToPdf(ctx.dataDir, ctx.access, discoverSoffice(), { path: value.path }));
});
HANDLERS.set("plugin_window_open", async () => {
  // 插件悬浮窗是 Electron 桌面壳专属能力：headless 服务端没有对应物。
  throw new Error("插件悬浮窗仅在桌面端可用");
});
HANDLERS.set("plugin_window_close", async () => {
  throw new Error("插件悬浮窗仅在桌面端可用");
});

HANDLERS.set("mcp_probe", async (args) => {
  // MCP 服务器探活：stdio 就地 spawn 一次并回收；http 走 Streamable HTTP；sse 不代验。
  const value = args as {
    transport?: unknown;
    url?: unknown;
    command?: unknown;
    args?: unknown;
    env?: unknown;
    headers?: unknown;
    timeoutSecs?: unknown;
  } | null;
  if (!value || typeof value.transport !== "string") throw new CommandError(400, "缺少参数 transport");
  return mcpProbe({
    transport: value.transport,
    url: typeof value.url === "string" ? value.url : null,
    command: typeof value.command === "string" ? value.command : null,
    args: Array.isArray(value.args) ? (value.args as string[]) : null,
    env: (value.env ?? null) as Record<string, string> | null,
    headers: (value.headers ?? null) as { name: string; value: string }[] | null,
    timeoutSecs: typeof value.timeoutSecs === "number" ? value.timeoutSecs : null,
  });
});
HANDLERS.set("mcp_call", async (args) => {
  // `tools/call`：握手后调一个工具（transport: http / stdio）。
  const value = args as {
    transport?: unknown;
    url?: unknown;
    command?: unknown;
    args?: unknown;
    env?: unknown;
    headers?: unknown;
    tool?: unknown;
    arguments?: unknown;
    timeoutSecs?: unknown;
  } | null;
  if (!value || typeof value.transport !== "string") throw missingField("transport");
  if (typeof value.tool !== "string") throw missingField("tool");
  return mcpCall({
    transport: value.transport,
    url: typeof value.url === "string" ? value.url : null,
    command: typeof value.command === "string" ? value.command : null,
    args: Array.isArray(value.args) ? (value.args as string[]) : null,
    env: (value.env ?? null) as Record<string, string> | null,
    headers: (value.headers ?? null) as { name: string; value: string }[] | null,
    tool: value.tool,
    arguments: value.arguments,
    timeoutSecs: typeof value.timeoutSecs === "number" ? value.timeoutSecs : null,
  });
});
HANDLERS.set("mcp_search", async (args, ctx) => {
  // 默认 Java 目录，显式来源与专用环境变量仍可覆盖；目录请求不携带账号凭据。
  const value = args as { search?: unknown; limit?: unknown; origin?: unknown } | null;
  return mcpSearch(
    typeof value?.search === "string" ? value.search : null,
    typeof value?.limit === "number" ? value.limit : null,
    marketOrigin("mcp", value?.origin, ctx.controlPlane.status().baseUrl),
  );
});
HANDLERS.set("plugin_mcp_call", async (args) => {
  // 插件 mcp.connect 代理：白名单复核 + 配额 + 插件档位超时。
  const value = args as {
    pluginId?: unknown;
    server?: unknown;
    transport?: unknown;
    url?: unknown;
    command?: unknown;
    args?: unknown;
    env?: unknown;
    headers?: unknown;
    tool?: unknown;
    arguments?: unknown;
    allowedTools?: unknown;
    timeoutSecs?: unknown;
  } | null;
  if (!value || typeof value.pluginId !== "string") throw missingField("pluginId");
  if (typeof value.server !== "string") throw missingField("server");
  if (typeof value.transport !== "string") throw missingField("transport");
  if (typeof value.tool !== "string") throw missingField("tool");
  if (!Array.isArray(value.allowedTools)) throw missingField("allowedTools");
  return pluginMcpCall({
    pluginId: value.pluginId,
    server: value.server,
    transport: value.transport,
    url: typeof value.url === "string" ? value.url : null,
    command: typeof value.command === "string" ? value.command : null,
    args: Array.isArray(value.args) ? (value.args as string[]) : null,
    env: (value.env ?? null) as Record<string, string> | null,
    headers: (value.headers ?? null) as { name: string; value: string }[] | null,
    tool: value.tool,
    arguments: value.arguments,
    allowedTools: value.allowedTools as string[],
    timeoutSecs: typeof value.timeoutSecs === "number" ? value.timeoutSecs : null,
  });
});

HANDLERS.set("skills_search", async (args, ctx) => {
  const value = args as { origin?: unknown; query?: unknown } | null;
  const origin = marketOrigin("skills", value?.origin, ctx.controlPlane.status().baseUrl);
  const query = typeof value?.query === "string" ? value.query.trim() : "";
  if (query === "") throw new Error("query is empty");
  return searchSkills(origin, query);
});
HANDLERS.set("skills_download", async (args, ctx) => {
  const value = args as { origin?: unknown; entryRef?: unknown } | null;
  const origin = marketOrigin("skills", value?.origin, ctx.controlPlane.status().baseUrl);
  const entryRef = typeof value?.entryRef === "string" ? value.entryRef : "";
  const parts = entryRef.split("/");
  if (parts.length !== 3 || parts.some((part) => !/^[a-zA-Z0-9_.-]+$/.test(part) || part === "." || part === "..")) {
    throw new Error("invalid entry ref (expect owner/repo/slug)");
  }
  const url = `${origin}/api/download/${parts.map(encodeURIComponent).join("/")}`;
  const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`skills download returned ${response.status}`);
  const snapshot = (await response.json()) as { files?: unknown; hash?: unknown } | null;
  if (!snapshot || !Array.isArray(snapshot.files)) throw new Error("invalid snapshot payload");
  // 原始下载地址由宿主盖章，旧调用方没有 entry.origin 时也能正确记账。
  return { ...snapshot, origin };
});

HANDLERS.set("skills_bundled_list", async () => []);
HANDLERS.set("skills_install_bundled", async (args) => {
  const skillId = (args as { skillId?: unknown } | null)?.skillId;
  throw new Error(`bundled skill ${String(skillId)} not found in Node host`);
});

// 插件 net.fetch：域白名单 + 方法 + 路径模板 + 字节上限（与 Rust 双重校验一致）。
HANDLERS.set("plugin_net_fetch", async (args) => {
  const value = args as {
    pluginId?: unknown;
    url?: unknown;
    method?: unknown;
    headers?: Record<string, unknown>;
    body?: unknown;
  } | null;
  if (typeof value?.url !== "string") throw new CommandError(400, "缺少参数 url");
  const method = value.method ?? "GET";
  if (method !== "GET" && method !== "HEAD" && method !== "POST") {
    throw new CommandError(400, `web fetch only allows GET/HEAD/POST, got ${method}`);
  }
  const response = await fetch(value.url, {
    method,
    headers: (value.headers ?? undefined) as Record<string, string> | undefined,
    body: method === "POST" && value.body !== undefined ? String(value.body) : undefined,
    signal: AbortSignal.timeout(30_000),
  });
  const responseHeaders: Record<string, string> = {};
  response.headers.forEach((v, k) => (responseHeaders[k] = v));
  const text = await response.text();
  return { status: response.status, ok: response.ok, headers: responseHeaders, body: text };
});

HANDLERS.set("web_fetch", async (args) => {
  const url = (args as { url?: unknown } | null)?.url;
  if (typeof url !== "string") throw new CommandError(400, "缺少参数 url");
  return fetchPage(url);
});

HANDLERS.set("acp_start", async (args, ctx) => {
  const value = args as { agentCmd?: unknown; tier?: unknown; env?: unknown; cwd?: unknown } | null;
  if (typeof value?.agentCmd !== "string") throw new CommandError(400, "缺少参数 agentCmd");
  const extra = ctx.extraPrograms(ctx.trustedHost);
  return ctx.acp.start(
    extra,
    value.agentCmd,
    typeof value.tier === "string" ? value.tier : null,
    (value.env ?? undefined) as Record<string, string> | undefined,
    typeof value.cwd === "string" ? value.cwd : null,
  );
});
/** 按需下载 ACP agent（可信宿主专属）：只接受白名单 id，不接受包名 / 版本 / 命令。 */
HANDLERS.set("agent_install", async (args, ctx) => {
  const value = args as { id?: unknown } | null;
  if (typeof value?.id !== "string" || value.id.trim() === "") {
    throw new CommandError(400, "缺少参数 id");
  }
  return installAgent(ctx.access.root, value.id.trim());
});
HANDLERS.set("acp_new_session", async (args, ctx) => {
  const value = args as { handle?: unknown; cwd?: unknown; mcpServers?: unknown } | null;
  if (typeof value?.handle !== "number" || typeof value?.cwd !== "string") {
    throw new CommandError(400, "缺少参数 handle / cwd");
  }
  return ctx.acp.newSession(value.handle, value.cwd, value.mcpServers);
});
HANDLERS.set("acp_load_session", async (args, ctx) => {
  const value = args as { handle?: unknown; cwd?: unknown; sessionId?: unknown; mcpServers?: unknown } | null;
  if (typeof value?.handle !== "number" || typeof value?.cwd !== "string" || typeof value?.sessionId !== "string") {
    throw new CommandError(400, "缺少参数 handle / cwd / sessionId");
  }
  return ctx.acp.loadSession(value.handle, value.cwd, value.sessionId, value.mcpServers);
});
HANDLERS.set("acp_send", async (args, ctx) => {
  const value = args as { handle?: unknown; text?: unknown } | null;
  if (typeof value?.handle !== "number" || typeof value?.text !== "string") {
    throw new CommandError(400, "缺少参数 handle / text");
  }
  return ctx.acp.send(value.handle, value.text);
});
HANDLERS.set("acp_stop", async (args, ctx) => {
  const value = args as { handle?: unknown; turnId?: unknown } | null;
  if (typeof value?.handle !== "number") throw new CommandError(400, "缺少参数 handle");
  const turnId = typeof value.turnId === "number" ? value.turnId : null;
  await ctx.acp.stop(value.handle, turnId);
  return null;
});
HANDLERS.set("acp_cancel_session", async (args, ctx) => {
  const value = args as { handle?: unknown; sessionId?: unknown } | null;
  if (typeof value?.handle !== "number" || typeof value?.sessionId !== "string") {
    throw new CommandError(400, "缺少参数 handle / sessionId");
  }
  ctx.acp.cancelSession(value.handle, value.sessionId);
  return null;
});
HANDLERS.set("acp_permission_respond", async (args, ctx) => {
  const value = args as { requestId?: unknown; optionId?: unknown } | null;
  if (typeof value?.requestId !== "number") throw new CommandError(400, "缺少参数 requestId");
  ctx.acp.respondPermission(value.requestId, typeof value.optionId === "string" ? value.optionId : null);
  return null;
});
HANDLERS.set("acp_set_permission_tier", async (args, ctx) => {
  const value = args as { handle?: unknown; tier?: unknown } | null;
  if (typeof value?.handle !== "number" || typeof value?.tier !== "string") {
    throw new CommandError(400, "缺少参数 handle / tier");
  }
  ctx.acp.setPermissionTier(value.handle, value.tier);
  return null;
});
HANDLERS.set("acp_set_mode", async (args, ctx) => {
  const value = args as { handle?: unknown; modeId?: unknown } | null;
  if (typeof value?.handle !== "number" || typeof value?.modeId !== "string") {
    throw new CommandError(400, "缺少参数 handle / modeId");
  }
  return ctx.acp.setMode(value.handle, value.modeId);
});
HANDLERS.set("acp_set_config", async (args, ctx) => {
  const value = args as { handle?: unknown; configId?: unknown; value?: unknown } | null;
  if (typeof value?.handle !== "number" || typeof value?.configId !== "string") {
    throw new CommandError(400, "缺少参数 handle / configId");
  }
  return ctx.acp.setConfig(value.handle, value.configId, value.value ?? null);
});
HANDLERS.set("git_stage", async (args, ctx) => {
  const value = args as { root?: unknown; paths?: unknown; all?: unknown } | null;
  if (typeof value?.root !== "string") throw new CommandError(400, "缺少参数 root");
  await gitStage(ctx.access, value.root, Array.isArray(value.paths) ? (value.paths as string[]) : [], value.all === true);
  return null;
});
HANDLERS.set("git_unstage", async (args, ctx) => {
  const value = args as { root?: unknown; paths?: unknown; all?: unknown } | null;
  if (typeof value?.root !== "string") throw new CommandError(400, "缺少参数 root");
  await gitUnstage(ctx.access, value.root, Array.isArray(value.paths) ? (value.paths as string[]) : [], value.all === true);
  return null;
});
HANDLERS.set("git_commit", async (args, ctx) => {
  const value = args as { root?: unknown; message?: unknown; all?: unknown } | null;
  if (typeof value?.root !== "string" || typeof value?.message !== "string") {
    throw new CommandError(400, "缺少参数 root / message");
  }
  return gitCommit(ctx.access, value.root, value.message, value.all === true);
});
HANDLERS.set("git_branch_list", async (args, ctx) => {
  const root = (args as { root?: unknown } | null)?.root;
  if (typeof root !== "string") throw new CommandError(400, "缺少参数 root");
  return gitBranchList(ctx.access, root);
});
HANDLERS.set("git_log", async (args, ctx) => {
  const value = args as { root?: unknown; limit?: unknown; skip?: unknown } | null;
  if (typeof value?.root !== "string") throw new CommandError(400, "缺少参数 root");
  return gitLog(
    ctx.access,
    value.root,
    typeof value.limit === "number" ? value.limit : null,
    typeof value.skip === "number" ? value.skip : null,
  );
});
HANDLERS.set("git_show", async (args, ctx) => {
  const value = args as { root?: unknown; hash?: unknown; path?: unknown } | null;
  if (typeof value?.root !== "string" || typeof value?.hash !== "string") {
    throw new CommandError(400, "缺少参数 root / hash");
  }
  return gitShow(ctx.access, value.root, value.hash, typeof value.path === "string" ? value.path : null);
});

HANDLERS.set("shell_run", async (args, ctx) => {
  const value = args as { command?: unknown; cwd?: unknown; timeoutMs?: unknown } | null;
  if (typeof value?.command !== "string" || value.command === "") throw new CommandError(400, "缺少参数 command");
  const { shellRun } = await import("./shell-run.js");
  return shellRun(
    value.command,
    typeof value.cwd === "string" ? value.cwd : ctx.access.root,
    typeof value.timeoutMs === "number" ? value.timeoutMs : 120_000,
  );
});

HANDLERS.set("sys_info", async (_args, ctx) => {
  const schemaVersion = ctx.db.schemaVersion();
  return {
    version: HOST_VERSION,
    schemaVersion,
    logDir: null,
    activeAgents: ctx.acp.sessionCount(),
    os: process.platform,
    trayAvailable: false,
    totalMemoryBytes: os.totalmem(),
    cpuCount: os.cpus().length,
    pinnedTier: null,
  };
});

HANDLERS.set("discord_send", async (args, ctx) => {
  const v = args as { peerId?: unknown; text?: unknown } | null;
  if (typeof v?.peerId !== "string") throw missingField("peerId");
  if (typeof v?.text !== "string") throw missingField("text");
  const creds = loadChannelCredentials(ctx.dataDir, "discord") as { token?: string } | null;
  if (!creds?.token) throw new Error("Discord bot token 未配置");
  const response = await fetch(`https://discord.com/api/v10/channels/${v.peerId}/messages`, {
    method: "POST",
    headers: { authorization: `Bot ${creds.token}`, "content-type": "application/json" },
    body: JSON.stringify({ content: v.text }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`Discord send returned ${response.status}`);
  return { ok: true };
});

HANDLERS.set("telegram_send", async (args, ctx) => {
  const value = args as { peerId?: unknown; text?: unknown } | null;
  if (typeof value?.peerId !== "string") throw missingField("peerId");
  if (typeof value?.text !== "string") throw missingField("text");
  return telegramSend(ctx.dataDir, value.peerId, value.text);
});

HANDLERS.set("telegram_status", async (_args, ctx) => ctx.channels.status("telegram"));
HANDLERS.set("telegram_save_credentials", async (args, ctx) => {
  const value = args as { token?: unknown } | null;
  if (typeof value?.token !== "string") throw missingField("token");
  saveChannelCredentials(ctx.dataDir, "telegram", value);
  return ctx.channels.status("telegram");
});
HANDLERS.set("telegram_clear_credentials", async (_args, ctx) => {
  ctx.channels.logout("telegram");
  return ctx.channels.status("telegram");
});

HANDLERS.set("dingtalk_status", async (_args, ctx) => ctx.channels.status("dingtalk"));
HANDLERS.set("dingtalk_save_credentials", async (args, ctx) => {
  const value = args as { clientId?: unknown } | null;
  if (typeof value?.clientId !== "string") throw missingField("clientId");
  saveChannelCredentials(ctx.dataDir, "dingtalk", value);
  return ctx.channels.status("dingtalk");
});
HANDLERS.set("dingtalk_clear_credentials", async (_args, ctx) => {
  ctx.channels.logout("dingtalk");
  return ctx.channels.status("dingtalk");
});

HANDLERS.set("discord_status", async (_args, ctx) => ctx.channels.status("discord"));
HANDLERS.set("discord_save_credentials", async (args, ctx) => {
  const value = args as { token?: unknown } | null;
  if (typeof value?.token !== "string") throw missingField("token");
  saveChannelCredentials(ctx.dataDir, "discord", value);
  return ctx.channels.status("discord");
});
HANDLERS.set("discord_clear_credentials", async (_args, ctx) => {
  ctx.channels.logout("discord");
  return ctx.channels.status("discord");
});

HANDLERS.set("feishu_status", async (_args, ctx) => ctx.channels.status("feishu"));
HANDLERS.set("feishu_save_credentials", async (args, ctx) => {
  const value = args as { appId?: unknown } | null;
  if (typeof value?.appId !== "string") throw missingField("appId");
  saveChannelCredentials(ctx.dataDir, "feishu", value);
  return ctx.channels.status("feishu");
});
HANDLERS.set("feishu_clear_credentials", async (_args, ctx) => {
  ctx.channels.logout("feishu");
  return ctx.channels.status("feishu");
});

HANDLERS.set("qq_status", async (_args, ctx) => ctx.channels.status("qq"));
HANDLERS.set("qq_save_credentials", async (args, ctx) => {
  const value = args as { appId?: unknown } | null;
  if (typeof value?.appId !== "string") throw missingField("appId");
  saveChannelCredentials(ctx.dataDir, "qq", value);
  return ctx.channels.status("qq");
});
HANDLERS.set("qq_clear_credentials", async (_args, ctx) => {
  ctx.channels.logout("qq");
  return ctx.channels.status("qq");
});

HANDLERS.set("wecom_status", async (_args, ctx) => ctx.channels.status("wecom"));
HANDLERS.set("wecom_save_credentials", async (args, ctx) => {
  const value = args as { botId?: unknown } | null;
  if (typeof value?.botId !== "string") throw missingField("botId");
  saveChannelCredentials(ctx.dataDir, "wecom", value);
  return ctx.channels.status("wecom");
});
HANDLERS.set("wecom_clear_credentials", async (_args, ctx) => {
  ctx.channels.logout("wecom");
  return ctx.channels.status("wecom");
});

HANDLERS.set("feishu_send", async (args, ctx) => {
  const v = args as { peerId?: unknown; text?: unknown } | null;
  if (typeof v?.peerId !== "string") throw missingField("peerId");
  if (typeof v?.text !== "string") throw missingField("text");
  const creds = loadChannelCredentials(ctx.dataDir, "feishu") as { appId?: string; appSecret?: string } | null;
  if (!creds?.appId || !creds?.appSecret) throw new Error("飞书凭证未配置");
  const tokenRes = await fetch("https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ app_id: creds.appId, app_secret: creds.appSecret }),
  });
  const tokenBody = (await tokenRes.json()) as { tenant_access_token?: string };
  if (!tokenBody.tenant_access_token) throw new Error("飞书 token 获取失败");
  const response = await fetch("https://open.feishu.cn/open-apis/im/v1/messages", {
    method: "POST",
    headers: { authorization: `Bearer ${tokenBody.tenant_access_token}`, "content-type": "application/json" },
    body: JSON.stringify({ receive_id_type: "chat_id", msg_type: "text", content: JSON.stringify({ text: v.text }) }),
  });
  if (!response.ok) throw new Error(`飞书 send returned ${response.status}`);
  return { ok: true };
});

HANDLERS.set("wechat_status", async (_args, ctx) => ctx.channels.status("wechat"));
HANDLERS.set("wechat_send", async (args, ctx) => {
  const value = args as { toUserId?: unknown; contextToken?: unknown; text?: unknown } | null;
  if (typeof value?.toUserId !== "string") throw missingField("toUserId");
  if (typeof value?.text !== "string") throw missingField("text");
  const bot = getBot(ctx.dataDir);
  await bot.send(value.toUserId, value.text);
  return null;
});
HANDLERS.set("wechat_logout", async (_args, ctx) => {
  ctx.channels.logout("wechat");
  return null;
});
HANDLERS.set("wechat_login_qr", async (_args, ctx) => {
  // 申请登录二维码；SDK 后台跑登录，这里等首张码就绪再返回。
  return wechatLoginQr(ctx.dataDir);
});
HANDLERS.set("wechat_login_poll", async () => {
  // 轮询扫码结果；一次调用最多挂 25s（前端按长轮询使用）。
  return wechatLoginPoll();
});
HANDLERS.set("wechat_login_cancel", async () => {
  // 取消进行中的扫码会话（关闭二维码视图时调用）。
  wechatLoginCancel();
  return null;
});
HANDLERS.set("wechat_send_typing", async (args, ctx) => {
  // 发送「正在输入」；SDK 没有取消接口，typing=false 是 no-op。
  const value = args as { toUserId?: unknown; typing?: unknown } | null;
  if (typeof value?.toUserId !== "string") throw missingField("toUserId");
  await wechatSendTyping(ctx.dataDir, value.toUserId, value.typing === true);
  return null;
});
HANDLERS.set("channel_take_media", async (args, ctx) => {
  // 取走一条入站媒体：校验路径落在收件目录内 → 读原始字节 → 删除文件。
  const value = args as { channel?: unknown; path?: unknown } | null;
  if (typeof value?.channel !== "string") throw missingField("channel");
  if (typeof value?.path !== "string") throw missingField("path");
  return new BinaryOutput(channelTakeMedia(ctx.dataDir, value.channel, value.path));
});
HANDLERS.set("channel_send_media", async (args, ctx) => {
  // 发一条媒体：授权面 → 大小闸 → 能力校验 / 降级改写 → 按通道路由上传。
  const value = args as { channel?: unknown; peerId?: unknown; path?: unknown; kind?: unknown; contextToken?: unknown } | null;
  if (typeof value?.channel !== "string") throw missingField("channel");
  if (typeof value?.peerId !== "string") throw missingField("peerId");
  if (typeof value?.path !== "string") throw missingField("path");
  const media = prepareOutbound(ctx.access, value.channel, value.path, typeof value.kind === "string" ? value.kind : null);
  await sendMediaVia(ctx.dataDir, value.channel, value.peerId, typeof value.contextToken === "string" ? value.contextToken : null, media);
  return null;
});
HANDLERS.set("channel_media_capabilities", async () => {
  // 各通道的媒体能力矩阵；渲染端启动时拉一次。
  return channelMediaCapabilities();
});
HANDLERS.set("dingtalk_register_begin", async () => {
  // 发起扫码创建应用：返回二维码链接与配对码（device_code 留在宿主内存）。
  return dingtalkRegisterBegin();
});
HANDLERS.set("dingtalk_register_poll", async (_args, ctx) => {
  // 轮询扫码结果：成功时凭证直接落盘并写进通道状态，渲染端只需刷新状态。
  return dingtalkRegisterPoll(ctx.dataDir);
});
HANDLERS.set("dingtalk_register_cancel", async () => {
  // 取消扫码创建（作废本次 device_code，不再轮询）。
  dingtalkRegisterCancel();
  return null;
});
HANDLERS.set("feishu_register_begin", async () => {
  // 发起扫码创建应用（accounts.feishu.cn 表单协议）。
  return feishuRegisterBegin();
});
HANDLERS.set("feishu_register_poll", async (_args, ctx) => {
  // 轮询扫码结果：国际版租户切域（只切一次）、slow_down 放慢间隔由本侧处理。
  return feishuRegisterPoll(ctx.dataDir);
});
HANDLERS.set("feishu_register_cancel", async () => {
  // 取消扫码创建。
  feishuRegisterCancel();
  return null;
});
HANDLERS.set("qq_register_begin", async () => {
  // 发起扫码创建机器人：本地生成 AES 密钥 → 换回 task_id（留宿主）与二维码链接。
  return qqRegisterBegin();
});
HANDLERS.set("qq_register_poll", async (_args, ctx) => {
  // 轮询绑定结果：成功时解密 AppSecret 并落盘。
  return qqRegisterPoll(ctx.dataDir);
});
HANDLERS.set("qq_register_cancel", async () => {
  // 取消绑定任务。
  qqRegisterCancel();
  return null;
});
HANDLERS.set("telegram_bot_link", async (_args, ctx) => {
  // getMe → https://t.me/<username>（渲染端拿去生成二维码）。
  return telegramBotLink(ctx.dataDir);
});

HANDLERS.set("telegram_connect", async (args, ctx) => {
  const value = args as { allowOtherSenders?: unknown } | null;
  if (typeof value?.allowOtherSenders !== "boolean") throw missingField("allowOtherSenders");
  ctx.channels.connect("telegram", value.allowOtherSenders);
  return null;
});
HANDLERS.set("telegram_disconnect", async (_args, ctx) => {
  ctx.channels.disconnect("telegram");
  return null;
});

HANDLERS.set("dingtalk_connect", async (args, ctx) => {
  const value = args as { allowOtherSenders?: unknown } | null;
  if (typeof value?.allowOtherSenders !== "boolean") throw missingField("allowOtherSenders");
  ctx.channels.connect("dingtalk", value.allowOtherSenders);
  return null;
});
HANDLERS.set("dingtalk_disconnect", async (_args, ctx) => {
  ctx.channels.disconnect("dingtalk");
  return null;
});

HANDLERS.set("discord_connect", async (args, ctx) => {
  const value = args as { allowOtherSenders?: unknown } | null;
  if (typeof value?.allowOtherSenders !== "boolean") throw missingField("allowOtherSenders");
  ctx.channels.connect("discord", value.allowOtherSenders);
  return null;
});
HANDLERS.set("discord_disconnect", async (_args, ctx) => {
  ctx.channels.disconnect("discord");
  return null;
});

HANDLERS.set("feishu_connect", async (args, ctx) => {
  const value = args as { allowOtherSenders?: unknown } | null;
  if (typeof value?.allowOtherSenders !== "boolean") throw missingField("allowOtherSenders");
  ctx.channels.connect("feishu", value.allowOtherSenders);
  return null;
});
HANDLERS.set("feishu_disconnect", async (_args, ctx) => {
  ctx.channels.disconnect("feishu");
  return null;
});

HANDLERS.set("qq_connect", async (args, ctx) => {
  const value = args as { allowOtherSenders?: unknown } | null;
  if (typeof value?.allowOtherSenders !== "boolean") throw missingField("allowOtherSenders");
  ctx.channels.connect("qq", value.allowOtherSenders);
  return null;
});
HANDLERS.set("qq_disconnect", async (_args, ctx) => {
  ctx.channels.disconnect("qq");
  return null;
});

HANDLERS.set("wechat_connect", async (args, ctx) => {
  const value = args as { allowOtherSenders?: unknown } | null;
  if (typeof value?.allowOtherSenders !== "boolean") throw missingField("allowOtherSenders");
  ctx.channels.connect("wechat", value.allowOtherSenders);
  return null;
});
HANDLERS.set("wechat_disconnect", async (_args, ctx) => {
  ctx.channels.disconnect("wechat");
  return null;
});

HANDLERS.set("wecom_connect", async (args, ctx) => {
  const value = args as { allowOtherSenders?: unknown } | null;
  if (typeof value?.allowOtherSenders !== "boolean") throw missingField("allowOtherSenders");
  ctx.channels.connect("wecom", value.allowOtherSenders);
  return null;
});
HANDLERS.set("wecom_disconnect", async (_args, ctx) => {
  ctx.channels.disconnect("wecom");
  return null;
});

// DingTalk send：通过 access_token 调 REST API
HANDLERS.set("dingtalk_send", async (args, ctx) => {
  const v = args as { peerId?: unknown; text?: unknown } | null;
  if (typeof v?.peerId !== "string") throw missingField("peerId");
  if (typeof v?.text !== "string") throw missingField("text");
  const creds = loadChannelCredentials(ctx.dataDir, "dingtalk") as { clientId?: string; clientSecret?: string } | null;
  if (!creds?.clientId || !creds?.clientSecret) throw new Error("钉钉凭证未配置");
  const tokenRes = await fetch("https://api.dingtalk.com/v1.0/oauth2/accessToken", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ appKey: creds.clientId, appSecret: creds.clientSecret }),
  });
  const { accessToken } = (await tokenRes.json()) as { accessToken: string };
  const response = await fetch(`https://api.dingtalk.com/v1.0/robot/oToMessages/batchSend`, {
    method: "POST",
    headers: { "x-acs-dingtalk-access-token": accessToken, "content-type": "application/json" },
    body: JSON.stringify({
      robotCode: creds.clientId,
      userIds: [v.peerId],
      msgKey: "sampleText",
      msgParam: JSON.stringify({ content: v.text }),
    }),
  });
  if (!response.ok) throw new Error(`钉钉 send returned ${response.status}`);
  return { ok: true };
});

// QQ send：通过 QQ Bot API
HANDLERS.set("qq_send", async (args, ctx) => {
  const v = args as { peerId?: unknown; text?: unknown } | null;
  if (typeof v?.peerId !== "string") throw missingField("peerId");
  if (typeof v?.text !== "string") throw missingField("text");
  const creds = loadChannelCredentials(ctx.dataDir, "qq") as { appId?: string; appSecret?: string } | null;
  if (!creds?.appId || !creds?.appSecret) throw new Error("QQ 凭证未配置");
  const tokenRes = await fetch("https://bots.qq.com/app/getAppAccessToken", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ appId: creds.appId, clientSecret: creds.appSecret }),
  });
  const { access_token } = (await tokenRes.json()) as { access_token: string };
  const response = await fetch(`https://api.sgroup.qq.com/v2/users/${v.peerId}/messages`, {
    method: "POST",
    headers: { authorization: `QQBot ${access_token}`, "content-type": "application/json" },
    body: JSON.stringify({ content: v.text, msg_type: 0, msg_id: "" }),
  });
  if (!response.ok) throw new Error(`QQ send returned ${response.status}`);
  return { ok: true };
});

// WeCom send：通过 WeCom Bot API
HANDLERS.set("wecom_send", async (args, ctx) => {
  const v = args as { peerId?: unknown; text?: unknown } | null;
  if (typeof v?.peerId !== "string") throw missingField("peerId");
  if (typeof v?.text !== "string") throw missingField("text");
  const creds = loadChannelCredentials(ctx.dataDir, "wecom") as { botId?: string; secret?: string } | null;
  if (!creds?.botId) throw new Error("企微凭证未配置");
  const response = await fetch(`https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=${creds.botId}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ msgtype: "text", text: { content: v.text } }),
  });
  if (!response.ok) throw new Error(`企微 send returned ${response.status}`);
  return { ok: true };
});

HANDLERS.set("check_update", async () => checkUpdate());

HANDLERS.set("llm_chat_start", async (args, ctx) => {
  const value = args as {
    baseUrl?: unknown;
    model?: unknown;
    apiKeyEnv?: unknown;
    messages?: unknown;
    reasoningEffort?: unknown;
    headers?: unknown;
    temperature?: unknown;
    maxTokens?: unknown;
    stream?: unknown;
    extraBody?: unknown;
    clientToken?: unknown;
  } | null;
  if (typeof value?.baseUrl !== "string" || typeof value?.model !== "string" || !Array.isArray(value.messages)) {
    throw new CommandError(400, "缺少参数 baseUrl / model / messages");
  }
  return ctx.llm.start({
    baseUrl: value.baseUrl,
    model: value.model,
    apiKeyEnv: typeof value.apiKeyEnv === "string" ? value.apiKeyEnv : null,
    messages: value.messages as LlmChatMessage[],
    reasoningEffort: typeof value.reasoningEffort === "string" ? value.reasoningEffort : "",
    headers: (value.headers ?? undefined) as Record<string, string> | undefined,
    temperature: typeof value.temperature === "number" ? value.temperature : null,
    maxTokens: typeof value.maxTokens === "number" ? value.maxTokens : null,
    stream: typeof value.stream === "boolean" ? value.stream : undefined,
    extraBody: value.extraBody as Record<string, unknown> | undefined,
    clientToken: typeof value.clientToken === "string" ? value.clientToken : null,
  });
});
HANDLERS.set("llm_chat_stop", async (args, ctx) => {
  const requestId = (args as { requestId?: unknown } | null)?.requestId;
  if (typeof requestId !== "number") throw new CommandError(400, "缺少参数 requestId");
  return ctx.llm.stop(requestId);
});

async function withModelGateway<T>(baseUrl: string, ctx: CommandContext, run: (gateway?: ModelGatewaySession) => Promise<T>): Promise<T> {
  const gateway = javaGatewayProvider(baseUrl) !== null ? ctx.controlPlane.openModelGateway() : undefined;
  try {
    return await run(gateway);
  } finally {
    gateway?.close();
  }
}

HANDLERS.set("llm_list_models", async (args, ctx) => {
  const value = args as { baseUrl?: unknown; apiKeyEnv?: unknown; headers?: unknown } | null;
  if (typeof value?.baseUrl !== "string") throw new CommandError(400, "缺少参数 baseUrl");
  const baseUrl = value.baseUrl;
  return withModelGateway(baseUrl, ctx, (gateway) =>
    listModels(
      {
        baseUrl,
        apiKeyEnv: typeof value.apiKeyEnv === "string" ? value.apiKeyEnv : null,
        headers: (value.headers ?? undefined) as Record<string, string> | undefined,
      },
      gateway,
    ),
  );
});
HANDLERS.set("llm_agent_probe", async (args, ctx) => {
  const value = args as (ChatRequestOptions & { baseUrl: string; apiKeyEnv?: string; headers?: Record<string, string> }) | null;
  if (typeof value?.baseUrl !== "string" || typeof value?.model !== "string") throw new CommandError(400, "缺少参数 baseUrl / model");
  return withModelGateway(value.baseUrl, ctx, (gateway) => probeAgentModel(value, gateway));
});
HANDLERS.set("llm_embed", async (args) => {
  const value = args as {
    baseUrl?: unknown;
    model?: unknown;
    apiKeyEnv?: unknown;
    headers?: unknown;
    input?: unknown;
  } | null;
  if (typeof value?.baseUrl !== "string" || typeof value?.model !== "string") {
    throw new CommandError(400, "缺少参数 baseUrl / model");
  }
  return embed({
    baseUrl: value.baseUrl,
    model: value.model,
    apiKeyEnv: typeof value.apiKeyEnv === "string" ? value.apiKeyEnv : null,
    headers: (value.headers ?? undefined) as Record<string, string> | undefined,
    input: Array.isArray(value.input) ? (value.input as string[]) : [],
  });
});
HANDLERS.set("llm_chat_complete", async (args, ctx) => {
  const value = args as {
    baseUrl?: unknown;
    model?: unknown;
    apiKeyEnv?: unknown;
    messages?: unknown;
    reasoningEffort?: unknown;
    headers?: unknown;
  } | null;
  if (typeof value?.baseUrl !== "string" || typeof value?.model !== "string" || !Array.isArray(value.messages)) {
    throw new CommandError(400, "缺少参数 baseUrl / model / messages");
  }
  const { baseUrl, model } = value;
  return withModelGateway(baseUrl, ctx, (gateway) =>
    chatComplete(
      {
        baseUrl,
        model,
        apiKeyEnv: typeof value.apiKeyEnv === "string" ? value.apiKeyEnv : null,
        messages: value.messages as LlmChatMessage[],
        reasoningEffort: typeof value.reasoningEffort === "string" ? value.reasoningEffort : "",
        headers: (value.headers ?? undefined) as Record<string, string> | undefined,
      },
      gateway,
    ),
  );
});
HANDLERS.set("llm_transcribe", async (args, ctx) => {
  const value = args as {
    baseUrl?: unknown;
    model?: unknown;
    apiKeyEnv?: unknown;
    headers?: unknown;
    path?: unknown;
    language?: unknown;
  } | null;
  if (typeof value?.baseUrl !== "string" || typeof value?.model !== "string" || typeof value?.path !== "string") {
    throw new CommandError(400, "缺少参数 baseUrl / model / path");
  }
  return transcribe(ctx.access, {
    baseUrl: value.baseUrl,
    model: value.model,
    apiKeyEnv: typeof value.apiKeyEnv === "string" ? value.apiKeyEnv : null,
    headers: (value.headers ?? undefined) as Record<string, string> | undefined,
    path: value.path,
    language: typeof value.language === "string" ? value.language : null,
  });
});

HANDLERS.set("db_automations_load", async (_args, ctx) => ctx.db.loadAutomations());
HANDLERS.set("db_automations_sync", async (args, ctx) => {
  const tasks = (args as { tasks?: unknown } | null)?.tasks;
  if (!Array.isArray(tasks)) throw new CommandError(400, "缺少参数 tasks");
  ctx.db.syncAutomations(tasks as AutomationTask[]);
  return null;
});
HANDLERS.set("db_automations_due_list", async (_args, ctx) => ctx.db.automationDueList());
HANDLERS.set("db_automations_due_finish", async (args, ctx) => {
  const value = args as { id?: unknown; status?: unknown } | null;
  if (typeof value?.id !== "number" || typeof value?.status !== "string") {
    throw new CommandError(400, "缺少参数 id / status");
  }
  return ctx.db.automationDueFinish(value.id, value.status);
});
HANDLERS.set("db_automation_runs_load", async (args, ctx) => {
  const limit = (args as { limit?: unknown } | null)?.limit;
  return ctx.db.automationRunsLoad(typeof limit === "number" ? limit : 200);
});
HANDLERS.set("db_automation_run_record", async (args, ctx) => {
  const run = (args as { run?: unknown } | null)?.run;
  if (!run || typeof run !== "object") throw new CommandError(400, "缺少参数 run");
  ctx.db.automationRunRecord(run as AutomationRunInput);
  return null;
});
HANDLERS.set("db_team_runs_load", async (_args, ctx) => ctx.db.loadTeamRuns());
HANDLERS.set("db_team_runs_sync", async (args, ctx) => {
  const runs = (args as { runs?: unknown } | null)?.runs;
  if (!Array.isArray(runs)) throw new CommandError(400, "缺少参数 runs");
  ctx.db.syncTeamRuns(runs as TeamRun[]);
  return null;
});
HANDLERS.set("db_agents_load", async (_args, ctx) => ctx.db.loadAgentProviders());
HANDLERS.set("db_agents_sync", async (args, ctx) => {
  const providers = (args as { providers?: unknown } | null)?.providers;
  if (!Array.isArray(providers)) throw new CommandError(400, "缺少参数 providers");
  ctx.db.syncAgentProviders(providers as AgentProvider[]);
  return null;
});
HANDLERS.set("acp_detect_programs", async (args) => {
  const programs = (args as { programs?: unknown } | null)?.programs;
  if (!Array.isArray(programs)) throw new CommandError(400, "缺少参数 programs");
  return detectPrograms(programs as string[]);
});
// 尚无 ACP 会话（acp_start 未迁移）：清单恒为空，形状与 Rust 一致。
HANDLERS.set("acp_list", async () => []);
HANDLERS.set("office_host_info", async (args) => {
  const envNames = ((args as { envNames?: unknown } | null)?.envNames ?? []) as string[];
  // frame origins 的完整实现需要读取 GREYWORK_FRAME_ORIGINS 配置（headless 服务端随配置放行）。
  return hostInfo([], envNames);
});

HANDLERS.set("store_sessions_load", async (args, ctx) => {
  const workspaces = ((args as { workspaces?: unknown } | null)?.workspaces ?? []) as WorkspaceDir[];
  return ctx.store.load(workspaces);
});
HANDLERS.set("store_sessions_sync", async (args, ctx) => {
  const value = args as { snapshot?: unknown; workspaces?: unknown; deletedSessionIds?: unknown } | null;
  if (!value || typeof value.snapshot !== "object" || value.snapshot === null) {
    throw new CommandError(400, "缺少参数 snapshot");
  }
  const workspaces = (value.workspaces ?? []) as WorkspaceDir[];
  const deleted = Array.isArray(value.deletedSessionIds) ? (value.deletedSessionIds as string[]) : [];
  return ctx.store.sync(value.snapshot as { sessions: unknown[]; activeSessionId: string | null }, workspaces, deleted);
});
HANDLERS.set("attachments_prune_session", async (args, ctx) => {
  const sessionId = (args as { sessionId?: unknown } | null)?.sessionId;
  if (typeof sessionId !== "string") throw new CommandError(400, "缺少参数 sessionId");
  ctx.store.pruneAttachments(sessionId);
  return null;
});
HANDLERS.set("store_sessions_relocate", async (args, ctx) => {
  const value = args as { sessionIds?: unknown; fromFolder?: unknown; toFolder?: unknown } | null;
  if (!Array.isArray(value?.sessionIds)) throw missingField("sessionIds");
  return ctx.store.relocate({
    sessionIds: value.sessionIds as string[],
    fromFolder: typeof value.fromFolder === "string" ? value.fromFolder : null,
    toFolder: typeof value.toFolder === "string" ? value.toFolder : null,
  });
});

HANDLERS.set("fs_authorize_drop_paths", async (args, ctx) => {
  const value = args as { paths?: unknown } | null;
  if (!Array.isArray(value?.paths)) throw missingField("paths");
  ctx.access.authorizeDropPaths(value.paths as string[]);
  return null;
});
HANDLERS.set("fs_authorize_picked_paths", async (args, ctx) => {
  const value = args as { paths?: unknown } | null;
  if (!Array.isArray(value?.paths)) throw missingField("paths");
  return ctx.access.authorizePickedPaths(value.paths as string[]);
});
HANDLERS.set("fs_read_sheet", async (args, ctx) => {
  const value = args as Partial<ReadSheetArgs> | null;
  if (!value || typeof value.path !== "string") throw missingField("path");
  return readSheet((raw) => ctx.access.resolveExisting(raw), {
    path: value.path,
    sheet: typeof value.sheet === "string" ? value.sheet : null,
    maxRows: typeof value.maxRows === "number" ? value.maxRows : null,
  });
});
HANDLERS.set("acp_close_session", async (args, ctx) => {
  const value = args as { handle?: unknown; sessionId?: unknown } | null;
  if (typeof value?.handle !== "number") throw missingField("handle");
  const sessionId = typeof value.sessionId === "string" ? value.sessionId : null;
  return ctx.acp.closeSession(value.handle, sessionId);
});
/* ===== 供应商密钥（第三方模型直接填 key） ===== */

HANDLERS.set("llm_secret_set", async (args) => {
  const value = args as { baseUrl?: unknown; apiKey?: unknown } | null;
  if (typeof value?.baseUrl !== "string" || value.baseUrl.trim() === "") throw missingField("baseUrl");
  if (typeof value.apiKey !== "string" || value.apiKey.trim() === "") throw missingField("apiKey");
  return setSecret(value.baseUrl, value.apiKey);
});

HANDLERS.set("llm_secret_clear", async (args) => {
  const value = args as { baseUrl?: unknown } | null;
  if (typeof value?.baseUrl !== "string" || value.baseUrl.trim() === "") throw missingField("baseUrl");
  return { cleared: clearSecret(value.baseUrl) };
});

HANDLERS.set("llm_secret_move", async (args) => {
  // 供应商改了 baseUrl：把旧地址上的密钥迁过去，省得让用户重填。
  const value = args as { from?: unknown; to?: unknown } | null;
  if (typeof value?.from !== "string" || value.from.trim() === "") throw missingField("from");
  if (typeof value?.to !== "string" || value.to.trim() === "") throw missingField("to");
  return moveSecret(value.from, value.to);
});

HANDLERS.set("llm_secret_status", async () => {
  // 只回显掩码：渲染端永远拿不到明文。
  return { items: listSecrets() };
});

HANDLERS.set("llm_agent_start", async (args, ctx) => {
  // 发起一个本机模型 agent 回合；返回请求 id（用于 llm_agent_stop）。
  const value = args as Partial<AgentStartArgs> | null;
  if (!value || typeof value.baseUrl !== "string") throw missingField("baseUrl");
  if (typeof value.model !== "string") throw missingField("model");
  if (!Array.isArray(value.messages)) throw missingField("messages");
  return ctx.llmAgent.start({
    baseUrl: value.baseUrl,
    model: value.model,
    apiKeyEnv: typeof value.apiKeyEnv === "string" ? value.apiKeyEnv : null,
    messages: value.messages as { role: string; content: unknown }[],
    reasoningEffort: typeof value.reasoningEffort === "string" ? value.reasoningEffort : null,
    headers: (value.headers ?? null) as Record<string, string> | null,
    temperature: typeof value.temperature === "number" ? value.temperature : null,
    maxTokens: typeof value.maxTokens === "number" ? value.maxTokens : null,
    maxRounds: typeof value.maxRounds === "number" ? value.maxRounds : null,
    stream: typeof value.stream === "boolean" ? value.stream : undefined,
    extraBody: value.extraBody,
    clientToken: typeof value.clientToken === "string" ? value.clientToken : null,
    // 工具的工作目录：渲染端给当前工作区根，缺省回落到授权面默认根。
    cwd: typeof value.cwd === "string" ? value.cwd : null,
    // 权限档位：read-only 不暴露写工具，workspace 每次写都要确认，full 直接放行。
    permissionTier: typeof value.permissionTier === "string" ? value.permissionTier : null,
    // 已启用的 MCP 服务器：与 ACP 会话同一份配置，宿主探测 tools/list 后注册成工具。
    mcpServers: Array.isArray(value.mcpServers) ? (value.mcpServers as AgentMcpServer[]) : null,
    // 上下文预算：渲染端可给（模型窗口小的端点），缺省由宿主取 32k。
    contextTokens: typeof value.contextTokens === "number" ? value.contextTokens : null,
    // 多供应商：主供应商失败时按顺序切换（渲染端已经把「可回退的」排好序）。
    providers: Array.isArray(value.providers) ? (value.providers as AgentProviderTarget[]) : null,
  });
});
HANDLERS.set("llm_agent_permission_respond", async (args, ctx) => {
  // 写操作确认卡的回执；optionId=null/deny 表示拒绝。
  const value = args as { requestId?: unknown; optionId?: unknown } | null;
  if (typeof value?.requestId !== "number") throw missingField("requestId");
  const optionId = typeof value.optionId === "string" ? value.optionId : null;
  const accepted = ctx.llmAgent.respondPermission(value.requestId, optionId);
  if (!accepted) throw new CommandError(404, "没有待裁决的写请求（可能已超时或回合已结束）");
  return null;
});
HANDLERS.set("llm_agent_stop", async (args, ctx) => {
  // 中止进行中的 agent 回合并回收句柄。
  const value = args as { requestId?: unknown } | null;
  if (typeof value?.requestId !== "number") throw missingField("requestId");
  ctx.llmAgent.stop(value.requestId);
  return null;
});

HANDLERS.set("db_settings_load", async (_args, ctx) => ctx.db.loadSettings());
HANDLERS.set("db_settings_sync", async (args, ctx) => {
  const settings = (args as { settings?: unknown } | null)?.settings;
  if (settings === undefined) throw new CommandError(400, "缺少参数 settings");
  ctx.db.syncSettings(settings);
  return null;
});

/* ===== 控制面接入（桌面端 ↔ back/grey） ===== */

HANDLERS.set("cloud_request", async (args, ctx) => {
  const input = args as { method?: unknown; path?: unknown; body?: unknown } | null;
  if (typeof input?.method !== "string" || typeof input.path !== "string") throw new CommandError(400, "缺少云端接口参数");
  return ctx.controlPlane.cloudRequest(input.method, input.path, input.body);
});

HANDLERS.set("cloud_upload_file", async (args, ctx) => {
  const kind = (args as { kind?: unknown } | null)?.kind;
  if (typeof kind !== "string") throw new CommandError(400, "缺少存储分类");
  return uploadWorkspaceFile(ctx.controlPlane, ctx.access, pathArg(args), kind);
});

HANDLERS.set("control_plane_status", async (_args, ctx) => ctx.controlPlane.status());

HANDLERS.set("control_plane_account", async (_args, ctx) => ctx.controlPlane.account());

HANDLERS.set("control_plane_devices", async (_args, ctx) => ctx.controlPlane.manageAccount("devices"));
HANDLERS.set("control_plane_profile_update", async (args, ctx) => {
  const value = (args as { displayName?: unknown } | null)?.displayName;
  if (typeof value !== "string") throw missingField("displayName");
  return ctx.controlPlane.manageAccount("profile", value);
});
HANDLERS.set("control_plane_device_revoke", async (args, ctx) => {
  const value = (args as { deviceId?: unknown } | null)?.deviceId;
  if (typeof value !== "string") throw missingField("deviceId");
  return ctx.controlPlane.manageAccount("revokeDevice", value);
});
HANDLERS.set("control_plane_sessions_revoke", async (_args, ctx) => ctx.controlPlane.manageAccount("revokeOthers"));

HANDLERS.set("control_plane_logout", async (_args, ctx) => {
  try {
    return await ctx.controlPlane.logout();
  } catch (error) {
    if (error instanceof ControlPlaneError) throw new CommandError(400, error.message);
    throw error;
  }
});

HANDLERS.set("control_plane_connect", async (args, ctx) => {
  const input = (args ?? {}) as Record<string, unknown>;
  const optional = (value: unknown): string | undefined => (typeof value === "string" && value.trim() !== "" ? value.trim() : undefined);
  const baseUrl = optional(input.baseUrl);
  if (!baseUrl) throw new CommandError(400, "缺少参数 baseUrl");
  try {
    return await ctx.controlPlane.configure({
      baseUrl,
      token: optional(input.token),
      email: optional(input.email),
      password: optional(input.password),
      register: input.register === true,
      displayName: optional(input.displayName),
      deviceName: optional(input.deviceName),
    });
  } catch (error) {
    // 控制面错误一律 400 + 原文：界面上直接展示「邮箱或密码不正确 / 连不上」这类原因。
    if (error instanceof ControlPlaneError) throw new CommandError(400, error.message);
    throw error;
  }
});

HANDLERS.set("control_plane_disconnect", async (_args, ctx) => {
  try {
    return ctx.controlPlane.clear();
  } catch (error) {
    if (error instanceof ControlPlaneError) throw new CommandError(409, error.message);
    throw error;
  }
});

HANDLERS.set("control_plane_run_once", async (args, ctx) => {
  const raw = (args as { limit?: unknown } | null)?.limit;
  const limit = typeof raw === "number" && Number.isFinite(raw) ? Math.min(Math.max(Math.floor(raw), 1), 50) : undefined;
  try {
    return await ctx.controlPlane.runOnce(limit);
  } catch (error) {
    if (error instanceof ControlPlaneError) throw new CommandError(400, error.message);
    throw error;
  }
});

export function isMigrated(name: string): boolean {
  return HANDLERS.has(name);
}

export function listCommands(trustedHost: boolean): CommandView[] {
  return COMMANDS.map((meta) => ({
    ...meta,
    available: !meta.desktopOnly && !isDenied(meta.name, trustedHost) && isMigrated(meta.name),
  }));
}

/** 二进制结果（原始字节走 HTTP body，不套 JSON）：`fs_read_binary` 这类命令用。 */
export class BinaryOutput {
  constructor(readonly data: Buffer) {}
}

export type CommandOutput = { kind: "json"; value: unknown } | { kind: "binary"; data: Buffer };

export class CommandError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function dispatch(name: unknown, args: unknown, ctx: CommandContext): Promise<CommandOutput> {
  if (typeof name !== "string" || name === "") {
    throw new CommandError(400, "缺少命令名");
  }
  const meta = COMMANDS.find((item) => item.name === name);
  if (!meta) {
    // 路由层先查命令表：未知命令是 404（不是参数错误 400），与 apps/server 的 run_command 一致。
    throw new CommandError(404, `未知命令: ${name}`);
  }
  if (meta.desktopOnly) {
    throw new CommandError(403, `命令 ${name} 仅桌面端可用`);
  }
  if (isDenied(name, ctx.trustedHost)) {
    throw new CommandError(403, `命令 ${name} 在服务端不可用`);
  }
  const handler = HANDLERS.get(name);
  if (!handler) {
    // 迁移期的明确信号：不是「命令不存在」，而是「这条还没搬过来」。
    throw new CommandError(501, `命令 ${name} 尚未迁移到 Node 宿主`);
  }
  try {
    const value = await handler(args, ctx);
    return value instanceof BinaryOutput ? { kind: "binary", data: value.data } : { kind: "json", value: value ?? null };
  } catch (error) {
    if (error instanceof CommandError) throw error;
    // 与 Rust 的 dispatch 同口径：命令实现失败一律 400 + 原文（前端直接展示这句）。
    throw new CommandError(400, error instanceof Error ? error.message : String(error));
  }
}
