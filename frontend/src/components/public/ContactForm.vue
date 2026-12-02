<script setup lang="ts">
import { ref } from 'vue';
import { apiRequest } from '@/services/apiClient';
import BaseInput from '@/components/ui/BaseInput.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import { useToastStore } from '@/stores/toast';

interface Props {
  username: string;
}

const props = defineProps<Props>();

const toastStore = useToastStore();
const senderName = ref('');
const senderEmail = ref('');
const subject = ref('');
const message = ref('');
const websiteHp = ref('');
const submitting = ref(false);
const errorMsg = ref<string | null>(null);
const success = ref(false);

async function handleSubmit() {
  errorMsg.value = null;
  if (!senderName.value.trim() || senderName.value.trim().length < 2) {
    errorMsg.value = 'Nama pengirim minimal 2 karakter.';
    return;
  }
  if (!senderEmail.value.includes('@')) {
    errorMsg.value = 'Format email tidak valid.';
    return;
  }
  if (!subject.value.trim() || subject.value.trim().length < 3) {
    errorMsg.value = 'Subjek minimal 3 karakter.';
    return;
  }
  if (!message.value.trim() || message.value.trim().length < 10) {
    errorMsg.value = 'Pesan minimal 10 karakter.';
    return;
  }

  submitting.value = true;
  try {
    await apiRequest<{ message: string; id: string }>(
      `/public/creators/${props.username}/contact`,
      {
        method: 'POST',
        body: JSON.stringify({
          sender_name: senderName.value.trim(),
          sender_email: senderEmail.value.trim(),
          subject: subject.value.trim(),
          message: message.value.trim(),
          website_hp: websiteHp.value,
        }),
      },
    );
    success.value = true;
    senderName.value = '';
    senderEmail.value = '';
    subject.value = '';
    message.value = '';
    websiteHp.value = '';
    toastStore.show('Pesan berhasil dikirim kepada kreator.', 'success');
  } catch (err) {
    errorMsg.value = err instanceof Error ? err.message : 'Gagal mengirim pesan.';
    toastStore.show(errorMsg.value ?? 'Gagal mengirim pesan.', 'error');
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <section class="contact-section" id="contact">
    <div class="card">
      <h2 class="contact-title">Kontak {{ props.username }}</h2>
      <p class="contact-desc" v-if="!success">Kirim pesan langsung ke kreator melalui formulir di bawah ini.</p>
      <p class="contact-desc contact-success" v-else>Terima kasih! Pesan Anda telah dikirim kepada kreator.</p>

      <div v-if="errorMsg" class="alert-error" role="alert">{{ errorMsg }}</div>

      <form v-if="!success" class="contact-form" @submit.prevent="handleSubmit">
        <BaseInput id="contact-name" v-model="senderName" label="Nama Anda" placeholder="Raka Pratama" required />
        <BaseInput id="contact-email" v-model="senderEmail" type="email" label="Email" placeholder="nama@domain.com" required />
        <BaseInput id="contact-subject" v-model="subject" label="Subjek" placeholder="Ini subjek pesan Anda" required />
        <BaseInput id="contact-message" v-model="message" label="Pesan" multiline :rows="5" placeholder="Tulis pesan Anda di sini..." required />

        <!-- Honeypot field: harus kosong, disembunyikan dari pengguna -->
        <input
          id="contact-hp"
          name="website_hp"
          type="text"
          tabindex="-1"
          autocomplete="off"
          class="hp-field"
          v-model="websiteHp"
          aria-hidden="true"
        />

        <BaseButton type="submit" :loading="submitting" block>Kirim Pesan</BaseButton>
      </form>
    </div>
  </section>
</template>

<style scoped>
.contact-section {
  margin-top: var(--space-12);
  padding: var(--space-8) 0;
  background-color: var(--bg-surface);
  border-top: 1px solid var(--border-default);
}
.contact-title {
  margin: 0 0 6px;
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--text-primary);
}
.contact-desc {
  margin: 0 0 16px;
  color: var(--text-secondary);
  font-size: 14px;
}
.contact-success {
  color: var(--success);
  font-weight: 600;
}
.alert-error {
  padding: 10px 12px;
  border-radius: var(--radius-md);
  background: var(--danger-subtle);
  color: var(--danger);
  font-size: 13px;
  margin-bottom: 14px;
}
.contact-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.hp-field {
  position: absolute;
  left: -9999px;
  pointer-events: none;
}
</style>
