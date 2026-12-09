# 05 · Vue Router 路由实战：嵌套、守卫、懒加载、keep-alive 与部署

> 对应设计第 3 轮。本篇回答：
> 1. 路由表怎么组织？`path / name / component / meta / children / props` 各是什么？
> 2. 嵌套路由（设置页）和动态参数（任务详情）怎么写？
> 3. 全局守卫如何统一设置浏览器标题？（早期版本曾用守卫做「首次引导拦截」，现已按反馈移除，演进见第 6 节）
> 4. 懒加载为什么能拆 chunk？`meta` 如何驱动标题、缓存、布局？
> 5. `keep-alive` 的 `include` 为什么按组件 name 匹配？`onActivated` 何时触发？
> 6. history 与 hash 模式的区别？为什么刷新 `/tasks` 会 404，Nginx 怎么配？

---

## 1. 路由的最小闭环

`src/main.js` 里注册：

```js
import router from './router'
app.use(createPinia())   // 注意顺序：Pinia 必须在 router 之前
app.use(router)
```

`src/router/index.js` 创建实例：

```js
const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(to, from, savedPosition) { /* 见第 7 节 */ }
})
registerGuards(router)
```

- `createWebHistory`：HTML5 History 模式（URL 干净，见第 9 节）；
- `routes`：路由表（`src/router/routes.js`）；
- `scrollBehavior`：滚动行为；
- `registerGuards`：注册全局守卫（`src/router/guards.js`）。

组件里用 `<RouterLink to="...">` 导航、`<RouterView />` 渲染匹配到的组件；JS 里用 `useRouter()` 拿路由器实例、`useRoute()` 拿当前路由信息。

---

## 2. 路由表逐行解读

`src/router/routes.js`：

```js
export const routes = [
  {
    path: '/',
    name: 'Today',
    component: () => import('@/views/TodayView.vue'),
    meta: { title: '今日专注', keepAlive: true }
  },
  {
    path: '/tasks/:id',
    name: 'TaskDetail',
    component: () => import('@/views/TaskDetailView.vue'),
    props: true,
    meta: { title: '任务详情', keepAlive: false }
  },
  {
    path: '/settings',
    name: 'Settings',
    component: () => import('@/views/settings/SettingsLayout.vue'),
    redirect: '/settings/general',
    meta: { title: '设置', keepAlive: true },
    children: [
      { path: 'general', name: 'SettingsGeneral', component: () => import('@/views/settings/GeneralSettings.vue'), meta: { title: '通用设置', keepAlive: true } },
      { path: 'appearance', name: 'SettingsAppearance', component: () => import('@/views/settings/AppearanceSettings.vue'), meta: { title: '外观设置', keepAlive: true } },
      { path: 'data', name: 'SettingsData', component: () => import('@/views/settings/DataSettings.vue'), meta: { title: '数据管理', keepAlive: true } }
    ]
  },
  { path: '/:pathMatch(.*)*', name: 'NotFound', component: () => import('@/views/NotFoundView.vue'), meta: { title: '页面不存在', keepAlive: false } }
]
```

字段含义：

- `path`：URL 路径，`/tasks/:id` 里的 `:id` 是动态参数；`/:pathMatch(.*)*` 是兜底正则（匹配任意未匹配路径，`*` 表示可含多级）；
- `name`：路由命名，用于 `router.push({ name: 'TaskDetail', params: { id } })`，比硬编码路径更易维护；
- `component`：组件，`() => import(...)` 是**懒加载**（第 5 节）；
- `meta`：自定义元信息，守卫和根组件据此控制标题、缓存、布局；
- `props: true`：把路由参数作为 props 传给组件（第 4 节）；
- `redirect`：访问 `/settings` 时重定向到 `/settings/general`；
- `children`：嵌套子路由（第 3 节）。

---

## 3. 嵌套路由：设置页的「父布局 + 子出口」

`/settings` 是父路由，组件是 `SettingsLayout.vue`，它内部有一个 `<router-view>` 作为子路由出口：

```html
<!-- SettingsLayout.vue -->
<nav class="settings-nav">
  <RouterLink v-for="tab in tabs" :key="tab.to" :to="tab.to" active-class="is-active">
    {{ tab.label }}
  </RouterLink>
</nav>
<section class="card settings-content">
  <router-view v-slot="{ Component }">
    <keep-alive :include="cachedNames">
      <component :is="Component" />
    </keep-alive>
  </router-view>
</section>
```

访问 `/settings/general` 时：

