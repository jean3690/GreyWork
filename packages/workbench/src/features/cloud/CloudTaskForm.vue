<script setup lang="ts">
import { computed, reactive } from "vue";
import TimePicker from "@/features/automation/TimePicker.vue";
import { i18n } from "@/i18n";
import { type CloudHost, type CloudTask, type CloudTaskInput } from "@/lib/cloud-api";
import { composeCron, decomposeCron, describeCron, nextCronRuns, validateCron, type ScheduleSpec } from "@/lib/cron";
import { useUserAccountStore } from "@/stores/user-account";
import { formatCloudTime, type CloudTaskDraft } from "./task-draft";
const props = defineProps<{ task: CloudTask | null; hosts: CloudHost[]; zone: string; saving: boolean; draft?: CloudTaskDraft | null }>();
const emit = defineEmits<{ save: [input: CloudTaskInput]; cancel: [] }>();
const account = useUserAccountStore();
const t = i18n.global.t;

/** 云端任务必须有排期，故 `manual` 不提供给用户；空 cron 回落到「每天 09:00」。 */
type ScheduleMode = Exclude<ScheduleSpec["kind"], "manual">;
const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
const TIME_MODES = ["daily", "weekly", "monthly", "yearly"];

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

const initial = decomposeCron(props.task?.cronExpr ?? props.draft?.cron ?? null);
const initialMode: ScheduleMode = initial.kind === "manual" ? "daily" : initial.kind;
const form = reactive({
  name: props.task?.name ?? props.draft?.name ?? "",
  intent: props.task?.intent ?? props.draft?.intent ?? "",
  mode: (props.task?.onceAt || props.draft?.onceAt ? "once" : initialMode) as ScheduleMode,
  time:
    initial.kind === "daily" || initial.kind === "weekly" || initial.kind === "monthly" || initial.kind === "yearly"
      ? `${pad2(initial.hour)}:${pad2(initial.minute)}`
      : "09:00",
  weeklyDays: initial.kind === "weekly" ? [...initial.days] : [1],
  monthDay: initial.kind === "monthly" ? initial.day : 1,
  yearMonth: initial.kind === "yearly" ? initial.month : 1,
  yearDay: initial.kind === "yearly" ? initial.day : 1,
  intervalUnit: initial.kind === "interval" ? initial.unit : "minute",
  intervalEvery: initial.kind === "interval" ? initial.every : 15,
  cronText: initial.kind === "cron" ? initial.expr : (props.task?.cronExpr ?? props.draft?.cron ?? ""),
  onceAt: props.task?.onceAt?.slice(0, 16) ?? (props.draft?.onceAt ? formatCloudTime(props.draft.onceAt, props.zone) : ""),
  device:
    props.task?.hostDeviceId ??
    (props.hosts.some((host) => host.deviceId === String(account.session?.device.id)) ? String(account.session?.device.id) : ""),
  offlinePolicy: props.task?.offlinePolicy ?? "replay",
  enabled: props.task?.enabled ?? true,
  model: props.task?.model ?? "",
});

const unsupported = computed(() => props.task?.execution === "cloud" || !!props.task?.acpProviderId);
const onceInPast = computed(
  () => form.mode === "once" && form.enabled && !!form.onceAt && form.onceAt <= formatCloudTime(Date.now(), props.zone),
);

const MODES = computed<{ id: ScheduleMode; label: string }[]>(() => [
  { id: "once", label: t("automation.schedule.once") },
  { id: "daily", label: t("automation.schedule.daily") },
  { id: "weekly", label: t("automation.schedule.weekly") },
  { id: "monthly", label: t("automation.schedule.monthly") },
  { id: "yearly", label: t("automation.schedule.yearly") },
  { id: "interval", label: t("automation.schedule.interval") },
  { id: "cron", label: t("automation.schedule.custom") },
]);
const hasTimeMode = computed(() => TIME_MODES.includes(form.mode));
const intervalMax = computed(() => (form.intervalUnit === "minute" ? 59 : 23));

