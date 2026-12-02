<script setup lang="ts">
import { useToastStore } from '@/stores/toast';

const toastStore = useToastStore();
</script>

<template>
  <div class="toast-stack" aria-live="polite" role="status">
    <div
      v-for="t in toastStore.toasts"
      :key="t.id"
      class="toast-item"
      :class="`toast-${t.type}`"
    >
      <span>{{ t.message }}</span>
      <button
        type="button"
        class="toast-close"
        aria-label="Tutup notifikasi"
        @click="toastStore.dismiss(t.id)"
      >
        &times;
      </button>
    </div>
  </div>
</template>

<style scoped>
.toast-stack {
  position: fixed;
  bottom: 20px;
  right: 20px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  z-index: var(--z-toast);
  max-width: min(360px, calc(100vw - 32px));
}

.toast-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 16px;
  border-radius: var(--radius-md);
  background-color: var(--text-primary);
  color: var(--text-inverse);
  font-size: 14px;
  font-weight: 500;
  box-shadow: var(--shadow-lg);
}

.toast-success {
  background-color: var(--success);
  color: #ffffff;
}

.toast-error {
  background-color: var(--danger);
  color: #ffffff;
}

.toast-close {
  border: none;
  background: transparent;
  color: inherit;
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
  padding: 0 2px;
}
</style>
