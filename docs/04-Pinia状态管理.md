# 04 · Pinia 状态管理：四个 store 如何分工与协作

> 对应设计第 2 轮。本篇回答：
> 1. 为什么需要全局状态管理？什么时候该用 Pinia，什么时候组件内 ref 就够？
> 2. setup store 里的 state / getters / actions 分别怎么写？
> 3. 四个 store（settings / timer / tasks / stats）为什么这样拆？依赖关系是什么？
> 4. 跨 store 读取、`$subscribe`、持久化分别怎么实现？
> 5. Pinia 相比 Vuex 好在哪里？

---

## 1. 什么时候需要 Pinia

组件内 `ref/reactive` 只能在当前组件（及通过 props/emit 直接关联的组件）间共享。当状态需要**跨页面、跨组件、跨层级**共享时，就需要全局状态：

- 计时器状态：今日页、任务详情页、（未来的）顶栏都要看；
- 任务列表：今日页、任务页、详情页都要读写；
- 专注记录：计时器完成时写入，统计页聚合，详情页按任务查询；
- 设置：几乎所有页面都要读主题、时长。

这些状态如果用 props 一层层透传会非常痛苦，Pinia 提供一个集中、可追踪、可持久化的单一数据源。

> 判断标准：**「这个状态是否需要被多个不直接父子的组件/页面共享，或需要在刷新后保留？」** 是 → 放 store；否 → 放组件内（如弹窗开关 `showAdd`、表单 `form`）。本项目严格遵守这个边界。

---

## 2. Pinia 的两种写法：Options Store 与 Setup Store

Pinia 支持两种定义方式，本项目统一用更贴合组合式 API 的 **Setup Store**。

### 2.1 Setup Store 写法（本项目）

`src/stores/settings.js`：

```js
import { defineStore } from 'pinia'
import { usePersist } from '@/composables/usePersist'

export const DEFAULT_SETTINGS = {
  onboarded: false,
  theme: 'system',
  accent: 'violet',
  workDuration: 25 * 60,
  // ...
}

export const useSettingsStore = defineStore('settings', () => {
  // ① state：ref / reactive
  const settings = usePersist('focusdesk:settings', DEFAULT_SETTINGS, { merge: true })

  // ② actions：普通函数（可改 state、可做副作用）
  function update(patch) {
    settings.value = { ...settings.value, ...patch }
  }
  function reset() {
    settings.value = { ...DEFAULT_SETTINGS }
  }
  function completeOnboarding() {
    settings.value.onboarded = true
  }

  // ③ return：暴露给组件
  return { settings, update, reset, completeOnboarding }
})
```

映射关系：

| Setup Store 里的写法 | 对应 Options Store | 角色 |
|---|---|---|
| `ref()` / `reactive()` | `state` | 状态 |
| `computed()` | `getters` | 派生状态（带缓存） |
| 普通 `function` | `actions` | 修改状态 / 业务动作 / 副作用 |

### 2.2 组件里怎么用

```js
import { useSettingsStore } from '@/stores/settings'
const settingsStore = useSettingsStore()
```

- 模板里：`{{ settingsStore.settings.theme }}`；
- JS 里：`settingsStore.update({ theme: 'dark' })`；
- **Pinia 会自动解包 setup store 返回的 ref**，所以访问 `settingsStore.settings` 不需要 `.value`，但在 store 内部操作时仍要 `settings.value`。

### 2.3 为什么 `settingsStore.settings = newObj` 能触发更新与持久化

`settings` 是 `usePersist` 返回的 ref，Pinia 把它作为 state 暴露。外部直接赋值 `settingsStore.settings = {...}` 等价于 `settings.value = {...}`，会触发响应式更新；同时 `usePersist` 内部的 `watch(state, ..., { deep: true })` 检测到变化，自动序列化写入 localStorage。这就是「**业务代码只改 state，持久化自动发生**」的关键。

---

## 3. 四个 store 的职责与依赖图

设计文档 5.5 节的依赖关系，本项目的落地：

```
settings ──读取时长/开关──▶ timer ──完成时写入 session──▶ stats
                              │
                              └── activeTaskId ──▶ tasks（回写完成番茄数）
stats ──按 taskId 聚合──▶ tasks（详情页/标签分布）
```

