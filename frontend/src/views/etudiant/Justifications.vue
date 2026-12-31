<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import EtudiantLayout from './EtudiantLayout.vue'
import emptyDocsImg from '@/assets/etudiant/empty-docs.svg'
import i from './icones.js'

defineOptions({ name: 'JustificationsEtudiant' })

const route = useRoute()
const chargement = ref(true)
const occupe = ref(false)
const erreur = ref('')
const erreurForm = ref('')
const succes = ref('')
const justifications = ref([])
const absences = ref([])
const idSession = ref('')
const motif = ref('')

const libelle = { en_attente: 'En attente', acceptee: 'Acceptée', refusee: 'Refusée' }
const nbEnAttente = computed(() =>
  justifications.value.filter((j) => j.statut === 'en_attente').length,
)
const nbAcceptees = computed(() =>
  justifications.value.filter((j) => j.statut === 'acceptee').length,
)
const nbRefusees = computed(() =>
  justifications.value.filter((j) => j.statut === 'refusee').length,
)

const cartes = computed(() => [
  ['fichier', justifications.value.length, 'Total déposées', 'blue'],
  ['horloge', nbEnAttente.value, 'En attente', 'warn'],
  ['checkCircle', nbAcceptees.value, 'Acceptées', 'ok'],
  ['xCircle', nbRefusees.value, 'Refusées', 'bad'],
])

const classeStatut = (s) => (s === 'acceptee' ? 'ok' : s === 'en_attente' ? 'warn' : 'bad')

const formaterDateHeure = (iso) =>
  iso
    ? new Date(iso).toLocaleString('fr-FR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—'

async function charger() {
  chargement.value = true
  erreur.value = ''
  try {
    const r = await fetch('/api/etudiant/justifications', { credentials: 'include' })
    const data = await r.json().catch(() => ({}))
    if (!r.ok) {
      erreur.value = data.message || 'Impossible de charger les justifications.'
      return
    }
    justifications.value = data.justifications ?? []
    absences.value = data.absencesAJustifier ?? []
    const preselect = route.query.seance ? String(route.query.seance) : ''
    if (preselect && absences.value.some((a) => String(a.id) === preselect)) {
      idSession.value = preselect
    } else if (!absences.value.some((a) => String(a.id) === idSession.value)) {
      idSession.value = ''
    }
  } catch {
    erreur.value = 'Impossible de joindre le serveur.'
  } finally {
    chargement.value = false
  }
}

async function soumettre() {
  erreurForm.value = ''
  succes.value = ''
  if (!idSession.value) {
    erreurForm.value = 'Sélectionnez la séance concernée.'
    return
  }
  const propre = motif.value.trim()
  if (propre.length < 5) {
    erreurForm.value = 'Décrivez le motif en au moins 5 caractères.'
    return
  }
  occupe.value = true
  try {
    const r = await fetch('/api/etudiant/justifications', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idSession: Number(idSession.value), motif: propre }),
    })
    const data = await r.json().catch(() => ({}))
    if (!r.ok) {
      erreurForm.value = data.message || 'Envoi impossible.'
      return
    }
    succes.value = data.message || 'Justification transmise.'
    motif.value = ''
    idSession.value = ''
    await charger()
  } catch {
    erreurForm.value = 'Impossible de joindre le serveur.'
  } finally {
    occupe.value = false
  }
}

onMounted(charger)
</script>

