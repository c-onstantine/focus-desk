/**
 * v-focus —— 元素挂载后自动聚焦
 *
 * 用法：
 *   <input v-focus />
 *   <BaseModal v-model:open="open"><input v-focus="200" /></BaseModal>
 *
 * 原理：自定义指令是一个对象，Vue 在元素生命周期节点调用钩子：
 * - mounted：元素插入 DOM 后调用，此时可以安全 focus；
 * - unmounted：元素移除时清理定时器，避免泄漏。
 *
 * 传值：v-focus="200" 表示延迟 200ms 再聚焦（等弹窗过渡动画结束）。
 */
export const vFocus = {
  mounted(el, binding) {
    // 允许通过 v-focus="false" 显式禁用（指令仍会绑定，但不执行聚焦）
    if (binding.value === false || binding.value === null) return
    const delay = typeof binding.value === 'number' ? binding.value : 0
    el._focusTimer = window.setTimeout(() => {
      el.focus()
      // 输入框聚焦后全选内容，方便直接覆盖输入
      if (typeof el.select === 'function') el.select()
    }, delay)
  },
  unmounted(el) {
    if (el._focusTimer) {
      window.clearTimeout(el._focusTimer)
      el._focusTimer = null
    }
  }
}

export default vFocus
