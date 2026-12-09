import { defineStore } from 'pinia'
import { usePersist } from '@/composables/usePersist'

/**
 * 全局设置 store
 *
 * 设计要点：
 * - 整个 settings 对象作为一个 state 用 usePersist 全量持久化到
 *   `focusdesk:settings`，读取时与默认值浅合并，旧版本数据缺字段也不会崩；
 * - 主题 / 时长 / 自动开始等配置都在这里，timer store 通过跨 store 读取；
 * - 旧版强调色 key 会在初始化时平滑迁移到新版配色（见 ACCENT_MIGRATION）。
 */

export const DEFAULT_SETTINGS = {
  theme: 'system', // light | dark | system
  accent: 'indigo', // indigo | pine | terracotta | raspberry | mono
  workDuration: 25 * 60, // 专注时长（秒）
  shortBreak: 5 * 60, // 短休息（秒）
  longBreak: 15 * 60, // 长休息（秒）
  longBreakInterval: 4, // 每完成 N 个专注进入一次长休息
  autoStartNext: false, // 一轮结束后是否自动开始下一轮
  soundEnabled: true // 完成提示音
}

// 旧版强调色 → 新版 5 套配色的平滑迁移映射
const ACCENT_MIGRATION = {
  violet: 'indigo',
  blue: 'indigo',
  teal: 'pine',
  rose: 'raspberry',
  amber: 'terracotta'
}

export const useSettingsStore = defineStore('settings', () => {
  // merge: true —— 本地旧数据缺少新增字段时用默认值补齐
  const settings = usePersist('focusdesk:settings', DEFAULT_SETTINGS, { merge: true })

  // 迁移旧强调色（幂等：新 key 不在映射表中，不会重复处理；赋值会触发持久化）
  if (ACCENT_MIGRATION[settings.value.accent]) {
    settings.value.accent = ACCENT_MIGRATION[settings.value.accent]
  }

  /** 局部更新：Object.assign 触发深度 watch 自动落盘 */
  function update(patch) {
    settings.value = { ...settings.value, ...patch }
  }

  function reset() {
    settings.value = { ...DEFAULT_SETTINGS }
  }

  return {
    settings,
    update,
    reset
  }
})
