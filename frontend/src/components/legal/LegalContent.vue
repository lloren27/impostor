<template>
  <main class="page page--legal">
    <article class="legal-card" v-html="htmlContent" />
  </main>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { marked } from 'marked'

const props = defineProps<{
  src: () => Promise<{ default: string }>
}>()

const htmlContent = ref('')

onMounted(async () => {
  const md = await props.src()
  htmlContent.value = await marked.parse(md.default)
})
</script>

<style scoped>
.page--legal {
  display: flex;
  justify-content: center;
  padding: 2rem 1rem;
}

.legal-card {
  max-width: 820px;
  width: 100%;
  padding: 2rem;
  background: rgba(26, 41, 77, 0.9);
  color: #b4dc51;
  border-radius: 8px;
  line-height: 1.6;
}

.legal-card h1 {
  margin-top: 0;
}

.legal-card h2 {
  margin-top: 1.5rem;
}

/* Móviles muy pequeños (iPhone SE, 13 mini, etc. - 375px o menos) */
@media (max-width: 375px) {
  .page--legal {
    padding: 1.25rem 0.75rem;
  }

  .legal-card {
    padding: 1.25rem;
    border-radius: 6px;
    font-size: 0.9rem;
  }

  .legal-card h1 {
    font-size: 1.5rem;
  }

  .legal-card h2 {
    font-size: 1.25rem;
    margin-top: 1.25rem;
  }
}
</style>
