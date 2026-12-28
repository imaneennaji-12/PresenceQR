<script setup>
import { computed, onMounted, ref } from 'vue'
import AdminLayout from './AdminLayout.vue'

const lignes = ref([])
const module = ref('')
const jours = ref(0)
const axe = ref('module')
const erreur = ref('')
const chargement = ref(true)
const axes = { module: 'Par module', groupe: 'Par groupe', enseignant: 'Par enseignant' }
const catalogue = ref([])
// tous les modules actifs, plus ceux désactivés qui ont un historique
const modules = computed(() => [...new Set([...catalogue.value, ...lignes.value.map((l) => l.module)])].sort())
const filtrees = computed(() => {
  const limite = jours.value ? Date.now() - jours.value * 86400000 : 0
  return lignes.value.filter((l) =>
    (!module.value || l.module === module.value) && new Date(l.debut.replace(' ', 'T')).getTime() >= limite)
})
function resume(liste) {
  const total = liste.length
  const absences = liste.filter((l) => l.statut === 'absent').length
  return { total, absences, taux: total ? Math.round((100 * (total - absences)) / total) : null }
}
const global = computed(() => resume(filtrees.value))
const seances = computed(() => new Set(filtrees.value.map((l) => l.seance)).size)
const tableau = computed(() => {
  const groupes = {}
  for (const l of filtrees.value) (groupes[l[axe.value]] ??= []).push(l)
  return Object.entries(groupes).map(([nom, liste]) => ({ nom, ...resume(liste) }))
})
const cartes = computed(() => [
  [global.value.taux === null ? '—' : global.value.taux + ' %', 'Taux de présence', 'c1'],
  [seances.value, 'Séances filtrées', 'c2'],
  [global.value.total, 'Statuts enregistrés', 'c3'],
  [global.value.absences, 'Absences', 'c4'],
])

// empêche un tableur d'exécuter une valeur comme une formule
const cellule = (v) => {
  const s = String(v ?? '')
  return '"' + (/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replaceAll('"', '""') + '"'
}
function exporter() {
  const colonnes = ['debut', 'module', 'groupe', 'enseignant', 'etudiant', 'email', 'statut', 'heure']
  const csv = [colonnes.join(';'), ...filtrees.value.map((l) => colonnes.map((c) => cellule(l[c])).join(';'))].join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }))
  a.download = `presences-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(a.href)
}
onMounted(async () => {
  const r = await fetch('/api/admin/rapports').catch(() => null)
  if (r?.ok) lignes.value = await r.json()
  else erreur.value = 'Impossible de charger les rapports.'
  const m = await fetch('/api/admin/modules').catch(() => null)
  if (m?.ok) catalogue.value = (await m.json()).modules.map((x) => x.intitule)
  chargement.value = false
})
</script>

<template>
  <AdminLayout titre="Rapports">
    <main>
      <section class="bloc">
        <div class="tete">
          <div><h2>Rapports de présence</h2><p>Analysez les relevés en choisissant une période et un axe.</p></div>
          <button class="plein" :disabled="!filtrees.length" @click="exporter">
            <svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></svg>Exporter en CSV</button>
        </div>
        <div class="filtres">
          <select v-model="module" aria-label="Module">
            <option value="">Tous les modules</option><option v-for="m in modules" :key="m">{{ m }}</option>
          </select>
          <select v-model.number="jours" aria-label="Période">
            <option :value="0">Toutes les dates</option><option :value="7">7 derniers jours</option>
            <option :value="30">30 derniers jours</option><option :value="90">90 derniers jours</option>
          </select>
        </div>
        <p v-if="chargement" role="status">Chargement…</p>
        <p v-if="erreur" class="alerte" role="alert">{{ erreur }}</p>
      </section>

      <section class="cartes">
        <article v-for="[valeur, texte, c] in cartes" :key="texte" :class="c"><strong>{{ valeur }}</strong>{{ texte }}</article>
      </section>

      <section class="bloc">
        <div class="onglets">
          <button v-for="(texte, cle) in axes" :key="cle" :class="{ plein: axe === cle }" :aria-pressed="axe === cle" @click="axe = cle">{{ texte }}</button>
        </div>
        <div class="defile">
          <table>
            <thead><tr><th>Catégorie</th><th>Statuts enregistrés</th><th>Absences</th><th>Présence</th></tr></thead>
            <tbody>
              <tr v-for="t in tableau" :key="t.nom">
                <td><strong>{{ t.nom }}</strong></td><td>{{ t.total }}</td><td>{{ t.absences }}</td>
                <td class="taux"><meter min="0" max="100" :value="t.taux"></meter> {{ t.taux }} %</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-if="!chargement && !tableau.length">Aucune séance terminée pour ces filtres.</p>
      </section>
    </main>
  </AdminLayout>
</template>
