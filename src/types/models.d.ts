/**
 * FocusDesk 数据模型类型定义（第 4 轮 TS 迁移参考）
 *
 * 说明：
 * - 当前可运行版本为 JavaScript，本文件仅作为「迁移到 TypeScript 时」的类型参考，
 *   不会被 Vite 打包（.d.ts 只在类型检查时生效）。
 * - 迁移步骤与逐文件对照见 docs/10-TypeScript迁移指南.md。
 * - 字段与 src/stores、src/utils 中的实际运行时数据一一对应，修改数据结构时请同步更新。
 */

/** 任务状态：待办 / 进行中 / 已完成 */
export type TaskStatus = 'todo' | 'doing' | 'done'

/** 优先级 */
export type Priority = 'low' | 'normal' | 'high'

/** 任务排序方式 */
export type SortBy = 'createdAt' | 'priority' | 'dueDate'

/** 任务实体 */
export interface Task {
  id: string
  title: string
  note: string
  status: TaskStatus
  priority: Priority
  tags: string[]
  /** 预计番茄数 */
  estimatedPomodoros: number
  /** 已完成番茄数 */
  completedPomodoros: number
  /** 创建时间戳（毫秒） */
  createdAt: number
  /** 完成时间戳，未完成时为 null */
  completedAt: number | null
  /** 列表排序位置 */
  order: number
  /** 截止日期 YYYY-MM-DD，可为空字符串 */
  dueDate?: string
}

/** 一次专注 / 休息记录 */
export type SessionPhase = 'focus' | 'shortBreak' | 'longBreak'

export interface Session {
  id: string
  /** 关联任务 id，自由专注时为 null */
  taskId: string | null
  phase: SessionPhase
  /** 开始时间戳（毫秒） */
  startedAt: number
  /** 时长（秒） */
  duration: number
  /** 是否自然完成；中途跳过记为 false */
  completed: boolean
}

/** 主题模式 */
export type ThemeMode = 'light' | 'dark' | 'system'

/** 强调色 */
export type AccentColor = 'violet' | 'blue' | 'teal' | 'rose' | 'amber'

/** 全局设置（对应 focusdesk:settings） */
export interface Settings {
  /** 是否完成首次引导 */
  onboarded: boolean
  theme: ThemeMode
  accent: AccentColor
  /** 专注时长（秒） */
  workDuration: number
  /** 短休息时长（秒） */
  shortBreak: number
  /** 长休息时长（秒） */
  longBreak: number
  /** 每完成 N 个专注进入一次长休息 */
  longBreakInterval: number
  /** 一轮结束后是否自动开始下一轮 */
  autoStartNext: boolean
  /** 完成提示音 */
  soundEnabled: boolean
}

/** 任务筛选条件（UI 状态，不持久化） */
export interface TaskFilterState {
  status: 'all' | TaskStatus
  priority: 'all' | Priority
  keyword: string
}

/** 计时器阶段（idle 为待开始，其余与 SessionPhase 对齐） */
export type TimerPhase = 'idle' | SessionPhase

/** 计时器可持久化状态（对应 focusdesk:timer） */
export interface TimerPersistState {
  phase: TimerPhase
  isRunning: boolean
  /** 本轮（或本次 resume）开始的绝对时间戳 */
  startedAt: number | null
  /** 本轮总时长（秒） */
  duration: number
  /** 暂停前已累计的秒数 */
  elapsedBeforePause: number
  activeTaskId: string | null
  /** 本周期已完成的专注数（决定长休息） */
  cycleCount: number
}

/** 最近 7 天聚合行 */
export interface DayMinutes {
  /** YYYY-MM-DD（本地时区） */
  date: string
  minutes: number
  count: number
}

/** 标签聚合行 */
export interface TagMinutes {
  name: string
  minutes: number
}

/** 任务表单提交的 payload（TaskForm emit） */
export interface TaskFormPayload {
  title: string
  note: string
  priority: Priority
  dueDate: string
  tags: string[]
  estimatedPomodoros: number
}

/** 备份文件结构（DataSettings 导入导出） */
export interface BackupFile {
  app: 'focus-desk'
  version: number
  exportedAt: string
  settings: Settings
  tasks: Task[]
  sessions: Session[]
  timer?: TimerPersistState | null
}
