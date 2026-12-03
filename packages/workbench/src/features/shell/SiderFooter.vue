<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import { hasNativeShell, logout, runtimeMode } from "@greywork/host-ipc";
import ConfirmDialog from "@/features/settings/ConfirmDialog.vue";
import Icon from "@/features/shared/Icon.vue";
import GwButton from "@/features/shared/GwButton.vue";
import { appEvents } from "@/events";
import { useUserAccountStore } from "@/stores/user-account";

const { t } = useI18n();

/**
 * 左下角只留账号入口：它和「设置」都落到同一个设置弹窗（账号分区），并排两个入口
 * 只是重复。设置本身仍可从标题栏右键菜单 / 搜索打开。
 *
 * 行按钮共享残留：GwButton 的 `subtle` 变体已给出 text-dim / hover:text-foreground /
 * 焦点环 / 过渡，这里只补行特有的尺寸与左对齐；`hover:bg-panel` 覆盖变体默认的 panel-2。
 */
const rowClass = "h-[34px] w-full justify-start gap-2 px-2 text-[13px] hover:bg-panel";

/**
 * 只有**浏览器经服务端托管**时才有会话可退：桌面壳（Tauri / Electron）是本地壳，
 * 登出会把自己锁到登录门，重启前进不来；浏览器预览态没有宿主。
 *
 * 判据不能只看 `runtimeMode() === "server"` —— Electron 壳跑的正是 server 态（sidecar），
 * 但它有自己的登录流程，不归这里管。
 */
const canSignOut = computed(() => runtimeMode() === "server" && !hasNativeShell());

const account = useUserAccountStore();
/** 有会话显示显示名 / 邮箱；没有会话就明确写「未登录」，别拿入口名冒充身份。 */
const accountLabel = computed(() => {
  const user = account.session?.user;
  return user?.displayName?.trim() || user?.email || t("userAccount.signedOut");
});
const signedIn = computed(() => account.session !== null);
/** 头像占位取身份标签首字；Array.from 避免把 emoji 切成半个代理对。 */
const avatarChar = computed(() => Array.from(accountLabel.value)[0] ?? "");

/**
 * 会话可能在别的窗口过期或续期，只在挂载时刷新会让左下角一直停在旧状态。
 * 回到窗口时补一次；store 内部已有 pending 去重和 revision 防覆盖。
 */
function refreshAccount(): void {
  void account.refresh();
}
onMounted(() => {
  refreshAccount();
  window.addEventListener("focus", refreshAccount);
});
onBeforeUnmount(() => window.removeEventListener("focus", refreshAccount));

const confirmOpen = ref(false);
const signingOut = ref(false);

/**
 * 登出：`logout()` 内部无条件发出「会话失效」信号，`AuthGate` 据此重挂登录门，
 * 本组件随之被卸载 —— 所以这里不需要（也不该）自己做跳转。
 */
async function confirmSignOut(): Promise<void> {
  if (signingOut.value) return;
  signingOut.value = true;
  try {
    await logout();
  } finally {
    signingOut.value = false;
    confirmOpen.value = false;
  }
}
</script>

<template>
  <div class="flex shrink-0 flex-col gap-0.5 border-t border-line-2 p-2">
    <div class="flex items-center gap-0.5">
      <GwButton
        variant="subtle"
        radius="xl"
        :class="[rowClass, 'min-w-0 flex-1']"
        :title="accountLabel"
        data-testid="sider-account"
        @click="appEvents.emit('settings:open', { section: 'account' })"
      >
        <span class="grid size-5 shrink-0 place-items-center rounded-full bg-panel font-medium text-dim">
          <Icon v-if="!signedIn" name="user" :size="12" class="text-dim2" />
          <span v-else class="text-[10px]">{{ avatarChar }}</span>
        </span>
        <span class="truncate">{{ accountLabel }}</span>
      </GwButton>

      <GwButton
        v-if="canSignOut"
        variant="subtle"
        radius="xl"
        :class="[rowClass, 'w-auto shrink-0 justify-center px-1.5']"
        :title="t('account.signOut')"
        :aria-label="t('account.signOut')"
        data-testid="sider-signout"
        @click="confirmOpen = true"
      >
        <Icon name="logout" :size="14" />
      </GwButton>
    </div>

    <ConfirmDialog
      v-if="confirmOpen"
      :title="t('account.signOutTitle')"
      :message="t('account.signOutMessage')"
      :confirm-label="t('account.signOutConfirm')"
      :busy="signingOut"
      @confirm="confirmSignOut"
      @cancel="confirmOpen = false"
    />
  </div>
</template>