### 3.1 `useSettingsStore`：全局偏好（最底层，不依赖别人）

- state：`settings`（主题、强调色、三种时长、长休息间隔、自动开始、提示音、引导完成标记）；
- actions：`update(patch)` 局部更新、`reset()` 恢复默认、`completeOnboarding()`；
- 持久化：`focusdesk:settings`，`merge: true` 补齐新字段。

它是被依赖最多的 store：`timer` 读时长，`useTheme` 读主题，`GeneralSettings/AppearanceSettings` 写它。

### 3.2 `useTaskStore`：任务数据与筛选

文件：`src/stores/tasks.js`。

**state**：

```js
const items = usePersist('focusdesk:tasks', [])   // 唯一任务数据源
const filter = ref({ status: 'all', priority: 'all', keyword: '' }) // UI 状态，不持久化
const sortBy = ref('createdAt')
```

注意一个重要设计：**`items` 持久化，`filter/sortBy` 不持久化**。筛选条件是临时 UI 状态，刷新后回到默认（全部 + 创建时间倒序），避免用户上次的筛选条件导致「我新建的任务怎么不见了」的困惑。

**getters（派生，组件永远不自己 filter）**：

- `filteredItems`：筛选 + 排序（已完成沉底，再按优先级/截止日/创建时间）；
- `todayItems`：今日页用，未完成且无截止日或截止日 ≤ 今天（含逾期）；
- `countByStatus`：各状态数量，给状态 chips 用。

**actions**：

- `add(payload)`：补全 id、时间戳、默认字段后 `unshift`；
- `update(id, patch)`：不可变更新（`{...old, ...patch}` 整体替换数组元素），并维护 `completedAt`；
- `remove(id)`、`toggleStatus(id)`（todo→doing→done 循环）；
- `reorder(fromIndex, toIndex)`：拖拽排序；
- `setFilter(patch)` / `setSortBy(value)` / `clearAll()`。

**拖拽排序的下标映射（易错点）**：拖拽的下标基于「筛选后的 `filteredItems`」，而 `items` 是全量数组，两者顺序/长度可能不同。`reorder` 先按 id 在全量数组里找到真实下标，再用 `splice` 移动：

```js
function reorder(fromIndex, toIndex) {
  const fromTask = filteredItems.value[fromIndex]
  const toTask = filteredItems.value[toIndex]
  if (!fromTask || !toTask || fromTask.id === toTask.id) return

  const fromReal = items.value.findIndex((t) => t.id === fromTask.id)
  if (fromReal === -1) return
  const [moved] = items.value.splice(fromReal, 1)

  // splice 后目标下标会变，所以按 id 重新定位，而不是用 toIndex
  const targetReal = items.value.findIndex((t) => t.id === toTask.id)
  items.value.splice(targetReal, 0, moved)

  items.value.forEach((task, index) => { task.order = index })
}
```

### 3.3 `useStatsStore`：只存原始记录，所有数字都是派生

文件：`src/stores/stats.js`。这是「**单一数据源 + 派生**」思想的最佳示范。

**state**：只有 `sessions`（每次完成/跳过的专注记录），持久化到 `focusdesk:sessions`。

**getters**：

- `todaySessions` / `todayMinutes` / `todayCount`：今日聚合；
- `last7Days`：最近 7 天 `[{date, minutes, count}]`，**没有记录的日期也补 0**（用 `Map` 预填 7 个键），保证柱状图连续；
- `streakDays`：连续专注天数（今天还没记录则从昨天往前数）；
- `taskMinutesMap`：`{ [taskId]: 秒数 }`，任务详情页用；
- `tagMinutes`：跨 store 读 `useTaskStore()` 拿任务标签，按标签聚合。

**为什么不把「今日分钟数、连续天数」也存起来？** 因为那样就有了第二份需要同步的数据——一旦 session 被删除/导入/修正，统计数字就可能和明细对不上（经典的「统计和明细不一致」bug）。只存原始 session，任何结果都由 getter 实时派生，永远自洽。

**时区坑（后端同学尤其注意）**：聚合日期用本地时区：

