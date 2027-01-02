<script setup>
import FormMotDePasse from '@/components/FormMotDePasse.vue'
import { useLangue } from '@/composables/langue'
import AdminLayout from './AdminLayout.vue'

const { tr } = useLangue()
</script>

<template>
  <AdminLayout :titre="tr('Changer le mot de passe')">
    <FormMotDePasse />
  </AdminLayout>
</template>
