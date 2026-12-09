# 02 · 组件化与通信：props / emit / v-model / 受控组件

> 对应设计第 1–2 轮。本篇回答：
> 1. 一个 Vue 组件的「输入」和「输出」分别是什么？
> 2. `props` 为什么是只读的？父组件怎么把数据传下来？
> 3. 子组件怎么通知父组件？`emit` 与 `v-model` 是什么关系？
> 4. 什么是「受控组件」？为什么本项目的基础组件都不直接碰 store？
> 5. 组件之间还有哪些通信方式，分别什么时候用？

---

## 1. 组件的本质：一个「输入 → 渲染 → 输出事件」的函数

把组件想成一个纯函数：

```
props（父传子的输入）  →  组件内部渲染  →  emit（子传父的事件/输出）
```

- **props 向下**：父组件通过属性把数据传给子组件；
- **事件向上**：子组件通过 `emit` 把「发生了什么」通知父组件；
- 数据始终单向流动（one-way data flow），子组件**不能直接改 props**。

这条规则保证了数据流可追踪：任何状态变化都能在父组件找到源头，不会出现「子组件偷偷改了父组件数据」的混乱。

---

## 2. props：父传子的输入

### 2.1 声明与校验

`src/components/base/BaseButton.vue`：

```js
defineProps({
  variant: {
    type: String,
    default: 'primary',
    validator: (v) => ['primary', 'secondary', 'ghost', 'danger'].includes(v)
  },
  size: { type: String, default: 'md', validator: (v) => ['sm', 'md', 'lg'].includes(v) },
  type: { type: String, default: 'button' },
  disabled: { type: Boolean, default: false },
  loading: { type: Boolean, default: false },
  block: { type: Boolean, default: false }
})
```

- `type`：类型校验，传错类型 Vue 会在控制台警告（开发期）；
- `default`：默认值（对象/数组的默认值要用工厂函数，本项目基础组件多为基本类型所以直接给）；
- `validator`：自定义校验，`variant` 只允许四个值，传错立即警告；
- `required: true`：必填（如 `TaskItem` 的 `task`）。

模板里使用：

```html
<BaseButton variant="primary" size="lg" :disabled="!canSubmit" @click="...">
  开始专注
</BaseButton>
```

### 2.2 传值的几种写法

```html
<BaseButton variant="primary" />            <!-- 静态字符串 -->
<BaseButton :variant="btnVariant" />       <!-- 动态绑定（v-bind） -->
<TaskItem :task="task" :index="index" />   <!-- 传对象/数字必须用 : -->
<BaseButton :loading="isSaving" />        <!-- 布尔简写，等价 :loading="true" -->
```

> 注意：`variant="primary"` 传的是**字符串** `"primary"`；`variant="primary"` 想传布尔/数字/对象必须加 `:`。这是新手最容易混的点。

### 2.3 为什么不能直接改 props

`TaskItem.vue` 接收 `task` 对象，模板里直接展示，但它**从不修改 `task`**：

```js
const props = defineProps({ task: { type: Object, required: true } })
const emit = defineEmits(['toggle', 'edit', 'remove', 'dragstart', 'drop', ...])
```

勾选时它不自己改 `task.status`，而是 `emit('toggle')`，由父组件 `TasksView` 调用 `tasksStore.toggleStatus(id)` 去改。这样：

- 数据唯一来源是 store；
- 多个地方（今日页、任务页、详情页）复用同一个 `TaskItem`，行为一致；
- 组件可独立测试（传不同 props、断言 emit 了什么事件）。

> 对对象/数组类型的 props，Vue 只在「直接重新赋值 props.xxx = ...」时警告；你如果改对象内部属性（`props.task.title = 'x'`）技术上不会报错，但这是**反模式**——它会绕过父组件和 store，导致数据来源不清。本项目严格避免。

---

## 3. emit：子传父的事件

### 3.1 声明与触发

