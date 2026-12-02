<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseInput from '@/components/ui/BaseInput.vue';
import ThemeToggle from '@/components/ui/ThemeToggle.vue';
import Marquee from '@/components/ui/Marquee.vue';
import { useAuthStore } from '@/stores/auth';

const router = useRouter();
const authStore = useAuthStore();
const lookupUsername = ref('');

const announcements = [
  'Gratis untuk kreator',
  'Unggah gambar & video',
  'Atur urutan dengan drag & drop',
  'Mode Light / Dark',
  'Bagikan satu tautan profesional',
];
const disciplines = ['Fotografer', 'Desainer', 'Videografer', 'Ilustrator', 'Arsitek', 'Developer', 'Motion Artist'];
const tags = ['Branding', 'UI/UX', 'Fotografi', 'Video', 'Ilustrasi', '3D', 'Web', 'Poster', 'Logo', 'Kemasan'];

const features = [
  { icon: '↑', title: 'Unggah Cepat', text: 'Gambar dan video langsung tampil rapi di galeri Anda.' },
  { icon: '⇅', title: 'Atur Sesuka Hati', text: 'Susun urutan karya dengan drag & drop atau keyboard.' },
  { icon: '☾', title: 'Light & Dark', text: 'Tema nyaman di mata, mengikuti pilihan pengunjung.' },
  { icon: '✉', title: 'Pesan Klien', text: 'Formulir kontak masuk langsung ke kotak pesan CMS.' },
];

function goToPortfolio() {
  const clean = lookupUsername.value.trim().toLowerCase();
  if (clean) {
    router.push(`/${clean}`);
  }
}
</script>

<template>
  <div class="home-wrap">
    <Marquee :items="announcements" :duration="32" label="Sorotan fitur PortfolioCMS" />

    <header class="home-nav">
      <strong class="brand"><span class="brand-mark" aria-hidden="true"></span>PortfolioCMS</strong>
      <div class="nav-actions">
        <ThemeToggle />
        <BaseButton v-if="authStore.isAuthenticated" to="/dashboard" size="sm">Dashboard CMS</BaseButton>
        <template v-else>
          <BaseButton to="/login" variant="secondary" size="sm">Masuk</BaseButton>
          <BaseButton to="/register" size="sm">Daftar Gratis</BaseButton>
        </template>
      </div>
    </header>

    <main>
      <section class="hero" aria-labelledby="hero-title">
        <div class="aurora" aria-hidden="true"></div>
        <div class="hero-inner">
          <span class="eyebrow"><span class="pulse" aria-hidden="true"></span>Platform Multi-Kreator</span>
          <h1 id="hero-title" class="hero-title">
            Tampilkan karya terbaik Anda dalam <span class="grad-text">hitungan menit.</span>
          </h1>
          <p class="hero-sub">
            Unggah gambar atau video, atur urutan tampil dengan drag &amp; drop, sesuaikan tema Light/Dark,
            lalu bagikan tautan portfolio profesional Anda ke klien atau rekruter.
          </p>

          <div class="hero-cta">
            <BaseButton to="/register" size="lg">Mulai Buat Portfolio</BaseButton>
            <BaseButton to="/login" variant="secondary" size="lg">Masuk ke CMS</BaseButton>
          </div>
        </div>
      </section>

      <Marquee :items="disciplines" :duration="46" variant="outline" label="Untuk berbagai profesi kreatif" />
      <Marquee :items="tags" :duration="38" variant="chips" reverse label="Contoh kategori karya" />

      <section class="container features" aria-labelledby="features-title">
        <h2 id="features-title" class="section-title">Semua yang Anda butuhkan, tanpa ribet.</h2>
        <ul class="feature-grid">
          <li v-for="f in features" :key="f.title" class="card feature">
            <span class="feature-icon" aria-hidden="true">{{ f.icon }}</span>
            <h3>{{ f.title }}</h3>
            <p>{{ f.text }}</p>
          </li>
        </ul>
      </section>

      <section class="container lookup-section">
        <form class="card lookup-card" @submit.prevent="goToPortfolio">
          <BaseInput
            id="lookup-username"
            v-model="lookupUsername"
            label="Jelajahi Portfolio Kreator"
            placeholder="Masukkan username kreator (contoh: raka-pratama)"
          />
          <BaseButton type="submit" variant="accent">Buka Portfolio</BaseButton>
        </form>
      </section>
    </main>

    <footer class="home-footer">
      <span>© PortfolioCMS</span>
      <a class="text-link" href="#hero-title">Kembali ke atas ↑</a>
    </footer>
  </div>
