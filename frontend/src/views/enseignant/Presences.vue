<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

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
    erreur.value = 'Impossible de charger la liste.'
  }
}

async function modifier(etudiant, statut) {
  const options = statut
    ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ statut }) }
    : { method: 'DELETE' }
  if (!statut && !window.confirm(`Retirer la présence de ${etudiant.nom} ?`)) return
  const rep = await fetch(`/api/seances/${props.id}/presences/${etudiant.id}`, options)
  await charger()
  if (!rep.ok) erreur.value = 'Modification impossible.'
}

const heure = (d) => (d ? new Date(d).toLocaleTimeString('fr-FR') : '')

onMounted(() => {
  charger()
  minuteur = setInterval(charger, 3000)
})
onUnmounted(() => clearInterval(minuteur))
</script>

<template>
  <section>
    <p v-if="erreur">{{ erreur }}</p>
    <template v-if="liste">
      <h2>Présents : {{ liste.presents }} / {{ liste.effectif }}</h2>
      <div class="jauge"><i :style="{ width: (liste.effectif ? (100 * liste.presents) / liste.effectif : 0) + '%' }"></i></div>
      <div class="defile">
      <table>
        <thead>
          <tr><th>Nom</th><th>Statut</th><th>Heure</th><th>Action</th></tr>
        </thead>
        <tbody>
          <tr v-for="e in liste.etudiants" :key="e.id">
            <td>{{ e.nom }}</td>
            <td><span class="etat" :class="e.statut || 'absent'">{{ e.statut === 'present' ? 'Présent' : e.statut === 'retard' ? 'En retard' : 'Absent' }}</span></td>
            <td>{{ heure(e.heure) }}</td>
            <td>
              <button v-if="e.statut" @click="modifier(e)">Retirer</button>
              <template v-else>
                <button @click="modifier(e, 'present')">Présent</button>
                <button @click="modifier(e, 'retard')">En retard</button>
              </template>
            </td>
          </tr>
        </tbody>
      </table>
      </div>
    </template>
  </section>
</template>