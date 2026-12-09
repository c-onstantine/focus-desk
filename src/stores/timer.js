import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { usePersist } from '@/composables/usePersist'
import { useSettingsStore } from './settings'
import { useStatsStore } from './stats'
import { useTaskStore } from './tasks'
import { uid } from '@/utils/id'
import { formatClock } from '@/utils/date'
import { playChime } from '@/utils/sound'

/**
 * 计时器 store —— 本项目最核心的状态机
 *
 * 关键设计（面试必讲）：
 * 不存「剩余秒数」，只存「开始时间戳 startedAt + 暂停前累计 elapsedBeforePause」。
 * 剩余时间由 getter 用 Date.now() 实时推导：
 *   elapsed = elapsedBeforePause + (isRunning ? (Date.now() - startedAt) / 1000 : 0)
 *   remaining = duration - elapsed
 * setInterval 只负责每秒触发 UI 重渲染，绝不负责累加时间。
 * 这样切后台、休眠、keep-alive 缓存都不会导致计时漂移。
 *
 * 状态机：
 *   idle --start--> focus --finish--> shortBreak/longBreak --finish--> focus(待开始)
 *                     |  ^
 *                  pause|  resume
 *                     v  |
 *                   paused（isRunning=false，elapsedBeforePause 已固化）
 */

