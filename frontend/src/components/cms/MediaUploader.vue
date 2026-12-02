<script setup lang="ts">
import { ref } from 'vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import { ApiError, uploadWithProgress } from '@/services/apiClient';
import type { MediaAsset } from '@/types/api';

interface Props {
  itemId: string | null;
  media: MediaAsset[];
}

const props = defineProps<Props>();
const emit = defineEmits<{
  uploaded: [asset: MediaAsset];
  removed: [mediaId: string];
}>();

const uploading = ref(false);
const progress = ref(0);
const errorMsg = ref<string | null>(null);
const lastFile = ref<File | null>(null);

async function uploadFile(file: File) {
  if (!props.itemId) return;
  lastFile.value = file;
  errorMsg.value = null;

  const isVideo = file.type.startsWith('video/');
  const maxBytes = isVideo ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
  if (file.size > maxBytes) {
    errorMsg.value = isVideo ? 'Ukuran video maksimal 50 MB.' : 'Ukuran gambar maksimal 10 MB.';
    return;
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('is_primary', props.media.length === 0 ? 'true' : 'false');

  uploading.value = true;
  progress.value = 0;
  try {
    const res = await uploadWithProgress<{ media: MediaAsset }>(
      `/cms/items/${props.itemId}/media`,
      formData,
      (pct) => {
        progress.value = pct;
      },
    );
    emit('uploaded', res.media);
    lastFile.value = null;
  } catch (err) {
    errorMsg.value = err instanceof ApiError ? err.message : 'Gagal mengunggah media.';
  } finally {
    uploading.value = false;
  }
}

function onFileChange(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (file) {
    uploadFile(file);
  }
  input.value = '';
}
</script>

<template>
  <div class="uploader">
    <label class="uploader-label">Media Karya (Gambar maks. 10 MB / Video maks. 50 MB, maks. 10 file)</label>

    <div v-if="!itemId" class="hint-box">
      Simpan draft terlebih dahulu untuk mengaktifkan upload media.
    </div>

    <div v-else class="dropzone">
      <input
        id="media-file-input"
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm"
        class="sr-only"
        :disabled="uploading || media.length >= 10"
        @change="onFileChange"
      />
      <label for="media-file-input" class="dropzone-cta">
        {{ uploading ? `Mengunggah... ${progress}%` : 'Pilih Gambar atau Video untuk Diunggah' }}
      </label>

      <div v-if="uploading" class="progress-track" role="progressbar" :aria-valuenow="progress" aria-valuemin="0" aria-valuemax="100">
        <div class="progress-fill" :style="{ width: `${progress}%` }"></div>
      </div>

      <div v-if="errorMsg" class="error-box" role="alert">
        <span>{{ errorMsg }}</span>
        <BaseButton v-if="lastFile" variant="secondary" size="sm" @click="uploadFile(lastFile)">
          Coba Lagi
        </BaseButton>
      </div>
    </div>

    <div v-if="media.length" class="media-grid">
      <div v-for="m in media" :key="m.id" class="media-card">
        <img v-if="m.media_type === 'image'" :src="m.url" alt="Preview media karya" class="media-thumb" />
        <video v-else :src="m.url" controls class="media-thumb"></video>
        <div class="media-foot">
          <span class="badge badge-neutral">{{ m.is_primary ? 'Utama' : 'Galeri' }}</span>
          <BaseButton variant="ghost" size="sm" @click="emit('removed', m.id)">
            <span style="color: var(--danger);">Hapus</span>
          </BaseButton>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.uploader { display: flex; flex-direction: column; gap: 10px; }
.uploader-label { font-size: 13px; font-weight: 600; }
.hint-box { padding: 14px; border-radius: var(--radius-md); background: var(--bg-surface-subtle); font-size: 13px; color: var(--text-secondary); }
.dropzone { border: 2px dashed var(--border-strong); border-radius: var(--radius-md); padding: 20px; text-align: center; background: var(--bg-surface-subtle); }
.dropzone-cta { display: inline-block; padding: 8px 14px; border-radius: var(--radius-md); background: var(--bg-surface); border: 1px solid var(--border-strong); font-size: 13px; font-weight: 600; cursor: pointer; }
.progress-track { margin-top: 12px; width: 100%; height: 8px; background: var(--bg-surface); border-radius: var(--radius-full); overflow: hidden; }
.progress-fill { height: 100%; background: var(--primary); transition: width 150ms ease; }
.error-box { margin-top: 12px; padding: 10px; border-radius: var(--radius-md); background: var(--danger-subtle); color: var(--danger); font-size: 13px; display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.media-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 12px; }
.media-card { border: 1px solid var(--border-default); border-radius: var(--radius-md); overflow: hidden; background: var(--bg-surface); }
.media-thumb { width: 100%; aspect-ratio: 16 / 10; object-fit: cover; display: block; }
.media-foot { padding: 8px; display: flex; justify-content: space-between; align-items: center; }
</style>
