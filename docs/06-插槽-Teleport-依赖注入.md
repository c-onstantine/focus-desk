# 06 · 插槽 Slots / Teleport / provide-inject

> 对应设计第 2 轮。本篇回答：
> 1. 插槽是什么？默认插槽、具名插槽、作用域插槽分别怎么用？
> 2. `AppLayout` 如何用具名插槽把「头部 / 内容 / 页脚」交给页面填充？
> 3. `BaseModal` 为什么要用 `<Teleport to="body">`？它解决了什么 CSS 层叠问题？
> 4. `provide/inject` 如何实现跨层级通信？为什么主题用它而不是 props 逐层传？
> 5. 这三种能力分别在什么场景下用？

---

## 1. 插槽：把「内容」交给父组件决定

插槽（slot）让组件的使用者可以往组件内部**插入任意模板内容**，组件只决定「内容放在哪个位置」。它是组件复用的核心机制——把「结构/行为」和「具体内容」分离。

### 1.1 默认插槽

`TimerRing.vue` 是一个 SVG 圆环，圆心内容由使用方决定：

```html
<!-- TimerRing.vue 内部 -->
<div class="ring">
  <svg>...圆环...</svg>
  <div class="ring__center">
    <slot />   <!-- 默认插槽：圆心放什么由父组件决定 -->
  </div>
</div>
```

`TodayView.vue` 使用时往圆心塞时间和任务名：

```html
<TimerRing :progress="timer.progress" :size="ringSize" :stroke="14">
  <div class="timer-time mono">{{ timer.formattedTime }}</div>
  <div v-if="timer.activeTask" class="timer-task">
    <span class="timer-task__label">当前任务</span>
    <span class="timer-task__title">{{ timer.activeTask.title }}</span>
  </div>
  <div v-else class="timer-task timer-task--empty">未关联任务</div>
</TimerRing>
```

同一个 `TimerRing`，在别的页面可以塞别的内容（比如进度百分比），圆环本身不用改。

`BaseEmpty.vue` 也用默认插槽放操作按钮：

```html
<div class="empty">
  <div class="empty__icon"><slot name="icon">...默认图标...</slot></div>
  <p class="empty__title">{{ title }}</p>
  <p v-if="description" class="empty__desc">{{ description }}</p>
  <div v-if="$slots.default" class="empty__action"><slot /></div>
</div>
```

使用：

```html
<BaseEmpty title="今天没有待办" description="去任务页添加一个任务">
  <RouterLink to="/tasks"><BaseButton variant="secondary" size="sm">去添加任务</BaseButton></RouterLink>
</BaseEmpty>
```

`v-if="$slots.default"` 表示「只有父组件传了默认插槽内容时才渲染操作区」，避免出现一个空的占位 div。

### 1.2 具名插槽

`AppLayout.vue` 定义了三个位置：

```html
<div class="shell">
  <AppSidebar />
  <div class="shell__main">
    <header class="shell__header"><slot name="header" /></header>
    <main class="shell__content"><slot /></main>
    <footer v-if="$slots.footer" class="shell__footer"><slot name="footer" /></footer>
  </div>
</div>
```

`App.vue` 使用时用 `#header`（`v-slot:header` 的简写）填充顶栏，默认插槽填充页面：

```html
<AppLayout v-else>
  <template #header>
    <AppHeader />
  </template>

  <router-view v-slot="{ Component }">
    <Transition name="page" mode="out-in">
      <keep-alive :include="cachedNames">
        <component :is="Component" />
      </keep-alive>
    </Transition>
  </router-view>
</AppLayout>
```

- `<slot name="header" />` 是具名插槽；
- `<slot />` 没有名字，是默认插槽；
- `<template #header>` 是父组件填充具名插槽的写法；
- `$slots.footer` 判断是否传了 footer，没传就不渲染页脚。

`BaseModal.vue` 同时用了默认插槽（弹窗正文）和具名插槽 `footer`（底部按钮区）：

```html
<div class="modal__body"><slot /></div>
<footer v-if="$slots.footer" class="modal__footer"><slot name="footer" /></footer>
```

使用：

```html
<BaseModal v-model:open="confirmOpen" title="切换专注任务" width="420px">
  <p>计时器正在运行，切换关联任务会先暂停当前计时。确认切换吗？</p>
  <template #footer>
    <BaseButton variant="ghost" @click="confirmOpen = false">取消</BaseButton>
    <BaseButton variant="primary" @click="confirmSwitch">暂停并切换</BaseButton>
  </template>
</BaseModal>
```

### 1.3 作用域插槽（Scoped Slot）：子组件把数据「回传」给父组件

普通插槽是父组件把内容传给子组件；**作用域插槽**反过来——子组件在插槽里暴露自己的数据，父组件用这些数据决定渲染什么。

典型场景：表格/列表组件，子组件负责遍历和布局，父组件决定每一行长什么样。

```html
<!-- 子组件 MyList.vue -->
<ul>
  <li v-for="item in items" :key="item.id">
    <slot :item="item" :index="index" />   <!-- 把 item/index 暴露出去 -->
  </li>
</ul>
```

