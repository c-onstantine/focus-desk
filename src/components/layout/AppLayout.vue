<script setup>
/**
 * AppLayout —— 应用整体骨架
 *
 * 演示「具名插槽」：
 * - #header：顶部栏（AppHeader）
 * - 默认插槽：页面主体（router-view）
 * - #footer：可选页脚
 *
 * 侧边栏 AppSidebar 由布局内部组装，页面组件只负责填充内容区，
 * 这是「布局组件 + 页面组件」分层的典型做法。
 */
defineOptions({ name: 'AppLayout' })

import AppSidebar from './AppSidebar.vue'
</script>

<template>
  <div class="shell">
    <AppSidebar />

    <div class="shell__main">
      <header class="shell__header">
        <slot name="header" />
      </header>

      <main class="shell__content">
        <slot />
      </main>

      <footer v-if="$slots.footer" class="shell__footer">
        <slot name="footer" />
      </footer>
    </div>
  </div>
</template>

<style scoped>
.shell {
  display: grid;
  grid-template-columns: var(--sidebar-width) minmax(0, 1fr);
  min-height: 100vh;
  min-height: 100dvh;
}

.shell__main {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

.shell__header {
  position: sticky;
  top: 0;
  z-index: 50;
  min-height: var(--header-height);
  display: flex;
  align-items: center;
  padding: 0 clamp(16px, 3vw, 40px);
  background: color-mix(in srgb, var(--bg) 82%, transparent);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--border);
}

.shell__content {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.shell__footer {
  padding: var(--space-4) clamp(16px, 3vw, 40px);
  border-top: 1px solid var(--border);
  color: var(--text-muted);
  font-size: var(--font-xs);
}

/* 移动端：侧边栏变为底部导航，主区全宽 */
@media (max-width: 900px) {
  .shell {
    grid-template-columns: 1fr;
  }
  .shell__header {
    padding: 0 var(--space-4);
  }
  /* AppSidebar 在该断点变为 position:fixed 的底部 Tab（实测高约 69px，
     另加 env(safe-area-inset-bottom)）；主内容区预留等高底部空间，
     否则滚到页底时最后一张卡片会被固定 Tab 永久遮挡 */
  .shell__content {
    padding-bottom: calc(69px + env(safe-area-inset-bottom));
  }
}
</style>
