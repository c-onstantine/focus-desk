<script setup>
/**
 * TodayView —— 今日概览 + 番茄钟（第 1 轮核心页面）
 *
 * 本页集中演示：
 * - useCountdown 心跳 + store 时间戳计时（不漂移）；
 * - computed 派生显示值、watch 监听归零自动 finish；
 * - 组件通信：TimerRing / TimerControls 纯展示，事件由本页转发给 store；
 * - 跨 store 读取：timer 读 settings，stats 读 sessions，tasks 提供任务列表；
 * - keep-alive 缓存：切走再回来，计时器继续、onActivated 立即校准。
 *
 * 布局：桌面端左列计时器按内容紧凑高度、顶部对齐并 sticky 吸附，
 *      右列待办 stretch 撑满；既消除宽屏留白，也避免右侧任务较多时
 *      左卡被等高拉伸、内容居中而在卡片顶部留出大片空白。
 *      平板 / 手机端自动降为单列、取消 sticky、内容自然流动；环形进度纯 CSS 自适应。
 */
defineOptions({ name: 'Today' })

import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useTimerStore } from '@/stores/timer'
import { useTaskStore } from '@/stores/tasks'
import { useStatsStore } from '@/stores/stats'
import { useCountdown } from '@/composables/useCountdown'
import TimerRing from '@/components/timer/TimerRing.vue'
import TimerControls from '@/components/timer/TimerControls.vue'
import TaskItem from '@/components/task/TaskItem.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseEmpty from '@/components/base/BaseEmpty.vue'
import BaseModal from '@/components/base/BaseModal.vue'

const router = useRouter()
const timer = useTimerStore()
const tasksStore = useTaskStore()
const statsStore = useStatsStore()

// 每秒心跳 → 驱动 timer store 的 now，进而让 remaining/progress 等 getter 重算
useCountdown(1000, () => timer.tick())

// 倒计时归零自动结束（watch 监听 getter；后台切回时时间戳校准后也会触发）
watch(
  () => timer.remainingSeconds,
  (value) => {
    if (value <= 0 && timer.isRunning) {
      timer.finish()
    }
  }
)

const todayTasks = computed(() => tasksStore.todayItems)

const phaseHint = computed(() => {
  switch (timer.phase) {
    case 'focus':
      return '保持专注，把手机放远一点'
    case 'shortBreak':
      return '短休息：站起来活动一下，喝口水'
    case 'longBreak':
      return '长休息：放松眼睛和肩膀'
    default:
      return '选择一个任务，开始第一个番茄'
  }
})

// 切换关联任务：计时运行中先弹确认，避免误切换
const confirmOpen = ref(false)
const pendingTaskId = ref(null)

const selectedTaskId = computed({
  get: () => timer.activeTaskId || '',
  set: (value) => {
    const newId = value || null
    if (timer.isRunning && newId !== timer.activeTaskId) {
      pendingTaskId.value = newId
      confirmOpen.value = true
    } else {
      timer.selectTask(newId)
    }
  }
})

function confirmSwitch() {
  timer.pause()
  timer.selectTask(pendingTaskId.value)
  confirmOpen.value = false
  pendingTaskId.value = null
}

function goDetail(id) {
  router.push({ name: 'TaskDetail', params: { id } })
}
</script>

