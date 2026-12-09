# 10 · TypeScript 迁移指南（第 4 轮练习）

> 设计文档第 4 轮要求「全量迁移 TypeScript，迁移后 `vue-tsc` 零报错」。
> 本仓库交付的是**功能完整的 JavaScript 版**（先把框架学透），本篇给出**可直接照做的迁移方案与全部类型代码**。
> 建议你按下面的顺序亲手迁一遍——迁移过程中遇到的类型报错，正是理解「类型如何约束数据流」的最好素材。
> 项目里已附带 `src/types/models.d.ts` 作为数据模型类型参考。

---

## 1. 为什么要迁 TS，以及什么时候迁

### 1.1 TS 带来的实际收益（结合本项目）

- **数据模型约束**：`Task.status` 只能是 `'todo' | 'doing' | 'done'`，写错成 `'done '`（多空格）在编译期就报错，而不是运行时筛选不到；
- **重构安全**：把 `task.title` 改成 `task.name`，IDE 能一键找出所有引用，`vue-tsc` 帮你扫出漏改的地方；
- **store/getter 类型推断**：`tasksStore.filteredItems` 自动推断为 `Task[]`，组件里 `task.id` 有补全；
- **接口契约**：`emit('submit', payload)` 的 payload 类型、`defineProps` 的类型一目了然；
- **面试与协作**：TS 是中大型前端项目的事实标准。

### 1.2 什么时候不该急着迁

- 刚接触 Vue 组合式 API、还在理解响应式时，类型会增加认知负担（所以设计文档把 TS 放在第 4 轮）；
- 一次性的小 demo、原型，JS 更快。

本项目的学习路径是「先 JS 跑通五轮功能，再用 TS 重构一遍」，两者都学到。

---

## 2. 环境与配置

### 2.1 安装依赖

```bash
npm install -D typescript vue-tsc @types/node
```

- `typescript`：TS 编译器；
- `vue-tsc`：Vue 单文件组件的类型检查器（能检查 `.vue` 模板与 `<script setup>`）；
- `@types/node`：让 `vite.config.ts` 里的 `node:url`、`process` 等有类型。

### 2.2 `tsconfig.json`（推荐用 project references 拆分 app/node）

```json
{
  "files": [],
  "references": [
    { "path": "./tsconfig.app.json" },
    { "path": "./tsconfig.node.json" }
  ]
}
```

`tsconfig.app.json`（应用代码）：

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "module": "ESNext",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "preserve",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "baseUrl": ".",
    "paths": { "@/*": ["src/*"] }
  },
  "include": ["src/**/*.ts", "src/**/*.d.ts", "src/**/*.tsx", "src/**/*.vue"]
}
```

`tsconfig.node.json`（Vite 配置）：

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2023"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "isolatedModules": true,
    "noEmit": true,
    "strict": true,
    "types": ["node"]
  },
  "include": ["vite.config.ts"]
}
```

关键选项：

- `strict: true`：开启严格空值检查、隐式 any 检查等，**这是 TS 价值的核心**，学习项目建议全开；
- `moduleResolution: "bundler"`：适配 Vite 的 ESM 解析；
- `noEmit: true`：只做类型检查，产物仍由 Vite 构建；
- `paths` + `baseUrl`：让 `@/*` 别名在类型层也生效（`vite.config.js` 里的 alias 负责运行时，两者要一致）。

### 2.3 Vue 类型声明 `src/env.d.ts`

```ts
/// <reference types="vite/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<Record<string, never>, Record<string, never>, unknown>
  export default component
}
```

> 新版 `vue-tsc` + Volar 通常不需要手动声明 `*.vue`，但保留这段可兼容旧配置；`vite/client` 提供 `import.meta.env`、静态资源导入的类型。

### 2.4 `package.json` 脚本

```json
{
  "scripts": {
    "dev": "vite",
    "build": "vue-tsc --build && vite build",
    "type-check": "vue-tsc --build",
    "preview": "vite preview"
  }
}
```

