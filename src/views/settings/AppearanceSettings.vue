<script setup>
/**
 * AppearanceSettings —— 外观设置
 * 主题（亮 / 暗 / 跟随系统）与强调色。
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

const accents = [
  { value: 'violet', label: '紫罗兰', color: '#6c5ce7' },
  { value: 'blue', label: '静谧蓝', color: '#2f7cf6' },
  { value: 'teal', label: '青松绿', color: '#0ea5a4' },
  { value: 'rose', label: '玫瑰粉', color: '#e0527a' },
  { value: 'amber', label: '琥珀橙', color: '#e0912f' }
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
    <div class="accent-row">
      <button
        v-for="accent in accents"
        :key="accent.value"
        type="button"
        class="accent-swatch"
        :class="{ 'accent-swatch--active': settings.accent === accent.value }"
        :style="{ '--swatch': accent.color }"
        :aria-label="accent.label"
        :title="accent.label"
        @click="settingsStore.update({ accent: accent.value })"
      >
        <svg v-if="settings.accent === accent.value" width="14" height="14" viewBox="0 0 16 16" fill="none">
          <path d="M3 8.5l3.2 3.2L13 4.5" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
    </div>
    <p class="accent-hint">当前：{{ accents.find((a) => a.value === settings.accent)?.label }}</p>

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
  color: #fff;
}

.accent-row {
  display: flex;
  gap: var(--space-3);
  flex-wrap: wrap;
}

.accent-swatch {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--swatch);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 3px solid transparent;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  transition:
    transform var(--duration-fast),
    border-color var(--duration-fast);
}
.accent-swatch:hover {
  transform: scale(1.1);
}
.accent-swatch--active {
  border-color: var(--bg-elevated);
  outline: 2px solid var(--swatch);
  outline-offset: 2px;
}

.accent-hint {
  margin-top: var(--space-3);
  font-size: var(--font-xs);
  color: var(--text-muted);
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
}
</style>
