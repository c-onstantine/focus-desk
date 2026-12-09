import { ref, watch } from 'vue'

/**
 * usePersist —— 响应式状态 ↔ localStorage 的双向同步
 *
 * 为什么自己写而不用 pinia-plugin-persistedstate？
 * 1. 理解「序列化边界」：localStorage 只能存字符串，函数 / undefined / Symbol 会丢失；
 * 2. 理解 watch 深度监听如何把状态变化落盘；
 * 3. 理解 storage 事件如何做跨标签页同步。
 *
 * @template T
 * @param {string} key 存储键，建议加项目前缀，如 focusdesk:tasks
 * @param {T} initialValue 首次读取（或数据损坏）时的初始值
 * @param {object} [options]
 * @param {Storage} [options.storage=window.localStorage] 可替换为 sessionStorage
 * @param {boolean} [options.merge=false] 读取对象时是否与初始值浅合并（用于字段升级兜底）
 * @param {boolean} [options.syncTabs=true] 是否监听其他标签页的 storage 事件
 * @returns {import('vue').Ref<T>} 一个普通 ref，可直接作为 Pinia setup store 的 state
 */
export function usePersist(key, initialValue, options = {}) {
  const { storage = window.localStorage, merge = false, syncTabs = true } = options

  const clone = (value) => JSON.parse(JSON.stringify(value))

  /** 读取并反序列化；任何异常都回退初始值，保证应用不白屏 */
  const read = () => {
    try {
      const raw = storage.getItem(key)
      if (raw === null || raw === undefined) return clone(initialValue)
      const parsed = JSON.parse(raw)

      // 浅合并：旧版本数据缺少新增字段时，用默认值补齐
      if (
        merge &&
        isPlainObject(initialValue) &&
        isPlainObject(parsed)
      ) {
        return { ...clone(initialValue), ...parsed }
      }
      return parsed
    } catch (err) {
      console.warn(`[usePersist] 读取 "${key}" 失败，回退初始值：`, err)
      return clone(initialValue)
    }
  }

  const state = ref(read())

  // 深度监听：state 内部任意层级变化都序列化写入
  watch(
    state,
    (value) => {
      try {
        storage.setItem(key, JSON.stringify(value))
      } catch (err) {
        // 常见原因：QuotaExceededError（配额超限）、隐私模式禁用存储
        console.error(`[usePersist] 写入 "${key}" 失败：`, err)
      }
    },
    { deep: true }
  )

  // 跨标签页同步：storage 事件只在「其他」标签页触发，当前页不会触发
  if (syncTabs && typeof window !== 'undefined') {
    window.addEventListener('storage', (event) => {
      if (event.key !== key) return
      if (event.newValue === null) {
        state.value = clone(initialValue)
        return
      }
      try {
        state.value = JSON.parse(event.newValue)
      } catch {
        /* 其他标签写入了损坏数据，忽略即可 */
      }
    })
  }

  return state
}

function isPlainObject(value) {
  return Object.prototype.toString.call(value) === '[object Object]'
}
