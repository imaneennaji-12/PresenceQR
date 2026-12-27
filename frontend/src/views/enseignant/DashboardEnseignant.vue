<script setup>
import EnseignantLayout from './EnseignantLayout.vue'
import { ref, onMounted } from 'vue'
import { creerFeuille } from './feuillePdf.js'
import urlPolice from '@/assets/fonts/Amiri-Regular.ttf?url'

const seances = ref([])
const erreur = ref('')
const statuts = { brouillon: 'Brouillon', ouverte: 'Ouverte', cloturee: 'Clôturée' }

const jour = (d) => new Date(d).toLocaleDateString('fr-FR')
const heure = (d) => new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })

onMounted(async () => {
  try {
    const rep = await fetch('/api/seances')
    if (!rep.ok) throw new Error()
    seances.value = await rep.json()
  } catch {
    erreur.value = 'Impossible de charger les séances.'
  }
})

// Police arabe embarquée dans l'application, convertie pour le PDF
async function lirePolice() {
  const rep = await fetch(urlPolice)
  if (!rep.ok) throw new Error()
  let texte = ''
  for (const o of new Uint8Array(await rep.arrayBuffer())) texte += String.fromCharCode(o)
  return window.btoa(texte)
}

async function exporter(s) {
  try {
    const rep = await fetch(`/api/seances/${s.id}/presences`)
    if (!rep.ok) throw new Error()
    const data = await rep.json()
    const doc = creerFeuille(s, data, await lirePolice())
    doc.save(`presence-seance-${s.id}.pdf`)
    erreur.value = ''
  } catch {
    erreur.value = "Impossible d'exporter la feuille."
  }
}
</script>

<template>
  <EnseignantLayout titre="Mes séances">
    <main>

    <p v-if="erreur">{{ erreur }}</p>
    <div class="defile">
<table>
      <thead>
        <tr><th>Séance</th><th>Module</th><th>Groupe</th><th>Date</th><th>Statut</th><th>Actions</th></tr>
      </thead>
      <tbody>
        <tr v-for="s in seances" :key="s.id">
          <td>{{ s.nom }}</td>
          <td>{{ s.module }}</td>
          <td>{{ s.groupe }}</td>
          <td>{{ jour(s.debut) }} {{ heure(s.debut) }}</td>
          <td><span class="etat" :class="s.statut">{{ statuts[s.statut] ?? s.statut }}</span></td>
          <td>
            <router-link :to="`/prof/qr/${s.id}`">Voir</router-link>
            <button @click="exporter(s)">PDF</button>
          </td>
        </tr>
      </tbody>
    </table>
</div>
    </main>
  </EnseignantLayout>
</template>