<script setup lang="ts">
import { onMounted, ref } from 'vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseInput from '@/components/ui/BaseInput.vue';
import CmsLayout from '@/layouts/CmsLayout.vue';
import { ApiError, apiRequest } from '@/services/apiClient';
import { useAuthStore } from '@/stores/auth';
import { useThemeStore } from '@/stores/theme';
import { useToastStore } from '@/stores/toast';
import type { ThemeMode } from '@/types/api';

const authStore = useAuthStore();
const themeStore = useThemeStore();
const toastStore = useToastStore();

const username = ref('');
const displayName = ref('');
const headline = ref('');
const bio = ref('');
const theme = ref<ThemeMode>('light');
const github = ref('');
const linkedin = ref('');
const website = ref('');

const saving = ref(false);
const uploadingAvatar = ref(false);
const errorMsg = ref<string | null>(null);

onMounted(async () => {
  try {
    const me = await authStore.fetchMe();
    username.value = me.username ?? '';
    displayName.value = me.display_name ?? me.full_name;
    headline.value = me.headline ?? '';
    bio.value = me.bio ?? '';
    theme.value = me.theme;
    github.value = me.social_links?.github ?? '';
    linkedin.value = me.social_links?.linkedin ?? '';
    website.value = me.social_links?.website ?? '';
  } catch {
    errorMsg.value = 'Gagal memuat pengaturan profil.';
  }
});

async function handleSave() {
  errorMsg.value = null;
  saving.value = true;
  try {
    await apiRequest('/profile/me', {
      method: 'PATCH',
      body: JSON.stringify({
        username: username.value.trim().toLowerCase() || undefined,
        display_name: displayName.value.trim(),
        headline: headline.value.trim() || null,
        bio: bio.value.trim() || null,
        theme: theme.value,
        social_links: {
          github: github.value.trim(),
          linkedin: linkedin.value.trim(),
          website: website.value.trim(),
        },
      }),
    });
    themeStore.applyTheme(theme.value);
    await authStore.fetchMe();
    toastStore.show('Pengaturan profil & tema berhasil disimpan.', 'success');
  } catch (err) {
    errorMsg.value = err instanceof ApiError ? err.message : 'Gagal menyimpan pengaturan.';
  } finally {
    saving.value = false;
  }
}

async function onAvatarChange(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  const formData = new FormData();
  formData.append('file', file);
  uploadingAvatar.value = true;
  try {
    await apiRequest('/profile/me/avatar', { method: 'POST', body: formData });
    await authStore.fetchMe();
    toastStore.show('Avatar diperbarui.', 'success');
  } catch (err) {
    toastStore.show(err instanceof ApiError ? err.message : 'Gagal mengunggah avatar.', 'error');
  } finally {
    uploadingAvatar.value = false;
    input.value = '';
  }
}
</script>

<template>
  <CmsLayout>
    <h1 style="margin: 0 0 16px; font-size: 22px;">Pengaturan Profil &amp; Tema</h1>

    <form class="card settings-card" @submit.prevent="handleSave">
      <div v-if="errorMsg" class="alert-error" role="alert">{{ errorMsg }}</div>

      <div class="avatar-row">
        <img
          v-if="authStore.profile?.avatar_url"
          :src="authStore.profile.avatar_url"
          alt="Avatar kreator"
          class="avatar-img"
        />
        <div v-else class="avatar-placeholder">{{ (displayName || 'U').slice(0, 2).toUpperCase() }}</div>
        <div>
          <label for="avatar-upload" class="upload-btn">
            {{ uploadingAvatar ? 'Mengunggah...' : 'Ganti Avatar (JPG/PNG/WebP maks. 2 MB)' }}
          </label>
          <input id="avatar-upload" type="file" accept="image/jpeg,image/png,image/webp" class="sr-only" @change="onAvatarChange" />
        </div>
      </div>

      <div class="two-col">
        <BaseInput
          id="set-username"
          v-model="username"
          label="Username Publik"
          mono
          helper="URL Anda: /<username>"
          required
        />
        <BaseInput id="set-name" v-model="displayName" label="Nama Tampilan" required />
      </div>

      <BaseInput id="set-headline" v-model="headline" label="Headline / Profesi" placeholder="Product Designer & Developer" />
      <BaseInput id="set-bio" v-model="bio" label="Bio Singkat" multiline :rows="3" />

      <div class="field">
        <label class="field-label" for="set-theme">Tema Halaman Portfolio</label>
        <select id="set-theme" v-model="theme" class="select-input">
          <option value="light">Light Mode</option>
          <option value="dark">Dark Mode</option>
        </select>
      </div>

      <div class="two-col">
        <BaseInput id="set-gh" v-model="github" type="url" label="GitHub (https://)" placeholder="https://github.com/username" />
        <BaseInput id="set-li" v-model="linkedin" type="url" label="LinkedIn (https://)" placeholder="https://linkedin.com/in/username" />
      </div>
      <BaseInput id="set-web" v-model="website" type="url" label="Website (https://)" placeholder="https://domain.com" />

      <div style="display: flex; justify-content: flex-end;">
        <BaseButton type="submit" :loading="saving">Simpan Pengaturan</BaseButton>
      </div>
    </form>
  </CmsLayout>
</template>

<style scoped>
.settings-card { padding: 24px; display: flex; flex-direction: column; gap: 16px; }
.two-col { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; }
.avatar-row { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
.avatar-img, .avatar-placeholder { width: 64px; height: 64px; border-radius: var(--radius-full); object-fit: cover; background: var(--primary); color: #fff; display: flex; align-items: center; justify-content: center; font-weight: 700; }
.upload-btn { display: inline-block; padding: 8px 14px; border-radius: var(--radius-md); border: 1px solid var(--border-strong); background: var(--bg-surface-subtle); font-size: 13px; font-weight: 600; cursor: pointer; }
.field-label { display: block; font-size: 13px; font-weight: 600; margin-bottom: 6px; }
.select-input { width: 100%; padding: 10px 12px; border-radius: var(--radius-md); border: 1px solid var(--border-default); background: var(--bg-surface); color: var(--text-primary); font-size: 14px; }
.alert-error { padding: 10px 12px; border-radius: var(--radius-md); background: var(--danger-subtle); color: var(--danger); font-size: 13px; }
</style>
