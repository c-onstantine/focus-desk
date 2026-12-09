<script setup>
/**
 * TaskDetailView —— 任务详情 / 编辑 / 专注记录
 *
 * 路由 /tasks/:id 配置了 props: true，因此 id 直接作为 props 接收，
 * 组件内部不使用 useRoute()，便于复用与测试（这是动态参数的推荐写法）。
 */
defineOptions({ name: 'TaskDetail' })

import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useTaskStore } from '@/stores/tasks'
import { useStatsStore } from '@/stores/stats'
import { useTimerStore } from '@/stores/timer'
import TaskForm from '@/components/task/TaskForm.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseModal from '@/components/base/BaseModal.vue'
import BaseTag from '@/components/base/BaseTag.vue'
import BaseEmpty from '@/components/base/BaseEmpty.vue'
import { formatDuration, toDateKey } from '@/utils/date'

// props: true 后，路由参数 id 会作为 prop 传入
const props = defineProps({
  id: { type: String, required: true }
})

const router = useRouter()
const tasksStore = useTaskStore()
const statsStore = useStatsStore()
const timer = useTimerStore()

const task = computed(() => tasksStore.items.find((item) => item.id === props.id))

const records = computed(() =>
  statsStore.sessions
    .filter((session) => session.taskId === props.id)
    .sort((a, b) => b.startedAt - a.startedAt)
)

const totalSeconds = computed(() => statsStore.taskMinutesMap[props.id] || 0)

const editOpen = ref(false)

function onEditSubmit(payload) {
  tasksStore.update(props.id, payload)
  editOpen.value = false
}

function removeTask() {
  tasksStore.remove(props.id)
  router.push('/tasks')
}

function startFocus() {
  timer.start(props.id)
  router.push('/')
}

function formatRecordTime(ts) {
  const d = new Date(ts)
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  return `${toDateKey(ts)} ${hh}:${mm}`
}

const phaseText = { focus: '专注', shortBreak: '短休息', longBreak: '长休息' }
</script>

<template>
  <div class="page detail-page">
    <!-- 任务不存在 -->
    <BaseEmpty
      v-if="!task"
      title="任务不存在或已被删除"
      description="它可能在其他标签页被删除，或链接地址有误"
    >
      <BaseButton variant="primary" @click="router.push('/tasks')">返回任务列表</BaseButton>
    </BaseEmpty>

    <template v-else>
      <div class="detail-topbar">
        <button type="button" class="back-link" @click="router.push('/tasks')">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          返回列表
        </button>
        <div class="detail-actions">
          <BaseButton variant="primary" size="sm" @click="startFocus">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M8 5.5v13a1 1 0 001.53.85l10.2-6.5a1 1 0 000-1.7L9.53 4.65A1 1 0 008 5.5z" />
            </svg>
            开始专注
          </BaseButton>
          <BaseButton variant="secondary" size="sm" @click="editOpen = true">编辑</BaseButton>
          <BaseButton variant="ghost" size="sm" @click="removeTask">删除</BaseButton>
        </div>
      </div>

      <section class="card detail-hero">
        <div class="detail-hero__tags">
          <BaseTag :color="task.status === 'done' ? 'success' : 'accent'">
            {{ task.status === 'done' ? '已完成' : task.status === 'doing' ? '进行中' : '待办' }}
          </BaseTag>
          <BaseTag
            :color="task.priority === 'high' ? 'danger' : task.priority === 'low' ? 'success' : 'warning'"
          >
            {{ task.priority === 'high' ? '高优先级' : task.priority === 'low' ? '低优先级' : '普通优先级' }}
          </BaseTag>
          <BaseTag v-for="tag in task.tags" :key="tag" color="accent">#{{ tag }}</BaseTag>
        </div>

        <h1 class="detail-title" :class="{ 'is-done': task.status === 'done' }">{{ task.title }}</h1>
        <p v-if="task.note" class="detail-note">{{ task.note }}</p>

        <div class="detail-meta">
          <span v-if="task.dueDate">截止：{{ task.dueDate }}</span>
          <span>创建：{{ toDateKey(task.createdAt) }}</span>
          <span v-if="task.completedAt">完成：{{ toDateKey(task.completedAt) }}</span>
        </div>

        <div class="detail-stats">
          <div class="detail-stat">
            <div class="detail-stat__value mono">{{ formatDuration(totalSeconds) }}</div>
            <div class="detail-stat__label">累计专注</div>
          </div>
          <div class="detail-stat">
            <div class="detail-stat__value mono">{{ task.completedPomodoros }}</div>
            <div class="detail-stat__label">完成番茄</div>
          </div>
          <div class="detail-stat">
            <div class="detail-stat__value mono">{{ task.estimatedPomodoros }}</div>
            <div class="detail-stat__label">预计番茄</div>
          </div>
        </div>
      </section>

      <section class="card">
        <h2 class="card__title">专注记录（{{ records.length }}）</h2>
        <BaseEmpty
          v-if="records.length === 0"
          title="还没有专注记录"
          description="点击右上角「开始专注」，完成第一个番茄后这里会出现记录"
        />
        <ul v-else class="record-list">
          <li v-for="record in records" :key="record.id" class="record-item">
            <span class="record-item__dot" :class="{ 'is-completed': record.completed }"></span>
            <div class="record-item__main">
              <div class="record-item__time">{{ formatRecordTime(record.startedAt) }}</div>
              <div class="record-item__sub">
                {{ phaseText[record.phase] || '专注' }} · {{ formatDuration(record.duration) }}
                <span v-if="!record.completed" class="record-item__aborted">（中途跳过）</span>
              </div>
            </div>
            <BaseTag :color="record.completed ? 'success' : 'neutral'">
              {{ record.completed ? '已完成' : '未完成' }}
            </BaseTag>
          </li>
        </ul>
      </section>
    </template>

    <BaseModal v-model:open="editOpen" title="编辑任务" width="560px">
      <TaskForm
        v-if="task"
        :task="task"
        autofocus
        submit-text="保存修改"
        show-cancel
        @submit="onEditSubmit"
        @cancel="editOpen = false"
      />
    </BaseModal>
  </div>