<template>
  <div class="page today-page">
    <div class="page__header">
      <div>
        <h1 class="page__title">今日专注</h1>
        <p class="page__subtitle">选一个任务，开始今天的第一个番茄</p>
      </div>
    </div>

    <div class="today-grid">
      <!-- 左：番茄钟 -->
      <section class="card timer-card">
        <div class="timer-card__head">
          <span class="phase-pill" :class="`phase-pill--${timer.phase}`">
            <span class="phase-pill__dot"></span>
            {{ timer.phaseLabel }}
          </span>
          <span class="text-sm text-muted">{{ phaseHint }}</span>
        </div>

        <TimerRing :progress="timer.progress" :stroke="14">
          <div class="timer-time mono">{{ timer.formattedTime }}</div>
          <div v-if="timer.activeTask" class="timer-task">
            <span class="timer-task__label">当前任务</span>
            <span class="timer-task__title">{{ timer.activeTask.title }}</span>
          </div>
          <div v-else class="timer-task timer-task--empty">未关联任务</div>
        </TimerRing>

        <TimerControls
          :phase="timer.phase"
          :is-running="timer.isRunning"
          @start="timer.start()"
          @pause="timer.pause()"
          @resume="timer.resume()"
          @reset="timer.reset()"
          @skip="timer.skip()"
        />

        <div class="timer-select">
          <label for="active-task">专注时关联任务（可选）</label>
          <select id="active-task" v-model="selectedTaskId" class="timer-select__control">
            <option value="">不关联任务（自由专注）</option>
            <option v-for="task in todayTasks" :key="task.id" :value="task.id">
              {{ task.title }}
            </option>
          </select>
        </div>
      </section>

      <!-- 右：统计 + 今日任务 -->
      <div class="today-side">
        <section class="stat-cards">
          <div class="stat-card card">
            <div class="stat-card__value mono">{{ statsStore.todayMinutes }}</div>
            <div class="stat-card__label">今日专注（分钟）</div>
          </div>
          <div class="stat-card card">
            <div class="stat-card__value mono">{{ statsStore.todayCount }}</div>
            <div class="stat-card__label">完成番茄</div>
          </div>
          <div class="stat-card card">
            <div class="stat-card__value mono">{{ statsStore.streakDays }}</div>
            <div class="stat-card__label">连续专注（天）</div>
          </div>
        </section>

        <section class="card today-tasks">
          <header class="today-tasks__head">
            <h2 class="card__title">今日待办</h2>
            <RouterLink to="/tasks" class="link-more">全部任务 →</RouterLink>
          </header>

          <BaseEmpty
            v-if="todayTasks.length === 0"
            title="今天没有待办"
            description="去任务页添加一个任务，或直接开始自由专注"
          >
            <RouterLink to="/tasks">
              <BaseButton variant="secondary" size="sm">去添加任务</BaseButton>
            </RouterLink>
          </BaseEmpty>

          <ul v-else class="today-task-list">
            <li v-for="task in todayTasks.slice(0, 6)" :key="task.id">
              <TaskItem
                :task="task"
                :index="0"
                :draggable="false"
                @toggle="tasksStore.toggleStatus(task.id)"
                @edit="goDetail(task.id)"
                @remove="tasksStore.remove(task.id)"
              />
            </li>
          </ul>
        </section>
      </div>
    </div>

    <!-- 切换任务确认弹窗（Teleport 到 body） -->
    <BaseModal v-model:open="confirmOpen" title="切换专注任务" width="420px">
      <p class="text-secondary">
        计时器正在运行，切换关联任务会先暂停当前计时。确认切换吗？
      </p>
      <template #footer>
        <BaseButton variant="ghost" @click="confirmOpen = false">取消</BaseButton>
        <BaseButton variant="primary" @click="confirmSwitch">暂停并切换</BaseButton>
      </template>
    </BaseModal>
  </div>
</template>

<style scoped>
/* 桌面端两列（flex 实现 1.05:1 比例）：
   容器顶部对齐，左卡不拉伸、按内容定高并 sticky 吸附；右卡 stretch 撑满。
   这样右侧待办很多、整页被撑高时，左卡不会被等高拉伸而在内部留出空白。 */
.today-grid {
  display: flex;
  align-items: flex-start;
  gap: clamp(16px, 2vw, 24px);
  flex: 1 1 auto;
  min-height: 0;
}

.timer-card {
  flex: 1.05 1 0;
  align-self: flex-start;
  position: sticky;
  top: calc(var(--header-height) + 16px);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  gap: clamp(16px, 2.6vh, 30px);
  padding: clamp(20px, 3vw, 40px) clamp(16px, 2.4vw, 36px);
  min-width: 0;
}

.timer-card__head {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  flex-wrap: wrap;
}

