import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { usePersist } from '@/composables/usePersist'
import { uid } from '@/utils/id'
import { todayKey } from '@/utils/date'

/**
 * 任务 store
 *
 * 设计要点：
 * - items 是唯一的任务数据源（持久化到 focusdesk:tasks）；
 * - filter / sortBy 是 UI 状态，不持久化（刷新后回到默认筛选）；
 * - filteredItems / todayItems / countByStatus 都是 getter 派生，
 *   组件永远不自己 filter，避免多处逻辑不一致；
 * - 拖拽排序 reorder 的下标基于「筛选后的列表」，内部映射回全量数组。
 */

const PRIORITY_WEIGHT = { high: 3, normal: 2, low: 1 }

export const useTaskStore = defineStore('tasks', () => {
  const items = usePersist('focusdesk:tasks', [])

  // 筛选与排序属于 UI 状态，不持久化
  const filter = ref({ status: 'all', priority: 'all', keyword: '' })
  const sortBy = ref('createdAt') // createdAt | priority | dueDate

  /** 筛选 + 排序后的列表（TasksView 与拖拽都用它） */
  const filteredItems = computed(() => {
    const keyword = filter.value.keyword.trim().toLowerCase()

    const list = items.value.filter((task) => {
      if (filter.value.status !== 'all' && task.status !== filter.value.status) return false
      if (filter.value.priority !== 'all' && task.priority !== filter.value.priority) return false
      if (keyword) {
        const haystack = `${task.title} ${task.note} ${(task.tags || []).join(' ')}`.toLowerCase()
        if (!haystack.includes(keyword)) return false
      }
      return true
    })

    return [...list].sort((a, b) => {
      // 已完成的任务始终沉底
      const doneDiff = Number(a.status === 'done') - Number(b.status === 'done')
      if (doneDiff !== 0) return doneDiff

      if (sortBy.value === 'priority') {
        return PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority]
      }
      if (sortBy.value === 'dueDate') {
        // 无截止日期的排最后
        return (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31')
      }
      // 默认按创建时间倒序（新的在前）
      return b.createdAt - a.createdAt
    })
  })

  /** 今日视图：未完成且（无截止日期 或 截止日期 <= 今天，含逾期） */
  const todayItems = computed(() => {
    const today = todayKey()
    return items.value
      .filter((task) => task.status !== 'done' && (!task.dueDate || task.dueDate <= today))
      .sort(
        (a, b) =>
          PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority] || b.createdAt - a.createdAt
      )
  })

  const countByStatus = computed(() => ({
    all: items.value.length,
    todo: items.value.filter((t) => t.status === 'todo').length,
    doing: items.value.filter((t) => t.status === 'doing').length,
    done: items.value.filter((t) => t.status === 'done').length
  }))

  function add(payload) {
    const task = {
      id: uid('task'),
      title: payload.title,
      note: payload.note || '',
      status: payload.status || 'todo',
      priority: payload.priority || 'normal',
      tags: payload.tags || [],
      dueDate: payload.dueDate || '',
      estimatedPomodoros: payload.estimatedPomodoros || 1,
      completedPomodoros: 0,
      createdAt: Date.now(),
      completedAt: null,
      order: items.value.length
    }
    items.value.unshift(task)
    return task
  }

  function update(id, patch) {
    const index = items.value.findIndex((t) => t.id === id)
    if (index === -1) return
    const previous = items.value[index]
    const next = { ...previous, ...patch }

    // 状态流转时维护 completedAt
    if (patch.status === 'done' && previous.status !== 'done') {
      next.completedAt = Date.now()
    } else if (patch.status && patch.status !== 'done') {
      next.completedAt = null
    }
    items.value[index] = next
  }

  function remove(id) {
    const index = items.value.findIndex((t) => t.id === id)
    if (index !== -1) items.value.splice(index, 1)
  }

  /** 状态循环：todo -> doing -> done -> todo */
  function toggleStatus(id) {
    const task = items.value.find((t) => t.id === id)
    if (!task) return
    const next = task.status === 'done' ? 'todo' : task.status === 'todo' ? 'doing' : 'done'
    update(id, { status: next })
  }

  /**
   * 拖拽排序。
   * @param {number} fromIndex 拖拽起始下标（filteredItems 中的下标）
   * @param {number} toIndex 放置目标下标（filteredItems 中的下标）
   */
  function reorder(fromIndex, toIndex) {
    const visible = filteredItems.value
    const fromTask = visible[fromIndex]
    const toTask = visible[toIndex]
    if (!fromTask || !toTask || fromTask.id === toTask.id) return

    const fromReal = items.value.findIndex((t) => t.id === fromTask.id)
    if (fromReal === -1) return

    const [moved] = items.value.splice(fromReal, 1)
    // splice 后目标下标会变化，因此按 id 重新定位
    const targetReal = items.value.findIndex((t) => t.id === toTask.id)
    items.value.splice(targetReal, 0, moved)

    // 同步 order 字段（持久化的排序位置）
    items.value.forEach((task, index) => {
      task.order = index
    })
  }

  function setFilter(patch) {
    Object.assign(filter.value, patch)
  }

  function setSortBy(value) {
    sortBy.value = value
  }

  function clearAll() {
    items.value = []
  }

  return {
    items,
    filter,
    sortBy,
    filteredItems,
    todayItems,
    countByStatus,
    add,
    update,
    remove,
    toggleStatus,
    reorder,
    setFilter,
    setSortBy,
    clearAll
  }
})
