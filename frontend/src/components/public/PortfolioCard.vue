<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import type { PortfolioItem } from '@/types/api';

interface Props {
  item: PortfolioItem;
  username: string;
}

const props = defineProps<Props>();

const primaryMedia = computed(() => {
  return props.item.media.find((m) => m.is_primary) ?? props.item.media?.[0] ?? null;
});

const itemUrl = computed(() => `/${props.username}/${props.item.slug}`);
</script>

<template>
  <article class="portfolio-card">
    <div class="card-media">
      <RouterLink :to="itemUrl">
        <img
          v-if="primaryMedia && primaryMedia.media_type === 'image'"
          :src="primaryMedia.url"
          :alt="props.item.title"
          class="card-img"
          width="400"
          height="250"
          loading="lazy"
        />
        <div v-else-if="primaryMedia" class="card-media-placeholder">Video</div>
        <div v-else class="card-media-placeholder">Tanpa Media</div>
      </RouterLink>
    </div>
    <div class="card-body">
      <RouterLink :to="itemUrl" class="card-title">{{ props.item.title }}</RouterLink>
      <div class="card-meta">
        <span class="badge badge-neutral">{{ props.item.category }}</span>
        <time class="card-time">{{ new Date(props.item.created_at).toLocaleDateString('id-ID', { month: 'short', day: 'numeric' }) }}</time>
      </div>
      <p v-if="props.item.summary" class="card-summary">{{ props.item.summary }}</p>
    </div>
  </article>
</template>

<style scoped>
.portfolio-card {
  display: flex;
  flex-direction: column;
  background: var(--bg-surface);
  border: 1px solid var(--border-default);
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-sm);
  transition: transform 150ms ease, box-shadow 150ms ease;
  height: 100%;
  content-visibility: auto;
}
@media (hover: hover) {
  .portfolio-card:hover {
    transform: translateY(-4px);
    box-shadow: var(--shadow-md);
  }
}
.card-media {
  position: relative;
  width: 100%;
  height: 0;
  padding-top: 56.25%; /* 16:9 */
  background: var(--bg-surface-subtle);
  overflow: hidden;
}
.card-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.card-media-placeholder {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: var(--text-muted);
  background: var(--bg-surface-subtle);
}
.card-body {
  padding: var(--space-4);
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1;
}
.card-title {
  font-family: var(--font-display);
  font-size: 1.0625rem;
  font-weight: 700;
  color: var(--text-primary);
  text-decoration: none;
  line-height: 1.3;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
@media (hover: hover) {
  .card-title:hover {
    color: var(--primary);
  }
}
.card-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.card-time {
  font-size: 12px;
  color: var(--text-muted);
  margin-left: auto;
}
.card-summary {
  margin: 0;
  font-size: 13px;
  color: var(--text-secondary);
  line-height: 1.5;
  overflow-wrap: anywhere;
}
.badge {
  display: inline-flex;
  align-items: center;
  padding: 3px 10px;
  border-radius: var(--radius-full);
  font-size: 12px;
  font-weight: 600;
}
.badge-neutral {
  background-color: var(--bg-surface-subtle);
  color: var(--text-secondary);
}
</style>
