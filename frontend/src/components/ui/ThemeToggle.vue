<script setup lang="ts">
import { useThemeStore } from '@/stores/theme';
import BaseButton from './BaseButton.vue';

const themeStore = useThemeStore();
</script>

<template>
  <BaseButton
    variant="secondary"
    size="sm"
    :aria-label="`Ganti tema ke ${themeStore.mode === 'light' ? 'Dark' : 'Light'} mode`"
    @click="themeStore.toggleTheme()"
  >
    {{ themeStore.mode === 'light' ? 'Dark Mode' : 'Light Mode' }}
  </BaseButton>
</template>
