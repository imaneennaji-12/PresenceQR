<script setup>
import { useLangue } from '@/composables/langue'
import EnseignantLayout from './EnseignantLayout.vue'
import { ref, computed, onMounted } from 'vue'
import campusGroupes from '@/assets/admin/campus-groupes.jpg'
import i from './icones.js'

const { tr, locale } = useLangue()

defineOptions({ name: 'BilanEnseignant' })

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
    erreur.value = tr(`Impossible de charger les modules et les groupes.`)
  }
})

async function afficher() {
  try {
    bilan.value = await lire(`/api/seances/bilan?module=${module.value}&groupe=${groupe.value}`)
    erreur.value = ''
  } catch {
    bilan.value = null
    erreur.value = tr(`Impossible de charger le bilan.`)
  }
}
</script>

<template>
  <EnseignantLayout :titre="tr(`Bilan d'assiduité`)">
    <main>
      <section class="ens-banner" :style="{ backgroundImage: `url(${campusGroupes})` }">
        <div>
          <h2>{{ tr(`Bilan d’assiduité`) }}</h2>
          <p>{{ tr(`Analysez les taux de présence par séance et identifiez les étudiants sous le seuil.`) }}</p>
        </div>
      </section>

      <section class="bloc">
        <form class="ens-form-ligne" @submit.prevent="afficher">
          <label>
            {{ tr(`Module`) }}
            <select v-model="module" required>
              <option v-for="m in modules" :key="m.id_module" :value="m.id_module">{{ m.nom_module }}</option>
            </select>
          </label>
          <label>
            {{ tr(`Groupe`) }}
            <select v-model="groupe" required>
              <option v-for="g in groupes" :key="g.id_groupe" :value="g.id_groupe">{{ g.nom_groupe }}</option>
            </select>
          </label>
          <button type="submit">
            <svg class="ico" viewBox="0 0 24 24"><path :d="i.bilan" /></svg>
            {{ tr(`Afficher`) }}
          </button>
        </form>
      </section>

      <p v-if="erreur" class="alerte" role="alert">{{ erreur }}</p>

      <p v-if="bilan && !bilan.seances.length" class="vide">{{ tr(`Aucune séance terminée.`) }}</p>

      <template v-else-if="bilan">
        <section class="bloc">
          <div class="tete">
            <div>
              <h2>{{ tr(`Taux de présence par séance`) }}</h2>
              <p class="sous">{{ bilan.seances.length }} {{ tr(`séance(s) terminée(s)`) }}</p>
            </div>
          </div>

          <div class="graphique">
            <div v-for="s in bilan.seances" :key="s.id" class="colonne">
              <span class="tabular">{{ s.taux }} %</span>
              <div class="zone">
                <div class="remplissage" :style="{ height: s.taux + '%' }"></div>
              </div>
              <span class="nom" :title="s.nom">{{ s.nom }}</span>
            </div>
          </div>
        </section>

        <section class="bloc">
          <div class="tete">
            <div>
              <h2>{{ tr(`Par étudiant`) }}</h2>
              <p class="sous">{{ bilan.etudiants.length }} {{ tr(`étudiant(s) suivi(s)`) }}</p>
            </div>
          </div>

          <div class="defile">
            <table>
              <thead>
                <tr>
                  <th>{{ tr(`Nom`) }}</th>
                  <th>{{ tr(`Séances`) }}</th>
                  <th>{{ tr(`Présences`) }}</th>
                  <th>{{ tr(`Taux`) }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="e in bilan.etudiants" :key="e.id">
                  <td><strong>{{ e.nom }}</strong></td>
                  <td class="tabular">{{ e.total }}</td>
                  <td class="tabular">{{ e.presences }}</td>
                  <td>
                    <span class="etat" :class="e.taux < seuil ? 'absent' : 'present'">
                      {{ e.taux }} %
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section class="bloc">
          <div class="tete">
            <div>
              <h2>{{ tr(`Étudiants sous le seuil`) }}</h2>
              <p class="sous">{{ tr(`Surveillance des absences répétées`) }}</p>
            </div>
            <label style="flex-direction: row; align-items: center; gap: 0.6rem; min-width: auto">
              {{ tr(`Seuil (%)`) }}
              <input v-model.number="seuil" type="number" min="0" max="100" style="width: 5.5rem" />
            </label>
          </div>

          <ul v-if="sousSeuil.length" class="seuil-liste">
            <li v-for="e in sousSeuil" :key="e.id">
              <span>{{ e.nom }}</span>
              <strong>{{ e.taux }} %</strong>
            </li>
          </ul>
          <p v-else class="succes">{{ tr(`Aucun étudiant sous le seuil.`) }}</p>
        </section>
      </template>
    </main>
  </EnseignantLayout>
</template>