<script setup>
import { computed, onMounted, ref } from 'vue'
import AdminLayout from './AdminLayout.vue'
import campusModules from '@/assets/admin/campus-modules.jpg'
import i from './icones.js'

defineOptions({ name: 'ModulesAdmin' })

const data = ref({ modules: [], enseignants: [] })
const texte = ref('')
const mode = ref('')
const form = ref({})
const erreur = ref('')
const occupe = ref(false)
const fenetre = ref(null)
const accents = ['', 'accent-blue', 'accent-charcoal', 'accent-ochre']

const liste = computed(() =>
  data.value.modules.filter((m) =>
    (m.intitule + ' ' + m.code).toLowerCase().includes(texte.value.toLowerCase()),
  ),
)
const enseignant = (m) =>
  data.value.enseignants.find((e) => e.id === m.enseignant_id)?.nom ?? 'Non attribué'
const groupes = (m) => m.groupes.join(', ') || 'Aucune séance'
const presence = (m) =>
  m.attendus ? `${Math.round((100 * m.presences) / m.attendus)} %` : 'Aucune séance'

async function api(url = '', method = 'GET', corps) {
  erreur.value = ''
  occupe.value = true
  try {
    const r = await fetch('/api/admin/modules' + url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: corps && JSON.stringify(corps),
    })
    const j = await r.json().catch(() => ({}))
    if (!r.ok) throw new Error(j.message ?? 'Une erreur est survenue.')
    return j
  } catch (e) {
    erreur.value = e.message
  } finally {
    occupe.value = false
  }
}

async function charger() {
  const j = await api()
  if (j) data.value = j
}

function ouvrir(quoi, m) {
  mode.value = quoi
  erreur.value = ''
  form.value = m
    ? { ...m, enseignant_id: m.enseignant_id ?? '' }
    : { intitule: '', enseignant_id: '' }
  fenetre.value.showModal()
}

async function valider() {
  const f = form.value
  const j =
    mode.value === 'supprimer'
      ? await api('/' + f.id, 'DELETE')
      : await api(f.id ? '/' + f.id : '', f.id ? 'PUT' : 'POST', f)
  if (!j) return
  fenetre.value.close()
  charger()
}

onMounted(charger)
</script>

<template>
  <AdminLayout titre="Modules">
    <main>
      <section class="page-banner" :style="{ backgroundImage: `url(${campusModules})` }">
        <div>
          <h2>Catalogue des modules</h2>
          <p class="tabular">{{ liste.length }} module(s) actif(s)</p>
        </div>
        <div class="page-banner-actions">
          <button class="plein" @click="ouvrir('form')">
            <svg viewBox="0 0 24 24"><path :d="i.plus" /></svg>
            Ajouter un module
          </button>
        </div>
      </section>

      <section class="bloc">
        <div class="filtres">
          <span class="recherche">
            <svg viewBox="0 0 24 24"><path :d="i.loupe" /></svg>
            <input v-model="texte" type="search" placeholder="Rechercher un module ou un code…" aria-label="Rechercher" />
          </span>
        </div>

        <p v-if="erreur && !mode" class="alerte" role="alert">{{ erreur }}</p>

        <div v-if="liste.length" class="catalogue">
          <div v-for="(m, k) in liste" :key="m.id" class="module" :class="accents[k % accents.length]">
            <span class="code">
              <svg viewBox="0 0 24 24"><path :d="i.modules" /></svg>
              {{ m.code }}
            </span>
            <h3>{{ m.intitule }}</h3>
            <strong>{{ enseignant(m) }}</strong>
            <div class="actions">
              <button @click="ouvrir('details', m)">Détails</button>
              <button :aria-label="'Modifier ' + m.intitule" @click="ouvrir('form', m)">
                <svg viewBox="0 0 24 24"><path :d="i.crayon" /></svg>
              </button>
              <button :aria-label="'Désactiver ' + m.intitule" @click="ouvrir('supprimer', m)">
                <svg viewBox="0 0 24 24"><path :d="i.desactiver" /></svg>
              </button>
            </div>
          </div>
        </div>
        <p v-else class="vide">Aucun module pour le moment.</p>
      </section>
    </main>

    <dialog ref="fenetre" @close="mode = ''">
      <button class="croix" aria-label="Fermer" @click="fenetre.close()">✕</button>

      <div v-if="mode === 'details'">
        <h2>{{ form.intitule }}</h2>
        <dl>
          <div><dt>Code</dt><dd class="tabular">{{ form.code }}</dd></div>
          <div><dt>Enseignant</dt><dd>{{ enseignant(form) }}</dd></div>
          <div><dt>Groupes (séances)</dt><dd>{{ groupes(form) }}</dd></div>
          <div><dt>Présence</dt><dd class="tabular">{{ presence(form) }}</dd></div>
        </dl>
      </div>

      <div v-else-if="mode === 'supprimer'">
        <h2>Désactiver le module ?</h2>
        <p style="margin: 0 0 1rem; font-size: 0.85rem; color: var(--muted); line-height: 1.5">
          Le module « {{ form.intitule }} » sera retiré du catalogue. Son historique est conservé.
        </p>
        <p v-if="erreur" class="alerte" role="alert">{{ erreur }}</p>
        <button class="danger" :disabled="occupe" @click="valider">Confirmer la désactivation</button>
      </div>

      <form v-else-if="mode === 'form'" @submit.prevent="valider">
        <h2>{{ form.id ? 'Modifier le module' : 'Ajouter un module' }}</h2>
        <label>Nom<input v-model="form.intitule" maxlength="150" required /></label>
        <label>Code automatique<input :value="form.code ?? 'Généré à l’enregistrement'" readonly /></label>
        <label>
          Enseignant
          <select v-model="form.enseignant_id">
            <option value="">Non attribué</option>
            <option v-for="e in data.enseignants" :key="e.id" :value="e.id">{{ e.nom }}</option>
          </select>
        </label>
        <p v-if="erreur" class="alerte" role="alert">{{ erreur }}</p>
        <button class="plein" :disabled="occupe">Enregistrer</button>
      </form>
    </dialog>
  </AdminLayout>
</template>
