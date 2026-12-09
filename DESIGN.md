# FocusDesk · 个人效率工作台

> 详细设计文档 v1.0 · 2026-12-09
> 状态：设计定稿，待进入第一轮开发

> **📌 2026-12-09 第 6 轮迭代变更说明（最新实现以代码与 README 第 5 节「第 6 轮」为准）**
>
> 本文档正文记录的是最初五轮的设计基线，其中以下内容已按真实使用反馈调整，**最新实现以源码、[README.md](./README.md) 第 5 节第 6 轮记录与 [docs/11](./docs/11-响应式布局与配色系统.md) 为准**：
>
> 1. **移除首次引导（Onboarding）**：不再有 `/onboarding` 路由、守卫拦截、`settings.onboarded` 字段与 `completeOnboarding()`，`OnboardingView.vue` 已物理删除；首次打开直接进入今日专注页。
> 2. **响应式布局重构**：内容最大宽度由 1080px 放宽到 1480px，改用 `clamp()` 流式尺寸、Flex/Grid 撑满链、今日页左卡 `sticky` + 右列 `stretch`、`100dvh`、SVG `viewBox` 自适应环；侧栏 ≤900px 变底部 Tab、今日页 ≤1024px 变单列。
> 3. **配色系统重做**：强调色由单一紫色改为 5 套（`indigo / pine / terracotta / raspberry / mono`），每套亮 / 暗双版本（暗色双属性覆盖），旧 key（`violet / blue / teal / rose / amber`）自动迁移；详见 docs/11。
>
> 正文保留这些原始设计描述，是为了保留需求演进的历史脉络。

---

## 1. 项目定位

**一句话**：一个纯前端、本地优先的个人效率工作台，把番茄钟、任务管理、专注统计合并到一个应用里。

三个目标，按优先级排列：

1. **把 Vue 3 学全** —— 官方文档「基础 + 进阶」的主要能力，在这个项目里至少各有一次真实落地。
2. **补前端基础** —— CSS 布局、浏览器事件模型、存储方案、渲染性能。
3. **做成作品** —— 有在线 demo、有文档、提交历史渐进可读，能拿去面试讲。

**明确的非目标**（不在这里做，避免范围失控）：

- 不做后端、不接真实用户体系，数据全部存在浏览器本地。
- 不做多端适配以外的复杂响应式（移动端只保证可用，不做像素级）。
- 不追求功能数量，追求每个功能背后的知识点都讲得清。

---

## 2. 技术栈与依赖策略

| 项 | 选型 | 决策理由 |
|---|---|---|
| 框架 | Vue 3.5+（`<script setup>`） | 当前主线，组合式 API |
| 构建 | Vite 7 | 官方推荐，配置透明 |
| 路由 | vue-router 4 | 官方 |
| 状态 | Pinia 3 | 官方推荐，取代 Vuex |
| 语言 | **第 1–3 轮纯 JS，第 4 轮迁移 TS** | 先降低认知负担，再用迁移过程理解类型价值 |
| 样式 | 纯 CSS + CSS 变量 | 不引 UI 库，CSS 是后端转前端最大的短板，必须自己写 |
| 图表 | ECharts（按需引入） | 只用于统计页，避免整包 |
| 持久化 | **自写 `usePersist` composable** | 不用现成插件，理解存储与序列化的边界 |
| 拖拽 | 原生 HTML5 Drag & Drop | 任务排序，顺带练 DOM 事件模型 |
| 图标 | 内联 SVG | 零依赖 |

**依赖总量控制在 5 个以内**（vue、vue-router、pinia、echarts、开发期 lint 工具）。每加一个依赖都要在 README 写理由。

---

## 3. 目录结构

