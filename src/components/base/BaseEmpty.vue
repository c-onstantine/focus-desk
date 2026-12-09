<script setup>
/**
 * BaseEmpty —— 空状态占位
 * 用法：<BaseEmpty title="还没有任务" description="..." ><BaseButton>新建</BaseButton></BaseEmpty>
 */
defineOptions({ name: 'BaseEmpty' })

defineProps({
  title: { type: String, default: '暂无数据' },
  description: { type: String, default: '' }
})
</script>

<template>
  <div class="empty">
    <div class="empty__icon" aria-hidden="true">
      <slot name="icon">
        <svg width="56" height="56" viewBox="0 0 64 64" fill="none">
          <rect x="10" y="14" width="44" height="40" rx="8" stroke="currentColor" stroke-width="3" />
          <path d="M22 14v-4a4 4 0 014-4h12a4 4 0 014 4v4" stroke="currentColor" stroke-width="3" />
          <path d="M22 32h20M22 42h12" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
        </svg>
      </slot>
    </div>
    <p class="empty__title">{{ title }}</p>
    <p v-if="description" class="empty__desc">{{ description }}</p>
    <div v-if="$slots.default" class="empty__action">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: var(--space-7) var(--space-5);
  color: var(--text-muted);
}

.empty__icon {
  color: var(--border-strong);
  margin-bottom: var(--space-4);
}

.empty__title {
  font-size: var(--font-md);
  font-weight: 600;
  color: var(--text-secondary);
}

.empty__desc {
  margin-top: var(--space-2);
  font-size: var(--font-sm);
  max-width: 320px;
}

.empty__action {
  margin-top: var(--space-5);
}
</style>