1. 父路由匹配 `SettingsLayout`，渲染在 `App.vue` 的顶层 `<router-view>`；
2. 子路由匹配 `GeneralSettings`，渲染在 `SettingsLayout` 内部的 `<router-view>`；
3. 左侧导航用 `RouterLink` + `active-class="is-active"` 高亮当前子页。

**两层 keep-alive 互不冲突**：

- `App.vue` 的 keep-alive 缓存的是 `SettingsLayout`（组件 name `Settings`）；
- `SettingsLayout` 内部的 keep-alive 缓存三个子页（`SettingsGeneral` 等）。

> 嵌套路由的典型场景：带侧边栏/标签页的后台、设置中心、用户中心。它比「在一个页面里用 `v-if` 切 tab」更好，因为每个子页都有独立 URL，可刷新、可分享、可前进后退、可被守卫单独控制。

---

## 4. 动态参数与 `props: true`

### 4.1 两种取参方式

路由 `/tasks/:id`，组件里可以：

```js
// 方式 A：直接用 useRoute（组件与路由耦合）
const route = useRoute()
const id = route.params.id

// 方式 B：props: true，把参数当 props 传入（推荐，组件可复用/可测试）
const props = defineProps({ id: { type: String, required: true } })
```

本项目 `TaskDetailView.vue` 用方式 B：

```js
defineOptions({ name: 'TaskDetail' })
const props = defineProps({ id: { type: String, required: true } })
const task = computed(() => tasksStore.items.find((item) => item.id === props.id))
```

路由表配置 `props: true` 后，`/tasks/abc123` 会把 `abc123` 作为 `id` prop 传进来。这样组件**不依赖 `useRoute()`**，可以在任何地方复用（比如把它当普通组件放进弹窗），也更容易写单元测试。

### 4.2 编程式导航

`TodayView.vue`：

```js
const router = useRouter()
function goDetail(id) {
  router.push({ name: 'TaskDetail', params: { id } })
}
```

`TaskDetailView.vue` 删除任务后返回列表：

```js
function removeTask() {
  tasksStore.remove(props.id)
  router.push('/tasks')
}
```

`router.push` 还支持 `query`（`?tab=done`）、`replace`（不留下历史记录，例如表单提交成功后用 `router.replace('/')`，避免按后退又回到已完成的中间页）。

### 4.3 路由参数变化时组件复用的坑

从 `/tasks/1` 跳到 `/tasks/2`（同一路由组件，仅参数变化）时，Vue Router **复用同一个组件实例**，不会重新 `mounted`。如果你的组件在 `onMounted` 里根据 `id` 拉数据，需要 `watch(() => props.id, ...)` 重新加载。本项目详情页用 `computed` 直接从 store 按 `props.id` 查找，参数变化时 computed 自动重算，天然规避了这个问题。

---

## 5. 懒加载与代码分包

路由组件写成 `() => import('@/views/StatsView.vue')` 就是**动态导入**，Vite/Rollup 会把每个动态导入的模块拆成独立 chunk，只有访问该路由时才下载。

构建产物（`npm run build`）能看到：

```
dist/assets/StatsView-DvTDHnGO.js      4.18 kB
dist/assets/TaskDetailView-....js     5.51 kB
dist/assets/echarts-BmAVWiR6.js      527.56 kB  ← 只在 /stats 加载
dist/assets/vue-vendor-....js       118.15 kB  ← vue/router/pinia 公共依赖
dist/assets/index-....js             13.74 kB
```

- 首屏（`/`）只加载 `TodayView` 及其依赖，不下载 echarts、不下载统计页；
- 切到 `/stats` 才按需拉取 `StatsView` chunk 和 echarts chunk；
- `vite.config.js` 的 `manualChunks` 进一步把 echarts/zrender 归到 `echarts` chunk、把 vue 生态归到 `vue-vendor` chunk，利于浏览器长缓存（第三方库很少变，业务代码频繁变，分开后发版不会让用户重新下载整个 vendor）。

> 设计第 3 轮验收：「构建产物里 `/stats` 是独立 chunk」——上面的输出已满足。

---

## 6. 全局守卫：统一标题（附「引导拦截」的演进）

当前 `src/router/guards.js` 只做一件事——根据 `meta.title` 统一设置浏览器标签页标题：

```js
export function registerGuards(router) {
  router.beforeEach((to) => {
    const title = to.meta?.title
    document.title = title ? `${title} · FocusDesk` : 'FocusDesk · 个人效率工作台'
    return true
  })
}
```

