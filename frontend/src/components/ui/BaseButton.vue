<script setup lang="ts">
import { RouterLink } from 'vue-router';

interface Props {
  variant?: 'primary' | 'accent' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  loading?: boolean;
  block?: boolean;
  /** Jika diisi, tombol dirender sebagai tautan router (<a>), bukan <button>. */
  to?: string;
}

withDefaults(defineProps<Props>(), {
  variant: 'primary',
  size: 'md',
  type: 'button',
  disabled: false,
  loading: false,
  block: false,
  to: undefined,
});
</script>

<template>
  <component
    :is="to ? RouterLink : 'button'"
    v-bind="to ? { to } : { type, disabled: disabled || loading, 'aria-busy': loading || undefined }"
    class="btn"
    :class="[`btn-${variant}`, `btn-${size}`, { 'btn-block': block }]"
  >
    <span v-if="loading" class="spinner" aria-hidden="true"></span>
    <slot />
  </component>
</template>

<style scoped>
.btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 18px;
  min-height: 40px;
  border-radius: var(--radius-md);
  font-family: inherit;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.2;
  text-decoration: none;
  border: 1px solid transparent;
  cursor: pointer;
  background-size: 160% 100%;
  background-position: 0% 50%;
  transition: background-position 300ms ease, box-shadow 200ms ease, transform 150ms ease,
    background-color 150ms ease, border-color 150ms ease, color 150ms ease;
}

.btn:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

.btn:active:not(:disabled) {
  transform: translateY(0) scale(0.98);
}

.btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
  box-shadow: none;
}

.btn-sm { padding: 6px 12px; min-height: 34px; font-size: 13px; border-radius: var(--radius-sm); }
.btn-lg { padding: 14px 26px; min-height: 50px; font-size: 16px; border-radius: var(--radius-lg); }
.btn-block { width: 100%; }

/* PRIMARY: gradien violet -> magenta, teks putih (>= 4.7:1) */
.btn-primary {
  background-image: var(--grad-primary);
  color: #ffffff;
  box-shadow: var(--glow-primary);
}
.btn-primary:focus-visible {
  box-shadow: var(--focus-ring), var(--glow-primary);
}

/* ACCENT: cyan -> mint cerah, teks ink gelap (>= 10:1) */
.btn-accent {
  background-image: var(--grad-accent);
  color: var(--on-bright);
  box-shadow: var(--glow-accent);
}
.btn-accent:focus-visible {
  box-shadow: var(--focus-ring), var(--glow-accent);
}

.btn-secondary {
  background-color: var(--bg-surface);
  color: var(--link);
  border-color: var(--border-strong);
}

.btn-danger {
  background-color: var(--danger);
  color: #ffffff;
}
[data-theme='dark'] .btn-danger { color: var(--on-bright); }

.btn-ghost {
  background-color: transparent;
  color: var(--text-secondary);
}

@media (hover: hover) {
  .btn-primary:hover:not(:disabled),
  .btn-accent:hover:not(:disabled) {
    background-position: 100% 50%;
    transform: translateY(-1px);
    filter: saturate(1.1) brightness(1.05);
  }
  .btn-secondary:hover:not(:disabled) {
    background-color: var(--primary-subtle);
    border-color: var(--primary);
    color: var(--link-hover);
  }
  .btn-ghost:hover:not(:disabled) {
    background-color: var(--primary-subtle);
    color: var(--link);
  }
  .btn-danger:hover:not(:disabled) { filter: brightness(1.08); }
}

.spinner {
  width: 14px;
  height: 14px;
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: spin 650ms linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>
