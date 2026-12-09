<script setup>
/**
 * TimerControls —— 计时器控制按钮组
 * 纯展示 + emit：不直接操作 store，由父组件决定调用哪个 action，
 * 这是「受控组件」思路，方便复用与测试。
 */
defineOptions({ name: 'TimerControls' })

import BaseButton from '@/components/base/BaseButton.vue'

defineProps({
  phase: { type: String, default: 'idle' },
  isRunning: { type: Boolean, default: false }
})

const emit = defineEmits(['start', 'pause', 'resume', 'reset', 'skip'])
</script>

<template>
  <div class="timer-controls">
    <!-- idle：只有一个主按钮 -->
    <BaseButton v-if="phase === 'idle'" variant="primary" size="lg" @click="emit('start')">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M8 5.5v13a1 1 0 001.53.85l10.2-6.5a1 1 0 000-1.7L9.53 4.65A1 1 0 008 5.5z" />
      </svg>
      开始专注
    </BaseButton>

    <template v-else>
      <BaseButton v-if="isRunning" variant="primary" size="lg" @click="emit('pause')">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <rect x="6" y="5" width="4" height="14" rx="1.2" />
          <rect x="14" y="5" width="4" height="14" rx="1.2" />
        </svg>
        暂停
      </BaseButton>
      <BaseButton v-else variant="primary" size="lg" @click="emit('resume')">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M8 5.5v13a1 1 0 001.53.85l10.2-6.5a1 1 0 000-1.7L9.53 4.65A1 1 0 008 5.5z" />
        </svg>
        继续
      </BaseButton>

      <BaseButton variant="secondary" size="lg" @click="emit('reset')">重置</BaseButton>
      <BaseButton variant="ghost" size="lg" @click="emit('skip')">跳过</BaseButton>
    </template>
  </div>
</template>

<style scoped>
.timer-controls {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-3);
  flex-wrap: wrap;
}
</style>
