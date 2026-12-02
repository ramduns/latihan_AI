<script setup lang="ts">
import { ref } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseInput from '@/components/ui/BaseInput.vue';
import ThemeToggle from '@/components/ui/ThemeToggle.vue';
import { ApiError } from '@/services/apiClient';
import { useAuthStore } from '@/stores/auth';
import { useToastStore } from '@/stores/toast';

const router = useRouter();
const authStore = useAuthStore();
const toastStore = useToastStore();

const email = ref('');
const password = ref('');
const loading = ref(false);
const errorMsg = ref<string | null>(null);

async function handleSubmit() {
  errorMsg.value = null;
  if (!email.value.includes('@')) {
    errorMsg.value = 'Format email tidak valid.';
    return;
  }
  if (password.value.length < 8) {
    errorMsg.value = 'Password minimal 8 karakter.';
    return;
  }

  loading.value = true;
  try {
    await authStore.login(email.value.trim(), password.value);
    toastStore.show('Berhasil masuk ke Dashboard CMS.', 'success');
    router.push('/dashboard');
  } catch (err) {
    errorMsg.value = err instanceof ApiError ? err.message : 'Gagal masuk. Periksa koneksi Anda.';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <main class="auth-page">
    <div class="auth-top">
      <RouterLink to="/" class="back-link">&larr; Beranda</RouterLink>
      <ThemeToggle />
    </div>

    <div class="card auth-card">
      <h1 class="auth-title">Masuk ke CMS Portfolio</h1>
      <p class="auth-sub">Kelola karya, lihat analitik, dan baca pesan pengunjung.</p>

      <div v-if="errorMsg" class="alert-error" role="alert">{{ errorMsg }}</div>

      <form class="auth-form" @submit.prevent="handleSubmit">
        <BaseInput
          id="login-email"
          v-model="email"
          type="email"
          label="Email"
          placeholder="nama@domain.com"
          required
        />
        <BaseInput
          id="login-password"
          v-model="password"
          type="password"
          label="Password"
          placeholder="Minimal 8 karakter"
          required
        />

        <div class="auth-meta">
          <RouterLink to="/forgot-password" class="text-link">Lupa password?</RouterLink>
        </div>

        <BaseButton type="submit" :loading="loading" block>Masuk</BaseButton>
      </form>

      <p class="auth-footer">
        Belum punya akun?
        <RouterLink to="/register" class="text-link">Daftar di sini</RouterLink>
      </p>
    </div>
  </main>
</template>

<style scoped>
.auth-page {
  min-height: 100vh;
  padding: 20px 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.auth-top {
  width: 100%;
  max-width: 440px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.back-link, .text-link {
  color: var(--primary);
  text-decoration: none;
  font-size: 14px;
  font-weight: 500;
}

.auth-card {
  width: 100%;
  max-width: 440px;
  padding: 28px;
}

.auth-title {
  margin: 0 0 6px;
  font-size: 22px;
}

.auth-sub {
  margin: 0 0 20px;
  color: var(--text-secondary);
  font-size: 14px;
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.auth-meta {
  display: flex;
  justify-content: flex-end;
}

.alert-error {
  padding: 10px 12px;
  border-radius: var(--radius-md);
  background-color: var(--danger-subtle);
  color: var(--danger);
  font-size: 13px;
  margin-bottom: 14px;
}

.auth-footer {
  margin: 18px 0 0;
  text-align: center;
  font-size: 14px;
  color: var(--text-secondary);
}
</style>
