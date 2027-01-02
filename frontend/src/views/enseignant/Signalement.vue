<script setup>
import EnseignantLayout from './EnseignantLayout.vue'
import SignalementSalle from '@/components/SignalementSalle.vue'

defineOptions({ name: 'SignalementEnseignant' })
</script>

<template>
  <EnseignantLayout titre="Signaler un problème">
    <main>
      <SignalementSalle />
    </main>
  </EnseignantLayout>
</template>
