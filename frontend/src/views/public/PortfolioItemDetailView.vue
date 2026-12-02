<script setup lang="ts">
import { onMounted, ref, computed, watch, onBeforeUnmount } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { apiRequest } from '@/services/apiClient';
import { useToastStore } from '@/stores/toast';
import type { PublicProfile, PortfolioItem, MediaAsset } from '@/types/api';
import CreatorHeader from '@/components/public/CreatorHeader.vue';
import MediaViewer from '@/components/public/MediaViewer.vue';
import ShareButtons from '@/components/public/ShareButtons.vue';
import BaseModal from '@/components/ui/BaseModal.vue';

const route = useRoute();
const router = useRouter();
const toastStore = useToastStore();

const username = computed(() => String(route.params.username));
const slug = computed(() => String(route.params.slug));

const profile = ref<PublicProfile | null>(null);
const item = ref<PortfolioItem | null>(null);
const loading = ref(true);
const errorMsg = ref<string | null>(null);
const lightboxOpen = ref(false);
const activeMedia = ref<MediaAsset | null>(null);

const primaryMedia = computed(() => {
  if (!item.value) return null;
  return item.value.media.find((m) => m.is_primary) ?? item.value.media?.[0] ?? null;
});

const canonicalUrl = computed(() => {
  if (!profile.value || !item.value) return window.location.href;
  return `${window.location.origin}/${profile.value.username}/${item.value.slug}`;
});

async function loadDetail() {
  loading.value = true;
  errorMsg.value = null;
  try {
    const res = await apiRequest<{
      profile: PublicProfile;
      item: PortfolioItem;
      seo: { title: string; description: string; og_image: string | null; canonical_url: string };
    }>(`/public/creators/${username.value}/items/${slug.value}`);
    profile.value = res.profile;
    item.value = res.item;

    document.title = res.seo.title;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', res.seo.description);
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', res.seo.title);
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute('content', res.seo.description);
    const ogImage = document.querySelector('meta[property="og:image"]');
    if (ogImage && res.seo.og_image) ogImage.setAttribute('content', res.seo.og_image);
    const ogUrl = document.querySelector('meta[property="og:url"]');
    if (ogUrl) ogUrl.setAttribute('content', res.seo.canonical_url);

    try {
      await apiRequest<{ recorded: boolean }>('/public/analytics/track', {
        method: 'POST',
        body: JSON.stringify({
          username: username.value,
          item_slug: slug.value,
          event_type: 'item_view',
        }),
      });
    } catch {
      // biarkan diam
    }
  } catch (err) {
    errorMsg.value = err instanceof Error ? err.message : 'Karya tidak ditemukan.';
    toastStore.show(errorMsg.value ?? 'Karya tidak ditemukan.', 'error');
  } finally {
    loading.value = false;
  }
}

function openLightbox(media: MediaAsset) {
  activeMedia.value = media;
  lightboxOpen.value = true;
}

function closeLightbox() {
  lightboxOpen.value = false;
  activeMedia.value = null;
}

function copyLink() {
  navigator.clipboard.writeText(canonicalUrl.value);
  toastStore.show('Tautan disalin ke papan klip.', 'success');
}

onMounted(loadDetail);

onBeforeUnmount(() => {
  document.title = 'Portfolio & CMS';
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute('content', 'Platform website portfolio kreatif dengan CMS terintegrasi.');
});
</script>

