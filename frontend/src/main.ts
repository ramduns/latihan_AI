import { createApp } from 'vue';
import { createPinia } from 'pinia';
import { useThemeStore } from '@/stores/theme';
import { useAuthStore } from '@/stores/auth';
import App from '@/App.vue';
import router from '@/router';
import '@/assets/tokens.css';

async function bootstrap() {
  const app = createApp(App);
  app.use(createPinia());
  app.use(router);

  const themeStore = useThemeStore();
  const authStore = useAuthStore();
  themeStore.initTheme();
  await authStore.initSession();

  app.mount('#app');
}

bootstrap();
