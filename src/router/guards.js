import { useSettingsStore } from '@/stores/settings'

/**
 * 全局前置守卫
 *
 * 职责：
 * 1. 统一设置 document.title（读取路由 meta.title）；
 * 2. 首次进入（settings.onboarded === false）强制重定向到 /onboarding，
 *    引导完成后不再拦截；已完成引导的用户访问 /onboarding 则回到首页。
 *
 * 注意：守卫在 app.use(pinia) 之后才会执行，因此可以安全调用 useSettingsStore()。
 */
export function registerGuards(router) {
  router.beforeEach((to) => {
    // 1. 标题
    const title = to.meta?.title
    document.title = title ? `${title} · FocusDesk` : 'FocusDesk · 个人效率工作台'

    // 2. 引导拦截
    const settingsStore = useSettingsStore()
    const onboarded = settingsStore.settings.onboarded

    if (!onboarded && to.name !== 'Onboarding') {
      return { name: 'Onboarding' }
    }
    if (onboarded && to.name === 'Onboarding') {
      return { name: 'Today' }
    }

    // 返回 true / 不返回 都表示放行
    return true
  })
}