```js
import { toDateKey, lastNDaysKeys } from '@/utils/date'
// toDateKey 内部用 getFullYear/getMonth/getDate 拼 YYYY-MM-DD
```

**禁止用 `new Date(ts).toISOString().slice(0,10)`**：`toISOString()` 输出 UTC 日期，北京时间凌晨 0–8 点会被切到「前一天」，导致统计错位。详见第 09 篇。

### 3.4 `useTimerStore`：最复杂的状态机

文件：`src/stores/timer.js`。第 01、03 篇已讲过时间戳计时，这里从 store 角度补充。

**state**：`phase`、`isRunning`、`startedAt`、`duration`、`elapsedBeforePause`、`activeTaskId`、`cycleCount`，外加一个不持久化的心跳 `now`。

**getters**：`elapsed`、`remainingSeconds`、`progress`、`formattedTime`、`phaseLabel`、`activeTask`（跨 store 查任务）。

**actions（状态机）**：

```
idle --start--> focus --finish--> shortBreak/longBreak --finish--> focus(待开始)
                  |  ^
               pause|  |resume
                  v  |
                paused（isRunning=false，elapsedBeforePause 固化）
```

- `start(taskId?)`：开始一轮，记录 `startedAt = Date.now()`；
- `pause()`：把当前流逝时间固化到 `elapsedBeforePause`，清空 `startedAt`；
- `resume()`：重新记录 `startedAt`，保留之前累计；
- `reset()`：回到 idle；
- `skip()`：记一条 `completed:false` 的 session，再流转；
- `finish()`：记一条 `completed:true` 的 session，回写任务番茄数，再按 `longBreakInterval` 决定长/短休息；
- `advanceAfterFinish()`：阶段流转 + 按 `autoStartNext` 决定是否自动开始。

**跨 store 调用**：timer 内部会调用 `useSettingsStore()`（读时长/开关）、`useStatsStore()`（写 session）、`useTaskStore()`（查关联任务、回写番茄数）。

> 注意 Pinia 中**在 action/getter 内部调用另一个 store** 是允许的（此时 pinia 已安装）；但不要在 store 定义的顶层（`defineStore` 回调外）调用，因为那时 pinia 实例可能还没初始化。本项目都在函数体内调用，安全。

### 3.5 为什么这样拆 store（面试可讲）

- **按业务领域拆分**，而不是按页面拆：任务、计时、统计、设置各自内聚，可被任意页面复用；
- **依赖方向清晰**：settings 最底层，timer 依赖 settings/stats/tasks，stats 依赖 tasks（标签聚合），tasks 不依赖任何人，避免循环依赖；
- **单一数据源**：任务只在 tasks store，记录只在 stats store，设置只在 settings store，timer 只存计时状态，不重复存业务数据；
- **UI 状态与业务状态分离**：`filter/sortBy`、弹窗开关留在组件或 store 的非持久化字段，不污染持久化数据。

---

## 4. 持久化与 `$subscribe`

### 4.1 本项目的持久化方式

没有用插件，而是在 store 里用 `usePersist`（见第 03 篇）。它本质是：

```
state(ref)  ──deep watch──▶  localStorage
localStorage ──初始化读取──▶ state
```

### 4.2 `$subscribe`：监听 store 变化（了解）

Pinia 提供 `store.$subscribe((mutation, state) => {...})`，可以在不使用 `usePersist` 的情况下手动订阅：

```js
const tasksStore = useTaskStore()
tasksStore.$subscribe((mutation, state) => {
  // mutation.events 包含具体变更信息；state 是最新状态
  localStorage.setItem('focusdesk:tasks', JSON.stringify(state.items))
}, { deep: true })
```

`$subscribe` 与 `watch` 的区别：

- `$subscribe` 是 Pinia 提供的、专门监听 store 变更的订阅，能拿到 mutation 信息（哪个 action、哪个字段）；
- `watch(store.xxx, cb, { deep: true })` 是通用 Vue 响应式监听，更灵活；
- 本项目用 `usePersist` 内部的 `watch` 统一处理，业务代码不直接写 `$subscribe`。

### 4.3 `$patch` 与 `$reset`

