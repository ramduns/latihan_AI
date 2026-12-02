import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import { useAuthStore } from '@/stores/auth';

declare module 'vue-router' {
  interface Meta {
    requiresAuth?: boolean;
  }
}

const routes: RouteRecordRaw[] = [
  // Beranda & autentikasi (publik)
  { path: '/', name: 'home', component: () => import('@/views/HomeView.vue') },
  { path: '/register', name: 'register', component: () => import('@/views/auth/RegisterView.vue') },
  { path: '/login', name: 'login', component: () => import('@/views/auth/LoginView.vue') },
  {
    path: '/forgot-password',
    name: 'forgot-password',
    component: () => import('@/views/auth/ForgotPasswordView.vue'),
  },
  {
    path: '/reset-password',
    name: 'reset-password',
    component: () => import('@/views/auth/ResetPasswordView.vue'),
  },
  {
    path: '/verify-email',
    name: 'verify-email',
    component: () => import('@/views/auth/VerifyEmailView.vue'),
  },

  // CMS Dashboard (terproteksi autentikasi)
  {
    path: '/dashboard',
    name: 'dashboard',
    component: () => import('@/views/cms/DashboardView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/dashboard/items/new',
    name: 'cms-item-new',
    component: () => import('@/views/cms/ItemEditorView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/dashboard/items/:id/edit',
    name: 'cms-item-edit',
    component: () => import('@/views/cms/ItemEditorView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/dashboard/messages',
    name: 'cms-messages',
    component: () => import('@/views/cms/MessagesView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/dashboard/settings',
    name: 'cms-settings',
    component: () => import('@/views/cms/SettingsView.vue'),
    meta: { requiresAuth: true },
  },

  // Portfolio publik
  { path: '/:username', name: 'public-gallery', component: () => import('@/views/public/PortfolioGalleryView.vue') },
  {
    path: '/:username/:slug',
    name: 'public-item-detail',
    component: () => import('@/views/public/PortfolioItemDetailView.vue'),
  },

  // Fallback 404
  { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('@/views/public/NotFoundView.vue') },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return { top: 0, behavior: 'smooth' };
  },
});

router.beforeEach(async (to, _from, next) => {
  const authStore = useAuthStore();
  await authStore.initSession();
  if (Boolean((to.meta as any).requiresAuth) && !authStore.isAuthenticated) {
    next({ name: 'login', query: { redirect: String(to.fullPath) } });
  } else {
    next();
  }
});

export default router;
