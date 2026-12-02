<script setup lang="ts">
import type { MediaAsset } from '@/types/api';

interface Props {
  media: MediaAsset | null;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  open: [media: MediaAsset];
}>();

function handleOpen() {
  if (props.media) emit('open', props.media);
}
</script>

<template>
  <div class="media-viewer" v-if="props.media">
    <img
      v-if="props.media.media_type === 'image'"
      :src="props.media.url"
      :alt="`Preview media: ${props.media.mime_type}`"
      class="media-img"
      @click="handleOpen"
    />
    <video
      v-else
      :src="props.media.url"
      class="media-video"
      controls
      preload="metadata"
      poster=""
    ></video>
  </div>
</template>

<style scoped>
.media-viewer {
  width: 100%;
  border-radius: var(--radius-lg);
  overflow: hidden;
  background: var(--bg-surface-subtle);
}
.media-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  cursor: pointer;
  aspect-ratio: 16 / 9;
}
.media-video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  background: #000;
}
</style>
