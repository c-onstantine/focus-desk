<script setup>
/**
 * NotFoundView —— 404 兜底页（路由表 /:pathMatch(.*)*）
 */
defineOptions({ name: 'NotFound' })

import BaseButton from '@/components/base/BaseButton.vue'
</script>

<template>
  <div class="page not-found">
    <div class="not-found__code mono">404</div>
    <h1 class="not-found__title">页面走丢了</h1>
    <p class="not-found__desc">你访问的路径不存在，可能链接已过期或地址有误。</p>
    <RouterLink to="/">
      <BaseButton variant="primary" size="lg">回到今日专注</BaseButton>
    </RouterLink>
  </div>
</template>

<style scoped>
.not-found {
  min-height: 70vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: var(--space-3);
}

.not-found__code {
  font-size: 96px;
  font-weight: 800;
  line-height: 1;
  background: linear-gradient(135deg, var(--accent), var(--accent-strong));
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.not-found__title {
  font-size: var(--font-xl);
}

.not-found__desc {
  color: var(--text-muted);
  margin-bottom: var(--space-4);
}
</style>
