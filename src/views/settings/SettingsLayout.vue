<script setup>
/**
 * SettingsLayout —— 设置模块的父级布局（嵌套路由出口）
 *
 * /settings 是父路由，三个子页面渲染在本组件的 <router-view> 中。
 * 这里再包一层 <keep-alive>，让三个设置子页也能缓存（meta.keepAlive）。
 * 注意：根 App.vue 的 keep-alive 缓存的是本组件（name: Settings），
 * 子页的缓存由这里的 keep-alive 负责，两层互不冲突。
 */
defineOptions({ name: 'Settings' })

import { computed } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()

const tabs = [
  { to: '/settings/general', label: '通用', desc: '时长与自动行为' },
  { to: '/settings/appearance', label: '外观', desc: '主题与强调色' },
  { to: '/settings/data', label: '数据', desc: '导入导出与清空' }
]

// 只收集设置子路由的 name（排除父级 Settings 自身）
const cachedNames = computed(() =>
  router
    .getRoutes()
    .filter((route) => route.meta?.keepAlive && route.name && route.name !== 'Settings')
    .map((route) => route.name)
)
</script>

<template>
  <div class="page settings-page">
    <div class="page__header">
      <div>
        <h1 class="page__title">设置</h1>
        <p class="page__subtitle">所有偏好自动保存在浏览器本地，刷新不丢失</p>
      </div>
    </div>

    <div class="settings-layout">
      <nav class="settings-nav" aria-label="设置分区">
        <RouterLink
          v-for="tab in tabs"
          :key="tab.to"
          :to="tab.to"
          class="settings-nav__item"
          active-class="is-active"
        >
          <span class="settings-nav__label">{{ tab.label }}</span>
          <span class="settings-nav__desc">{{ tab.desc }}</span>
        </RouterLink>
      </nav>

      <section class="card settings-content">
        <router-view v-slot="{ Component }">
          <keep-alive :include="cachedNames">
            <component :is="Component" />
          </keep-alive>
        </router-view>
      </section>
    </div>
  </div>
</template>

<style scoped>
.settings-layout {
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr);
  gap: clamp(16px, 2vw, 24px);
  align-items: start;
}

.settings-nav {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  position: sticky;
  top: calc(var(--header-height) + var(--space-4));
}

.settings-nav__item {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-md);
  border: 1px solid transparent;
  transition:
    background-color var(--duration-fast),
    border-color var(--duration-fast);
}

.settings-nav__item:hover {
  background: var(--bg-subtle);
}

.settings-nav__item.is-active {
  background: var(--accent-soft);
  border-color: color-mix(in srgb, var(--accent) 30%, transparent);
}

.settings-nav__label {
  font-size: var(--font-sm);
  font-weight: 700;
  color: var(--text);
}

.settings-nav__item.is-active .settings-nav__label {
  color: var(--accent);
}

.settings-nav__desc {
  font-size: var(--font-xs);
  color: var(--text-muted);
}

.settings-content {
  min-width: 0;
}

@media (max-width: 860px) {
  .settings-layout {
    grid-template-columns: 1fr;
  }
  .settings-nav {
    position: static;
    flex-direction: row;
    overflow-x: auto;
    padding-bottom: var(--space-2);
  }
  .settings-nav__item {
    flex-shrink: 0;
    min-width: 120px;
  }
}
</style>
