<script setup lang="ts">
interface Props {
  categories: string[];
  tags: string[];
  activeCategory: string | null;
  activeTag: string | null;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  'update:filter': [filter: { category: string | null; tag: string | null }];
}>();

function setCategory(next: string | null) {
  emit('update:filter', { category: next, tag: props.activeTag });
}

function setTag(next: string | null) {
  emit('update:filter', { category: props.activeCategory, tag: next });
}
</script>

<template>
  <div class="filter-bar" role="group" aria-label="Filter karya">
    <div class="pill-group">
      <button
        type="button"
        class="pill"
        :class="{ active: props.activeCategory === null && props.activeTag === null }"
        @click="setCategory(null)"
      >
        Semua
      </button>
      <button
        v-for="c in props.categories"
        :key="c"
        type="button"
        class="pill"
        :class="{ active: props.activeCategory === c }"
        @click="setCategory(c)"
      >
        {{ c }}
      </button>
    </div>

    <div v-if="props.tags.length" class="pill-group">
      <span class="pill-label">Tag:</span>
      <button
        type="button"
        class="pill"
        :class="{ active: props.activeTag === null }"
        @click="setTag(null)"
      >
        Semua
      </button>
      <button
        v-for="t in props.tags"
        :key="t"
        type="button"
        class="pill"
        :class="{ active: props.activeTag === t }"
        @click="setTag(t)"
      >
        {{ t }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.filter-bar {
  display: flex;
  gap: var(--space-4);
  flex-wrap: wrap;
  margin-bottom: var(--space-6);
}
.pill-group {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  align-items: center;
}
.pill-label {
  font-size: 13px;
  color: var(--text-secondary);
  font-weight: 600;
}
.pill {
  border: 1px solid var(--border-default);
  background: var(--bg-surface-subtle);
  color: var(--text-secondary);
  padding: 5px 12px;
  border-radius: var(--radius-full);
  font-size: 13px;
  cursor: pointer;
}
.pill.active {
  background: var(--primary-subtle);
  color: var(--primary);
  border-color: var(--primary);
  font-weight: 600;
}
</style>
