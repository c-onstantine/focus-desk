import { computed, watch } from 'vue'
import { useSettingsStore } from '@/stores/settings'

/** provide/inject 的 key：App.vue 调用一次 useTheme 并 provide，子组件 inject 使用 */
export const THEME_INJECTION_KEY = Symbol('theme')

/**
 * useTheme —— 主题与强调色管理
 *
 * 原理：
 * - 不直接改组件样式，而是在 <html> 根节点设置 data-theme / data-accent 属性，
 *   颜色全部由 variables.css 里的 CSS 变量驱动，切换属性即整站换肤；
 * - theme='system' 时用 matchMedia 监听系统深浅色变化；
 * - 主题偏好持久化在 settings store（usePersist），刷新不丢失。
 *
 * 注意：本 composable 内部依赖 Pinia，必须在 app.use(pinia) 之后的 setup 中调用。
 */
export function useTheme() {
  const settingsStore = useSettingsStore()

  /** 实际生效的主题：system 时解析为 light / dark */
  const resolvedTheme = computed(() => {
    const t = settingsStore.settings.theme
    if (t === 'light' || t === 'dark') return t
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  })

  const apply = () => {
    const root = document.documentElement
    root.dataset.theme = resolvedTheme.value
    root.dataset.accent = settingsStore.settings.accent || 'violet'
  }

  // 主题或强调色变化时同步到根节点
  watch([resolvedTheme, () => settingsStore.settings.accent], apply, { immediate: true })

  // 系统主题变化：仅在 system 模式下需要响应
  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
  const onSystemChange = (event) => {
    if (settingsStore.settings.theme === 'system') {
      document.documentElement.dataset.theme = event.matches ? 'dark' : 'light'
    }
  }
  mediaQuery.addEventListener('change', onSystemChange)

  const setTheme = (theme) => {
    settingsStore.update({ theme })
  }

  /** 顶栏快捷切换：在当前解析结果的 light/dark 之间切换 */
  const toggleTheme = () => {
    setTheme(resolvedTheme.value === 'dark' ? 'light' : 'dark')
  }

  return {
    theme: computed(() => settingsStore.settings.theme),
    resolvedTheme,
    setTheme,
    toggleTheme,
    apply
  }
}
