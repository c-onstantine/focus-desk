<script setup>
import { computed } from 'vue'

/**
 * StatCard —— 无业务的 KPI 指标卡（纯展示）
 *
 * 用法：
 *   <StatCard :value="25" unit="分钟" label="今日专注" tone="accent" :icon="ICON_CLOCK" />
 *
 * 设计约定：
 * - 根节点不使用全局 .card 类：全局 `.card + .card { margin-top }` 会误伤
 *   grid 容器内相邻的指标卡（第二张起被加 margin-top，导致顶部错位、高度不一），
 *   因此指标卡自带卡片视觉，间距完全交给父级 grid/flex 的 gap。
 * - tone 只负责图标块的语义色（accent/success/warning/info/danger），
 *   数字统一用主文字色，保证可读性与跨指标的视觉一致。
 * - 数字值用大字号；字符串值（如「1小时23分」）自动缩小；unit 以小字号跟在数字后。
 * - 窄屏（≤560px）自动转为纵向居中的紧凑布局，适配手机三列指标。
 */
defineOptions({ name: 'StatCard' })

const props = defineProps({
  value: { type: [String, Number], required: true },
  label: { type: String, required: true },
  // 可选单位（如「分钟」「个」「天」）：以小字号跟在数字后，避免单位与数字同大显笨重
  unit: { type: String, default: '' },
  tone: {
    type: String,
    default: 'accent',
    validator: (v) => ['accent', 'success', 'warning', 'info', 'danger'].includes(v)
  },
  // 内联 SVG 的 path d 数组（支持多 path），与项目其他图标保持同一套线性风格
  icon: { type: Array, default: () => [] }
})

// 字符串值（如「1小时23分」）通常更长，自动用较小字号；数字值用大字号
const isTextValue = computed(() => typeof props.value === 'string')
</script>

<template>
  <div class="stat-card" :class="`stat-card--${tone}`">
    <div v-if="icon.length" class="stat-card__icon" aria-hidden="true">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path v-for="(d, i) in icon" :key="i" :d="d" />
      </svg>
    </div>

    <div class="stat-card__body">
      <div class="stat-card__value-row">
        <span
          class="stat-card__value mono"
          :class="{ 'stat-card__value--text': isTextValue }"
        >{{ value }}</span>
        <span v-if="unit" class="stat-card__unit">{{ unit }}</span>
      </div>
      <div class="stat-card__label">{{ label }}</div>
    </div>
  </div>
</template>

<style scoped>
.stat-card {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-width: 0;
  padding: clamp(14px, 1.5vw, 20px) clamp(14px, 1.4vw, 22px);
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  transition:
    transform var(--duration-base) var(--ease-out),
    box-shadow var(--duration-base) var(--ease-out),
    border-color var(--duration-base) var(--ease-out);
}

.stat-card:hover {
  transform: translateY(-2px);
  border-color: var(--border-strong);
  box-shadow: var(--shadow-md);
}

.stat-card__icon {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: var(--radius-md);
  background: var(--tone-soft, var(--accent-soft));
  color: var(--tone, var(--accent));
}

.stat-card__icon svg {
  width: 22px;
  height: 22px;
}

.stat-card__body {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.stat-card__value-row {
  display: flex;
  align-items: baseline;
  gap: 4px;
  min-width: 0;
}

.stat-card__value {
  font-size: clamp(22px, 2.1vw, 30px);
  font-weight: 800;
  line-height: 1.1;
  color: var(--text);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

/* 字符串值（如「1小时23分」）较长，用略小字号避免撑破卡片 */
.stat-card__value--text {
  font-size: clamp(17px, 1.7vw, 23px);
  letter-spacing: -0.01em;
}

.stat-card__unit {
  font-size: clamp(12px, 1.05vw, 15px);
  font-weight: 700;
  line-height: 1;
  color: var(--text-secondary);
  white-space: nowrap;
}

.stat-card__label {
  font-size: var(--font-xs);
  line-height: 1.35;
  color: var(--text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* ---------- 语义色（图标块） ---------- */
.stat-card--accent {
  --tone: var(--accent);
  --tone-soft: var(--accent-soft);
}
.stat-card--success {
  --tone: var(--success);
  --tone-soft: var(--success-soft);
}
.stat-card--warning {
  --tone: var(--warning);
  --tone-soft: var(--warning-soft);
}
.stat-card--info {
  --tone: var(--info);
  --tone-soft: var(--info-soft);
}
.stat-card--danger {
  --tone: var(--danger);
  --tone-soft: var(--danger-soft);
}

/* ---------- 窄屏：三列紧凑纵向布局 ---------- */
@media (max-width: 560px) {
  .stat-card {
    flex-direction: column;
    justify-content: center;
    gap: 8px;
    padding: 12px 6px;
    text-align: center;
  }

  .stat-card__icon {
    width: 34px;
    height: 34px;
    border-radius: 10px;
  }

  .stat-card__icon svg {
    width: 18px;
    height: 18px;
  }

  .stat-card__body {
    align-items: center;
    gap: 2px;
  }

  .stat-card__value-row {
    justify-content: center;
    gap: 3px;
  }

  .stat-card__value {
    font-size: 20px;
    white-space: normal;
  }

  .stat-card__value--text {
    font-size: 15px;
  }

  .stat-card__unit {
    font-size: 11px;
  }

  .stat-card__label {
    font-size: 10.5px;
    line-height: 1.3;
    white-space: normal;
    overflow: visible;
    text-overflow: clip;
  }
}
</style>
