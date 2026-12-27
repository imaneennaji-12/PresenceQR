<script setup>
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
  <main>
    <h1>Bilan d'assiduité</h1>
    <router-link to="/prof">Mes séances</router-link>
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
      <div class="graphique">
        <div v-for="s in bilan.seances" :key="s.id" class="colonne">
          <span>{{ s.taux }} %</span>
          <div class="zone"><div class="barre" :style="{ height: s.taux + '%' }"></div></div>
          <span>{{ s.nom }}</span>
        </div>
      </div>

      <h2>Par étudiant</h2>
      <table>
        <thead><tr><th>Nom</th><th>Séances</th><th>Présences</th><th>Taux</th></tr></thead>
        <tbody>
          <tr v-for="e in bilan.etudiants" :key="e.id">
            <td>{{ e.nom }}</td><td>{{ e.total }}</td><td>{{ e.presences }}</td><td>{{ e.taux }} %</td>
          </tr>
        </tbody>
      </table>

      <h2>Sous le seuil</h2>
      <label>Seuil (%) <input type="number" min="0" max="100" v-model.number="seuil"></label>
      <ul>
        <li v-for="e in sousSeuil" :key="e.id">{{ e.nom }} : {{ e.taux }} %</li>
      </ul>
      <p v-if="!sousSeuil.length">Aucun étudiant sous le seuil.</p>
    </template>
  </main>
</template>

<style scoped>
main {
  max-width: 900px;
  margin: 0 auto;
  padding: 24px;
  font-family: system-ui, sans-serif;
  color: #1f2937;
}
h1 { color: #3730a3; margin-bottom: 8px; }
h2 { font-size: 1.1rem; margin: 28px 0 12px; }
a { color: #4f46e5; font-weight: 600; }

form, .graphique, table, ul {
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.08);
}
form { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 16px; padding: 16px; margin: 16px 0; }
label { display: flex; flex-direction: column; gap: 4px; font-weight: 600; }
select, input { padding: 8px; border: 1px solid #c7d2fe; border-radius: 8px; font-size: 1rem; }
button {
  padding: 10px 20px;
  border: 0;
  border-radius: 8px;
  background: #4f46e5;
  color: #fff;
  font-weight: 600;
  cursor: pointer;
}
button:hover { background: #3730a3; }

.graphique { display: flex; gap: 20px; overflow-x: auto; padding: 16px; }
.colonne { display: flex; flex-direction: column; align-items: center; gap: 6px; min-width: 70px; }
.zone { height: 160px; width: 40px; display: flex; align-items: flex-end; background: #eef2ff; border-radius: 8px; }
.barre { width: 100%; background: linear-gradient(#818cf8, #4f46e5); border-radius: 8px; }

table { width: 100%; border-collapse: collapse; overflow: hidden; }
th { background: #4f46e5; color: #fff; text-align: left; }
th, td { padding: 10px 14px; }
tbody tr:nth-child(even) { background: #f5f7ff; }

ul { list-style: none; padding: 0; margin-top: 12px; }
li { padding: 10px 14px; border-left: 4px solid #dc2626; color: #991b1b; }
</style>