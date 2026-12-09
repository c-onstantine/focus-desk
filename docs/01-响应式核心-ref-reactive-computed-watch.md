# 01 · 响应式核心：ref / reactive / computed / watch

> 对应设计第 1 轮。本篇回答四个问题：
> 1. 数据变了，视图为什么会自动更新？（响应式原理）
> 2. `ref` 和 `reactive` 到底怎么选？
> 3. `computed` 和 `watch` 有什么区别，分别解决什么问题？
> 4. 模板里的 `v-model`、`v-for`、事件修饰符是怎么工作的？

---

## 1. 先建立全局认知：Vue 3 响应式是怎么跑起来的

Vue 3 的响应式基于 **Proxy**（Vue 2 用的是 `Object.defineProperty`）。核心流程：

```
你修改数据  →  Proxy 的 set 拦截到  →  通知所有依赖这个数据的 effect（渲染函数 / computed / watch）
                                      →  调度器把组件重新渲染（异步、批量、去重）
```

- **依赖收集（track）**：组件渲染时会读取响应式数据，Proxy 的 `get` 拦截到读取，就把「当前正在执行的 effect」登记到这个数据的依赖集合里。
- **依赖触发（trigger）**：数据被写入时，Proxy 的 `set` 拦截到，遍历依赖集合，把这些 effect 重新执行。
- **渲染是异步批量的**：同一 tick 内改 100 次数据，组件只重新渲染一次（微任务队列合并），这也是为什么 `nextTick` 能拿到更新后的 DOM。

> 面试点：Proxy 相比 `defineProperty` 的优势——能监听整个对象的新增/删除属性、数组下标与 length 变化、Map/Set 等集合，且无需递归遍历初始化（访问到才代理，惰性）。

本项目里你能直接观察到这条链路的地方：`timer` store 里改 `isRunning`，今日页的按钮文案、环形进度、状态标签全部自动更新，你没有手动操作任何 DOM。

---

## 2. `ref`：包装一个「任意类型」的响应式值

### 2.1 基本用法

```js
import { ref } from 'vue'

const count = ref(0)        // 基本类型
const list = ref([])        // 数组
const task = ref(null)      // 对象 / null

console.log(count.value)    // <script setup> 里必须 .value 读写
count.value++
```

- 在 `<script setup>` 的 JS 里，**必须通过 `.value`** 访问；
- 在 `<template>` 里，Vue 自动解包，**不用写 `.value`**：`{{ count }}`。

### 2.2 项目里的真实例子

`src/views/TodayView.vue` 里环形尺寸是一个 `ref`：

```js
const ringSize = ref(280)
function updateRingSize() {
  ringSize.value = Math.max(210, Math.min(280, window.innerWidth - 56))
}
onMounted(() => {
  updateRingSize()
  window.addEventListener('resize', updateRingSize)
})
onUnmounted(() => window.removeEventListener('resize', updateRingSize))
```

模板里直接 `:size="ringSize"`（自动解包）。窗口 resize 时改 `ringSize.value`，`TimerRing` 的 `size` prop 变化，SVG 尺寸与 `viewBox` 自动更新。

### 2.3 为什么 store 里几乎全用 `ref`

看 `src/stores/tasks.js`：

```js
const items = usePersist('focusdesk:tasks', [])   // 内部就是 ref
const filter = ref({ status: 'all', priority: 'all', keyword: '' })
const sortBy = ref('createdAt')
```

Pinia 的 **setup store** 里，`ref` 会被自动解包成 store 上的属性，所以组件里写 `tasksStore.filter.status` 而不是 `tasksStore.filter.value.status`。这也是为什么 `tasksStore.items = newArray` 可以直接整体替换并触发持久化（详见第 04 篇）。

> 经验法则：**不确定用什么就用 `ref`**。它对基本类型、对象、数组都适用，且在 store 里解包后使用一致。`reactive` 只在「一个对象里有多个互相关联的字段、且你确定不会整体替换」时更顺手。

---

## 3. `reactive`：让一个对象整体响应式

```js
import { reactive } from 'vue'

const form = reactive({ title: '', priority: 'normal', tagsText: '' })
form.title = '学习 Vue'   // 直接改属性，不需要 .value
```

### 3.1 项目里的真实例子：TaskForm 的表单

`src/components/task/TaskForm.vue`：

