<script setup>
/**
 * TaskItem —— 单个任务卡片
 *
 * 同时承担：
 * 1. 展示任务信息（状态 / 优先级 / 标签 / 截止日 / 番茄数）；
 * 2. 原生 HTML5 Drag & Drop 拖拽排序（dragstart/dragover/drop/dragend）；
 * 3. 通过 emit 把交互交给父组件，自身不碰 store（受控组件）。
 *
 * 拖拽事件流：dragstart(源) -> dragover(目标，需 preventDefault 才允许 drop)
 *           -> drop(放置) -> dragend(收尾)
 */
import { computed } from 'vue'
import BaseTag from '@/components/base/BaseTag.vue'
import { friendlyDay, isOverdue } from '@/utils/date'

defineOptions({ name: 'TaskItem' })

const props = defineProps({
  task: { type: Object, required: true },
  index: { type: Number, default: 0 },
  dragging: { type: Boolean, default: false },
  draggable: { type: Boolean, default: true },
  // 紧凑模式：虚拟列表固定行高时使用，备注只显示一行
  compact: { type: Boolean, default: false }
})

const emit = defineEmits([
  'toggle',
  'edit',
  'remove',
  'dragstart',
  'dragover',
  'drop',
  'dragend'
])

const PRIORITY_META = {
  high: { label: '高', color: 'danger' },
  normal: { label: '普通', color: 'warning' },
  low: { label: '低', color: 'success' }
}

const priorityMeta = computed(() => PRIORITY_META[props.task.priority] || PRIORITY_META.normal)
const overdue = computed(() => props.task.dueDate && isOverdue(props.task.dueDate) && props.task.status !== 'done')

function onDragStart(event) {
  event.dataTransfer.effectAllowed = 'move'
  // 必须 setData，部分浏览器（Firefox）不设置则不会触发 drop
  event.dataTransfer.setData('text/plain', String(props.index))
  emit('dragstart', props.index, event)
}

function onDragOver(event) {
  // 关键：preventDefault 后该元素才是合法放置目标
  event.preventDefault()
  event.dataTransfer.dropEffect = 'move'
  emit('dragover', props.index, event)
}

function onDrop(event) {
  event.preventDefault()
  emit('drop', props.index, event)
}
</script>

<template>
  <div
    class="task-item"
    :class="{
      'task-item--done': task.status === 'done',
      'task-item--dragging': dragging,
      'task-item--compact': compact
    }"
    :draggable="draggable"
    @dragstart="onDragStart"
    @dragover="onDragOver"
    @drop="onDrop"
    @dragend="emit('dragend')"
  >
    <!-- 拖拽手柄（纯视觉提示，整卡均可拖） -->
    <span class="task-item__handle" title="拖拽排序" aria-hidden="true">
      <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
        <circle cx="5" cy="3" r="1.4" /><circle cx="11" cy="3" r="1.4" />
        <circle cx="5" cy="8" r="1.4" /><circle cx="11" cy="8" r="1.4" />
        <circle cx="5" cy="13" r="1.4" /><circle cx="11" cy="13" r="1.4" />
      </svg>
    </span>

    <!-- 状态勾选 -->
    <button
      type="button"
      class="task-item__check"
      :class="{ 'is-checked': task.status === 'done' }"
      :aria-label="task.status === 'done' ? '标记为未完成' : '标记为完成'"
      @click.stop="emit('toggle')"
    >
      <svg v-if="task.status === 'done'" width="12" height="12" viewBox="0 0 16 16" fill="none">
        <path d="M3 8.5l3.2 3.2L13 4.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </button>

    <!-- 主体（点击进入编辑） -->
    <div class="task-item__body" @click.stop="emit('edit')">
      <div class="task-item__title-row">
        <span class="task-item__title">{{ task.title }}</span>
        <BaseTag :color="priorityMeta.color">{{ priorityMeta.label }}优先级</BaseTag>
      </div>

      <p v-if="task.note" class="task-item__note">{{ task.note }}</p>

      <div class="task-item__meta">
        <span v-if="task.dueDate" class="task-item__due" :class="{ 'is-overdue': overdue }">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" stroke="currentColor" stroke-width="1.8" />
            <path d="M3.5 9.5h17M8 3v4M16 3v4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
          </svg>
          {{ friendlyDay(task.dueDate) }}
        </span>

        <span class="task-item__pomodoro" title="已完成 / 预计番茄数">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="13.5" r="7.5" stroke="currentColor" stroke-width="1.8" />
            <path d="M12 6c0-2 1.5-3 3-3.5M12 6c0-2-1.5-3-3-3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
          </svg>
          {{ task.completedPomodoros }}/{{ task.estimatedPomodoros }}
        </span>

        <BaseTag v-for="tag in task.tags" :key="tag" color="accent">#{{ tag }}</BaseTag>
      </div>
    </div>

    <!-- 操作按钮 -->
    <div class="task-item__actions">
      <button type="button" class="task-item__action" aria-label="编辑任务" @click.stop="emit('edit')">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M4 20h4L19.5 8.5a2.1 2.1 0 00-3-3L5 17v3z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" />
        </svg>
      </button>
      <button type="button" class="task-item__action task-item__action--danger" aria-label="删除任务" @click.stop="emit('remove')">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M4 7h16M9 7V5a1.5 1.5 0 011.5-1.5h3A1.5 1.5 0 0115 5v2m-9 0l1 13a2 2 0 002 2h6a2 2 0 002-2l1-13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
    </div>
  </div>
