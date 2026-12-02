<script setup lang="ts">
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseInput from '@/components/ui/BaseInput.vue';
import { ApiError, apiRequest } from '@/services/apiClient';
import { useToastStore } from '@/stores/toast';

const route = useRoute();
const router = useRouter();
const toastStore = useToastStore();

const token = ref((route.query.token as string) || '');
const password = ref('');
const confirmPassword = ref('');
const loading = ref(false);
const errorMsg = ref<string | null>(null);

async function handleSubmit() {
  errorMsg.value = null;
  if (password.value !== confirmPassword.value) {
    errorMsg.value = 'Konfirmasi password tidak cocok.';
    return;
  }
  loading.value = true;
  try {
    await apiRequest('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({
        token: token.value,
        password: password.value,
        confirm_password: confirmPassword.value,
      }),
    });
    toastStore.show('Password berhasil diperbarui. Silakan masuk.', 'success');
    router.push('/login');
  } catch (err) {
    errorMsg.value = err instanceof ApiError ? err.message : 'Gagal memperbarui password.';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <main class="auth-page">
    <div class="card auth-card">
      <h1 class="auth-title">Reset Password</h1>
      <div v-if="errorMsg" class="alert-error" role="alert">{{ errorMsg }}</div>
      <form class="auth-form" @submit.prevent="handleSubmit">
        <BaseInput id="rp-token" v-model="token" label="Token Reset" required />
        <BaseInput id="rp-pass" v-model="password" type="password" label="Password Baru" required />
        <BaseInput id="rp-confirm" v-model="confirmPassword" type="password" label="Konfirmasi Password Baru" required />
        <BaseButton type="submit" :loading="loading" block>Simpan Password Baru</BaseButton>
      </form>
    </div>
  </main>
</template>

<style scoped>
.auth-page { min-height: 100vh; padding: 40px 16px; display: flex; justify-content: center; align-items: flex-start; }
.auth-card { width: 100%; max-width: 440px; padding: 28px; }
.auth-title { margin: 0 0 16px; font-size: 22px; }
.auth-form { display: flex; flex-direction: column; gap: 14px; }
.alert-error { padding: 10px 12px; border-radius: var(--radius-md); background: var(--danger-subtle); color: var(--danger); font-size: 13px; margin-bottom: 14px; }
</style>
