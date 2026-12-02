<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import BaseButton from '@/components/ui/BaseButton.vue';
import type { PublicProfile } from '@/types/api';

const props = defineProps<{ profile: PublicProfile }>();

const socialLinks = computed(() =>
  Object.entries(props.profile.social_links ?? {}).filter(([, url]) => Boolean(url && String(url).trim())),
);

const initials = computed(() => {
  const name = props.profile.display_name || 'U';
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
});
</script>

<template>
  <header class="creator-header" :class="{ 'theme-dark': profile.theme === 'dark' }">
    <div class="container">
      <div class="header-wrap">
        <div class="avatar-wrap">
          <img
            v-if="profile.avatar_url"
            :src="profile.avatar_url"
            :alt="profile.display_name"
            class="avatar-img"
          />
          <div v-else class="avatar-placeholder">{{ initials }}</div>
        </div>

        <div class="header-info">
          <RouterLink :to="`/${profile.username}`" class="header-name">{{ profile.display_name }}</RouterLink>
          <h2 v-if="profile.headline" class="header-headline">{{ profile.headline }}</h2>
          <p v-if="profile.bio" class="header-bio">{{ profile.bio }}</p>

          <div class="header-social" v-if="socialLinks.length">
            <a
              v-for="[key, url] in socialLinks"
              :key="key"
              :href="url"
              target="_blank"
              rel="noopener noreferrer"
              class="social-link"
              :aria-label="key"
            >
              {{ key }}
            </a>
          </div>

          <BaseButton
            size="sm"
            variant="secondary"
            :to="`/${profile.username}#contact`"
          >
            Kontak
          </BaseButton>
        </div>
      </div>
    </div>
  </header>
</template>

<style scoped>
.creator-header {
  padding: var(--space-8) 0 var(--space-6);
  background-color: var(--bg-surface);
  border-bottom: 1px solid var(--border-default);
}
.theme-dark {
  background-color: var(--bg-canvas);
  border-color: var(--border-default);
}
.container {
  max-width: 1160px;
  margin: 0 auto;
  padding: 0 var(--space-4);
}
.header-wrap {
  display: flex;
  align-items: center;
  gap: var(--space-6);
  flex-wrap: wrap;
}
.avatar-wrap {
  position: relative;
}
.avatar-img {
  width: 72px;
  height: 72px;
  border-radius: var(--radius-full);
  object-fit: cover;
  border: 3px solid var(--bg-surface);
}
.theme-dark .avatar-img {
  border-color: var(--bg-canvas);
}
.avatar-placeholder {
  width: 72px;
  height: 72px;
  border-radius: var(--radius-full);
  background: var(--primary);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 20px;
}
.header-info {
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: 1;
  min-width: 200px;
}
.header-name {
  font-family: var(--font-display);
  font-size: 24px;
  font-weight: 700;
  color: var(--text-primary);
  text-decoration: none;
}
.header-headline {
  margin: 0;
  font-size: 15px;
  color: var(--primary);
  font-weight: 600;
}
.header-bio {
  margin: 0;
  font-size: 14px;
  color: var(--text-secondary);
  line-height: 1.5;
}
.header-social {
  display: flex;
  gap: 10px;
  margin-top: 6px;
  flex-wrap: wrap;
}
.social-link {
  font-size: 13px;
  color: var(--text-secondary);
  text-decoration: none;
}
@media (hover: hover) {
  .social-link:hover {
    color: var(--primary);
  }
}
</style>
