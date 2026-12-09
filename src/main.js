import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'

// 全局样式（reset + 变量 + 通用类）
import './assets/styles/main.css'

// 自定义指令全局注册（也可以在组件内局部注册，这里演示全局注册）
import { vFocus } from './directives/focus'
import { vDebounce } from './directives/debounce'

const app = createApp(App)

// 数据版本号：后续做 localStorage 数据迁移时据此判断（见 docs/03-composables.md）
if (!localStorage.getItem('focusdesk:version')) {
  localStorage.setItem('focusdesk:version', '1')
}

// 注册顺序：Pinia 必须在 router 之前，因为路由守卫里会用到 store
app.use(createPinia())
app.use(router)

app.directive('focus', vFocus)
app.directive('debounce', vDebounce)

app.mount('#app')
