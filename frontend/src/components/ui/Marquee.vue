<script setup lang="ts">
import { ref } from 'vue';

interface Props {
  /** Teks yang berjalan. Ditampilkan berulang tanpa putus. */
  items: string[];
  /** Durasi satu putaran penuh (detik). Makin besar = makin pelan. */
  duration?: number;
  reverse?: boolean;
  /** `solid` = pita gradien, `outline` = teks besar kontur, `chips` = pil kecil. */
  variant?: 'solid' | 'outline' | 'chips';
  /** Label aksesibel untuk pembaca layar (isi dibaca sekali, bukan berulang). */
  label?: string;
}

withDefaults(defineProps<Props>(), {
  duration: 40,
  reverse: false,
  variant: 'solid',
  label: undefined,
});

const paused = ref(false);
</script>

<template>
  <section class="marquee" :class="[`marquee-${variant}`, { 'is-paused': paused }]" :aria-label="label">
    <!-- Versi untuk screen reader: daftar statis, tidak bergerak -->
    <ul class="sr-only">
      <li v-for="item in items" :key="item">{{ item }}</li>
    </ul>

    <div class="track" aria-hidden="true" :style="{ '--dur': `${duration}s`, '--dir': reverse ? 'reverse' : 'normal' }">
      <ul v-for="n in 2" :key="n" class="group">
        <li v-for="item in items" :key="item" class="item">
          <span class="dot"></span>{{ item }}
        </li>
      </ul>
    </div>

    <button
      type="button"
      class="pause-btn"
      :aria-pressed="paused"
      :aria-label="paused ? 'Putar teks berjalan' : 'Jeda teks berjalan'"
      @click="paused = !paused"
    >
      <svg v-if="!paused" viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path fill="currentColor" d="M4 2h3v12H4zm5 0h3v12H9z" /></svg>
      <svg v-else viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path fill="currentColor" d="M4 2l10 6-10 6z" /></svg>
    </button>
  </section>
</template>

<style scoped>
.marquee {
  --gap: 28px;
  position: relative;
  overflow: hidden;
  -webkit-mask-image: linear-gradient(90deg, transparent, #000 7%, #000 93%, transparent);
  mask-image: linear-gradient(90deg, transparent, #000 7%, #000 93%, transparent);
}

.track {
  display: flex;
  gap: var(--gap);
  width: max-content;
}

.group {
  display: flex;
  flex-shrink: 0;
  gap: var(--gap);
  margin: 0;
  padding: 0;
  list-style: none;
  animation: marquee-scroll var(--dur) linear infinite var(--dir);
}

.marquee:hover .group,
.marquee:focus-within .group,
.marquee.is-paused .group {
  animation-play-state: paused;
}

@keyframes marquee-scroll {
  to {
    transform: translateX(calc(-100% - var(--gap)));
  }
}

.item {
  display: inline-flex;
  align-items: center;
  gap: 14px;
  white-space: nowrap;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: currentColor;
  opacity: 0.85;
  flex-shrink: 0;
}

/* Pita gradien: teks putih di atas violet -> magenta (kontras >= 4.7:1) */
.marquee-solid {
  background: var(--grad-primary);
  color: #fff;
  padding: 12px 0;
  font-weight: 600;
  font-size: 14px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
.marquee-solid .dot {
  background: var(--accent-amber);
  opacity: 1;
}

/* Teks besar kontur, terisi gradien saat hover */
.marquee-outline {
  padding: 8px 0;
  font-family: var(--font-display);
  font-weight: 800;
  font-size: clamp(2rem, 6vw, 4.25rem);
  line-height: 1.1;
  letter-spacing: -0.02em;
}
.marquee-outline .item {
  color: transparent;
  -webkit-text-stroke: 1.5px var(--link);
  gap: 28px;
  transition: color 200ms ease;
}
.marquee-outline .item:hover {
  background: var(--grad-text);
  -webkit-background-clip: text;
  background-clip: text;
}
.marquee-outline .item:nth-child(3n + 2) {
  color: var(--text-primary);
  -webkit-text-stroke: 0;
}
.marquee-outline .dot {
  background: var(--accent-cyan);
  width: 14px;
  height: 14px;
}

/* Pil kecil */
.marquee-chips {
  padding: 6px 0;
}
.marquee-chips .item {
  padding: 8px 16px;
  border-radius: var(--radius-full);
  background: var(--bg-surface);
  border: 1px solid var(--border-default);
  color: var(--text-secondary);
  font-size: 13px;
  font-weight: 600;
  box-shadow: var(--shadow-sm);
}
.marquee-chips .item:nth-child(4n + 1) .dot { background: var(--primary); }
.marquee-chips .item:nth-child(4n + 2) .dot { background: var(--accent-cyan); }
.marquee-chips .item:nth-child(4n + 3) .dot { background: var(--accent); }
.marquee-chips .item:nth-child(4n) .dot { background: var(--accent-amber); }

/* Tombol jeda (WCAG 2.2.2): muncul saat marquee di-hover/fokus */
.pause-btn {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  width: 28px;
  height: 28px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  border: 1px solid var(--border-strong);
  background: var(--bg-surface);
  color: var(--text-primary);
  cursor: pointer;
  opacity: 0;
  transition: opacity 150ms ease;
}
.marquee:hover .pause-btn,
.pause-btn:focus-visible {
  opacity: 1;
}
@media (hover: none) {
  .pause-btn { opacity: 0.9; }
}

/* Reduced motion: tanpa gerak, isi tampil sebagai daftar yang membungkus */
@media (prefers-reduced-motion: reduce) {
  .marquee {
    -webkit-mask-image: none;
    mask-image: none;
  }
  .track {
    width: auto;
    flex-wrap: wrap;
    justify-content: center;
    padding: 0 16px;
  }
  .group { flex-wrap: wrap; justify-content: center; }
  .group:nth-child(2) { display: none; }
  .pause-btn { display: none; }
}
</style>