```
focus-desk/
├── DESIGN.md                 本文档
├── README.md                 项目说明 + 每轮学习记录
├── index.html
├── vite.config.js
├── package.json
└── src/
    ├── main.js               入口，注册 router / pinia / 指令
    ├── App.vue               根组件，只做布局组装
    ├── assets/
    │   └── styles/
    │       ├── reset.css
    │       ├── variables.css  主题变量（亮/暗）
    │       └── main.css
    ├── components/
    │   ├── base/              无业务的基础组件
    │   │   ├── BaseButton.vue
    │   │   ├── BaseInput.vue
    │   │   ├── BaseModal.vue   用 Teleport 实现
    │   │   ├── BaseEmpty.vue
    │   │   └── BaseTag.vue
    │   ├── layout/
    │   │   ├── AppLayout.vue   具名插槽：header / default / footer
    │   │   ├── AppHeader.vue
    │   │   └── AppSidebar.vue
    │   ├── timer/
    │   │   ├── TimerRing.vue   SVG 环形进度
    │   │   └── TimerControls.vue
    │   └── task/
    │       ├── TaskItem.vue
    │       ├── TaskForm.vue
    │       └── TaskFilter.vue
    ├── composables/
    │   ├── usePersist.js      响应式数据 ↔ localStorage 同步
    │   ├── useCountdown.js    基于时间戳的倒计时
    │   ├── useTheme.js        主题切换
    │   └── useVirtualList.js  虚拟滚动（第 5 轮）
    ├── directives/
    │   ├── focus.js           v-focus
    │   └── debounce.js        v-debounce
    ├── router/
    │   ├── index.js           创建 router，scrollBehavior
    │   ├── routes.js          路由表
    │   └── guards.js          全局守卫
    ├── stores/
    │   ├── timer.js
    │   ├── tasks.js
    │   ├── settings.js
    │   └── stats.js
    ├── views/
    │   ├── TodayView.vue
    │   ├── TasksView.vue
    │   ├── TaskDetailView.vue
    │   ├── StatsView.vue
    │   ├── settings/
    │   │   ├── SettingsLayout.vue
    │   │   ├── GeneralSettings.vue
    │   │   ├── AppearanceSettings.vue
    │   │   └── DataSettings.vue
    │   └── OnboardingView.vue
    ├── utils/
    │   ├── date.js            日期格式化、按日聚合
    │   └── id.js              uid 生成
    └── types/                 第 4 轮迁移 TS 时启用
```

约定：
- 组件 PascalCase，composable `useXxx`，store `useXxxStore`。
- `base/` 下的组件不允许引用 store，保持纯净可复用。
- 页面组件只做「组装」，业务逻辑下沉到 store 或 composable。

---

## 4. 路由设计

| 路径 | 页面 | 说明 | 懒加载 | keep-alive |
|---|---|---|---|---|
| `/` | TodayView | 今日概览 + 计时器 | 否 | 是 |
| `/tasks` | TasksView | 任务列表、筛选、拖拽排序 | 否 | 是 |
| `/tasks/:id` | TaskDetailView | 任务详情、编辑、专注记录 | 是 | 否 |
| `/stats` | StatsView | 统计图表 | 是 | 否 |
| `/settings` | SettingsLayout | 设置容器，嵌套出口 | 否 | 是 |
| `/settings/general` | GeneralSettings | 时长、自动开始 | 是 | 是 |
| `/settings/appearance` | AppearanceSettings | 主题、配色 | 是 | 是 |
| `/settings/data` | DataSettings | 导入导出、清空 | 是 | 是 |
| `/onboarding` | OnboardingView | 首次引导，守卫拦截 | 是 | 否 |
| `/:pathMatch(.*)*` | 404 | 兜底 | 是 | 否 |

路由要落地的能力：

- **嵌套路由**：`/settings` 用 `SettingsLayout` 作为父级，子路由渲染在其 `<router-view>`。
- **动态参数**：`/tasks/:id`，配合 `props: true` 让组件不直接依赖 `$route`。
- **守卫**：全局 `beforeEach` 检查 `settings.onboarded`，未完成则重定向到 `/onboarding`。
- **懒加载**：重页面用 `() => import()`，构建后能看到独立 chunk。
- **`meta`**：存放 `title`、`keepAlive`，由守卫统一设置 `document.title`。
- **`scrollBehavior`**：返回页面时恢复滚动位置。
- **`keep-alive` + `onActivated` / `onDeactivated`**：计时器在页面切换后继续运行，切回时校准。

