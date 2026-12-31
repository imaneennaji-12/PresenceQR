<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import EtudiantLayout from './EtudiantLayout.vue'
import heroStudentImg from '@/assets/etudiant/hero-student.jpg'
import i from './icones.js'

const router = useRouter()
const d = ref(null)
const chargement = ref(true)
const erreur = ref('')

const prenom = computed(() => {
  const parts = (d.value?.nom ?? '').trim().split(/\s+/).filter(Boolean)
  return parts.length > 1 ? parts.at(-1) : parts[0] || ''
})

const tauxNum = computed(() => (d.value?.taux === null || d.value?.taux === undefined ? null : Number(d.value.taux)))
const ringCircumference = 2 * Math.PI * 29
const ringOffset = computed(() => {
  const pct = tauxNum.value ?? 0
  return ringCircumference * (1 - Math.max(0, Math.min(100, pct)) / 100)
})
const ringColor = computed(() => {
  if (tauxNum.value === null) return '#c9c2bc'
  if (tauxNum.value >= 80) return '#34d399'
  if (tauxNum.value >= 60) return '#efa879'
  return '#f87171'
})
const appreciation = computed(() => {
  if (tauxNum.value === null) return 'Aucune donnée'
  if (tauxNum.value >= 85) return 'Excellente assiduité'
  if (tauxNum.value >= 70) return 'Bon suivi'
  return 'À surveiller'
})

const cartesKpi = computed(() => [
  ['checkCircle', d.value.stats.presents, 'Présences', 'ok'],
  ['horloge', d.value.stats.retards, 'Retards', 'warn'],
  ['xCircle', d.value.stats.absences, 'Absences', 'bad'],
  ['fichier', d.value.stats.justificationsEnAttente, 'En attente', 'indigo'],
])

const seancesAPointer = computed(() =>
  (d.value?.seancesOuvertes ?? []).filter((s) => !s.statut_presence),
)

const total = computed(() => {
  const s = d.value?.stats
  return s ? s.presents + s.retards + s.absences : 0
})

const categories = [
  ['presents', 'Présences', '#166534'],
  ['retards', 'Retards', '#c76f37'],
  ['absences', 'Absences', '#9e2a2b'],
]

const donutCircumference = 2 * Math.PI * 52
const donutSegments = computed(() => {
  const t = total.value
  if (!t || !d.value?.stats) return []
  let offset = 0
  return categories
    .map(([cle, texte, couleur]) => {
      const val = Number(d.value.stats[cle] ?? 0)
      const len = (val / t) * donutCircumference
      const seg = { cle, texte, couleur, val, len, offset }
      offset += len
      return seg
    })
    .filter((s) => s.val > 0)
})

const pctDe = (cle) => {
  if (!total.value || !d.value?.stats) return 0
  return Math.round((Number(d.value.stats[cle] ?? 0) / total.value) * 100)
}

const points = computed(() => {
  const e = (d.value?.evolution ?? []).filter((p) => p.taux !== null)
  return e.map((p, k) => ({
    ...p,
    x: e.length === 1 ? 310 : 48 + (k * 528) / (e.length - 1),
    y: 152 - p.taux * 1.28,
  }))
})