`vue-tsc --build` 会按 project references 检查；构建前先类型检查，零报错才打包。

### 2.5 入口与配置文件改名

- `index.html` 里 `<script type="module" src="/src/main.js">` 改为 `/src/main.ts`；
- `src/main.js` → `src/main.ts`；
- `vite.config.js` → `vite.config.ts`（内容基本不变，`fileURLToPath(new URL('./src', import.meta.url))` 已有 `@types/node` 类型）；
- `jsconfig.json` 可删除（被 tsconfig 取代）。

---

## 3. 数据模型类型（`src/types/models.d.ts`）

项目已附带该文件，核心定义如下（与 `src/stores`、`utils` 中的实际字段一一对应）：

```ts
// 任务状态 / 优先级
export type TaskStatus = 'todo' | 'doing' | 'done'
export type Priority = 'low' | 'normal' | 'high'
export type SortBy = 'createdAt' | 'priority' | 'dueDate'

export interface Task {
  id: string
  title: string
  note: string
  status: TaskStatus
  priority: Priority
  tags: string[]
  estimatedPomodoros: number
  completedPomodoros: number
  createdAt: number
  completedAt: number | null
  order: number
  dueDate?: string
}

// 一次专注记录
export type SessionPhase = 'focus' | 'shortBreak' | 'longBreak'
export interface Session {
  id: string
  taskId: string | null
  phase: SessionPhase
  startedAt: number
  duration: number // 秒
  completed: boolean
}

// 设置
export type ThemeMode = 'light' | 'dark' | 'system'
export type AccentColor = 'violet' | 'blue' | 'teal' | 'rose' | 'amber'
export interface Settings {
  onboarded: boolean
  theme: ThemeMode
  accent: AccentColor
  workDuration: number
  shortBreak: number
  longBreak: number
  longBreakInterval: number
  autoStartNext: boolean
  soundEnabled: boolean
}

// 任务筛选
export interface TaskFilterState {
  status: 'all' | TaskStatus
  priority: 'all' | Priority
  keyword: string
}

// 计时器可持久化状态
export type TimerPhase = 'idle' | SessionPhase
export interface TimerPersistState {
  phase: TimerPhase
  isRunning: boolean
  startedAt: number | null
  duration: number
  elapsedBeforePause: number
  activeTaskId: string | null
  cycleCount: number
}

// 统计聚合行
export interface DayMinutes {
  date: string
  minutes: number
  count: number
}
export interface TagMinutes {
  name: string
  minutes: number
}
```

> `.d.ts` 是「只声明类型、不产生运行时代码」的文件。也可以把这些类型放到 `src/types/models.ts`（用 `export` 导出），两者都行；若用 `.d.ts` 且希望跨文件 `import type { Task } from '@/types/models'`，需要确保它是模块（加 `export {}` 或具名 export）。

---

## 4. 迁移顺序与逐文件对照

建议按「**底层 → 上层**」迁移：`types → utils → composables → stores → directives → router → main → 组件/页面`。每迁完一层跑一次 `npm run type-check`，不要一次性全改。

### 4.1 utils：纯函数最容易

`src/utils/date.ts`：

```ts
const DAY_MS = 24 * 60 * 60 * 1000

export function toDateKey(ts: number): string {
  const d = new Date(ts)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const mm = String(m).padStart(2, '0')
  const ss = String(sec).padStart(2, '0')
  return h > 0 ? `${String(h).padStart(2, '0')}:${mm}:${ss}` : `${mm}:${ss}`
}
```

`id.ts`：

```ts
export function uid(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`
}
```

### 4.2 composables：泛型与返回类型

`usePersist.ts` 用泛型 `T` 约束存储的值类型：

```ts
import { ref, watch, type Ref } from 'vue'

interface UsePersistOptions<T> {
  storage?: Storage
  merge?: boolean
  syncTabs?: boolean
}

