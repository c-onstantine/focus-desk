/**
 * 路由表
 *
 * 设计要点：
 * - 重页面（详情 / 统计 / 设置子页 / 引导 / 404）使用 () => import() 懒加载，
 *   Vite 会为它们生成独立 chunk，构建后可在 dist/assets 看到；
 * - meta.title 由全局守卫统一写入 document.title；
 * - meta.keepAlive 标记的页面会被 <keep-alive> 缓存，
 *   组件 name 必须与路由 name 一致（keep-alive 的 include 按组件 name 匹配）；
 * - /settings 是嵌套路由：SettingsLayout 作为父组件，子路由渲染在它的 <router-view>。
 */

export const routes = [
  {
    path: '/',
    name: 'Today',
    component: () => import('@/views/TodayView.vue'),
    meta: { title: '今日专注', keepAlive: true }
  },
  {
    path: '/tasks',
    name: 'Tasks',
    component: () => import('@/views/TasksView.vue'),
    meta: { title: '任务管理', keepAlive: true }
  },
  {
    path: '/tasks/:id',
    name: 'TaskDetail',
    component: () => import('@/views/TaskDetailView.vue'),
    // props: true —— 把路由参数作为 props 传给组件，组件不直接依赖 $route，
    // 这样组件可以被复用、也更方便测试
    props: true,
    meta: { title: '任务详情', keepAlive: false }
  },
  {
    path: '/stats',
    name: 'Stats',
    component: () => import('@/views/StatsView.vue'),
    meta: { title: '专注统计', keepAlive: false }
  },
  {
    path: '/settings',
    name: 'Settings',
    component: () => import('@/views/settings/SettingsLayout.vue'),
    redirect: '/settings/general',
    meta: { title: '设置', keepAlive: true },
    children: [
      {
        path: 'general',
        name: 'SettingsGeneral',
        component: () => import('@/views/settings/GeneralSettings.vue'),
        meta: { title: '通用设置', keepAlive: true }
      },
      {
        path: 'appearance',
        name: 'SettingsAppearance',
        component: () => import('@/views/settings/AppearanceSettings.vue'),
        meta: { title: '外观设置', keepAlive: true }
      },
      {
        path: 'data',
        name: 'SettingsData',
        component: () => import('@/views/settings/DataSettings.vue'),
        meta: { title: '数据管理', keepAlive: true }
      }
    ]
  },
  {
    path: '/onboarding',
    name: 'Onboarding',
    component: () => import('@/views/OnboardingView.vue'),
    // blank: true 表示使用全屏布局（不套 AppLayout 的侧边栏与顶栏）
    meta: { title: '欢迎使用', keepAlive: false, blank: true }
  },
  {
    // 兜底路由：所有未匹配路径都进 404
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/views/NotFoundView.vue'),
    meta: { title: '页面不存在', keepAlive: false }
  }
]
