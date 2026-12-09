# FocusDesk · Vue 3 学习教程

> 这套教程不是泛泛的官方文档摘抄，而是**围绕本项目真实代码**讲清楚每个 Vue 能力的
> **「怎么用 → 为什么这么设计（原理）→ 什么场景用」**。
> 建议一边读文档，一边在编辑器里打开对应的源码文件对照看，效果最好。

---

## 0. 先跑起来

```bash
# 环境要求：Node.js >= 18（本项目在 Node 22 + npm 10 验证）
node -v
npm -v

# 安装依赖（国内网络可先切镜像：npm config set registry https://registry.npmmirror.com）
npm install

# 启动开发服务器，默认 http://127.0.0.1:5173
npm run dev

# 生产构建（产物在 dist/，每个懒加载页面是独立 chunk）
npm run build

# 本地预览生产构建
npm run preview

# 代码检查 / 格式化
npm run lint:check   # 只检查
npm run lint         # 检查并自动修复
npm run format       # Prettier 格式化
```

首次打开直接进入今日专注页（已按反馈移除首次引导步骤）。
想快速看统计图表 / 千条虚拟列表，去 **设置 → 数据管理** 点「生成演示记录」「生成压测任务」。

> 所有数据都在浏览器 `localStorage`，键名统一前缀 `focusdesk:`，可在
> **设置 → 数据管理** 导出 JSON 备份或一键清空。

---

## 1. 教程地图（按迭代轮次组织）

| 文档 | 对应设计轮次 | 核心 Vue 能力 | 项目里的真实落点 |
|---|---|---|---|
| [01 响应式核心](./01-响应式核心-ref-reactive-computed-watch.md) | R1 | `ref` / `reactive` / `computed` / `watch`、模板语法、表单绑定 | 番茄钟计时、`timer` store 的 getter、表单 |
| [02 组件化与通信](./02-组件化与通信-props-emit-vmodel.md) | R1–R2 | `props` / `emit` / `defineModel` / `v-model`、受控组件 | `BaseButton`、`TimerControls`、`TaskForm`、`BaseInput` |
| [03 组合式函数](./03-组合式函数-composables.md) | R1–R5 | 可复用逻辑抽取、生命周期、`usePersist` / `useCountdown` / `useTheme` / `useVirtualList` | `src/composables/` |
| [04 Pinia 状态管理](./04-Pinia状态管理.md) | R2 | setup store、state/getters/actions、跨 store、持久化 | `src/stores/` 四个 store |
| [05 Vue Router 路由实战](./05-Vue-Router路由实战.md) | R3 | 嵌套路由、动态参数、守卫、meta、懒加载、`scrollBehavior`、`keep-alive`、history/hash、部署 | `src/router/`、`App.vue` |
| [06 插槽 / Teleport / 依赖注入](./06-插槽-Teleport-依赖注入.md) | R2 | 默认/具名/作用域插槽、`<Teleport>`、`provide/inject` | `AppLayout`、`BaseModal`、`BaseEmpty`、`useTheme` |
| [07 指令 / 过渡 / 动态组件](./07-指令-过渡-动态组件.md) | R4 | 自定义指令钩子、`Transition`/`TransitionGroup`、`<component :is>`、`defineAsyncComponent`、`v-memo` | `directives/`、任务列表动画、`App.vue` |
| [08 性能优化实战](./08-性能优化实战.md) | R5 | 虚拟列表、`shallowRef`、`v-memo`、路由/依赖分包、ECharts 按需、Lighthouse | `useVirtualList`、`vite.config.js`、`StatsView` |
| [09 浏览器基础与工程实践](./09-浏览器基础与工程实践.md) | 贯穿 | 存储方案、事件模型/拖拽、定时器与后台节流、时区、Blob 导入导出、CSS 变量/暗色防闪烁、Web Audio、ESLint | `utils/`、`DataSettings`、`index.html` |
| [10 TypeScript 迁移指南](./10-TypeScript迁移指南.md) | R4 | 为什么迁、`tsconfig`/`vue-tsc`、`<script setup lang="ts">` 类型写法、逐文件迁移、常见报错 | `src/types/models.d.ts` |
| [11 响应式布局与配色系统](./11-响应式布局与配色系统.md) | R6 | 流式布局、`clamp`/Flex/Grid、`sticky`、`100dvh`、`aspect-ratio`、CSS 变量多主题、暗色双属性覆盖、FOUC 与 key 迁移 | `variables.css`、`TodayView`、`AppSidebar`、`AppearanceSettings` |

> 根目录的 [README.md](../README.md) 有**六轮学习记录**（每轮新增能力 / 踩过的坑 / 如何解决），
> 那份记录可以直接作为面试讲稿。

---

## 2. 推荐学习顺序

1. **先跑起来并点一遍**：番茄钟开始/暂停/刷新 → 建任务 → 看统计 → 造 1000 条看虚拟列表 → 切暗色与 5 套强调色 → 用 DevTools 设备工具栏看手机布局。
2. **按 01 → 02 → 03 → 04 读**：这是 Vue 3 组合式 API 的主干，对应第 1、2 轮。
3. **读 05 → 06 → 07**：路由、组件高级能力、指令与动画，对应第 3、4 轮。
4. **读 08 → 09 → 11**：性能与浏览器基础（第 5 轮），以及响应式布局与配色系统（第 6 轮 UI/UX 重构）；后者是后端转前端最容易被问的 CSS / 设计系统实战。
5. **最后做 10 的迁移练习**：本项目交付的是**功能完整的 JavaScript 版**（理由见下），
   第 4 轮的 TS 迁移以「对照教程亲手迁一遍」的方式完成，教程里给了全部类型代码。

