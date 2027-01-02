<script setup>
import { useTheme } from '@/composables/theme'
import { useLangue } from '@/composables/langue'

const { sombre } = useTheme()
const { langue } = useLangue()
</script>

<template>
  <button
    type="button"
    class="theme-switch"
    :aria-pressed="sombre"
    :aria-label="langue === 'fr' ? 'Mode sombre' : 'Dark mode'"
    :title="langue === 'fr' ? 'Mode sombre' : 'Dark mode'"
    @click="sombre = !sombre"
  >
    <span aria-hidden="true">{{ sombre ? '☀' : '☾' }}</span>
  </button>
</template>

<style>
button.theme-switch { flex: none; width: 36px; height: 36px; padding: 0; border-radius: 50%; border: 1px solid #8886; background: transparent; color: inherit; font-size: 1.1rem; line-height: 1; cursor: pointer; }
.theme-flottant { position: fixed; top: 14px; right: 14px; z-index: 20; }
</style>
