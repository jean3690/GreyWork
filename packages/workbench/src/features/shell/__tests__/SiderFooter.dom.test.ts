// 侧栏底部账户行：身份展示 + 服务端态登出。
//
// 登出按钮只在**浏览器经服务端托管**时出现：桌面壳（Tauri / Electron）是本地壳，
// 登出会把自己锁到登录门；浏览器预览态没有宿主。注意 Electron 壳跑的也是 `server` 态
// （命令经 sidecar），所以判据必须同时看 `hasNativeShell()`。
// 点击走二次确认，确认后调 host-ipc 的 logout() —— 后者内部会发「会话失效」信号，
// AuthGate 据此重挂登录门，所以本组件不做任何跳转。
//
// 弹层被 Portal 到 body，弹层相关断言一律查 document.body。
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { createPinia } from "pinia";

const host = vi.hoisted(() => ({
  runtimeMode: vi.fn<() => string>(() => "server"),
  hasNativeShell: vi.fn<() => boolean>(() => false),
  hasHostCommands: vi.fn<() => boolean>(() => false),
  invoke: vi.fn<(command: string, args?: Record<string, unknown>) => Promise<unknown>>(() => Promise.resolve({})),
  logout: vi.fn(() => Promise.resolve()),
}));

vi.mock("@greywork/host-ipc", () => ({
  runtimeMode: host.runtimeMode,
  hasNativeShell: host.hasNativeShell,
  logout: host.logout,
  declareFront: () => undefined,
  hasHostCommands: host.hasHostCommands,
  invoke: host.invoke,
}));

import SiderFooter from "@/features/shell/SiderFooter.vue";
import { i18n } from "@/i18n";
import { appEvents } from "@/events";

const mounted: VueWrapper[] = [];

async function mountFooter(): Promise<VueWrapper> {
  const wrapper = mount(SiderFooter, {
    global: { plugins: [createPinia(), i18n] },
    attachTo: document.body,
  });
  mounted.push(wrapper);
  await flushPromises();
  return wrapper;
}

/** 控制面账号返回：默认未登录，传入 displayName 表示已登录。 */
function accountPayload(displayName: string | null) {
  return {
    status: {
      configured: true,
      source: "file",
      baseUrl: "http://localhost:8080",
      email: "alice@example.com",
      registered: true,
      tickSecs: 30,
      lastHeartbeatAt: null,
      lastClaimAt: null,
      lastError: null,
      lastOutcome: null,
    },
    session:
      displayName === null
        ? null
        : {
            user: { id: "1", email: "alice@example.com", displayName, role: "user" },
            device: { id: "d1", name: "Test", platform: "linux" },
          },
    error: null,
  };
}

/** 确认弹层里的按钮，按渲染顺序：[取消, 确认]。 */
function confirmButtons(): HTMLButtonElement[] {
  const content = document.body.querySelector<HTMLElement>('[data-slot="alert-dialog-content"]');
  if (!content) throw new Error("未渲染出确认弹层");
  return [...content.querySelectorAll<HTMLButtonElement>("button")];
}

beforeEach(() => {
  host.runtimeMode.mockReturnValue("server");
  host.hasNativeShell.mockReturnValue(false);
  host.hasHostCommands.mockReturnValue(false);
  host.invoke.mockClear();
  host.logout.mockClear();
});

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.innerHTML = "";
});

describe("SiderFooter · 账户行", () => {
  it("未登录时显示「未登录」并用用户图标占位", async () => {
    const wrapper = await mountFooter();
    const row = wrapper.get('[data-testid="sider-account"]');

    const opened = vi.fn();
    const off = appEvents.on("settings:open", opened);
    expect(row.text()).toContain("未登录");
    expect(row.find("svg").exists()).toBe(true);
    await row.trigger("click");
    expect(opened).toHaveBeenCalledWith({ section: "account" });
    off();
  });

  it("登录后显示用户名", async () => {
    host.hasHostCommands.mockReturnValue(true);
    host.invoke.mockResolvedValueOnce(accountPayload("Alice"));

    const wrapper = await mountFooter();

    const row = wrapper.get('[data-testid="sider-account"]');
    expect(row.text()).toContain("Alice");
    expect(row.attributes("title")).toBe("Alice");
  });

  it("显示名为空白时回退邮箱", async () => {
    host.hasHostCommands.mockReturnValue(true);
    host.invoke.mockResolvedValueOnce(accountPayload("   "));

    const wrapper = await mountFooter();

    expect(wrapper.get('[data-testid="sider-account"]').text()).toContain("alice@example.com");
  });

  it("窗口重新获得焦点时刷新账号", async () => {
    host.hasHostCommands.mockReturnValue(true);
    host.invoke.mockResolvedValueOnce(accountPayload(null)).mockResolvedValueOnce(accountPayload("Alice"));

    const wrapper = await mountFooter();
    expect(wrapper.get('[data-testid="sider-account"]').text()).toContain("未登录");

    window.dispatchEvent(new Event("focus"));
    await flushPromises();

    expect(wrapper.get('[data-testid="sider-account"]').text()).toContain("Alice");
  });

  it("不再重复渲染设置入口：账号入口本身就会打开设置", async () => {
    const wrapper = await mountFooter();

    expect(wrapper.find('[data-testid="sider-settings"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="sider-account"]').exists()).toBe(true);
  });
});

describe("SiderFooter · 登出", () => {
  it("服务端态给出登出按钮", async () => {
    const wrapper = await mountFooter();
    const button = wrapper.get('[data-testid="sider-signout"]');

    expect(button.attributes("aria-label")).toBe("登出");
  });

  it("桌面端与浏览器预览态不给登出按钮", async () => {
    for (const mode of ["desktop", "browser-preview"]) {
      host.runtimeMode.mockReturnValue(mode);
      const wrapper = await mountFooter();

      expect(wrapper.find('[data-testid="sider-signout"]').exists()).toBe(false);
      // 账户行本身仍在：身份展示与「有没有会话可退」是两回事。
      expect(wrapper.find('[data-testid="sider-account"]').exists()).toBe(true);
      wrapper.unmount();
    }
  });

  it("Electron 壳（server 态 + 原生壳）不给登出按钮：登出会把自己锁到登录门", async () => {
    host.runtimeMode.mockReturnValue("server");
    host.hasNativeShell.mockReturnValue(true);
    const wrapper = await mountFooter();

    expect(wrapper.find('[data-testid="sider-signout"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="sider-account"]').exists()).toBe(true);
  });

  it("点登出先二次确认，确认后才调 logout()", async () => {
    const wrapper = await mountFooter();

    await wrapper.get('[data-testid="sider-signout"]').trigger("click");
    await flushPromises();

    expect(host.logout).not.toHaveBeenCalled();
    expect(document.body.textContent).toContain("确认登出？");

    confirmButtons()[1].click();
    await flushPromises();

    expect(host.logout).toHaveBeenCalledTimes(1);
  });

  it("取消不发 logout()，并关掉弹层", async () => {
    const wrapper = await mountFooter();

    await wrapper.get('[data-testid="sider-signout"]').trigger("click");
    await flushPromises();
    confirmButtons()[0].click();
    await flushPromises();

    expect(host.logout).not.toHaveBeenCalled();
    expect(document.body.querySelector('[data-slot="alert-dialog-content"]')).toBeNull();
  });
});
