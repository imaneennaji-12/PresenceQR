<script setup>
import { useLangue } from '@/composables/langue.js'
import { computed, onMounted, ref } from 'vue'
import AdminLayout from './AdminLayout.vue'
import campusGroupes from '@/assets/admin/campus-groupes.jpg'
import i from './icones.js'

const { tr } = useLangue()

defineOptions({ name: 'GroupesAdmin' })

const data = ref({ groupes: [], etudiants: [] })
const texte = ref('')
const mode = ref('')
const form = ref({})
const erreur = ref('')
const occupe = ref(false)
const fenetre = ref(null)
const accents = ['accent-blue', '', 'accent-ochre', 'accent-charcoal']

const liste = computed(() =>
  data.value.groupes.filter((g) =>
    (g.nom + ' ' + g.code).toLowerCase().includes(texte.value.toLowerCase()),
  ),
)
const membres = (g) => data.value.etudiants.filter((e) => e.groupe_id === g.id)
const nomGroupe = (idGroupe) => data.value.groupes.find((g) => g.id === idGroupe)?.nom
const presence = (g) =>
  g.attendus ? `${Math.round((100 * g.presences) / g.attendus)} %` : 'Aucune séance'
const initiales = (nom) =>
  nom
    .split(' ')
    .filter(Boolean)
    .map((m) => m[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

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
      method: f.id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(f),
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
      <section class="page-banner" :style="{ backgroundImage: `url(${campusGroupes})` }">
        <div>
          <h2>{{ tr('Groupes du campus') }}</h2>
          <p class="tabular">{{ liste.length }} groupe(s) actif(s)</p>
        </div>
        <div class="page-banner-actions">
          <button class="plein" @click="ouvrir('form')">
            <svg viewBox="0 0 24 24"><path :d="i.plus" /></svg>
            {{ tr('Ajouter un groupe') }}
          </button>
        </div>
      </section>

      <section class="bloc">
        <div class="filtres">
          <span class="recherche">
            <svg viewBox="0 0 24 24"><path :d="i.loupe" /></svg>
            <input v-model="texte" type="search" :placeholder="tr('Rechercher un groupe ou un code…')" :aria-label="tr('Rechercher')" />
          </span>
        </div>

        <p v-if="erreur && !mode" class="alerte" role="alert">{{ tr(erreur) }}</p>

        <div v-if="liste.length" class="catalogue">
          <div v-for="(g, k) in liste" :key="g.id" class="module" :class="accents[k % accents.length]">
            <span class="code">
              <svg viewBox="0 0 24 24"><path :d="i.groupes" /></svg>
              {{ g.code }}
            </span>
            <h3>{{ g.nom }}</h3>
            <strong class="tabular">{{ membres(g).length }} {{ tr('membre(s)') }}</strong>
            <div class="actions">
              <button @click="ouvrir('details', g)">{{ tr('Détails') }}</button>
              <button :aria-label="tr('Modifier') + ' ' + g.nom" @click="ouvrir('form', g)">
                <svg viewBox="0 0 24 24"><path :d="i.crayon" /></svg>
              </button>
            </div>
          </div>
        </div>
        <p v-else class="vide">{{ tr('Aucun groupe pour le moment.') }}</p>
      </section>
    </main>

    <dialog ref="fenetre" @close="mode = ''">
      <button class="croix" :aria-label="tr('Fermer')" @click="fenetre.close()">✕</button>

      <div v-if="mode === 'details'">
        <h2>{{ form.nom }}</h2>
        <dl>
          <div><dt>{{ tr('Code') }}</dt><dd class="tabular">{{ form.code }}</dd></div>
          <div><dt>{{ tr('Présence') }}</dt><dd class="tabular">{{ tr(presence(form)) }}</dd></div>
        </dl>
        <h3 style="margin: 1rem 0 0.6rem; font-size: 0.84rem; color: var(--charcoal)">
          {{ tr('Membres du groupe') }} ({{ membres(form).length }})
        </h3>
        <div style="display: flex; flex-direction: column; gap: 0.5rem">
          <div v-for="e in membres(form)" :key="e.id" class="personne">
            <span class="avatar ton-blue">{{ initiales(e.nom) }}</span>
            <div>
              <strong>{{ e.nom }}</strong><br />
              <small>{{ e.email }}</small>
            </div>
          </div>
        </div>
        <p v-if="!membres(form).length" class="vide">{{ tr('Aucun membre.') }}</p>
      </div>

      <form v-else-if="mode === 'form'" @submit.prevent="enregistrer">
        <h2>{{ tr(form.id ? 'Modifier le groupe' : 'Ajouter un groupe') }}</h2>
        <label>{{ tr('Nom') }}<input v-model="form.nom" maxlength="100" required /></label>
        <label>{{ tr('Code automatique') }}<input :value="form.code ?? tr('Généré à l’enregistrement')" readonly /></label>
        <div class="membres">
          <div class="entete">
            <strong>{{ tr('Membres') }}</strong>
            <span class="tabular">{{ form.membres.length }} {{ tr('sélectionné(s)') }}</span>
          </div>
          <p>{{ tr('Cocher un étudiant le déplace dans ce groupe.') }}</p>
          <div class="liste">
            <label v-for="e in data.etudiants" :key="e.id" class="ligne">
              <input
                v-model="form.membres"
                type="checkbox"
                :value="e.id"
                :disabled="!!form.id && e.groupe_id === form.id"
              />
              <span class="avatar ton-blue" style="width: 1.9rem; height: 1.9rem; font-size: 0.7rem">
                {{ initiales(e.nom) }}
              </span>
              <span class="nom">{{ e.nom }}</span>
              <span v-if="e.groupe_id !== form.id" class="etiquette">{{ nomGroupe(e.groupe_id) }}</span>
            </label>
            <p v-if="!data.etudiants.length" class="vide">{{ tr('Aucun étudiant.') }}</p>
          </div>
        </div>
        <p v-if="erreur" class="alerte" role="alert">{{ tr(erreur) }}</p>
        <button class="plein" :disabled="occupe">{{ tr('Enregistrer') }}</button>
      </form>
    </dialog>
  </AdminLayout>
</template>
