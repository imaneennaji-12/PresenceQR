<script setup>
import { useLangue } from '@/composables/langue'

const { langue, langues, changerLangue } = useLangue()
</script>

<template>
  <div class="language-switch" role="group" aria-label="Langue / Language">
    <button
      v-for="code in langues"
      :key="code"
      type="button"
      :aria-pressed="langue === code"
      :aria-label="code === 'fr' ? 'Français' : 'English'"
      @click="changerLangue(code)"
    >
      {{ code === 'fr' ? 'FR' : 'EN' }}
    </button>
  </div>
</template>

<style scoped>
.language-switch {
  display: inline-flex;
  align-items: center;
  gap: 0.18rem;
  padding: 0.22rem;
  border: 1px solid #e7e1dc;
  border-radius: 0.7rem;
  background: #f8f6f4;
}
.language-switch button {
  min-width: 2.25rem;
  padding: 0.38rem 0.55rem;
  border: 0;
  border-radius: 0.48rem;
  background: transparent;
  color: #77716c;
  font: 700 0.72rem/1 Manrope, 'Segoe UI', sans-serif;
  letter-spacing: 0.04em;
  cursor: pointer;
  transition: color 0.16s ease, background 0.16s ease, box-shadow 0.16s ease;
}
.language-switch button:hover { color: #222020; }
.language-switch button[aria-pressed='true'] {
  background: #fff;
  color: #a5551b;
  box-shadow: 0 1px 4px #22202018;
}
.language-switch button:focus-visible { outline: 2px solid #c76f37; outline-offset: 2px; }
</style>
