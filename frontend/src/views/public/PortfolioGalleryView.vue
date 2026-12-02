<script setup lang="ts">
import { onMounted, ref, computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { apiRequest } from '@/services/apiClient';
import { useToastStore } from '@/stores/toast';
import type { PublicProfile, PortfolioItem } from '@/types/api';
import CreatorHeader from '@/components/public/CreatorHeader.vue';
import CategoryFilterBar from '@/components/public/CategoryFilterBar.vue';
import PortfolioCard from '@/components/public/PortfolioCard.vue';
import ContactForm from '@/components/public/ContactForm.vue';

const route = useRoute();
const router = useRouter();
const toastStore = useToastStore();

const username = computed(() => String(route.params.username));
const category = ref<string | null>(null);
const tag = ref<string | null>(null);
const query = ref('');

const profile = ref<PublicProfile | null>(null);
const items = ref<PortfolioItem[]>([]);
const filters = ref<{ categories: string[]; tags: string[] }>({ categories: [], tags: [] });
const loading = ref(true);
const errorMsg = ref<string | null>(null);

function syncQuery() {
  const qs = new URLSearchParams();
  if (category.value) qs.set('category', category.value);
  if (tag.value) qs.set('tag', tag.value);
  if (query.value.trim()) qs.set('q', query.value.trim());
  router.replace({ query: Object.fromEntries(qs) }).catch(() => {});
}

async function loadGallery() {
  loading.value = true;
  errorMsg.value = null;
  try {
    const qs = new URLSearchParams();
    if (category.value) qs.set('category', category.value);
    if (tag.value) qs.set('tag', tag.value);
    if (query.value.trim()) qs.set('q', query.value.trim());
    const res = await apiRequest<{
      profile: PublicProfile;
      items: PortfolioItem[];
      filters: { categories: string[]; tags: string[] };
    }>(`/public/creators/${username.value}?${qs.toString()}`);
    profile.value = res.profile;
    items.value = res.items;
    filters.value = res.filters;

    // Track profil dilihat (analitik publik, tanpa mempengaruhi UI saat gagal)
    try {
      await apiRequest<{ recorded: boolean }>('/public/analytics/track', {
        method: 'POST',
        body: JSON.stringify({
          username: username.value,
          event_type: 'profile_view',
        }),
      });
    } catch {
      // biarkan diam
    }
  } catch (err) {
    errorMsg.value = err instanceof Error ? err.message : 'Gagal memuat portfolio kreator.';
    toastStore.show(errorMsg.value ?? 'Gagal memuat portfolio.', 'error');
  } finally {
    loading.value = false;
  }
}

const hasPublished = computed(() => items.value.length > 0);

function onFilterChange(f: { category: string | null; tag: string | null }) {
  category.value = f.category ?? null;
  tag.value = f.tag ?? null;
}

watch(
  [category, tag, query],
  () => {
    syncQuery();
    loadGallery();
  },
  { deep: false },
);

onMounted(() => {
  category.value = (route.query.category as string) || null;
  tag.value = (route.query.tag as string) || null;
  query.value = (route.query.q as string) || '';
  loadGallery();
});
</script>

<template>
  <div class="public-page">
    <CreatorHeader v-if="profile" :profile="profile" />

    <main class="container">
      <div v-if="loading" class="state-box">
        <div class="skeleton-row" v-for="n in 3" :key="n"></div>
      </div>

      <div v-else-if="errorMsg" class="state-box">
        <p class="err-msg">{{ errorMsg }}</p>
        <button class="btn btn-secondary btn-sm" @click="loadGallery">Coba Lagi</button>
      </div>

      <div v-else-if="profile && !hasPublished" class="state-box empty-state">
        <p class="empty-msg">{{ profile.display_name }} belum mempublikasikan karya apapun.</p>
        <ContactForm :username="username" />
      </div>

      <div v-else-if="profile" class="gallery-wrap">
        <CategoryFilterBar
          :categories="filters.categories"
          :tags="filters.tags"
          :active-category="category"
          :active-tag="tag"
          @update:filter="onFilterChange"
        />

        <div class="gallery-grid">
          <PortfolioCard
            v-for="item in items"
            :key="item.id"
            :item="item"
            :username="username"
          />
        </div>

        <ContactForm :username="username" />
      </div>
    </main>
  </div>
</template>

<style scoped>
.public-page {
  min-height: 100vh;
  background-color: var(--bg-canvas);
  color: var(--text-primary);
}
.container {
  max-width: 1160px;
  margin: 0 auto;
  padding: var(--space-6) var(--space-4) var(--space-16);
}
.state-box {
  padding: 36px 16px;
  text-align: center;
  color: var(--text-secondary);
}
.err-msg {
  color: var(--danger);
  margin: 0 0 12px;
}
.empty-msg {
  margin: 0 0 12px;
}
.skeleton-row {
  height: 44px;
  border-radius: var(--radius-md);
  background: var(--bg-surface-subtle);
  margin-bottom: 10px;
}
.gallery-wrap {
  display: flex;
  flex-direction: column;
  gap: 24px;
}
.gallery-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: var(--space-6);
}
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 9px 16px;
  border-radius: var(--radius-md);
  font-family: inherit;
  font-size: 14px;
  font-weight: 600;
  border: 1px solid transparent;
  cursor: pointer;
  background-color: var(--bg-surface);
  color: var(--text-primary);
  border-color: var(--border-strong);
}
.btn-sm {
  padding: 6px 11px;
  font-size: 13px;
  border-radius: var(--radius-sm);
}
@media (hover: hover) {
  .btn:hover:not(:disabled) {
    background-color: var(--bg-surface-subtle);
  }
}
</style>
