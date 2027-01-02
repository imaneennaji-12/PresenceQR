<script setup>
import { useLangue } from '@/composables/langue'
import EnseignantLayout from './EnseignantLayout.vue'
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { creerFeuille, lireLogos } from './feuillePdf.js'
import urlPolice from '@/assets/fonts/Amiri-Regular.ttf?url'
import campusModules from '@/assets/admin/campus-modules.jpg'
import i from './icones.js'

const { tr, locale } = useLangue()

const seances = ref([])
const erreur = ref('')
const router = useRouter()

const prochaine = computed(() =>
  seances.value
    .filter((s) => s.statut !== 'cloturee' && new Date(s.fin) > new Date())
    .sort((a, b) => new Date(a.debut) - new Date(b.debut))[0],
)

const stats = computed(() => ({
  total: seances.value.length,
  ouvertes: seances.value.filter((s) => s.statut === 'ouverte').length,
  brouillons: seances.value.filter((s) => s.statut === 'brouillon').length,
  cloturees: seances.value.filter((s) => s.statut === 'cloturee').length,
}))

async function commencer(s) {
  if (s.statut === 'brouillon') {
    const rep = await fetch(`/api/seances/${s.id}/ouvrir`, { method: 'POST' })
    if (!rep.ok) return (erreur.value = tr(`Impossible d'ouvrir la séance.`))
  }
  router.push(`/prof/qr/${s.id}`)
}

const statuts = { brouillon: 'Brouillon', ouverte: 'Ouverte', cloturee: 'Clôturée' }
const jour = (d) => new Date(d).toLocaleDateString(locale.value, { day: '2-digit', month: 'short', year: 'numeric' })
const heure = (d) => new Date(d).toLocaleTimeString(locale.value, { hour: '2-digit', minute: '2-digit' })