<template>
  <div class="detail-page">
    <CreatorHeader v-if="profile" :profile="profile" />

    <main class="container">
      <div v-if="loading" class="state-box">
        <div class="skeleton-row" v-for="n in 3" :key="n"></div>
      </div>

      <div v-else-if="errorMsg" class="state-box">
        <p class="err-msg">{{ errorMsg }}</p>
        <RouterLink :to="`/${username}`" class="btn btn-secondary btn-sm">Kembali ke Portfolio</RouterLink>
      </div>

      <div v-else-if="profile && item" class="detail-wrap">
        <div class="detail-media">
          <MediaViewer
            v-if="primaryMedia"
            :media="primaryMedia"
            @open="openLightbox"
          />
          <div v-if="item.media.length > 1" class="detail-thumbs">
            <button
              v-for="m in item.media"
              :key="m.id"
              class="thumb"
              :class="{ active: m.is_primary }"
              @click="openLightbox(m)"
            >
              <img v-if="m.media_type === 'image'" :src="m.url" alt="Thumbnail" class="thumb-img" />
              <span v-else class="thumb-video">Video</span>
            </button>
          </div>
        </div>

        <div class="detail-content">
          <div class="detail-badges">
            <span class="badge badge-neutral">{{ item.category }}</span>
            <span
              v-for="t in item.tags"
              :key="t"
              class="badge badge-neutral"
            >
              {{ t }}
            </span>
          </div>
          <h1 class="detail-title">{{ item.title }}</h1>
          <div class="detail-meta">
            <time>{{ new Date(item.created_at).toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' }) }}</time>
          </div>
          <div class="detail-description" v-html="item.description"></div>

          <div v-if="item.project_url" class="detail-project-link">
            <a :href="item.project_url" target="_blank" rel="noopener noreferrer" class="text-link">
              &#8594; Buka Tautan Proyek
            </a>
          </div>

          <ShareButtons :title="item.title" :canonical-url="canonicalUrl" />
          <button class="btn btn-secondary btn-sm" @click="copyLink">Salin Tautan</button>
        </div>
      </div>
    </main>

    <BaseModal
      v-if="lightboxOpen && activeMedia && activeMedia.media_type === 'image'"
      :open="lightboxOpen"
      title="Pratinjau Gambar"
      @close="closeLightbox"
    >
      <img :src="activeMedia.url" alt="Pratinjau" class="lightbox-img" />
    </BaseModal>

    <BaseModal
      v-if="lightboxOpen && activeMedia && activeMedia.media_type === 'video'"
      :open="lightboxOpen"
      title="Pratinjau Video"
      @close="closeLightbox"
    >
      <video :src="activeMedia.url" controls class="lightbox-video"></video>
    </BaseModal>
  </div>
</template>

<style scoped>
.lightbox-img,
.lightbox-video {
  width: 100%;
  height: auto;
  max-height: 70vh;
  object-fit: contain;
  display: block;
  margin: 0 auto;
  background: #000;
}
.detail-page {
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
.skeleton-row {
  height: 44px;
  border-radius: var(--radius-md);
  background: var(--bg-surface-subtle);
  margin-bottom: 10px;
}
.detail-wrap {
  display: grid;
  grid-template-columns: 1fr 360px;
  gap: var(--space-8);
  align-items: start;
}
.detail-media {
  position: relative;
  border-radius: var(--radius-lg);
  overflow: hidden;
  background: var(--bg-surface-subtle);
  aspect-ratio: 16 / 9;
}
.detail-thumbs {
  display: flex;
  gap: 8px;
  margin-top: var(--space-3);
  flex-wrap: wrap;
}
.thumb {
  width: 72px;
  height: 72px;
  border-radius: var(--radius-md);
  overflow: hidden;
  border: 2px solid transparent;
  cursor: pointer;
  background: var(--bg-surface-subtle);
}
.thumb.active {
  border-color: var(--primary);
}
.thumb-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.thumb-video {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  font-size: 11px;
  color: var(--text-muted);
}
.detail-content {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.detail-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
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
.detail-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(1.75rem, 3vw, 2.5rem);
  line-height: 1.2;
  color: var(--text-primary);
}
.detail-meta {
  margin: 0;
  font-size: 13px;
  color: var(--text-muted);
}
.detail-description {
  font-size: 15px;
  line-height: 1.7;
  color: var(--text-secondary);
}
.detail-project-link {
  margin-top: 4px;
}
.text-link {
  color: var(--primary);
  text-decoration: none;
  font-weight: 600;
  font-size: 14px;
}
@media (max-width: 768px) {
  .detail-wrap {
    grid-template-columns: 1fr;
  }
}
</style>
