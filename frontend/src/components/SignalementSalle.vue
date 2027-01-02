<script setup>
import { onMounted, ref } from 'vue'

const salles = ref([])
const liste = ref([])
const salle = ref('')
const description = ref('')
const erreur = ref('')
const succes = ref('')
const envoi = ref(false)

async function charger() {
  const [s, l] = await Promise.all([fetch('/api/signalements/salles'), fetch('/api/signalements')])
    .catch(() => [null, null])
  if (!s?.ok || !l?.ok) return (erreur.value = 'Impossible de charger les données.')
  salles.value = await s.json()
  liste.value = await l.json()
}

async function envoyer() {
  erreur.value = succes.value = ''
  envoi.value = true
  const r = await fetch('/api/signalements', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id_salle: salle.value, description: description.value }),
  }).catch(() => null)
  const data = await r?.json().catch(() => null)
  envoi.value = false
  if (!r?.ok) return (erreur.value = data?.message || 'Envoi impossible. Vérifiez la connexion.')
  succes.value = data.message
  description.value = ''
  await charger()
}

onMounted(charger)
</script>

<template>
  <section class="sig">
    <h2>Signaler un problème de connexion</h2>
    <p>Votre message est envoyé à l’administration.</p>
    <p v-if="erreur" class="sig-erreur" role="alert">{{ erreur }}</p>
    <p v-if="succes" class="sig-succes" role="status">{{ succes }}</p>
    <form @submit.prevent="envoyer">
      <label>Salle
        <select v-model="salle" required>
          <option value="" disabled>Choisir une salle</option>
          <option v-for="s in salles" :key="s.id" :value="s.id">{{ s.nom }}</option>
        </select>
      </label>
      <label>Description (10 à 500 caractères)
        <textarea v-model="description" rows="3" minlength="10" maxlength="500" required></textarea>
      </label>
      <button type="submit" class="plein" :disabled="envoi">Envoyer</button>
    </form>
  </section>
  <section class="sig">
    <h2>Mes signalements</h2>
    <ul v-if="liste.length">
      <li v-for="g in liste" :key="g.id">
        <strong>{{ g.salle }}</strong> · {{ new Date(g.date).toLocaleString('fr-FR') }} ·
        {{ g.statut === 'ouvert' ? 'En attente' : 'Résolu' }}
        <br />{{ g.description }}
      </li>
    </ul>
    <p v-else>Aucun signalement.</p>
  </section>
</template>

<style scoped>
.sig { background: #fff; color: #222020; border: 1px solid #e7e1dc; border-radius: 16px; padding: 22px; margin-bottom: 18px; }
.sig h2 { margin: 0 0 6px; font-size: 1.15rem; }
.sig form { display: flex; flex-direction: column; gap: 14px; margin-top: 14px; }
.sig label { display: flex; flex-direction: column; gap: 6px; font-weight: 600; }
.sig select, .sig textarea { box-sizing: border-box; width: 100%; padding: 11px; font: inherit; border: 1px solid #d9d2cc; border-radius: 10px; background: #fff; color: #222020; }
.sig button { align-self: flex-start; padding: 11px 22px; border: 0; border-radius: 10px; background: #a04d1d; color: #fff; font: inherit; font-weight: 700; cursor: pointer; }
.sig ul { list-style: none; margin: 0; padding: 0; }
.sig li { padding: 12px 0; border-bottom: 1px solid #e7e1dc; overflow-wrap: anywhere; }
.sig-erreur { color: #9b2c2c; } .sig-succes { color: #1d6b45; }
</style>
