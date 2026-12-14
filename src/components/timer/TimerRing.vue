<script setup>
/**
 * TimerRing —— SVG 环形进度
 *
 * 原理：圆环周长 C = 2πr，用 stroke-dasharray = C 让描边总长等于周长，
 * 再用 stroke-dashoffset = C * (1 - progress) 控制「已走过的比例」。
 * 旋转 -90° 让起点从正上方开始。
 *
 * 进度变化时 CSS transition 让圆环平滑过渡（1s 心跳下也不会生硬跳变）。
 */
import { computed } from 'vue'

defineOptions({ name: 'TimerRing' })

const props = defineProps({
  progress: { type: Number, default: 0 },
  size: { type: Number, default: 280 },
  stroke: { type: Number, default: 14 }
})

const radius = computed(() => (props.size - props.stroke) / 2)
const circumference = computed(() => 2 * Math.PI * radius.value)
const clampedProgress = computed(() => Math.min(1, Math.max(0, props.progress)))
const dashOffset = computed(() => circumference.value * (1 - clampedProgress.value))
</script>

<template>
  <div class="ring">
    <svg :viewBox="`0 0 ${size} ${size}`" aria-hidden="true">
      <circle
        class="ring__track"
        :cx="size / 2"
        :cy="size / 2"
        :r="radius"
        :stroke-width="stroke"
      />
      <circle
        class="ring__progress"
        :cx="size / 2"
        :cy="size / 2"
        :r="radius"
        :stroke-width="stroke"
        :stroke-dasharray="circumference"
        :stroke-dashoffset="dashOffset"
        :transform="`rotate(-90 ${size / 2} ${size / 2})`"
      />
    </svg>
    <div class="ring__center">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.ring {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  /* 纯 CSS 自适应：宽度跟随卡片，最大尺寸由 --ring-size 控制（默认 300px，
     父级可按视口高度流式覆盖），高度按 1:1 比例；
     内部 SVG 用 viewBox 缩放，手机 / 缩放 / 平板都不会溢出 */
  width: 100%;
  max-width: var(--ring-size, 300px);
  aspect-ratio: 1 / 1;
}

.ring > svg {
  width: 100%;
  height: 100%;
  display: block;
}

.ring__track {
  fill: none;
  stroke: var(--bg-subtle);
}

.ring__progress {
  fill: none;
  stroke: var(--accent);
  stroke-linecap: round;
  transition: stroke-dashoffset 0.9s linear;
  filter: drop-shadow(0 0 6px color-mix(in srgb, var(--accent) 45%, transparent));
}

.ring__center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
}
</style>
