import js from "@eslint/js";
import globals from "globals";
import pluginVue from "eslint-plugin-vue";
import { defineConfigWithVueTs, vueTsConfigs } from "@vue/eslint-config-typescript";
import prettierConfig from "eslint-config-prettier";

/**
 * Tauri 壳已移除：`@tauri-apps/*` 在本仓是彻底不存在的依赖，直接 import 只会解析失败。
 * 规则保留为「防回归」——宿主能力一律走 @greywork/host-ipc 门面。
 */
const TAURI_TRANSPORT = {
  group: ["@tauri-apps/**"],
  message: "Tauri 壳已移除：宿主能力一律经 @greywork/host-ipc 门面。",
};

/** packages 不得反向依赖 apps/*。 */
const NO_APPS_DEPENDENCY = {
  group: ["**/apps/**"],
  message: "packages 禁止反向依赖 apps/*，见 docs/architecture.md「依赖方向」。",
};

export default defineConfigWithVueTs(
  {
    ignores: [
      "**/dist/**",
      "**/coverage/**",
      "**/node_modules/**",
      "**/target/**",
      // 本地运行产物 —— 与 .prettierignore / .dockerignore 是同一批。格外要点名
      // `.pnpm-store`：历史遗留的仓库内 pnpm store（曾达 1GB / 4.7 万个哈希名文件，当前
      // pnpm 实际用的是全局 store，目录已于 2026-09 清空），行留着作保险——不排除的话
      // 万一重建，每次 lint 都要白走四万多个目录项。
      // 刻意**不含** `.vscode`：该目录有被 git 跟踪的文件（.vscode/extensions.json）。
      // `.ui-shots` 曾同在此列，2026-09-29 起随截图产物一起移出版本库，改按 .playwright* 处理。
      "**/.pnpm-store/**",
      "**/.playwright*/**",
      "**/.ui-shots/**",
      "**/logs/**",
      // 本地临时脚本（如 apps/desktop/.shots.tmp.mjs）：曾误提交，eslint 会当源码解析。
      "**/.*.tmp.*",
      "pnpm-lock.yaml",
      "apps/desktop/e2e/**",
      // 各前端的 e2e 同理：无类型、不进 tsconfig 的 project service（apps/web 与桌面端走同一条约定）。
      "apps/web/e2e/**",
      // 原样直出的静态资源（logo / vscode-icons / 首帧引导脚本）：不经打包器、也不属于
      // 任何 tsconfig 的 project service，交给 eslint 解析只会报 parsing error。
      // 位置在 workbench 包下：这批资源由**所有前端共享**（各 app 的 publicDir 都指过去，
      // 见 packages/vite-config 的默认值），不再属于某一个前端。
      "packages/workbench/public/**",
      "**/vitest.config.ts",
      "eslint.config.js",
      // 插件 worker 测试夹具（演示包目录移除后留下的两份真实 worker 代码），
      // 不是本仓源码、也不在 tsconfig project service 里
      "packages/workbench/tests/unit/plugins/fixtures/**",
      // 运维台构建产物：由 apps/admin 的 vite build 写进后端 resources（随源码入库，
      // mvn package 即自带前端）。压缩后的 JS/CSS 不属于任何 tsconfig，lint 只会报解析错。
      "back/grey/src/main/resources/static/admin/**",
      // Electron 壳的构建产物（tsc 输出到 out/、host-bundle 输出到 build/）与打包产物：
      // 不是源码，不在任何 tsconfig 里。build/ 尤其要点名 —— 它是 pnpm deploy 摊出来的
      // host-node 过期副本，lint 会拿新规则卡旧代码，报一堆假错。
      "apps/electron/out/**",
      "apps/electron/build/**",
      "apps/electron/release/**",
      // vendored 的 agent skills（markdown 文档 + 自带配置），不是本仓代码，
      // 也不在 tsconfig 的 project service 里 —— 交给 eslint 解析只会报 parsing error
      ".agents/**",
    ],
  },
  js.configs.recommended,
  pluginVue.configs["flat/recommended"],
  vueTsConfigs.recommended,
  prettierConfig,
  {
    files: ["**/*.d.ts"],
    rules: {
      "@typescript-eslint/no-empty-object-type": "off",
      "@typescript-eslint/no-explicit-any": "off",
    },
  },
  {
    files: ["**/*.mjs", "**/*.cjs", "eslint.config.js"],
    languageOptions: { globals: { ...globals.node } },
  },
  {
    files: ["**/*.mjs", "**/*.cjs", "eslint.config.js"],
    extends: [vueTsConfigs.disableTypeChecked],
  },
  {
    languageOptions: {
      parserOptions: {
        // 这些 glob 下的文件不属于任何包的 tsconfig，但仍是本仓代码，要走 lint 而不是 ignore。
        // scripts/ 有自己的 tsconfig（scripts/tsconfig.json），不能留在这里：默认项目的配额
        // 只有 8 个文件，脚本数量一多就整体报 "Too many files"。
        projectService: {
          allowDefaultProject: [
            "packages/*/vitest.config.ts",
            "apps/host-node/test-fixtures/*.mjs",
            "back/grey/src/main/resources/catalog/test-mcp/server.mjs",
          ],
        },
      },
    },
  },
  {
    files: ["**/*.vue"],
    languageOptions: {
      parserOptions: { parser: "@typescript-eslint/parser" },
    },
    rules: {
      "vue/multi-word-component-names": "off",
      "vue/require-default-prop": "off",
      "vue/no-v-html": "off",
      "vue/max-attributes-per-line": "off",
      "vue/singleline-html-element-content-newline": "off",
      "vue/html-self-closing": "off",
      "vue/html-indent": "off",
      "vue/html-closing-bracket-newline": "off",
      "vue/first-attribute-linebreak": "off",
    },
  },
  {
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      "@typescript-eslint/consistent-type-imports": ["error", { prefer: "type-imports" }],
      "no-console": "off",
      // 剪贴板只走插件：本仓三平台的 WebView（WKWebView / WebKitGTK）上 Web Clipboard API
      // 会静默 resolve 但不写入系统剪贴板，唯一可靠的是 tauri-plugin-clipboard-manager。
      // 真要在测试里 stub 它，用 eslint-disable-next-line 并写明原因。
      "no-restricted-properties": [
        "error",
        {
          object: "navigator",
          property: "clipboard",
          message:
            "剪贴板一律走 @tauri-apps/plugin-clipboard-manager：WKWebView / WebKitGTK 上 Web Clipboard API 会静默 resolve 但不写入系统剪贴板。",
        },
      ],
    },
  },
  {
    files: ["packages/agents/src/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@greywork/*", "!@greywork/core"],
              message: "领域包只允许依赖 @greywork/core，保持领域逻辑与 UI 解耦，见 docs/architecture.md「依赖方向」。",
            },
            NO_APPS_DEPENDENCY,
          ],
        },
      ],
    },
  },
  {
    files: ["packages/*/src/**"],
    // __tests__ 例外：组件测试要 mock Tauri 传输层（`vi.mock("@tauri-apps/api/core")`），
    // 断言必须落在真实边界上；生产代码没有这个豁免。
    ignores: ["packages/agents/src/**", "packages/host-ipc/src/**", "**/__tests__/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [TAURI_TRANSPORT, NO_APPS_DEPENDENCY],
        },
      ],
    },
  },
  {
    // host-ipc 正是那个允许 import Tauri 的包；但它仍不得反向依赖 apps/*。
    files: ["packages/host-ipc/src/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [NO_APPS_DEPENDENCY],
        },
      ],
    },
  },
  {
    files: ["apps/*/src/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [TAURI_TRANSPORT],
        },
      ],
    },
  },
);
