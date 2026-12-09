# 03 · 组合式函数 Composables：把可复用逻辑抽成 `useXxx`

> 对应设计第 1–5 轮，是本项目复用度最高的一层。本篇回答：
> 1. 什么是 composable？它和 mixin、工具函数有什么区别？
> 2. `usePersist` 如何实现「响应式状态 ↔ localStorage」双向同步？
> 3. `useCountdown` 为什么只做心跳、不做计时？
> 4. `useTheme` 如何用 CSS 变量 + provide/inject 实现整站换肤？
> 5. `useVirtualList` 的虚拟滚动原理与 `flush: 'post'` 的作用？

---

## 1. 什么是 Composable

Composable 是一个**以 `use` 开头、内部使用响应式 API 和生命周期钩子、返回响应式状态与方法的函数**。它把「有状态的、可复用的逻辑」从组件里抽出来，让多个组件共享同一套逻辑，同时避免 Vue 2 mixin 的命名冲突、来源不清、数据不透明等问题。

```js
// 最小示例：useMouse 跟踪鼠标位置
import { ref, onMounted, onUnmounted } from 'vue'
export function useMouse() {
  const x = ref(0)
  const y = ref(0)
  function update(e) { x.value = e.clientX; y.value = e.clientY }
  onMounted(() => window.addEventListener('mousemove', update))
  onUnmounted(() => window.removeEventListener('mousemove', update))
  return { x, y }
}
```

组件里：

```js
const { x, y } = useMouse()
```

**关键特征**：

- 内部可以有 `ref/reactive/computed/watch`；
- 可以注册生命周期钩子（`onMounted` 等），这些钩子绑定到**调用它的那个组件实例**；
- 返回响应式状态和方法，调用方按需解构；
- 每次调用都会创建一份独立的状态（除非你把状态提到函数外部做成单例，见 `useTheme` 的注意点）。

> 与普通工具函数的区别：工具函数（如 `utils/date.js` 的 `formatClock`）是**无状态纯函数**；composable 是**有状态、可能注册副作用/生命周期**的逻辑单元。

本项目 `src/composables/` 下有四个：`usePersist`、`useCountdown`、`useTheme`、`useVirtualList`。

---

## 2. `usePersist`：响应式状态与 localStorage 同步

文件：`src/composables/usePersist.js`。这是本项目最值得逐行读懂的 composable。

### 2.1 它解决什么问题

Pinia 的 state 存在内存里，刷新就没了。我们希望：

1. 初始化时从 `localStorage` 读；
2. 状态变化时自动写回；
3. 旧版本数据缺字段时用默认值补齐；
4. 数据损坏（JSON 解析失败）时不白屏；
5. 多个标签页之间能同步。

### 2.2 逐段拆解

**① 读取 + 容错 + 浅合并**

```js
const read = () => {
  try {
    const raw = storage.getItem(key)
    if (raw === null || raw === undefined) return clone(initialValue)
    const parsed = JSON.parse(raw)
    if (merge && isPlainObject(initialValue) && isPlainObject(parsed)) {
      return { ...clone(initialValue), ...parsed }   // 默认值补齐缺失字段
    }
    return parsed
  } catch (err) {
    console.warn(`[usePersist] 读取 "${key}" 失败，回退初始值：`, err)
    return clone(initialValue)
  }
}
```

- `clone` 用 `JSON.parse(JSON.stringify())` 深拷贝默认值，避免多个 store 共享同一个默认对象引用被污染；
- `merge: true` 时做**浅合并**：`{ ...默认值, ...本地数据 }`。比如以后给 settings 新增一个 `focusMode` 字段，老用户本地数据里没有，合并后自动补上默认值，不会出现 `undefined`。
- `try/catch` 兜底：localStorage 里的数据被手动改坏、或被其他版本写了非法 JSON，应用仍能启动。

**② 响应式 state + 深度监听落盘**

```js
const state = ref(read())

watch(state, (value) => {
  try {
    storage.setItem(key, JSON.stringify(value))
  } catch (err) {
    // QuotaExceededError（配额超限）、隐私模式禁用存储等
    console.error(`[usePersist] 写入 "${key}" 失败：`, err)
  }
}, { deep: true })
```

- `deep: true`：state 内部任意层级变化（如 `settings.workDuration = 1500`）都能触发；
- 写入也包 `try/catch`：localStorage 一般 5MB 上限，超限时不能让应用崩溃。

**③ 跨标签页同步（storage 事件）**