> **演进：曾经的「首次引导拦截」为什么被移除？**
> 项目早期版本用守卫读取 `settings.onboarded`，未完成引导就重定向到 `/onboarding`（一个 `meta.blank` 全屏页）。后来按实际使用反馈，首次进入应直接看到核心的番茄钟，引导反而多了一步操作，于是做了「减法」：
> 1. 删除 `/onboarding` 路由，并物理删除 `OnboardingView.vue`；
> 2. 删除 `settings.onboarded` 字段与 `completeOnboarding()` action；
> 3. 守卫只保留标题逻辑，`App.vue` 也不再需要 `meta.blank` 全屏分支，始终渲染 `AppLayout`。
>
> 守卫本身的写法（`beforeEach` 返回路由对象重定向、`meta` 驱动行为）依然成立，只是业务上不再需要。若未来要恢复引导或登录鉴权，在守卫里加回判断即可：
>
> ```js
> // 仅作演示：鉴权 / 引导类访问控制的通用写法
> router.beforeEach((to) => {
>   if (!isLoggedIn() && to.name !== 'Login') return { name: 'Login' }
>   return true
> })
> ```

### 6.1 守卫的执行时机与返回值

- `router.beforeEach`：全局前置守卫，每次路由跳转前执行；
- 返回 `false` 取消导航；返回路由对象（如 `{ name: 'Onboarding' }`）重定向；返回 `true`/`undefined` 放行；
- 守卫里可以做异步操作（发请求、鉴权），支持 `async/await`。

### 6.2 为什么 Pinia 必须先注册

如果守卫里要调用 store（例如鉴权、读取引导标记），Pinia 必须在 `app.use(pinia)` 之后才能使用。`main.js` 里顺序是先 `app.use(createPinia())` 再 `app.use(router)`，且守卫函数在**首次导航时**才执行（那时 app 已 mount），所以安全。当前守卫只操作 `document.title`、不依赖 store，但这个注册顺序在需要时依然重要。

### 6.3 守卫的其他类型（了解）

- 全局后置 `router.afterEach((to, from) => {...})`：导航完成后，适合埋点、滚动、进度条关闭；
- 路由独享 `beforeEnter`：写在某条路由配置里，只对该路由生效；
- 组件内守卫 `onBeforeRouteLeave` / `onBeforeRouteUpdate`：在组件里拦截离开/参数更新（如表单未保存提示）。

本项目用全局守卫统一处理标题；鉴权、引导这类「访问控制」也适合放在全局守卫里（见 6.1 的演进说明）。

---

## 7. 滚动行为 `scrollBehavior`

`src/router/index.js`：

```js
scrollBehavior(to, from, savedPosition) {
  if (savedPosition) return savedPosition          // 浏览器前进/后退：恢复之前的滚动位置
  if (to.hash) return { el: to.hash, behavior: 'smooth', top: 80 } // 锚点平滑滚动
  return { top: 0 }                                // 普通跳转：回到顶部
}
```

- `savedPosition`：点击浏览器前进/后退时，浏览器记录的滚动位置，直接返回即可恢复（设计第 3 轮验收：从 `/tasks/:id` 返回列表，滚动位置恢复）；
- 普通 `router.push` 跳转默认回到顶部，避免「从长列表点进详情，返回后停在奇怪位置」；
- 锚点 `#xxx` 滚动到对应元素（`top: 80` 留出吸顶头部高度）。

> 注意：`scrollBehavior` 只在**浏览器窗口/主滚动容器**是滚动主体时生效。如果你的滚动发生在某个内部容器（如本项目虚拟列表的 `.virtual-scroll`），需要自己在组件里管理 `scrollTop`（`useVirtualList` 的 `resetScroll` 就是干这个的）。

---

## 8. keep-alive 与 onActivated / onDeactivated

### 8.1 为什么需要 keep-alive

普通路由切换会销毁旧组件、重建新组件，导致：

- 列表的滚动位置、筛选条件、表单输入丢失；
- 计时器这种「切走还要继续跑」的状态如果放在组件内会被销毁（本项目把计时状态放 store，但组件的心跳/UI 状态仍希望保留）；
- 每次切回都重新请求/渲染，体验差。

`<keep-alive>` 缓存不活动的组件实例，切换时不销毁，只触发 `deactivated`，回来时触发 `activated`。

### 8.2 本项目的两层缓存

`App.vue`：

```html
<router-view v-slot="{ Component }">
  <Transition name="page" mode="out-in">
    <keep-alive :include="cachedNames">
      <component :is="Component" />
    </keep-alive>
  </Transition>
</router-view>
```

