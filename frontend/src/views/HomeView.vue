<script setup lang="ts">
import { ref } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseInput from '@/components/ui/BaseInput.vue';
import ThemeToggle from '@/components/ui/ThemeToggle.vue';
import { useAuthStore } from '@/stores/auth';

const router = useRouter();
const authStore = useAuthStore();
const lookupUsername = ref('');

function goToPortfolio() {
  const clean = lookupUsername.value.trim().toLowerCase();
  if (clean) {
    router.push(`/${clean}`);
  }
}
</script>

<template>
  <div class="home-wrap">
    <header class="home-nav">
      <strong class="brand">PortfolioCMS</strong>
      <div class="nav-actions">
        <ThemeToggle />
        <RouterLink v-if="authStore.isAuthenticated" to="/dashboard" class="nav-link">
          <BaseButton size="sm">Dashboard CMS</BaseButton>
        </RouterLink>
        <template v-else>
          <RouterLink to="/login" class="nav-link">
            <BaseButton variant="secondary" size="sm">Masuk</BaseButton>
          </RouterLink>
          <RouterLink to="/register" class="nav-link">
            <BaseButton size="sm">Daftar Gratis</BaseButton>
          </RouterLink>
        </template>
      </div>
    </header>

    <main class="container hero">
      <span class="badge badge-neutral">Platform Multi-Kreator</span>
      <h1 class="hero-title">Tampilkan Karya Terbaik Anda dalam Hitungan Menit.</h1>
      <p class="hero-sub">
        Unggah gambar atau video, atur urutan tampil dengan drag &amp; drop, sesuaikan tema Light/Dark,
        dan bagikan tautan portfolio profesional Anda ke klien atau rekruter.
      </p>

      <div class="hero-cta">
        <RouterLink to="/register" class="nav-link">
          <BaseButton>Mulai Buat Portfolio</BaseButton>
        </RouterLink>
        <RouterLink to="/login" class="nav-link">
          <BaseButton variant="secondary">Masuk ke CMS</BaseButton>
        </RouterLink>
      </div>

      <form class="card lookup-card" @submit.prevent="goToPortfolio">
        <BaseInput
          id="lookup-username"
          v-model="lookupUsername"
          label="Jelajahi Portfolio Kreator"
          placeholder="Masukkan username kreator (contoh: raka-pratama)"
        />
        <BaseButton type="submit" variant="secondary">Buka Portfolio</BaseButton>
      </form>
    </main>
  </div>
</template>

<style scoped>
.home-nav {
  max-width: 1160px;
  margin: 0 auto;
  padding: 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.brand {
  font-family: var(--font-display);
  font-size: 18px;
}

.nav-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.nav-link {
  text-decoration: none;
}

.hero {
  text-align: center;
  padding-top: 48px;
  max-width: 720px;
}

.hero-title {
  font-family: var(--font-display);
  font-size: clamp(1.9rem, 4vw, 2.75rem);
  line-height: 1.18;
  margin: 16px 0 14px;
}

.hero-sub {
  color: var(--text-secondary);
  margin: 0 auto 28px;
  max-width: 58ch;
}

.hero-cta {
  display: flex;
  justify-content: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 40px;
}

.lookup-card {
  padding: 20px;
  text-align: left;
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-width: 480px;
  margin: 0 auto;
}
</style>
