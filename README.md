# FocusDesk · 个人效率工作台（Vue 3 学习项目）

一个**纯前端、本地优先**的个人效率工作台，把 **番茄钟 + 任务管理 + 专注统计** 合并到一个应用里。
项目前 5 轮严格按照 [`DESIGN.md`](./DESIGN.md) 的迭代计划开发，第 6 轮按真实使用反馈做了 UI/UX 重构（全断点响应式、移除首次引导、重做 5 套配色），目标是把 Vue 3 官方文档「基础 + 进阶」的主要能力在真实业务里各落地一次，并配套一套结合源码的教程（见 [`docs/`](./docs/README.md)）。

- 技术栈：Vue 3.5（`<script setup>`）+ Vite 7 + Vue Router 4 + Pinia 3 + ECharts 6，纯 CSS + CSS 变量，零 UI 组件库。
- 数据：全部保存在浏览器 `localStorage`，无后端、无账号，可导出 JSON 备份。
- 语言：**可直接运行的是完整 JavaScript 版**（五轮功能全部落地）；第 4 轮的 TypeScript 迁移以「教程 + 类型参考」形式提供，建议亲手迁移，见 [docs/10](./docs/10-TypeScript迁移指南.md)。

---

## 1. 功能一览

- **今日专注（番茄钟）**：25/5/15 分钟可配置，专注 → 短休息 → 长休息状态机；时间戳校准，切后台/刷新不漂移；暂停后刷新可精确恢复；可关联任务、完成后自动回写番茄数与统计。
- **任务管理**：增删改查、状态循环（待办/进行中/完成）、优先级、标签、截止日期（逾期标红）、预计/完成番茄数；状态 chips + 关键词/优先级/状态筛选 + 三种排序；原生 HTML5 拖拽排序；`TransitionGroup` 增删动画；超过 300 条自动启用虚拟滚动。
- **专注统计**：今日分钟/番茄数、连续天数、累计时长；近 7 天柱状图、标签分布环形图（ECharts 按需引入）；所有数字由原始 session 实时派生。
- **设置中心**：通用（时长/自动开始/提示音）、外观（亮/暗/跟随系统 + 5 套强调色 `indigo/pine/terracotta/raspberry/mono`，每套亮暗双版本，整站 CSS 变量换肤、首屏防闪烁、旧配色 key 自动迁移）、数据（JSON 导入导出、清空、一键造 1000 条压测任务与近 7 天演示记录）。
- **响应式布局**：`clamp()` 流式尺寸 + Flex/Grid 撑满链，1920 宽屏不浪费、手机/平板/浏览器缩放均无横向溢出；今日页左计时器 `sticky` 吸附、右列撑满；≤900px 侧栏变底部 Tab（含安全区适配）。
- **工程化**：路由懒加载 + 分包、自定义指令（`v-focus`/`v-debounce`）、Teleport 弹窗、keep-alive 缓存、ESLint + Prettier、全断点响应式。

---

## 2. 快速开始

```bash
# 环境：Node.js >= 18（开发验证环境 Node 22 + npm 10）
npm install        # 国内网络可先：npm config set registry https://registry.npmmirror.com
npm run dev        # 启动开发服务器，默认 http://127.0.0.1:5173
npm run build      # 生产构建到 dist/（含类型/构建校验，见 package.json）
npm run preview    # 本地预览生产构建
npm run lint       # ESLint 检查并自动修复
npm run format     # Prettier 格式化
```

首次打开直接进入今日专注页（无引导步骤）。想快速看图表/虚拟列表：**设置 → 数据管理 → 生成演示记录 / 生成压测任务**。

> 所有数据都在浏览器 `localStorage`（键名统一 `focusdesk:` 前缀），可在「设置 → 数据管理」导出备份或一键清空。

---

## 3. 目录结构

