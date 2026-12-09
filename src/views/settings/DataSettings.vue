<script setup>
/**
 * DataSettings —— 数据管理
 *
 * 功能：
 * - 导出：把三个 localStorage 键打包成带版本号的 JSON 文件下载（Blob + ObjectURL）；
 * - 导入：FileReader 读取 → 校验 app/version/数组结构 → 覆盖 store → 刷新；
 * - 清空：删除三个键后刷新；
 * - 造数：生成 1000 条任务（验证虚拟列表）与近 7 天专注记录（验证图表）。
 *
 * 设计原则：校验失败必须给出明确提示，绝不静默失败。
 */
defineOptions({ name: 'SettingsData' })

import { ref, computed } from 'vue'
import { useSettingsStore } from '@/stores/settings'
import { useTaskStore } from '@/stores/tasks'
import { useStatsStore } from '@/stores/stats'
import { uid } from '@/utils/id'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseModal from '@/components/base/BaseModal.vue'

const settingsStore = useSettingsStore()
const tasksStore = useTaskStore()
const statsStore = useStatsStore()

const STORAGE_KEYS = [
  'focusdesk:settings',
  'focusdesk:tasks',
  'focusdesk:sessions',
  'focusdesk:timer'
]

const storageSize = computed(() => {
  let bytes = 0
  for (const key of STORAGE_KEYS) {
    const raw = localStorage.getItem(key)
    if (raw) bytes += raw.length * 2 // 粗略按 UTF-16 每字符 2 字节估算
  }
  return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`
})

const notice = ref({ type: '', text: '' })
let noticeTimer = null
function showNotice(type, text) {
  notice.value = { type, text }
  window.clearTimeout(noticeTimer)
  noticeTimer = window.setTimeout(() => {
    notice.value = { type: '', text: '' }
  }, 4500)
}

// ---------------- 导出 ----------------
function exportData() {
  const payload = {
    app: 'focus-desk',
    version: 1,
    exportedAt: new Date().toISOString(),
    settings: settingsStore.settings,
    tasks: tasksStore.items,
    sessions: statsStore.sessions,
    // 计时器状态为可选备份项（可能不存在）
    timer: JSON.parse(localStorage.getItem('focusdesk:timer') || 'null')
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `focusdesk-backup-${new Date().toISOString().slice(0, 10)}.json`
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  // 释放对象 URL，避免内存泄漏
  URL.revokeObjectURL(url)
  showNotice('success', '备份文件已开始下载')
}

// ---------------- 导入 ----------------
const fileInput = ref(null)
function triggerImport() {
  fileInput.value?.click()
}

function onFileChange(event) {
  const file = event.target.files?.[0]
  if (!file) return

  const reader = new FileReader()
  reader.onload = () => {
    try {
      const data = JSON.parse(String(reader.result))

      // 严格校验，避免坏数据覆盖本地
      if (!data || data.app !== 'focus-desk' || typeof data.version !== 'number') {
        throw new Error('文件不是 FocusDesk 备份（缺少 app 或 version 字段）')
      }
      if (!Array.isArray(data.tasks) || !Array.isArray(data.sessions)) {
        throw new Error('备份内容不完整（缺少 tasks 或 sessions 数组）')
      }

      // 覆盖写入 store；usePersist 的深度 watch 会自动落盘
      if (data.settings && typeof data.settings === 'object') {
        settingsStore.settings = { ...settingsStore.settings, ...data.settings }
      }
      tasksStore.items = data.tasks
      statsStore.sessions = data.sessions
      // 计时器状态直接写回存储，刷新后由 timer store 恢复
      if (data.timer && typeof data.timer === 'object') {
        localStorage.setItem('focusdesk:timer', JSON.stringify(data.timer))
      }

      showNotice('success', '导入成功，页面即将刷新…')
      window.setTimeout(() => window.location.reload(), 900)
    } catch (error) {
      showNotice('error', `导入失败：${error.message}`)
    } finally {
      // 允许重复选择同一个文件
      event.target.value = ''
    }
  }
  reader.onerror = () => showNotice('error', '读取文件失败，请重试')
  reader.readAsText(file)
}

// ---------------- 清空 ----------------
const clearOpen = ref(false)
function confirmClear() {
  STORAGE_KEYS.forEach((key) => localStorage.removeItem(key))
  window.location.reload()
}

// ---------------- 恢复默认设置 ----------------
function resetSettings() {
  settingsStore.reset()
  showNotice('success', '设置已恢复为默认值')
}

// ---------------- 造数（学习 / 性能验证用） ----------------
function seedTasks() {
  const titles = [
    '完成 Vue 响应式原理笔记',
    '复习 Pinia getter 缓存机制',
    '练习路由守卫与 meta',
    '编写 usePersist 教程',
    '整理前端面试题',
    '重构计时器状态机',
    '阅读 Transition 官方文档',
    '实现虚拟滚动列表',
    '调试 HTML5 拖拽排序',
    '优化暗色主题对比度'
  ]
  const tagPool = [
    ['学习', 'Vue'],
    ['面试', '前端'],
    ['项目', 'FocusDesk'],
    ['基础', 'CSS'],
    ['复盘']
  ]
  const statuses = ['todo', 'doing', 'done']
  const priorities = ['low', 'normal', 'high']
  const now = Date.now()

  const list = Array.from({ length: 1000 }, (_, i) => {
    const status = statuses[i % 3]
    return {
      id: uid('task'),
      title: `${titles[i % titles.length]} #${i + 1}`,
      note: i % 5 === 0 ? '这是一条压测数据，用于验证虚拟滚动在千条数据下的帧率表现。' : '',
      status,
      priority: priorities[i % 3],
      tags: tagPool[i % tagPool.length],
      dueDate: '',
      estimatedPomodoros: (i % 4) + 1,
      completedPomodoros: status === 'done' ? (i % 4) + 1 : 0,
      createdAt: now - i * 60_000,
      completedAt: status === 'done' ? now - i * 60_000 : null,
      order: i
    }
  })

  // 整体替换，只触发一次持久化写入（逐条 add 会 O(n²) 且频繁写盘）
  tasksStore.items = list
  showNotice('success', `已生成 ${list.length} 条压测任务，前往「任务管理」滚动查看虚拟列表`)
}

