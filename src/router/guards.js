/**
 * 全局前置守卫
 *
 * 职责：统一设置 document.title（读取路由 meta.title）。
 *
 * 说明：早期版本的「首次引导拦截」已按需求移除，现在打开应用直接进入首页，
 * 因此守卫不再依赖 settings store，也不再做重定向。
 */
export function registerGuards(router) {
  router.beforeEach((to) => {
    // 统一设置浏览器标签页标题
    const title = to.meta?.title
    document.title = title ? `${title} · FocusDesk` : 'FocusDesk · 个人效率工作台'

    // 返回 true / 不返回 都表示放行
    return true
  })
}
