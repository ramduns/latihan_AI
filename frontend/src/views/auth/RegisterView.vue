<script setup lang="ts">
import { ref } from 'vue';
import { RouterLink } from 'vue-router';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseInput from '@/components/ui/BaseInput.vue';
import ThemeToggle from '@/components/ui/ThemeToggle.vue';
import { ApiError, apiRequest } from '@/services/apiClient';

const fullName = ref('');
const email = ref('');
const password = ref('');
const confirmPassword = ref('');
const loading = ref(false);
const errorMsg = ref<string | null>(null);
const successMsg = ref<string | null>(null);

async function handleSubmit() {
  errorMsg.value = null;
  successMsg.value = null;

  if (fullName.value.trim().length < 2) {
    errorMsg.value = 'Nama lengkap harus antara 2–100 karakter.';
    return;
  }
  if (!email.value.includes('@')) {
    errorMsg.value = 'Format email tidak valid.';
    return;
  }
  if (password.value.length < 8 || !/[a-zA-Z]/.test(password.value) || !/\d/.test(password.value)) {
    errorMsg.value = 'Password minimal 8 karakter dengan kombinasi huruf dan angka.';
    return;
  }
  if (password.value !== confirmPassword.value) {
    errorMsg.value = 'Konfirmasi password tidak cocok.';
    return;
  }

  loading.value = true;
  try {
    const res = await apiRequest<{ message: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        full_name: fullName.value.trim(),
        email: email.value.trim(),
        password: password.value,
        confirm_password: confirmPassword.value,
      }),
    });
    successMsg.value = res.message || 'Registrasi berhasil! Silakan cek email Anda untuk verifikasi.';
  } catch (err) {
    errorMsg.value = err instanceof ApiError ? err.message : 'Gagal mendaftar.';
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
      <h1 class="auth-title">Buat Akun Kreator</h1>
      <p class="auth-sub">Mulai bangun halaman portfolio publik Anda dalam hitungan menit.</p>

      <div v-if="errorMsg" class="alert-error" role="alert">{{ errorMsg }}</div>
      <div v-if="successMsg" class="alert-success" role="status">
        {{ successMsg }}
        <div style="margin-top: 8px;">
          <RouterLink to="/login" class="text-link">Lanjut ke halaman Masuk &rarr;</RouterLink>
        </div>
      </div>

      <form v-if="!successMsg" class="auth-form" @submit.prevent="handleSubmit">
        <BaseInput id="reg-name" v-model="fullName" label="Nama Lengkap" placeholder="Raka Pratama" required />
        <BaseInput id="reg-email" v-model="email" type="email" label="Email" placeholder="nama@domain.com" required />
        <BaseInput
          id="reg-pass"
          v-model="password"
          type="password"
          label="Password"
          helper="Minimal 8 karakter dengan kombinasi huruf dan angka."
          required
        />
        <BaseInput
          id="reg-confirm"
          v-model="confirmPassword"
          type="password"
          label="Konfirmasi Password"
          required
        />

        <BaseButton type="submit" :loading="loading" block>Daftar Sekarang</BaseButton>
      </form>

      <p class="auth-footer">
        Sudah punya akun?
        <RouterLink to="/login" class="text-link">Masuk</RouterLink>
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

.alert-error {
  padding: 10px 12px;
  border-radius: var(--radius-md);
  background-color: var(--danger-subtle);
  color: var(--danger);
  font-size: 13px;
  margin-bottom: 14px;
}

.alert-success {
  padding: 12px;
  border-radius: var(--radius-md);
  background-color: var(--success-subtle);
  color: var(--success);
  font-size: 14px;
}

.auth-footer {
  margin: 18px 0 0;
  text-align: center;
  font-size: 14px;
  color: var(--text-secondary);
}
</style>
