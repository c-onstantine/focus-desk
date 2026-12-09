/**
 * v-debounce —— 事件防抖指令
 *
 * 用法：
 *   <button v-debounce:click="handleSubmit">提交</button>
 *   <input v-debounce:input="{ handler: onSearch, wait: 400 }" />
 *
 * 原理：
 * - 指令在 mounted 时给元素绑定事件，事件触发后延迟 wait 毫秒执行 handler，
 *   期间再次触发会重置计时器（典型场景：搜索框输入、防止重复提交）；
 * - updated 钩子处理 handler / wait 变化的情况，先解绑旧监听再绑新的；
 * - unmounted 时移除监听并取消待执行的定时器，防止内存泄漏。
 *
 * 注意：指令拿到的是真实 DOM 事件，handler 会收到原生 Event 对象。
 */

function createDebounced(handler, wait) {
  let timer = null
  const debounced = (...args) => {
    if (timer !== null) window.clearTimeout(timer)
    timer = window.setTimeout(() => {
      timer = null
      handler(...args)
    }, wait)
  }
  debounced.cancel = () => {
    if (timer !== null) {
      window.clearTimeout(timer)
      timer = null
    }
  }
  return debounced
}

function normalize(value) {
  if (typeof value === 'function') return { handler: value, wait: 300 }
  if (value && typeof value === 'object') {
    return { handler: value.handler, wait: value.wait ?? 300 }
  }
  return { handler: null, wait: 300 }
}

export const vDebounce = {
  mounted(el, binding) {
    const { handler, wait } = normalize(binding.value)
    if (typeof handler !== 'function') return

    el._debounceEvent = binding.arg || 'click'
    el._debounced = createDebounced(handler, wait)
    el.addEventListener(el._debounceEvent, el._debounced)
  },

  updated(el, binding) {
    // 绑定值变化（如父组件传入的 handler 引用变化）时重建防抖函数
    if (binding.value === binding.oldValue) return

    const { handler, wait } = normalize(binding.value)
    if (el._debounced) {
      el.removeEventListener(el._debounceEvent, el._debounced)
      el._debounced.cancel?.()
    }
    if (typeof handler !== 'function') return

    el._debounceEvent = binding.arg || el._debounceEvent || 'click'
    el._debounced = createDebounced(handler, wait)
    el.addEventListener(el._debounceEvent, el._debounced)
  },

  unmounted(el) {
    if (el._debounced && el._debounceEvent) {
      el.removeEventListener(el._debounceEvent, el._debounced)
      el._debounced.cancel?.()
    }
    el._debounced = null
  }
}

export default vDebounce