</template>

<style scoped>
.home-wrap {
  overflow-x: clip;
}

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
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-family: var(--font-display);
  font-size: 18px;
  font-weight: 800;
  letter-spacing: -0.01em;
}
.brand-mark {
  width: 22px;
  height: 22px;
  border-radius: 7px;
  background: var(--grad-primary);
  box-shadow: var(--glow-primary);
}

.nav-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.hero {
  position: relative;
  text-align: center;
  padding: 56px 16px 64px;
  isolation: isolate;
}
.aurora {
  position: absolute;
  inset: -40px 0 0;
  background: var(--grad-aurora);
  filter: blur(8px);
  z-index: -1;
  animation: aurora-drift 14s ease-in-out infinite alternate;
}
@keyframes aurora-drift {
  to { transform: translate3d(0, 14px, 0) scale(1.05); }
}
.hero-inner {
  max-width: 760px;
  margin: 0 auto;
}

.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 14px;
  border-radius: var(--radius-full);
  background: var(--bg-surface);
  border: 1px solid var(--border-strong);
  color: var(--link);
  font-size: 13px;
  font-weight: 700;
  box-shadow: var(--shadow-sm);
}
.pulse {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--accent-mint);
  box-shadow: 0 0 0 0 rgba(52, 211, 153, 0.6);
  animation: pulse 2s ease-out infinite;
}
@keyframes pulse {
  to { box-shadow: 0 0 0 9px rgba(52, 211, 153, 0); }
}

.hero-title {
  font-family: var(--font-display);
  font-size: clamp(2.1rem, 5.4vw, 3.6rem);
  font-weight: 800;
  line-height: 1.1;
  letter-spacing: -0.025em;
  margin: 20px 0 16px;
}
.grad-text {
  background: var(--grad-text);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  color: var(--link);
}

.hero-sub {
  color: var(--text-secondary);
  font-size: 17px;
  margin: 0 auto 30px;
  max-width: 58ch;
}

.hero-cta {
  display: flex;
  justify-content: center;
  gap: 12px;
  flex-wrap: wrap;
}

.features {
  padding-top: 56px;
}
.section-title {
  font-family: var(--font-display);
  font-size: clamp(1.4rem, 3vw, 2rem);
  text-align: center;
  margin: 0 0 28px;
  letter-spacing: -0.02em;
}
.feature-grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 16px;
}
.feature {
  padding: 22px;
  transition: transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease;
}
.feature h3 { margin: 14px 0 6px; font-family: var(--font-display); font-size: 17px; }
.feature p { margin: 0; color: var(--text-secondary); font-size: 14px; }
.feature-icon {
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  border-radius: 12px;
  background: var(--grad-primary);
  color: #fff;
  font-size: 20px;
  font-weight: 700;
}
.feature:nth-child(2) .feature-icon { background: var(--grad-accent); color: var(--on-bright); }
.feature:nth-child(3) .feature-icon { background: linear-gradient(120deg, #FBBF24, #FB923C); color: var(--on-bright); }
.feature:nth-child(4) .feature-icon { background: linear-gradient(120deg, #E11D74, #C026D3); }
@media (hover: hover) {
  .feature:hover {
    transform: translateY(-3px);
    box-shadow: var(--shadow-lg);
    border-color: var(--primary);
  }
}

.lookup-section { padding-top: 40px; padding-bottom: 24px; }
.lookup-card {
  padding: 22px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-width: 480px;
  margin: 0 auto;
}

.home-footer {
  max-width: 1160px;
  margin: 0 auto;
  padding: 24px 16px 40px;
  display: flex;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  color: var(--text-muted);
  font-size: 13px;
  border-top: 1px solid var(--border-default);
}

@media (prefers-reduced-motion: reduce) {
  .aurora { animation: none; }
}
</style>
