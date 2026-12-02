<script setup lang="ts">
interface Props {
  title: string;
  canonicalUrl: string;
}

const props = defineProps<Props>();

function shareNetwork(network: 'linkedin' | 'x') {
  const url = encodeURIComponent(props.canonicalUrl);
  const text = encodeURIComponent(props.title);
  if (network === 'linkedin') {
    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${url}`, '_blank', 'noopener,noreferrer');
  } else {
    window.open(`https://x.com/intent/post?text=${text}&url=${url}`, '_blank', 'noopener,noreferrer');
  }
}
</script>

<template>
  <div class="share-group" aria-label="Bagikan karya">
    <span class="share-label">Bagikan:</span>
    <button type="button" class="share-btn share-linkedin" @click="shareNetwork('linkedin')" aria-label="Bagikan ke LinkedIn">
      LinkedIn
    </button>
    <button type="button" class="share-btn share-x" @click="shareNetwork('x')" aria-label="Bagikan ke X">
      X
    </button>
  </div>
</template>

<style scoped>
.share-group {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 6px;
}
.share-label {
  font-size: 13px;
  color: var(--text-secondary);
  font-weight: 600;
}
.share-btn {
  padding: 6px 12px;
  border-radius: var(--radius-md);
  border: none;
  font-size: 13px;
  font-weight: 600;
  color: #fff;
  cursor: pointer;
}
.share-linkedin {
  background-color: #0077b5;
}
.share-x {
  background-color: #000;
}
@media (hover: hover) {
  .share-btn:hover {
    opacity: 0.9;
  }
}
</style>