const parsedTime = computed(() => {
  const [hourText, minuteText] = form.time.split(":");
  const hour = Number(hourText);
  const minute = Number(minuteText);
  return {
    hour: Number.isInteger(hour) && hour >= 0 && hour <= 23 ? hour : 9,
    minute: Number.isInteger(minute) && minute >= 0 && minute <= 59 ? minute : 0,
  };
});

/** 结构化输入 → 统一到 5 段 cron；一次性任务 compose 出 null，由 onceAt 承载。 */
const currentSpec = computed<ScheduleSpec>(() => {
  switch (form.mode) {
    case "once":
      return { kind: "once", at: 0 };
    case "daily":
      return { kind: "daily", ...parsedTime.value };
    case "weekly":
      return { kind: "weekly", days: form.weeklyDays, ...parsedTime.value };
    case "monthly":
      return { kind: "monthly", day: form.monthDay, ...parsedTime.value };
    case "yearly":
      return { kind: "yearly", month: form.yearMonth, day: form.yearDay, ...parsedTime.value };
    case "interval":
      return { kind: "interval", unit: form.intervalUnit, every: form.intervalEvery };
    case "cron":
      return { kind: "cron", expr: form.cronText };
  }
});
const cronExpr = computed(() => composeCron(currentSpec.value));
const cronError = computed(() => (cronExpr.value === null ? null : validateCron(cronExpr.value)));
const cronProblem = computed(() => form.mode !== "once" && (cronExpr.value === null || cronError.value !== null));
const description = computed(() => (cronExpr.value === null ? null : (describeCron(cronExpr.value) ?? cronExpr.value)));
const errorText = computed(() => {
  const error = cronError.value;
  if (!error) return "";
  const params = { ...error, field: error.field ? t(`automation.cron.field.${error.field}`) : "" };
  return t(`automation.cron.${error.messageKey}`, params);
});
const nextRunsText = computed(() => {
  if (cronExpr.value === null || cronError.value !== null) return "";
  return nextCronRuns(cronExpr.value, new Date(), 3)
    .map((run) =>
      run.toLocaleString(i18n.global.locale.value, { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }),
    )
    .join(" · ");
});

const valid = computed(
  () =>
    !unsupported.value &&
    !!form.name.trim() &&
    !!form.intent.trim() &&
    (form.mode === "once" ? !!form.onceAt && !onceInPast.value : cronExpr.value !== null && cronError.value === null),
);

function toggleDay(day: number): void {
  form.weeklyDays = form.weeklyDays.includes(day) ? form.weeklyDays.filter((value) => value !== day) : [...form.weeklyDays, day];
}

/** 步进超过字段上限会退化成「每整点」，与用户意图不符；失焦/切换单位时夹回合法区间。 */
function clampEvery(): void {
  const parsed = Math.round(Number(form.intervalEvery));
  form.intervalEvery = Number.isFinite(parsed) ? Math.min(intervalMax.value, Math.max(1, parsed)) : 1;
}

function save(): void {
  if (!valid.value) return;
  emit("save", {
    name: form.name.trim(),
    intent: form.intent.trim(),
    schedule: form.mode === "once" ? form.onceAt : (description.value ?? cronExpr.value ?? ""),
    cronExpr: form.mode === "once" ? null : cronExpr.value,
    onceAt: form.mode === "once" ? form.onceAt + ":00" : null,
    execution: "host",
    hostDeviceId: form.device || null,
    offlinePolicy: form.offlinePolicy,
    enabled: form.enabled,
    acpProviderId: null,
    target: "客户端模型",
    model: form.model.trim() || null,
  });
}
const fieldClass = "w-full rounded-[calc(6px*var(--gw-radius-scale))] border border-line bg-panel px-3 py-2 text-[12px] text-foreground";
const smallFieldClass = "rounded-[calc(6px*var(--gw-radius-scale))] border border-line bg-panel px-2 py-1 text-[12px] text-foreground";
</script>

