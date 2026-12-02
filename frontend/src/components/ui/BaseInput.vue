<script setup lang="ts">
import { computed } from 'vue';

interface Props {
  id: string;
  label: string;
  modelValue: string;
  type?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  error?: string | null;
  helper?: string;
  multiline?: boolean;
  rows?: number;
  mono?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  type: 'text',
  placeholder: '',
  required: false,
  disabled: false,
  error: null,
  helper: '',
  multiline: false,
  rows: 4,
  mono: false,
});

const emit = defineEmits<{
  'update:modelValue': [value: string];
}>();

const errorId = computed(() => `${props.id}-error`);
const helperId = computed(() => `${props.id}-helper`);

function onInput(event: Event) {
  const target = event.target as HTMLInputElement | HTMLTextAreaElement;
  emit('update:modelValue', target.value);
}
</script>

<template>
  <div class="field">
    <label :for="id" class="field-label">
      {{ label }} <span v-if="required" class="req" aria-hidden="true">*</span>
    </label>
    <textarea
      v-if="multiline"
      :id="id"
      :value="modelValue"
      :rows="rows"
      :placeholder="placeholder"
      :required="required"
      :disabled="disabled"
      :aria-invalid="Boolean(error)"
      :aria-describedby="error ? errorId : helper ? helperId : undefined"
      class="input"
      :class="{ 'input-error': Boolean(error), mono }"
      @input="onInput"
    />
    <input
      v-else
      :id="id"
      :type="type"
      :value="modelValue"
      :placeholder="placeholder"
      :required="required"
      :disabled="disabled"
      :aria-invalid="Boolean(error)"
      :aria-describedby="error ? errorId : helper ? helperId : undefined"
      class="input"
      :class="{ 'input-error': Boolean(error), mono }"
      @input="onInput"
    />
    <p v-if="error" :id="errorId" class="error-text" role="alert">{{ error }}</p>
    <p v-else-if="helper" :id="helperId" class="helper-text">{{ helper }}</p>
  </div>
</template>

<style scoped>
.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
}

.req {
  color: var(--danger);
}

.input {
  width: 100%;
  padding: 10px 12px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-default);
  background-color: var(--bg-surface);
  color: var(--text-primary);
  font-family: inherit;
  font-size: 14px;
}

.input.mono {
  font-family: var(--font-mono);
  font-size: 13px;
}

.input:disabled {
  background-color: var(--bg-surface-subtle);
  opacity: 0.7;
  cursor: not-allowed;
}

.input-error {
  border-color: var(--danger);
}

.error-text {
  margin: 0;
  color: var(--danger);
  font-size: 12px;
  font-weight: 500;
}

.helper-text {
  margin: 0;
  color: var(--text-muted);
  font-size: 12px;
}
</style>
