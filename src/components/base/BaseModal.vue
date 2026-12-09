<script setup>
/**
 * BaseModal —— 基于 Teleport 的模态弹窗
 *
 * 关键知识点：
 * - <Teleport to="body"> 把弹窗 DOM 传送到 <body> 下，
 *   避免被父级 overflow:hidden / transform / z-index 裁切或层叠上下文限制；
 * - v-model:open 控制显隐（具名 v-model）；
 * - 打开时锁定 body 滚动，Esc / 点击遮罩关闭；
 * - 配合 <Transition name="modal"> 做进出场动画（样式在 main.css）。
 */
import { watch, onUnmounted } from 'vue'

defineOptions({ name: 'BaseModal' })

const open = defineModel('open', { type: Boolean, default: false })

const props = defineProps({
  title: { type: String, default: '' },
  width: { type: String, default: '480px' },
  closeOnOverlay: { type: Boolean, default: true }
})

const emit = defineEmits(['close'])

function close() {
  open.value = false
  emit('close')
}

function onOverlayClick() {
  if (props.closeOnOverlay) close()
}

function onKeydown(event) {
  if (event.key === 'Escape' && open.value) close()
}

watch(
  open,
  (visible) => {
    document.body.style.overflow = visible ? 'hidden' : ''
    if (visible) {
      document.addEventListener('keydown', onKeydown)
    } else {
      document.removeEventListener('keydown', onKeydown)
    }
  },
  { immediate: true }
)

onUnmounted(() => {
  document.body.style.overflow = ''
  document.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="open" class="modal" @click.self="onOverlayClick">
        <div
          class="modal__panel"
          role="dialog"
          aria-modal="true"
          :aria-label="title"
          :style="{ maxWidth: width }"
        >
          <header class="modal__header">
            <h3 class="modal__title">{{ title }}</h3>
            <button class="modal__close" type="button" aria-label="关闭弹窗" @click="close">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path
                  d="M3 3l10 10M13 3L3 13"
                  stroke="currentColor"
                  stroke-width="1.8"
                  stroke-linecap="round"
                />
              </svg>
            </button>
          </header>

          <div class="modal__body">
            <slot />
          </div>

          <footer v-if="$slots.footer" class="modal__footer">
            <slot name="footer" />
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: clamp(12px, 3vw, 24px);
  background: var(--overlay);
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
}

.modal__panel {
  width: 100%;
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  max-height: calc(100vh - 48px);
  max-height: calc(100dvh - 32px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.modal__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-5) var(--space-5) var(--space-3);
}

.modal__title {
  font-size: var(--font-md);
}

.modal__close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: var(--radius-sm);
  color: var(--text-muted);
  transition:
    background-color var(--duration-fast),
    color var(--duration-fast);
}

.modal__close:hover {
  background: var(--bg-subtle);
  color: var(--text);
}

.modal__body {
  padding: var(--space-2) var(--space-5) var(--space-5);
  overflow-y: auto;
}

.modal__footer {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-3);
  padding: var(--space-4) var(--space-5) var(--space-5);
  border-top: 1px solid var(--border);
}

@media (max-width: 480px) {
  .modal__header {
    padding: var(--space-4) var(--space-4) var(--space-2);
  }
  .modal__body {
    padding: var(--space-2) var(--space-4) var(--space-4);
  }
  .modal__footer {
    padding: var(--space-3) var(--space-4) var(--space-4);
  }
  .modal__footer .btn {
    flex: 1;
  }
}
</style>
