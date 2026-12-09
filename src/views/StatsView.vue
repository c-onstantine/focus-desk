<script setup>
/**
 * StatsView —— 专注统计（ECharts 按需引入）
 *
 * 知识点：
 * - ECharts 不整包引入，只注册用到的图表 / 组件 / 渲染器，减小 chunk；
 * - 图表实例在 onMounted 初始化，数据变化时 setOption 更新；
 * - 监听窗口尺寸与主题变化，调用 resize / 重绘；
 * - onUnmounted 必须 dispose，避免内存泄漏。
 *
 * 所有数字都来自 stats store 的 getter 派生，本页不做聚合计算。
 */
defineOptions({ name: 'Stats' })

import { computed, inject, onMounted, onUnmounted, ref, watch, nextTick } from 'vue'
import * as echarts from 'echarts/core'
import { BarChart, PieChart } from 'echarts/charts'
import {
  GridComponent,
  TooltipComponent,
  LegendComponent
} from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { useStatsStore } from '@/stores/stats'
import { useSettingsStore } from '@/stores/settings'
import { THEME_INJECTION_KEY } from '@/composables/useTheme'
import { shortLabel, formatDuration } from '@/utils/date'
import BaseEmpty from '@/components/base/BaseEmpty.vue'
import BaseButton from '@/components/base/BaseButton.vue'

echarts.use([BarChart, PieChart, GridComponent, TooltipComponent, LegendComponent, CanvasRenderer])

const statsStore = useStatsStore()
const settingsStore = useSettingsStore()
const themeApi = inject(THEME_INJECTION_KEY)

const barRef = ref(null)
const pieRef = ref(null)
let barChart = null
let pieChart = null

const totalMinutes = computed(() =>
  Math.round(
    statsStore.sessions
      .filter((s) => s.phase === 'focus')
      .reduce((sum, s) => sum + s.duration, 0) / 60
  )
)

const cards = computed(() => [
  { label: '今日专注', value: `${statsStore.todayMinutes} 分钟` },
  { label: '今日番茄', value: `${statsStore.todayCount} 个` },
  { label: '连续专注', value: `${statsStore.streakDays} 天` },
  { label: '累计专注', value: formatDuration(totalMinutes.value * 60) }
])

function axisColor() {
  return themeApi?.resolvedTheme.value === 'dark' ? '#a6acc2' : '#5b6275'
}

// ECharts 运行在 Canvas 中，不认识 CSS 变量，需要读取计算后的真实颜色值
function cssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}

function renderBar() {
  if (!barChart) return
  const data = statsStore.last7Days
  barChart.setOption({
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params) => {
        const item = params[0]
        const row = data[item.dataIndex]
        return `${row.date}<br/>专注 ${row.minutes} 分钟 · ${row.count} 个番茄`
      }
    },
    grid: { left: 40, right: 16, top: 24, bottom: 28 },
    xAxis: {
      type: 'category',
      data: data.map((d) => shortLabel(d.date)),
      axisLine: { lineStyle: { color: axisColor() } },
      axisTick: { show: false },
      axisLabel: { color: axisColor() }
    },
    yAxis: {
      type: 'value',
      name: '分钟',
      nameTextStyle: { color: axisColor() },
      splitLine: { lineStyle: { color: 'rgba(128,128,128,0.18)' } },
      axisLabel: { color: axisColor() }
    },
    series: [
      {
        name: '专注分钟',
        type: 'bar',
        data: data.map((d) => d.minutes),
        barWidth: '46%',
        itemStyle: {
          borderRadius: [8, 8, 0, 0],
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: cssVar('--accent') || '#4f46e5' },
            { offset: 1, color: cssVar('--accent-strong') || '#4338ca' }
          ])
        }
      }
    ]
  })
}