<template>
  <form class="mb-5 space-y-3 rounded-[calc(8px*var(--gw-radius-scale))] border border-line bg-panel p-4" @submit.prevent="save">
    <h3 class="text-[14px] font-semibold text-foreground">{{ task ? "编辑云端任务" : "新建云端任务" }}</h3>
    <p v-if="unsupported" role="alert" class="text-[12px] text-dim">
      此任务使用云端或 ACP 执行，请在原创建端编辑。这里不会覆盖其执行配置。
    </p>
    <label class="block text-[12px] text-dim"
      >任务名称<input v-model="form.name" :class="fieldClass" class="mt-1" maxlength="128" data-testid="cloud-task-name" required
    /></label>
    <label class="block text-[12px] text-dim"
      >执行指令<textarea v-model="form.intent" :class="fieldClass" class="mt-1" rows="3" data-testid="cloud-task-intent" required />
    </label>

    <div>
      <span class="text-[12px] text-dim">排期</span>
      <div class="mt-1 flex flex-wrap gap-1" data-testid="cloud-schedule-modes">
        <button
          v-for="option in MODES"
          :key="option.id"
          type="button"
          class="h-7 cursor-pointer rounded-[calc(7px*var(--gw-radius-scale))] border px-2.5 text-[11.5px] transition-colors"
          :class="
            form.mode === option.id
              ? 'border-accent bg-panel-2 text-foreground'
              : 'border-line bg-panel-2 text-dim hover:border-line-2 hover:text-foreground'
          "
          :aria-pressed="form.mode === option.id"
          :data-testid="`cloud-schedule-mode-${option.id}`"
          @click="form.mode = option.id"
        >
          {{ option.label }}
        </button>
      </div>
    </div>

    <label v-if="form.mode === 'once'" class="block text-[12px] text-dim"
      >{{ t("automation.schedule.date") }}（{{ zone }}）<input
        v-model="form.onceAt"
        type="datetime-local"
        :class="fieldClass"
        class="mt-1"
        required
    /></label>

    <div v-else-if="hasTimeMode" class="flex flex-wrap items-center gap-2">
      <template v-if="form.mode === 'weekly'">
        <span class="text-[12px] text-dim">{{ t("automation.schedule.weekdays") }}</span>
        <button
          v-for="day in WEEKDAY_ORDER"
          :key="day"
          type="button"
          class="size-7 cursor-pointer rounded-[calc(7px*var(--gw-radius-scale))] border text-[11px] transition-colors"
          :class="
            form.weeklyDays.includes(day)
              ? 'border-accent bg-panel-2 text-foreground'
              : 'border-line bg-panel text-dim hover:border-line-2 hover:text-foreground'
          "
          :aria-pressed="form.weeklyDays.includes(day)"
          :data-testid="`cloud-schedule-weekday-${day}`"
          @click="toggleDay(day)"
        >
          {{ t(`automation.cron.weekdayShort.${day}`) }}
        </button>
      </template>
      <template v-if="form.mode === 'monthly'">
        <span class="text-[12px] text-dim">{{ t("automation.schedule.monthDay") }}</span>
        <input v-model.number="form.monthDay" type="number" min="1" max="31" :class="smallFieldClass" class="w-16" />
      </template>
      <template v-if="form.mode === 'yearly'">
        <span class="text-[12px] text-dim">{{ t("automation.schedule.date") }}</span>
        <input v-model.number="form.yearMonth" type="number" min="1" max="12" :class="smallFieldClass" class="w-16" />
        <span class="text-[12px] text-dim">月</span>
        <input v-model.number="form.yearDay" type="number" min="1" max="31" :class="smallFieldClass" class="w-16" />
        <span class="text-[12px] text-dim">日</span>
      </template>
      <span class="text-[12px] text-dim">{{ t("automation.schedule.time") }}</span>
      <TimePicker v-model="form.time" test-id="cloud-schedule-time" />
    </div>

    <div v-else-if="form.mode === 'interval'" class="flex items-center gap-2">
      <span class="text-[12px] text-dim">{{ t("automation.schedule.every") }}</span>
      <input
        v-model.number="form.intervalEvery"
        type="number"
        min="1"
        :max="intervalMax"
        :class="smallFieldClass"
        class="w-16"
        data-testid="cloud-schedule-every"
        @blur="clampEvery"
      />
      <select v-model="form.intervalUnit" :class="smallFieldClass" data-testid="cloud-schedule-unit" @change="clampEvery">
        <option value="minute">{{ t("automation.schedule.unitMinute") }}</option>
        <option value="hour">{{ t("automation.schedule.unitHour") }}</option>
      </select>
    </div>

    <label v-else class="block text-[12px] text-dim"
      >Cron 表达式<input
        v-model="form.cronText"
        :class="fieldClass"
        class="mt-1 font-mono"
        :placeholder="t('automation.schedule.cronPlaceholder')"
        data-testid="cloud-schedule-cron"
      />
    </label>

    <div
      class="rounded-[calc(10px*var(--gw-radius-scale))] border border-line bg-panel-2 px-2.5 py-2 text-[11px] leading-relaxed"
      data-testid="cloud-schedule-preview"
    >
      <template v-if="form.mode === 'once'">
        <p v-if="!form.onceAt" class="text-destructive">{{ t("automation.schedule.pickDate") }}</p>
        <p v-else-if="onceInPast" class="text-destructive">{{ t("automation.schedule.onceInPast") }}</p>
        <p v-else class="text-foreground">{{ form.onceAt.replace("T", " ") }} · {{ zone }}</p>
      </template>
      <template v-else>
        <p v-if="cronProblem" class="text-destructive" data-testid="cloud-schedule-error">
          {{ cronExpr === null ? t("automation.schedule.pickWeekday") : errorText }}
        </p>
        <p v-else class="flex items-center gap-2 text-foreground">
          <span data-testid="cloud-schedule-description">{{ description }}</span>
          <code class="shrink-0 rounded-[calc(5px*var(--gw-radius-scale))] bg-panel px-1.5 py-0.5 font-mono text-[10.5px] text-dim2">{{
            cronExpr
          }}</code>
        </p>
        <p v-if="!cronProblem" class="mt-0.5 text-dim2">
          {{ nextRunsText ? t("automation.schedule.nextRuns", { runs: nextRunsText }) : t("automation.schedule.neverFires") }}
        </p>
      </template>
    </div>

    <div class="grid gap-3 sm:grid-cols-2">
      <label class="text-[12px] text-dim"
        >执行设备<select v-model="form.device" :class="fieldClass" class="mt-1" data-testid="cloud-task-device">
          <option value="">任意在线设备（仅一个执行）</option>
          <option v-for="host in hosts" :key="host.deviceId" :value="host.deviceId">
            {{ host.name }} · {{ host.alive ? "在线" : "离线" }}
          </option>
        </select></label
      >
      <label class="text-[12px] text-dim"
        >设备离线时<select v-model="form.offlinePolicy" :class="fieldClass" class="mt-1" data-testid="cloud-task-offline-policy">
          <option value="replay">上线后补跑</option>
          <option value="skip">离线跳过，并保留记录</option>
        </select></label
      >
    </div>
    <label class="block text-[12px] text-dim"
      >模型（可选，留空使用设备默认模型）<input v-model="form.model" :class="fieldClass" class="mt-1" maxlength="128"
    /></label>
    <label class="flex items-center gap-2 text-[12px] text-dim"><input v-model="form.enabled" type="checkbox" />保存后启用</label>
    <p class="text-[11px] text-dim2">
      服务器按 {{ zone }} 排期，客户端宿主执行本机 OpenAI 兼容模型的单轮请求，不使用工具或
      ACP。选择“补跑”会保留每个到期任务；执行设备需要保持 GreyWork 运行。“接下来”按浏览器本地时间展示。
    </p>
    <div class="flex justify-end gap-3">
      <button type="button" class="text-[12px] text-dim" :disabled="saving" @click="emit('cancel')">取消</button>
      <button
        type="submit"
        class="rounded-[calc(6px*var(--gw-radius-scale))] bg-cyan/15 px-4 py-2 text-[12px] text-cyan disabled:opacity-40"
        :disabled="!valid || saving"
      >
        {{ saving ? "保存中…" : "保存到云端" }}
      </button>
    </div>
  </form>
</template>
