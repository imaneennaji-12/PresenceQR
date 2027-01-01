`
<script setup>
import { useLangue } from '@/composables/langue.js'
import { computed, onMounted, ref } from 'vue'
import AdminLayout from './AdminLayout.vue'
import i from './icones.js'

const { tr } = useLangue()

defineOptions({ name: 'RapportsAdmin' })

const lignes = ref([])
const module = ref('')
const jours = ref(0)
const axe = ref('module')
const erreur = ref('')
const chargement = ref(true)
const axes = {
  module: 'Par module',
  groupe: 'Par groupe',
  enseignant: 'Par enseignant',
}
const catalogue = ref([])

// Tous les modules actifs, plus ceux désactivés qui ont un historique
const modules = computed(() =>
  [...new Set([...catalogue.value, ...lignes.value.map((l) => l.module)])].sort(),
)

const filtrees = computed(() => {
  const limite = jours.value ? Date.now() - jours.value * 86400000 : 0

  return lignes.value.filter(
    (l) =>
      (!module.value || l.module === module.value) &&
      new Date(l.debut.replace(' ', 'T')).getTime() >= limite,
  )
})

function resume(liste) {
  const total = liste.length
  const absences = liste.filter((l) => l.statut === 'absent').length

  return {
    total,
    absences,
    taux: total ? Math.round((100 * (total - absences)) / total) : null,
  }
}

const global = computed(() => resume(filtrees.value))
const seances = computed(() => new Set(filtrees.value.map((l) => l.seance)).size)

const tableau = computed(() => {
  const groupes = {}

  for (const l of filtrees.value) {
    ;(groupes[l[axe.value]] ??= []).push(l)
  }

  return Object.entries(groupes).map(([nom, liste]) => ({
    nom,
    ...resume(liste),
  }))
})

const ringCircumference = 2 * Math.PI * 25

const ringOffset = computed(() => {
  const pct = global.value.taux ?? 0

  return ringCircumference * (1 - Math.max(0, Math.min(100, pct)) / 100)
})

const cartes = computed(() => [
  ['calendrier', seances.value, 'Séances filtrées', 'blue'],
  ['users', global.value.total, 'Statuts enregistrés', 'neutral'],
  ['desactiver', global.value.absences, 'Absences', 'bad'],
])

// Empêche un tableur d'exécuter une valeur comme une formule
const cellule = (v) => {
  const s = String(v ?? '')
  return '"' + (/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replaceAll('"', '""') + '"'
}

function exporter() {
  const colonnes = [
    'debut',
    'module',
    'groupe',
    'enseignant',
    'etudiant',
    'email',
    'statut',
    'heure',
  ]

  const csv = [
    colonnes.join(';'),
    ...filtrees.value.map((l) => colonnes.map((c) => cellule(l[c])).join(';')),
  ].join('\r\n')

  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }),
  )
  a.download = `presences-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(a.href)
}

onMounted(async () => {
  const r = await fetch('/api/admin/rapports').catch(() => null)

  if (r?.ok) lignes.value = await r.json()
  else erreur.value = 'Impossible de charger les rapports.'

  const m = await fetch('/api/admin/modules').catch(() => null)

  if (m?.ok) catalogue.value = (await m.json()).modules.map((x) => x.intitule)

  chargement.value = false
})
</script>

<template>
  <AdminLayout titre="Rapports">
    <main>
      <section class="bloc">
        <div class="tete">
          <div>
            <h2>{{ tr('Rapports de présence') }}</h2>
            <p>
              {{ tr('Analysez les relevés consolidés en choisissant un module, une période et un axe.') }}
            </p>
          </div>

          <button class="plein" :disabled="!filtrees.length" @click="exporter">
            <svg viewBox="0 0 24 24">
              <path :d="i.telecharger" />
            </svg>
            {{ tr('Exporter en CSV') }}
          </button>
        </div>

        <div class="filtres" style="margin-bottom: 0">
          <select v-model="module" :aria-label="tr('Module')">
            <option value="">{{ tr('Tous les modules') }}</option>
            <option v-for="m in modules" :key="m">{{ m }}</option>
          </select>

          <select v-model.number="jours" :aria-label="tr('Période')">
            <option :value="0">{{ tr('Toutes les dates') }}</option>
            <option :value="7">{{ tr('7 derniers jours') }}</option>
            <option :value="30">{{ tr('30 derniers jours') }}</option>
            <option :value="90">{{ tr('90 derniers jours') }}</option>
          </select>
        </div>

        <p v-if="chargement" role="status" class="sous" style="margin-top: 0.75rem">
          {{ tr('Chargement…') }}
        </p>

        <p v-if="erreur" class="alerte" role="alert" style="margin-top: 0.75rem">
          {{ tr(erreur) }}
        </p>
      </section>

      <section class="cartes quatre">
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
            <strong>{{ global.taux === null ? '—' : `${global.taux} %` }}</strong>
            <span class="kpi-label">{{ tr('Taux de présence') }}</span>
          </div>
        </article>

        <article
          v-for="[icone, valeur, texte, teinte] in cartes"
          :key="texte"
          class="kpi"
        >
          <span class="kpi-icone" :class="teinte">
            <svg viewBox="0 0 24 24">
              <path :d="i[icone]" />
            </svg>
          </span>

          <div class="kpi-corps">
            <strong>{{ valeur }}</strong>
            <span class="kpi-label">{{ tr(texte) }}</span>
          </div>
        </article>
      </section>

      <section class="bloc">
        <div class="onglets">
          <button
            v-for="(texte, cle) in axes"
            :key="cle"
            :class="{ plein: axe === cle }"
            :aria-pressed="axe === cle"
            @click="axe = cle"
          >
            {{ tr(texte) }}
          </button>
        </div>

        <div v-if="tableau.length" class="defile">
          <table>
            <thead>
              <tr>
                <th>{{ tr('Catégorie') }}</th>
                <th>{{ tr('Statuts enregistrés') }}</th>
                <th>{{ tr('Absences') }}</th>
                <th>{{ tr('Présence') }}</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="t in tableau" :key="t.nom">
                <td><strong>{{ t.nom }}</strong></td>
                <td class="tabular">{{ t.total }}</td>
                <td class="tabular">{{ t.absences }}</td>
                <td class="taux">
                  <meter min="0" max="100" :value="t.taux ?? 0"></meter>
                  {{ t.taux === null ? '—' : `${t.taux} %` }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <p v-else-if="!chargement" class="vide">
          {{ tr('Aucune séance terminée pour ces filtres.') }}
        </p>
      </section>
    </main>
  </AdminLayout>
</template>
