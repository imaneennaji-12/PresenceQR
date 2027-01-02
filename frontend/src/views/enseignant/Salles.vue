<script setup>
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import EnseignantLayout from './EnseignantLayout.vue'

const route = useRoute()
const choix = ref(typeof route.query.seance === 'string' ? route.query.seance : '')
const salles = ref([])
const seances = ref([])
const erreur = ref('')
const succes = ref('')

const quand = (d) => new Date(d).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
const actuelle = (id) => String(seances.value.find((s) => String(s.id) === choix.value)?.id_salle) === String(id)

async function charger() {
  erreur.value = ''
  const q = choix.value ? `?seance=${encodeURIComponent(choix.value)}` : ''
  const r = await fetch(`/api/seances/salles${q}`).catch(() => null)
  if (!r?.ok) return (erreur.value = 'Impossible de charger les salles.')
  const data = await r.json()
  salles.value = data.salles
  seances.value = data.seances
}

async function choisir(salle) {
  succes.value = ''
  const r = await fetch(`/api/seances/${choix.value}/salle`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id_salle: salle.id }),
  }).catch(() => null)
  const data = (await r?.json().catch(() => null)) ?? {}
  await charger()
  if (r?.ok) succes.value = data.message
  else erreur.value = data.message || 'Changement impossible.'
}

onMounted(charger)
</script>

<template>
  <EnseignantLayout titre="Salles libres">
    <main>
      <p v-if="erreur" class="alerte" role="alert">{{ erreur }}</p>
      <p v-if="succes" class="succes" role="status">{{ succes }}</p>

      <section class="bloc">
      <form class="ens-form-ligne" @submit.prevent>
        <label>Séance à déplacer
          <select v-model="choix" @change="succes = ''; charger()">
            <option value="">Aucune : voir les salles libres maintenant</option>
            <option v-for="s in seances" :key="s.id" :value="String(s.id)">
              {{ s.nom }} · {{ quand(s.debut) }} · {{ s.salle ?? 'sans salle' }}
            </option>
          </select>
        </label>
      </form>
      </section>

      <section class="bloc">
      <div class="defile">
        <table>
          <thead><tr><th>Salle</th><th>{{ choix ? 'Sur ce créneau' : 'Maintenant' }}</th><th>Action</th></tr></thead>
          <tbody>
            <tr v-for="s in salles" :key="s.id">
              <td>{{ s.nom }}</td>
              <td><span class="etat" :class="s.libre ? 'present' : 'absent'">{{ s.libre ? 'Libre' : 'Occupée' }}</span></td>
              <td>
                <span v-if="choix && actuelle(s.id)">Salle actuelle</span>
                <button v-else-if="choix && s.libre" :aria-label="`Choisir ${s.nom}`" @click="choisir(s)">Choisir</button>
                <span v-else>—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="!salles.length" class="sous">Aucune salle : demandez à l’administrateur d’en ajouter.</p>
      </section>
    </main>
  </EnseignantLayout>
</template>
