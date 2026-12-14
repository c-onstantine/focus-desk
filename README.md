<div align="center">

# FocusDesk · 个人效率工作台

**番茄钟 + 任务管理 + 专注统计，一个纯前端、本地优先的 Vue 3 应用**

![Vue](https://img.shields.io/badge/Vue-3.5-42b883)
![Vite](https://img.shields.io/badge/Vite-7-646cff)
![Pinia](https://img.shields.io/badge/Pinia-3-ffd859)
![Vue Router](https://img.shields.io/badge/Vue%20Router-4-42b883)
![ECharts](https://img.shields.io/badge/ECharts-6-c23531)
![Node](https://img.shields.io/badge/Node-%3E%3D18-339933)
![local-first](https://img.shields.io/badge/local--first-ff6b35)
![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)

</div>

FocusDesk 把「专注计时、任务推进、数据复盘」三件事合并到一个轻量工作台里：
用番茄钟保持专注，用任务清单管理待办，用图表回顾专注投入。**没有后端、没有账号、没有数据上报**，
所有数据都保存在浏览器 `localStorage`，可随时导出 JSON 备份。

项目同时是一套**结合真实源码的 Vue 3 学习教程**（见 [配套教程](#配套教程)），
在真实业务约束（计时准确性、千条列表性能、跨页状态、主题换肤、持久化、部署）中覆盖 Vue 3 主要能力。

---

## 目录

- [界面预览](#界面预览)
- [功能特性](#功能特性)
- [技术栈](#技术栈)
- [快速开始](#快速开始)
- [项目结构](#项目结构)
- [配套教程](#配套教程)
- [路由与本地存储](#路由与本地存储)
- [部署](#部署)
- [数据与隐私](#数据与隐私)

---

## 界面预览

**今日专注**：SVG 环形进度 + 状态机计时；顶部 KPI 指标条（今日分钟 / 番茄数 / 连续天数），下方番茄钟与今日待办两卡严格等高、底部对齐，任务多时列表在卡片内滚动、计时器常驻首屏。

![今日专注 · 亮色](docs/assets/screenshots/01-today-light.png)

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/assets/screenshots/02-tasks.png" alt="任务管理" width="440"><br>
      <sub><b>任务管理</b>：状态筛选、优先级/标签、拖拽排序、虚拟滚动</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/assets/screenshots/03-stats.png" alt="专注统计" width="440"><br>
      <sub><b>专注统计</b>：近 7 天柱状图 + 标签分布环形图，数字实时派生</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="docs/assets/screenshots/04-appearance.png" alt="外观设置" width="440"><br>
      <sub><b>外观设置</b>：亮 / 暗 / 跟随系统，5 套强调色实时换肤</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/assets/screenshots/05-today-dark.png" alt="暗色模式" width="440"><br>
      <sub><b>暗色模式</b>：强调色在深底下自动提亮，对比度经过调校</sub>
    </td>
  </tr>
</table>

**移动端**：同一套响应式布局，窄屏侧栏自动变为底部 Tab，图表单列堆叠，适配刘海安全区。

<table>
  <tr>
    <td align="center" width="33%">
      <img src="docs/assets/screenshots/06-mobile-today.png" alt="移动端今日专注" width="190"><br>
      <sub>今日专注</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/assets/screenshots/08-mobile-stats.png" alt="移动端专注统计" width="190"><br>
      <sub>专注统计</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/assets/screenshots/07-mobile-tasks.png" alt="移动端任务管理" width="190"><br>
      <sub>任务管理</sub>
    </td>
  </tr>
</table>

---

## 功能特性

### 🍅 番茄钟
- 专注 / 短休息 / 长休息状态机，时长可在设置中配置，每完成 4 个番茄自动进入长休息。
- **时间戳校准**：只存「开始时间戳 + 暂停前累计」，用 `Date.now()` 差值计算流逝时间，切后台、休眠、刷新都不漂移。
- 暂停后刷新页面可精确恢复；可关联任务，完成后自动回写该任务的番茄数与统计。
- SVG 环形进度（`viewBox + aspect-ratio` 纯 CSS 自适应）、Web Audio 完成提示音。

### ✅ 任务管理
- 增删改查、状态循环（待办 → 进行中 → 完成）、优先级、标签、截止日期（逾期标红）、预计 / 已完成番茄数。
- 状态快捷筛选 + 关键词 / 优先级 / 状态组合筛选 + 三种排序；原生 HTML5 拖拽排序。
- `TransitionGroup` 列表增删动画；数据超过 300 条自动切换**虚拟滚动**（固定行高 + `v-memo`，千条任务只渲染可见行）。

### 📊 专注统计
- 今日专注分钟 / 番茄数、连续专注天数、累计时长，全部由原始专注记录实时派生，不额外存储统计结果。
- 近 7 天专注时长柱状图、标签专注分布环形图（ECharts 按需引入，仅统计页加载）。
- 按**本地时区**聚合日期，避免 `toISOString()` 在凌晨把记录切到前一天。

### 🎨 个性化主题
- 亮 / 暗 / 跟随系统三种模式，外加 **5 套强调色**：靛蓝 `indigo`、松绿 `pine`、赤陶 `terracotta`、莓红 `raspberry`、墨黑 `mono`。
- 每套强调色都有亮 / 暗两个版本，通过 CSS 变量整站换肤；首屏内联脚本防闪烁，旧配色 key 自动迁移。

### 💾 数据本地优先
- 全部数据存于浏览器 `localStorage`（统一 `focusdesk:` 前缀），无后端、无账号、无上报。
- 设置 → 数据管理支持 JSON 导出 / 导入备份、一键清空，以及「生成演示记录 / 压测任务」快速体验图表与虚拟列表。

### 📱 全断点响应式
- `clamp()` 流式尺寸 + Flex / Grid 撑满链，1920 宽屏不浪费、手机 / 平板 / 浏览器缩放均无横向溢出。
- 今日页顶部 KPI 条 + 下方等高双列（Grid `minmax(0,1fr)` 行 + 卡片 `height:100%`），桌面端视口锁定、待办列表卡内滚动；≤900px 侧栏变为底部 Tab，主区预留等高底部空间并适配 `env(safe-area-inset-bottom)`。

### 🧩 工程化
- 路由懒加载 + `manualChunks` 分包（ECharts 独立 chunk，仅访问统计页时加载）。
- 自定义指令 `v-focus` / `v-debounce`、`Teleport` 弹窗、`keep-alive` 页面缓存、ESLint 9 + Prettier。
- **零 UI 组件库、零 CSS 框架**：基础组件与样式全部手写，便于理解原理。

---

## 技术栈

| 技术 | 版本 | 用途 |
|---|---|---|
| [Vue](https://vuejs.org/) | 3.5 | 组合式 API + `<script setup>` |
| [Vite](https://vitejs.dev/) | 7 | 开发服务器与生产构建 |
| [Vue Router](https://router.vuejs.org/) | 4 | 嵌套路由、动态参数、守卫、懒加载 |
| [Pinia](https://pinia.vuejs.org/) | 3 | 状态管理（setup store + 持久化） |
| [ECharts](https://echarts.apache.org/) | 6 | 统计图表（按需引入） |
| 原生 CSS | — | CSS 变量、Flex / Grid、`clamp()`、`dvh`、暗色双属性覆盖 |
| ESLint + Prettier | 9 / 3 | 代码检查与格式化 |

> 刻意不引入 Element Plus、Naive UI、Tailwind 等组件 / 样式框架，基础组件与 CSS 全部自己实现，
> 以便在真实项目里把组件设计与样式原理吃透。

---

## 快速开始

**环境要求**：Node.js ≥ 18（开发验证环境为 Node 22 + npm 10）。

```bash
# 1. 安装依赖（国内网络可先切换镜像）
npm install
# npm config set registry https://registry.npmmirror.com

# 2. 启动开发服务器，默认 http://127.0.0.1:5173
npm run dev

# 3. 生产构建（产物输出到 dist/，每个懒加载页面是独立 chunk）
npm run build

# 4. 本地预览生产构建
npm run preview

# 代码检查 / 格式化
npm run lint:check   # 只检查
npm run lint         # 检查并自动修复
npm run format       # Prettier 格式化
```

首次打开直接进入「今日专注」页，无需任何引导。想快速看到统计图表或千条虚拟列表，
进入 **设置 → 数据管理**，点击「生成演示记录」「生成压测任务」即可。

> 所有数据都在浏览器 `localStorage`，可在 **设置 → 数据管理** 导出备份或一键清空。

---

## 项目结构

```
focus-desk/
├── index.html                  # 入口 HTML（首屏主题防闪烁 + 旧配色迁移内联脚本）
├── vite.config.js              # Vite 配置：@ 路径别名 + manualChunks 分包
├── eslint.config.js            # ESLint 9 flat config
├── .prettierrc.json
├── public/
│   └── favicon.svg
├── docs/                       # 配套 Vue 教程（结合本项目真实源码）
│   ├── README.md               # 教程总览与学习路线
│   ├── 01-… ~ 11-….md
│   └── assets/
│       ├── screenshots/         # README 截图
│       └── *.png               # 教程配图
└── src/
    ├── main.js                 # 应用入口：注册 Pinia / Router / 全局指令
    ├── App.vue                 # 根组件：布局组装 + Transition + keep-alive
    ├── assets/styles/          # reset / variables（亮暗 + 5 套强调色）/ main
    ├── utils/                  # date（本地时区聚合）/ id / sound（Web Audio）
    ├── composables/            # usePersist / useCountdown / useTheme / useVirtualList
    ├── directives/             # focus（v-focus）/ debounce（v-debounce）
    ├── router/                 # index.js / routes.js / guards.js
    ├── stores/                 # settings / tasks / stats / timer 四个 Pinia store
    ├── components/
    │   ├── base/               # BaseButton / BaseInput / BaseModal / BaseEmpty / BaseTag / StatCard
    │   ├── layout/             # AppLayout / AppHeader / AppSidebar
    │   ├── timer/              # TimerRing（SVG 环）/ TimerControls
    │   └── task/               # TaskItem / TaskForm / TaskFilter
    ├── views/                  # Today / Tasks / TaskDetail / Stats / NotFound
    │   └── settings/           # SettingsLayout + General / Appearance / Data
    └── types/models.d.ts       # 数据模型类型（TypeScript 迁移参考）
```

**分层约定**：`components/base/` 不依赖任何 store，保持纯净可复用；页面只负责组装，
业务逻辑下沉到 store 与 composable；组件使用 PascalCase，composable 以 `useXxx` 命名，store 以 `useXxxStore` 命名。

---

## 配套教程

这是一个**学习型项目**，`docs/` 下有 11 篇结合本项目真实代码的教程，每篇都按
「**怎么用 → 为什么这么设计（原理）→ 什么场景用**」展开，并配有动手练习：

| 教程 | 核心内容 |
|---|---|
| [01 响应式核心](./docs/01-响应式核心-ref-reactive-computed-watch.md) | `ref` / `reactive` / `computed` / `watch`、模板语法、表单绑定 |
| [02 组件化与通信](./docs/02-组件化与通信-props-emit-vmodel.md) | `props` / `emit` / `defineModel` / `v-model`、受控组件 |
| [03 组合式函数](./docs/03-组合式函数-composables.md) | `usePersist` / `useCountdown` / `useTheme` / `useVirtualList` |
| [04 Pinia 状态管理](./docs/04-Pinia状态管理.md) | setup store、getters、跨 store、持久化 |
| [05 Vue Router 路由实战](./docs/05-Vue-Router路由实战.md) | 嵌套 / 动态参数 / 守卫 / 懒加载 / `keep-alive` / 部署 |
| [06 插槽 · Teleport · 依赖注入](./docs/06-插槽-Teleport-依赖注入.md) | 插槽、`<Teleport>`、`provide / inject` |
| [07 指令 · 过渡 · 动态组件](./docs/07-指令-过渡-动态组件.md) | 自定义指令、`TransitionGroup`、`<component :is>`、`v-memo` |
| [08 性能优化实战](./docs/08-性能优化实战.md) | 虚拟列表、`shallowRef`、路由 / 依赖分包、ECharts 按需加载 |
| [09 浏览器基础与工程实践](./docs/09-浏览器基础与工程实践.md) | 存储、事件、定时器、时区、文件导入导出、CSS 变量、Web Audio |
| [10 TypeScript 迁移指南](./docs/10-TypeScript迁移指南.md) | `tsconfig`、类型定义、逐文件迁移、常见报错 |
| [11 响应式布局与配色系统](./docs/11-响应式布局与配色系统.md) | 流式布局、`clamp` / Flex / Grid 等高与视口锁定、`sticky`、`100dvh`、SVG 自适应环、CSS 变量多主题、暗色双属性覆盖、首屏防闪烁、ECharts 标签适配 |

完整学习路线与阅读建议见 [docs/README.md](./docs/README.md)。

> 仓库交付的是可直接运行的 **JavaScript 完整版**；[第 10 篇](./docs/10-TypeScript迁移指南.md)
> 提供了完整的 TypeScript 迁移方案，建议在吃透 JS 版后亲手迁移一遍。

---

## 路由与本地存储

**路由**（均为 history 模式，重页面懒加载）：

| 路径 | 页面 | 缓存 |
|---|---|---|
| `/` | 今日专注 | ✅ `keep-alive` |
| `/tasks` | 任务管理 | ✅ `keep-alive` |
| `/tasks/:id` | 任务详情 | — |
| `/stats` | 专注统计 | — |
| `/settings/general` · `/appearance` · `/data` | 设置（通用 / 外观 / 数据） | ✅ |
| `/:pathMatch(.*)*` | 404 | — |

**本地存储键**：`focusdesk:settings`、`focusdesk:tasks`、`focusdesk:sessions`、`focusdesk:timer`、`focusdesk:version`。

---

## 部署

- **开发 / 预览**：Vite dev 与 `vite preview` 已内置 SPA fallback，刷新子路径不会 404。
- **Nginx（history 模式）**：

  ```nginx
  location / {
    try_files $uri $uri/ /index.html;
  }
  location /assets/ {
    expires 30d;
    add_header Cache-Control "public, immutable";
  }
  gzip on;
  gzip_types text/css application/javascript application/json image/svg+xml;
  ```

- **纯静态 / GitHub Pages 子路径 / `file://`**：改用 `createWebHashHistory()`（URL 带 `#`，免服务端配置），
  或设置 `base` 并配合 `createWebHistory(import.meta.env.BASE_URL)`。详见 [教程 05](./docs/05-Vue-Router路由实战.md)。

---

## 数据与隐私

FocusDesk 是纯前端应用：不连接任何服务器，不收集、不上传任何数据。
任务、专注记录与偏好设置仅保存在当前浏览器的 `localStorage` 中；清除浏览器数据或在
「设置 → 数据管理」中清空后不可恢复，建议定期使用「导出 JSON」备份。

---

## 许可证

本项目基于 [MIT License](./LICENSE) 开源。你可以自由使用、修改、分发与商用，
只需在副本中保留原始版权声明与许可声明。

---

<div align="center">

**为学习 Vue 3 而构建 · 欢迎 Star ⭐ 与反馈**

</div>