</template>

<style scoped>
.detail-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-4);
  flex-wrap: wrap;
}

.back-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--text-secondary);
  font-size: var(--font-sm);
  font-weight: 600;
  padding: 6px 10px;
  border-radius: var(--radius-sm);
  transition:
    color var(--duration-fast),
    background-color var(--duration-fast);
}
.back-link:hover {
  color: var(--accent);
  background: var(--accent-soft);
}

.detail-actions {
  display: flex;
  gap: var(--space-2);
  flex-wrap: wrap;
}

.detail-hero__tags {
  display: flex;
  gap: var(--space-2);
  flex-wrap: wrap;
  margin-bottom: var(--space-3);
}

.detail-title {
  font-size: var(--font-xl);
  line-height: 1.35;
  word-break: break-word;
}
.detail-title.is-done {
  text-decoration: line-through;
  color: var(--text-muted);
}

.detail-note {
  margin-top: var(--space-3);
  white-space: pre-wrap;
  word-break: break-word;
}

.detail-meta {
  display: flex;
  gap: var(--space-4);
  flex-wrap: wrap;
  margin-top: var(--space-3);
  font-size: var(--font-xs);
  color: var(--text-muted);
}

.detail-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-3);
  margin-top: var(--space-5);
  padding-top: var(--space-5);
  border-top: 1px solid var(--border);
}

.detail-stat {
  text-align: center;
  padding: var(--space-3);
  border-radius: var(--radius-md);
  background: var(--bg-subtle);
}

.detail-stat__value {
  font-size: var(--font-lg);
  font-weight: 800;
  color: var(--accent);
}

.detail-stat__label {
  margin-top: 2px;
  font-size: var(--font-xs);
  color: var(--text-muted);
}

.record-list {
  display: flex;
  flex-direction: column;
}

.record-item {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-2);
  border-bottom: 1px solid var(--border);
}
.record-item:last-child {
  border-bottom: none;
}

.record-item__dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--border-strong);
  flex-shrink: 0;
}
.record-item__dot.is-completed {
  background: var(--success);
  box-shadow: 0 0 0 4px var(--success-soft);
}

.record-item__main {
  flex: 1;
  min-width: 0;
}

.record-item__time {
  font-size: var(--font-sm);
  font-weight: 600;
}

.record-item__sub {
  font-size: var(--font-xs);
  color: var(--text-muted);
}

.record-item__aborted {
  color: var(--warning);
}

@media (max-width: 560px) {
  .detail-stats {
    grid-template-columns: 1fr;
  }
}
</style>