export function usePersist<T>(
  key: string,
  initialValue: T,
  options: UsePersistOptions<T> = {}
): Ref<T> {
  const { storage = window.localStorage, merge = false, syncTabs = true } = options
  const clone = (value: T): T => JSON.parse(JSON.stringify(value)) as T

  const read = (): T => {
    try {
      const raw = storage.getItem(key)
      if (raw === null || raw === undefined) return clone(initialValue)
      const parsed = JSON.parse(raw) as T
      if (merge && isPlainObject(initialValue) && isPlainObject(parsed)) {
        return { ...clone(initialValue), ...parsed }
      }
      return parsed
    } catch (err) {
      console.warn(`[usePersist] 读取 "${key}" 失败，回退初始值：`, err)
      return clone(initialValue)
    }
  }

  const state = ref(read()) as Ref<T>

  watch(state, (value) => {
    try {
      storage.setItem(key, JSON.stringify(value))
    } catch (err) {
      console.error(`[usePersist] 写入 "${key}" 失败：`, err)
    }
  }, { deep: true })

  if (syncTabs && typeof window !== 'undefined') {
    window.addEventListener('storage', (event) => {
      if (event.key !== key) return
      if (event.newValue === null) { state.value = clone(initialValue); return }
      try { state.value = JSON.parse(event.newValue) as T } catch { /* ignore */ }
    })
  }

  return state
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Object.prototype.toString.call(value) === '[object Object]'
}
```

> 注意 `ref(read()) as Ref<T>`：因为 `read()` 返回 `T`，`ref<T>(...)` 通常能自动推断；若 `T` 含对象/数组联合类型，显式标注更稳。`isPlainObject` 用**类型谓词** `value is Record<string, unknown>` 收窄类型。

`useCountdown.ts` 的回调类型：

```ts
import { ref, onMounted, onActivated, onUnmounted, type Ref } from 'vue'

export function useCountdown(
  intervalMs = 1000,
  onTick: ((ts: number) => void) | null = null
): { now: Ref<number>; update: () => void; start: () => void; stop: () => void } {
  const now = ref(Date.now())
  let timer: number | null = null   // 浏览器 setInterval 返回 number

  const update = () => {
    now.value = Date.now()
    onTick?.(now.value)
  }
  const start = () => {
    if (timer !== null) return
    timer = window.setInterval(update, intervalMs)
  }
  const stop = () => {
    if (timer !== null) { window.clearInterval(timer); timer = null }
  }
  const handleVisibility = () => {
    if (document.visibilityState === 'visible') update()
  }

  onMounted(() => { start(); document.addEventListener('visibilitychange', handleVisibility) })
  onActivated(update)
  onUnmounted(() => { stop(); document.removeEventListener('visibilitychange', handleVisibility) })

  return { now, update, start, stop }
}
```

`useVirtualList.ts` 用泛型约束列表项：

```ts
import { ref, computed, shallowRef, watch, onUnmounted, type Ref, type ComputedRef } from 'vue'

interface VirtualRow<T> {
  item: T
  index: number
  offsetTop: number
}
interface UseVirtualListOptions {
  itemHeight?: number
  buffer?: number
}

export function useVirtualList<T>(options: UseVirtualListOptions = {}) {
  const { itemHeight = 112, buffer = 5 } = options
  const containerRef = ref<HTMLElement | null>(null)
  const scrollTop = ref(0)
  const viewportHeight = ref(0)
  const source = shallowRef<T[]>([])

  const totalHeight = computed(() => source.value.length * itemHeight)
  const visibleRange = computed(() => { /* ... */ })
  const visibleItems = computed<VirtualRow<T>[]>(() => { /* ... */ })

  const setItems = (list: T[]) => { source.value = list }
  // ...
  return { containerRef, visibleItems, totalHeight, itemHeight, onScroll, setItems, resetScroll }
}
```

### 4.3 stores：setup store 的类型

`tasks.ts`：

```ts
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { usePersist } from '@/composables/usePersist'
import { uid } from '@/utils/id'
import type { Task, TaskFilterState, SortBy, Priority, TaskStatus } from '@/types/models'