```
focus-desk/
├── DESIGN.md                     # 原始设计文档（五轮计划、数据模型、验收标准；第 6 轮变更见文首说明）
├── README.md                     # 本文件：说明 + 五轮学习记录
├── docs/                         # ★ 配套 Vue 教程（结合本项目真实代码）
│   ├── README.md                 #   教程总览与学习路线
│   ├── 01-响应式核心-*.md
│   ├── 02-组件化与通信-*.md
│   ├── 03-组合式函数-composables.md
│   ├── 04-Pinia状态管理.md
│   ├── 05-Vue-Router路由实战.md
│   ├── 06-插槽-Teleport-依赖注入.md
│   ├── 07-指令-过渡-动态组件.md
│   ├── 08-性能优化实战.md
│   ├── 09-浏览器基础与工程实践.md
│   ├── 10-TypeScript迁移指南.md
│   ├── 11-响应式布局与配色系统.md
│   └── assets/                   # 教程配图（多视口布局、5 套配色截图）
├── index.html                    # 含首屏主题/配色防闪烁与旧 key 迁移内联脚本
├── vite.config.js                # @别名 + manualChunks 分包
├── eslint.config.js              # ESLint 9 flat config
├── .prettierrc.json
└── src/
    ├── main.js                   # 入口：注册 Pinia / Router / 全局指令
    ├── App.vue                   # 根组件：布局组装 + Transition + keep-alive
    ├── assets/styles/             # reset / variables(亮暗+5强调色) / main
    ├── utils/                    # date.js(本地时区聚合) / id.js / sound.js(Web Audio)
    ├── composables/              # usePersist / useCountdown / useTheme / useVirtualList
    ├── directives/               # focus.js(v-focus) / debounce.js(v-debounce)
    ├── router/                   # index.js / routes.js / guards.js
    ├── stores/                   # settings / tasks / stats / timer 四个 Pinia store
    ├── components/
    │   ├── base/                 # BaseButton/Input/Modal/Empty/Tag（零 store 依赖）
    │   ├── layout/               # AppLayout(具名插槽)/AppHeader/AppSidebar
    │   ├── timer/                # TimerRing(SVG 环)/TimerControls
    │   └── task/                 # TaskItem/TaskForm/TaskFilter
    ├── views/                    # Today/Tasks/TaskDetail/Stats/NotFound（引导页已移除）
    │   └── settings/             # SettingsLayout + General/Appearance/Data
    └── types/models.d.ts          # TS 迁移参考类型（教程 10 引用）
```

**分层约定**（设计文档第 3 节）：`base/` 不引用 store，保持纯净可复用；页面只做「组装」，业务逻辑下沉到 store / composable；组件 PascalCase，composable `useXxx`，store `useXxxStore`。

---

## 4. 学习路线（强烈建议按顺序读 docs）

| 顺序 | 教程 | 对应轮次 | 核心能力 |
|---|---|---|---|
| 1 | [01 响应式核心](./docs/01-响应式核心-ref-reactive-computed-watch.md) | R1 | ref/reactive/computed/watch、模板语法、表单绑定 |
| 2 | [02 组件化与通信](./docs/02-组件化与通信-props-emit-vmodel.md) | R1–R2 | props/emit/defineModel、受控组件 |
| 3 | [03 组合式函数](./docs/03-组合式函数-composables.md) | R1–R5 | usePersist/useCountdown/useTheme/useVirtualList |
| 4 | [04 Pinia 状态管理](./docs/04-Pinia状态管理.md) | R2 | setup store、getters、跨 store、持久化 |
| 5 | [05 Vue Router 路由实战](./docs/05-Vue-Router路由实战.md) | R3 | 嵌套/动态参数/守卫/懒加载/keep-alive/部署 |
| 6 | [06 插槽/Teleport/inject](./docs/06-插槽-Teleport-依赖注入.md) | R2 | 插槽、Teleport、provide/inject |
| 7 | [07 指令/过渡/动态组件](./docs/07-指令-过渡-动态组件.md) | R4 | 自定义指令、TransitionGroup、component:is、v-memo |
| 8 | [08 性能优化实战](./docs/08-性能优化实战.md) | R5 | 虚拟列表、shallowRef、分包、ECharts 按需、Lighthouse |
| 9 | [09 浏览器基础与工程实践](./docs/09-浏览器基础与工程实践.md) | 贯穿 | 存储/事件/定时器/时区/文件/CSS/规范 |
| 10 | [10 TypeScript 迁移指南](./docs/10-TypeScript迁移指南.md) | R4 | 配置、类型、逐文件迁移、vue-tsc 零报错 |
| 11 | [11 响应式布局与配色系统](./docs/11-响应式布局与配色系统.md) | R6 | 流式布局、sticky、100dvh、SVG 自适应环、CSS 变量多主题、暗色双属性、FOUC/迁移 |

