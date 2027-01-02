<script setup>
import { onMounted, ref } from 'vue'
import AdminLayout from './AdminLayout.vue'

defineOptions({ name: 'SallesAdmin' })

const salles = ref([])
const signalements = ref([])
const nom = ref('')
const erreur = ref('')

async function charger() {
  const [s, g] = await Promise.all([fetch('/api/admin/salles'), fetch('/api/admin/signalements')])
    .catch(() => [null, null])
  if (!s?.ok || !g?.ok) return (erreur.value = 'Impossible de charger les données.')
  salles.value = await s.json()
  signalements.value = await g.json()
}

async function envoyer(url, method, corps) {
  erreur.value = ''
  const r = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(corps ?? {}),
  }).catch(() => null)
  if (!r?.ok) erreur.value = (await r?.json().catch(() => null))?.message || 'Action impossible.'
  await charger()
  return r?.ok
}

async function ajouter() {
  if (await envoyer('/api/admin/salles', 'POST', { nom: nom.value })) nom.value = ''
}

onMounted(charger)
</script>

<template>
  <AdminLayout titre="Salles et signalements">
    <main>
      <p v-if="erreur" class="alerte" role="alert">{{ erreur }}</p>

      <section class="bloc salles">
        <h2>Problèmes de connexion signalés</h2>
        <ul>
          <li v-for="g in signalements" :key="g.id">
            <div>
              <strong>{{ g.salle }}</strong> · {{ g.auteur }} ({{ g.role }}) · {{ new Date(g.date).toLocaleString('fr-FR') }}
              <br />{{ g.description }}
            </div>
            <button v-if="g.statut === 'ouvert'" @click="envoyer(`/api/admin/signalements/${g.id}`, 'PATCH')">
              Marquer résolu
            </button>
            <span v-else>Résolu</span>
          </li>
        </ul>
        <p v-if="!signalements.length">Aucun signalement.</p>
      </section>

      <section class="bloc salles">
        <h2>Salles</h2>
        <form @submit.prevent="ajouter">
          <label>Nom de la salle <input v-model="nom" maxlength="50" required /></label>
          <button type="submit" class="plein">Ajouter la salle</button>
        </form>
        <ul>
          <li v-for="s in salles" :key="s.id">
            <strong>{{ s.nom }}</strong>
            <button @click="envoyer(`/api/admin/salles/${s.id}`, 'PATCH', { active: !s.active })">
              {{ s.active ? 'Désactiver' : 'Réactiver' }}
            </button>
          </li>
        </ul>
      </section>
    </main>
  </AdminLayout>
</template>

<style scoped>
.salles { margin-bottom: 18px; }
.salles ul { list-style: none; padding: 0; margin: 12px 0 0; }
.salles li { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid #8883; overflow-wrap: anywhere; }
.salles form { display: flex; flex-wrap: wrap; gap: 12px; align-items: flex-end; }
.salles label { display: flex; flex-direction: column; gap: 6px; }
.salles input { padding: 10px; border: 1px solid #8886; border-radius: 10px; font: inherit; }
</style>
