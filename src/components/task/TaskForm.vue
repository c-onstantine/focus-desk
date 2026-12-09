<script setup>
/**
 * TaskForm —— 任务新增 / 编辑表单（同一个组件两种模式）
 *
 * - 不传 task：新增模式，提交后清空；
 * - 传入 task：编辑模式，挂载时回填，提交后由父组件决定关闭弹窗。
 *
 * 表单状态是组件内部 UI 状态（reactive），提交时才通过 emit 把 payload
 * 交给父组件写入 store —— 这是「组件内状态 vs 全局状态」的典型边界。
 */
import { reactive, watch, computed } from 'vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseButton from '@/components/base/BaseButton.vue'

defineOptions({ name: 'TaskForm' })

const props = defineProps({
  task: { type: Object, default: null },
  submitText: { type: String, default: '' },
  showCancel: { type: Boolean, default: false },
  autofocus: { type: Boolean, default: false }
})

const emit = defineEmits(['submit', 'cancel'])

const isEdit = computed(() => Boolean(props.task?.id))

const createEmptyForm = () => ({
  title: '',
  note: '',
  priority: 'normal',
  dueDate: '',
  tagsText: '',
  estimatedPomodoros: 1
})

const form = reactive(createEmptyForm())
const errors = reactive({ title: '' })

// task 变化（含弹窗每次打开传入不同任务）时回填 / 重置
watch(
  () => props.task,
  (task) => {
    errors.title = ''
    if (task) {
      Object.assign(form, {
        title: task.title || '',
        note: task.note || '',
        priority: task.priority || 'normal',
        dueDate: task.dueDate || '',
        tagsText: (task.tags || []).join(', '),
        estimatedPomodoros: task.estimatedPomodoros || 1
      })
    } else {
      Object.assign(form, createEmptyForm())
    }
  },
  { immediate: true }
)

function validate() {
  errors.title = form.title.trim() ? '' : '请输入任务标题'
  return !errors.title
}

function onSubmit() {
  if (!validate()) return

  const payload = {
    title: form.title.trim(),
    note: form.note.trim(),
    priority: form.priority,
    dueDate: form.dueDate,
    tags: form.tagsText
      .split(/[,，]/)
      .map((tag) => tag.trim())
      .filter(Boolean),
    estimatedPomodoros: Math.max(1, Number(form.estimatedPomodoros) || 1)
  }

  emit('submit', payload)

  // 新增模式提交后清空，方便连续录入；编辑模式由父组件关闭弹窗
  if (!isEdit.value) {
    Object.assign(form, createEmptyForm())
  }
}
</script>

<template>
  <form class="task-form" @submit.prevent="onSubmit">
    <BaseInput
      v-model="form.title"
      label="任务标题"
      placeholder="例如：完成 Vue 路由教程笔记"
      :error="errors.title"
      :autofocus="autofocus"
    />

    <BaseInput
      v-model="form.note"
      type="textarea"
      label="备注（可选）"
      placeholder="补充背景、验收标准或拆解步骤…"
      :rows="3"
    />

    <div class="task-form__row">
      <div class="task-form__field">
        <label class="task-form__label" for="task-priority">优先级</label>
        <select id="task-priority" v-model="form.priority" class="task-form__select">
          <option value="low">低</option>
          <option value="normal">普通</option>
          <option value="high">高</option>
        </select>
      </div>

      <div class="task-form__field">
        <label class="task-form__label" for="task-due">截止日期</label>
        <input id="task-due" v-model="form.dueDate" type="date" class="task-form__select" />
      </div>

      <div class="task-form__field">
        <label class="task-form__label" for="task-pomo">预计番茄数</label>
        <input
          id="task-pomo"
          v-model.number="form.estimatedPomodoros"
          type="number"
          min="1"
          max="20"
          class="task-form__select"
        />
      </div>
    </div>

    <BaseInput
      v-model="form.tagsText"
      label="标签（可选）"
      placeholder="用逗号分隔，例如：学习, Vue, 面试"
      hint="多个标签用英文或中文逗号分隔"
    />

    <div class="task-form__actions">
      <BaseButton v-if="showCancel" variant="ghost" type="button" @click="emit('cancel')">
        取消
      </BaseButton>
      <BaseButton variant="primary" type="submit">
        {{ submitText || (isEdit ? '保存修改' : '添加任务') }}
      </BaseButton>
    </div>
  </form>
</template>

<style scoped>
.task-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.task-form__row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-3);
}

.task-form__field {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.task-form__label {
  font-size: var(--font-sm);
  font-weight: 600;
}

.task-form__select {
  width: 100%;
  height: 40px;
  padding: 0 12px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-md);
  background: var(--bg-elevated);
  color: var(--text);
  font-size: var(--font-sm);
  transition:
    border-color var(--duration-fast),
    box-shadow var(--duration-fast);
}

.task-form__select:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-soft);
}

.task-form__actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-3);
  margin-top: var(--space-1);
}

@media (max-width: 560px) {
  .task-form__row {
    grid-template-columns: 1fr;
  }
}
</style>