</template>

<style scoped>
.task-item {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  padding: var(--space-4);
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  transition:
    border-color var(--duration-fast),
    box-shadow var(--duration-fast),
    opacity var(--duration-fast),
    transform var(--duration-fast);
  cursor: grab;
}

.task-item:hover {
  border-color: var(--border-strong);
  box-shadow: var(--shadow-md);
}

.task-item--dragging {
  opacity: 0.5;
  border-style: dashed;
  border-color: var(--accent);
}

.task-item--done .task-item__title {
  text-decoration: line-through;
  color: var(--text-muted);
}

/* 紧凑模式（虚拟列表固定行高）：压缩内边距、备注只留一行 */
.task-item--compact {
  padding: 10px 12px;
  gap: var(--space-2);
}

.task-item--compact .task-item__note {
  -webkit-line-clamp: 1;
}

.task-item--compact .task-item__meta {
  margin-top: 4px;
}

.task-item__handle {
  display: flex;
  align-items: center;
  color: var(--text-muted);
  cursor: grab;
  padding-top: 3px;
  opacity: 0.6;
}

.task-item__handle:active {
  cursor: grabbing;
}

.task-item__check {
  flex-shrink: 0;
  width: 22px;
  height: 22px;
  margin-top: 1px;
  border-radius: 50%;
  border: 2px solid var(--border-strong);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  transition:
    background-color var(--duration-fast),
    border-color var(--duration-fast);
}

.task-item__check:hover {
  border-color: var(--success);
}

.task-item__check.is-checked {
  background: var(--success);
  border-color: var(--success);
}

.task-item__body {
  flex: 1;
  min-width: 0;
  cursor: pointer;
}

.task-item__title-row {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex-wrap: wrap;
}

.task-item__title {
  font-weight: 600;
  font-size: var(--font-base);
  word-break: break-word;
}

.task-item__note {
  margin-top: 4px;
  font-size: var(--font-sm);
  color: var(--text-secondary);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.task-item__meta {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-top: var(--space-2);
  flex-wrap: wrap;
  font-size: var(--font-xs);
  color: var(--text-muted);
}

.task-item__due,
.task-item__pomodoro {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.task-item__due.is-overdue {
  color: var(--danger);
  font-weight: 600;
}

.task-item__actions {
  display: flex;
  gap: 2px;
  flex-shrink: 0;
  opacity: 0;
  transition: opacity var(--duration-fast);
}

.task-item:hover .task-item__actions,
.task-item:focus-within .task-item__actions {
  opacity: 1;
}

.task-item__action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: var(--radius-sm);
  color: var(--text-muted);
  transition:
    background-color var(--duration-fast),
    color var(--duration-fast);
}

.task-item__action:hover {
  background: var(--bg-subtle);
  color: var(--text);
}

.task-item__action--danger:hover {
  background: var(--danger-soft);
  color: var(--danger);
}

@media (max-width: 640px) {
  .task-item__actions {
    opacity: 1;
  }
}
</style>