---

## 5. 六轮学习记录（每轮：新增能力 / 踩过的坑 / 如何解决）

> 这份记录就是设计文档第 10 节要求的「面试讲稿」，所有坑都是开发中真实遇到并修复的。

### 第 1 轮：单页番茄钟（响应式 + 组件基础）

**新增能力**：`ref/reactive/computed/watch`、`props/emit`、`v-model`、`onMounted/onUnmounted/onActivated`、`nextTick`、事件与按键修饰符；SVG 环形进度（`stroke-dasharray/offset`）。

**踩坑与解决**：

1. **getter 里直接写 `Date.now()` 数字不动**。`Date.now()` 不是响应式依赖，加上 computed 有缓存，依赖不变时 getter 一直返回旧值。解决：timer store 增加响应式 `now` ref + `tick()`，`elapsed` getter 内 `void now.value` 显式建立依赖；`useCountdown` 每秒调用 `timer.tick()` 驱动重算。
2. **为什么不能用 `setInterval` 每秒把剩余秒数 -1**。定时器在主线程繁忙时会延迟、切后台被浏览器节流甚至冻结，会累积误差。解决：**不存剩余秒数，只存 `startedAt + elapsedBeforePause`**，真实流逝时间用 `Date.now()` 差值计算，interval 只当心跳。
3. **卸载必须清理定时器**。`useCountdown` 在 `onUnmounted` 清 interval、移除 `visibilitychange` 监听，避免泄漏。
4. **暂停后刷新要能恢复**。把 `phase/isRunning/startedAt/duration/elapsedBeforePause/activeTaskId/cycleCount` 持久化到 `focusdesk:timer`，刷新后从本地恢复；实测暂停在 24:57 刷新后精确回到 24:57 暂停态。

**验收**：暂停后刷新剩余时间正确；能说清 computed（缓存派生）与 watch（副作用）的区别；卸载无泄漏。

### 第 2 轮：Pinia + 持久化 + 组件高级能力

**新增能力**：四个 setup store（state/getters/actions）、`usePersist` 自写持久化、跨 store 读取、`provide/inject`、`Teleport`、具名/默认插槽、受控组件分层。

**踩坑与解决**：

1. **store 导出名不一致导致构建失败**。`stats.js`/`timer.js` 误写 `useTasksStore`（复数），而 `tasks.js` 导出的是 `useTaskStore`（单数，与设计文档 5.2 及四个视图一致），`npm run build` 直接报错。全局统一为单数后通过。教训：跨文件引用 store 时以导出名为唯一事实源。
2. **Pinia setup store 中 ref 被自动解包**。`store.items = newArray` 可直接赋值并触发响应式与 `usePersist` 的 deep watch 落盘；但在 store 内部操作仍要 `items.value`。
3. **持久化的序列化边界**。localStorage 只能存字符串，函数/undefined/Symbol/循环引用会丢失；`usePersist` 用 `JSON.stringify` 落盘、读取 `try/catch` 容错、`merge:true` 浅合并默认值补齐新字段、监听 `storage` 事件做跨标签页同步（该事件只在**其他**标签页触发）。
4. **弹窗被父级裁切**。`BaseModal` 直接放在组件树里会被祖先 `overflow:hidden` 或 `transform/z-index` 层叠上下文限制。解决：`<Teleport to="body">` 把 DOM 移到 body，同时用 `v-model:open`、Esc/遮罩关闭、打开时锁 body 滚动、卸载时清理。
5. **主题共享避免重复监听**。`useTheme` 内部会注册 `matchMedia` 监听与 watcher，若每个组件都调用会重复注册。解决：`App.vue` 调用一次并 `provide(THEME_INJECTION_KEY, themeApi)`，`StatsView` 等后代 `inject` 共享同一实例。