const smoothPath = computed(() => {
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

const areaPath = computed(() => {
  const pts = points.value
  if (!pts.length) return ''
  return `${smoothPath.value} L ${pts.at(-1).x} 152 L ${pts[0].x} 152 Z`
})

const libelle = {
  present: 'Présent',
  retard: 'En retard',
  absent: 'Absent',
  en_cours: 'Ouverte',
}

const classeEtat = (etat) =>
  etat === 'present' ? 'ok' : etat === 'retard' ? 'warn' : etat === 'absent' ? 'bad' : 'info'

const iconeEtat = (etat) =>
  etat === 'present'
    ? i.checkCircle
    : etat === 'retard'
      ? i.horloge
      : etat === 'absent'
        ? i.xCircle
        : i.scan

const raccourcis = [
  ['scan', 'Pointer une séance', 'QR code ou code court 6 car.', '/etudiant/scanner', 'blue'],
  ['historique', 'Historique complet', 'Filtrer par module et statut', '/etudiant/historique', 'indigo'],
  ['fichier', 'Justifications', 'Déposer et suivre un motif', '/etudiant/justifications', 'warn'],
  ['user', 'Mon profil', 'Carte numérique et sécurité', '/etudiant/profil', 'ok'],
]

onMounted(async () => {
  const r = await fetch('/api/etudiant/tableau-de-bord', { credentials: 'include' }).catch(
    () => null,
  )
  if (r?.ok) d.value = await r.json()
  else erreur.value = 'Impossible de charger le tableau de bord.'
  chargement.value = false
})
</script>

<template>
  <EtudiantLayout titre="Tableau de bord">
    <main>
      <p v-if="erreur" class="etu-alert bad" role="alert">{{ erreur }}</p>

      <template v-if="chargement">
        <div class="etu-skeleton tall"></div>
        <div class="etu-kpis">
          <div v-for="n in 5" :key="n" class="etu-skeleton"></div>
        </div>
      </template>

      <template v-else-if="d">
        <!-- Bannière Héro -->
        <section class="etu-hero">
          <div class="etu-hero-copy">
            <span class="etu-hero-pill">
              <i></i>
              {{ d.groupe ? d.groupe.nom : 'Espace étudiant · ENSA Safi' }}
            </span>
            <h1>Bonjour, {{ prenom || 'étudiant' }} !</h1>
            <p>
              Votre tableau de bord d’assiduité en temps réel : pointez vos séances en un instant,
              analysez votre progression et gérez vos justifications.
            </p>
            <div class="etu-hero-actions">
              <button class="btn-white" @click="router.push('/etudiant/scanner')">
                <svg class="ico" viewBox="0 0 24 24"><path :d="i.scan" /></svg>
                Pointer une séance
                <svg class="ico" style="width: 1rem; height: 1rem" viewBox="0 0 24 24">
                  <path :d="i.fleche" />
                </svg>
              </button>
              <button class="btn-ghost" @click="router.push('/etudiant/historique')">
                Voir l’historique
              </button>
            </div>
          </div>

          <div class="etu-hero-art">
            <img :src="heroStudentImg" alt="" />
          </div>
        </section>

        <!-- Alerte en direct si une séance est ouverte -->
        <section v-if="seancesAPointer.length" class="etu-live-bar">
          <div class="etu-live-left">
            <span class="etu-pulse-dot"></span>
            <div>
              <strong>
                {{ seancesAPointer.length }} séance{{ seancesAPointer.length > 1 ? 's' : '' }} ouverte{{ seancesAPointer.length > 1 ? 's' : '' }} en ce moment
              </strong>
              <small>
                {{ seancesAPointer[0].module }} · {{ seancesAPointer[0].nom }}
              </small>
            </div>
          </div>
          <button
            class="btn-primary btn-sm"
            @click="router.push(`/pointage/${seancesAPointer[0].id}`)"
          >
            <svg class="ico" viewBox="0 0 24 24"><path :d="i.scan" /></svg>
            Pointer maintenant
          </button>
        </section>

        <!-- KPIs exécutifs -->
        <section class="etu-kpis">
          <article class="etu-kpi etu-kpi-hero">
            <div>
              <span class="etu-kpi-label">Présence globale</span>
              <strong class="etu-kpi-val" style="display: block; margin-top: 0.25rem">
                {{ tauxNum === null ? '—' : `${tauxNum} %` }}
              </strong>
              <small>{{ appreciation }}</small>
            </div>
            <svg class="etu-ring" viewBox="0 0 72 72" aria-hidden="true">
              <circle class="etu-ring-track" cx="36" cy="36" r="29" />
              <circle
                class="etu-ring-fill"
                cx="36"
                cy="36"
                r="29"
                :stroke="ringColor"
                :stroke-dasharray="ringCircumference"
                :stroke-dashoffset="ringOffset"
                transform="rotate(-90 36 36)"
              />
            </svg>
          </article>

          <article v-for="[icone, valeur, texte, teinte] in cartesKpi" :key="texte" class="etu-kpi">
            <div class="etu-kpi-top">
              <span class="etu-kpi-label">{{ texte }}</span>
              <span class="etu-kpi-ico" :class="teinte">
                <svg class="ico" viewBox="0 0 24 24"><path :d="i[icone]" /></svg>
              </span>
            </div>
            <strong class="etu-kpi-val">{{ valeur }}</strong>
          </article>
        </section>

        <!-- Analytique : Courbe + Donut -->
        <div class="etu-grid-main">
          <section class="etu-card">
            <div class="etu-card-head">
              <div>
                <h2>Évolution de l’assiduité</h2>
                <p>Taux de présence enregistré au fil des 28 derniers jours</p>
              </div>
              <span class="etu-chip">28 derniers jours</span>
            </div>

            <svg
              v-if="points.length"
              class="etu-chart-svg"
              viewBox="0 0 600 182"
              role="img"
              aria-label="Taux de présence par jour"
            >
              <defs>
                <linearGradient id="etuAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#c76f37" stop-opacity="0.24" />
                  <stop offset="100%" stop-color="#c76f37" stop-opacity="0.01" />
                </linearGradient>
              </defs>
              <g v-for="v in [0, 25, 50, 75, 100]" :key="v">
                <line
                  class="etu-chart-grid"
                  x1="44"
                  x2="584"
                  :y1="152 - v * 1.28"
                  :y2="152 - v * 1.28"
                />
                <text class="etu-chart-label" x="2" :y="156 - v * 1.28">{{ v }}%</text>
              </g>
              <path :d="areaPath" fill="url(#etuAreaGrad)" />
              <path class="etu-chart-line" :d="smoothPath" />
              <g v-for="(p, k) in points" :key="p.jour">
                <circle class="etu-chart-dot" :cx="p.x" :cy="p.y" r="4.5">
                  <title>{{ p.jour }} : {{ p.taux }} %</title>
                </circle>
                <text
                  v-if="k % Math.ceil(points.length / 8) === 0"
                  class="etu-chart-label"
                  :x="p.x - 14"
                  y="174"
                >
                  {{ p.jour }}
                </text>
              </g>
            </svg>

            <div v-else class="etu-empty" style="padding: 1.75rem 1rem">
              <strong>Aucune séance sur cette période</strong>
              <p>Votre courbe d’assiduité se construira dès votre premier pointage.</p>
            </div>
          </section>

          <section class="etu-card">
            <div class="etu-card-head">
              <div>
                <h2>Répartition des séances</h2>
                <p>Synthèse de vos présences comptabilisées</p>
              </div>
              <span class="etu-chip tabular">{{ total }} total</span>
            </div>

            <div class="etu-donut-wrap">
              <div class="etu-donut">
                <svg viewBox="0 0 132 132" width="146" height="146" aria-hidden="true">
                  <circle cx="66" cy="66" r="52" fill="none" stroke="#efeae5" stroke-width="14" />
                  <circle
                    v-for="seg in donutSegments"
                    :key="seg.cle"
                    cx="66"
                    cy="66"
                    r="52"
                    fill="none"
                    :stroke="seg.couleur"
                    stroke-width="14"
                    :stroke-dasharray="`${seg.len} ${donutCircumference}`"
                    :stroke-dashoffset="-seg.offset"
                    transform="rotate(-90 66 66)"
                  />
                </svg>
                <div class="etu-donut-center">
                  <strong>{{ total }}</strong>
                  <small>séance{{ total > 1 ? 's' : '' }}</small>
                </div>
              </div>

              <div class="etu-legend">
                <div v-for="[cle, texte, couleur] in categories" :key="cle" class="etu-legend-row">
                  <span class="etu-legend-dot" :style="{ background: couleur }"></span>
                  <span>{{ texte }}</span>
                  <strong>{{ d.stats[cle] }}</strong>
                  <small>({{ pctDe(cle) }}%)</small>
                </div>
              </div>
            </div>
          </section>
        </div>

        <!-- Activité + Accès rapides Bento -->
        <div class="etu-grid-2">
          <section class="etu-card">
            <div class="etu-card-head">
              <div>
                <h2>Activité des séances</h2>
                <p>Dernières séances enregistrées pour votre groupe</p>
              </div>
              <button class="btn btn-sm" @click="router.push('/etudiant/historique')">
                Tout voir
              </button>
            </div>

            <div v-if="d.recentes.length" class="etu-feed">
              <div v-for="s in d.recentes" :key="s.id" class="etu-feed-item">
                <span class="etu-feed-icon" :class="s.etat">
                  <svg class="ico" viewBox="0 0 24 24"><path :d="iconeEtat(s.etat)" /></svg>
                </span>
                <div class="etu-feed-meta">
                  <strong>{{ s.module }}</strong>
                  <small>{{ s.quand }}</small>
                </div>
                <button
                  v-if="s.etat === 'en_cours'"
                  class="btn-primary btn-sm"
                  @click="router.push(`/pointage/${s.id}`)"
                >
                  Pointer
                </button>
                <span v-else class="pill" :class="classeEtat(s.etat)">
                  {{ libelle[s.etat] ?? s.etat }}
                </span>
              </div>
            </div>

            <div v-else class="etu-empty" style="padding: 1.5rem 1rem">
              <strong>Aucune séance récente</strong>
              <p>Les séances de votre groupe s’afficheront ici automatiquement.</p>
            </div>
          </section>

          <section class="etu-card">
            <div class="etu-card-head">
              <div>
                <h2>Accès rapides</h2>
                <p>Les actions essentielles de votre espace étudiant</p>
              </div>
            </div>

            <div class="etu-bento">
              <button
                v-for="[icone, titreRacc, sousTitre, routeCible, teinte] in raccourcis"
                :key="routeCible"
                class="etu-bento-btn"
                @click="router.push(routeCible)"
              >
                <span class="etu-kpi-ico" :class="teinte">
                  <svg class="ico" viewBox="0 0 24 24"><path :d="i[icone]" /></svg>
                </span>
                <div>
                  <strong>{{ titreRacc }}</strong><br />
                  <small>{{ sousTitre }}</small>
                </div>
              </button>
            </div>
          </section>
        </div>
      </template>
    </main>
  </EtudiantLayout>
</template>