```js
window.addEventListener('storage', (event) => {
  if (event.key !== key) return
  if (event.newValue === null) { state.value = clone(initialValue); return }
  try { state.value = JSON.parse(event.newValue) } catch {}
})
```

**重要知识点**：`storage` 事件**只在「其他」标签页触发，当前写入的标签页不会触发**（这是浏览器规范，避免自己通知自己）。所以你在 A 标签改了任务，B 标签的 `usePersist` 会收到事件并更新，A 标签则靠自己的 watch 落盘。

### 2.3 在 store 里怎么用

`src/stores/settings.js`：

```js
export const useSettingsStore = defineStore('settings', () => {
  const settings = usePersist('focusdesk:settings', DEFAULT_SETTINGS, { merge: true })
  function update(patch) {
    settings.value = { ...settings.value, ...patch }
  }
  return { settings, update }
})
```

`usePersist` 返回的是一个普通 `ref`，直接作为 setup store 的 state 返回即可。Pinia 会把它解包成 `settingsStore.settings`，而它内部的 deep watch 负责自动落盘——**业务代码里没有任何手动 `localStorage.setItem`**（除了 `DataSettings` 的导入/清空这种批量操作）。

### 2.4 为什么不直接用 pinia-plugin-persistedstate

设计文档刻意要求自写，目的是让你理解：

- **序列化边界**：localStorage 只能存字符串，函数、`undefined`、`Symbol`、循环引用会丢失或报错；
- **watch 深度监听**如何把状态变化落盘；
- **storage 事件**的跨标签页语义；
- **数据迁移**：`main.js` 里初始化了 `focusdesk:version`，未来做数据结构升级时可以据此写迁移函数。

理解了 `usePersist`，再看任何持久化插件的源码都会非常轻松。

---

## 3. `useCountdown`：只做「心跳」，不做「计时」

文件：`src/composables/useCountdown.js`。

### 3.1 代码

```js
export function useCountdown(intervalMs = 1000, onTick = null) {
  const now = ref(Date.now())
  let timer = null

  const update = () => {
    now.value = Date.now()
    if (typeof onTick === 'function') onTick(now.value)
  }
  const start = () => { if (timer !== null) return; timer = window.setInterval(update, intervalMs) }
  const stop = () => { if (timer !== null) { clearInterval(timer); timer = null } }

  const handleVisibility = () => {
    if (document.visibilityState === 'visible') update()   // 回到前台立即校准
  }

  onMounted(() => {
    start()
    document.addEventListener('visibilitychange', handleVisibility)
  })
  onActivated(update)   // keep-alive 重新激活时立即校准
  onUnmounted(() => {
    stop()
    document.removeEventListener('visibilitychange', handleVisibility)
  })

  return { now, update, start, stop }
}
```

### 3.2 为什么它不负责计时（面试高频）

新手常写：

```js
// ❌ 错误：用 setInterval 每秒把剩余秒数 -1
const remaining = ref(1500)
setInterval(() => remaining.value--, 1000)
```

问题：

1. **`setInterval` 不保证精确**。主线程繁忙（渲染大列表、长任务）时回调会延迟，累积误差；
2. **浏览器切后台会节流定时器**（后台标签页的 setInterval 通常被限制到 ≥1000ms，甚至被冻结），回来后时间已经过了很久，但你的「每秒 -1」只减了几次，显示严重偏慢；
3. 系统休眠、电脑睡眠后定时器可能暂停。

本项目的正确做法是**时间戳校准**（`src/stores/timer.js`）：

```js
// 真实流逝时间永远由绝对时间戳计算
elapsed = elapsedBeforePause + (isRunning ? (Date.now() - startedAt) / 1000 : 0)
```

`setInterval` 只负责每秒调用一次 `tick()` 触发 UI 重算，**它不负责累加时间**。哪怕定时器被节流，回到前台时 `Date.now() - startedAt` 依然是真实经过的时间，显示立刻正确。

### 3.3 三个生命周期钩子的作用

- `onMounted`：组件挂载后启动心跳、注册 `visibilitychange`；
- `onActivated`：被 `<keep-alive>` 缓存的组件重新进入时触发，立即 `update()` 校准（首次挂载也会触发一次，无害）；
- `onUnmounted`：组件真正销毁时 `clearInterval` 并移除事件监听，**防止内存泄漏**（设计第 1 轮验收项：卸载时 clearInterval，控制台无泄漏警告）。

