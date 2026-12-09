<script setup>
/**
 * App.vue —— 根组件，只做「布局组装」
 *
 * 1. 调用 useTheme 并通过 provide 注入，子组件用 inject 取主题 API；
 * 2. 根据路由 meta.blank 决定使用全屏布局（引导页）还是应用骨架 AppLayout；
 * 3. <router-view v-slot> 拿到当前页面组件，外层包
 *    <Transition>（路由切换动画）+ <keep-alive>（按 meta.keepAlive 缓存）。
 *
 * 注意：keep-alive 的 include 按「组件 name」匹配，
 * 因此每个需要缓存的页面都用 defineOptions({ name: '路由 name' }) 声明。
 */
import { computed, provide } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppLayout from '@/components/layout/AppLayout.vue'
import AppHeader from '@/components/layout/AppHeader.vue'
import { useTheme, THEME_INJECTION_KEY } from '@/composables/useTheme'

const themeApi = useTheme()
provide(THEME_INJECTION_KEY, themeApi)

const route = useRoute()
const router = useRouter()

// 从路由表 meta.keepAlive 收集需要缓存的组件 name
const cachedNames = router
  .getRoutes()
  .filter((item) => item.meta?.keepAlive && item.name)
  .map((item) => item.name)

// 引导页等全屏页面不套应用骨架
const isBlank = computed(() => Boolean(route.meta?.blank))
</script>

<template>
  <!-- 全屏布局（如首次引导） -->
  <router-view v-if="isBlank" v-slot="{ Component }">
    <Transition name="page" mode="out-in">
      <component :is="Component" />
    </Transition>
  </router-view>

  <!-- 应用主布局 -->
  <AppLayout v-else>
    <template #header>
      <AppHeader />
    </template>

    <router-view v-slot="{ Component }">
      <Transition name="page" mode="out-in">
        <keep-alive :include="cachedNames">
          <component :is="Component" />
        </keep-alive>
      </Transition>
    </router-view>
  </AppLayout>
</template>