`src/components/timer/TimerControls.vue` 是最典型的「纯展示 + emit」组件：

```js
defineProps({
  phase: { type: String, default: 'idle' },
  isRunning: { type: Boolean, default: false }
})
const emit = defineEmits(['start', 'pause', 'resume', 'reset', 'skip'])
```

模板里根据 `phase` / `isRunning` 决定显示哪个按钮，点击时只发事件：

```html
<BaseButton v-if="phase === 'idle'" variant="primary" size="lg" @click="emit('start')">
  开始专注
</BaseButton>
<BaseButton v-else-if="isRunning" ... @click="emit('pause')">暂停</BaseButton>
<BaseButton v-else ... @click="emit('resume')">继续</BaseButton>
```

父组件 `TodayView.vue` 负责把事件接到 store action：

```html
<TimerControls
  :phase="timer.phase"
  :is-running="timer.isRunning"
  @start="timer.start()"
  @pause="timer.pause()"
  @resume="timer.resume()"
  @reset="timer.reset()"
  @skip="timer.skip()"
/>
```

**这就是「受控组件」思想**：`TimerControls` 自己不持有计时状态、不碰 store，它只根据 props 渲染、把用户意图 emit 出去；真正的状态和逻辑在父组件/store。好处是组件可复用、可测试，状态流向清晰。

### 3.2 带参数的 emit

`TaskItem.vue` 拖拽时把下标和原生事件一起抛给父组件：

```js
function onDragStart(event) {
  event.dataTransfer.effectAllowed = 'move'
  event.dataTransfer.setData('text/plain', String(props.index)) // Firefox 兼容
  emit('dragstart', props.index, event)
}
function onDrop(event) {
  event.preventDefault()
  emit('drop', props.index, event)
}
```

父组件 `TasksView.vue` 接收：

```html
<TaskItem
  :task="task"
  :index="index"
  @dragstart="onDragStart"
  @drop="onDrop(index)"
  @toggle="tasksStore.toggleStatus(task.id)"
  @edit="openEdit(task)"
  @remove="askRemove(task)"
/>
```

注意 `@drop="onDrop(index)"`：模板里用内联箭头/函数调用，把当前 `index` 作为参数闭包传进去，而事件对象 `$event` 可省略（需要时写 `onDrop(index, $event)`）。

### 3.3 事件命名约定

- 声明用 camelCase：`defineEmits(['update:sortBy'])`；
- 模板监听用 kebab-case：`@update:sort-by`（Vue 自动转换）；
- 本项目统一用动词：`start` / `pause` / `submit` / `cancel` / `change` / `remove`。

---

## 4. `v-model` 与 `defineModel`：双向绑定的语法糖

### 4.1 原生 `v-model` 的本质

在原生表单元素上：

```html
<input v-model="title" />
<!-- 等价于 -->
<input :value="title" @input="title = $event.target.value" />
```

在**组件**上，`v-model` 默认等价于：

```html
<BaseInput v-model="title" />
<!-- 等价于 -->
<BaseInput :model-value="title" @update:model-value="title = $event" />
```

即「父传一个 `modelValue` prop，子组件 emit `update:modelValue`」。

### 4.2 Vue 3.4+ 的 `defineModel` 宏

`src/components/base/BaseInput.vue`：

```js
const model = defineModel({ type: [String, Number], default: '' })
```

模板里直接 `v-model="model"`：

```html
<input v-model="model" :type="type" ... />
```

`defineModel()` 返回一个可读写的 ref：

- 读 `model.value` 得到父组件传下来的值；
- 写 `model.value = x` 会自动 emit `update:modelValue`，父组件的变量随之更新。

父组件使用（`TaskForm.vue`）：

```html
<BaseInput v-model="form.title" label="任务标题" :error="errors.title" :autofocus="autofocus" />
<BaseInput v-model="form.note" type="textarea" label="备注（可选）" />
```

> 没有 `defineModel` 之前，需要手写 `props.modelValue` + `emit('update:modelValue')`，`defineModel` 把这套样板代码收敛成一行。

