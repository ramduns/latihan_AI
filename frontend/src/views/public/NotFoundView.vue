<script setup lang="ts">
import { useRouter } from 'vue-router';
import BaseButton from '@/components/ui/BaseButton.vue';
import { RouterLink } from 'vue-router';

const router = useRouter();
</script>

<template>
  <main class="not-found">
    <div class="card">
      <h1 class="error-title">404</h1>
      <p class="error-desc">Halaman atau karya yang Anda cari tidak tersedia.</p>
      <div class="error-actions">
        <RouterLink to="/" class="nav-link">
          <BaseButton>Kembali ke Beranda</BaseButton>
        </RouterLink>
        <BaseButton variant="secondary" @click="router.back()">Kembali Sebelumnya</BaseButton>
      </div>
    </div>
  </main>
</template>

<style scoped>
.not-found {
  min-height: 60vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px 16px;
}
.card {
  max-width: 440px;
  width: 100%;
  padding: 32px 24px;
  text-align: center;
}
.error-title {
  margin: 0 0 10px;
  font-size: 56px;
  font-weight: 700;
  color: var(--text-primary);
  font-family: var(--font-mono);
}
.error-desc {
  margin: 0 0 24px;
  color: var(--text-secondary);
  font-size: 15px;
}
.error-actions {
  display: flex;
  gap: 10px;
  justify-content: center;
  flex-wrap: wrap;
}
.nav-link {
  text-decoration: none;
}
</style>
