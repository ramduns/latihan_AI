<script setup lang="ts">
import { useRouter } from 'vue-router';
import BaseButton from '@/components/ui/BaseButton.vue';
import ThemeToggle from '@/components/ui/ThemeToggle.vue';
import { useAuthStore } from '@/stores/auth';
import { useToastStore } from '@/stores/toast';

const router = useRouter();
const authStore = useAuthStore();
const toastStore = useToastStore();

async function handleLogout() {
  await authStore.logout();
  toastStore.show('Anda telah keluar dari CMS.', 'info');
  router.push('/login');
}
</script>

<template>
  <div class="cms-shell">
    <header class="cms-topbar">
      <div class="topbar-inner">
        <RouterLink to="/dashboard" class="brand">PortfolioCMS</RouterLink>
        <div class="topbar-actions">
          <RouterLink
            v-if="authStore.user?.username"
            :to="`/${authStore.user.username}`"
            class="public-link"
          >
            Lihat Portfolio Publik &nearr;
          </RouterLink>
          <ThemeToggle />
          <BaseButton variant="ghost" size="sm" @click="handleLogout">Keluar</BaseButton>
        </div>
      </div>
    </header>

    <div class="container cms-grid">
      <aside class="card cms-sidebar" aria-label="Navigasi CMS">
        <nav class="cms-nav">
          <RouterLink to="/dashboard" class="nav-item" exact-active-class="active">
            Karya Portfolio
          </RouterLink>
          <RouterLink to="/dashboard/items/new" class="nav-item" exact-active-class="active">
            + Tambah Karya
          </RouterLink>
          <RouterLink to="/dashboard/messages" class="nav-item" exact-active-class="active">
            Pesan Masuk
          </RouterLink>
          <RouterLink to="/dashboard/settings" class="nav-item" exact-active-class="active">
            Profil &amp; Tema
          </RouterLink>
        </nav>
      </aside>

      <main class="cms-main">
        <slot />
      </main>
    </div>
  </div>
</template>

<style scoped>
.cms-topbar {
  position: sticky;
  top: 0;
  z-index: var(--z-sticky);
  background-color: var(--bg-surface);
  border-bottom: 1px solid var(--border-default);
}

.topbar-inner {
  max-width: 1160px;
  margin: 0 auto;
  padding: 12px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.brand {
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 17px;
  color: var(--text-primary);
  text-decoration: none;
}

.topbar-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.public-link {
  color: var(--primary);
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
}

.cms-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 24px;
}

@media (min-width: 900px) {
  .cms-grid {
    grid-template-columns: 220px 1fr;
  }
}

.cms-sidebar {
  padding: 12px;
  height: fit-content;
}

.cms-nav {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 6px;
}

@media (min-width: 900px) {
  .cms-nav {
    flex-direction: column;
  }
}

.nav-item {
  display: block;
  padding: 9px 12px;
  border-radius: var(--radius-md);
  color: var(--text-secondary);
  text-decoration: none;
  font-size: 14px;
  font-weight: 500;
}

.nav-item.active {
  background-color: var(--primary-subtle);
  color: var(--primary);
  font-weight: 600;
}
</style>
