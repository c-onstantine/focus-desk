<script setup>
/**
 * BaseTag —— 标签 / 优先级徽标
 * color: neutral | accent | success | warning | danger | info
 */
defineOptions({ name: 'BaseTag' })

defineProps({
  color: {
    type: String,
    default: 'neutral',
    validator: (v) =>
      ['neutral', 'accent', 'success', 'warning', 'danger', 'info'].includes(v)
  },
  closable: { type: Boolean, default: false }
})

const emit = defineEmits(['close'])
</script>

<template>
  <span class="tag" :class="`tag--${color}`">
    <slot />
    <button
      v-if="closable"
      type="button"
      class="tag__close"
      aria-label="移除标签"
      @click.stop="emit('close')"
    >
      ×
    </button>
  </span>
</template>

<style scoped>
.tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 22px;
  padding: 0 8px;
  border-radius: var(--radius-pill);
  font-size: var(--font-xs);
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
}

.tag--neutral {
  background: var(--bg-subtle);
  color: var(--text-secondary);
}
.tag--accent {
  background: var(--accent-soft);
  color: var(--accent);
}
.tag--success {
  background: var(--success-soft);
  color: var(--success);
}
.tag--warning {
  background: var(--warning-soft);
  color: var(--warning);
}
.tag--danger {
  background: var(--danger-soft);
  color: var(--danger);
}
.tag--info {
  background: rgba(59, 130, 246, 0.12);
  color: var(--info);
}

.tag__close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  font-size: 12px;
  line-height: 1;
  color: inherit;
  opacity: 0.7;
  transition:
    opacity var(--duration-fast),
    background-color var(--duration-fast);
}
.tag__close:hover {
  opacity: 1;
  background: currentColor;
  color: var(--bg-elevated);
}
</style>
