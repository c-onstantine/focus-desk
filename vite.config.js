import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      // 用 @ 指向 src，避免深层相对路径（如 ../../../utils/date）
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  // 构建产物按路由/依赖分包，方便观察懒加载 chunk 与 vendor 拆分
  build: {
    target: 'es2020',
    sourcemap: false,
    rollupOptions: {
      output: {
        // 函数形式：只把实际被打包进来的模块归入对应 chunk，保留 tree-shaking
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          if (id.includes('echarts') || id.includes('zrender')) return 'echarts'
          if (
            id.includes('/vue/') ||
            id.includes('vue-router') ||
            id.includes('pinia') ||
            id.includes('@vue')
          ) {
            return 'vue-vendor'
          }
        }
      }
    }
  },
  server: {
    port: 5173,
    open: false,
    host: '127.0.0.1'
  }
})
