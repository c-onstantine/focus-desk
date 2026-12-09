<script setup>
/**
 * OnboardingView —— 首次引导页（全屏，meta.blank 不套应用布局）
 *
 * 路由守卫检查 settings.onboarded：未完成时任何页面都会被重定向到这里；
 * 点击「开始使用」调用 completeOnboarding() 写入持久化状态，再 replace 到首页。
 */
defineOptions({ name: 'Onboarding' })

import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useSettingsStore } from '@/stores/settings'
import BaseButton from '@/components/base/BaseButton.vue'

const router = useRouter()
const settingsStore = useSettingsStore()

const step = ref(0)

const steps = [
  {
    title: '欢迎使用 FocusDesk',
    desc: '一个纯前端、本地优先的个人效率工作台，把番茄钟、任务管理与专注统计合并到一起。',
    icon: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3.5 2'
  },
  {
    title: '三件事，形成专注闭环',
    desc: '用番茄钟计时，把任务关联到每一轮专注，所有记录自动聚合成统计。',
    icon: 'M9 6h11M9 12h11M9 18h11M4.5 6l1 1 2-2.2M4.5 12l1 1 2-2.2M4.5 18l1 1 2-2.2'
  },
  {
    title: '数据只保存在你的浏览器',
    desc: '没有后端、没有账号。任务与记录存储在 localStorage，可在「设置 → 数据」中导出备份。',
    icon: 'M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6l7-3z'
  }
]

function next() {
  if (step.value < steps.length - 1) {
    step.value += 1
  } else {
    finish()
  }
}

function prev() {
  step.value = Math.max(0, step.value - 1)
}

function finish() {
  settingsStore.completeOnboarding()
  router.replace('/')
}
</script>

<template>
  <div class="onboarding">
    <div class="onboarding__card">
      <div class="onboarding__dots" aria-hidden="true">
        <span
          v-for="(_, index) in steps"
          :key="index"
          class="dot"
          :class="{ 'dot--active': index === step, 'dot--done': index < step }"
        ></span>
      </div>

      <div class="onboarding__icon">
        <svg width="44" height="44" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            :d="steps[step].icon"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </div>

      <h1 class="onboarding__title">{{ steps[step].title }}</h1>
      <p class="onboarding__desc">{{ steps[step].desc }}</p>

      <ul v-if="step === 1" class="onboarding__features">
        <li>🍅 时间戳校准的番茄钟，切后台也不漂移</li>
        <li>✅ 任务筛选、拖拽排序、标签与截止日期</li>
        <li>📊 近 7 天趋势与标签分布图表</li>
      </ul>

      <div class="onboarding__actions">
        <BaseButton v-if="step > 0" variant="ghost" @click="prev">上一步</BaseButton>
        <BaseButton variant="primary" size="lg" @click="next">
          {{ step === steps.length - 1 ? '开始使用' : '下一步' }}
        </BaseButton>
      </div>

      <button type="button" class="onboarding__skip" @click="finish">跳过引导</button>
    </div>
  </div>
</template>

<style scoped>
.onboarding {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-5);
  background:
    radial-gradient(1200px 600px at 80% -10%, color-mix(in srgb, var(--accent) 18%, transparent), transparent),
    var(--bg);
}

.onboarding__card {
  width: 100%;
  max-width: 520px;
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  padding: var(--space-7) var(--space-6) var(--space-6);
  text-align: center;
  animation: card-in 0.4s var(--ease-out);
}

@keyframes card-in {
  from {
    opacity: 0;
    transform: translateY(16px) scale(0.98);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.onboarding__dots {
  display: flex;
  justify-content: center;
  gap: 8px;
  margin-bottom: var(--space-5);
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--border-strong);
  transition: all var(--duration-base) var(--ease-out);
}
.dot--active {
  width: 24px;
  border-radius: var(--radius-pill);
  background: var(--accent);
}
.dot--done {
  background: var(--accent);
  opacity: 0.5;
}

.onboarding__icon {
  width: 84px;
  height: 84px;
  margin: 0 auto var(--space-5);
  border-radius: var(--radius-lg);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--accent);
  background: var(--accent-soft);
}

.onboarding__title {
  font-size: var(--font-xl);
  margin-bottom: var(--space-3);
}

.onboarding__desc {
  color: var(--text-secondary);
  line-height: 1.8;
}

.onboarding__features {
  margin: var(--space-5) 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  text-align: left;
}
.onboarding__features li {
  padding: var(--space-3) var(--space-4);
  background: var(--bg-subtle);
  border-radius: var(--radius-md);
  font-size: var(--font-sm);
  color: var(--text-secondary);
}

.onboarding__actions {
  display: flex;
  justify-content: center;
  gap: var(--space-3);
  margin-top: var(--space-6);
}

.onboarding__skip {
  margin-top: var(--space-4);
  font-size: var(--font-xs);
  color: var(--text-muted);
  text-decoration: underline;
  text-underline-offset: 3px;
}
.onboarding__skip:hover {
  color: var(--accent);
}
</style>