每篇文档末尾都有「动手练习」，建议真的改代码、跑起来验证，而不是只看。

---

## 3. 关于语言：为什么交付的是 JS 版而不是直接 TS 版

设计文档第 2 节的策略是「**第 1–3 轮纯 JS，第 4 轮迁移 TS**」——先降低认知负担，
把响应式、组件、路由、状态这些**框架本身**学透，再用迁移过程理解类型的价值。

因此本仓库：

- 可直接 `npm run dev` 运行的是**完整的 JavaScript 版**，六轮迭代功能（含虚拟列表、指令、动画、图表、响应式布局与多主题配色）全部落地并通过构建与浏览器冒烟验证；
- 第 4 轮的 TS 迁移没有替你「一键完成」，而是在 [10-TypeScript迁移指南](./10-TypeScript迁移指南.md) 中给出：
  - 完整的 `tsconfig.json` / `vue-tsc` 配置；
  - `src/types/models.d.ts` 全部数据模型类型；
  - 每个 store / composable / 组件的类型化对照写法；
  - 迁移后 `vue-tsc` 零报错的验收清单。

**学习建议**：你可以先按 JS 版学完前 3 轮，再照着第 10 篇亲手把项目迁成 TS。
迁移过程中遇到的类型报错，恰恰是理解「类型如何约束数据流」的最好素材。
如果你希望我直接交付一个迁移好的 TS 版本，告诉我即可。

---

## 4. 怎么读代码效率最高

- **从入口往下读**：`index.html` → `src/main.js` → `src/App.vue` → `src/router` → `src/views` → `src/stores` → `src/components`。
- **带着问题读**：每篇文档开头都列了「本篇要回答的问题」，先看问题，再去代码里找答案。
- **善用浏览器 DevTools**：
  - `Application → Local Storage` 看 `focusdesk:*` 五个键的实时变化；
  - `Vue DevTools` 看组件树、props、Pinia state、时间旅行；
  - `Network` 看懒加载 chunk（切到 `/stats` 时才下载 echarts chunk）；
  - `Performance` 录一段虚拟列表滚动，看帧率与长任务。
- **改坏了别慌**：所有数据都在本地，`设置 → 数据管理 → 清空全部数据` 可重置；代码用 git 管理，随时能回退。

---

## 5. 本项目的技术栈与依赖（为什么是这 5 个）

| 依赖 | 版本 | 作用 | 为什么选它 |
|---|---|---|---|
| `vue` | ^3.5 | 框架 | 组合式 API + `<script setup>`，当前主线 |
| `vue-router` | ^4.5 | 路由 | Vue 3 官方路由，支持嵌套/守卫/懒加载 |
| `pinia` | ^3.0 | 状态管理 | 官方推荐，API 比 Vuex 简洁，天然支持 TS |
| `echarts` | ^6.0 | 图表 | 仅统计页按需引入，不整包 |
| `vite` | ^7.0 | 构建/开发服务器 | 冷启动快、HMR 快、配置透明 |
| `eslint` + `eslint-plugin-vue` + `prettier` | 9.x / 3.x | 规范 | 第 4 轮引入，flat config |

> 刻意**不引入** UI 组件库（Element Plus / Naive UI 等）和 CSS 框架（Tailwind 等），
> 因为设计文档明确要求「基础组件自己写、CSS 自己写」——这是后端转前端补 CSS 与组件设计的唯一机会。

---

## 6. 学习验收清单（对照设计文档第 8 节）

- [ ] 能说清 `ref` 和 `reactive` 的区别，以及为什么 store 里多用 `ref`
- [ ] 能解释 `computed` 为什么有缓存、`watch` 适合做什么副作用
- [ ] 能画出四个 store 的依赖关系图（settings/timer/tasks/stats）
- [ ] 能讲清「为什么计时器不能用 setInterval 累加秒数」
- [ ] 能解释 `usePersist` 如何把响应式状态同步到 localStorage，以及 `storage` 事件为何只在别的标签页触发
- [ ] 能讲清 history 与 hash 路由的区别，以及刷新 `/tasks` 为什么需要服务端 fallback
- [ ] 能说明 `keep-alive` 的 `include` 为什么按组件 `name` 匹配，以及 `defineOptions({ name })` 的作用
- [ ] 能解释 `Teleport` 解决了什么问题
- [ ] 能写出一个自定义指令，并说明 `mounted` / `updated` / `unmounted` 分别何时触发
- [ ] 能讲清虚拟列表的原理，以及 `shallowRef` / `v-memo` 各自优化了什么
- [ ] 能说出 `localStorage` / `sessionStorage` / `IndexedDB` 的选型差异
- [ ] 能解释两列等高 + 内容居中为何会产生卡片内部空白，以及「定高 + sticky + 右列 stretch」的取舍（第 11 篇）
- [ ] 能说清 CSS 变量多主题、暗色双属性覆盖、首屏防闪烁与旧 key 迁移（第 11 篇）
- [ ] 能独立完成第 10 篇的 TS 迁移并让 `vue-tsc` 零报错

全部能讲清，这个项目就算真正吃透了。
