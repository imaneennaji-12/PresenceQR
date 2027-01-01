<script setup>
import { useLangue } from '@/composables/langue.js'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import AdminLayout from './AdminLayout.vue'
import Assiduite from './Assiduite.vue'
import campusGroupes from '@/assets/admin/campus-groupes.jpg'
import i from './icones.js'

const { tr } = useLangue()

defineOptions({ name: 'UtilisateursAdmin' })

const route = useRoute()
const data = ref({ utilisateurs: [], groupes: [] })
const texte = ref('')
const role = ref('')
const statut = ref('')
const form = ref(null)
const lecture = ref(false)
const modeImport = ref(false)
const fiche = ref(null)
const demande = ref(null)
const identifiant = (u) => ({ etudiant: 'ETU', enseignant: 'ENS', administrateur: 'ADM' })[u.role] + '-' + String(u.id)
const resultat = ref(null)
const erreur = ref('')
const occupe = ref(false)
const fenetre = ref(null)
const noms = { administrateur: 'Administrateur', enseignant: 'Enseignant', etudiant: 'Étudiant' }
const pages = { etudiant: 'Étudiants', enseignant: 'Enseignants' }
const titre = computed(() => pages[route.query.role] ?? 'Utilisateurs')

watch(
  () => route.query.role,
  (r) => {
    role.value = pages[r] ? r : ''
    texte.value = statut.value = ''
  },
  { immediate: true },
)

const initiales = (nom) =>
  nom
    .split(' ')
    .filter(Boolean)
    .map((m) => m[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

const tonAvatar = (r) =>
  r === 'etudiant' ? 'ton-blue' : r === 'enseignant' ? 'ton-brand' : ''

const ic = {
  importer: 'M12 3v12M7 8l5-5 5 5M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4',
  plus: i.plus,
  loupe: i.loupe,
  crayon: i.crayon,
}

const liste = computed(() =>
  data.value.utilisateurs.filter(
    (u) =>
      (u.nom + ' ' + u.email).toLowerCase().includes(texte.value.toLowerCase()) &&
      (!role.value || u.role === role.value) &&
      (!statut.value || String(u.actif) === statut.value),
  ),
)

async function api(url = '', options) {
  erreur.value = ''
  occupe.value = true
  try {
    const r = await fetch('/api/admin' + url, options)
    const j = await r.json().catch(() => ({}))
    if (!r.ok) throw new Error(j.message ?? 'Une erreur est survenue.')
    return j
  } catch (e) {
    erreur.value = e.message
  } finally {
    occupe.value = false
  }
}

const envoyer = (url, method, corps) =>
  api(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) })

const charger = async () => {
  const j = await api('/utilisateurs')
  if (j) data.value = j
}

function ouvrirImport() {
  demande.value = null
  form.value = resultat.value = null
  erreur.value = ''
  modeImport.value = true
  fenetre.value.showModal()
}

function modele() {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(['\uFEFFnom;email;role;groupe\n'], { type: 'text/csv' }))
  a.download = 'modele-utilisateurs.csv'
  a.click()
  URL.revokeObjectURL(a.href)
}

function ouvrir(u, seulementLire = false) {
  modeImport.value = false
  demande.value = null
  form.value = u ? { ...u } : { nom: '', email: '', role: role.value || 'etudiant', groupe: '' }
  lecture.value = seulementLire
  resultat.value = null
  erreur.value = ''
  fenetre.value.showModal()
}

async function enregistrer() {
  const f = form.value
  const j = f.id
    ? await envoyer('/utilisateurs/' + f.id, 'PATCH', f)
    : await envoyer('/utilisateurs', 'POST', f)
  if (!j) return
  if (j.motDePasse) montrer({ crees: [j], rejets: [] })
  else fenetre.value.close()
  charger()
}

function montrer(r) {
  modeImport.value = false
  form.value = null
  resultat.value = r
  if (!fenetre.value.open) fenetre.value.showModal()
}

function confirmer(titreConf, u, action) {
  form.value = resultat.value = null
  modeImport.value = false
  erreur.value = ''
  demande.value = { titre: titreConf, texte: `${u.nom} · ${u.email}`, action }
  if (!fenetre.value.open) fenetre.value.showModal()
}

const basculer = (u) =>
  confirmer(u.actif ? 'Désactiver le compte ?' : 'Activer le compte ?', u, async () => {
    await envoyer('/utilisateurs/' + u.id, 'PATCH', { actif: !u.actif })
    if (erreur.value) return
    fenetre.value.close()
    charger()
  })

function reinitialiser() {
  const u = { ...form.value }
  confirmer('Réinitialiser le mot de passe ?', u, async () => {
    const j = await api(`/utilisateurs/${u.id}/reinitialiser`, { method: 'POST' })
    if (!j) return
    demande.value = null
    montrer({ crees: [j], rejets: [] })
  })
}