```js
settingsStore.$patch({ theme: 'dark' })          // 批量修改（对象形式）
settingsStore.$patch((state) => { state.theme = 'dark' }) // 函数形式
settingsStore.$reset()                            // 恢复到初始 state（需 store 定义了初始值）
```

本项目的 `settings.reset()` 是手动 `settings.value = { ...DEFAULT_SETTINGS }`，因为 setup store 的 `$reset` 对 `usePersist` 包装的 ref 支持需要额外注意，手动重置更直观可靠。

---

## 5. Pinia vs Vuex（面试高频）

| 维度 | Vuex 3/4 | Pinia |
|---|---|---|
| 状态 | `state` | `state`（ref/reactive） |
| 修改 | 必须通过 `mutations`（同步）+ `actions`（异步） | 直接改 state 或调用 action，**没有 mutations** |
| 模块化 | `modules` 嵌套，命名空间 | 每个 store 独立，天然扁平，按需引入 |
| TS | 类型推断繁琐，常需大量 `any`/声明 | 完整类型推断，TS 体验好 |
| 体积 | 较大 | 约 1KB，tree-shaking 友好 |
| DevTools | 支持 | 支持时间旅行、组件树查看 |
| 组合式 | 与 Composition API 结合别扭 | 原生为组合式 API 设计 |

结论：新项目直接用 Pinia，Vuex 只在维护老项目时接触。

---

## 6. 常见坑

1. **在 store 顶层调用另一个 store**：`const timer = useTimerStore()` 写在 `defineStore` 回调外会报「no active Pinia」。要在 action/getter 内调用，或确保 `app.use(pinia)` 之后再调用。
2. **解构 store 丢失响应式**：`const { items } = useTaskStore()` 后 `items` 是普通值。需要解构时用 `storeToRefs`：
   ```js
   import { storeToRefs } from 'pinia'
   const { items, filteredItems } = storeToRefs(tasksStore)
   ```
   本项目模板里直接用 `tasksStore.xxx`，所以没这个问题；在 `<script>` 里解构时要注意。
3. **直接改 props 里的 store 对象**：虽然技术上能改，但应通过 action 改，保证所有变更可追踪、可持久化。
4. **getter 里写副作用**：getter 应是纯派生，不要在里面发请求/写存储/改其他 state（会导致重复执行和难以调试）。副作用放 action 或 watch。
5. **持久化整个 store（含函数）**：`JSON.stringify` 会丢弃函数，所以只持久化数据字段（本项目 `usePersist` 只包 state 数据，action 是函数不会被序列化）。

---

## 7. 动手练习

1. 在 `tasks` store 新增一个 getter `overdueItems`（已过期且未完成），并在今日页或任务页展示。
2. 给 `stats` store 增加 `totalFocusMinutes` getter（全部 focus 记录分钟数），替换 `StatsView` 里现有的内联 `reduce`（体会「派生逻辑下沉到 store」）。
3. 用 `storeToRefs` 重构 `TasksView` 中对 `tasksStore.filteredItems` 的使用，对比直接访问的区别。
4. 在 `main.js` 里给 pinia 加一个全局插件，在每次 action 调用时打印 store 名与 action 名（提示：`pinia.use(({ store, options }) => {...})`），观察 DevTools 之外的变更日志。
5. 画一张完整的 store 依赖图（含每个 store 持久化的键与字段），并口述「完成一个番茄」时数据在四个 store 间如何流动。

---

## 8. 本篇小结

- 跨页面/跨组件共享、需持久化的状态才放 Pinia；组件临时 UI 状态留在组件内。
- Setup store 用 `ref` 做 state、`computed` 做 getter、`function` 做 action，return 出去。
- 四个 store 按领域拆分，依赖方向：settings → timer → stats/tasks，stats → tasks；tasks 不依赖别人。
- 只持久化原始数据（tasks/sessions/settings/timer 可恢复字段），统计结果全部 getter 派生，避免数据不一致。
- 跨 store 在 action/getter 内调用；解构用 `storeToRefs`；持久化由 `usePersist` 的 watch 自动完成。

下一篇 [05 · Vue Router 路由实战](./05-Vue-Router路由实战.md)，看嵌套路由、守卫、懒加载、keep-alive 与部署。
