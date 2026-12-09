import { createRouter, createWebHistory } from 'vue-router'
import { routes } from './routes'
import { registerGuards } from './guards'

/**
 * 创建 router 实例
 *
 * 模式选择：
 * - createWebHistory（HTML5 History 模式）：URL 干净（/tasks），
 *   但部署时需要服务端把所有未知路径回退到 index.html（SPA fallback），
 *   否则刷新 /tasks 会 404。Vite 的 dev / preview 已内置该回退；
 *   Nginx 配置见 docs/05-router.md。
 * - createWebHashHistory（Hash 模式）：URL 带 #（/#/tasks），
 *   不需要服务端配置，适合直接双击 index.html 或纯静态托管。
 *   本项目默认用 history 模式，学习两种模式的差异。
 */
const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  /**
   * 滚动行为：
   * - 浏览器前进/后退（popstate）时恢复之前的滚动位置；
   * - 普通跳转回到顶部；
   * - 锚点跳转（el 存在时）滚动到对应元素。
   */
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition
    }
    if (to.hash) {
      return { el: to.hash, behavior: 'smooth', top: 80 }
    }
    return { top: 0 }
  }
})

registerGuards(router)

export default router
