<script setup>
import { onMounted, ref } from 'vue'
import AdminLayout from './AdminLayout.vue'
import { useLangue } from '@/composables/langue.js'

const { tr, locale } = useLangue()
const entrees = ref([])
const page = ref(0)
const suite = ref(false)
const chargement = ref(true)
const erreur = ref('')
const jour = (d) => new Date(d).toLocaleDateString(locale.value, { day: '2-digit', month: 'short', year: 'numeric' })
const heure = (d) => new Date(d).toLocaleTimeString(locale.value, { timeStyle: 'medium' })
const noms = ref({ utilisateurs: {}, groupes: {}, modules: {} })
const actions = {
  creation_compte: ['Compte créé', 'plus'], modification_compte: ['Compte modifié', 'edit'],
  reinitialisation: ['Mot de passe réinitialisé', 'edit'],
  creation_module: ['Module créé', 'plus'], modification_module: ['Module modifié', 'edit'],
  desactivation_module: ['Module désactivé', 'moins'],
  creation_groupe: ['Groupe créé', 'plus'], modification_groupe: ['Groupe modifié', 'edit'],
}
const types = { utilisateurs: 'Utilisateur', groupes: 'Groupe', modules: 'Module' }
// l'ordre de cette liste est aussi l'ordre d'affichage
const champs = { nom: 'Nom', role: 'Rôle', actif: 'Statut', enseignants: 'Enseignant', etudiants_ajoutes: 'Étudiants ajoutés', deplaces: 'Ancien groupe' }
const roles = { etudiant: 'Étudiant', enseignant: 'Enseignant', administrateur: 'Administrateur' }
const personne = (id) => noms.value.utilisateurs[id] ?? '#' + id

// ne garde que ce qui a changé : « ancien → nouveau »
function changements(e) {
  // l'ancien groupe est écrit à côté de chaque étudiant ajouté, pas dans une liste à part
  let donneesAvant = e.avant ?? {}
  let donneesApres = e.apres ?? {}
  const anciens = {}
  if (donneesApres.etudiants_ajoutes) {
    const { deplaces: d1, ...resteAvant } = donneesAvant
    const { deplaces: d2, ...resteApres } = donneesApres
    for (const d of d1 ?? d2 ?? []) anciens[d.etudiant] = noms.value.groupes[d.ancien] ?? '—'
    donneesAvant = resteAvant
    donneesApres = resteApres
  }
  const avant = Object.fromEntries(lignes(donneesAvant, anciens))
  const apres = Object.fromEntries(lignes(donneesApres, anciens))
  const ordre = Object.values(champs).map((c) => tr(c))
  return [...new Set([...Object.keys(avant), ...Object.keys(apres)])]
    .filter((champ) => avant[champ] !== apres[champ])
    .sort((a, b) => ordre.indexOf(a) - ordre.indexOf(b))
    .map((champ) => ({ champ, avant: avant[champ], apres: apres[champ] }))
}

// transforme les données enregistrées en lignes lisibles (une personne par ligne)
function lignes(v, anciens) {
  return Object.entries(v ?? {}).map(([cle, x]) => {
    let texte = String(x)
    if (cle === 'actif') texte = tr(x ? 'Actif' : 'Inactif')
    else if (cle === 'role') texte = tr(roles[x] ?? x)
    else if (cle === 'enseignants') texte = x.map(personne).join('\n') || '—'
    else if (cle === 'etudiants_ajoutes') texte = x.map((id) => personne(id) + (anciens[id] ? ` (${tr('Ancien groupe')} : ${anciens[id]})` : '')).join('\n') || '—'
    else if (cle === 'deplaces') texte = x.map((d) => `${personne(d.etudiant)} : ${noms.value.groupes[d.ancien] ?? '—'}`).join('\n') || '—'
    return [tr(champs[cle] ?? cle), texte]
  })
}

async function charger(p) {
  chargement.value = true
  erreur.value = ''
  const r = await fetch('/api/admin/journal?page=' + p).catch(() => null)
  if (r?.ok) {
    const j = await r.json()
    entrees.value = j.entrees
    noms.value = j.noms
    suite.value = j.suite
    page.value = p
  } else erreur.value = 'Impossible de charger le journal.'
  chargement.value = false
}
onMounted(() => charger(0))
</script>

