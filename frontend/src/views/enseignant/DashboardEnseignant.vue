<script setup>
import EnseignantLayout from './EnseignantLayout.vue'
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { creerFeuille, lireLogos } from './feuillePdf.js'
import urlPolice from '@/assets/fonts/Amiri-Regular.ttf?url'

const seances = ref([])
const erreur = ref('')
const router = useRouter()
const aujourdhui = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
const prochaine = computed(() =>
  seances.value.filter((s) => s.statut !== 'cloturee' && new Date(s.fin) > new Date())
    .sort((a, b) => new Date(a.debut) - new Date(b.debut))[0],
)

async function commencer(s) {
  if (s.statut === 'brouillon') {
    const rep = await fetch(`/api/seances/${s.id}/ouvrir`, { method: 'POST' })
    if (!rep.ok) return (erreur.value = "Impossible d'ouvrir la séance.")
  }
  router.push(`/prof/qr/${s.id}`)
}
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
    const doc = creerFeuille(s, data, await lirePolice(), await lireLogos())
    doc.save(`presence-seance-${s.id}.pdf`)
    erreur.value = ''
  } catch {
    erreur.value = "Impossible d'exporter la feuille."
  }
}
</script>

<template>
  <EnseignantLayout>
    <main>
      <div class="entete">
        <div><h1>Bonjour, Professeur</h1><p>{{ aujourdhui }}</p></div>
        <router-link class="bouton" to="/prof/seance">+ Nouvelle séance</router-link>
      </div>
      <p v-if="erreur" class="alerte">{{ erreur }}</p>
      <section v-if="prochaine" class="bloc prochaine">
        <div>
          <small>{{ prochaine.statut === 'ouverte' ? 'Appel en cours' : 'Prochaine séance' }} · {{ heure(prochaine.debut) }} à {{ heure(prochaine.fin) }}</small>
          <h2>{{ prochaine.nom }}</h2>
          <span class="discret">{{ prochaine.module }} · Groupe {{ prochaine.groupe }}</span>
        </div>
        <button class="plein" @click="commencer(prochaine)">{{ prochaine.statut === 'ouverte' ? "Reprendre l'appel" : "Commencer l'appel" }}</button>
      </section>
      <h2>Mes séances</h2>
      <div class="defile">
        <table>
          <thead><tr><th>Séance</th><th>Date</th><th>Groupe</th><th>Statut</th><th>Feuille</th></tr></thead>
          <tbody>
            <tr v-for="s in seances" :key="s.id">
              <td><router-link :to="`/prof/qr/${s.id}`">{{ s.nom }}</router-link></td>
              <td>{{ jour(s.debut) }}</td>
              <td>{{ s.groupe }}</td>
              <td><span class="etat" :class="s.statut">{{ statuts[s.statut] ?? s.statut }}</span></td>
              <td><button @click="exporter(s)">PDF</button></td>
            </tr>
          </tbody>
        </table>
      </div>
    </main>
  </EnseignantLayout>
</template>