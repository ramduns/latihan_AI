import { defineStore } from 'pinia';
import { ref } from 'vue';
import { apiRequest } from '@/services/apiClient';
import type { ItemStatus, PortfolioItem } from '@/types/api';

export const usePortfolioStore = defineStore('portfolio', () => {
  const items = ref<PortfolioItem[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function fetchItems(params?: { status?: string; q?: string }) {
    loading.value = true;
    error.value = null;
    try {
      const qs = new URLSearchParams();
      if (params?.status && params.status !== 'all') qs.set('status', params.status);
      if (params?.q) qs.set('q', params.q);
      const query = qs.toString() ? `?${qs.toString()}` : '';
      const res = await apiRequest<{ items: PortfolioItem[] }>(`/cms/items${query}`);
      items.value = res.items;
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Gagal memuat daftar karya.';
    } finally {
      loading.value = false;
    }
  }

  async function toggleStatus(id: string, nextStatus: ItemStatus) {
    const res = await apiRequest<{ item: PortfolioItem }>(`/cms/items/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    const idx = items.value.findIndex((i) => i.id === id);
    if (idx !== -1) items.value[idx] = res.item;
    return res.item;
  }

  async function deleteItem(id: string) {
    await apiRequest(`/cms/items/${id}`, { method: 'DELETE' });
    items.value = items.value.filter((i) => i.id !== id);
  }

  async function reorderItems(orderedIds: string[]) {
    const previous = [...items.value];
    const map = new Map(items.value.map((item) => [item.id, item]));
    items.value = orderedIds.map((id) => map.get(id)).filter((x): x is PortfolioItem => Boolean(x));

    try {
      await apiRequest('/cms/items/reorder', {
        method: 'PUT',
        body: JSON.stringify({ ordered_ids: orderedIds }),
      });
    } catch (err) {
      items.value = previous;
      throw err;
    }
  }

  return { items, loading, error, fetchItems, toggleStatus, deleteItem, reorderItems };
});
