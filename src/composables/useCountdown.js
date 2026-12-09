import { ref, onMounted, onActivated, onUnmounted } from 'vue'

/**
 * useCountdown —— 只负责「每秒触发一次重渲染」，不负责计时。
 *
 * 核心设计（面试高频）：
 * - 真实时间永远来自 Date.now() 时间戳，setInterval 只是心跳；
 * - 浏览器切后台后 setInterval 会被节流甚至暂停，但时间戳不会停，
 *   回到前台时 onActivated / visibilitychange 立即校准，显示不会漂移；
 * - 组件被 <keep-alive> 缓存时不卸载，interval 保留；重新激活时立刻 update。
 *
 * @param {number} [intervalMs=1000] 心跳间隔
 * @param {(ts: number) => void} [onTick] 每次心跳的回调（用于驱动外部 getter 重算）
 * @returns {{ now: import('vue').Ref<number>, update: () => void, start: () => void, stop: () => void }}
 */
export function useCountdown(intervalMs = 1000, onTick = null) {
  const now = ref(Date.now())
  let timer = null

  const update = () => {
    now.value = Date.now()
    // 允许调用方在每次心跳时同步外部状态（如驱动 store 中依赖时间的 getter 重算）
    if (typeof onTick === 'function') onTick(now.value)
  }

  const start = () => {
    if (timer !== null) return
    timer = window.setInterval(update, intervalMs)
  }

  const stop = () => {
    if (timer !== null) {
      window.clearInterval(timer)
      timer = null
    }
  }

  // 页面从后台切回前台时立即校准（比等下一次 tick 更及时）
  const handleVisibility = () => {
    if (document.visibilityState === 'visible') update()
  }

  onMounted(() => {
    start()
    document.addEventListener('visibilitychange', handleVisibility)
  })

  // keep-alive 缓存的组件重新进入时触发（首次挂载也会触发一次，无害）
  onActivated(update)

  onUnmounted(() => {
    stop()
    document.removeEventListener('visibilitychange', handleVisibility)
  })

  return { now, update, start, stop }
}
