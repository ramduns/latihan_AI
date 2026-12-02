<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseModal from '@/components/ui/BaseModal.vue';
import CmsLayout from '@/layouts/CmsLayout.vue';
import { ApiError, apiRequest } from '@/services/apiClient';
import { usePortfolioStore } from '@/stores/portfolio';
import { useToastStore } from '@/stores/toast';
import type { AnalyticsSummary, PortfolioItem } from '@/types/api';

const router = useRouter();
const portfolioStore = usePortfolioStore();
const toastStore = useToastStore();

const analytics = ref<AnalyticsSummary | null>(null);
const statusFilter = ref<'all' | 'published' | 'draft'>('all');
const searchQuery = ref('');
const deleteTarget = ref<PortfolioItem | null>(null);
const deleting = ref(false);
const draggedId = ref<string | null>(null);

async function loadAll() {
  await Promise.all([
    portfolioStore.fetchItems({ status: statusFilter.value, q: searchQuery.value.trim() || undefined }),
    apiRequest<AnalyticsSummary>('/cms/analytics?days=30')
      .then((res) => {
        analytics.value = res;
      })
      .catch(() => {}),
  ]);
}

onMounted(loadAll);

async function onFilterChange(next: 'all' | 'published' | 'draft') {
  statusFilter.value = next;
  await portfolioStore.fetchItems({ status: next, q: searchQuery.value.trim() || undefined });
}

async function handleToggleStatus(item: PortfolioItem) {
  const nextStatus = item.status === 'published' ? 'draft' : 'published';
  try {
    await portfolioStore.toggleStatus(item.id, nextStatus);
    toastStore.show(
      nextStatus === 'published' ? 'Karya berhasil dipublikasikan.' : 'Karya dikembalikan ke Draft.',
      'success',
    );
  } catch (err) {
    toastStore.show(err instanceof ApiError ? err.message : 'Gagal mengubah status.', 'error');
  }
}

async function moveItem(index: number, direction: -1 | 1) {
  const targetIdx = index + direction;
  const list = [...portfolioStore.items];
  if (targetIdx < 0 || targetIdx >= list.length) return;
  const [moved] = list.splice(index, 1);
  list.splice(targetIdx, 0, moved);
  try {
    await portfolioStore.reorderItems(list.map((i) => i.id));
    toastStore.show('Urutan karya diperbarui.', 'success');
  } catch {
    toastStore.show('Gagal menyimpan urutan karya.', 'error');
  }
}

function onDragStart(id: string) {
  draggedId.value = id;
}

async function onDrop(targetId: string) {
  if (!draggedId.value || draggedId.value === targetId) return;
  const list = [...portfolioStore.items];
  const fromIdx = list.findIndex((i) => i.id === draggedId.value);
  const toIdx = list.findIndex((i) => i.id === targetId);
  draggedId.value = null;
  if (fromIdx === -1 || toIdx === -1) return;
  const [moved] = list.splice(fromIdx, 1);
  list.splice(toIdx, 0, moved);
  try {
    await portfolioStore.reorderItems(list.map((i) => i.id));
    toastStore.show('Urutan karya diperbarui.', 'success');
  } catch {
    toastStore.show('Gagal menyimpan urutan karya.', 'error');
  }
}

async function confirmDelete() {
  if (!deleteTarget.value) return;
  deleting.value = true;
  try {
    await portfolioStore.deleteItem(deleteTarget.value.id);
    toastStore.show('Karya dan media terkait berhasil dihapus.', 'success');
    deleteTarget.value = null;
  } catch (err) {
    toastStore.show(err instanceof ApiError ? err.message : 'Gagal menghapus karya.', 'error');
  } finally {
    deleting.value = false;
  }
}
</script>