<template>
  <EtudiantLayout titre="Justifications">
    <main>
      <section class="etu-page-head">
        <div>
          <h1>Justifications d’absence</h1>
          <p>Déposez un motif sur une séance clôturée et suivez la décision de l’enseignant.</p>
        </div>
        <span class="etu-chip tabular">{{ absences.length }} absence(s) à justifier</span>
      </section>

      <p v-if="erreur" class="etu-alert bad" role="alert">{{ erreur }}</p>

      <section class="etu-kpis four">
        <article v-for="[icone, valeur, texte, teinte] in cartes" :key="texte" class="etu-kpi">
          <div class="etu-kpi-top">
            <span class="etu-kpi-label">{{ texte }}</span>
            <span class="etu-kpi-ico" :class="teinte">
              <svg class="ico" viewBox="0 0 24 24"><path :d="i[icone]" /></svg>
            </span>
          </div>
          <strong class="etu-kpi-val">{{ valeur }}</strong>
        </article>
      </section>

      <div class="etu-grid-2">
        <section class="etu-card">
          <div class="etu-card-head">
            <div>
              <h2>Déposer une justification</h2>
              <p>Sélectionnez une absence clôturée et expliquez brièvement le motif.</p>
            </div>
          </div>

          <div v-if="chargement" class="etu-skeleton tall"></div>

          <div v-else-if="!absences.length" class="etu-empty">
            <img :src="emptyDocsImg" alt="" />
            <strong>Aucune absence non justifiée</strong>
            <p>Bravo ! Toutes vos séances clôturées sont soit présentes, soit déjà justifiées.</p>
          </div>

          <form v-else class="etu-form" @submit.prevent="soumettre">
            <div class="etu-field">
              <label for="justif-seance">Séance concernée</label>
              <select id="justif-seance" v-model="idSession" required>
                <option value="" disabled>Choisir une absence…</option>
                <option v-for="a in absences" :key="a.id" :value="String(a.id)">
                  {{ a.module }} — {{ a.nom }} ({{ formaterDateHeure(a.debut) }})
                </option>
              </select>
            </div>

            <div class="etu-field">
              <div class="etu-field-head">
                <label for="justif-motif">Motif de l’absence</label>
                <small>{{ motif.length }} / 1000</small>
              </div>
              <textarea
                id="justif-motif"
                v-model="motif"
                maxlength="1000"
                placeholder="Ex. Rendez-vous médical, certificat déposé auprès de la scolarité…"
                required
              ></textarea>
              <div class="etu-meter">
                <i :style="{ width: `${Math.min(100, (motif.length / 1000) * 100)}%` }"></i>
              </div>
            </div>

            <p v-if="erreurForm" class="etu-alert bad" role="alert">{{ erreurForm }}</p>
            <p v-if="succes" class="etu-alert ok" role="status">{{ succes }}</p>

            <div class="etu-actions-row" style="margin-top: 0.2rem">
              <button class="btn-primary" :disabled="occupe">
                <svg class="ico" viewBox="0 0 24 24"><path :d="i.check" /></svg>
                {{ occupe ? 'Envoi…' : 'Envoyer la justification' }}
              </button>
            </div>
          </form>
        </section>

        <section class="etu-card">
          <div class="etu-card-head">
            <div>
              <h2>Suivi de mes demandes</h2>
              <p>Historique complet et commentaires de vos enseignants.</p>
            </div>
            <span class="etu-chip tabular">{{ justifications.length }}</span>
          </div>

          <div v-if="chargement" class="etu-skeleton tall"></div>

          <div v-else-if="!justifications.length" class="etu-empty">
            <img :src="emptyDocsImg" alt="" />
            <strong>Aucune demande déposée</strong>
            <p>Vos prochaines justifications apparaîtront ici avec leur statut en temps réel.</p>
          </div>

          <div v-else class="etu-req-list">
            <div
              v-for="j in justifications"
              :key="j.id"
              class="etu-req-card"
              :class="j.statut"
            >
              <div class="etu-req-head">
                <strong>{{ j.module }} · {{ j.nom_session }}</strong>
                <span class="pill" :class="classeStatut(j.statut)">
                  {{ libelle[j.statut] ?? j.statut }}
                </span>
              </div>
              <p>{{ j.motif }}</p>
              <small class="tabular">
                Séance du {{ formaterDateHeure(j.debut) }} · Déposée le {{ formaterDateHeure(j.date_depot) }}
              </small>
              <div v-if="j.commentaire || j.date_traitement" class="etu-reply">
                <strong>{{ j.enseignant }} :</strong> {{ j.commentaire || 'Aucun commentaire.' }}
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  </EtudiantLayout>
</template>