const PRIORITY_WEIGHT: Record<Priority, number> = { high: 3, normal: 2, low: 1 }

export const useTaskStore = defineStore('tasks', () => {
  const items = usePersist<Task[]>('focusdesk:tasks', [])
  const filter = ref<TaskFilterState>({ status: 'all', priority: 'all', keyword: '' })
  const sortBy = ref<SortBy>('createdAt')

  const filteredItems = computed<Task[]>(() => { /* ... */ })
  const todayItems = computed<Task[]>(() => { /* ... */ })
  const countByStatus = computed(() => ({
    all: items.value.length,
    todo: items.value.filter((t) => t.status === 'todo').length,
    doing: items.value.filter((t) => t.status === 'doing').length,
    done: items.value.filter((t) => t.status === 'done').length
  }))

  function add(payload: Omit<Task, 'id' | 'createdAt' | 'completedAt' | 'order' | 'completedPomodoros'> & Partial<Pick<Task, 'completedPomodoros'>>): Task {
    const task: Task = {
      id: uid('task'),
      title: payload.title,
      note: payload.note ?? '',
      status: payload.status ?? 'todo',
      priority: payload.priority ?? 'normal',
      tags: payload.tags ?? [],
      dueDate: payload.dueDate ?? '',
      estimatedPomodoros: payload.estimatedPomodoros ?? 1,
      completedPomodoros: 0,
      createdAt: Date.now(),
      completedAt: null,
      order: items.value.length
    }
    items.value.unshift(task)
    return task
  }

  function update(id: string, patch: Partial<Task>): void { /* ... */ }
  function remove(id: string): void { /* ... */ }
  function toggleStatus(id: string): void { /* ... */ }
  function reorder(fromIndex: number, toIndex: number): void { /* ... */ }
  function setFilter(patch: Partial<TaskFilterState>): void { Object.assign(filter.value, patch) }
  function setSortBy(value: SortBy): void { sortBy.value = value }
  function clearAll(): void { items.value = [] }

  return { items, filter, sortBy, filteredItems, todayItems, countByStatus,
           add, update, remove, toggleStatus, reorder, setFilter, setSortBy, clearAll }
})
```

`timer.ts` 中 `usePersist<TimerPersistState | null>('focusdesk:timer', null)`，并给每个 ref 显式泛型：

```ts
const phase = ref<TimerPhase>(saved.value?.phase ?? 'idle')
const isRunning = ref<boolean>(saved.value?.isRunning ?? false)
const startedAt = ref<number | null>(saved.value?.startedAt ?? null)
// ...
const elapsed = computed<number>(() => { /* ... */ })
```

`stats.ts` 的 `tagMinutes` 返回 `computed<TagMinutes[]>`，`last7Days` 返回 `computed<DayMinutes[]>`。

### 4.4 路由：meta 类型扩展

新建 `src/router/types.d.ts`（或在 `env.d.ts` 里）扩展 `RouteMeta`：

```ts
import 'vue-router'

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
    keepAlive?: boolean
    blank?: boolean
    requiresAuth?: boolean
  }
}
```

这样 `to.meta.title`、`item.meta?.keepAlive` 都有类型提示，拼错字段名会报错。

`routes.ts` 里组件懒加载的类型由 Vue Router 自动推断，`props: true` 会让 `TaskDetailView` 的 `id` prop 与路由参数匹配。

### 4.5 组件：defineProps / defineEmits / defineModel 类型化

**基于类型声明 props（推荐）**：

```vue
<script setup lang="ts">
import type { Task } from '@/types/models'

const props = defineProps<{
  task: Task
  index?: number
  dragging?: boolean
  draggable?: boolean
  compact?: boolean
}>()

