<script setup>
/**
 * AppHeader —— 顶部栏
 * 左侧：当前路由标题 + 日期；右侧：主题快捷切换（inject 主题 API）。
 */
defineOptions({ name: 'AppHeader' })

import { computed, inject } from 'vue'
import { useRoute } from 'vue-router'
import { THEME_INJECTION_KEY } from '@/composables/useTheme'

const route = useRoute()
const themeApi = inject(THEME_INJECTION_KEY)

const title = computed(() => route.meta?.title || 'FocusDesk')

const todayText = new Date().toLocaleDateString('zh-CN', {
  month: 'long',
  day: 'numeric',
  weekday: 'long'
})

const isDark = computed(() => themeApi?.resolvedTheme.value === 'dark')
</script>

<template>
  <div class="header">
    <div class="header__left">
      <h1 class="header__title">{{ title }}</h1>
      <span class="header__date">{{ todayText }}</span>
    </div>

    <div class="header__right">
      <button
        type="button"
        class="icon-btn"
        :aria-label="isDark ? '切换到亮色模式' : '切换到暗色模式'"
        :title="isDark ? '切换到亮色模式' : '切换到暗色模式'"
        @click="themeApi?.toggleTheme()"
      >
        <!-- 太阳（暗色模式下显示，点击切到亮色） -->
        <svg v-if="isDark" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="4.2" stroke="currentColor" stroke-width="1.8" />
          <path
            d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M4.9 4.9l1.7 1.7M17.4 17.4l1.7 1.7M19.1 4.9l-1.7 1.7M6.6 17.4l-1.7 1.7"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
          />
        </svg>
        <!-- 月亮（亮色模式下显示） -->
        <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M20 14.5A8.5 8.5 0 019.5 4 8.5 8.5 0 1020 14.5z"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linejoin="round"
          />
        </svg>
      </button>
    </div>
  </div>
</template>

<style scoped>
.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  gap: var(--space-4);
}

.header__left {
  display: flex;
  align-items: baseline;
  gap: var(--space-3);
  min-width: 0;
}

.header__title {
  font-size: var(--font-lg);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.header__date {
  font-size: var(--font-sm);
  color: var(--text-muted);
  white-space: nowrap;
}

.icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border-radius: var(--radius-md);
  color: var(--text-secondary);
  border: 1px solid var(--border);
  background: var(--bg-elevated);
  transition:
    color var(--duration-fast),
    border-color var(--duration-fast),
    background-color var(--duration-fast),
    transform var(--duration-fast);
}

.icon-btn:hover {
  color: var(--accent);
  border-color: var(--accent);
  background: var(--accent-soft);
  transform: translateY(-1px);
}

@media (max-width: 640px) {
  .header__date {
    display: none;
  }
}
</style>
