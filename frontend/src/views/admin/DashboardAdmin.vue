<script setup>
import { computed, onMounted, ref } from 'vue'
import AdminLayout from './AdminLayout.vue'
import campusHero from '@/assets/admin/admin.png'
import campusModules from '@/assets/admin/campus-modules.jpg'
import campusGroupes from '@/assets/admin/campus-groupes.jpg'
import i from './icones.js'
import './admin.css'
import { useLangue } from '@/composables/langue.js'

const { tr } = useLangue()

const d = ref(null)
const erreur = ref('')
const pointSurvole = ref(null)

const nb = (role) => d.value?.roles[role] ?? 0
const total = computed(() => nb('administrateur') + nb('enseignant') + nb('etudiant'))

// Palette extraite directement du logo officiel ENSA Safi / UCA et de Login.vue
const roles = [
  ['etudiant', 'Étudiants', '#0F46AB'],
  ['enseignant', 'Enseignants', '#C76F37'],
  ['administrateur', 'Administrateurs', '#494747'],
]

const tauxNum = computed(() =>
  d.value?.taux === null || d.value?.taux === undefined ? null : Number(d.value.taux),
)
const ringCircumference = 2 * Math.PI * 25
const ringOffset = computed(() => {
  const pct = tauxNum.value ?? 0
  return ringCircumference * (1 - Math.max(0, Math.min(100, pct)) / 100)
})

const cartes = computed(() => [
  ['etudiant', nb('etudiant'), 'Étudiants', 'brand'],
  ['livre', nb('enseignant'), 'Enseignants', 'blue'],
  ['modules', d.value.modules, 'Modules', 'neutral'],
  ['groupes', d.value.groupes, 'Groupes', 'ochre'],
])

// Courbe SVG lissée (Bezier)
const points = computed(() => {
  const e = d.value?.evolution.filter((p) => p.taux !== null) ?? []
  return e.map((p, k) => ({
    ...p,
    x: e.length === 1 ? 315 : 46 + (k * 538) / (e.length - 1),
    y: 152 - p.taux * 1.28,
  }))
})

