<script setup lang="ts">
import { ref } from 'vue';
import { RouterLink } from 'vue-router';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseInput from '@/components/ui/BaseInput.vue';
import { ApiError, apiRequest } from '@/services/apiClient';

const email = ref('');
const loading = ref(false);
const message = ref<string | null>(null);
const errorMsg = ref<string | null>(null);

async function handleSubmit() {
  errorMsg.value = null;
  message.value = null;
  loading.value = true;
  try {
    const res = await apiRequest<{ message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email: email.value.trim() }),
    });
    message.value = res.message;
  } catch (err) {
    errorMsg.value = err instanceof ApiError ? err.message : 'Gagal mengirim permintaan reset password.';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <main class="auth-page">
    <div class="card auth-card">
      <h1 class="auth-title">Lupa Password</h1>
      <p class="auth-sub">Masukkan email terdaftar untuk menerima tautan reset password.</p>
      <div v-if="errorMsg" class="alert-error" role="alert">{{ errorMsg }}</div>
      <div v-if="message" class="alert-success" role="status">{{ message }}</div>
      <form class="auth-form" @submit.prevent="handleSubmit">
        <BaseInput id="fp-email" v-model="email" type="email" label="Email" required />
        <BaseButton type="submit" :loading="loading" block>Kirim Tautan Reset</BaseButton>
      </form>
      <p class="auth-footer">
        <RouterLink to="/login" class="text-link">&larr; Kembali ke Login</RouterLink>
      </p>
    </div>
  </main>
</template>

<style scoped>
.auth-page { min-height: 100vh; padding: 40px 16px; display: flex; justify-content: center; align-items: flex-start; }
.auth-card { width: 100%; max-width: 440px; padding: 28px; }
.auth-title { margin: 0 0 6px; font-size: 22px; }
.auth-sub { margin: 0 0 20px; color: var(--text-secondary); font-size: 14px; }
.auth-form { display: flex; flex-direction: column; gap: 14px; }
.alert-error { padding: 10px 12px; border-radius: var(--radius-md); background: var(--danger-subtle); color: var(--danger); font-size: 13px; margin-bottom: 14px; }
.alert-success { padding: 10px 12px; border-radius: var(--radius-md); background: var(--success-subtle); color: var(--success); font-size: 13px; margin-bottom: 14px; }
.auth-footer { margin: 18px 0 0; text-align: center; font-size: 14px; }
.text-link { color: var(--primary); text-decoration: none; font-weight: 500; }
</style>