.phase-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border-radius: var(--radius-pill);
  font-size: var(--font-xs);
  font-weight: 700;
  background: var(--bg-subtle);
  color: var(--text-secondary);
  white-space: nowrap;
}

.phase-pill__dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
}

.phase-pill--focus {
  background: var(--accent-soft);
  color: var(--accent);
}
.phase-pill--focus .phase-pill__dot {
  animation: pulse 1.6s ease-in-out infinite;
}
.phase-pill--shortBreak,
.phase-pill--longBreak {
  background: var(--success-soft);
  color: var(--success);
}

@keyframes pulse {
  0%,
  100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.4;
    transform: scale(0.8);
  }
}

.timer-time {
  font-size: clamp(42px, 6vw, 58px);
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1;
  color: var(--text);
  font-variant-numeric: tabular-nums;
}

.timer-task {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  max-width: 220px;
  text-align: center;
}

.timer-task__label {
  font-size: var(--font-xs);
  color: var(--text-muted);
}

.timer-task__title {
  font-size: var(--font-sm);
  font-weight: 600;
  color: var(--text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 100%;
}

.timer-task--empty {
  font-size: var(--font-xs);
  color: var(--text-muted);
}

.timer-select {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.timer-select label {
  font-size: var(--font-xs);
  font-weight: 600;
  color: var(--text-secondary);
}

.timer-select__control {
  width: 100%;
  height: 42px;
  padding: 0 12px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-md);
  background: var(--bg-elevated);
  color: var(--text);
  font-size: var(--font-sm);
}

.timer-select__control:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-soft);
}

.today-side {
  flex: 1 1 0;
  align-self: stretch;
  display: flex;
  flex-direction: column;
  gap: clamp(12px, 1.6vw, 16px);
  min-width: 0;
  min-height: 0;
}

.stat-cards {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(8px, 1.2vw, 12px);
  flex-shrink: 0;
}

.stat-card {
  padding: clamp(12px, 1.6vw, 18px) clamp(8px, 1vw, 16px);
  text-align: center;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.stat-card__value {
  font-size: clamp(22px, 2.6vw, 34px);
  font-weight: 800;
  color: var(--accent);
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}

.stat-card__label {
  margin-top: 4px;
  font-size: var(--font-xs);
  color: var(--text-muted);
  white-space: nowrap;
}

.today-tasks {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.today-tasks__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--space-4);
  flex-shrink: 0;
}

.link-more {
  font-size: var(--font-sm);
  font-weight: 600;
  color: var(--accent);
  white-space: nowrap;
}
.link-more:hover {
  text-decoration: underline;
}

.today-task-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  flex: 1 1 auto;
}

/* 空状态在待办卡片剩余空间内垂直居中 */
.today-tasks :deep(.empty) {
  flex: 1 1 auto;
  justify-content: center;
  padding: var(--space-5) var(--space-4);
}

/* 窄屏 / 小窗口（≤1024，覆盖平板横屏与未最大化的桌面窗口）：两列降为单列，
   卡片全宽、高度回归内容，取消 sticky（避免固定计时器占用首屏）。
   侧边栏在 ≤900 才变为底部 Tab，两个断点解耦、各自取最优布局。 */
@media (max-width: 1024px) {
  .today-grid {
    flex-direction: column;
    align-items: stretch;
    flex: 0 0 auto;
  }
  .timer-card {
    flex: 0 0 auto;
    align-self: stretch;
    position: static;
    top: auto;
    justify-content: flex-start;
  }
  .today-side {
    flex: 0 0 auto;
    align-self: stretch;
  }
  .today-tasks {
    flex: 0 0 auto;
  }
}

/* 两列布局下、主区偏窄的小笔记本（1025–1100）：压缩统计卡标签，避免拥挤 */
@media (max-width: 1100px) and (min-width: 1025px) {
  .stat-card__label {
    font-size: 11px;
    white-space: normal;
    line-height: 1.3;
  }
}

@media (max-width: 560px) {
  .stat-card__label {
    font-size: 11px;
    white-space: normal;
    line-height: 1.3;
  }
  .timer-select__control {
    height: 44px;
  }
}
</style>