```js
const createEmptyForm = () => ({
  title: '', note: '', priority: 'normal', dueDate: '',
  tagsText: '', estimatedPomodoros: 1
})
const form = reactive(createEmptyForm())
const errors = reactive({ title: '' })

// 编辑模式回填 / 新增模式重置
watch(() => props.task, (task) => {
  errors.title = ''
  if (task) {
    Object.assign(form, {
      title: task.title || '',
      note: task.note || '',
      // ...
    })
  } else {
    Object.assign(form, createEmptyForm())
  }
}, { immediate: true })
```

表单字段多、彼此独立，用一个 `reactive` 对象统一管理，模板里 `v-model="form.title"` 很干净。

### 3.2 `ref` vs `reactive` 对比（高频面试题）

| 维度 | `ref` | `reactive` |
|---|---|---|
| 接受类型 | 任意（基本类型/对象/数组） | 只能是对象/数组/Map/Set |
| JS 中访问 | 必须 `.value` | 直接属性访问 |
| 模板中 | 自动解包 | 直接用 |
| 整体替换 | `state.value = newObj` 没问题 | **不能**直接 `state = newObj`（会丢失响应式代理），要用 `Object.assign(state, newObj)` |
| 解构 | 解构后仍是 ref，保持响应式 | 直接解构会丢失响应式，需 `toRefs` |
| 底层 | 对对象类型内部仍会用 reactive 代理 | 直接返回 Proxy |

**本项目的选择**：store 状态用 `ref`（方便整体替换、持久化、解构），组件内表单这类「字段集合」用 `reactive`。

### 3.3 两个必踩的坑

**坑 1：解构 reactive 丢响应式**

```js
const state = reactive({ a: 1, b: 2 })
const { a } = state   // a 是普通数字 1，之后 state.a 变了，a 不会变
```

需要解构又要保持响应式，用 `toRefs`：

```js
const { a, b } = toRefs(state)  // a、b 都是 ref
```

**坑 2：把 reactive 对象整体替换**

```js
let form = reactive({ title: '' })
form = reactive({ title: 'x' })  // ❌ 这是给局部变量重新赋值，模板里引用的还是旧代理
```

正确做法是 `Object.assign(form, newObj)`（本项目 TaskForm 就是这么做的），或者干脆用 `ref` 然后 `form.value = newObj`。

---

## 4. `computed`：带缓存的派生状态

### 4.1 是什么

`computed` 接收一个 getter，返回一个**只读的、带缓存的响应式 ref**。只有当它依赖的响应式数据变化时才会重新计算，否则直接返回缓存值。

### 4.2 项目里的真实例子：timer store 的剩余时间

`src/stores/timer.js`：

```js
const elapsed = computed(() => {
  void now.value   // 显式读取 now，建立依赖（关键，见 4.4）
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
```

今日页模板里 `{{ timer.formattedTime }}`、`:progress="timer.progress"` 全部由这些 getter 派生。

### 4.3 为什么用 computed 而不是在模板里写表达式

- **缓存**：`formattedTime` 依赖 `remainingSeconds`，后者依赖 `elapsed`，一条派生链只在依赖变化时重算；模板里写复杂表达式每次渲染都执行。
- **可复用**：`progress` 同时给环形进度条和（未来的）进度条组件用。
- **可测试**：纯函数 getter，输入 state 输出结果，不碰 DOM。
- **模板更干净**：模板只负责展示，不堆业务计算。

`src/stores/tasks.js` 的 `filteredItems` 是更典型的例子——筛选 + 排序逻辑集中在 getter，组件永远不自己 filter：

```js
const filteredItems = computed(() => {
  const keyword = filter.value.keyword.trim().toLowerCase()
  const list = items.value.filter((task) => { /* 状态/优先级/关键词 */ })
  return [...list].sort((a, b) => { /* 已完成沉底 + 优先级/截止日/创建时间 */ })
})
```

### 4.4 本项目最隐蔽的一个坑：getter 里直接写 `Date.now()` 不会每秒重算

这是真实开发中踩到、并在代码里修复的问题，**强烈建议理解**：

```js
// ❌ 错误写法
const elapsed = computed(() => {
  if (isRunning.value) return elapsedBeforePause.value + (Date.now() - startedAt.value) / 1000
  return elapsedBeforePause.value
})
```

问题有两个：

1. `Date.now()` **不是响应式数据**，computed 不会把它登记为依赖；
2. computed 有缓存，依赖（`isRunning`、`startedAt`、`elapsedBeforePause`）不变时，它会一直返回第一次计算的缓存值。

结果：计时器开始后数字**不动**。

修复方式是引入一个响应式「心跳」`now`，让 getter 显式读取它：

