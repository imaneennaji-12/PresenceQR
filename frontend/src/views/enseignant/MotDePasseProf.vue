<script setup>
import FormMotDePasse from '@/components/FormMotDePasse.vue'
import { useLangue } from '@/composables/langue'
import EnseignantLayout from './EnseignantLayout.vue'

const { tr } = useLangue()
</script>

<template>
  <EnseignantLayout :titre="tr('Changer le mot de passe')">
    <FormMotDePasse />
  </EnseignantLayout>
</template>