### 4.3 具名 `v-model`：一个组件多个双向绑定

`BaseModal.vue` 用的是**具名 v-model** 控制弹窗显隐：

```js
const open = defineModel('open', { type: Boolean, default: false })
```

父组件：

```html
<BaseModal v-model:open="confirmOpen" title="切换专注任务" width="420px">
  ...
</BaseModal>
```

等价于 `:open="confirmOpen" @update:open="confirmOpen = $event"`。`BaseModal` 内部关闭时：

```js
function close() {
  open.value = false   // 自动 emit update:open
  emit('close')
}
```

本项目大量使用具名 v-model：编辑弹窗 `v-model:open="editOpen"`、删除确认 `v-model:open="deleteOpen"`、切换任务确认 `v-model:open="confirmOpen"`。

### 4.4 自定义 `v-model` 的双向绑定原理（面试可讲）

`v-model` 不是魔法，它是「prop + 事件」的语法糖。你完全可以手写：

```html
<!-- 这两种写法完全等价 -->
<BaseInput v-model="title" />
<BaseInput :model-value="title" @update:model-value="title = $event" />
```

理解这一点，就能解释为什么「子组件不能直接改 prop」——因为 `v-model` 的写操作本质是**子组件 emit 事件、父组件修改自己的变量**，单向数据流没有被破坏。

---

## 5. 受控组件 vs 非受控组件（重要设计思想）

### 5.1 什么是受控

- **受控组件**：组件的显示值完全由父组件（或 store）的状态决定，组件自己不保存「真相」，只负责展示和上报意图。`TimerControls`、`TaskFilter`、`BaseInput` 都是受控的。
- **非受控组件**：组件内部自己维护状态，父组件不关心细节（如原生 `<input>` 不绑定 v-model 时，值由 DOM 自己管）。

### 5.2 本项目的分层约定

设计文档第 3 节明确：

> `base/` 下的组件不允许引用 store，保持纯净可复用；页面组件只做「组装」，业务逻辑下沉到 store 或 composable。

于是形成清晰分层：

```
views（页面：组装 + 调 store）
  └─ components/task、timer（业务组件：props 进、emit 出，可含少量 UI 状态）
       └─ components/base（基础组件：纯展示，零 store 依赖，最易复用/测试）
```

以「新建任务」为例，数据流是：

```
TaskForm 内部 reactive form（UI 临时状态）
   └─ 校验通过 → emit('submit', payload)
        └─ TasksView.onAddSubmit(payload)
             └─ tasksStore.add(payload)   // 唯一真相，落盘
                  └─ items 变化 → filteredItems 重算 → 列表自动更新
```

**为什么表单状态放组件内、任务数据放 store？** 因为表单里的输入是「还没提交的临时态」，刷新丢失也无所谓；而任务是「已确认的业务数据」，需要持久化、跨页面共享（今日页、任务页、详情页都要看）。这就是「**组件内 UI 状态 vs 全局业务状态**」的边界。

### 5.3 一个进阶例子：TaskFilter 的「本地立即回显 + 防抖写 store」

`TaskFilter.vue` 的搜索框没有直接 `v-model` 到 store，而是用本地 ref 保证输入流畅，再用 `v-debounce` 延迟把关键词 emit 给父组件：

```js
const keywordInput = ref(props.modelValue.keyword || '')
function onKeywordInput(event) {
  emit('change', { keyword: event.target.value })
}
watch(() => props.modelValue.keyword, (v) => {
  if (v !== keywordInput.value) keywordInput.value = v
})
```

```html
<input
  v-model="keywordInput"
  v-debounce:input="onKeywordInput"
  placeholder="搜索标题、备注或标签…（输入防抖 300ms）"
/>
```

- 输入时 `keywordInput` 立即更新，UI 不卡顿；
- 停止输入 300ms 后才 emit `change` → 父组件 `tasksStore.setFilter` → getter 重新过滤；
- 外部「清空筛选」改了 store，watch 再把本地输入框同步清空。