```js
const now = ref(Date.now())
function tick() { now.value = Date.now() }

const elapsed = computed(() => {
  void now.value   // 建立对 now 的依赖，tick 后 getter 才会重算
  // ...用 Date.now() 计算真实流逝时间
})
```

而 `now` 由 `useCountdown` 每秒驱动一次（`src/views/TodayView.vue`）：

```js
useCountdown(1000, () => timer.tick())
```

> 注意：`now` 只是「触发重算的心跳」，**真实时间仍然来自 `Date.now()` 时间戳**。这两者的区别是第 03、08 篇的重点——心跳负责刷新 UI，时间戳负责保证计时准确（切后台不漂移）。

### 4.5 computed 可写：getter + setter

`TodayView.vue` 里「关联任务」下拉框用了可写 computed，把「读 store」和「写 store（含运行中确认弹窗）」包成一个 `v-model`：

```js
const selectedTaskId = computed({
  get: () => timer.activeTaskId || '',
  set: (value) => {
    const newId = value || null
    if (timer.isRunning && newId !== timer.activeTaskId) {
      pendingTaskId.value = newId
      confirmOpen.value = true      // 运行中切换：先弹确认
    } else {
      timer.selectTask(newId)
    }
  }
})
```

模板：`<select v-model="selectedTaskId">`。这是「`v-model` 绑定到一个带副作用的 computed」的高级用法。

---

## 5. `watch`：监听变化并执行副作用

### 5.1 是什么

`watch(source, callback, options)` 监听一个或多个响应式数据源，变化时执行回调。它**不关心返回值**，专门用来做「副作用」：发请求、写 localStorage、操作 DOM、弹提示、联动其他状态。

### 5.2 项目里的真实例子

**例 1：倒计时归零自动结束**（`TodayView.vue`）

```js
watch(
  () => timer.remainingSeconds,
  (value) => {
    if (value <= 0 && timer.isRunning) {
      timer.finish()
    }
  }
)
```

这里 source 是一个 getter 函数 `() => timer.remainingSeconds`（监听派生值），回调里执行「结束计时、写统计、进入休息」这个副作用。

**例 2：表单在 task 变化时回填**（`TaskForm.vue`）

```js
watch(() => props.task, (task) => { /* 回填或重置 */ }, { immediate: true })
```

`immediate: true` 让 watch 在组件初始化时立即执行一次，这样弹窗第一次打开（或编辑不同任务）时表单就能正确填充。

**例 3：状态变化自动落盘**（`timer.js`）

```js
watch(
  [phase, isRunning, startedAt, duration, elapsedBeforePause, activeTaskId, cycleCount],
  () => {
    saved.value = { phase: phase.value, /* ... */ }
  },
  { deep: true }
)
```

监听多个 ref 组成的数组，任一变化就把可恢复状态序列化进 `usePersist`。

**例 4：主题变化同步到 `<html>`**（`useTheme.js`）

```js
watch([resolvedTheme, () => settingsStore.settings.accent], apply, { immediate: true })
```

### 5.3 `computed` vs `watch`（高频面试题）

| 维度 | `computed` | `watch` |
|---|---|---|
| 目的 | 派生一个新值 | 响应变化执行副作用 |
| 是否有缓存 | 有，依赖不变不重算 | 无，变化就执行（可配 `immediate`/`deep`） |
| 是否返回值 | 必须 return | 不关心返回值 |
| 典型场景 | 筛选列表、格式化时间、聚合统计 | 发请求、写存储、操作 DOM、联动、定时器 |
| 类比 | 「算出来」 | 「变化后做某事」 |

一句话：**能写成 computed 的派生逻辑，就不要用 watch 去手动同步**（watch 容易产生状态不一致）；只有「变化后要做一件事」时才用 watch。

### 5.4 watch 的常用配置

- `immediate: true`：立即执行一次（初始化回填）。
- `deep: true`：深度监听对象内部变化（`usePersist` 落盘用）。
- `flush: 'post'`：等 DOM 更新后再执行回调。本项目 `useVirtualList` 用它监听可能被 `v-if` 延迟渲染的容器 ref（见第 03、08 篇）。
- 监听多个源：传数组 `[a, b]`，回调参数是 `[newA, newB]`。

### 5.5 `watchEffect` 简提

`watchEffect(() => { ... })` 会立即执行一次回调，并自动收集其中用到的响应式依赖，之后依赖变化再执行。适合「我不想显式声明依赖，直接把副作用写一起」的场景，例如：

```js
watchEffect(() => {
  document.title = `${timer.formattedTime} · FocusDesk`
})
```

