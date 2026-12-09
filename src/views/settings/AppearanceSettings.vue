<script setup>
/**
 * AppearanceSettings —— 外观设置
 * 主题（亮 / 暗 / 跟随系统）与强调色（5 套精心调配的方案）。
 * 选择后写入 settings store，App.vue 中的 useTheme 会监听并同步到
 * <html data-theme data-accent>，CSS 变量随之切换，整站即时换肤。
 */
defineOptions({ name: 'SettingsAppearance' })

import { useSettingsStore } from '@/stores/settings'

const settingsStore = useSettingsStore()
const settings = settingsStore.settings

const themes = [
  {
    value: 'light',
    label: '亮色',
    desc: '清爽明亮',
    icon: 'M12 7a5 5 0 100 10 5 5 0 000-10zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4'
  },
  {
    value: 'dark',
    label: '暗色',
    desc: '护眼专注',
    icon: 'M20 14.5A8.5 8.5 0 019.5 4 8.5 8.5 0 1020 14.5z'
  },
  {
    value: 'system',
    label: '跟随系统',
    desc: '自动匹配',
    icon: 'M3 5h18v11H3zM8 20h8M12 16v4'
  }
]

// 5 套强调色：color 为亮色主色（用于色卡圆点），实际亮/暗变量见 variables.css
const accents = [
  { value: 'indigo', label: '靛蓝', desc: '专业克制 · 现代科技感', color: '#4f46e5' },
  { value: 'pine', label: '松绿', desc: '沉稳自然 · 护眼专注', color: '#0f766e' },
  { value: 'terracotta', label: '赤陶', desc: '温暖活力 · 呼应番茄', color: '#d9531e' },
  { value: 'raspberry', label: '莓红', desc: '优雅鲜明 · 富有质感', color: '#e11d48' },
  { value: 'mono', label: '墨黑', desc: '极简高级 · 黑白灰', color: '#1c1c1e' }
]
</script>

<template>
  <div class="appearance">
    <h2 class="appearance__title">主题模式</h2>
    <div class="theme-grid">
      <button
        v-for="theme in themes"
        :key="theme.value"
        type="button"
        class="theme-card"
        :class="{ 'theme-card--active': settings.theme === theme.value }"
        @click="settingsStore.update({ theme: theme.value })"
      >
        <span class="theme-card__icon">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              :d="theme.icon"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </span>
        <span class="theme-card__label">{{ theme.label }}</span>
        <span class="theme-card__desc">{{ theme.desc }}</span>
        <span v-if="settings.theme === theme.value" class="theme-card__check">
          <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
            <path d="M3 8.5l3.2 3.2L13 4.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </span>
      </button>
    </div>

    <h2 class="appearance__title appearance__title--gap">强调色</h2>
    <div class="accent-grid">
      <button
        v-for="accent in accents"
        :key="accent.value"
        type="button"
        class="accent-card"
        :class="{ 'accent-card--active': settings.accent === accent.value }"
        @click="settingsStore.update({ accent: accent.value })"
      >
        <span class="accent-card__swatch" :style="{ background: accent.color }">
          <svg
            v-if="settings.accent === accent.value"
            width="15"
            height="15"
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden="true"
          >
            <path d="M3 8.5l3.2 3.2L13 4.5" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </span>
        <span class="accent-card__name">{{ accent.label }}</span>
        <span class="accent-card__desc">{{ accent.desc }}</span>
      </button>
    </div>
    <p class="accent-hint">
      当前：{{ accents.find((a) => a.value === settings.accent)?.label }}
      <span class="accent-hint__sep">·</span>
      {{ accents.find((a) => a.value === settings.accent)?.desc }}
    </p>

    <div class="preview-box">
      <div class="preview-box__title">实时预览</div>
      <div class="preview-box__row">
        <span class="preview-tag">标签</span>
        <button type="button" class="preview-btn">主要按钮</button>
        <span class="preview-text">这是一段示例文字，用于观察主题与强调色效果。</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.appearance__title {
  font-size: var(--font-md);
  margin-bottom: var(--space-4);
}
.appearance__title--gap {
  margin-top: var(--space-6);
}

.theme-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-3);
}

.theme-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: var(--space-5) var(--space-3);
  border: 2px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--bg-elevated);
  color: var(--text-secondary);
  transition:
    border-color var(--duration-fast),
    background-color var(--duration-fast),
    transform var(--duration-fast);
}
.theme-card:hover {
  transform: translateY(-2px);
  border-color: var(--border-strong);
}
.theme-card--active {
  border-color: var(--accent);
  background: var(--accent-soft);
  color: var(--accent);
}

.theme-card__icon {
  margin-bottom: var(--space-2);
}
.theme-card__label {
  font-size: var(--font-sm);
  font-weight: 700;
  color: var(--text);
}
.theme-card--active .theme-card__label {
  color: var(--accent);
}
.theme-card__desc {
  font-size: var(--font-xs);
  color: var(--text-muted);
}

.theme-card__check {
  position: absolute;
  top: 8px;
  right: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: var(--accent);
  color: var(--accent-contrast);
}

/* 强调色色卡：自适应网格，窄屏自动换列 */
.accent-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: var(--space-3);
}

.accent-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 5px;
  text-align: left;
  padding: var(--space-4);
  border: 2px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--bg-elevated);
  transition:
    border-color var(--duration-fast),
    background-color var(--duration-fast),
    transform var(--duration-fast);
}
.accent-card:hover {
  transform: translateY(-2px);
  border-color: var(--border-strong);
}
.accent-card--active {
  border-color: var(--accent);
  background: var(--accent-soft);
}

.accent-card__swatch {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  margin-bottom: 2px;
  box-shadow: 0 4px 12px rgba(16, 20, 34, 0.22);
}

.accent-card__name {
  font-size: var(--font-sm);
  font-weight: 700;
  color: var(--text);
}
.accent-card--active .accent-card__name {
  color: var(--accent);
}
.accent-card__desc {
  font-size: var(--font-xs);
  line-height: 1.45;
  color: var(--text-muted);
}

.accent-hint {
  margin-top: var(--space-3);
  font-size: var(--font-xs);
  color: var(--text-muted);
}
.accent-hint__sep {
  margin: 0 6px;
  opacity: 0.6;
}

.preview-box {
  margin-top: var(--space-6);
  padding: var(--space-4);
  border: 1px dashed var(--border-strong);
  border-radius: var(--radius-md);
  background: var(--bg-subtle);
}
.preview-box__title {
  font-size: var(--font-xs);
  font-weight: 700;
  color: var(--text-muted);
  margin-bottom: var(--space-3);
}
.preview-box__row {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  flex-wrap: wrap;
}
.preview-tag {
  padding: 4px 10px;
  border-radius: var(--radius-pill);
  background: var(--accent-soft);
  color: var(--accent);
  font-size: var(--font-xs);
  font-weight: 700;
}
.preview-btn {
  height: 34px;
  padding: 0 16px;
  border-radius: var(--radius-md);
  background: var(--accent);
  color: var(--accent-contrast);
  font-size: var(--font-sm);
  font-weight: 600;
}
.preview-text {
  font-size: var(--font-sm);
  color: var(--text-secondary);
}

@media (max-width: 560px) {
  .theme-grid {
    grid-template-columns: 1fr;
  }
  .accent-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