---

## 5. 状态设计（Pinia）

### 5.1 `useTimerStore`

```
state:
  phase: 'idle' | 'focus' | 'shortBreak' | 'longBreak'
  isRunning: boolean
  startedAt: number | null      // 本轮开始的绝对时间戳
  duration: number              // 本轮总时长（秒）
  elapsedBeforePause: number    // 暂停前已累计（秒）
  activeTaskId: string | null

getters:
  remainingSeconds   = duration - elapsed
  progress           = elapsed / duration
  formattedTime      = mm:ss

actions:
  start(taskId?)
  pause()
  resume()
  reset()
  skip()
  finish()           // 写入 stats 记录，按设置决定是否自动进入下一轮
```

**关键设计：不存「剩余秒数」，只存「开始时间戳 + 已累计时长」。**

`remainingSeconds` 由 `getter` 用 `Date.now()` 实时计算，UI 只负责每秒触发一次重渲染。这样页面被 `keep-alive` 缓存、浏览器切后台、系统休眠时，时间都不会漂移——`setInterval` 只负责「触发刷新」，不负责「计时」。这是面试里「定时器为什么不能用来计时」的标准答案，也是本项目的核心设计点。

### 5.2 `useTaskStore`

```
state:
  items: Task[]
  filter: { status, priority, keyword }
  sortBy: 'createdAt' | 'priority' | 'dueDate'

getters:
  filteredItems    // 筛选 + 排序后的结果
  todayItems       // 今日视图用
  countByStatus

actions:
  add(payload) / update(id, patch) / remove(id)
  toggleStatus(id)
  reorder(fromIndex, toIndex)   // 拖拽后重排
```

### 5.3 `useSettingsStore`

```
state:
  onboarded: boolean
  theme: 'light' | 'dark' | 'system'
  workDuration: 25 * 60
  shortBreak: 5 * 60
  longBreak: 15 * 60
  longBreakInterval: 4
  autoStartNext: boolean
  soundEnabled: boolean

持久化: usePersist('focusdesk:settings') 全量
```

### 5.4 `useStatsStore`

```
state:
  sessions: Session[]        // 每次完成的专注记录

getters:
  todayMinutes / todayCount
  last7Days        // [{ date, minutes, count }]
  streakDays       // 连续专注天数
  taskMinutesByTag

持久化: 只持久化 sessions
```

**统计不存「结果」，只存原始 session 记录，所有数字都是 getter 派生。** 避免出现「统计和明细对不上」的经典 bug。

### 5.5 跨 store 关系

```
settings ──读取时长──▶ timer ──完成时写入──▶ stats
                          │
tasks ◀── activeTaskId ────┘
stats ──按 taskId 聚合──▶ tasks（详情页展示该任务的专注时长）
```

---

## 6. 数据模型

```js
// Task
{
  id: string,
  title: string,
  note: string,
  status: 'todo' | 'doing' | 'done',
  priority: 'low' | 'normal' | 'high',
  tags: string[],
  estimatedPomodoros: number,     // 预计几个番茄
  completedPomodoros: number,
  createdAt: number,
  completedAt: number | null,
  order: number                   // 列表排序位置
}

// Session（一次完成的专注）
{
  id: string,
  taskId: string | null,
  phase: 'focus' | 'shortBreak' | 'longBreak',
  startedAt: number,
  duration: number,               // 秒
  completed: boolean              // 中途放弃记为 false
}

// Settings 见 5.3
```

存储键：
- `focusdesk:settings` —— 配置
- `focusdesk:tasks` —— 任务数组
- `focusdesk:sessions` —— 专注记录
- `focusdesk:version` —— 数据版本号，用于后续迁移

---

## 7. 核心逻辑设计

### 7.1 计时状态机

```
        start()                pause()
  idle ──────────▶ focus ──────────────▶ paused
                     │  ▲                   │
              finish │  └────── resume() ───┘
                     ▼
              shortBreak / longBreak
                     │
        finish() ────┴──▶ 回到 focus 或 idle（看 autoStartNext）
```

