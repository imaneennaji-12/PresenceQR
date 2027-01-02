<script setup>
import { useLangue } from '@/composables/langue'
import { ref, computed, onMounted } from 'vue'
import EnseignantLayout from './EnseignantLayout.vue'
import campusGroupes from '@/assets/admin/campus-groupes.jpg'
import i from './icones.js'

const { tr, locale } = useLangue()

defineOptions({ name: 'JustificationsEnseignant' })

const seances = ref([])
const seance = ref('')
const justifications = ref([])
const filtre = ref('en_attente')
const chargement = ref(false)
const erreur = ref('')
const succes = ref('')
const traitement = ref(null)
const commentaires = ref({})

const libelles = { en_attente: 'En attente', acceptee: 'Acceptée', refusee: 'Refusée' }
const onglets = [
  { valeur: 'en_attente', texte: 'En attente' },
  { valeur: 'acceptee', texte: 'Acceptées' },
  { valeur: 'refusee', texte: 'Refusées' },
  { valeur: 'toutes', texte: 'Toutes' },
]

const compter = (statut) => justifications.value.filter((j) => j.statut === statut).length
const statistiques = computed(() => ({
  attente: compter('en_attente'),
  acceptees: compter('acceptee'),
  refusees: compter('refusee'),
}))

const listeFiltree = computed(() =>
  justifications.value.filter((j) => filtre.value === 'toutes' || j.statut === filtre.value),
)

async function chargerSeances() {
  try {
    const rep = await fetch('/api/seances')
    if (!rep.ok) throw new Error()
    seances.value = await rep.json()
  } catch {
    erreur.value = tr(`Impossible de charger les séances.`)
  }
}

async function chargerJustifications() {
  if (!seance.value) return
  chargement.value = true
  erreur.value = ''
  try {
    const rep = await fetch(`/api/seances/${seance.value}/justifications`)
    if (!rep.ok) throw new Error()
    justifications.value = (await rep.json()).justifications ?? []
  } catch {
    justifications.value = []
    erreur.value = tr(`Impossible de charger les justifications.`)
  } finally {
    chargement.value = false
  }
}

function afficher() {
  succes.value = ''
  chargerJustifications()
}

