<script setup>
/**
 * TasksView —— 任务管理页
 *
 * 集中演示：
 * - 列表渲染 v-for + :key；
 * - TransitionGroup 列表增删动画（name="list"）；
 * - 原生 HTML5 Drag & Drop 排序（dragstart/dragover/drop/dragend）；
 * - 筛选 / 排序全部走 store getter，组件只做组装；
 * - 数据量 > 300 时切换到 useVirtualList 虚拟滚动（第 5 轮性能优化）；
 * - 编辑 / 删除用 BaseModal（Teleport）承载。
 */
defineOptions({ name: 'Tasks' })

import { computed, ref, watch } from 'vue'
import { useTaskStore } from '@/stores/tasks'
import { useVirtualList } from '@/composables/useVirtualList'
import TaskItem from '@/components/task/TaskItem.vue'
import TaskForm from '@/components/task/TaskForm.vue'
import TaskFilter from '@/components/task/TaskFilter.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseEmpty from '@/components/base/BaseEmpty.vue'
import BaseModal from '@/components/base/BaseModal.vue'

const VIRTUAL_THRESHOLD = 300

const tasksStore = useTaskStore()

// ---------------- 新建 ----------------
const showAdd = ref(false)
function onAddSubmit(payload) {
  tasksStore.add(payload)
  showAdd.value = false
}

// ---------------- 编辑 ----------------
const editOpen = ref(false)
const editingTask = ref(null)
function openEdit(task) {
  editingTask.value = task
  editOpen.value = true
}
function onEditSubmit(payload) {
  tasksStore.update(editingTask.value.id, payload)
  editOpen.value = false
}

// ---------------- 删除确认 ----------------
const deleteOpen = ref(false)
const deleteTarget = ref(null)
function askRemove(task) {
  deleteTarget.value = task
  deleteOpen.value = true
}
function confirmRemove() {
  if (deleteTarget.value) tasksStore.remove(deleteTarget.value.id)
  deleteOpen.value = false
  deleteTarget.value = null
}

// ---------------- 状态快捷筛选 ----------------
const chips = computed(() => [
  { key: 'all', label: '全部', count: tasksStore.countByStatus.all },
  { key: 'todo', label: '待办', count: tasksStore.countByStatus.todo },
  { key: 'doing', label: '进行中', count: tasksStore.countByStatus.doing },
  { key: 'done', label: '已完成', count: tasksStore.countByStatus.done }
])

// ---------------- 拖拽排序 ----------------
const dragIndex = ref(-1)
function onDragStart(index) {
  dragIndex.value = index
}
function onDrop(index) {
  if (dragIndex.value !== -1 && dragIndex.value !== index) {
    tasksStore.reorder(dragIndex.value, index)
  }
  dragIndex.value = -1
}

// ---------------- 虚拟列表 ----------------
const {
  containerRef,
  visibleItems,
  totalHeight,
  itemHeight,
  onScroll,
  setItems,
  resetScroll
} = useVirtualList({ itemHeight: 112, buffer: 6 })

const useVirtual = computed(() => tasksStore.filteredItems.length > VIRTUAL_THRESHOLD)

// 筛选结果变化时同步给虚拟列表；启用虚拟模式时重置滚动位置
watch(
  () => tasksStore.filteredItems,
  (list) => {
    if (useVirtual.value) {
      setItems(list)
      resetScroll()
    }
  },
  { immediate: true }
)

function clearFilter() {
  tasksStore.setFilter({ status: 'all', priority: 'all', keyword: '' })
}
</script>