**验收**：组件内只剩 UI 状态（弹窗开关、表单临时值），业务状态全部在 store；能画出 settings→timer→stats/tasks 的依赖图；弹窗 Teleport 后不被裁切。

### 第 3 轮：路由与多页面

**新增能力**：嵌套路由（设置中心）、动态参数 + `props:true`、全局守卫、`meta`、路由懒加载、`scrollBehavior`、`keep-alive` + `onActivated`、history/hash 模式与部署。

**踩坑与解决**：

1. **keep-alive 的 `include` 按组件 `name` 匹配，不是路由 name、也不是文件名**。`<script setup>` 里必须用 `defineOptions({ name: 'Today' })` 显式声明，且与路由 `name` 一致，否则配了 `meta.keepAlive` 也不缓存。
2. **history 模式刷新子路径 404**。SPA 只有一个 `index.html`，刷新 `/tasks` 时浏览器真的请求服务器 `/tasks`，服务器无此文件就 404。dev/preview 内置 fallback 所以本地正常；Nginx 需 `try_files $uri $uri/ /index.html`（教程 05 给了完整配置），或改用 hash 模式。
3. **路由参数变化组件复用**。`/tasks/1` 跳 `/tasks/2` 复用同一组件实例、不重新 `mounted`；详情页用 `computed` 按 `props.id` 从 store 查找，参数变化自动重算，规避了手动 watch 重载。
4. **滚动恢复分两种容器**。`scrollBehavior` 的 `savedPosition` 只对窗口主滚动生效；虚拟列表的内部滚动容器要在 `useVirtualList` 里自己管理 `scrollTop` 并在筛选后 `resetScroll()`。
5. **守卫里用 store 的时序**。`router.beforeEach` 中调用 `useSettingsStore()`，必须保证 `app.use(createPinia())` 在 `app.use(router)` 之前（`main.js` 已按此顺序）。

**验收**：首次进入被守卫带到 `/onboarding`、完成后不再拦截（注：该引导功能已在第 6 轮按反馈移除，守卫现仅保留标题逻辑，见下文第 6 轮）；`/tasks/:id` 返回列表滚动位置恢复；构建产物中 `/stats` 为独立 chunk（实测 `StatsView` 约 4.2KB，echarts 独立 527KB chunk，仅访问统计页时加载）。

### 第 4 轮：指令、动画、动态组件与 TS 迁移

**新增能力**：`v-focus`/`v-debounce` 自定义指令及生命周期钩子、`Transition`/`TransitionGroup`、`<component :is>` 与 `defineAsyncComponent`、`watch` 的 `flush:'post'`、TS 迁移（教程 10）。

**踩坑与解决**：

1. **`v-focus` 绑在组件上会落到根节点**。`BaseInput` 根节点是 `<div class="field">`，在 `<BaseInput v-focus>` 上聚焦无效。解决：指令绑在组件内部原生 `<input>/<textarea>` 上，用 `autofocus` prop 控制 `v-focus="autofocus ? 220 : false"`（延迟等弹窗动画结束）。
2. **`v-debounce` 内联对象导致反复重建**。若写 `v-debounce:input="{ handler: onSearch, wait: 300 }"`，每次渲染都生成新对象，`updated` 钩子判定值变化而解绑重建，可能取消尚未触发的定时器。解决：绑定稳定的函数引用 `v-debounce:input="onKeywordInput"`，`updated` 中 `binding.value === binding.oldValue` 时直接 return。
3. **HTML5 拖拽的两个硬条件**。`dragover` 必须 `preventDefault()` 才允许 drop；Firefox 还要求 `dragstart` 时 `dataTransfer.setData()`。另外不要在父级写 `@dragover.prevent` 又在子组件处理——`.prevent` 会把事件对象传给被当作下标使用的处理函数，引发 `preventDefault is not a function`；统一在 `TaskItem` 内部处理。
4. **列表动画与虚拟列表互斥**。`TransitionGroup` 依赖稳定 key 与 DOM 增删移动，适合 ≤300 条的普通列表；虚拟列表是绝对定位 + 只渲染可见行，不启用 TransitionGroup，避免冲突。
5. **TS 迁移作为练习而非直接交付**。设计要求第 4 轮迁 TS 并 `vue-tsc` 零报错；为让学习者先吃透框架，本仓库交付 JS 完整版，教程 10 给出完整 tsconfig、`models.d.ts`、逐文件类型与常见报错表，可照做迁移。