async function traiter(j, statut) {
  if (!window.confirm(`${tr(statut === 'acceptee' ? 'Accepter' : 'Refuser')} ?`)) return

  traitement.value = j.id_justification
  erreur.value = ''
  succes.value = ''
  try {
    const rep = await fetch(`/api/seances/${seance.value}/justifications/${j.id_justification}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ statut, commentaire: commentaires.value[j.id_justification] || '' }),
    })
    const data = await rep.json()
    if (!rep.ok) throw new Error(data.message || tr(`Traitement impossible.`))
    await chargerJustifications()
    succes.value = data.message
  } catch (e) {
    erreur.value = e.message || tr(`Une erreur est survenue.`)
  } finally {
    traitement.value = null
  }
}

const dateFormatee = (date) => (date ? new Date(date).toLocaleString(locale.value) : '—')

onMounted(chargerSeances)
</script>

<template>
  <EnseignantLayout :titre="tr(`Justifications`)">
    <main>
      <section class="ens-banner" :style="{ backgroundImage: `url(${campusGroupes})` }">
        <div>
          <h2>{{ tr(`Gestion des justifications`) }}</h2>
          <p>{{ tr(`Consultez et traitez les demandes de justification d’absence de vos séances.`) }}</p>
        </div>
      </section>

      <section class="cartes trois">
        <article class="kpi">
          <span class="kpi-icone brand">
            <svg class="ico" viewBox="0 0 24 24"><path :d="i.horloge" /></svg>
          </span>
          <div class="kpi-corps">
            <strong>{{ statistiques.attente }}</strong>
            <span class="kpi-label">{{ tr(`En attente`) }}</span>
          </div>
        </article>

        <article class="kpi">
          <span class="kpi-icone ok">
            <svg class="ico" viewBox="0 0 24 24"><path :d="i.checkCircle" /></svg>
          </span>
          <div class="kpi-corps">
            <strong>{{ statistiques.acceptees }}</strong>
            <span class="kpi-label">{{ tr(`Acceptées`) }}</span>
          </div>
        </article>

        <article class="kpi">
          <span class="kpi-icone bad">
            <svg class="ico" viewBox="0 0 24 24"><path :d="i.xCircle" /></svg>
          </span>
          <div class="kpi-corps">
            <strong>{{ statistiques.refusees }}</strong>
            <span class="kpi-label">{{ tr(`Refusées`) }}</span>
          </div>
        </article>
      </section>

      <section class="bloc">
        <div class="tete">
          <div>
            <h2>{{ tr(`Sélectionner une séance`) }}</h2>
            <p class="sous">{{ tr(`Choisissez une séance pour consulter ses demandes.`) }}</p>
          </div>
        </div>
        <form class="ens-form-ligne" @submit.prevent="afficher">
          <label>
            {{ tr(`Séance`) }}
            <select v-model="seance" required>
              <option value="" disabled>{{ tr(`Choisir une séance`) }}</option>
              <option v-for="s in seances" :key="s.id" :value="String(s.id)">
                {{ s.nom }} ({{ new Date(s.debut).toLocaleDateString(locale) }})
              </option>
            </select>
          </label>
          <button type="submit" :disabled="chargement || !seance">
            {{ chargement ? tr(`Chargement...`) : tr(`Afficher`) }}
          </button>
        </form>
      </section>

      <p v-if="erreur" class="alerte" role="alert">{{ erreur }}</p>
      <p v-if="succes" class="succes" role="status">{{ succes }}</p>

      <section v-if="seance" class="bloc">
        <div class="tete">
          <div>
            <h2>{{ tr(`Demandes de justification`) }}</h2>
            <p class="sous tabular">{{ justifications.length }} {{ tr(`demande(s)`) }}</p>
          </div>
        </div>

        <div class="onglets">
          <button
            v-for="f in onglets"
            :key="f.valeur"
            type="button"
            :class="{ plein: filtre === f.valeur }"
            @click="filtre = f.valeur"
          >
            {{ tr(f.texte) }}
          </button>
        </div>

        <p v-if="chargement" class="vide">{{ tr(`Chargement des demandes...`) }}</p>
        <p v-else-if="!listeFiltree.length" class="vide">{{ tr(`Aucune demande dans cette catégorie.`) }}</p>

        <div v-else class="demande-liste">
          <div v-for="j in listeFiltree" :key="j.id_justification" class="demande" :class="j.statut">
            <div class="demande-tete">
              <strong>{{ j.nom_etudiant }}</strong>
              <span class="etat" :class="j.statut">
                {{ tr(libelles[j.statut]) }}
              </span>
            </div>

            <p>{{ j.motif }}</p>
            <small class="tabular">{{ tr(`Déposée le :`) }} {{ dateFormatee(j.date_depot) }}</small>

            <div v-if="j.commentaire_enseignant" class="reponse">
              <strong>{{ tr(`Commentaire :`) }}</strong> {{ j.commentaire_enseignant }}
            </div>

            <div v-if="j.statut === 'en_attente'" class="reponse">
              <label>
                {{ tr(`Commentaire de l'enseignant (facultatif)`) }}
                <textarea
                  v-model="commentaires[j.id_justification]"
                  :placeholder="tr(`Ajouter une remarque...`)"
                  rows="3"
                  maxlength="1000"
                ></textarea>
              </label>
            </div>

            <div v-if="j.statut === 'en_attente'" class="actions">
              <button class="plein btn-sm" :disabled="traitement !== null" @click="traiter(j, 'acceptee')">
                <svg class="ico" style="width: 0.9rem; height: 0.9rem" viewBox="0 0 24 24">
                  <path :d="i.check" />
                </svg>
                {{ tr(`Accepter`) }}
              </button>
              <button class="danger btn-sm" :disabled="traitement !== null" @click="traiter(j, 'refusee')">
                <svg class="ico" style="width: 0.9rem; height: 0.9rem" viewBox="0 0 24 24">
                  <path :d="i.xCircle" />
                </svg>
                {{ tr(`Refuser`) }}
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>
  </EnseignantLayout>
</template>