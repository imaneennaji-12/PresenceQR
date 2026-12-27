<script setup>
import EnseignantLayout from './EnseignantLayout.vue'
import { reactive, ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
const router = useRouter()

const seance = reactive({ id_module: '', id_groupe: '', nom: '', date: '', debut: '', fin: '', delai: 10, seuil: 15 })
const message = ref('')
const modules = ref([])
const groupes = ref([])

onMounted(async () => {
  try {
    const rep = await fetch('/api/seances/options')
    if (!rep.ok) throw new Error()
    const data = await rep.json()
    modules.value = data.modules
    groupes.value = data.groupes
  } catch {
    message.value = 'Impossible de charger les modules et les groupes.'
  }
})

async function creer() {
  try {
    const rep = await fetch('/api/seances', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(seance),
    })
    const data = await rep.json()
    if (!rep.ok) return (message.value = data.message)
    const ouverture = await fetch(`/api/seances/${data.id}/ouvrir`, { method: 'POST' })
    if (!ouverture.ok) throw new Error()
    router.push(`/prof/qr/${data.id}`)
  } catch {
    message.value = 'Erreur : vérifie que le backend est lancé.'
  }
}
</script>

<template>
  <EnseignantLayout titre="Nouvelle séance">
    <main>

  <form @submit.prevent="creer">
    <label>Nom de la séance <input v-model="seance.nom" required></label>
    <label>Module
      <select v-model="seance.id_module" required>
        <option v-for="m in modules" :key="m.id_module" :value="m.id_module">{{ m.nom_module }}</option>
      </select>
    </label>
    <label>Groupe
      <select v-model="seance.id_groupe" required>
        <option v-for="g in groupes" :key="g.id_groupe" :value="g.id_groupe">{{ g.nom_groupe }}</option>
      </select>
    </label>
    <label>Date <input type="date" v-model="seance.date" required></label>
    <label>Début <input type="time" v-model="seance.debut" required></label>
    <label>Fin <input type="time" v-model="seance.fin" required></label>
    <label>Délai de grâce (min) <input type="number" min="0" v-model.number="seance.delai" required></label>
    <label>Seuil de retard (min) <input type="number" min="0" v-model.number="seance.seuil" required></label>
    <button type="submit">Créer la séance</button>
  </form>
  <p>{{ message }}</p>
    </main>
  </EnseignantLayout>
</template>