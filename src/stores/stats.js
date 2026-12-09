import { defineStore } from 'pinia'
import { computed } from 'vue'
import { usePersist } from '@/composables/usePersist'
import { toDateKey, lastNDaysKeys } from '@/utils/date'
import { useTaskStore } from './tasks'

/**
 * 统计 store
 *
 * 核心原则：只持久化原始 session 记录，所有「结果数字」都是 getter 派生。
 * 这样永远不会出现「统计卡片和明细对不上」的经典 bug——
 * 因为不存在第二份需要同步的统计数据。
 *
 * 时区：按本地时区聚合（toDateKey 用 getFullYear/getMonth/getDate），
 * 禁止用 toISOString() 切日期（UTC 会让北京凌晨的记录跑到前一天）。
 */

export const useStatsStore = defineStore('stats', () => {
  const sessions = usePersist('focusdesk:sessions', [])

  /** 今天的全部记录（含休息） */
  const todaySessions = computed(() => {
    const today = toDateKey(Date.now())
    return sessions.value.filter((s) => toDateKey(s.startedAt) === today)
  })

  /** 今日专注分钟数（只统计 focus 阶段） */
  const todayMinutes = computed(() =>
    Math.round(
      todaySessions.value
        .filter((s) => s.phase === 'focus')
        .reduce((sum, s) => sum + s.duration, 0) / 60
    )
  )

  /** 今日完成的番茄数 */
  const todayCount = computed(
    () => todaySessions.value.filter((s) => s.phase === 'focus' && s.completed).length
  )

  /** 最近 7 天：[{ date: 'YYYY-MM-DD', minutes, count }]，含没有记录的日期（补 0） */
  const last7Days = computed(() => {
    const keys = lastNDaysKeys(7)
    const bucket = new Map(
      keys.map((date) => [date, { date, minutes: 0, count: 0 }])
    )

    for (const session of sessions.value) {
      const key = toDateKey(session.startedAt)
      const row = bucket.get(key)
      if (!row) continue // 超出 7 天窗口的记录忽略
      row.minutes += session.duration / 60
      if (session.phase === 'focus' && session.completed) row.count += 1
    }

    return keys.map((date) => ({
      ...bucket.get(date),
      minutes: Math.round(bucket.get(date).minutes)
    }))
  })

  /** 连续专注天数：从今天（或昨天，若今天还没记录）往前数 */
  const streakDays = computed(() => {
    const focusDays = new Set(
      sessions.value
        .filter((s) => s.phase === 'focus' && s.completed)
        .map((s) => toDateKey(s.startedAt))
    )

    const cursor = new Date()
    if (!focusDays.has(toDateKey(cursor.getTime()))) {
      cursor.setDate(cursor.getDate() - 1)
    }

    let streak = 0
    while (focusDays.has(toDateKey(cursor.getTime()))) {
      streak += 1
      cursor.setDate(cursor.getDate() - 1)
    }
    return streak
  })

  /** 每个任务累计专注秒数：{ [taskId]: seconds }，任务详情页用 */
  const taskMinutesMap = computed(() => {
    const map = {}
    for (const session of sessions.value) {
      if (!session.taskId) continue
      map[session.taskId] = (map[session.taskId] || 0) + session.duration
    }
    return map
  })

  /** 按标签聚合专注分钟（需要跨 store 读 tasks 拿 tags） */
  const tagMinutes = computed(() => {
    const tasksStore = useTaskStore()
    const result = {}

    for (const session of sessions.value) {
      if (!session.taskId) continue
      const task = tasksStore.items.find((t) => t.id === session.taskId)
      if (!task) continue
      const tags = task.tags && task.tags.length ? task.tags : ['未分类']
      for (const tag of tags) {
        result[tag] = (result[tag] || 0) + session.duration
      }
    }

    return Object.entries(result)
      .map(([name, seconds]) => ({ name, minutes: Math.round(seconds / 60) }))
      .sort((a, b) => b.minutes - a.minutes)
  })

  function addSession(session) {
    sessions.value.push(session)
  }

  function clearSessions() {
    sessions.value = []
  }

  return {
    sessions,
    todaySessions,
    todayMinutes,
    todayCount,
    last7Days,
    streakDays,
    taskMinutesMap,
    tagMinutes,
    addSession,
    clearSessions
  }
})