function seedSessions() {
  const list = []
  const now = new Date()
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()

  for (let dayOffset = 6; dayOffset >= 0; dayOffset--) {
    const dayStart = todayStart - dayOffset * 86_400_000
    const count = 2 + (dayOffset % 3)
    for (let i = 0; i < count; i++) {
      list.push({
        id: uid('ses'),
        taskId: null,
        phase: 'focus',
        startedAt: dayStart + 9 * 3_600_000 + i * 3_600_000,
        duration: 25 * 60,
        completed: true
      })
    }
  }

  statsStore.sessions = list
  showNotice('success', `已生成近 7 天共 ${list.length} 条专注记录，前往「专注统计」查看图表`)
}
</script>

<template>
  <div class="data-settings">
    <!-- 提示条 -->
    <Transition name="page">
      <div v-if="notice.text" class="notice" :class="`notice--${notice.type}`" role="status">
        {{ notice.text }}
      </div>
    </Transition>

    <h2 class="data-settings__title">数据概览</h2>
    <div class="overview-grid">
      <div class="overview-item">
        <div class="overview-item__value mono">{{ tasksStore.items.length }}</div>
        <div class="overview-item__label">任务</div>
      </div>
      <div class="overview-item">
        <div class="overview-item__value mono">{{ statsStore.sessions.length }}</div>
        <div class="overview-item__label">专注记录</div>
      </div>
      <div class="overview-item">
        <div class="overview-item__value mono">{{ storageSize }}</div>
        <div class="overview-item__label">本地存储占用</div>
      </div>
    </div>

    <h2 class="data-settings__title">备份与恢复</h2>
    <div class="action-row">
      <div class="action-row__text">
        <div class="action-row__title">导出数据</div>
        <div class="action-row__desc">把设置、任务与专注记录打包为 JSON 文件下载</div>
      </div>
      <BaseButton variant="secondary" @click="exportData">导出 JSON</BaseButton>
    </div>

    <div class="action-row">
      <div class="action-row__text">
        <div class="action-row__title">导入数据</div>
        <div class="action-row__desc">从之前导出的 JSON 备份恢复，导入后会刷新页面</div>
      </div>
      <BaseButton variant="secondary" @click="triggerImport">选择文件导入</BaseButton>
      <input
        ref="fileInput"
        type="file"
        accept="application/json,.json"
        class="hidden-file"
        @change="onFileChange"
      />
    </div>

    <h2 class="data-settings__title">偏好</h2>
    <div class="action-row">
      <div class="action-row__text">
        <div class="action-row__title">恢复默认设置</div>
        <div class="action-row__desc">把时长、主题等设置还原为初始值（不影响任务与记录）</div>
      </div>
      <BaseButton variant="ghost" @click="resetSettings">恢复默认</BaseButton>
    </div>

    <h2 class="data-settings__title">学习与性能验证</h2>
    <div class="action-row">
      <div class="action-row__text">
        <div class="action-row__title">生成 1000 条压测任务</div>
        <div class="action-row__desc">数据量超过 300 后任务页自动启用虚拟滚动，用于验证帧率</div>
      </div>
      <BaseButton variant="secondary" @click="seedTasks">生成压测任务</BaseButton>
    </div>
    <div class="action-row">
      <div class="action-row__text">
        <div class="action-row__title">生成近 7 天专注记录</div>
        <div class="action-row__desc">快速填充统计图表，观察 getter 聚合与 ECharts 渲染</div>
      </div>
      <BaseButton variant="secondary" @click="seedSessions">生成演示记录</BaseButton>
    </div>

    <h2 class="data-settings__title data-settings__title--danger">危险区域</h2>
    <div class="action-row action-row--danger">
      <div class="action-row__text">
        <div class="action-row__title">清空全部数据</div>
        <div class="action-row__desc">删除设置、所有任务与专注记录，且不可恢复</div>
      </div>
      <BaseButton variant="danger" @click="clearOpen = true">清空数据</BaseButton>
    </div>

    <BaseModal v-model:open="clearOpen" title="清空全部数据" width="420px">
      <p class="text-secondary">
        即将删除浏览器中 FocusDesk 的全部本地数据（设置、任务、专注记录），此操作不可恢复。建议先导出备份。
      </p>
      <template #footer>
        <BaseButton variant="ghost" @click="clearOpen = false">取消</BaseButton>
        <BaseButton variant="danger" @click="confirmClear">我已备份，确认清空</BaseButton>
      </template>
    </BaseModal>
  </div>