<template>
  <AdminLayout titre="Journal d’audit">
    <main>
      <section class="bloc">
        <div class="tete">
          <div><h2>{{ tr('Journal d’audit') }}</h2><p>{{ tr('Lecture seule : les entrées ne peuvent pas être modifiées.') }}</p></div>
          <button class="btn" :disabled="chargement" @click="charger(0)">{{ tr('Actualiser') }}</button>
        </div>
        <p v-if="chargement" role="status">{{ tr('Chargement…') }}</p>
        <p v-if="erreur" class="alerte" role="alert">{{ tr(erreur) }}</p>
        <div class="defile">
          <table>
            <thead><tr>
              <th v-for="t in ['Date', 'Auteur', 'Action', 'Donnée', 'Changements']" :key="t">{{ tr(t) }}</th>
            </tr></thead>
            <tbody>
              <tr v-for="e in entrees" :key="e.id">
                <td class="quand">
                  <span class="principal">{{ jour(e.date) }}</span>
                  <span class="secondaire">{{ heure(e.date) }}</span>
                </td>
                <td>{{ e.auteur ?? '—' }}</td>
                <td><span class="badge" :class="actions[e.action]?.[1]">{{ tr(actions[e.action]?.[0] ?? e.action) }}</span></td>
                <td>
                  <span class="principal fort">{{ noms[e.donnee]?.[e.element] ?? '#' + e.element }}</span>
                  <span class="secondaire">{{ tr(types[e.donnee] ?? e.donnee) }}</span>
                </td>
                <td class="valeurs">
                  <template v-if="changements(e).length">
                    <div v-for="c in changements(e)" :key="c.champ" class="ligne">
                      <span class="libelle">{{ c.champ }} :</span>
                      <span class="valeur">
                        <template v-if="c.avant"><span class="ancien">{{ c.avant }}</span><span v-if="c.apres" class="fleche">→</span></template>
                        <span v-if="c.apres">{{ c.apres }}</span>
                      </span>
                    </div>
                  </template>
                  <span v-else class="ancien">—</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-if="!chargement && !erreur && !entrees.length">{{ tr('Aucune entrée.') }}</p>
        <div class="pages">
          <button class="btn" :disabled="!page || chargement" @click="charger(page - 1)">‹ {{ tr('Plus récentes') }}</button>
          <button class="btn" :disabled="!suite || chargement" @click="charger(page + 1)">{{ tr('Plus anciennes') }} ›</button>
        </div>
      </section>
    </main>
  </AdminLayout>
</template>

<style scoped>
/* une seule taille de texte, une seule graisse forte (le nom de la donnée) */
td { vertical-align: top; padding-top: 1rem; padding-bottom: 1rem; font-size: 0.875rem; font-weight: 400; line-height: 1.5rem; }
.principal, .secondaire { display: block; }
.fort { font-weight: 600; }
.secondaire { font-size: 0.75rem; line-height: 1.25rem; opacity: 0.6; }
td:not(.valeurs) { white-space: nowrap; }
.quand { font-variant-numeric: tabular-nums; }
.valeurs { width: 100%; min-width: 18rem; overflow-wrap: break-word; }
.ligne { display: flex; gap: 0.4rem; }
.libelle { flex: none; }
.valeur { white-space: pre-line; }
.fleche { margin: 0 0.35rem; }
.valeurs { font-size: 0.8125rem; line-height: 1.25rem; }
.ligne + .ligne { margin-top: 0.15rem; }
.badge { display: inline-block; padding: 0 0.65rem; border-radius: 1rem; font-size: 0.75rem; line-height: 1.5rem; font-weight: 600; white-space: nowrap; }
.plus { background: #dcf7e9; color: #106b45; }
.edit { background: #fff0d9; color: #8a4b00; }
.moins { background: #fde4ec; color: #9f1e4b; }
.pages { display: flex; justify-content: space-between; gap: 0.5rem; margin-top: 0.8rem; }
</style>