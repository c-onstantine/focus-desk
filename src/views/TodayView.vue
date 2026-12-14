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
 * 布局（第 7 轮重做，解决「指标卡大小不一、左右两列底部不齐」）：
 *   页头 → 顶部 KPI 指标条（3 张 StatCard 等宽等高，gap 统一间距）
 *        → 主工作区 grid 两列：左番茄钟 / 右今日待办，
 *          grid 行 minmax(0,1fr) + 卡片 height:100%，两卡严格等高、底部对齐；
 *          番茄钟内部圆环区 flex:1 弹性居中，控件与任务选择器沉底；
 *          待办列表区 flex:1，任务过多时在卡片内部滚动。
 *   窄屏（≤1024）降为单列、高度回归内容、取消撑满；手机端 KPI 卡转纵向紧凑。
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
import StatCard from '@/components/base/StatCard.vue'

const router = useRouter()
const timer = useTimerStore()
const tasksStore = useTaskStore()
const statsStore = useStatsStore()

// 指标卡图标（24×24 线性图标，与侧边栏同一套 stroke 风格）
const ICON_CLOCK = ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M12 7.5V12l3 2']
const ICON_TOMATO = [
  'M12 20.5c-4.6 0-8.3-3.3-8.3-7.6 0-3.6 2.9-6.6 6.7-7.1.5-.1 1-.1 1.6-.1s1.1 0 1.6.1c3.8.5 6.7 3.5 6.7 7.1 0 4.3-3.7 7.6-8.3 7.6z',
  'M12 5.8c0-1.5.6-2.6 1.8-3.4',
  'M12 6.2c-1.3-1-2.8-1.2-4.2-.6',
  'M12 6.2c1.3-1 2.8-1.2 4.2-.6'
]
const ICON_FLAME = [
  'M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z'
]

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

    <!-- 顶部 KPI 概览：三张卡等宽等高，间距由 grid gap 统一控制 -->
    <section class="stat-strip" aria-label="今日专注概览">
      <StatCard
        :value="statsStore.todayMinutes"
        label="今日专注（分钟）"
        tone="accent"
        :icon="ICON_CLOCK"
      />
      <StatCard
        :value="statsStore.todayCount"
        label="完成番茄"
        tone="success"
        :icon="ICON_TOMATO"
      />
      <StatCard
        :value="statsStore.streakDays"
        label="连续专注（天）"
        tone="warning"
        :icon="ICON_FLAME"
      />
    </section>

    <!-- 主工作区：左番茄钟 / 右今日待办，grid 等高，底部严格对齐 -->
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

        <div class="timer-card__ring">
          <TimerRing :progress="timer.progress" :stroke="14">
            <div class="timer-time mono">{{ timer.formattedTime }}</div>
            <div v-if="timer.activeTask" class="timer-task">
              <span class="timer-task__label">当前任务</span>
              <span class="timer-task__title">{{ timer.activeTask.title }}</span>
            </div>
            <div v-else class="timer-task timer-task--empty">未关联任务</div>
          </TimerRing>
        </div>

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

      <!-- 右：今日待办 -->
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
/* 仪表盘页底部留白略收，保证 1366×768 / 1600×900 等常见视口首屏尽量完整 */
.today-page {
  padding-bottom: clamp(20px, 2.6vw, 40px);
}

/* ============================================================
   顶部 KPI 指标条：三等分 grid，StatCard 自身等高，gap 统一间距
   ============================================================ */
.stat-strip {
  flex-shrink: 0;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(10px, 1.2vw, 16px);
  margin-bottom: clamp(14px, 1.6vw, 20px);
}

/* ============================================================
   主工作区：两列等高 grid
   - 行用 minmax(0, 1fr)：容器有富余高度时两卡撑满，矮视口下可收缩；
   - 卡片 height:100% + flex 纵向布局，底部严格对齐；
   - 重置全局 .card + .card 的 margin-top（grid 间距由 gap 负责）。
   ============================================================ */
