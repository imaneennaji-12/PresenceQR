<script setup>
import { ref, computed, onMounted } from 'vue'
import EnseignantLayout from './EnseignantLayout.vue'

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
    erreur.value = 'Impossible de charger les séances.'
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
    erreur.value = 'Impossible de charger les justifications.'
  } finally {
    chargement.value = false
  }
}

function afficher() {
  succes.value = ''
  chargerJustifications()
}

async function traiter(j, statut) {
  const action = statut === 'acceptee' ? 'accepter' : 'refuser'
  if (!window.confirm(`Voulez-vous vraiment ${action} cette justification ?`)) return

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
    if (!rep.ok) throw new Error(data.message || 'Traitement impossible.')
    await chargerJustifications()
    succes.value = data.message
  } catch (e) {
    erreur.value = e.message || 'Une erreur est survenue.'
  } finally {
    traitement.value = null
  }
}

const dateFormatee = (date) => (date ? new Date(date).toLocaleString('fr-FR') : '—')

onMounted(chargerSeances)
</script>

<template>
  <EnseignantLayout titre="Gestion des justifications">
    <main>
      <div class="tete">
        <div>
          <h2>Gestion des justifications</h2>
          <p>Consultez et traitez les demandes de justification d'absence.</p>
        </div>
      </div>

      <section class="cartes">
        <article class="c2"><span>◷</span> En attente <strong>{{ statistiques.attente }}</strong></article>
        <article class="c5"><span>✓</span> Acceptées <strong>{{ statistiques.acceptees }}</strong></article>
        <article class="c4"><span>✕</span> Refusées <strong>{{ statistiques.refusees }}</strong></article>
      </section>

      <section class="bloc">
        <h2>Sélectionner une séance</h2>
        <p>Choisissez une séance pour consulter ses demandes.</p>
        <form @submit.prevent="afficher">
          <label>
            Séance
            <select v-model="seance" required>
              <option value="" disabled>Choisir une séance</option>
              <option v-for="s in seances" :key="s.id" :value="String(s.id)">
                {{ s.nom }} ({{ new Date(s.debut).toLocaleDateString('fr-FR') }})
              </option>
            </select>
          </label>
          <button type="submit" :disabled="chargement || !seance">
            {{ chargement ? 'Chargement...' : 'Afficher' }}
          </button>
        </form>
      </section>

      <p v-if="erreur" class="alerte">{{ erreur }}</p>
      <p v-if="succes" class="succes">{{ succes }}</p>

      <section v-if="seance" class="bloc">
        <div class="tete">
          <div>
            <h2>Demandes de justification</h2>
            <p>{{ justifications.length }} demande(s)</p>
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
            {{ f.texte }}
          </button>
        </div>

        <p v-if="chargement">Chargement des demandes...</p>
        <p v-else-if="!listeFiltree.length">Aucune demande dans cette catégorie.</p>

        <div v-else>
          <div v-for="j in listeFiltree" :key="j.id_justification" class="demande">
            <div class="demande-tete">
              <strong>{{ j.nom_etudiant }}</strong>
              <span class="etat" :class="{ attente: j.statut === 'en_attente', non: j.statut === 'refusee' }">
                {{ libelles[j.statut] }}
              </span>
            </div>

            <p>{{ j.motif }}</p>
            <small>Déposée le : {{ dateFormatee(j.date_depot) }}</small>

            <div v-if="j.commentaire_enseignant" class="reponse">
              <strong>Commentaire :</strong> {{ j.commentaire_enseignant }}
            </div>

            <div v-if="j.statut === 'en_attente'" class="reponse">
              <label>
                Commentaire de l'enseignant (facultatif)
                <textarea
                  v-model="commentaires[j.id_justification]"
                  placeholder="Ajouter une remarque..."
                  rows="3"
                  maxlength="1000"
                ></textarea>
              </label>
            </div>

            <div v-if="j.statut === 'en_attente'" class="actions">
              <button class="plein" :disabled="traitement !== null" @click="traiter(j, 'acceptee')">Accepter</button>
              <button :disabled="traitement !== null" @click="traiter(j, 'refusee')">Refuser</button>
            </div>
          </div>
        </div>
      </section>
    </main>
  </EnseignantLayout>
</template>