规则：
- 每完成 `longBreakInterval` 个 focus，进入长休息，否则短休息。
- `skip()` 直接结束当前轮，`completed: false` 记入 session。
- 切换任务时若计时器在跑，先 `pause()` 并提示确认。

### 7.2 时间校准

```js
elapsed = elapsedBeforePause + (isRunning ? (Date.now() - startedAt) / 1000 : 0)
```

- `setInterval` 仅以 1s 为周期触发 `tick` 以驱动 UI 更新，真实时间永远从时间戳算。
- `onActivated` 时立即重算一次，避免休眠回来显示错乱。
- `document.visibilitychange` 监听，页面恢复可见时重算。

### 7.3 统计聚合

`last7Days` 由 `sessions` 按 `startedAt` 格式化为 `YYYY-MM-DD` 分组求和；时区统一按本地时区处理，禁止用 UTC 直接切日期（后端出身容易踩这个坑）。

### 7.4 主题

- 亮/暗主题通过根节点 `data-theme` 属性切换，颜色全部取自 `variables.css` 中的 CSS 变量。
- `system` 模式用 `matchMedia('(prefers-color-scheme: dark)')` 监听。
- `useTheme` 导出 `currentTheme`，通过 `provide/inject` 注入，避免各组件重复取 store。

### 7.5 虚拟列表

任务数量 `> 300` 时启用 `useVirtualList`：
- 固定行高，根据 `scrollTop` 计算可见区间。
- 上下各留 5 行缓冲。
- 用 `shallowRef` 存渲染列表，避免深层响应式开销。

### 7.6 导入导出

- 导出：把三个存储键打包成一个 JSON 文件，`Blob` + `URL.createObjectURL` 下载。
- 导入：`FileReader` 读取 → 校验 `version` 字段 → 覆盖写入 → 重载页面。
- 校验失败必须给出明确提示，不能静默失败。

---

## 8. 迭代计划（五轮）

### 第 1 轮：单页计时器（3–4 天）

交付：`/` 页面能用的番茄钟，状态在组件内，数据存 localStorage。
新增知识：`ref` / `reactive` / `computed` / `watch`、`props` / `emit`、`v-model`、`onMounted` / `onUnmounted`、`nextTick`、事件与按键修饰符。
验收：
- 暂停后刷新页面，剩余时间正确（说明状态持久化与时间戳设计成立）。
- 能说清 `computed` 和 `watch` 在这个组件里分别解决了什么问题。
- 卸载时 `clearInterval`，控制台无泄漏警告。

### 第 2 轮：引入 Pinia 与持久化（2–3 天）

交付：计时状态迁入 `useTimerStore`；任务增删改进入 `useTaskStore`；`usePersist` 自写完成。
新增知识：Pinia 的 `state` / `getters` / `actions`、`$subscribe`、跨 store 读取、`provide/inject`、`Teleport`、具名插槽。
验收：
- 组件内不再有业务状态，只有 UI 状态。
- 能画出 5.5 节的 store 依赖图并解释为什么这样拆。
- `BaseModal` 用 `Teleport` 挂到 body，不被父级 `overflow` 裁切。

### 第 3 轮：路由与多页面（3–4 天）

交付：`/tasks`、`/tasks/:id`、`/stats`、`/settings`（含嵌套）、`/onboarding`、404。
新增知识：嵌套路由、动态参数与 `props: true`、路由守卫、`meta`、懒加载、`scrollBehavior`、`keep-alive` + `onActivated`。
验收：
- 从 `/tasks/:id` 返回列表，滚动位置恢复。
- 首次进入被守卫带到 `/onboarding`，完成后不再拦截。
- 构建产物里 `/stats` 是独立 chunk。

### 第 4 轮：插槽、指令、动画与 TS 迁移（3–4 天）