export const useTimerStore = defineStore('timer', () => {
  const settingsStore = useSettingsStore()
  const statsStore = useStatsStore()

  // 计时器状态持久化：满足「暂停后刷新页面，剩余时间仍正确」的验收。
  // 只持久化可恢复的状态字段；每秒跳动的 now 是纯 UI 心跳，不持久化。
  const saved = usePersist('focusdesk:timer', null)

  // ---------------- state（优先从本地恢复） ----------------
  const phase = ref(saved.value?.phase ?? 'idle') // idle | focus | shortBreak | longBreak
  const isRunning = ref(saved.value?.isRunning ?? false)
  const startedAt = ref(saved.value?.startedAt ?? null) // 本轮（或本次 resume）开始的绝对时间戳
  const duration = ref(saved.value?.duration ?? settingsStore.settings.workDuration) // 本轮总时长（秒）
  const elapsedBeforePause = ref(saved.value?.elapsedBeforePause ?? 0) // 暂停前已累计的秒数
  const activeTaskId = ref(saved.value?.activeTaskId ?? null)
  const cycleCount = ref(saved.value?.cycleCount ?? 0) // 本轮周期内已完成的专注数（决定长休息）

  // 心跳时间戳：由 useCountdown 每秒调用 tick() 更新。
  // 注意：getter 里直接写 Date.now() 不会触发重算（Date.now 不是响应式依赖，
  // 且 computed 有缓存），所以必须让 getter 显式读取这个响应式 now。
  const now = ref(Date.now())

  /** 每秒心跳：驱动依赖 now 的 getter 重新计算 */
  function tick() {
    now.value = Date.now()
  }

  // 任意计时状态变化都落盘（now 心跳不纳入），刷新后可完整恢复
  watch(
    [phase, isRunning, startedAt, duration, elapsedBeforePause, activeTaskId, cycleCount],
    () => {
      saved.value = {
        phase: phase.value,
        isRunning: isRunning.value,
        startedAt: startedAt.value,
        duration: duration.value,
        elapsedBeforePause: elapsedBeforePause.value,
        activeTaskId: activeTaskId.value,
        cycleCount: cycleCount.value
      }
    },
    { deep: true }
  )

  // ---------------- getters ----------------
  /** 已流逝秒数：暂停时取固化值，运行中用时间戳实时计算 */
  const elapsed = computed(() => {
    // 显式读取 now，建立响应式依赖，tick 后本 getter 才会重算
    void now.value
    if (isRunning.value && startedAt.value) {
      return elapsedBeforePause.value + (Date.now() - startedAt.value) / 1000
    }
    return elapsedBeforePause.value
  })

  const remainingSeconds = computed(() => Math.max(0, duration.value - elapsed.value))

  const progress = computed(() => {
    if (duration.value <= 0) return 0
    return Math.min(1, Math.max(0, elapsed.value / duration.value))
  })

  const formattedTime = computed(() => formatClock(remainingSeconds.value))

  const phaseLabel = computed(
    () =>
      ({
        idle: '待开始',
        focus: '专注中',
        shortBreak: '短休息',
        longBreak: '长休息'
      })[phase.value]
  )

  const activeTask = computed(() => {
    if (!activeTaskId.value) return null
    return useTaskStore().items.find((t) => t.id === activeTaskId.value) ?? null
  })

  // ---------------- actions ----------------

  /** 开始一轮专注（idle / 重置后调用）；也可传入任务 id */
  function start(taskId) {
    if (taskId) activeTaskId.value = taskId
    phase.value = 'focus'
    duration.value = settingsStore.settings.workDuration
    elapsedBeforePause.value = 0
    startedAt.value = Date.now()
    isRunning.value = true
    if (settingsStore.settings.soundEnabled) playChime('start')
  }

  /** 暂停：把当前流逝时间固化到 elapsedBeforePause */
  function pause() {
    if (!isRunning.value) return
    elapsedBeforePause.value = elapsed.value
    startedAt.value = null
    isRunning.value = false
  }

  /** 继续：重新记录起始时间戳，之前累计的时间保留 */
  function resume() {
    if (isRunning.value || phase.value === 'idle') return
    startedAt.value = Date.now()
    isRunning.value = true
  }

  /** 重置回 idle（不写统计） */
  function reset() {
    isRunning.value = false
    startedAt.value = null
    elapsedBeforePause.value = 0
    phase.value = 'idle'
    duration.value = settingsStore.settings.workDuration
  }

  /** 跳过当前轮：专注阶段记一条 completed=false 的记录，然后进入休息 */
  function skip() {
    if (phase.value === 'focus') {
      recordSession(false)
    }
    advanceAfterFinish()
  }

  /** 倒计时自然结束：记 completed=true 的记录，然后进入休息/下一轮 */
  function finish() {
    if (phase.value === 'focus') {
      recordSession(true)
    }
    advanceAfterFinish()
  }

  /** 写入一条 session 到 stats，并回写任务的番茄完成数 */
  function recordSession(completed) {
    const actualElapsed = Math.min(duration.value, Math.round(elapsed.value))
    statsStore.addSession({
      id: uid('ses'),
      taskId: activeTaskId.value,
      phase: phase.value,
      startedAt: startedAt.value ?? Date.now() - actualElapsed * 1000,
      duration: actualElapsed,
      completed
    })

    if (completed && activeTaskId.value) {
      const tasksStore = useTaskStore()
      const task = tasksStore.items.find((t) => t.id === activeTaskId.value)
      if (task) {
        tasksStore.update(task.id, {
          completedPomodoros: task.completedPomodoros + 1
        })
      }
    }
  }

  /** 一轮结束后的状态流转：专注 -> 休息；休息 -> 下一轮专注准备态 */
  function advanceAfterFinish() {
    const settings = settingsStore.settings

    if (phase.value === 'focus') {
      cycleCount.value += 1
      const isLongBreak = cycleCount.value % settings.longBreakInterval === 0
      phase.value = isLongBreak ? 'longBreak' : 'shortBreak'
      duration.value = isLongBreak ? settings.longBreak : settings.shortBreak
      elapsedBeforePause.value = 0
      startedAt.value = settings.autoStartNext ? Date.now() : null
      isRunning.value = settings.autoStartNext
      if (settings.soundEnabled) playChime(isLongBreak ? 'break' : 'finish')
      return
    }

    // 休息结束：回到专注准备态
    phase.value = 'focus'
    duration.value = settings.workDuration
    elapsedBeforePause.value = 0
    startedAt.value = settings.autoStartNext ? Date.now() : null
    isRunning.value = settings.autoStartNext
    if (settings.autoStartNext && settings.soundEnabled) playChime('start')
  }

  function selectTask(taskId) {
    activeTaskId.value = taskId
  }

  return {
    // state
    phase,
    isRunning,
    startedAt,
    duration,
    elapsedBeforePause,
    activeTaskId,
    cycleCount,
    now,
    // getters
    elapsed,
    remainingSeconds,
    progress,
    formattedTime,
    phaseLabel,
    activeTask,
    // actions
    start,
    pause,
    resume,
    reset,
    skip,
    finish,
    selectTask,
    tick
  }
})