.today-grid {
  flex: 1 1 auto;
  min-height: clamp(560px, 60vh, 700px);
  display: grid;
  grid-template-columns: minmax(0, 1.06fr) minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  gap: clamp(16px, 1.6vw, 24px);
  align-items: stretch;
  min-width: 0;
}

.today-grid > .card {
  margin-top: 0;
  height: 100%;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

/* ---------- 左：番茄钟 ---------- */
.timer-card {
  /* 圆环最大尺寸随视口高度流式收缩，矮屏也能完整放下控件 */
  --ring-size: clamp(224px, 28vh, 300px);
  align-items: center;
  justify-content: flex-start;
  gap: clamp(14px, 2.2vh, 26px);
  padding: clamp(20px, 2.6vw, 36px) clamp(16px, 2.2vw, 34px);
}

.timer-card__head {
  width: 100%;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  flex-wrap: wrap;
}

.timer-card__ring {
  flex: 1 1 auto;
  min-height: 0;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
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
  flex-shrink: 0;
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

/* ---------- 右：今日待办 ---------- */
.today-tasks {
  padding: clamp(20px, 2.4vw, 32px);
}

.today-tasks__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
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
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  overflow-y: auto;
  /* 滚动条与卡片边缘留出呼吸空间 */
  margin: 0 -4px;
  padding: 0 4px;
}

/* 空状态在待办卡片剩余空间内垂直居中 */
.today-tasks :deep(.empty) {
  flex: 1 1 auto;
  min-height: 0;
  justify-content: center;
  padding: var(--space-5) var(--space-4);
}

/* ============================================================
   桌面两列且视口足够高（宽 ≥1025、高 ≥700）：主工作区锁定在视口剩余高度内
   - .today-page 高度 = 视口高 - 顶栏高，overflow:hidden 切断
     「任务一多就把整页撑高、左卡选择器被挤到首屏外」的问题；
   - grid 放开 clamp 最小高度，由 flex 分配剩余空间，两卡严格等高填满；
   - 右卡待办列表在卡片内部滚动，左卡圆环弹性收缩、控件与任务选择器常驻首屏。
   更矮的窗口（<700）与窄屏（≤1024 单列）不锁定，回归整页滚动，避免内容被挤压。
   ============================================================ */
@media (min-width: 1025px) and (min-height: 700px) {
  .today-page {
    height: calc(100dvh - var(--header-height));
    max-height: calc(100dvh - var(--header-height));
    overflow: hidden;
  }

  .today-grid {
    min-height: 0;
  }
}

/* 矮屏笔记本（如 1366×768，高度 700~820）：压缩圆环尺寸与卡片间距，
   保证圆环 + 控件 + 任务选择器仍能完整落在首屏，待办列表改为卡内滚动 */
@media (min-width: 1025px) and (min-height: 700px) and (max-height: 820px) {
  .timer-card {
    --ring-size: clamp(176px, 25vh, 208px);
    gap: clamp(8px, 1.5vh, 12px);
    padding: clamp(14px, 2.2vh, 18px) clamp(18px, 2vw, 24px);
  }
}

/* ============================================================
   响应式
   ≤1024（平板横屏 / 未最大化桌面窗口）：两列降为单列，
   主区高度回归内容、取消撑满；KPI 条保持三列（窄屏由 StatCard 自适配）。
   侧边栏在 ≤900 才变为底部 Tab，两个断点解耦。
   ============================================================ */
@media (max-width: 1024px) {
  .today-grid {
    grid-template-columns: 1fr;
    grid-template-rows: none;
    flex: 0 0 auto;
    min-height: 0;
  }

  .today-grid > .card {
    height: auto;
  }

  .timer-card {
    --ring-size: clamp(220px, 46vw, 300px);
  }

  .today-task-list {
    overflow-y: visible;
    margin: 0;
    padding: 0;
  }
}

@media (max-width: 560px) {
  .stat-strip {
    gap: 8px;
  }

  .timer-select__control {
    height: 44px;
  }
}
</style>