```html
<!-- 父组件 -->
<MyList :items="tasks">
  <template #default="{ item, index }">
    <TaskItem :task="item" :index="index" />
  </template>
</MyList>
```

本项目里最接近作用域插槽的是 `router-view` 的 `v-slot="{ Component }"`——`router-view` 作为「路由出口组件」，把匹配到的页面组件 `Component` 通过作用域插槽暴露给父组件，父组件再用 `<component :is="Component">` 包裹 Transition/keep-alive。这是 Vue Router 官方推荐的配合过渡与缓存的写法（第 07 篇会展开 `<component :is>`）。

> 作用域插槽的本质：子组件把一个对象作为插槽 props 传给父组件的插槽模板，父组件用 `v-slot="scope"` 接收并解构。

### 1.4 插槽的常见使用场景

- **布局组件**：`AppLayout`（header/content/footer）、卡片、弹窗；
- **可定制列表项**：通用表格/下拉/树组件，行内容由使用方决定；
- **带默认内容的容器**：`BaseEmpty`（默认图标 + 可覆盖）、`BaseModal`（默认正文 + 可选 footer）；
- **高阶包装**：`router-view` 配合 Transition/keep-alive。

---

## 2. Teleport：把 DOM 传送到指定节点

### 2.1 解决什么问题

`BaseModal` 弹窗如果直接写在组件树里，会遇到两个经典问题：

1. **父级 `overflow: hidden` 裁切**：弹窗如果在一个有 `overflow:auto/hidden` 的容器内，`position: fixed` 也可能被裁切（当祖先存在 `transform`、`filter`、`perspective`、`will-change` 等属性时，`fixed` 会相对该祖先定位而非视口）；
2. **层叠上下文（z-index）限制**：父级如果创建了层叠上下文（如 `z-index` + `position`、`transform`），弹窗的 `z-index: 1000` 只在父级上下文内比较，可能被其他模块盖住。

`<Teleport to="body">` 把弹窗的真实 DOM 移动到 `<body>` 下，脱离原组件的 DOM 层级与层叠上下文，彻底规避这些问题。

### 2.2 本项目的用法

`src/components/base/BaseModal.vue`：

```html
<Teleport to="body">
  <Transition name="modal">
    <div v-if="open" class="modal" @click.self="onOverlayClick">
      <div class="modal__panel" role="dialog" aria-modal="true" :aria-label="title">
        <header>...标题 + 关闭按钮...</header>
        <div class="modal__body"><slot /></div>
        <footer v-if="$slots.footer"><slot name="footer" /></footer>
      </div>
    </div>
  </Transition>
</Teleport>
```

要点：

- `to="body"`：传送到 `<body>` 下（也可以是任意 CSS 选择器，如 `#modal-root`）；
- **Teleport 只移动 DOM，不改变组件逻辑层级**：弹窗里的组件仍然是 `BaseModal` 的子组件，props/emit/响应式/生命周期都正常，事件也按 Vue 组件树冒泡（不是 DOM 树）；
- `<Transition>` 放在 `<Teleport>` 内部，进出场动画照常工作；
- `@click.self`：只有点击遮罩本身（而非面板内部）才关闭，避免点面板内容误关；
- `role="dialog"` / `aria-modal` / `aria-label`：无障碍（a11y）语义。

### 2.3 弹窗的副作用管理

`BaseModal` 还处理了两个全局副作用：

```js
watch(open, (visible) => {
  document.body.style.overflow = visible ? 'hidden' : ''   // 打开时锁定背景滚动
  if (visible) document.addEventListener('keydown', onKeydown)
  else document.removeEventListener('keydown', onKeydown)
}, { immediate: true })

onUnmounted(() => {
  document.body.style.overflow = ''
  document.removeEventListener('keydown', onKeydown)
})
```

- 打开弹窗时 `body { overflow: hidden }` 防止背景滚动；
- 监听 Esc 关闭；
- 组件卸载时恢复 `overflow` 并移除监听，避免泄漏（即使弹窗一直开着就被卸载，也不会留下永久锁滚动）。

### 2.4 Teleport 的其他用途

- 全局通知/Toast、下拉菜单、日期选择器（都容易被裁切）；
- 把内容渲染到 `#modal-root` 等独立挂载点；
- 多窗口/全屏 API 场景。

> 注意：Teleport 到 `body` 后，组件的 `<style scoped>` 仍然生效（Vue 的 scoped 样式靠 data 属性，不依赖 DOM 层级）；但**全局样式**和 CSS 变量依然可用，因为变量定义在 `:root`/`body` 上，传送后的节点仍在文档内。

---

## 3. provide / inject：跨层级依赖注入

### 3.1 解决什么问题

假设 `App.vue` 有一个主题对象，中间隔了 5 层组件，最底层的 `StatsView` 要用。用 props 逐层透传会让中间所有组件都被迫接收并转发一个它们不关心的 prop（「prop 钻取」）。`provide/inject` 让祖先直接「提供」，任意后代「注入」，无需逐层传递。

### 3.2 本项目的用法