</template>

<style scoped>
.data-settings__title {
  font-size: var(--font-md);
  margin: var(--space-6) 0 var(--space-3);
}
.data-settings__title:first-child {
  margin-top: 0;
}
.data-settings__title--danger {
  color: var(--danger);
}

.notice {
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-md);
  font-size: var(--font-sm);
  font-weight: 600;
  margin-bottom: var(--space-4);
}
.notice--success {
  background: var(--success-soft);
  color: var(--success);
}
.notice--error {
  background: var(--danger-soft);
  color: var(--danger);
}

.overview-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-3);
}
.overview-item {
  padding: var(--space-4);
  border-radius: var(--radius-md);
  background: var(--bg-subtle);
  text-align: center;
}
.overview-item__value {
  font-size: var(--font-lg);
  font-weight: 800;
  color: var(--accent);
}
.overview-item__label {
  margin-top: 2px;
  font-size: var(--font-xs);
  color: var(--text-muted);
}

.action-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  padding: var(--space-4) 0;
  border-bottom: 1px solid var(--border);
}
.action-row:last-child {
  border-bottom: none;
}
.action-row--danger .action-row__title {
  color: var(--danger);
}
.action-row__title {
  font-size: var(--font-sm);
  font-weight: 600;
}
.action-row__desc {
  margin-top: 2px;
  font-size: var(--font-xs);
  color: var(--text-muted);
  max-width: 460px;
}

.hidden-file {
  display: none;
}

@media (max-width: 640px) {
  .overview-grid {
    grid-template-columns: 1fr;
  }
  .action-row {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
