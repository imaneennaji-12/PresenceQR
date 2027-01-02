<script setup>
import FormMotDePasse from '@/components/FormMotDePasse.vue'
import { useLangue } from '@/composables/langue'
import EtudiantLayout from './EtudiantLayout.vue'

const { tr } = useLangue()
</script>

<template>
  <EtudiantLayout :titre="tr('Changer le mot de passe')">
    <FormMotDePasse />
  </EtudiantLayout>
</template>