<template>
  <div class="page tasks-page">
    <div class="page__header">
      <div>
        <h1 class="page__title">任务管理</h1>
        <p class="page__subtitle">
          共 {{ tasksStore.countByStatus.all }} 个任务 · 拖拽卡片左侧手柄可排序
        </p>
      </div>
      <BaseButton variant="primary" @click="showAdd = !showAdd">
        {{ showAdd ? '收起表单' : '+ 新建任务' }}
      </BaseButton>
    </div>

    <!-- 状态快捷筛选 -->
    <div class="status-chips" role="tablist" aria-label="按状态筛选">
      <button
        v-for="chip in chips"
        :key="chip.key"
        type="button"
        class="chip"
        :class="{ 'chip--active': tasksStore.filter.status === chip.key }"
        @click="tasksStore.setFilter({ status: chip.key })"
      >
        {{ chip.label }}
        <span class="chip__count">{{ chip.count }}</span>
      </button>
    </div>

    <!-- 新建任务表单（折叠面板） -->
    <Transition name="page">
      <section v-if="showAdd" class="card add-card">
        <h2 class="card__title">新建任务</h2>
        <TaskForm @submit="onAddSubmit" @cancel="showAdd = false" />
      </section>
    </Transition>

    <!-- 筛选 / 排序工具栏 -->
    <section class="card filter-card">
      <TaskFilter
        :model-value="tasksStore.filter"
        :sort-by="tasksStore.sortBy"
        @change="tasksStore.setFilter"
        @update:sort-by="tasksStore.setSortBy"
      />
    </section>

    <!-- 列表区域 -->
    <section class="list-section">
      <!-- 虚拟滚动模式：数据量大时只渲染可视区行 -->
      <div
        v-if="useVirtual"
        ref="containerRef"
        class="virtual-scroll"
        @scroll="onScroll"
      >
        <div class="virtual-phantom" :style="{ height: `${totalHeight}px` }">
          <!--
            v-memo：虚拟列表滚动时，绝大多数行的「数据 / 下标 / 拖拽态」都没变，
            用 v-memo 让 Vue 跳过这些行的 vnode diff 与子组件更新。
            依赖里放 row.item（store 更新时会整体替换对象，引用变化即刷新）、
            row.index（全局下标，决定偏移）、拖拽态（只让被拖的那一行重绘）。
            注意：v-memo 依赖必须覆盖该行渲染用到的所有响应式数据，漏了会出现「不更新」bug。
          -->
          <div
            v-for="row in visibleItems"
            :key="row.item.id"
            v-memo="[row.item, row.index, dragIndex === row.index]"
            class="virtual-row"
            :style="{
              transform: `translateY(${row.offsetTop}px)`,
              height: `${itemHeight}px`
            }"
          >
            <TaskItem
              :task="row.item"
              :index="row.index"
              compact
              :dragging="dragIndex === row.index"
              @dragstart="onDragStart"
              @drop="onDrop(row.index)"
              @dragend="dragIndex = -1"
              @toggle="tasksStore.toggleStatus(row.item.id)"
              @edit="openEdit(row.item)"
              @remove="askRemove(row.item)"
            />
          </div>
        </div>
      </div>

      <!-- 普通模式：TransitionGroup 负责增删 / 排序动画 -->
      <TransitionGroup v-else name="list" tag="ul" class="task-list">
        <li
          v-for="(task, index) in tasksStore.filteredItems"
          :key="task.id"
          class="task-list__item"
        >
          <TaskItem
            :task="task"
            :index="index"
            :dragging="dragIndex === index"
            @dragstart="onDragStart"
            @drop="onDrop(index)"
            @dragend="dragIndex = -1"
            @toggle="tasksStore.toggleStatus(task.id)"
            @edit="openEdit(task)"
            @remove="askRemove(task)"
          />
        </li>
      </TransitionGroup>

      <!-- 空状态：区分「完全没有任务」和「筛选无结果」 -->
      <BaseEmpty
        v-if="tasksStore.filteredItems.length === 0"
        :title="tasksStore.items.length === 0 ? '还没有任务' : '没有符合条件的任务'"
        :description="
          tasksStore.items.length === 0
            ? '点击右上角「新建任务」，或先去数据管理生成压测数据'
            : '试试调整筛选条件或清空关键词'
        "
      >
        <BaseButton v-if="tasksStore.items.length === 0" variant="primary" @click="showAdd = true">
          新建第一个任务
        </BaseButton>
        <BaseButton v-else variant="secondary" @click="clearFilter">清空筛选条件</BaseButton>
      </BaseEmpty>
    </section>

    <!-- 编辑弹窗 -->
    <BaseModal v-model:open="editOpen" title="编辑任务" width="560px">
      <TaskForm
        v-if="editingTask"
        :task="editingTask"
        autofocus
        submit-text="保存修改"
        show-cancel
        @submit="onEditSubmit"
        @cancel="editOpen = false"
      />
    </BaseModal>

    <!-- 删除确认弹窗 -->
    <BaseModal v-model:open="deleteOpen" title="删除任务" width="420px">
      <p class="text-secondary">
        确定删除「<strong>{{ deleteTarget?.title }}</strong>」吗？该任务的专注记录会保留在统计中，但任务本身不可恢复。
      </p>
      <template #footer>
        <BaseButton variant="ghost" @click="deleteOpen = false">取消</BaseButton>
        <BaseButton variant="danger" @click="confirmRemove">确认删除</BaseButton>
      </template>
    </BaseModal>
  </div>
</template>

<style scoped>
.status-chips {
  display: flex;
  gap: var(--space-2);
  flex-wrap: wrap;
  margin-bottom: var(--space-4);
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 34px;
  padding: 0 14px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--border);
  background: var(--bg-elevated);
  color: var(--text-secondary);
  font-size: var(--font-sm);
  font-weight: 600;
  transition:
    all var(--duration-fast) var(--ease-out);
}

.chip:hover {
  border-color: var(--accent);
  color: var(--accent);
}

.chip--active {
  background: var(--accent);
  border-color: var(--accent);
  color: var(--accent-contrast);
}

.chip__count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  border-radius: var(--radius-pill);
  background: var(--bg-subtle);
  font-size: var(--font-xs);
  font-weight: 700;
}

.chip--active .chip__count {
  background: rgba(255, 255, 255, 0.25);
  color: #fff;
}

.add-card {
  margin-bottom: var(--space-4);
}

.filter-card {
  margin-bottom: var(--space-4);
  padding: var(--space-4);
}

.list-section {
  min-height: 200px;
}

.task-list {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.task-list__item {
  position: relative;
}

/* 虚拟列表 */
.virtual-scroll {
  position: relative;
  height: 62vh;
  min-height: 380px;
  overflow-y: auto;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--bg-elevated);
  padding: var(--space-2);
}

.virtual-phantom {
  position: relative;
  width: 100%;
}

.virtual-row {
  position: absolute;
  left: 0;
  right: 0;
  padding: 0 2px;
}

@media (max-width: 640px) {
  .virtual-scroll {
    height: 58vh;
  }
}
</style>
