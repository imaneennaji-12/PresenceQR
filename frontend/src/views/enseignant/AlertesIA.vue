<script setup>
import { ref } from 'vue'
import { useLangue } from '@/composables/langue'

const props = defineProps({ id: { type: String, required: true } })
const { tr } = useLangue()
const data = ref(null)
const erreur = ref(false)

async function charger(e) {
  if (!e.target.open) return
  const rep = await fetch(`/api/seances/${props.id}/alertes`).catch(() => null)
  erreur.value = !rep?.ok
  if (rep?.ok) data.value = await rep.json()
}
</script>

<template>
  <details class="bloc" @toggle="charger">
    <summary>{{ tr(`Étudiants à surveiller (IA)`) }}</summary>
    <p class="sous">{{ tr(`Estimation indicative, à ne pas projeter ni utiliser pour sanctionner.`) }}</p>
    <p v-if="erreur || data?.disponible === false" class="alerte">{{ tr(`Alertes indisponibles.`) }}</p>
    <p v-else-if="data && !data.etudiants.length" class="vide">{{ tr(`Aucune alerte.`) }}</p>
    <ul v-else-if="data" class="seuil-liste">
      <li v-for="e in data.etudiants" :key="e.id">
        <span>{{ e.nom }}</span>
        <small>{{ tr(e.explication) }}</small>
      </li>
    </ul>
  </details>
</template>