const emit = defineEmits<{
  (e: 'toggle'): void
  (e: 'edit', task: Task): void
  (e: 'remove', task: Task): void
  (e: 'dragstart', index: number, event: DragEvent): void
  (e: 'drop', index: number, event: DragEvent): void
  (e: 'dragend'): void
}>()
</script>
```

> 注意原生拖拽事件类型是 `DragEvent`（DOM 全局类型），不是 Vue 的 `DragEvent`；模板里 `@dragstart` 自动推断，JS 里手动标注用全局 `DragEvent`。

**defineModel 类型化**：

```vue
<script setup lang="ts">
// BaseInput.vue
const model = defineModel<string | number>({ default: '' })
const props = defineProps<{
  label?: string
  type?: string
  placeholder?: string
  error?: string
  hint?: string
  disabled?: boolean
  autofocus?: boolean
  rows?: number
  maxlength?: number | string
}>()
</script>
```

```vue
<script setup lang="ts">
// BaseModal.vue
const open = defineModel<boolean>('open', { default: false })
const props = defineProps<{ title?: string; width?: string; closeOnOverlay?: boolean }>()
const emit = defineEmits<{ (e: 'close'): void }>()
</script>
```

**TaskForm 的 emit payload**：

```ts
export interface TaskFormPayload {
  title: string
  note: string
  priority: Priority
  dueDate: string
  tags: string[]
  estimatedPomodoros: number
}
const emit = defineEmits<{
  (e: 'submit', payload: TaskFormPayload): void
  (e: 'cancel'): void
}>()
```

### 4.6 指令类型

`directives/focus.ts`：

```ts
import type { Directive } from 'vue'

export const vFocus: Directive<HTMLElement, number | boolean | null | undefined> = {
  mounted(el, binding) {
    if (binding.value === false || binding.value === null) return
    const delay = typeof binding.value === 'number' ? binding.value : 0
    el._focusTimer = window.setTimeout(() => {
      el.focus()
      if (typeof (el as HTMLInputElement).select === 'function') {
        (el as HTMLInputElement).select()
      }
    }, delay)
  },
  unmounted(el) {
    if (el._focusTimer) { window.clearTimeout(el._focusTimer); el._focusTimer = null }
  }
}
```

> 给 DOM 元素挂自定义属性（`el._focusTimer`）需要扩展接口，或用 `WeakMap<HTMLElement, number>` 存储定时器（更干净，避免污染 DOM 类型）。推荐用 `WeakMap`：

```ts
const timers = new WeakMap<HTMLElement, number>()
// mounted: timers.set(el, window.setTimeout(...))
// unmounted: const t = timers.get(el); if (t) clearTimeout(t)
```

`debounce.ts` 的 `Directive<HTMLElement, ((...args: any[]) => void) | { handler: (...args: any[]) => void; wait?: number }>`。

### 4.7 main.ts 与全局指令注册

```ts
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import './assets/styles/main.css'
import { vFocus } from './directives/focus'
import { vDebounce } from './directives/debounce'