<template>
  <CmsLayout>
    <div class="dash-head">
      <h1 class="dash-title">Dashboard CMS</h1>
      <BaseButton size="sm" @click="router.push('/dashboard/items/new')">+ Tambah Karya</BaseButton>
    </div>

    <div class="metrics-grid">
      <div class="card metric-card">
        <span class="metric-label">Karya Published / Draft</span>
        <strong class="metric-val">
          {{ analytics?.published_count ?? 0 }}
          <span class="metric-sub">/ {{ analytics?.draft_count ?? 0 }} draft</span>
        </strong>
      </div>
      <div class="card metric-card">
        <span class="metric-label">Tayangan (30 Hari)</span>
        <strong class="metric-val">{{ analytics?.views_last_period ?? 0 }}</strong>
      </div>
      <div class="card metric-card">
        <span class="metric-label">Pesan Belum Dibaca</span>
        <strong class="metric-val">{{ analytics?.unread_messages ?? 0 }}</strong>
      </div>
    </div>

    <div class="card">
      <div class="toolbar">
        <div class="filter-pills" role="group" aria-label="Filter status karya">
          <button
            v-for="tab in (['all', 'published', 'draft'] as const)"
            :key="tab"
            type="button"
            class="pill"
            :class="{ active: statusFilter === tab }"
            @click="onFilterChange(tab)"
          >
            {{ tab === 'all' ? 'Semua' : tab === 'published' ? 'Published' : 'Draft' }}
          </button>
        </div>

        <form class="search-form" @submit.prevent="onFilterChange(statusFilter)">
          <input
            v-model="searchQuery"
            type="search"
            class="search-input"
            placeholder="Cari judul atau tag..."
            aria-label="Cari karya"
          />
          <BaseButton type="submit" variant="secondary" size="sm">Cari</BaseButton>
        </form>
      </div>

      <div v-if="portfolioStore.loading" class="state-box">
        <div class="skeleton-row" v-for="n in 3" :key="n"></div>
      </div>

      <div v-else-if="portfolioStore.error" class="state-box">
        <p class="err-msg">{{ portfolioStore.error }}</p>
        <BaseButton variant="secondary" size="sm" @click="loadAll">Coba Lagi</BaseButton>
      </div>

      <div v-else-if="!portfolioStore.items.length" class="state-box">
        <p class="empty-msg">Belum ada karya di portfolio Anda.</p>
        <BaseButton size="sm" @click="router.push('/dashboard/items/new')">Tambah Karya Pertama</BaseButton>
      </div>

      <div v-else>
        <div
          v-for="(item, idx) in portfolioStore.items"
          :key="item.id"
          class="cms-row"
          draggable="true"
          @dragstart="onDragStart(item.id)"
          @dragover.prevent
          @drop="onDrop(item.id)"
        >
          <div class="row-left">
            <span class="drag-handle" aria-hidden="true" title="Seret untuk mengurutkan">::</span>
            <div>
              <RouterLink :to="`/dashboard/items/${item.id}/edit`" class="item-title">
                {{ item.title }}
              </RouterLink>
              <div class="item-meta">{{ item.category }} &bull; /{{ item.slug }}</div>
            </div>
          </div>

          <div class="row-actions">
            <span class="badge" :class="item.status === 'published' ? 'badge-published' : 'badge-draft'">
              {{ item.status === 'published' ? 'Published' : 'Draft' }}
            </span>
            <BaseButton
              variant="ghost"
              size="sm"
              :disabled="idx === 0"
              :aria-label="`Pindahkan ${item.title} ke atas`"
              @click="moveItem(idx, -1)"
            >
              &uarr;
            </BaseButton>
            <BaseButton
              variant="ghost"
              size="sm"
              :disabled="idx === portfolioStore.items.length - 1"
              :aria-label="`Pindahkan ${item.title} ke bawah`"
              @click="moveItem(idx, 1)"
            >
              &darr;
            </BaseButton>
            <BaseButton variant="secondary" size="sm" @click="handleToggleStatus(item)">
              {{ item.status === 'published' ? 'Jadikan Draft' : 'Publish' }}
            </BaseButton>
            <BaseButton variant="ghost" size="sm" @click="router.push(`/dashboard/items/${item.id}/edit`)">
              Edit
            </BaseButton>
            <BaseButton variant="ghost" size="sm" @click="deleteTarget = item">
              <span style="color: var(--danger);">Hapus</span>
            </BaseButton>
          </div>
        </div>
      </div>
    </div>

    <BaseModal :open="Boolean(deleteTarget)" title="Hapus Karya Permanen?" @close="deleteTarget = null">
      <p style="margin: 0;">
        Karya "<strong>{{ deleteTarget?.title }}</strong>" beserta seluruh file medianya akan dihapus permanen.
      </p>
      <template #actions>
        <BaseButton variant="secondary" size="sm" @click="deleteTarget = null">Batal</BaseButton>
        <BaseButton variant="danger" size="sm" :loading="deleting" @click="confirmDelete">Ya, Hapus</BaseButton>
      </template>
    </BaseModal>
  </CmsLayout>
</template>

<style scoped>
.dash-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 18px;
}

.dash-title {
  margin: 0;
  font-size: 22px;
}

.metrics-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 14px;
  margin-bottom: 20px;
}

.metric-card {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.metric-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.metric-val {
  font-size: 26px;
}

.metric-sub {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-secondary);
}

.toolbar {
  padding: 14px 16px;
  border-bottom: 1px solid var(--border-default);
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.filter-pills {
  display: flex;
  gap: 6px;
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

.search-form {
  display: flex;
  gap: 6px;
}

.search-input {
  padding: 6px 10px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-default);
  background: var(--bg-surface);
  color: var(--text-primary);
  font-size: 13px;
}

.cms-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  border-bottom: 1px solid var(--border-default);
}

.cms-row:last-child {
  border-bottom: none;
}

.row-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.drag-handle {
  cursor: grab;
  color: var(--text-muted);
  font-weight: 700;
  user-select: none;
}

.item-title {
  font-weight: 600;
  color: var(--text-primary);
  text-decoration: none;
}

.item-meta {
  font-size: 12px;
  color: var(--text-secondary);
}

.row-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.state-box {
  padding: 36px 16px;
  text-align: center;
}

.empty-msg {
  margin: 0 0 12px;
  color: var(--text-secondary);
}

.err-msg {
  margin: 0 0 12px;
  color: var(--danger);
}

.skeleton-row {
  height: 44px;
  border-radius: var(--radius-md);
  background: var(--bg-surface-subtle);
  margin-bottom: 10px;
}
</style>