> 注意：今日页 `TodayView` 被 keep-alive 缓存，切走时它只是 deactivated 而不是 unmounted，所以 interval 继续运行——这正是我们想要的（计时不中断）。真正离开应用/关闭页面时才清理。

### 3.4 调用方式

`TodayView.vue`：

```js
useCountdown(1000, () => timer.tick())
```

每秒心跳 → `timer.tick()` 更新 store 里的响应式 `now` → 依赖 `now` 的 `elapsed/remainingSeconds/progress/formattedTime` getter 重算 → 视图更新。这条链路在第 01 篇 4.4 节讲过。

---

## 4. `useTheme`：CSS 变量 + 根节点属性实现整站换肤

文件：`src/composables/useTheme.js`。

### 4.1 原理：不写两套样式，只切换 CSS 变量

`src/assets/styles/variables.css` 用「中性色 + 语义色 + 强调色」三层令牌组织：`:root` 定义亮色变量，`[data-theme='dark']` 覆盖暗色中性/语义变量，再用**双属性选择器** `[data-theme='dark'][data-accent='pine']` 覆盖每套强调色的暗色值：

```css
:root { --accent: #4f46e5; --bg: #f5f6fa; --text: #1c1f2b; /* ... */ }
[data-theme='dark'] { --bg: #0f1116; --text: #e7e9f0; /* ... */ }

/* 亮色：5 套强调色（默认 indigo） */
[data-accent='indigo']     { --accent: #4f46e5; --accent-strong: #4338ca; --accent-contrast: #fff; }
[data-accent='pine']       { --accent: #0f766e; --accent-strong: #115e59; --accent-contrast: #fff; }
[data-accent='terracotta'] { --accent: #d9531e; --accent-strong: #b8431a; --accent-contrast: #fff; }
[data-accent='raspberry']   { --accent: #e11d48; --accent-strong: #be123c; --accent-contrast: #fff; }
[data-accent='mono']       { --accent: #1c1c1e; --accent-strong: #000;    --accent-contrast: #fff; }

/* 暗色：主色提亮、按钮文字改用深色对比色，保证深底上的对比度 */
[data-theme='dark'][data-accent='indigo'] { --accent: #818cf8; --accent-strong: #a5b4fc; --accent-contrast: #141633; }
[data-theme='dark'][data-accent='pine']    { --accent: #2dd4bf; --accent-strong: #5eead4; --accent-contrast: #042f2e; }
/* 其余三套同理 */
```

组件样式全部使用变量（如 `background: var(--bg-elevated); color: var(--text)`）。切换 `<html>` 上的 `data-theme` / `data-accent` 属性，浏览器自动重新计算所有变量，**组件代码零改动**。五套配色的气质、适用场景与暗色双属性覆盖的原因，见 [11 响应式布局与配色系统](./11-响应式布局与配色系统.md)。

### 4.2 composable 逻辑

```js
export const THEME_INJECTION_KEY = Symbol('theme')

export function useTheme() {
  const settingsStore = useSettingsStore()

  const resolvedTheme = computed(() => {
    const t = settingsStore.settings.theme
    if (t === 'light' || t === 'dark') return t
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  })

  const apply = () => {
    const root = document.documentElement
    root.dataset.theme = resolvedTheme.value
    root.dataset.accent = settingsStore.settings.accent || 'indigo'
  }

  watch([resolvedTheme, () => settingsStore.settings.accent], apply, { immediate: true })

  // 系统主题变化（仅 system 模式响应）
  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
  mediaQuery.addEventListener('change', (event) => {
    if (settingsStore.settings.theme === 'system') {
      document.documentElement.dataset.theme = event.matches ? 'dark' : 'light'
    }
  })

  const toggleTheme = () => {
    setTheme(resolvedTheme.value === 'dark' ? 'light' : 'dark')
  }

  return { theme: computed(() => settingsStore.settings.theme), resolvedTheme, setTheme, toggleTheme, apply }
}
```

要点：

- `theme: 'system'` 时用 `matchMedia` 解析成实际的 light/dark，并监听系统主题变化；
- `watch(..., { immediate: true })` 在 App 启动时立即把属性写到 `<html>`；
- 主题偏好存在 settings store（`usePersist` 持久化），刷新不丢。

### 4.3 为什么还要 provide/inject

`App.vue` 调用一次 `useTheme()` 并 `provide(THEME_INJECTION_KEY, themeApi)`，后代组件（如 `StatsView`）用 `inject` 拿到 `resolvedTheme`，用于 ECharts 坐标轴颜色跟随主题：

