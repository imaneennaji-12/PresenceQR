<script setup>
import { computed, onMounted, ref } from 'vue'
import AdminLayout from './AdminLayout.vue'
import i from './icones.js'

const data = ref({ groupes: [], etudiants: [] })
const texte = ref('')
const mode = ref('')
const form = ref({})
const erreur = ref('')
const occupe = ref(false)
const fenetre = ref(null)
const crayon = 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4'
const liste = computed(() => data.value.groupes.filter((g) =>
  (g.nom + ' ' + g.code).toLowerCase().includes(texte.value.toLowerCase())))
const membres = (g) => data.value.etudiants.filter((e) => e.groupe_id === g.id)
const nomGroupe = (idGroupe) => data.value.groupes.find((g) => g.id === idGroupe)?.nom
const presence = (g) => (g.attendus ? `${Math.round((100 * g.presences) / g.attendus)} %` : 'Aucune séance')
const initiales = (nom) => nom.split(' ').map((m) => m[0]).join('').slice(0, 2).toUpperCase()

async function charger() {
  const r = await fetch('/api/admin/groupes').catch(() => null)
  if (r?.ok) data.value = await r.json()
  else erreur.value = 'Impossible de charger les groupes.'
}
function ouvrir(quoi, g) {
  mode.value = quoi
  erreur.value = ''
  form.value = g ? { ...g, membres: membres(g).map((e) => e.id) } : { nom: '', membres: [] }
  fenetre.value.showModal()
}
async function enregistrer() {
  erreur.value = ''
  occupe.value = true
  const f = form.value
  try {
    const r = await fetch('/api/admin/groupes' + (f.id ? '/' + f.id : ''), {
      method: f.id ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f),
    })
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).message ?? 'Une erreur est survenue.')
    fenetre.value.close()
    await charger()
  } catch (e) {
    erreur.value = e.message
  } finally {
    occupe.value = false
  }
}
onMounted(charger)
</script>

<template>
  <AdminLayout titre="Groupes">
    <main>
      <section class="bloc">
        <div class="tete">
          <div><h2>Groupes du campus</h2><p>{{ liste.length }} groupe(s)</p></div>
          <button class="plein" @click="ouvrir('form')">+ Ajouter un groupe</button>
        </div>
        <div class="filtres">
          <span class="recherche"><input v-model="texte" type="search" placeholder="Rechercher…" aria-label="Rechercher" /></span>
        </div>
        <p v-if="erreur && !mode" class="alerte" role="alert">{{ erreur }}</p>
        <div class="catalogue">
          <div v-for="(g, k) in liste" :key="g.id" class="module" :class="'c' + (2 + (k % 4))">
            <span class="code"><svg viewBox="0 0 24 24"><path :d="i.groupes" /></svg>{{ g.code }}</span>
            <h3>{{ g.nom }}</h3>
            <strong>{{ membres(g).length }} membre(s)</strong>
            <div class="actions">
              <button @click="ouvrir('details', g)">Détails</button>
              <button :aria-label="'Modifier ' + g.nom" @click="ouvrir('form', g)"><svg viewBox="0 0 24 24"><path :d="crayon" /></svg></button>
            </div>
          </div>
        </div>
        <p v-if="!liste.length">Aucun groupe pour le moment.</p>
      </section>
    </main>

    <dialog ref="fenetre" @close="mode = ''">
      <button class="croix" aria-label="Fermer" @click="fenetre.close()">✕</button>
      <div v-if="mode === 'details'">
        <h2>{{ form.nom }}</h2>
        <dl>
          <div><dt>Code</dt><dd>{{ form.code }}</dd></div>
          <div><dt>Présence</dt><dd>{{ presence(form) }}</dd></div>
        </dl>
        <h4>Membres du groupe</h4>
        <div v-for="e in membres(form)" :key="e.id" class="personne">
          <span class="avatar">{{ initiales(e.nom) }}</span>
          <div>{{ e.nom }}<br /><small>{{ e.email }}</small></div>
        </div>
        <p v-if="!membres(form).length">Aucun membre.</p>
      </div>
      <form v-else-if="mode === 'form'" @submit.prevent="enregistrer">
        <h2>{{ form.id ? 'Modifier le groupe' : 'Ajouter un groupe' }}</h2>
        <label>Nom<input v-model="form.nom" maxlength="100" required /></label>
        <label>Code automatique<input :value="form.code ?? 'Généré à l’enregistrement'" readonly /></label>
        <div class="membres">
          <div class="entete"><strong>Membres</strong><span>{{ form.membres.length }} sélectionné(s)</span></div>
          <p>Cocher un étudiant le déplace dans ce groupe.</p>
          <div class="liste">
            <label v-for="e in data.etudiants" :key="e.id" class="ligne">
              <input v-model="form.membres" type="checkbox" :value="e.id" :disabled="!!form.id && e.groupe_id === form.id" />
              <span class="avatar">{{ initiales(e.nom) }}</span>
              <span class="nom">{{ e.nom }}</span>
              <span v-if="e.groupe_id !== form.id" class="etiquette">{{ nomGroupe(e.groupe_id) }}</span>
            </label>
            <p v-if="!data.etudiants.length">Aucun étudiant.</p>
          </div>
        </div>
        <p v-if="erreur" class="alerte" role="alert">{{ erreur }}</p>
        <button class="plein" :disabled="occupe">Enregistrer</button>
      </form>
    </dialog>
  </AdminLayout>
</template>