交付：`v-focus`、`v-debounce` 自定义指令；`TransitionGroup` 做任务增删动画；动态组件 `<component :is>` 做设置页切换；全量迁移 TypeScript。
新增知识：自定义指令的生命周期钩子、`Transition` / `TransitionGroup`、`defineAsyncComponent`、`watch` 的 `flush` 时机、TS 在 `<script setup>` 里的类型写法。
验收：
- 指令能在任意组件复用，且卸载时清理干净。
- 迁移后 `vue-tsc` 零报错。
- 能解释 `flush: 'post'` 解决了什么问题。

### 第 5 轮：性能、打磨、文档（3–5 天）

交付：虚拟列表、`v-memo`、`shallowRef` 优化；Lighthouse 跑分并记录前后对比；README 与在线 demo 部署。
新增知识：渲染性能瓶颈定位、`v-memo` 的适用与误用、`shallowRef` 的语义、构建产物分析。
验收：
- 造 1000 条任务，滚动帧率 ≥ 50fps。
- Lighthouse 性能分 ≥ 85，并有优化前后数据记录。
- README 包含每轮学了什么、踩了什么坑。

---

## 9. 知识点覆盖矩阵

| Vue 能力 | 落点 |
|---|---|
| `ref` / `reactive` / `computed` / `watch` | R1 计时器 |
| 组件 `props` / `emit` / `v-model` | R1 `TimerControls`、R2 表单 |
| 插槽（默认 / 具名 / 作用域） | R2 `AppLayout` |
| `provide` / `inject` | R2 主题注入 |
| `Teleport` | R2 `BaseModal` |
| `Transition` / `TransitionGroup` | R4 任务列表 |
| 自定义指令 | R4 `v-focus` / `v-debounce` |
| 动态组件 / 异步组件 | R4 设置页切换、R3 重页面懒加载 |
| 生命周期与 `keep-alive` | R3 `onActivated` / `onDeactivated` |
| 组合式函数 | R1 起持续复用 |
| Pinia 全套 | R2 四个 store |
| vue-router 全套 | R3 路由表 |
| 性能优化（`v-memo` / `shallowRef` / 虚拟列表） | R5 |
| 响应式原理（Proxy） | 项目内体会，原理需另读源码 |

**这个项目覆盖不到的，单独开专题**：SSR / Nuxt、渲染函数与 JSX、单元测试（Vitest）、Vue 插件开发、响应式与 diff 源码、TS 泛型在组件中的高级用法。这六块不靠堆项目补，建议项目完成后各花 2–3 天读官方文档对应章节。

---

## 10. 工程约定

- **Git**：每轮结束打 tag `v0.1` ~ `v0.5`，commit 用 `feat:` / `fix:` / `refactor:` / `docs:` / `chore:`。
- **README**：每轮追加「本轮新增能力 / 遇到的坑 / 如何解决」，这份记录就是面试讲稿。
- **代码检查**：第 4 轮引入 ESLint + Prettier，配置写进 README。
- **不写死样式**：所有颜色、间距走 CSS 变量，为暗色主题留出可能。
- **不引入 UI 组件库**：基础组件自己写，这是练 CSS 的唯一机会。

---

## 11. 面试可讲点索引

| 问题 | 在本项目的答案来源 |
|---|---|
| Vue 3 响应式原理 | 5.1 的 `getter` 计算 + Proxy 认知 |
| `computed` 与 `watch` 的区别 | R1 计时器（缓存 vs 副作用） |
| 为什么计时不能用 `setInterval` 累加 | 7.2 时间戳校准 |
| Pinia 与 Vuex 的区别 | R2 store 拆分过程 |
| 路由 hash 与 history | R3 模式选择 + 部署配置 |
| `keep-alive` 的坑 | R3 计时器跨页恢复 |
| 前端存储方案怎么选 | 6 节三套存储键 + R2 `usePersist` |
| 性能优化怎么做 | R5 Lighthouse 前后对比 |
| XSS 与 `v-html` | R4 任务备注渲染（若用 v-html） |

---

## 12. 下一步

1. 按第 1 轮范围初始化工程（`npm create vue@latest`，只勾 Router + Pinia，暂不勾 TS）。
2. 先把 `TimerRing` 的视觉做出来，再接逻辑。
3. 第一轮结束先写 README 的第一条学习记录，再进入第二轮。