onMounted(async () => {
  try {
    const rep = await fetch('/api/seances')
    if (!rep.ok) throw new Error()
    seances.value = await rep.json()
  } catch {
    erreur.value = tr(`Impossible de charger les séances.`)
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
    erreur.value = tr(`Impossible d'exporter la feuille.`)
  }
}
</script>

<template>
  <EnseignantLayout :titre="tr(`Mes séances`)">
    <main>
      <p v-if="erreur" class="alerte" role="alert">{{ erreur }}</p>

      <!-- Hero : Prochaine séance / Appel en cours -->
      <section class="ens-hero" :style="{ backgroundImage: `url(${campusModules})` }">
        <div class="ens-hero-corps">
          <span v-if="prochaine" class="ens-puce">
            <span v-if="prochaine.statut === 'ouverte'" class="ens-puce-dot"></span>
            {{ prochaine.statut === 'ouverte' ? tr(`Appel en cours`) : tr(`Prochaine séance`) }}
          </span>
          <span v-else class="ens-puce">ENSA Safi · Espace Enseignant</span>

          <h1>{{ tr(`Bonjour, Professeur`) }}</h1>
          <span class="ens-hero-barre"></span>

          <p v-if="prochaine">
            <strong>{{ prochaine.nom }}</strong> — {{ prochaine.module }} · Groupe {{ prochaine.groupe }} ·
            <span class="tabular">{{ heure(prochaine.debut) }} – {{ heure(prochaine.fin) }}</span>
          </p>
          <p v-else>
            {{ tr(`Planifiez vos séances, projetez le QR code de présence et exportez vos feuilles d’émargement en PDF.`) }}
          </p>

          <div class="ens-hero-actions">
            <button v-if="prochaine" class="plein" @click="commencer(prochaine)">
              {{ prochaine.statut === 'ouverte' ? tr(`Reprendre l'appel`) : tr(`Commencer l'appel`) }}
              <svg class="ico" viewBox="0 0 24 24"><path :d="i.fleche" /></svg>
            </button>
            <router-link :class="prochaine ? 'bouton btn-verre' : 'bouton plein'" to="/prof/seance">
              <svg class="ico" viewBox="0 0 24 24"><path :d="i.plus" /></svg>
              {{ tr(`Nouvelle séance`) }}
            </router-link>
          </div>
        </div>
      </section>

      <!-- 4 KPIs calculés directement sur les séances chargées -->
      <section class="cartes">
        <article class="kpi kpi-hero">
          <span class="kpi-icone">
            <svg class="ico" viewBox="0 0 24 24"><path :d="i.calendrier" /></svg>
          </span>
          <div class="kpi-corps">
            <strong>{{ stats.total }}</strong>
            <span class="kpi-label">{{ tr(`Total séances`) }}</span>
          </div>
        </article>

        <article class="kpi">
          <span class="kpi-icone ok">
            <svg class="ico" viewBox="0 0 24 24"><path :d="i.qr" /></svg>
          </span>
          <div class="kpi-corps">
            <strong>{{ stats.ouvertes }}</strong>
            <span class="kpi-label">{{ tr(`Appel en cours`) }}</span>
          </div>
        </article>

        <article class="kpi">
          <span class="kpi-icone brand">
            <svg class="ico" viewBox="0 0 24 24"><path :d="i.fichier" /></svg>
          </span>
          <div class="kpi-corps">
            <strong>{{ stats.brouillons }}</strong>
            <span class="kpi-label">{{ tr(`Brouillons`) }}</span>
          </div>
        </article>

        <article class="kpi">
          <span class="kpi-icone blue">
            <svg class="ico" viewBox="0 0 24 24"><path :d="i.checkCircle" /></svg>
          </span>
          <div class="kpi-corps">
            <strong>{{ stats.cloturees }}</strong>
            <span class="kpi-label">{{ tr(`Clôturées`) }}</span>
          </div>
        </article>
      </section>

      <!-- Tableau des séances -->
      <section class="bloc">
        <div class="tete">
          <div>
            <h2>{{ tr(`Mes séances`) }}</h2>
            <p class="sous">{{ tr(`Historique des cours et feuilles de présence PDF`) }}</p>
          </div>
          <router-link class="bouton plein" to="/prof/seance">
            <svg class="ico" viewBox="0 0 24 24"><path :d="i.plus" /></svg>
            {{ tr(`Nouvelle séance`) }}
          </router-link>
        </div>

        <div v-if="seances.length" class="defile">
          <table>
            <thead>
              <tr>
                <th>{{ tr(`Séance`) }}</th>
                <th>{{ tr(`Module`) }}</th>
                <th>{{ tr(`Date`) }}</th>
                <th>{{ tr(`Groupe`) }}</th>
                <th>{{ tr(`Statut`) }}</th>
                <th>{{ tr(`Actions`) }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="s in seances" :key="s.id">
                <td>
                  <router-link :to="`/prof/qr/${s.id}`">{{ s.nom }}</router-link>
                </td>
                <td>{{ s.module }}</td>
                <td class="tabular" style="white-space: nowrap; color: var(--muted)">
                  {{ jour(s.debut) }} · {{ heure(s.debut) }}
                </td>
                <td>{{ s.groupe }}</td>
                <td>
                  <span class="etat" :class="s.statut">{{ tr(statuts[s.statut] ?? s.statut) }}</span>
                </td>
                <td>
                  <div class="actions">
                    <router-link class="bouton bouton-contour-brand btn-sm" :to="`/prof/qr/${s.id}`">
                      <svg class="ico" style="width: 0.92rem; height: 0.92rem" viewBox="0 0 24 24">
                        <path :d="i.qr" />
                      </svg>
                      QR Code
                    </router-link>
                    <button class="btn-sm" @click="exporter(s)">
                      <svg class="ico" style="width: 0.92rem; height: 0.92rem" viewBox="0 0 24 24">
                        <path :d="i.telecharger" />
                      </svg>
                      PDF
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-else class="vide">{{ tr(`Aucune séance enregistrée pour le moment.`) }}</p>
      </section>
    </main>
  </EnseignantLayout>
</template>