```js
// App.vue
const themeApi = useTheme()
provide(THEME_INJECTION_KEY, themeApi)

// StatsView.vue
const themeApi = inject(THEME_INJECTION_KEY)
watch(() => themeApi?.resolvedTheme.value, () => { renderBar(); renderPie() })
```

为什么不直接在每个组件里 `useTheme()`？因为 `useTheme` 内部会 `addEventListener('change')` 并创建 watcher，多处调用会重复注册监听；在根组件调用一次、通过 inject 共享同一个实例更干净。（第 06 篇专门讲 provide/inject。）

### 4.4 首屏防闪烁（FOUC）

Vue 挂载前，`index.html` 的 `<head>` 里有一段同步内联脚本，在首次绘制前就根据 localStorage 设置好 `data-theme` 和 `data-accent`，同时把旧版强调色 key 迁移到新 key：

```html
<script>
  ;(function () {
    // 旧版强调色 key → 新版配色（兼容老用户本地存档）
    var ACCENT_MIGRATION = {
      violet: 'indigo', blue: 'indigo',
      teal: 'pine', rose: 'raspberry', amber: 'terracotta'
    }
    try {
      var data = JSON.parse(localStorage.getItem('focusdesk:settings') || '{}')
      var theme = data.theme || 'system'
      var dark = theme === 'dark' ||
        (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
      document.documentElement.dataset.theme = dark ? 'dark' : 'light'
      var accent = ACCENT_MIGRATION[data.accent] || data.accent || 'indigo'
      document.documentElement.dataset.accent = accent
    } catch (e) {
      document.documentElement.dataset.theme = 'light'
      document.documentElement.dataset.accent = 'indigo'
    }
  })()
</script>
```

如果没有这段，暗色用户或换过强调色的用户刷新时会先看到一帧默认样式再跳变（Flash Of Unstyled Content）。内联脚本放在 `<head>`、同步执行，能在首次绘制前生效；`settings.js` 的 store 里也有一份同样的迁移映射，保证 Vue 挂载后内存状态与首屏一致。

---

## 5. `useVirtualList`：固定行高虚拟滚动

文件：`src/composables/useVirtualList.js`。第 08 篇会深入性能，这里先讲 composable 结构。

### 5.1 它解决什么问题

1000 条任务如果全部渲染成 DOM，会有上千个卡片、上万个节点，初次渲染和滚动都卡顿。虚拟列表的思路：**DOM 里只保留可视区 + 上下缓冲的十几行**，用一个「总高度 = 条数 × 行高」的占位元素撑起滚动条，滚动时根据 `scrollTop` 计算可见区间，只渲染区间内的数据。

### 5.2 核心计算

```js
const source = shallowRef([])                       // 数据源用 shallowRef
const totalHeight = computed(() => source.value.length * itemHeight)

const visibleRange = computed(() => {
  const start = Math.max(0, Math.floor(scrollTop.value / itemHeight) - buffer)
  const visibleCount = Math.ceil(viewportHeight.value / itemHeight) + buffer * 2
  const end = Math.min(source.value.length, start + visibleCount)
  return { start, end }
})

const visibleItems = computed(() => {
  const { start, end } = visibleRange.value
  const result = []
  for (let i = start; i < end; i++) {
    result.push({ item: source.value[i], index: i, offsetTop: i * itemHeight })
  }
  return result
})
```

模板里（`TasksView.vue`）：

```html
<div ref="containerRef" class="virtual-scroll" @scroll="onScroll">
  <div class="virtual-phantom" :style="{ height: `${totalHeight}px` }">
    <div v-for="row in visibleItems" :key="row.item.id"
         class="virtual-row"
         :style="{ transform: `translateY(${row.offsetTop}px)`, height: `${itemHeight}px` }">
      <TaskItem :task="row.item" :index="row.index" compact ... />
    </div>
  </div>
</div>
```

- `.virtual-phantom` 是撑高滚动条的「占位幽灵」；
- 每行用 `position: absolute` + `transform: translateY(offsetTop)` 定位到正确位置；
- `buffer`（本项目 6 行）上下多渲染几行，避免快速滚动时白屏。

### 5.3 两个关键工程细节

**① 为什么用 `shallowRef`**

1000 条任务对象不需要全部做深层响应式代理（只有真正渲染的十几行需要）。`shallowRef` 只代理 `.value` 这一层，数组内部对象保持普通对象，降低初始化与 diff 开销。注意：这要求你**整体替换** `source.value = list`（本项目 `setItems` 正是如此），而不是修改数组内部元素。

