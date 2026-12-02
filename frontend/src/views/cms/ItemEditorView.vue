<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import MediaUploader from '@/components/cms/MediaUploader.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseInput from '@/components/ui/BaseInput.vue';
import CmsLayout from '@/layouts/CmsLayout.vue';
import { ApiError, apiRequest } from '@/services/apiClient';
import { useToastStore } from '@/stores/toast';
import type { ItemStatus, MediaAsset, PortfolioItem } from '@/types/api';

const route = useRoute();
const router = useRouter();
const toastStore = useToastStore();

const itemId = ref<string | null>((route.params.id as string) || null);
const isEdit = computed(() => Boolean(itemId.value));

const title = ref('');
const slug = ref('');
const slugEdited = ref(false);
const summary = ref('');
const description = ref('');
const category = ref('UI/UX Design');
const tagsText = ref('');
const projectUrl = ref('');
const media = ref<MediaAsset[]>([]);

const loading = ref(false);
const saving = ref(false);
const errorMsg = ref<string | null>(null);

watch(title, (val) => {
  if (!slugEdited.value && !isEdit.value) {
    slug.value = val
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }
});

onMounted(async () => {
  if (!itemId.value) return;
  loading.value = true;
  try {
    const res = await apiRequest<{ item: PortfolioItem }>(`/cms/items/${itemId.value}`);
    const it = res.item;
    title.value = it.title;
    slug.value = it.slug;
    summary.value = it.summary ?? '';
    description.value = it.description;
    category.value = it.category;
    tagsText.value = (it.tags ?? []).join(', ');
    projectUrl.value = it.project_url ?? '';
    media.value = it.media ?? [];
  } catch (err) {
    errorMsg.value = err instanceof ApiError ? err.message : 'Gagal memuat detail karya.';
  } finally {
    loading.value = false;
  }
});

function parseTags(): string[] {
  return tagsText.value
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 10);
}

async function saveItem(targetStatus: ItemStatus) {
  errorMsg.value = null;
  if (title.value.trim().length < 3) {
    errorMsg.value = 'Judul karya harus antara 3–120 karakter.';
    return;
  }
  if (description.value.trim().length < 10) {
    errorMsg.value = 'Deskripsi minimal 10 karakter.';
    return;
  }

  saving.value = true;
  const payload = {
    title: title.value.trim(),
    slug: slug.value.trim() || undefined,
    summary: summary.value.trim() || undefined,
    description: description.value.trim(),
    category: category.value.trim(),
    tags: parseTags(),
    project_url: projectUrl.value.trim() || undefined,
    status: targetStatus,
  };

  try {
    if (!itemId.value) {
      const res = await apiRequest<{ item: PortfolioItem }>('/cms/items', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      itemId.value = res.item.id;
      toastStore.show('Karya tersimpan. Anda sekarang bisa mengunggah media.', 'success');
      router.replace(`/dashboard/items/${res.item.id}/edit`);
    } else {
      const res = await apiRequest<{ item: PortfolioItem }>(`/cms/items/${itemId.value}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      slug.value = res.item.slug;
      toastStore.show(
        targetStatus === 'published' ? 'Karya berhasil dipublikasikan!' : 'Perubahan draft disimpan.',
        'success',
      );
    }
  } catch (err) {
    errorMsg.value = err instanceof ApiError ? err.message : 'Gagal menyimpan karya.';
  } finally {
    saving.value = false;
  }
}

async function handleRemoveMedia(mediaId: string) {
  if (!itemId.value) return;
  try {
    await apiRequest(`/cms/items/${itemId.value}/media/${mediaId}`, { method: 'DELETE' });
    media.value = media.value.filter((m) => m.id !== mediaId);
    toastStore.show('Media dihapus.', 'info');
  } catch (err) {
    toastStore.show(err instanceof ApiError ? err.message : 'Gagal menghapus media.', 'error');
  }
}
</script>

<template>
  <CmsLayout>
    <div class="editor-head">
      <h1 style="margin: 0; font-size: 22px;">{{ isEdit ? 'Edit Karya Portfolio' : 'Tambah Karya Baru' }}</h1>
      <BaseButton variant="ghost" size="sm" @click="router.push('/dashboard')">&larr; Kembali</BaseButton>
    </div>

    <div v-if="loading" class="card" style="padding: 24px;">Memuat data karya...</div>

    <form v-else class="card editor-card" @submit.prevent="saveItem('published')">
      <div v-if="errorMsg" class="alert-error" role="alert">{{ errorMsg }}</div>

      <BaseInput id="item-title" v-model="title" label="Judul Karya" placeholder="Contoh: FinTrack Mobile App" required />

      <BaseInput
        id="item-slug"
        v-model="slug"
        label="Slug URL"
        mono
        helper="Hanya huruf kecil, angka, dan tanda hubung (-)."
        @update:model-value="slugEdited = true"
      />

      <MediaUploader
        :item-id="itemId"
        :media="media"
        @uploaded="(asset) => media.push(asset)"
        @removed="handleRemoveMedia"
      />

      <div class="two-col">
        <BaseInput id="item-cat" v-model="category" label="Kategori" placeholder="UI/UX Design" required />
        <BaseInput
          id="item-tags"
          v-model="tagsText"
          label="Tags (maks. 10, pisahkan dengan koma)"
          placeholder="mobile, fintech, vue"
        />
      </div>

      <BaseInput
        id="item-summary"
        v-model="summary"
        label="Ringkasan Singkat (opsional)"
        placeholder="Maksimal 300 karakter"
      />

      <BaseInput
        id="item-desc"
        v-model="description"
        label="Deskripsi Lengkap"
        multiline
        :rows="5"
        placeholder="Ceritakan konteks proyek, peran Anda, dan hasil yang dicapai..."
        required
      />

      <BaseInput
        id="item-url"
        v-model="projectUrl"
        type="url"
        label="Tautan Proyek Eksternal (opsional)"
        placeholder="https://contoh-proyek.com"
      />

      <div class="editor-actions">
        <BaseButton variant="secondary" :loading="saving" @click="saveItem('draft')">Simpan Draft</BaseButton>
        <BaseButton type="submit" :loading="saving">Publish Karya</BaseButton>
      </div>
    </form>
  </CmsLayout>
</template>

<style scoped>
.editor-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.editor-card { padding: 24px; display: flex; flex-direction: column; gap: 16px; }
.two-col { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; }
.editor-actions { display: flex; justify-content: flex-end; gap: 10px; flex-wrap: wrap; padding-top: 8px; }
.alert-error { padding: 10px 12px; border-radius: var(--radius-md); background: var(--danger-subtle); color: var(--danger); font-size: 13px; }
</style>
