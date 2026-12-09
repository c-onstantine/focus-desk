import { ref, computed, shallowRef, watch, onUnmounted } from 'vue'

/**
 * useVirtualList —— 固定行高虚拟滚动（第 5 轮性能优化）
 *
 * 原理：
 * - 不管数据多少，DOM 里只渲染「可视区 + 上下缓冲行」；
 * - 用一个高度 = 总条数 × 行高 的占位容器撑起滚动条；
 * - 根据 scrollTop 算出可见区间，只把区间内的数据交给渲染函数；
 * - 数据源用 shallowRef：1000 条任务不需要全部做深层响应式代理，
 *   只有真正渲染的行才需要响应式，降低初始化与 diff 开销。
 *
 * 适用：行高固定、数据量 > 300 的长列表。
 * 不适用：行高不固定（需动态测量）、需要整页滚动而非容器滚动的场景。
 *
 * @param {object} [options]
 * @param {number} [options.itemHeight=112] 每行固定高度（px）
 * @param {number} [options.buffer=5] 上下各多渲染的缓冲行数，避免快速滚动白屏
 */
export function useVirtualList(options = {}) {
  const { itemHeight = 112, buffer = 5 } = options

  const containerRef = ref(null)
  const scrollTop = ref(0)
  const viewportHeight = ref(0)

  // shallowRef：只代理 .value 这一层，数组内部对象不做深层响应式
  const source = shallowRef([])

  const totalHeight = computed(() => source.value.length * itemHeight)

  const visibleRange = computed(() => {
    const start = Math.max(0, Math.floor(scrollTop.value / itemHeight) - buffer)
    const visibleCount = Math.ceil(viewportHeight.value / itemHeight) + buffer * 2
    const end = Math.min(source.value.length, start + visibleCount)
    return { start, end }
  })

  /** 交给模板渲染的行：附带全局下标与绝对偏移量 */
  const visibleItems = computed(() => {
    const { start, end } = visibleRange.value
    const result = []
    for (let i = start; i < end; i++) {
      result.push({
        item: source.value[i],
        index: i,
        offsetTop: i * itemHeight
      })
    }
    return result
  })

  const onScroll = (event) => {
    scrollTop.value = event.target.scrollTop
  }

  /** 筛选 / 换数据源后回到顶部 */
  const resetScroll = () => {
    scrollTop.value = 0
    if (containerRef.value) containerRef.value.scrollTop = 0
  }

  const setItems = (list) => {
    source.value = list
  }

  let resizeObserver = null

  // 用 watch 监听容器 ref：容器可能由 v-if 延迟渲染（如数据量超过阈值才启用虚拟列表），
  // 此时 onMounted 里拿不到元素，watch 能在元素挂载后再测量并监听尺寸变化。
  watch(
    containerRef,
    (element) => {
      if (!element) return
      viewportHeight.value = element.clientHeight
      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver?.disconnect()
        resizeObserver = new ResizeObserver((entries) => {
          viewportHeight.value = entries[0].contentRect.height
        })
        resizeObserver.observe(element)
      }
    },
    { flush: 'post' }
  )

  onUnmounted(() => {
    resizeObserver?.disconnect()
  })

  return {
    containerRef,
    visibleItems,
    totalHeight,
    itemHeight,
    onScroll,
    setItems,
    resetScroll
  }
}