**验收**：指令可在任意组件复用且卸载清理干净；任务增删有过渡动画；设置页用嵌套路由 + `<component :is>` 出口；TS 迁移方案可直接落地。

### 第 5 轮：性能、打磨与文档

**新增能力**：虚拟列表、`shallowRef`、`v-memo`、路由/依赖分包、ECharts 按需引入、Lighthouse/Performance 度量、本套教程与 README。

**踩坑与解决**：

1. **虚拟列表容器延迟挂载拿不到高度**。容器由 `v-if="useVirtual"`（数据 >300 才渲染）控制，`onMounted` 时不存在。解决：`watch(containerRef, cb, { flush: 'post' })` 在 DOM 更新后测量，并用 `ResizeObserver` 监听尺寸变化。
2. **千条数据只渲染十几行**。固定行高 112、buffer 6，用 `totalHeight = 条数 × 行高` 的占位幽灵撑起滚动条，行用 `transform: translateY(offsetTop)` 绝对定位；数据源用 `shallowRef` 避免对千条对象做深层代理。实测 1000 条任务 DOM 仅 17 个 `.virtual-row`，占位高 112000px，滚动到 50000px 时首行正确定位到第 440 行。
3. **`v-memo` 依赖必须完整**。虚拟行加 `v-memo="[row.item, row.index, dragIndex === row.index]"` 跳过未变化行的 diff；前提是 store 用**不可变更新**（整体替换任务对象），否则原地改属性会导致「数据变了视图不更新」。
4. **ECharts 跑在 Canvas 里不识别 CSS 变量**。`itemStyle.color: 'var(--accent)'` 无效。解决：`getComputedStyle(document.documentElement).getPropertyValue('--accent')` 取计算后的真实色值，并在主题切换 watch 里 `setOption` 重绘。
5. **chunk 体积警告**。echarts 整包较大（527KB / gzip 180KB），通过 `echarts/core` 按需注册图表 + 路由懒加载让它只在 `/stats` 加载，首屏不受影响；`manualChunks` 把 vue 生态拆成 `vue-vendor`（118KB / gzip 46KB）利于长缓存。
6. **统计口径的时区坑**。日期聚合必须用本地 `getFullYear/getMonth/getDate` 拼 `YYYY-MM-DD`，禁止 `toISOString().slice(0,10)`——北京凌晨 0–8 点会被切到前一天。

**验收**：1000 条任务滚动流畅（DOM 节点数从 1000 降到 17）；`npm run build` 通过且页面/依赖正确分包；README 与 docs 记录每轮学习与踩坑。

### 第 6 轮：响应式布局重构 + 移除引导 + 五套配色（UI/UX 打磨）

**新增能力**：`clamp()` 流式尺寸、Flex/Grid 撑满链、`sticky` 吸附、`100dvh` 动态视口、SVG `viewBox` + `aspect-ratio` 自适应环、`overflow-x:clip` 兜底、CSS 变量三层令牌与 5 套强调色 × 亮/暗双版本、首屏防闪烁与旧 key 迁移、移动端底部 Tab 与安全区适配。

**踩坑与解决**：

