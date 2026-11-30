/**
 * 云端定时任务表单 · 结构化排期契约：
 *
 * - 循环任务不再要求用户手写 5 段 cron，而是每天 / 每周 / 每月 / 每年 / 间隔 /
 *   自定义 Cron 的 chip；保存时统一 compose 成 cronExpr 并附人类可读 schedule。
 * - 一次性任务仍以 zone 语义的 datetime-local 字符串承载，cronExpr 必须为 null。
 * - 已有 cron 用 decomposeCron 反解；解不出结构时原样落在自定义模式，不改写。
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mount, type VueWrapper } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { i18n } from "@/i18n";
import CloudTaskForm from "@/features/cloud/CloudTaskForm.vue";
import type { CloudTask, CloudTaskInput } from "@/lib/cloud-api";

const mounted: VueWrapper[] = [];
let pinia: ReturnType<typeof createPinia>;

beforeEach(() => {
  pinia = createPinia();
  setActivePinia(pinia);
  i18n.global.locale.value = "zh-CN";
});

afterEach(() => {
  while (mounted.length) {
    try {
      mounted.pop()?.unmount();
    } catch {
      // 用例内已显式卸载过。
    }
  }
  document.body.innerHTML = "";
});

function taskFixture(overrides: Partial<CloudTask> = {}): CloudTask {
  return {
    id: "t1",
    name: "日报",
    schedule: "0 9 * * *",
    cronExpr: "0 9 * * *",
    onceAt: null,
    acpProviderId: null,
    target: "客户端模型",
    intent: "生成日报",
    execution: "host",
    hostDeviceId: null,
    model: null,
    enabled: true,
    offlinePolicy: "replay",
    nextRunAt: null,
    ...overrides,
  };
}

function render(task: CloudTask | null = null): VueWrapper {
  const wrapper = mount(CloudTaskForm, {
    props: { task, hosts: [], zone: "Asia/Shanghai", saving: false },
    global: { plugins: [pinia, i18n] },
  });
  mounted.push(wrapper);
  return wrapper;
}

function saved(wrapper: VueWrapper): CloudTaskInput {
  const events = wrapper.emitted("save");
  expect(events).toHaveLength(1);
  return events![0][0] as CloudTaskInput;
}

describe("云端任务 · 结构化排期", () => {
  it("新建任务默认展示模式 chip 与可读描述，不再出现裸 cron 输入框", () => {
    const wrapper = render();

    expect(wrapper.find('[data-testid="cloud-schedule-modes"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="cloud-schedule-cron"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="cloud-schedule-mode-daily"]').attributes("aria-pressed")).toBe("true");
    expect(wrapper.find('[data-testid="cloud-schedule-description"]').text()).toBe("每天 09:00");
    expect(wrapper.find('[data-testid="cloud-schedule-preview"]').text()).toContain("接下来");
  });

  it("每天模式保存出归一 cronExpr 与人类可读 schedule", async () => {
    const wrapper = render(taskFixture({ cronExpr: null }));

    await wrapper.find("form").trigger("submit");

    const payload = saved(wrapper);
    expect(payload.cronExpr).toBe("0 9 * * *");
    expect(payload.schedule).toBe("每天 09:00");
    expect(payload.onceAt).toBeNull();
  });

  it("每周模式按选中的星期合成 cron", async () => {
    const wrapper = render(taskFixture({ cronExpr: "0 18 * * 5" }));

    expect(wrapper.find('[data-testid="cloud-schedule-mode-weekly"]').attributes("aria-pressed")).toBe("true");
    expect(wrapper.find('[data-testid="cloud-schedule-weekday-5"]').attributes("aria-pressed")).toBe("true");
    await wrapper.find('[data-testid="cloud-schedule-weekday-1"]').trigger("click");
    await wrapper.find("form").trigger("submit");

    expect(saved(wrapper).cronExpr).toBe("0 18 * * 1,5");
  });

  it("间隔表达式反解成间隔模式并回填数值", () => {
    const wrapper = render(taskFixture({ cronExpr: "*/15 * * * *" }));

    expect(wrapper.find('[data-testid="cloud-schedule-mode-interval"]').attributes("aria-pressed")).toBe("true");
    expect((wrapper.find('[data-testid="cloud-schedule-every"]').element as HTMLInputElement).value).toBe("15");
  });

  it("复杂表达式落在自定义模式并原样保留", () => {
    const wrapper = render(taskFixture({ cronExpr: "0 9 * * 1-5" }));

    expect(wrapper.find('[data-testid="cloud-schedule-mode-cron"]').attributes("aria-pressed")).toBe("true");
    expect((wrapper.find('[data-testid="cloud-schedule-cron"]').element as HTMLInputElement).value).toBe("0 9 * * 1-5");
  });

  it("一次性任务仍走 onceAt 且 cronExpr 为 null", async () => {
    const wrapper = render(taskFixture({ cronExpr: null, onceAt: "2099-01-01T09:00:00" }));

    expect(wrapper.find('[data-testid="cloud-schedule-mode-once"]').attributes("aria-pressed")).toBe("true");
    await wrapper.find("form").trigger("submit");

    const payload = saved(wrapper);
    expect(payload.cronExpr).toBeNull();
    expect(payload.onceAt).toBe("2099-01-01T09:00:00");
  });
});
