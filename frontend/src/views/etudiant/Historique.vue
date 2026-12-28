<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import EtudiantLayout from './EtudiantLayout.vue'
import emptyDocsImg from '@/assets/etudiant/empty-docs.svg'
import i from './icones.js'

defineOptions({ name: 'HistoriqueEtudiant' })

const router = useRouter()
const chargement = ref(true)
const erreur = ref('')
const modules = ref([])
const historique = ref([])
const resume = ref({ total: 0, presents: 0, retards: 0, absences: 0, taux: null })
const moduleFiltre = ref('')
const statutFiltre = ref('tous')

const onglets = { tous: 'Tous', present: 'Présent', retard: 'En retard', absent: 'Absent' }
const libelleStatut = { present: 'Présent', retard: 'En retard', absent: 'Absent' }
const libelleOrigine = { qr: 'QR code', code_court: 'Code court', manuel: 'Manuelle' }
const libelleJustif = { en_attente: 'En attente', acceptee: 'Acceptée', refusee: 'Refusée' }

const cartes = computed(() => [
  ['rapports', resume.value.taux === null ? '—' : `${resume.value.taux} %`, 'Taux de présence', 'blue'],
  ['checkCircle', resume.value.presents, 'Présences', 'ok'],
  ['horloge', resume.value.retards, 'Retards', 'warn'],
  ['xCircle', resume.value.absences, 'Absences', 'bad'],
])

const formaterDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })
    : '—'
const formaterHeure = (iso) =>
  iso ? new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '—'

const classeStatut = (statut) =>
  statut === 'present' ? 'ok' : statut === 'retard' ? 'warn' : 'bad'
const classeJustif = (statut) =>
  statut === 'acceptee' ? 'ok' : statut === 'en_attente' ? 'warn' : 'bad'

async function charger() {
  chargement.value = true
  erreur.value = ''
  try {
    const params = new URLSearchParams()
    if (moduleFiltre.value) params.set('module', moduleFiltre.value)
    if (statutFiltre.value !== 'tous') params.set('statut', statutFiltre.value)
    const qs = params.toString() ? `?${params.toString()}` : ''
    const r = await fetch(`/api/etudiant/historique${qs}`, { credentials: 'include' })
    const data = await r.json().catch(() => ({}))
    if (!r.ok) {
      erreur.value = data.message || 'Impossible de charger l’historique.'
      return
    }
    modules.value = data.modules ?? []
    resume.value = data.resume ?? { total: 0, presents: 0, retards: 0, absences: 0, taux: null }
    historique.value = data.historique ?? []
  } catch {
    erreur.value = 'Impossible de joindre le serveur.'
  } finally {
    chargement.value = false
  }
}

onMounted(charger)
watch([moduleFiltre, statutFiltre], charger)
</script>

<template>
  <EtudiantLayout titre="Historique">
    <main>
      <section class="etu-page-head">
        <div>
          <h1>Historique des présences</h1>
          <p>Consultation personnelle en lecture seule de l’ensemble de vos séances.</p>
        </div>
        <button class="btn-primary" @click="router.push('/etudiant/justifications')">
          <svg class="ico" viewBox="0 0 24 24"><path :d="i.fichier" /></svg>
          Mes justifications
        </button>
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

      <section class="etu-card">
        <div class="etu-toolbar">
          <div class="etu-tabs" role="tablist" aria-label="Filtrer par statut">
            <button
              v-for="(texte, cle) in onglets"
              :key="cle"
              :class="{ actif: statutFiltre === cle }"
              :aria-pressed="statutFiltre === cle"
              @click="statutFiltre = cle"
            >
              {{ texte }}
            </button>
          </div>

          <select v-model="moduleFiltre" class="etu-filter-select" aria-label="Module">
            <option value="">Tous les modules</option>
            <option v-for="m in modules" :key="m.id" :value="String(m.id)">{{ m.nom }}</option>
          </select>
        </div>

        <div v-if="chargement" class="etu-skeleton tall"></div>

        <div v-else-if="historique.length" class="etu-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Module &amp; séance</th>
                <th>Horaire</th>
                <th>Pointage</th>
                <th>Statut</th>
                <th>Justification</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="l in historique" :key="l.idSession">
                <td class="tabular" style="white-space: nowrap">{{ formaterDate(l.debut) }}</td>
                <td>
                  <strong>{{ l.module }}</strong><br />
                  <small>{{ l.nomSession }} · {{ l.enseignant }}</small>
                </td>
                <td class="tabular" style="white-space: nowrap">
                  {{ formaterHeure(l.debut) }} – {{ formaterHeure(l.fin) }}
                </td>
                <td class="tabular">
                  <template v-if="l.heurePointage">
                    <strong>{{ formaterHeure(l.heurePointage) }}</strong><br />
                    <small>{{ libelleOrigine[l.origine] ?? l.origine }}</small>
                  </template>
                  <span v-else style="color: var(--ink-soft)">—</span>
                </td>
                <td>
                  <span class="pill" :class="classeStatut(l.statut)">
                    {{ libelleStatut[l.statut] ?? l.statut }}
                  </span>
                </td>
                <td>
                  <span
                    v-if="l.justification"
                    class="pill"
                    :class="classeJustif(l.justification.statut)"
                    :title="l.justification.commentaire || ''"
                  >
                    {{ libelleJustif[l.justification.statut] ?? l.justification.statut }}
                  </span>
                  <button
                    v-else-if="l.statut === 'absent'"
                    class="btn btn-sm"
                    @click="
                      router.push({
                        path: '/etudiant/justifications',
                        query: { seance: l.idSession },
                      })
                    "
                  >
                    Justifier
                  </button>
                  <span v-else style="color: var(--ink-soft)">—</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-else class="etu-empty">
          <img :src="emptyDocsImg" alt="" />
          <strong>Aucune séance trouvée</strong>
          <p>Essayez de modifier le module ou le filtre de statut pour afficher vos présences.</p>
        </div>
      </section>
    </main>
  </EtudiantLayout>
</template>