1. **宽屏两侧大空白**。旧 `.page{max-width:1080px}` 在 1920 屏两侧各空约 300px。解决：放宽到 `1480px`，固定 padding 改为 `clamp()` 流式留白，宽屏充分利用、超宽屏仍保留可读行宽。
2. **等高拉伸导致卡片内部空白（本轮最隐蔽的坑）**。今日页两列默认 `align-items:stretch` 等高，右列任务多把行撑高后，左计时器卡被拉高、内容 `justify-content:center` 居中，卡片顶部空出一大块。解决：容器改 `align-items:flex-start`，左卡 `align-self:flex-start` 按内容定高 + `position:sticky` 吸附，右列保留 `align-self:stretch` 撑满；单列断点（≤1024）再取消 sticky。
3. **`1fr` 撑破容器**。Grid `1fr` 最小尺寸是内容 min-content，长内容会撑出横向滚动。解决：第二列改 `minmax(0,1fr)`，Flex 子项补 `min-width:0`。
4. **手机地址栏遮挡 + 横向溢出**。`100vh` 在手机上偏大，改 `100dvh`（保留 `vh` 兜底）；`html,body{overflow-x:clip}` 兜底且不破坏 sticky（不用 `hidden`）。
5. **圆环 JS 测宽的时序问题**。改为纯 CSS：容器 `width:100%;max-width:300px;aspect-ratio:1` + SVG `viewBox` 矢量缩放，零 JS 监听。
6. **暗色不能直接用亮色主色**。`#4f46e5` 放到深底发闷，需提亮到 `#818cf8`；浅主色上白字对比不足，按钮文字改用深色 `--accent-contrast:#141633`。用双属性选择器 `[data-theme='dark'][data-accent='indigo']` 提高特异性覆盖，避免 `!important`。
7. **旧配色 key 兼容**。老用户 localStorage 里是 `violet/blue/teal/rose/amber`，在 `index.html` 内联脚本与 `settings.js` 各放一份迁移映射（首屏防闪烁 + 挂载后状态一致），幂等。
8. **ECharts 不跟随强调色**。Canvas 不识别 CSS 变量，且原 watch 只监听亮暗主题。解决：`getComputedStyle` 取 `--accent` 计算值，watch 同时监听 `resolvedTheme` 与 `settings.accent` 后 `setOption` 重绘。
9. **移除首次引导的减法**。按反馈删除 `/onboarding` 路由、守卫拦截、`onboarded` 字段与 `completeOnboarding` action、`App.vue` 的 `meta.blank` 全屏分支，守卫只保留 `document.title`；首次进入直达今日页。

**验收**：1920/1366/1024/768/390 五视口几何体检无横向溢出、列数与侧栏形态正确；5 套配色 × 亮/暗变量切换正确、旧 key 自动迁移；390 视口 `scrollWidth=390`、零溢出元素；8 条路由 0 console 警告；`lint` 与 `build` 通过。详见 [docs/11](./docs/11-响应式布局与配色系统.md)。

---

## 6. 已完成的真实验证（开发闭环）

项目不仅「能构建」，还在真实浏览器（内置浏览器自动化）里跑通了核心流程，全程**零控制台 error/warn**：

- **无引导直达（第 6 轮）**：全新用户首次访问 `/` 直接渲染今日页，无 `/onboarding` 重定向、无引导遮罩，默认 `theme=system` + `accent=indigo`。
- **番茄钟**：开始后 2.3s 内 `25:00 → 24:57`、状态「专注中」、出现暂停按钮；暂停后时间冻结；`localStorage.focusdesk:timer` 正确写入（`isRunning:false`、`elapsedBeforePause`、`startedAt:null`）；**刷新页面精确恢复 24:57 暂停态并显示「继续」**。
- **任务**：新建任务后列表出现、`focusdesk:tasks` 持久化、表单自动收起；详情动态路由 `/tasks/:id` 正常；`v-debounce` 搜索 `661` 精确过滤出 1 条（结果 ≤300 自动切普通列表）。
- **统计**：造 20 条近 7 天记录后，今日 50 分钟 / 2 个番茄 / 连续 7 天 / 累计 8 小时 20 分，柱状图 canvas 正常渲染（353×320），无报错。
- **虚拟列表**：造 1000 条任务，DOM 仅 17 行、占位高 112000px；滚动到 50000px 首行 `translateY(49280px)` 正确；加 `v-memo` 后勾选状态更新正常。
- **主题与设置**：亮/暗/跟随系统 × 5 套强调色切换后 `<html data-theme data-accent>` 与 localStorage 同步（暗色走双属性覆盖）；旧存档 `accent=blue` 首次加载自动迁移为 `indigo`；设置三个嵌套子路由（通用/外观/数据）正常；`/this-page-does-not-exist` 进 404。
- **响应式与配色（第 6 轮）**：CDP 设备模拟 1920/1366/1024/768/390 五视口，均无横向溢出（390 下 `scrollWidth=390`、零溢出元素），侧栏在 ≤900 变底部 Tab、今日页在 ≤1024 变单列；5 套配色亮/暗各 5 组变量逐一切换校验通过。
- **构建**：`npm run build` 退出码 0，各懒加载页面独立 chunk，echarts 独立 chunk（模块数随代码迭代略有变化，以实际构建输出为准）。

