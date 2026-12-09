<script setup>
/**
 * TaskFilter —— 任务列表筛选工具栏
 *
 * 受控组件：筛选状态保存在 tasks store（filter），本组件只负责把用户操作
 * 通过 change 事件以 patch 形式抛给父组件，由父组件调用 store.setFilter。
 * 这样筛选逻辑（过滤 + 排序）全部集中在 store getter，组件不含业务逻辑。
 *
 * 搜索框演示 v-debounce 自定义指令：
 * - 输入时 v-model 立即更新本地 keywordInput，保证输入流畅；
 * - v-debounce:input 把「写入 store」延迟 300ms，避免千条数据下每次击键都全量过滤；
 * - 指令绑定的是稳定的函数引用 onKeywordInput，避免每次渲染重建防抖函数。
 */
import { computed, ref, watch } from 'vue'

defineOptions({ name: 'TaskFilter' })

const props = defineProps({
  modelValue: { type: Object, required: true },
  sortBy: { type: String, default: 'createdAt' }
})

const emit = defineEmits(['change', 'update:sortBy'])

// 搜索词的本地输入值：立即回显，防抖后再同步到 store
const keywordInput = ref(props.modelValue.keyword || '')

function onKeywordInput(event) {
  emit('change', { keyword: event.target.value })
}

// 外部清空筛选时，把本地输入框也同步清空
watch(
  () => props.modelValue.keyword,
  (value) => {
    if (value !== keywordInput.value) keywordInput.value = value
  }
)

const status = computed({
  get: () => props.modelValue.status,
  set: (value) => emit('change', { status: value })
})

const priority = computed({
  get: () => props.modelValue.priority,
  set: (value) => emit('change', { priority: value })
})

const sortBy = computed({
  get: () => props.sortBy,
  set: (value) => emit('update:sortBy', value)
})
</script>

<template>
  <div class="filter-bar">
    <div class="filter-bar__search">
      <svg class="filter-bar__search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="1.8" />
        <path d="M20 20l-3.5-3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
      </svg>
      <input
        v-model="keywordInput"
        v-debounce:input="onKeywordInput"
        type="search"
        class="filter-bar__input"
        placeholder="搜索标题、备注或标签…（输入防抖 300ms）"
        aria-label="搜索任务"
      />
    </div>

    <select v-model="status" class="filter-bar__select" aria-label="按状态筛选">
      <option value="all">全部状态</option>
      <option value="todo">待办</option>
      <option value="doing">进行中</option>
      <option value="done">已完成</option>
    </select>

    <select v-model="priority" class="filter-bar__select" aria-label="按优先级筛选">
      <option value="all">全部优先级</option>
      <option value="high">高优先级</option>
      <option value="normal">普通</option>
      <option value="low">低优先级</option>
    </select>

    <select v-model="sortBy" class="filter-bar__select" aria-label="排序方式">
      <option value="createdAt">按创建时间</option>
      <option value="priority">按优先级</option>
      <option value="dueDate">按截止日期</option>
    </select>
  </div>
</template>

<style scoped>
.filter-bar {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  flex-wrap: wrap;
}

.filter-bar__search {
  position: relative;
  flex: 1;
  min-width: 200px;
}

.filter-bar__search-icon {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-muted);
  pointer-events: none;
}

.filter-bar__input {
  width: 100%;
  height: 40px;
  padding: 0 12px 0 38px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-md);
  background: var(--bg-elevated);
  color: var(--text);
  font-size: var(--font-sm);
  transition:
    border-color var(--duration-fast),
    box-shadow var(--duration-fast);
}

.filter-bar__input:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-soft);
}

.filter-bar__select {
  height: 40px;
  padding: 0 32px 0 12px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-md);
  background: var(--bg-elevated);
  color: var(--text);
  font-size: var(--font-sm);
  cursor: pointer;
  transition: border-color var(--duration-fast);
}

.filter-bar__select:focus {
  outline: none;
  border-color: var(--accent);
}

@media (max-width: 640px) {
  .filter-bar__search {
    flex-basis: 100%;
  }
  .filter-bar__select {
    flex: 1;
  }
}
</style>