```js
const cachedNames = router
  .getRoutes()
  .filter((item) => item.meta?.keepAlive && item.name)
  .map((item) => item.name)
```

`include` 按**组件的 `name`** 匹配，而不是路由 name 自动匹配。所以每个需要缓存的页面都用 `defineOptions({ name: 'Today' })` 显式声明，且与路由 `name` 保持一致：

| 路由 name | 组件 name | 是否缓存 |
|---|---|---|
| Today | `Today` | ✅ |
| Tasks | `Tasks` | ✅ |
| TaskDetail | `TaskDetail` | ❌（详情页每次按 id 重新算） |
| Stats | `Stats` | ❌（图表每次进入重新初始化） |
| Settings | `Settings` | ✅（父布局） |
| SettingsGeneral 等 | 同名 | ✅（SettingsLayout 内部再缓存一层） |

> **高频坑**：`keep-alive` 的 `include` 匹配的是**组件选项的 name**（`<script setup>` 里要用 `defineOptions({ name: 'Xxx' })` 声明），不是文件名，也不是路由 name。三者不一致会导致「配了 keepAlive 但不生效」。

### 8.3 生命周期：onActivated / onDeactivated

- `onActivated`：被缓存的组件**每次进入**时触发（首次挂载也会触发一次）；
- `onDeactivated`：每次离开（被缓存）时触发；
- 它们只在 keep-alive 内的组件生效；普通组件用 `onMounted` / `onUnmounted`。

本项目 `useCountdown` 用 `onActivated(update)` 在今日页重新激活时立即校准时间：

```js
onActivated(update)   // 从别的页切回今日页，立刻按时间戳重算，避免显示旧值
```

典型用法：

```js
onActivated(() => { /* 重新拉取数据 / 恢复滚动 / 校准时间 */ })
onDeactivated(() => { /* 暂停轮询 / 释放重型资源（但不要清掉需要保留的状态） */ })
```

### 8.4 keep-alive 的坑

1. **缓存的是组件实例**，组件内的定时器、事件监听不会自动停——务必在 `onDeactivated` 或 `onUnmounted` 清理（本项目计时器心跳刻意保留，因为计时要继续；但 `visibilitychange` 监听在 `onUnmounted` 移除）。
2. **缓存过多页面占内存**：用 `:max="10"` 限制缓存数量，或用 `include/exclude` 精确控制。
3. **缓存组件里的 `onMounted` 只执行一次**：需要每次进入刷新数据要用 `onActivated`。
4. **与 Transition 一起用时**，`<keep-alive>` 要放在 `<Transition>` 内部（本项目顺序正确：`Transition > keep-alive > component`）。

---

## 9. history 模式 vs hash 模式与部署

### 9.1 两种模式

| 维度 | `createWebHistory`（本项目默认） | `createWebHashHistory` |
|---|---|---|
| URL | `http://host/tasks`（干净） | `http://host/#/tasks`（带 `#`） |
| 原理 | 用 History API（`pushState`）改 URL，不刷新页面 | `#` 后的部分不会发给服务器，靠 `hashchange` 监听 |
| 服务端要求 | **必须配置 SPA fallback**，否则刷新/直接访问子路径 404 | 不需要，服务器永远只收到 `/` |
| 适用 | 有自己服务器/静态托管支持 rewrite | 纯静态、`file://` 双击打开、无法改服务端配置 |
| SEO | 更友好（URL 是真实路径） | 较差（`#` 后不被爬虫当作独立路径） |

### 9.2 为什么 history 模式刷新 `/tasks` 会 404

SPA 只有一个 `index.html`，路由是前端 JS 模拟的。当你在 `/tasks` 按刷新，浏览器会真的向服务器请求 `/tasks` 这个路径；如果服务器上没有这个物理文件/路由，就返回 404。开发时 Vite 的 dev server 和 `vite preview` 内置了 SPA fallback，所以本地没问题；**部署到 Nginx / 静态托管时必须配置回退**。

### 9.3 Nginx 配置示例

```nginx
server {
    listen 80;
    server_name your-domain.com;
    root /usr/share/nginx/html;   # npm run build 产出的 dist 内容
    index index.html;

    # 关键：所有找不到的路径都回退到 index.html，交给前端路由处理
    location / {
        try_files $uri $uri/ /index.html;
    }

    # 带内容哈希的静态资源可以长缓存
    location /assets/ {
        expires 30d;
        add_header Cache-Control "public, immutable";
    }

    # 可选：gzip 压缩
    gzip on;
    gzip_types text/css application/javascript application/json image/svg+xml;
}
```

