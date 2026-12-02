<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import BaseButton from '@/components/ui/BaseButton.vue';
import { ApiError, apiRequest } from '@/services/apiClient';

const route = useRoute();
const status = ref<'loading' | 'success' | 'error'>('loading');
const message = ref('Memverifikasi email Anda...');

onMounted(async () => {
  const token = route.query.token as string | undefined;
  if (!token) {
    status.value = 'error';
    message.value = 'Token verifikasi tidak ditemukan pada tautan.';
    return;
  }
  try {
    const res = await apiRequest<{ message: string }>('/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ token }),
    });
    status.value = 'success';
    message.value = res.message;
  } catch (err) {
    status.value = 'error';
    message.value = err instanceof ApiError ? err.message : 'Token verifikasi tidak valid atau kedaluwarsa.';
  }
});
</script>

<template>
  <main class="verify-page">
    <div class="card verify-card">
      <h1 style="margin: 0 0 10px; font-size: 20px;">Verifikasi Email</h1>
      <p :class="status === 'error' ? 'err' : 'ok'">{{ message }}</p>
      <RouterLink to="/login" style="text-decoration: none;">
        <BaseButton>Ke Halaman Masuk</BaseButton>
      </RouterLink>
    </div>
  </main>
</template>

<style scoped>
.verify-page { min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 16px; }
.verify-card { max-width: 420px; width: 100%; padding: 28px; text-align: center; }
.err { color: var(--danger); }
.ok { color: var(--text-secondary); }
</style>