const app = createApp(App)
if (!localStorage.getItem('focusdesk:version')) {
  localStorage.setItem('focusdesk:version', '1')
}
app.use(createPinia())
app.use(router)
app.directive('focus', vFocus)
app.directive('debounce', vDebounce)
app.mount('#app')
```

---

## 5. 常见 vue-tsc 报错与解决

| 报错 | 原因 | 解决 |
|---|---|---|
| `Cannot find module '@/...'` | tsconfig paths 没配或没重启 TS 服务 | 配 `baseUrl/paths`，VS Code 重启 TS Server |
| `Property 'xxx' does not exist on type '...'` | 类型定义缺字段 | 补 `interface`，或用 `Partial<T>` / 索引签名 |
| `Argument of type 'string' is not assignable to parameter of type 'TaskStatus'` | 字符串字面量类型不匹配 | 用 `as const`、显式标注，或收窄联合类型 |
| `Type 'null' is not assignable to type 'string'` | 没把 `null` 加入联合类型 | 写成 `string | null`（如 `activeTaskId`） |
| `Cannot find name 'DragEvent'` | 误用 Vue 的 DragEvent 或 lib 缺失 | 用全局 DOM `DragEvent`，确保 `lib` 含 `DOM` |
| `ref` 解包后类型仍是 `Ref<T>` | 在 store 外解构或泛型未推断 | 用 `storeToRefs`；或显式 `ref<T>()` |
| `defineEmits` 事件名报错 | 模板监听名与声明不一致 | 统一 camelCase 声明、kebab-case 监听 |
| `v-model` 类型不匹配 | `defineModel` 泛型与父组件变量不一致 | 对齐类型，必要时 `defineModel<string>()` |
| `Object is possibly 'undefined'` | `strict` 空值检查 | 可选链 `?.`、非空断言 `!`（少用）、默认值 |
| 模板里 `task.tags.map` 报错 | `tags` 可能为 undefined | 类型里设为必填 `string[]`，或 `(task.tags ?? []).map` |
| `vue-tsc` 检查不到模板 | 版本旧或没装 `vue-tsc` | 升级 `vue-tsc`，脚本用 `vue-tsc --build` |
| `import.meta.env` 类型报错 | 缺 `vite/client` 类型引用 | 加 `src/env.d.ts` 的 `/// <reference types="vite/client" />` |

---

## 6. 迁移验收清单（对照设计第 4 轮）

- [ ] `npm run type-check`（`vue-tsc --build`）**零报错**；
- [ ] `npm run build` 成功，且构建前会先跑类型检查；
- [ ] 所有 `.vue` 的 `<script setup>` 都加了 `lang="ts"`，props/emits/model 有明确类型；
- [ ] `src/types/models.ts`（或 `.d.ts`）覆盖 Task/Session/Settings/TimerState/Filter；
- [ ] 路由 `RouteMeta` 扩展了 `title/keepAlive/blank`；
- [ ] store 的 state/getters/actions 有类型，跨 store 调用类型正确；
- [ ] 指令用 `Directive<HTMLElement, T>` 标注，定时器用 `WeakMap` 或正确扩展 DOM 类型；
- [ ] 运行时行为与 JS 版完全一致（引导、计时、任务、统计、虚拟列表、主题、导入导出）；
- [ ] 能讲清 `strict` 模式下「空值检查、字面量联合类型、泛型」分别帮你避免了什么 bug。

---

## 7. 进阶：让类型在模板里也发挥作用

- **模板类型检查**：Volar（Vue - Official 插件）会在模板里检查 prop 类型、事件名、`v-for` 的 `item` 类型，写错即时红线；
- **泛型组件**：`<script setup lang="ts" generic="T extends { id: string }">` 可写通用列表/表格组件；
- **类型推导的边界**：`JSON.parse` 返回 `any`，持久化读取后应 `as T` 并做运行时校验（本项目 `usePersist` 只做了 JSON 解析，生产环境可加 zod 等 schema 校验）；
- **不要为了过编译滥用 `any`**：`any` 会让 TS 失去意义；优先用联合类型、泛型、类型守卫、`unknown` + 收窄。

---

## 8. 本篇小结

- TS 迁移顺序：配置（tsconfig/vue-tsc/env.d.ts）→ 模型类型 → utils → composables → stores → 路由 → 指令 → 组件 → 入口；
- 核心是用 `interface/type` 描述数据模型，用泛型让 `usePersist/useVirtualList` 复用且类型安全，用 `defineProps/defineEmits/defineModel` 给组件契约加类型，用 `declare module 'vue-router'` 扩展 meta；
- 迁移的目标不是「把 `.js` 改成 `.ts`」，而是让**数据在每一层流动时都有契约**，把运行时 bug 提前到编译期。

至此，五轮学习的全部知识点都已在本项目落地。回到 [教程总览](./README.md) 或根目录 [README.md](../README.md) 查看五轮学习记录与项目运行说明。