本项目主要用显式 `watch`（依赖更清晰），你可以在练习中尝试用 `watchEffect` 改写。

---

## 6. 模板语法速览（本项目都用到了）

### 6.1 插值与指令

```html
<p>{{ timer.formattedTime }}</p>
<div :class="{ 'is-active': active }" :style="{ width: size + 'px' }"></div>
<button @click="start">开始</button>
<input v-model="form.title" />
```

- `v-bind:` 简写 `:`，绑定属性 / class / style / prop；
- `v-on:` 简写 `@`，绑定事件；
- `v-model` 是 `:model-value` + `@update:model-value` 的语法糖（组件上的用法见第 02 篇）。

### 6.2 条件渲染 `v-if` / `v-show`

```html
<BaseEmpty v-if="todayTasks.length === 0" ... />
<ul v-else>...</ul>
```

- `v-if` 真正销毁/重建 DOM 与组件，适合「很少切换、切换时要重置状态」；
- `v-show` 只切 `display:none`，适合「频繁切换、要保留状态」。
- 本项目虚拟列表用 `v-if="useVirtual"` 在两种列表实现间切换，因为它们是完全不同的 DOM 结构。

### 6.3 列表渲染 `v-for` 与 `:key`

```html
<li v-for="task in todayTasks.slice(0, 6)" :key="task.id">
  <TaskItem :task="task" />
</li>
```

- `:key` 必须是**稳定唯一标识**（本项目用 `task.id`，由 `uid()` 生成），不要用数组下标——增删/排序时下标会错位，导致 DOM 复用错误、状态串台。
- 虚拟列表里同样用 `:key="row.item.id"`。

### 6.4 事件修饰符（本项目真实使用）

`TaskItem.vue` 里大量使用：

```html
<button @click.stop="emit('toggle')">勾选</button>
<div class="task-item__body" @click.stop="emit('edit')">...</div>
```

- `.stop`：调用 `event.stopPropagation()`，阻止冒泡。任务卡片整体可点（编辑），内部勾选/删除按钮又有自己的行为，用 `.stop` 避免点勾选时同时触发编辑。
- 其他常用：`.prevent`（阻止默认行为，如表单提交 `@submit.prevent="onSubmit"`）、`.once`（只触发一次）、`.self`（只有事件目标是元素本身才触发，`BaseModal` 遮罩点击关闭用了 `@click.self="onOverlayClick"`）、`.passive`。

`TaskForm.vue` 的表单：

```html
<form class="task-form" @submit.prevent="onSubmit">
```

`.prevent` 阻止浏览器默认的页面刷新提交，改为走 JS 校验 + emit。

### 6.5 表单绑定 `v-model` 的修饰符

`TaskForm.vue`：

```html
<input v-model.number="form.estimatedPomodoros" type="number" />
```

- `.number`：自动把输入转成数字（否则拿到的是字符串）；
- `.trim`：自动去除首尾空格；
- `.lazy`：从 `input` 事件改为 `change` 事件（失焦/回车才同步）。

---

## 7. 响应式原理的「体感」实验（建议动手）

1. 打开今日页，DevTools → Vue DevTools，找到 `timer` store，手动改 `isRunning`、`phase`，观察界面变化。
2. 在控制台执行 `localStorage.getItem('focusdesk:timer')`，观察 `watch` 落盘的内容。
3. 故意把 `timer.js` 里 `elapsed` getter 中的 `void now.value` 删掉，刷新页面点开始，观察数字不动——这就是「非响应式依赖 + computed 缓存」的经典现象。
4. 在 `TaskForm` 里把 `form` 改成 `ref` 并尝试整体替换，体会 `reactive` 与 `ref` 的差异。

---

## 8. 本篇小结

- Vue 3 响应式基于 **Proxy**，数据变化触发依赖它的 effect 重新执行，渲染异步批量。
- `ref` 包任意值（JS 用 `.value`，模板自动解包）；`reactive` 包对象（直接改属性，不能整体替换，解构要 `toRefs`）。
- `computed` 是**带缓存的派生值**，`watch` 是**变化后的副作用**；能派生就别手动同步。
- getter 里用到的时间、随机数等「非响应式来源」必须通过一个响应式 ref 建立依赖，否则 computed 不会重算。
- 模板层面：`v-for` 要稳定 `:key`，事件修饰符解决冒泡/默认行为，`v-model` 是语法糖。

下一篇 [02 · 组件化与通信](./02-组件化与通信-props-emit-vmodel.md)，我们看本项目如何用 props/emit/`defineModel` 把 UI 拆成可复用组件。