const cheminCourbe = computed(() => {
  const pts = points.value
  if (!pts.length) return ''
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`
  let path = `M ${pts[0].x} ${pts[0].y}`
  for (let k = 1; k < pts.length; k++) {
    const prev = pts[k - 1]
    const curr = pts[k]
    const cx = (prev.x + curr.x) / 2
    path += ` C ${cx} ${prev.y}, ${cx} ${curr.y}, ${curr.x} ${curr.y}`
  }
  return path
})

const cheminAire = computed(() => {
  const pts = points.value
  if (!pts.length) return ''
  return `${cheminCourbe.value} L ${pts.at(-1).x} 152 L ${pts[0].x} 152 Z`
})

const pointActif = computed(() => pointSurvole.value ?? points.value.at(-1) ?? null)

// Donut SVG épais
const donutCircumference = 2 * Math.PI * 52
const segmentsDonut = computed(() => {
  const t = total.value
  if (!t) return []
  let offset = 0
  return roles
    .map(([cle, texte, couleur]) => {
      const val = nb(cle)
      const len = (val / t) * donutCircumference
      const seg = { cle, texte, couleur, val, len, offset }
      offset += len
      return seg
    })
    .filter((s) => s.val > 0)
})

const libellesStatut = { ouverte: 'Ouverte', cloturee: 'Clôturée', brouillon: 'Brouillon' }

onMounted(async () => {
  const r = await fetch('/api/admin/tableau-de-bord').catch(() => null)
  if (r?.ok) d.value = await r.json()
  else erreur.value = 'Impossible de charger le tableau de bord.'
})
</script>

<template>
  <AdminLayout titre="Tableau de bord">
    <main>
      <p v-if="erreur" class="alerte" role="alert">{{ tr(erreur) }}</p>

      <template v-if="d">
        <!-- Bannière Héro avec vraie photo ENSA Safi -->
        <section class="banniere" :style="{ backgroundImage: `url(${campusHero})` }">
          <div class="banniere-corps">
            <span class="puce">Université Cadi Ayyad · ENSA Safi</span>
            <h1>{{ tr('Bonjour') }}, {{ d.nom.split(' ')[0] }} !</h1>
            <span class="banniere-barre"></span>
            <p>
              {{ tr('Pilotez l’assiduité du campus et gérez vos équipes pédagogiques en toute sérénité.') }}
            </p>
            <div class="banniere-actions">
              <button class="plein" @click="$router.push('/admin/utilisateurs')">
                {{ tr('Gérer les utilisateurs') }}
                <svg viewBox="0 0 24 24"><path :d="i.fleche" /></svg>
              </button>
              <button class="btn-verre" @click="$router.push('/admin/rapports')">
                {{ tr('Voir les rapports') }}
              </button>
            </div>
          </div>
        </section>

        <!-- Rangée de 5 KPI -->
        <section class="cartes">
          <article class="kpi kpi-hero">
            <svg class="kpi-ring" viewBox="0 0 64 64" aria-hidden="true">
              <circle class="kpi-ring-track" cx="32" cy="32" r="25" />
              <circle
                class="kpi-ring-fill"
                cx="32"
                cy="32"
                r="25"
                :stroke-dasharray="ringCircumference"
                :stroke-dashoffset="ringOffset"
                transform="rotate(-90 32 32)"
              />
            </svg>
            <div class="kpi-corps">
              <strong>{{ tauxNum === null ? '—' : `${tauxNum} %` }}</strong>
              <span class="kpi-label">{{ tr('Présence globale') }}</span>
            </div>
          </article>

          <article v-for="[icone, valeur, texte, teinte] in cartes" :key="texte" class="kpi">
            <span class="kpi-icone" :class="teinte">
              <svg viewBox="0 0 24 24"><path :d="i[icone]" /></svg>
            </span>
            <div class="kpi-corps">
              <strong>{{ valeur }}</strong>
              <span class="kpi-label">{{ tr(texte) }}</span>
            </div>
          </article>
        </section>

        <!-- Graphiques : Courbe + Donut -->
        <div class="rangee">
          <section class="bloc">
            <div class="bloc-tete">
              <div>
                <h2>{{ tr('Évolution des présences') }}</h2>
                <p class="sous">{{ tr('Taux de présence journalier du campus') }}</p>
              </div>
              <span class="chip">{{ tr('28 derniers jours') }}</span>
            </div>

            <div v-if="points.length" class="graphe-wrap">
              <div v-if="pointActif" class="graphe-tip">
                <strong>{{ pointActif.taux }} %</strong>
                <span>· {{ pointActif.jour }}</span>
              </div>

              <svg
                class="graphe"
                viewBox="0 0 600 184"
                role="img"
                :aria-label="tr('Taux de présence par jour')"
                @mouseleave="pointSurvole = null"
              >
                <defs>
                  <linearGradient id="adminAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#C76F37" stop-opacity="0.26" />
                    <stop offset="100%" stop-color="#C76F37" stop-opacity="0.02" />
                  </linearGradient>
                </defs>

                <g v-for="v in [0, 25, 50, 75, 100]" :key="v">
                  <line
                    class="grille"
                    x1="44"
                    x2="586"
                    :y1="152 - v * 1.28"
                    :y2="152 - v * 1.28"
                  />
                  <text class="axe" x="0" :y="156 - v * 1.28">{{ v }}%</text>
                </g>

                <path :d="cheminAire" fill="url(#adminAreaGrad)" />
                <path class="courbe" :d="cheminCourbe" />

                <g v-for="(p, k) in points" :key="p.jour">
                  <circle
                    class="point"
                    :class="{ actif: pointActif?.jour === p.jour }"
                    :cx="p.x"
                    :cy="p.y"
                    r="4.2"
                    @mouseenter="pointSurvole = p"
                  >
                    <title>{{ p.jour }} : {{ p.taux }} %</title>
                  </circle>
                  <text
                    v-if="k % Math.ceil(points.length / 8) === 0 || k === points.length - 1"
                    class="axe"
                    :x="p.x - 16"
                    y="175"
                  >
                    {{ p.jour }}
                  </text>
                </g>
              </svg>
            </div>
            <p v-else class="vide">{{ tr('Aucune séance enregistrée sur cette période.') }}</p>
          </section>

          <section class="bloc">
            <div class="bloc-tete">
              <div>
                <h2>{{ tr('Répartition des utilisateurs') }}</h2>
                <p class="sous">{{ total }} {{ tr('comptes actifs sur le campus') }}</p>
              </div>
            </div>

            <div class="donut-wrap">
              <div class="donut">
                <svg viewBox="0 0 132 132" aria-hidden="true">
                  <circle cx="66" cy="66" r="52" fill="none" stroke="#f2eee9" stroke-width="15" />
                  <circle
                    v-for="seg in segmentsDonut"
                    :key="seg.cle"
                    cx="66"
                    cy="66"
                    r="52"
                    fill="none"
                    :stroke="seg.couleur"
                    stroke-width="15"
                    :stroke-dasharray="`${seg.len} ${donutCircumference}`"
                    :stroke-dashoffset="-seg.offset"
                    transform="rotate(-90 66 66)"
                  />
                </svg>
                <div class="donut-centre">
                  <strong>{{ total }}</strong>
                  <small>{{ tr('Total') }}</small>
                </div>
              </div>

              <div class="legende-liste">
                <span v-for="[r, texte, c] in roles" :key="r" class="legende-item">
                  <i :style="{ background: c }"></i>
                  {{ tr(texte) }}
                  <strong>{{ nb(r) }}</strong>
                </span>
              </div>
            </div>
          </section>
        </div>

        <!-- Activité récente + Campus & Accès rapides -->
        <div class="rangee egale">
          <section class="bloc">
            <div class="bloc-tete">
              <div>
                <h2>{{ tr('Activité des séances') }}</h2>
                <p class="sous">{{ tr('Dernières séances enregistrées') }}</p>
              </div>
              <button class="btn" @click="$router.push('/admin/rapports')">{{ tr('Tout voir') }}</button>
            </div>

            <div v-if="d.seances.length" class="defile">
              <table>
                <thead>
                  <tr>
                    <th>{{ tr('Séance') }}</th>
                    <th>{{ tr('Date') }}</th>
                    <th>{{ tr('Statut') }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="s in d.seances" :key="s.id">
                    <td><strong>{{ s.intitule }}</strong></td>
                    <td class="tabular" style="white-space: nowrap; color: var(--muted)">
                      {{ s.quand }}
                    </td>
                    <td>
                      <span class="badge-statut" :class="s.statut">
                        {{ tr(libellesStatut[s.statut] ?? s.statut) }}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p v-else class="vide">{{ tr('Aucune séance pour le moment.') }}</p>
          </section>

          <section class="bloc">
            <div class="bloc-tete">
              <div>
                <h2>{{ tr('Campus & Accès rapides') }}</h2>
                <p class="sous">{{ tr('Ressources et raccourcis d’administration') }}</p>
              </div>
            </div>

            <div class="acces-grille">
              <button
                class="acces-photo"
                :style="{ backgroundImage: `url(${campusModules})` }"
                @click="$router.push('/admin/modules')"
              >
                <strong>{{ tr('Modules') }}</strong>
                <small>{{ d.modules }} {{ tr('actifs') }}</small>
              </button>

              <button
                class="acces-photo"
                :style="{ backgroundImage: `url(${campusGroupes})` }"
                @click="$router.push('/admin/groupes')"
              >
                <strong>{{ tr('Groupes') }}</strong>
                <small>{{ d.groupes }} {{ tr('actifs') }}</small>
              </button>

              <button class="acces-tuile" @click="$router.push('/admin/rapports')">
                <svg viewBox="0 0 24 24"><path :d="i.rapports" /></svg>
                <span>{{ tr('Rapports CSV') }}</span>
              </button>

              <button class="acces-tuile" @click="$router.push('/admin/parametres')">
                <svg viewBox="0 0 24 24"><path :d="i.params" /></svg>
                <span>{{ tr('Paramètres') }}</span>
              </button>
            </div>
          </section>
        </div>
      </template>
    </main>
  </AdminLayout>
</template>
