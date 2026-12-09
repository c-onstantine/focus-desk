<script setup>
/**
 * BaseInput —— 统一的表单输入控件
 *
 * 演示 v-model 组件写法（Vue 3.4+ 的 defineModel 宏）：
 *   <BaseInput v-model="title" label="任务标题" />
 * 等价于 :model-value="title" @update:model-value="title = $event"。
 *
 * type="textarea" 时渲染多行文本框；autofocus 时挂载后自动聚焦（带 220ms 延迟，
 * 等弹窗过渡结束），内部使用全局注册的 v-focus 指令。
 */
defineOptions({ name: 'BaseInput' })

const model = defineModel({ type: [String, Number], default: '' })

defineProps({
  label: { type: String, default: '' },
  type: { type: String, default: 'text' },
  placeholder: { type: String, default: '' },
  error: { type: String, default: '' },
  hint: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  autofocus: { type: Boolean, default: false },
  rows: { type: Number, default: 3 },
  maxlength: { type: [Number, String], default: undefined }
})
</script>

<template>
  <div class="field" :class="{ 'field--error': error }">
    <label v-if="label" class="field__label" :for="`field-${label}`">{{ label }}</label>

    <textarea
      v-if="type === 'textarea'"
      :id="`field-${label}`"
      v-model="model"
      v-focus="autofocus ? 220 : false"
      :rows="rows"
      :placeholder="placeholder"
      :disabled="disabled"
      :maxlength="maxlength"
      class="field__control"
    />
    <input
      v-else
      :id="`field-${label}`"
      v-model="model"
      v-focus="autofocus ? 220 : false"
      :type="type"
      :placeholder="placeholder"
      :disabled="disabled"
      :maxlength="maxlength"
      class="field__control"
    />

    <p v-if="error" class="field__error">{{ error }}</p>
    <p v-else-if="hint" class="field__hint">{{ hint }}</p>
  </div>
</template>

<style scoped>
.field {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.field__label {
  font-size: var(--font-sm);
  font-weight: 600;
  color: var(--text);
}

.field__control {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-md);
  background: var(--bg-elevated);
  color: var(--text);
  font-size: var(--font-base);
  transition:
    border-color var(--duration-fast) var(--ease-out),
    box-shadow var(--duration-fast) var(--ease-out);
}

.field__control::placeholder {
  color: var(--text-muted);
}

.field__control:hover:not(:disabled) {
  border-color: var(--text-muted);
}

.field__control:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-soft);
}

.field__control:disabled {
  background: var(--bg-subtle);
  color: var(--text-muted);
  cursor: not-allowed;
}

textarea.field__control {
  resize: vertical;
  min-height: 84px;
  line-height: 1.6;
}

.field__error {
  font-size: var(--font-xs);
  color: var(--danger);
}

.field__hint {
  font-size: var(--font-xs);
  color: var(--text-muted);
}

.field--error .field__control {
  border-color: var(--danger);
}
</style>