> 你可以按「快速开始」复现以上所有流程；`设置 → 数据管理` 里的造数按钮是为这些验证准备的。

---

## 7. 路由与存储速查

| 路径 | 页面 | 懒加载 | keep-alive |
|---|---|---|---|
| `/` | 今日专注 | 否 | ✅ |
| `/tasks` | 任务管理 | 否 | ✅ |
| `/tasks/:id` | 任务详情 | ✅ | ❌ |
| `/stats` | 专注统计 | ✅ | ❌ |
| `/settings` → `general/appearance/data` | 设置（嵌套） | 父否/子是 | ✅（两层缓存） |
| `/:pathMatch(.*)*` | 404 | ✅ | ❌ |

存储键：`focusdesk:settings` / `focusdesk:tasks` / `focusdesk:sessions` / `focusdesk:timer` / `focusdesk:version`。

---

## 8. 部署

- **开发/预览**：Vite dev / `vite preview` 已内置 SPA fallback，直接刷新子路径没问题。
- **Nginx（history 模式）**：
  ```nginx
  location / { try_files $uri $uri/ /index.html; }
  location /assets/ { expires 30d; add_header Cache-Control "public, immutable"; }
  gzip on; gzip_types text/css application/javascript application/json image/svg+xml;
  ```
- **纯静态 / GitHub Pages 子路径 / `file://`**：改用 `createWebHashHistory()`（URL 带 `#`，免服务端配置），或设置 `base` 与 `createWebHistory(import.meta.env.BASE_URL)`。
- 详见 [docs/05](./docs/05-Vue-Router路由实战.md) 第 9 节。

---

## 9. Git 提交与 tag 建议

设计文档要求每轮结束打 `v0.1`~`v0.5`（第 6 轮 UI/UX 重构可打 `v0.6`），commit 用 `feat:/fix:/refactor:/docs:/chore:`。当前仓库是完整交付状态，建议你按迭代节奏重新组织提交历史作为学习轨迹：

```bash
git init
git add . && git commit -m "chore: 初始化 Vite + Vue3 + Router + Pinia 骨架"
# 每完成一轮：git commit -m "feat: ..." && git tag v0.x
git remote add origin <你的仓库地址>
git push -u origin main --tags
```

---

## 10. 设计文档明确「不覆盖」的专题（建议后续各花 2–3 天）

SSR / Nuxt、渲染函数与 JSX、单元测试（Vitest）、Vue 插件开发、响应式与 diff 源码、TS 泛型在组件中的高级用法。详见 [`DESIGN.md`](./DESIGN.md) 第 9 节。

---

## 11. 写在最后

这个项目的目标不是「堆出一个能用的番茄钟」，而是让你在**真实业务约束**（计时准确性、千条列表性能、跨页状态、主题、持久化、部署）里把 Vue 3 学透。建议的用法：

1. 先跑起来点一遍，建立整体体感；
2. 按 `docs/` 顺序读，每篇都打开对应源码对照；
3. 完成每篇末尾的「动手练习」；
4. 最后照 [docs/10](./docs/10-TypeScript迁移指南.md) 亲手把项目迁成 TS，让 `vue-tsc` 零报错；
5. 用第 5 节的六轮记录准备面试讲述（第 6 轮的响应式与配色重构是很好的「CSS / 设计系统」实战素材）。

祝学习顺利。
