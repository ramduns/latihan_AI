import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { ThemeMode } from '@/types/api';

const STORAGE_KEY = 'portfolio_cms_theme';

export const useThemeStore = defineStore('theme', () => {
  const mode = ref<ThemeMode>((localStorage.getItem(STORAGE_KEY) as ThemeMode) || 'light');

  function applyTheme(next: ThemeMode) {
    mode.value = next;
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem(STORAGE_KEY, next);
  }

  function toggleTheme() {
    applyTheme(mode.value === 'light' ? 'dark' : 'light');
  }

  function initTheme() {
    applyTheme(mode.value);
  }

  return { mode, applyTheme, toggleTheme, initTheme };
});
