<script setup lang="ts">
import { onMounted, ref } from 'vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import CmsLayout from '@/layouts/CmsLayout.vue';
import { ApiError, apiRequest } from '@/services/apiClient';
import { useToastStore } from '@/stores/toast';
import type { ContactMessage } from '@/types/api';

const toastStore = useToastStore();
const messages = ref<ContactMessage[]>([]);
const loading = ref(true);
const errorMsg = ref<string | null>(null);

async function fetchMessages() {
  loading.value = true;
  errorMsg.value = null;
  try {
    const res = await apiRequest<{ messages: ContactMessage[] }>('/cms/messages');
    messages.value = res.messages;
  } catch (err) {
    errorMsg.value = err instanceof ApiError ? err.message : 'Gagal memuat pesan masuk.';
  } finally {
    loading.value = false;
  }
}

onMounted(fetchMessages);

async function markRead(msg: ContactMessage) {
  try {
    await apiRequest(`/cms/messages/${msg.id}/read`, { method: 'PATCH' });
    msg.is_read = true;
    toastStore.show('Pesan ditandai sudah dibaca.', 'success');
  } catch {
    toastStore.show('Gagal memperbarui status pesan.', 'error');
  }
}
</script>

<template>
  <CmsLayout>
    <h1 style="margin: 0 0 16px; font-size: 22px;">Pesan Masuk</h1>

    <div class="card">
      <div v-if="loading" class="state-box">Memuat pesan...</div>
      <div v-else-if="errorMsg" class="state-box">
        <p style="color: var(--danger);">{{ errorMsg }}</p>
        <BaseButton variant="secondary" size="sm" @click="fetchMessages">Coba Lagi</BaseButton>
      </div>
      <div v-else-if="!messages.length" class="state-box">
        Belum ada pesan masuk dari pengunjung.
      </div>
      <div v-else>
        <div v-for="m in messages" :key="m.id" class="msg-row" :class="{ unread: !m.is_read }">
          <div class="msg-head">
            <div>
              <strong>{{ m.subject }}</strong>
              <div class="msg-meta">Dari: {{ m.sender_name }} ({{ m.sender_email }})</div>
            </div>
            <div style="display: flex; align-items: center; gap: 8px;">
              <span class="badge" :class="m.is_read ? 'badge-neutral' : 'badge-published'">
                {{ m.is_read ? 'Dibaca' : 'Baru' }}
              </span>
              <BaseButton v-if="!m.is_read" variant="secondary" size="sm" @click="markRead(m)">
                Tandai Dibaca
              </BaseButton>
            </div>
          </div>
          <p class="msg-body">{{ m.message }}</p>
        </div>
      </div>
    </div>
  </CmsLayout>
</template>

<style scoped>
.state-box { padding: 36px 16px; text-align: center; color: var(--text-secondary); }
.msg-row { padding: 16px; border-bottom: 1px solid var(--border-default); }
.msg-row:last-child { border-bottom: none; }
.msg-row.unread { background-color: var(--primary-subtle); }
.msg-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap; }
.msg-meta { font-size: 13px; color: var(--text-secondary); margin-top: 2px; }
.msg-body { margin: 10px 0 0; font-size: 14px; white-space: pre-wrap; }
</style>