`src/composables/useTheme.js` 导出一个注入键（Symbol，避免 key 冲突）：

```js
export const THEME_INJECTION_KEY = Symbol('theme')
```

`App.vue` 提供：

```js
const themeApi = useTheme()
provide(THEME_INJECTION_KEY, themeApi)
```

`StatsView.vue` 注入：

```js
const themeApi = inject(THEME_INJECTION_KEY)
// 用 themeApi.resolvedTheme.value 让 ECharts 坐标轴颜色跟随主题
watch(() => themeApi?.resolvedTheme.value, () => { renderBar(); renderPie() })
```

### 3.3 为什么用 Symbol 作为 key

字符串 key 容易和第三方库/其他模块冲突。`Symbol('theme')` 是唯一的，作为 `provide/inject` 的键更安全。也可以直接用字符串（简单项目），但推荐 Symbol 或 `InjectionKey<T>`（TS 下带类型，见第 10 篇）。

### 3.4 provide/inject 的响应式

- `provide` 的值如果是 `ref/reactive`，注入方拿到的是响应式引用，变化会同步；
- 本项目提供的是 `useTheme()` 返回的对象，其中 `resolvedTheme` 是 computed，所以 `StatsView` 里 `themeApi.resolvedTheme.value` 能随主题切换更新；
- 也可以提供一个 `readonly` 版本防止后代误改：`provide(key, readonly(themeApi))`。

### 3.5 与 Pinia 的分工

- **Pinia**：跨页面、跨组件共享的**业务状态**（任务、计时、统计、设置），有 devtools、持久化、action 约束；
- **provide/inject**：主要用于**组件树范围内的上下文/依赖**（主题 API、表单上下文、布局配置、国际化实例），作用域限定在某个祖先的子树；
- 本项目主题的「数据」其实存在 Pinia 的 settings store 里，`useTheme` 只是一个操作/派生层，通过 provide 共享这个操作层实例，避免重复注册监听。两者是配合关系，不是替代关系。

### 3.6 其他常见场景

- 表单组件库：`Form` 组件 provide 校验上下文，内部 `FormItem` inject 并注册自己；
- 表格：`Table` provide 列配置/数据，`Column` inject；
- 国际化、主题、路由实例、动画上下文；
- 插件开发：`app.provide(key, value)` 全局提供（在 `app.use(plugin)` 里）。

---

## 4. 三种能力的对比与选型

| 能力 | 解决的问题 | 数据/内容方向 | 典型场景 |
|---|---|---|---|
| 插槽 | 内容分发、结构复用 | 父 → 子（模板内容），作用域插槽可子 → 父回传数据 | 布局、弹窗、卡片、列表项 |
| Teleport | DOM 层级/层叠上下文限制 | 把 DOM 移到别处 | 弹窗、Toast、下拉、浮层 |
| provide/inject | 跨层级依赖传递 | 祖先 → 后代（响应式上下文） | 主题、表单/表格上下文、插件 |

它们经常组合使用：`BaseModal` 用 `Teleport` 解决挂载位置、用具名插槽解决内容定制、用 `v-model:open` 解决显隐；`AppLayout` 用具名插槽组装布局；`App.vue` 用 provide 共享主题。

---

## 5. 动手练习

1. 给 `BaseModal` 增加一个 `#header` 具名插槽，允许调用方自定义标题区（默认仍显示 `title`）。
2. 写一个通用 `BaseList` 组件，内部 `v-for` 渲染，通过**作用域插槽**把 `item/index` 暴露给父组件，然后在任务页用它替换 `TransitionGroup` 里的重复结构（注意保留 `:key` 与动画）。
3. 把 `AppHeader` 里的主题切换按钮改为通过 `inject(THEME_INJECTION_KEY)` 调用 `toggleTheme`，验证它和 `StatsView` 注入的是同一个实例（在 `useTheme` 里加 `console.log('useTheme called')`，观察只打印一次）。
4. 故意把 `BaseModal` 的 `<Teleport to="body">` 去掉，在任务页打开编辑弹窗，观察在某些滚动容器/`transform` 祖先下的裁切或层叠问题，再改回来，加深理解。
5. 给 `BaseEmpty` 增加一个 `#icon` 具名插槽的实际使用：在统计页空状态传入一个自定义图表图标。

---

## 6. 本篇小结

- 插槽让组件把「结构」和「内容」分离：默认插槽放主体、具名插槽放多个位置、作用域插槽把子组件数据回传父组件。
- `Teleport to="body"` 把浮层 DOM 移出受限的父级，规避 `overflow` 裁切与层叠上下文；它只移动 DOM，不改变组件逻辑树。
- `provide/inject` 解决跨层级依赖钻取，用 Symbol 做键、提供响应式引用；业务状态仍归 Pinia，上下文/依赖用 inject。
- 三者常组合：弹窗 = Teleport + 插槽 + v-model，布局 = 具名插槽，主题 = Pinia 数据 + provide/inject 操作层。

下一篇 [07 · 自定义指令 / 过渡动画 / 动态组件](./07-指令-过渡-动态组件.md)。
