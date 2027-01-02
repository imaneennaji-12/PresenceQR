<script setup>
import { useLangue } from '@/composables/langue'
import { ref, onMounted, onUnmounted } from 'vue'
import i from './icones.js'

const { tr, locale } = useLangue()

defineOptions({ name: 'PresencesSeance' })

const props = defineProps({ id: { type: String, required: true } })
const liste = ref(null)
const erreur = ref('')
let minuteur

async function charger() {
  try {
    const rep = await fetch(`/api/seances/${props.id}/presences`)
    if (!rep.ok) throw new Error()
    liste.value = await rep.json()
    erreur.value = ''
  } catch {
    erreur.value = tr(`Impossible de charger la liste.`)
  }
}

async function modifier(etudiant, statut) {
  const options = statut
    ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ statut }) }
    : { method: 'DELETE' }
  if (!statut && !window.confirm(`${tr('Retirer')} : ${etudiant.nom} ?`)) return
  const rep = await fetch(`/api/seances/${props.id}/presences/${etudiant.id}`, options)
  await charger()
  if (!rep.ok) erreur.value = tr(`Modification impossible.`)
}

const heure = (d) => (d ? new Date(d).toLocaleTimeString(locale.value) : '')

onMounted(() => {
  charger()
  minuteur = setInterval(charger, 3000)
})
onUnmounted(() => clearInterval(minuteur))
</script>

<template>
  <section>
    <p v-if="erreur" class="alerte" style="margin-bottom: 0.9rem">{{ erreur }}</p>
    <template v-if="liste">
      <div class="presences-tete">
        <div>
          <h2>{{ tr(`Suivi en direct`) }}</h2>
          <p class="sous">{{ tr(`Mise à jour automatique toutes les 3 secondes`) }}</p>
        </div>
        <strong>{{ liste.presents }} / {{ liste.effectif }} {{ tr(`présents`) }}</strong>
      </div>

      <div class="jauge">
        <i :style="{ width: (liste.effectif ? (100 * liste.presents) / liste.effectif : 0) + '%' }"></i>
      </div>

      <div class="defile">
        <table>
          <thead>
            <tr>
              <th>{{ tr(`Nom`) }}</th>
              <th>{{ tr(`Statut`) }}</th>
              <th>{{ tr(`Heure`) }}</th>
              <th>{{ tr(`Action`) }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="e in liste.etudiants" :key="e.id">
              <td><strong>{{ e.nom }}</strong></td>
              <td>
                <span class="etat" :class="e.statut || 'absent'">
                  {{ e.statut === 'present' ? tr(`Présent`) : e.statut === 'retard' ? tr(`En retard`) : tr(`Absent`) }}
                </span>
              </td>
              <td class="tabular" style="color: var(--muted)">{{ heure(e.heure) || '—' }}</td>
              <td>
                <div class="actions">
                  <button v-if="e.statut" class="danger btn-sm" @click="modifier(e)">
                    <svg class="ico" style="width: 0.85rem; height: 0.85rem" viewBox="0 0 24 24">
                      <path :d="i.xCircle" />
                    </svg>
                    {{ tr(`Retirer`) }}
                  </button>
                  <template v-else>
                    <button class="contour-brand btn-sm" @click="modifier(e, 'present')">{{ tr(`Présent`) }}</button>
                    <button class="btn-sm" @click="modifier(e, 'retard')">{{ tr(`En retard`) }}</button>
                  </template>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
    <p v-else-if="!erreur" class="vide">{{ tr(`Chargement de la liste…`) }}</p>
  </section>
</template>