这是「受控 + 本地临时态 + 防抖」的组合，第 07 篇会讲 `v-debounce` 指令本身。

---

## 6. 组件通信方式全景（什么时候用哪种）

| 方式 | 方向 | 适用场景 | 本项目例子 |
|---|---|---|---|
| `props` / `emit` | 父子 | 绝大多数父子通信，首选 | 所有组件 |
| `v-model` / 具名 `v-model` | 父子双向 | 表单、弹窗显隐 | `BaseInput`、`BaseModal` |
| 插槽 `slot` | 父子（内容分发） | 布局、可定制内容 | `AppLayout`、`BaseModal`、`BaseEmpty`（第 06 篇） |
| `provide` / `inject` | 祖先→后代（跨层级） | 主题、全局配置，避免逐层 props 透传 | `useTheme` 注入（第 06 篇） |
| Pinia store | 任意组件 | 跨页面/跨组件共享的业务状态 | 四个 store（第 04 篇） |
| 模板 ref / `defineExpose` | 父→子（命令式） | 父组件需要调用子组件方法/拿 DOM | 本项目较少，见下方说明 |
| 事件总线（mitt） | 任意 | 跨组件事件，Vue 3 已不推荐 | 本项目**刻意不用**，用 store 替代 |

### 6.1 模板 ref 与 defineExpose（了解即可）

父组件可以给子组件加 `ref` 拿到组件实例：

```html
<TaskForm ref="formRef" />
```

```js
const formRef = ref(null)
// 子组件需要 defineExpose({ validate, reset }) 暴露方法，父才能调用
```

本项目几乎不用命令式调用，因为「数据驱动」更符合 Vue 哲学；但在「父组件要触发子组件内部的动画/聚焦/校验」这类场景会用到（例如 `DataSettings` 里用 `fileInput.value?.click()` 触发隐藏的文件选择框，那是原生 DOM ref，不是组件 ref）。

### 6.2 为什么不用事件总线

Vue 2 时代常用 `new Vue()` 当事件总线，Vue 3 移除了 `$on/$off`。跨组件通信的首选是 **Pinia**（共享状态）或 **provide/inject**（共享上下文）。事件总线会让数据流变得隐式、难追踪，本项目不使用。

---

## 7. 动手练习

1. 给 `BaseButton` 增加一个 `icon` prop（字符串），在按钮文字前渲染一个内联 SVG（可复用现有图标 path），并在 `TimerControls` 里用上。
2. 把 `TimerControls` 的 `emit` 改成「只 emit 一个 `action` 事件，payload 为 `'start' | 'pause' ...`」，对比两种设计的优劣（提示：前者类型更清晰，后者更通用）。
3. 给 `BaseModal` 增加 `close-on-esc` prop（默认 true），让某些弹窗禁止 Esc 关闭。
4. 在 `TaskForm` 里加一个「清空」按钮，点击后调用 `Object.assign(form, createEmptyForm())`，体会 `reactive` 整体重置的正确姿势。
5. 用 Vue DevTools 选中 `TaskItem`，观察它的 props 与 emit 事件，验证「子组件不直接改 store」。

---

## 8. 本篇小结

- 组件 = props 输入 + 渲染 + emit 输出，数据单向流动，子组件不改 props。
- `defineModel` 是 `modelValue` + `update:modelValue` 的语法糖；具名 `v-model:open` 适合弹窗这类多状态双向绑定。
- 受控组件只展示和上报意图，业务状态放 store；组件内只保留「未提交的临时 UI 状态」。
- 通信选型：父子用 props/emit，跨层级用 provide/inject，跨页面共享用 Pinia，插槽负责内容分发。

下一篇 [03 · 组合式函数 Composables](./03-组合式函数-composables.md)，看如何把「有状态的可复用逻辑」抽成 `useXxx`。
