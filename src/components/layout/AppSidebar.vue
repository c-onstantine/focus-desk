<script setup>
/**
 * AppSidebar —— 侧边导航
 * 桌面端：左侧固定栏；移动端（<=900px）：通过 CSS 变为底部 Tab 栏，
 * 同一份 RouterLink 结构，不写两套模板。
 */
defineOptions({ name: 'AppSidebar' })

const links = [
  {
    to: '/',
    label: '今日专注',
    icon: ['M12 3a9 9 0 100 18 9 9 0 000-18z', 'M12 7v5l3.5 2']
  },
  {
    to: '/tasks',
    label: '任务管理',
    icon: ['M9 6h11M9 12h11M9 18h11', 'M4.5 6l1 1 2-2.2M4.5 12l1 1 2-2.2M4.5 18l1 1 2-2.2']
  },
  {
    to: '/stats',
    label: '专注统计',
    icon: ['M4 20V10M10 20V4M16 20v-7M22 20H2']
  },
  {
    to: '/settings',
    label: '设置',
    icon: [
      'M12 15a3 3 0 100-6 3 3 0 000 6z',
      'M19.4 15a1.7 1.7 0 00.34 1.87l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.7 1.7 0 00-1.87-.34 1.7 1.7 0 00-1.03 1.56V21a2 2 0 11-4 0v-.09a1.7 1.7 0 00-1.11-1.56 1.7 1.7 0 00-1.87.34l-.06.06a2 2 0 11-2.83-2.83l.06-.06A1.7 1.7 0 004.6 15a1.7 1.7 0 00-1.56-1.03H3a2 2 0 110-4h.09A1.7 1.7 0 004.6 9a1.7 1.7 0 00-.34-1.87l-.06-.06a2 2 0 112.83-2.83l.06.06A1.7 1.7 0 009 4.6a1.7 1.7 0 001.03-1.56V3a2 2 0 114 0v.09A1.7 1.7 0 0015 4.6a1.7 1.7 0 001.87-.34l.06-.06a2 2 0 112.83 2.83l-.06.06A1.7 1.7 0 0019.4 9c.24.58.8.97 1.56 1.03H21a2 2 0 110 4h-.09a1.7 1.7 0 00-1.51 1.03z'
    ]
  }
]
</script>

<template>
  <aside class="sidebar">
    <RouterLink to="/" class="sidebar__brand">
      <span class="sidebar__logo" aria-hidden="true">
        <svg width="22" height="22" viewBox="0 0 64 64">
          <circle cx="32" cy="34" r="18" fill="none" stroke="currentColor" stroke-width="6" />
          <path d="M32 24v10l7 5" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" />
          <rect x="25" y="8" width="14" height="6" rx="3" fill="currentColor" />
        </svg>
      </span>
      <span class="sidebar__name">FocusDesk</span>
    </RouterLink>

    <nav class="sidebar__nav" aria-label="主导航">
      <RouterLink
        v-for="link in links"
        :key="link.to"
        :to="link.to"
        class="nav-item"
        active-class="nav-item--active"
      >
        <svg class="nav-item__icon" width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            v-for="(d, i) in link.icon"
            :key="i"
            :d="d"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
        <span class="nav-item__label">{{ link.label }}</span>
      </RouterLink>
    </nav>

    <div class="sidebar__footer">
      <span class="sidebar__version">v1.0 · 本地优先</span>
    </div>
  </aside>
</template>

<style scoped>
.sidebar {
  position: sticky;
  top: 0;
  height: 100vh;
  height: 100dvh;
  display: flex;
  flex-direction: column;
  padding: var(--space-5) var(--space-3);
  background: var(--bg-elevated);
  border-right: 1px solid var(--border);
  z-index: 60;
}

.sidebar__brand {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-2) var(--space-3) var(--space-5);
  font-weight: 800;
  font-size: var(--font-lg);
  letter-spacing: -0.02em;
}

.sidebar__logo {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border-radius: var(--radius-md);
  color: #fff;
  background: linear-gradient(135deg, var(--accent), var(--accent-strong));
  box-shadow: 0 6px 16px color-mix(in srgb, var(--accent) 35%, transparent);
}

.sidebar__nav {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  flex: 1;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: 10px var(--space-3);
  border-radius: var(--radius-md);
  color: var(--text-secondary);
  font-size: var(--font-sm);
  font-weight: 600;
  transition:
    background-color var(--duration-fast),
    color var(--duration-fast),
    transform var(--duration-fast);
}

.nav-item:hover {
  background: var(--bg-subtle);
  color: var(--text);
}

.nav-item--active {
  background: var(--accent-soft);
  color: var(--accent);
}

.nav-item--active::before {
  content: '';
  position: absolute;
  left: 0;
  width: 3px;
  height: 20px;
  border-radius: 0 3px 3px 0;
  background: var(--accent);
}

.nav-item {
  position: relative;
}

.sidebar__footer {
  padding: var(--space-3);
  border-top: 1px solid var(--border);
}

.sidebar__version {
  font-size: var(--font-xs);
  color: var(--text-muted);
}

/* 移动端：侧边栏变底部 Tab 栏 */
@media (max-width: 900px) {
  .sidebar {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    top: auto;
    height: auto;
    flex-direction: row;
    align-items: center;
    padding: var(--space-2) var(--space-2) calc(var(--space-2) + env(safe-area-inset-bottom));
    border-right: none;
    border-top: 1px solid var(--border);
    background: color-mix(in srgb, var(--bg-elevated) 92%, transparent);
    backdrop-filter: blur(12px);
  }

  .sidebar__brand,
  .sidebar__footer {
    display: none;
  }

  .sidebar__nav {
    flex-direction: row;
    justify-content: space-around;
    width: 100%;
  }

  .nav-item {
    flex-direction: column;
    gap: 2px;
    padding: 6px 10px;
    font-size: 11px;
  }

  .nav-item--active::before {
    display: none;
  }
}
</style>
