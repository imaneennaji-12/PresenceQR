<script setup>
import EnseignantLayout from './EnseignantLayout.vue'
import { ref, computed, onMounted } from 'vue'

const modules = ref([])
const groupes = ref([])
const module = ref('')
const groupe = ref('')
const seuil = ref(75)
const bilan = ref(null)
const erreur = ref('')

const sousSeuil = computed(() => bilan.value?.etudiants.filter((e) => e.taux < seuil.value) ?? [])

async function lire(url) {
  const rep = await fetch(url)
  if (!rep.ok) throw new Error()
  return rep.json()
}

onMounted(async () => {
  try {
    const data = await lire('/api/seances/options')
    modules.value = data.modules
    groupes.value = data.groupes
  } catch {
    erreur.value = 'Impossible de charger les modules et les groupes.'
  }
})

async function afficher() {
  try {
    bilan.value = await lire(`/api/seances/bilan?module=${module.value}&groupe=${groupe.value}`)
    erreur.value = ''
  } catch {
    bilan.value = null
    erreur.value = 'Impossible de charger le bilan.'
  }
}
</script>

<template>
  <EnseignantLayout titre="Bilan d'assiduité">
    <main>

    <form @submit.prevent="afficher">
      <label>Module
        <select v-model="module" required>
          <option v-for="m in modules" :key="m.id_module" :value="m.id_module">{{ m.nom_module }}</option>
        </select>
      </label>
      <label>Groupe
        <select v-model="groupe" required>
          <option v-for="g in groupes" :key="g.id_groupe" :value="g.id_groupe">{{ g.nom_groupe }}</option>
        </select>
      </label>
      <button type="submit">Afficher</button>
    </form>
    <p v-if="erreur">{{ erreur }}</p>

    <p v-if="bilan && !bilan.seances.length">Aucune séance terminée.</p>
    <template v-else-if="bilan">
      <h2>Taux de présence par séance</h2>
      <div class="graphique bloc">
        <div v-for="s in bilan.seances" :key="s.id" class="colonne">
          <span>{{ s.taux }} %</span>
          <div class="zone"><div class="remplissage" :style="{ height: s.taux + '%' }"></div></div>
          <span>{{ s.nom }}</span>
        </div>
      </div>

      <h2>Par étudiant</h2>
      <div class="defile">
<table>
        <thead><tr><th>Nom</th><th>Séances</th><th>Présences</th><th>Taux</th></tr></thead>
        <tbody>
          <tr v-for="e in bilan.etudiants" :key="e.id">
            <td>{{ e.nom }}</td><td>{{ e.total }}</td><td>{{ e.presences }}</td><td>{{ e.taux }} %</td>
          </tr>
        </tbody>
      </table>
</div>

      <h2>Sous le seuil</h2>
      <label>Seuil (%) <input type="number" min="0" max="100" v-model.number="seuil"></label>
      <ul>
        <li v-for="e in sousSeuil" :key="e.id">{{ e.nom }} : {{ e.taux }} %</li>
      </ul>
      <p v-if="!sousSeuil.length">Aucun étudiant sous le seuil.</p>
    </template>
    </main>
  </EnseignantLayout>
</template>