async function importer(e) {
  const fichier = e.target.files[0]
  e.target.value = ''
  if (!fichier) return
  const j = await api('/import', {
    method: 'POST',
    headers: { 'Content-Type': 'text/csv' },
    body: await fichier.text(),
  })
  if (j) {
    montrer(j)
    charger()
  }
}

function telecharger() {
  const csv = 'email;mot_de_passe\n' + resultat.value.crees.map((c) => `${c.email};${c.motDePasse}`).join('\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  a.download = 'mots-de-passe.csv'
  a.click()
  URL.revokeObjectURL(a.href)
}

onMounted(charger)
</script>

<template>
  <AdminLayout :titre="titre">
    <main>
      <section class="page-banner" :style="{ backgroundImage: `url(${campusGroupes})` }">
        <div>
          <h2>{{ tr(titre === 'Utilisateurs' ? 'Gestion des utilisateurs' : titre) }}</h2>
          <p class="tabular">{{ liste.length }} compte(s) affiché(s)</p>
        </div>
        <div class="page-banner-actions">
          <button class="secondaire" @click="ouvrirImport">
            <svg viewBox="0 0 24 24"><path :d="ic.importer" /></svg>
            {{ tr('Importer un CSV') }}
          </button>
          <button class="plein" @click="ouvrir()">
            <svg viewBox="0 0 24 24"><path :d="ic.plus" /></svg>
            {{ tr('Ajouter') }}
          </button>
        </div>
      </section>

      <section class="bloc">
        <div class="filtres">
          <span class="recherche">
            <svg viewBox="0 0 24 24"><path :d="ic.loupe" /></svg>
            <input v-model="texte" type="search" :placeholder="tr('Rechercher un utilisateur…')" :aria-label="tr('Rechercher')" />
          </span>
          <select v-if="titre === 'Utilisateurs'" v-model="role" :aria-label="tr('Rôle')">
            <option value="">{{ tr('Tous les rôles') }}</option>
            <option v-for="(n, v) in noms" :key="v" :value="v">{{ tr(n) }}</option>
          </select>
          <select v-model="statut" :aria-label="tr('Statut')">
            <option value="">{{ tr('Tous les statuts') }}</option>
            <option value="true">{{ tr('Actif') }}</option>
            <option value="false">{{ tr('Inactif') }}</option>
          </select>
        </div>

        <p v-if="occupe" role="status" class="sous">{{ tr('Traitement en cours…') }}</p>
        <p v-if="erreur" class="alerte" role="alert">{{ tr(erreur) }}</p>

        <div class="defile">
          <table>
            <thead>
              <tr>
                <th>{{ tr('Nom') }}</th>
                <th>{{ tr('Rôle') }}</th>
                <th>{{ tr('Groupe') }}</th>
                <th>{{ tr('Statut') }}</th>
                <th>{{ tr('Actions') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="u in liste" :key="u.id">
                <td>
                  <div class="personne">
                    <span class="avatar" :class="tonAvatar(u.role)">{{ initiales(u.nom) }}</span>
                    <div>
                      <strong>{{ u.nom }}</strong><br />
                      <small>{{ u.email }}</small>
                    </div>
                  </div>
                </td>
                <td>
                  <span class="role-pill" :class="u.role">{{ tr(noms[u.role]) }}</span>
                </td>
                <td>{{ u.groupe ?? '—' }}</td>
                <td>
                  <span class="etat" :class="{ non: !u.actif }">
                    ● {{ tr(u.actif ? 'Actif' : 'Inactif') }}
                  </span>
                </td>
                <td>
                  <div class="actions">
                    <button @click="ouvrir(u, true)">{{ tr('Détails') }}</button>
                    <button v-if="u.role === 'etudiant'" @click="fiche.ouvrir(u)">{{ tr('Assiduité') }}</button>
                    <template v-if="u.id !== data.moi">
                      <button :aria-label="tr('Modifier') + ' ' + u.nom" @click="ouvrir(u)">
                        <svg viewBox="0 0 24 24"><path :d="ic.crayon" /></svg>
                      </button>
                      <button @click="basculer(u)">{{ tr(u.actif ? 'Désactiver' : 'Activer') }}</button>
                    </template>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-if="!occupe && !liste.length" class="vide" style="margin-top: 0.85rem">
          Aucun utilisateur ne correspond à ces filtres.
        </p>
      </section>
    </main>

    <dialog ref="fenetre">
      <button class="croix" :aria-label="tr('Fermer')" @click="fenetre.close()">✕</button>

      <div v-if="modeImport" class="import">
        <h2>{{ tr('Importer des utilisateurs') }}</h2>
        <p style="margin: 0; font-size: 0.83rem; color: var(--muted); line-height: 1.5">
          {{ tr('Colonnes attendues :') }} <strong>nom, email, role, groupe</strong>. {{ tr('Le groupe (nom ou code) est obligatoire pour les étudiants seulement.') }}
        </p>
        <button @click="modele">
          <svg viewBox="0 0 24 24"><path :d="ic.importer" /></svg>
          {{ tr('Télécharger le modèle') }}
        </button>
        <label>
          {{ tr('Fichier CSV') }}
          <input type="file" accept=".csv" :disabled="occupe" @change="importer" />
        </label>
        <p v-if="occupe" role="status" class="sous">{{ tr('Import en cours…') }}</p>
        <p v-if="erreur" class="alerte" role="alert">{{ tr(erreur) }}</p>
      </div>

      <div v-if="demande">
        <h2>{{ tr(demande.titre) }}</h2>
        <p style="margin: 0 0 0.9rem; font-size: 0.86rem; color: var(--muted)">{{ demande.texte }}</p>
        <p v-if="erreur" class="alerte" role="alert">{{ tr(erreur) }}</p>
        <button class="plein" :disabled="occupe" @click="demande.action">{{ tr('Confirmer') }}</button>
      </div>

      <div v-if="form && lecture">
        <h2>{{ tr('Fiche utilisateur') }}</h2>
        <dl>
          <div><dt>{{ tr('Nom') }}</dt><dd>{{ form.nom }}</dd></div>
          <div><dt>{{ tr('Identifiant') }}</dt><dd class="tabular">{{ identifiant(form) }}</dd></div>
          <div><dt>{{ tr('Adresse e-mail') }}</dt><dd>{{ form.email }}</dd></div>
          <div><dt>{{ tr('Rôle') }}</dt><dd>{{ tr(noms[form.role]) }}</dd></div>
          <div><dt>{{ tr('Groupe') }}</dt><dd>{{ form.groupe ?? '—' }}</dd></div>
          <div>
            <dt>{{ tr('Statut') }}</dt>
            <dd>
              <span class="etat" :class="{ non: !form.actif }">
                ● {{ tr(form.actif ? 'Actif' : 'Inactif') }}
              </span>
            </dd>
          </div>
        </dl>
      </div>

      <form v-if="form && !lecture" @submit.prevent="enregistrer">
        <h2>{{ tr(form.id ? 'Modifier l’utilisateur' : 'Ajouter un utilisateur') }}</h2>
        <label>{{ tr('Nom complet') }}<input v-model="form.nom" required /></label>
        <label>{{ tr('Adresse e-mail') }}<input v-model="form.email" type="email" required /></label>
        <label>
          {{ tr('Rôle') }}
          <select v-model="form.role">
            <option v-for="(n, v) in noms" :key="v" :value="v">{{ tr(n) }}</option>
          </select>
        </label>
        <label>
          {{ tr('Groupe (étudiants uniquement)') }}
          <select v-model="form.groupe" :required="form.role === 'etudiant'" :disabled="form.role !== 'etudiant'">
            <option v-for="g in data.groupes" :key="g">{{ g }}</option>
          </select>
        </label>
        <p v-if="erreur" class="alerte" role="alert">{{ tr(erreur) }}</p>
        <div class="boutons">
          <button class="plein" :disabled="occupe">{{ tr('Enregistrer') }}</button>
          <button v-if="form.id" type="button" @click="reinitialiser">{{ tr('Réinitialiser le mot de passe') }}</button>
        </div>
      </form>

      <div v-if="resultat" class="resultat">
        <h2>
          {{ tr(resultat.crees.length === 1 && !resultat.rejets.length ? 'Mot de passe temporaire' : 'Résultat de l’import') }}
        </h2>
        <div class="bilan">
          <span class="etat">● {{ resultat.crees.length }} compte(s)</span>
          <span v-if="resultat.rejets.length" class="etat non">● {{ resultat.rejets.length }} rejet(s)</span>
        </div>
        <template v-if="resultat.crees.length">
          <p>{{ tr('Notez ces mots de passe maintenant : ils ne seront plus affichés.') }}</p>
          <ul>
            <li v-for="c in resultat.crees" :key="c.email">
              <span>{{ c.email }}</span>
              <code>{{ c.motDePasse }}</code>
            </li>
          </ul>
        </template>
        <template v-if="resultat.rejets.length">
          <h3>{{ tr('Lignes rejetées') }}</h3>
          <ul class="rejets">
            <li v-for="r in resultat.rejets" :key="r.ligne">
              <strong>{{ tr('Ligne') }} {{ r.ligne }}</strong>
              <span>{{ tr(r.motif) }}</span>
            </li>
          </ul>
        </template>
        <button v-if="resultat.crees.length" class="plein" @click="telecharger">
          <svg viewBox="0 0 24 24"><path :d="i.telecharger" /></svg>
          {{ tr('Télécharger (CSV)') }}
        </button>
      </div>
    </dialog>

    <Assiduite ref="fiche" />
  </AdminLayout>
</template>
