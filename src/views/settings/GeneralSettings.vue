<script setup>
/**
 * GeneralSettings —— 通用设置
 * 直接双向绑定 settings store 中的字段；store 的 usePersist 深度 watch
 * 会在每次修改后自动写入 localStorage，无需手动点「保存」。
 */
defineOptions({ name: 'SettingsGeneral' })

import { useSettingsStore } from '@/stores/settings'

const settingsStore = useSettingsStore()
const settings = settingsStore.settings

const workOptions = [15, 25, 30, 45, 50, 60]
const breakOptions = [5, 10, 15, 20, 30]
const intervalOptions = [2, 3, 4, 5]
</script>

<template>
  <div class="settings-form">
    <h2 class="settings-form__title">计时时长</h2>

    <div class="setting-row">
      <div class="setting-row__text">
        <div class="setting-row__title">专注时长</div>
        <div class="setting-row__desc">一个番茄钟的持续时间</div>
      </div>
      <select v-model.number="settings.workDuration" class="setting-select">
        <option v-for="m in workOptions" :key="m" :value="m * 60">{{ m }} 分钟</option>
      </select>
    </div>

    <div class="setting-row">
      <div class="setting-row__text">
        <div class="setting-row__title">短休息</div>
        <div class="setting-row__desc">每个专注番茄结束后的休息时长</div>
      </div>
      <select v-model.number="settings.shortBreak" class="setting-select">
        <option v-for="m in breakOptions" :key="m" :value="m * 60">{{ m }} 分钟</option>
      </select>
    </div>

    <div class="setting-row">
      <div class="setting-row__text">
        <div class="setting-row__title">长休息</div>
        <div class="setting-row__desc">完成若干个番茄后的长休息时长</div>
      </div>
      <select v-model.number="settings.longBreak" class="setting-select">
        <option v-for="m in breakOptions" :key="m" :value="m * 60">{{ m }} 分钟</option>
      </select>
    </div>

    <div class="setting-row">
      <div class="setting-row__text">
        <div class="setting-row__title">长休息间隔</div>
        <div class="setting-row__desc">每完成 N 个专注进入一次长休息</div>
      </div>
      <select v-model.number="settings.longBreakInterval" class="setting-select">
        <option v-for="n in intervalOptions" :key="n" :value="n">每 {{ n }} 个番茄</option>
      </select>
    </div>

    <h2 class="settings-form__title settings-form__title--gap">行为偏好</h2>

    <div class="setting-row">
      <div class="setting-row__text">
        <div class="setting-row__title">自动开始下一轮</div>
        <div class="setting-row__desc">专注结束自动进入休息，休息结束自动开始下一个专注</div>
      </div>
      <button
        type="button"
        role="switch"
        :aria-checked="settings.autoStartNext"
        class="switch"
        :class="{ 'switch--on': settings.autoStartNext }"
        @click="settingsStore.update({ autoStartNext: !settings.autoStartNext })"
      >
        <span class="switch__thumb"></span>
      </button>
    </div>

    <div class="setting-row">
      <div class="setting-row__text">
        <div class="setting-row__title">完成提示音</div>
        <div class="setting-row__desc">番茄结束时播放轻柔的合成提示音</div>
      </div>
      <button
        type="button"
        role="switch"
        :aria-checked="settings.soundEnabled"
        class="switch"
        :class="{ 'switch--on': settings.soundEnabled }"
        @click="settingsStore.update({ soundEnabled: !settings.soundEnabled })"
      >
        <span class="switch__thumb"></span>
      </button>
    </div>

    <p class="autosave-hint">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6l7-3z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" />
        <path d="M9 12l2 2 4-4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
      修改已自动保存到本地浏览器
    </p>
  </div>
</template>

<style scoped>
.settings-form__title {
  font-size: var(--font-md);
  margin-bottom: var(--space-3);
}
.settings-form__title--gap {
  margin-top: var(--space-6);
}

.setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  padding: var(--space-4) 0;
  border-bottom: 1px solid var(--border);
}
.setting-row:last-of-type {
  border-bottom: none;
}

.setting-row__title {
  font-size: var(--font-sm);
  font-weight: 600;
}

.setting-row__desc {
  margin-top: 2px;
  font-size: var(--font-xs);
  color: var(--text-muted);
}

.setting-select {
  flex-shrink: 0;
  height: 38px;
  padding: 0 30px 0 12px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-md);
  background: var(--bg-elevated);
  color: var(--text);
  font-size: var(--font-sm);
  cursor: pointer;
}
.setting-select:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-soft);
}

/* 开关 */
.switch {
  position: relative;
  flex-shrink: 0;
  width: 46px;
  height: 26px;
  border-radius: var(--radius-pill);
  background: var(--border-strong);
  transition: background-color var(--duration-base) var(--ease-out);
}
.switch--on {
  background: var(--accent);
}
.switch__thumb {
  position: absolute;
  top: 3px;
  left: 3px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #fff;
  box-shadow: var(--shadow-sm);
  transition: transform var(--duration-base) var(--ease-out);
}
.switch--on .switch__thumb {
  transform: translateX(20px);
}

.autosave-hint {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: var(--space-5);
  font-size: var(--font-xs);
  color: var(--success);
}
</style>
