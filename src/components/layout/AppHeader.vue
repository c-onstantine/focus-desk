<script setup>
/**
 * AppHeader —— 顶部栏
 * 左侧：面包屑（品牌 / 当前路由）+ 日期；右侧：主题快捷切换（inject 主题 API）。
 * 页面主标题统一由各视图内的 .page__header > h1 承担，顶栏只做导航上下文，避免重复。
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
      <!-- 移动端顶栏只显示品牌，页面标题交给视图内 H1，避免重复 -->
      <span class="header__brand-mobile">FocusDesk</span>
      <nav class="header__crumb" aria-label="面包屑导航">
        <RouterLink to="/" class="header__crumb-home">FocusDesk</RouterLink>
        <span class="header__crumb-sep" aria-hidden="true">/</span>
        <span class="header__crumb-current">{{ title }}</span>
      </nav>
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

.header__brand-mobile {
  display: none;
  font-size: var(--font-lg);
  font-weight: 800;
  letter-spacing: -0.02em;
  white-space: nowrap;
}

.header__crumb {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  font-size: var(--font-sm);
  white-space: nowrap;
}

.header__crumb-home {
  color: var(--text-muted);
  font-weight: 600;
  transition: color var(--duration-fast) var(--ease-out);
}

.header__crumb-home:hover {
  color: var(--accent);
}

.header__crumb-sep {
  color: var(--border-strong);
  user-select: none;
}

.header__crumb-current {
  color: var(--text);
  font-weight: 700;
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

/* 移动端：侧边栏变为底部 Tab，顶栏空间有限，隐藏面包屑与日期，改为显示品牌名 */
@media (max-width: 900px) {
  .header__brand-mobile {
    display: inline-block;
  }

  .header__crumb,
  .header__date {
    display: none;
  }
}
</style>