**② 为什么用 `watch(containerRef, ..., { flush: 'post' })` + ResizeObserver**

容器可能由 `v-if="useVirtual"` 延迟渲染（数据超过 300 条才启用虚拟列表），`onMounted` 时容器还不存在，拿不到 `clientHeight`。`flush: 'post'` 让 watcher 在 DOM 更新后执行，此时容器已挂载；再用 `ResizeObserver` 监听容器尺寸变化（窗口缩放、侧栏折叠），实时更新视口高度。

```js
watch(containerRef, (element) => {
  if (!element) return
  viewportHeight.value = element.clientHeight
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver?.disconnect()
    resizeObserver = new ResizeObserver((entries) => {
      viewportHeight.value = entries[0].contentRect.height
    })
    resizeObserver.observe(element)
  }
}, { flush: 'post' })
```

### 5.4 适用与不适用

- **适用**：行高固定、数据量大（>300）、容器内滚动的长列表；
- **不适用**：行高不固定（需要动态测量 + 缓存高度）、整页滚动（应改用窗口滚动方案）、需要复杂跨列布局的表格（可用专门的虚拟表格库）。

---

## 6. 如何判断「该不该抽成 composable」

满足以下任一条件，就值得抽：

1. 同一段有状态逻辑在**两个以上组件**复用（如倒计时、持久化）；
2. 单个组件的 `<script setup>` 超过 200 行，逻辑可以按关注点拆分（如把虚拟滚动、主题、计时分别抽出）；
3. 逻辑需要注册生命周期、事件监听、定时器等副作用，抽出来便于统一清理；
4. 你希望这套逻辑能被单元测试（composable 可以脱离组件用 `effectScope` 测试）。

**不要过度抽取**：只用一次、且没有复用价值的简单逻辑，留在组件里更直观。composable 不是「把代码搬走」，而是「把可复用的状态与行为内聚成一个清晰的单元」。

### 6.1 命名与返回约定

- 命名 `useXxx`（`usePersist`、`useCountdown`）；
- 返回一个对象，包含响应式状态（ref/computed）和方法；
- 副作用在内部用生命周期钩子自动清理，调用方无需关心；
- 若需要全局单例（如主题），可把状态提到函数外部，或像本项目一样在根组件调用一次后 provide。

---

## 7. 动手练习

1. 写一个 `useNow(intervalMs)`，返回一个每秒更新的 `now` ref，并用它在页面上显示当前时间；对比它和 `useCountdown` 的异同。
2. 给 `usePersist` 增加一个 `onChange` 选项，在每次写入时打印日志；再增加 `remove()` 方法删除键。
3. 把 `useTheme` 改成「模块级单例」：把 `settingsStore` 之外的 `resolvedTheme` 等状态提到函数外，使多个组件调用 `useTheme()` 共享同一份监听，而不是靠 provide。体会两种共享方式的区别。
4. 给 `useVirtualList` 增加「动态行高」的支持思路（提示：维护一个 `heightCache: Map<index, number>`，用 `ResizeObserver` 测量每行真实高度，`totalHeight` 改为累加缓存高度）。
5. 在 `DataSettings` 造 1000 条任务后，打开任务页用 Performance 面板录一段滚动，对比「虚拟列表开启/关闭」（可临时把阈值改成 99999）的帧率与 DOM 节点数。

---

## 8. 本篇小结

- Composable 是「有状态、可复用、可注册生命周期」的逻辑单元，约定 `useXxx` 命名。
- `usePersist` 用 ref + deep watch 落盘、读取容错 + 浅合并、storage 事件跨标签同步。
- `useCountdown` 只做心跳，真实时间靠时间戳计算，配合 `onActivated`/`visibilitychange` 校准、`onUnmounted` 清理。
- `useTheme` 用根节点 `data-*` 属性 + CSS 变量换肤，`matchMedia` 处理系统主题，provide/inject 共享实例，内联脚本防首屏闪烁。
- `useVirtualList` 用「占位幽灵 + 绝对定位 + 可见区间」只渲染少量行，`shallowRef` 降开销，`flush:'post'` + ResizeObserver 处理延迟挂载与尺寸变化。

下一篇 [04 · Pinia 状态管理](./04-Pinia状态管理.md)，看四个 store 如何分工、如何跨 store 协作。
