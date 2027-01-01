<script setup>
import { useLangue } from '@/composables/langue.js'
import { computed, ref } from 'vue'

const { tr, locale } = useLangue()

defineOptions({ name: 'AssiduiteAdmin' })

const etudiant = ref(null)
const seances = ref([])
const mois = ref(new Date())
const jour = ref('')
const erreur = ref('')
const chargement = ref(false)
const fenetre = ref(null)
const noms = { present: 'Présent', retard: 'En retard', absent: 'Absent' }

const nb = (statut) => seances.value.filter((s) => s.statut === statut).length
const taux = (liste) => Math.round((100 * liste.filter((s) => s.statut !== 'absent').length) / liste.length)
const modules = computed(() =>
  [...new Set(seances.value.map((s) => s.module))].map((nom) => {
    const liste = seances.value.filter((s) => s.module === nom)
    return { nom, total: liste.length, taux: taux(liste) }
  }),
)
const titreMois = computed(() => mois.value.toLocaleDateString(locale.value, { month: 'long', year: 'numeric' }))
const cases = computed(() => {
  const a = mois.value.getFullYear()
  const m = mois.value.getMonth()
  const vides = (new Date(a, m, 1).getDay() + 6) % 7
  const jours = Array.from({ length: new Date(a, m + 1, 0).getDate() }, (_, k) => {
    const date = `${a}-${String(m + 1).padStart(2, '0')}-${String(k + 1).padStart(2, '0')}`
    const liste = seances.value.filter((s) => s.jour === date)
    // la couleur montre le cas le plus grave du jour
    const etat = ['absent', 'retard', 'present'].find((e) => liste.some((s) => s.statut === e))
    return { date, numero: k + 1, etat }
  })
  return [...Array(vides).fill(null), ...jours]
})
const duJour = computed(() => seances.value.filter((s) => s.jour === jour.value))
const changer = (pas) => {
  mois.value = new Date(mois.value.getFullYear(), mois.value.getMonth() + pas, 1)
  jour.value = ''
}

async function ouvrir(u) {
  etudiant.value = u
  seances.value = []
  jour.value = erreur.value = ''
  mois.value = new Date()
  chargement.value = true
  fenetre.value.showModal()
  const r = await fetch(`/api/admin/utilisateurs/${u.id}/assiduite`).catch(() => null)
  if (etudiant.value.id !== u.id) return
  if (r?.ok) seances.value = await r.json()
  else erreur.value = 'Impossible de charger l’assiduité.'
  const derniere = seances.value.at(-1)
  if (derniere) mois.value = new Date(derniere.jour + 'T12:00')
  chargement.value = false
}
defineExpose({ ouvrir })
</script>

<template>
  <dialog ref="fenetre" class="assiduite">
    <header>
      <span class="avatar">
        {{ etudiant?.nom.split(' ').filter(Boolean).map((m) => m[0]).join('').slice(0, 2).toUpperCase() }}
      </span>
      <div>
        <h2>{{ etudiant?.nom }}</h2>
        <p>{{ etudiant?.groupe }} · {{ etudiant?.email }}</p>
      </div>
      <button class="fermer" :aria-label="tr('Fermer')" @click="fenetre.close()">✕</button>
    </header>

    <div class="corps">
      <p v-if="chargement" role="status" class="vide">{{ tr('Chargement…') }}</p>
      <p v-else-if="erreur" class="alerte" role="alert">{{ tr(erreur) }}</p>
      <p v-else-if="!seances.length" class="vide">{{ tr('Aucune séance terminée pour cet étudiant.') }}</p>

      <template v-else>
        <div class="resume">
          <div class="anneau" :style="{ '--taux': taux(seances) + '%' }">
            <div>
              <strong>{{ taux(seances) }} %</strong>
              <small>{{ tr('présence') }}</small>
            </div>
          </div>
          <ul>
            <li><i class="present"></i>{{ tr('À l’heure') }}<strong>{{ nb('present') }}</strong></li>
            <li><i class="retard"></i>{{ tr('Retards') }}<strong>{{ nb('retard') }}</strong></li>
            <li><i class="absent"></i>{{ tr('Absences') }}<strong>{{ nb('absent') }}</strong></li>
            <li>{{ tr('Séances') }}<strong>{{ seances.length }}</strong></li>
          </ul>
        </div>

        <section>
          <h3>{{ tr('Par module') }}</h3>
          <div v-for="m in modules" :key="m.nom" class="par-module">
            <span>{{ m.nom }} <small>· {{ m.total }} {{ tr('séance(s)') }}</small></span>
            <strong>{{ m.taux }} %</strong>
            <div class="jauge"><div :style="{ width: m.taux + '%' }"></div></div>
          </div>
        </section>

        <section>
          <div class="mois">
            <h3>{{ titreMois }}</h3>
            <button :aria-label="tr('Mois précédent')" @click="changer(-1)">‹</button>
            <button :aria-label="tr('Mois suivant')" @click="changer(1)">›</button>
          </div>
          <div class="calendrier">
            <b v-for="(n, k) in ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']" :key="k">{{ tr(n) }}</b>
            <template v-for="(c, k) in cases" :key="k">
              <span v-if="!c"></span>
              <button
                v-else
                :class="[c.etat, { choisi: c.date === jour }]"
                :disabled="!c.etat"
                :aria-label="`${c.date} : ${tr(c.etat ? noms[c.etat] : 'aucune séance')}`"
                @click="jour = c.date"
              >
                {{ c.numero }}
              </button>
            </template>
          </div>
          <div class="pied">
            <span><i class="present"></i>{{ tr('Présent') }}</span>
            <span><i class="retard"></i>{{ tr('Retard') }}</span>
            <span><i class="absent"></i>{{ tr('Absent') }}</span>
          </div>
          <p v-if="!duJour.length" class="sous" style="margin-top: 0.7rem; font-size: 0.76rem; color: var(--muted); text-align: center">
            Cliquez sur un jour coloré pour voir ses séances.
          </p>
          <div v-for="s in duJour" :key="s.id" class="seance-jour">
            <i :class="s.statut"></i>
            <span>{{ s.heure }} · {{ s.module }}</span>
            <strong>{{ noms[s.statut] }}</strong>
          </div>
        </section>
      </template>
    </div>
  </dialog>
</template>