function renderPie() {
  if (!pieChart) return
  const data = statsStore.tagMinutes
  pieChart.setOption({
    tooltip: {
      trigger: 'item',
      formatter: (p) => `${p.name}<br/>${p.value} 分钟（${p.percent}%）`
    },
    legend: {
      bottom: 0,
      textStyle: { color: axisColor() },
      type: 'scroll'
    },
    series: [
      {
        name: '标签分布',
        type: 'pie',
        radius: ['42%', '68%'],
        center: ['50%', '44%'],
        avoidLabelOverlap: true,
        itemStyle: { borderColor: cssVar('--bg-elevated') || '#ffffff', borderWidth: 2, borderRadius: 6 },
        label: { color: axisColor(), formatter: '{b}\n{c}分' },
        data: data.map((d) => ({ name: d.name, value: d.minutes }))
      }
    ]
  })
}

function handleResize() {
  barChart?.resize()
  pieChart?.resize()
}

onMounted(async () => {
  await nextTick()
  if (barRef.value) barChart = echarts.init(barRef.value)
  if (pieRef.value) pieChart = echarts.init(pieRef.value)
  renderBar()
  renderPie()
  window.addEventListener('resize', handleResize)
})

// 数据变化（新增 session）后刷新图表
watch(
  () => statsStore.last7Days,
  () => renderBar(),
  { deep: true }
)
watch(
  () => statsStore.tagMinutes,
  () => renderPie(),
  { deep: true }
)
// 亮/暗主题或强调色切换后重绘，让坐标轴 / 标签 / 柱状渐变跟随新变量
watch(
  [() => themeApi?.resolvedTheme.value, () => settingsStore.settings.accent],
  () => {
    renderBar()
    renderPie()
  }
)

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  barChart?.dispose()
  pieChart?.dispose()
  barChart = null
  pieChart = null
})
</script>

<template>
  <div class="page stats-page">
    <div class="page__header">
      <div>
        <h1 class="page__title">专注统计</h1>
        <p class="page__subtitle">所有数字由原始专注记录实时聚合，不存储任何统计结果</p>
      </div>
    </div>

    <div class="stat-cards">
      <div v-for="card in cards" :key="card.label" class="card stat-card">
        <div class="stat-card__value mono">{{ card.value }}</div>
        <div class="stat-card__label">{{ card.label }}</div>
      </div>
    </div>

    <div v-if="statsStore.sessions.length === 0" class="card">
      <BaseEmpty
        title="还没有专注记录"
        description="回到今日页完成一个番茄钟，统计图表会自动生成"
      >
        <RouterLink to="/">
          <BaseButton variant="primary" size="sm">去专注</BaseButton>
        </RouterLink>
      </BaseEmpty>
    </div>

    <div v-else class="charts-grid">
      <section class="card chart-card">
        <h2 class="card__title">最近 7 天专注时长</h2>
        <div ref="barRef" class="chart chart--bar"></div>
      </section>

      <section class="card chart-card">
        <h2 class="card__title">标签专注分布</h2>
        <div v-if="statsStore.tagMinutes.length === 0" class="chart-empty">
          记录尚未关联带标签的任务
        </div>
        <div v-else ref="pieRef" class="chart chart--pie"></div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.stat-cards {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: clamp(8px, 1.4vw, 16px);
  margin-bottom: var(--space-4);
}

.stat-card {
  text-align: center;
  padding: clamp(12px, 1.8vw, 22px) var(--space-3);
}

.stat-card__value {
  font-size: clamp(18px, 2.2vw, 22px);
  font-weight: 800;
  color: var(--accent);
  font-variant-numeric: tabular-nums;
}

.stat-card__label {
  margin-top: 4px;
  font-size: var(--font-xs);
  color: var(--text-muted);
}

.charts-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
  gap: var(--space-4);
  align-items: start;
}

.chart-card {
  min-width: 0;
}

.chart {
  width: 100%;
}

.chart--bar {
  height: clamp(260px, 36vh, 340px);
}

.chart--pie {
  height: clamp(260px, 36vh, 340px);
}

.chart-empty {
  height: clamp(260px, 36vh, 340px);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-muted);
  font-size: var(--font-sm);
}

@media (max-width: 1024px) {
  .stat-cards {
    grid-template-columns: repeat(2, 1fr);
  }
  .charts-grid {
    grid-template-columns: 1fr;
  }
}
</style>
