import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { apiRequest, configureAuthHooks } from '@/services/apiClient';
import type { AuthUser, ProfileMe } from '@/types/api';
import { useThemeStore } from './theme';

export const useAuthStore = defineStore('auth', () => {
  const accessToken = ref<string | null>(null);
  const refreshToken = ref<string | null>(localStorage.getItem('portfolio_cms_refresh'));
  const user = ref<AuthUser | null>(null);
  const profile = ref<ProfileMe | null>(null);
  const initialized = ref(false);

  const isAuthenticated = computed(() => Boolean(accessToken.value && user.value));

  function setTokens(access: string, refresh?: string) {
    accessToken.value = access;
    if (refresh) {
      refreshToken.value = refresh;
      localStorage.setItem('portfolio_cms_refresh', refresh);
    }
  }

  function clearSession() {
    accessToken.value = null;
    refreshToken.value = null;
    user.value = null;
    profile.value = null;
    localStorage.removeItem('portfolio_cms_refresh');
  }

  async function refreshSession(): Promise<boolean> {
    if (!refreshToken.value) return false;
    try {
      const res = await apiRequest<{ access_token: string; refresh_token: string }>(
        '/auth/refresh',
        {
          method: 'POST',
          body: JSON.stringify({ refresh_token: refreshToken.value }),
        },
        false,
      );
      setTokens(res.access_token, res.refresh_token);
      return true;
    } catch {
      clearSession();
      return false;
    }
  }

  configureAuthHooks(() => accessToken.value, refreshSession);

  let initPromise: Promise<void> | null = null;

  // Dipanggil dari main.ts dan route guard secara bersamaan: semua pemanggil menunggu promise yang sama.
  function initSession(): Promise<void> {
    if (!initPromise) {
      initPromise = (async () => {
        if (refreshToken.value) {
          const ok = await refreshSession();
          if (ok) {
            try {
              await fetchMe();
            } catch {
              clearSession();
            }
          }
        }
        initialized.value = true;
      })();
    }
    return initPromise;
  }

  async function login(email: string, password: string) {
    const res = await apiRequest<{
      access_token: string;
      refresh_token: string;
      user: AuthUser;
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setTokens(res.access_token, res.refresh_token);
    user.value = res.user;
    const themeStore = useThemeStore();
    themeStore.applyTheme(res.user.theme);
    await fetchMe().catch(() => {});
  }

  async function fetchMe() {
    const me = await apiRequest<ProfileMe>('/profile/me');
    profile.value = me;
    user.value = {
      id: me.id,
      email: me.email,
      full_name: me.full_name,
      username: me.username,
      role: me.role,
      theme: me.theme,
    };
    const themeStore = useThemeStore();
    themeStore.applyTheme(me.theme);
    return me;
  }

  async function logout() {
    try {
      if (accessToken.value) {
        await apiRequest('/auth/logout', { method: 'POST' });
      }
    } finally {
      clearSession();
    }
  }

  return {
    accessToken,
    user,
    profile,
    isAuthenticated,
    initialized,
    initSession,
    login,
    fetchMe,
    logout,
    clearSession,
  };
});