`try_files $uri $uri/ /index.html` 的含义：先找真实文件 `$uri`，再找目录 `$uri/`，都没有就返回 `/index.html`（状态码 200，由前端路由接管）。

### 9.4 常见静态托管的 fallback

- **Vercel / Netlify**：在项目根加 `vercel.json` / `_redirects`：
  ```json
  { "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
  ```
  或 Netlify 的 `/* /index.html 200`。
- **GitHub Pages**：项目站点通常在子路径（`https://user.github.io/repo/`），需要设置 `createWebHistory('/repo/')` 的 base，或干脆用 hash 模式。
- **纯 `file://` 打开**：只能用 hash 模式（history 模式在 file 协议下无法工作）。

### 9.5 本项目的 base 配置

`createWebHistory(import.meta.env.BASE_URL)` 读取 Vite 的 `base`（默认 `/`）。如果部署到子路径，在 `vite.config.js` 设 `base: '/your-repo/'`，或构建时 `vite build --base=/your-repo/`，路由和资源路径会自动加上前缀。

---

## 10. 路由相关的其他实用点

### 10.1 RouterLink 的激活样式

`AppSidebar.vue`：

```html
<RouterLink to="/tasks" active-class="nav-item--active">任务管理</RouterLink>
```

- `active-class`：当前路由匹配时加的类（默认 `router-link-active`）；
- 精确匹配用 `exact-active-class`（如 `/` 会匹配所有路径，需要精确高亮时用）；
- 也可用 `v-slot` 自定义渲染（`custom` + `v-slot="{ navigate, isActive }"`）。

### 10.2 路由懒加载的加载状态与错误处理

动态 import 可能因网络失败（如发版后旧 chunk 被删除，用户还停留在旧页面）。可在路由组件外包一层：

```js
const lazy = (loader) => () =>
  loader().catch(() => {
    // chunk 加载失败：提示并刷新到最新版本
    window.location.reload()
  })
```

本项目为学习项目未加这层，生产项目建议补上。

### 10.3 路由元信息的类型化（TS）

TS 迁移时可通过 `declare module 'vue-router'` 扩展 `RouteMeta` 接口，给 `title/keepAlive/blank` 加类型，见第 10 篇。

---

## 11. 动手练习

1. 新增一个 `/about` 页面（`AboutView.vue`），配置懒加载 + `meta.title`，在侧边栏加入口，观察构建产物里多出的 chunk。
2. 给 `/tasks/:id` 增加可选查询参数 `?tab=records`，在详情页用 `useRoute().query.tab` 控制默认展示「专注记录」还是「编辑」。
3. 给路由加一个 `beforeEnter` 守卫，要求 `meta.requiresAuth`（本项目可用一个假的 `loggedIn` 开关模拟），理解路由独享守卫。
4. 把 `/stats` 也加入 keep-alive，观察切走再回来时 ECharts 实例与滚动位置的变化（注意 `onActivated` 里是否需要 `resize()`）。
5. 用 `npm run build` 后 `npm run preview`，在 `/tasks` 页面按 F5 刷新，验证 preview 服务器的 fallback；再把 `vite.config.js` 的 history 改成 `createWebHashHistory()`，对比 URL 与刷新行为。
6. （进阶）给 `scrollBehavior` 增加「从详情页返回任务页时恢复到之前的滚动位置」，思考为什么仅靠 `savedPosition` 在 keep-alive 场景下可能不够。

---

## 12. 本篇小结

- 路由表用 `path/name/component/meta/children/props/redirect` 描述；`() => import()` 实现懒加载分包。
- 嵌套路由用父组件 `<router-view>` 承载子页，适合设置中心；动态参数配合 `props: true` 让组件不耦合 `$route`。
- 全局 `beforeEach` 统一标题与引导拦截；Pinia 必须先于 router 注册。
- `scrollBehavior` 处理前进后退恢复与回顶；`keep-alive` 按组件 `name`（`defineOptions`）匹配，`onActivated` 负责每次进入的校准。
- history 模式 URL 干净但需要服务端 SPA fallback（Nginx `try_files ... /index.html`），hash 模式免配置但 URL 带 `#`。

下一篇 [06 · 插槽 / Teleport / 依赖注入](./06-插槽-Teleport-依赖注入.md)，看组件内容分发与跨层级通信。
