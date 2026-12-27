<script setup>
import { ref, onMounted } from 'vue'
import { jsPDF } from 'jspdf'
import { autoTable } from 'jspdf-autotable'
import urlPolice from '@/assets/fonts/Amiri-Regular.ttf?url'

const seances = ref([])
const erreur = ref('')

const jour = (d) => new Date(d).toLocaleDateString('fr-FR')
const heure = (d) => new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
const libelles = { present: 'Présent', retard: 'En retard' }

onMounted(async () => {
  try {
    const rep = await fetch('/api/seances')
    if (!rep.ok) throw new Error()
    seances.value = await rep.json()
  } catch {
    erreur.value = 'Impossible de charger les séances.'
  }
})

const arabe = /[\u0600-\u06FF]/

// Police embarquée dans l'application : les polices par défaut du PDF n'ont pas l'arabe
async function ajouterPolice(doc) {
  const rep = await fetch(urlPolice)
  if (!rep.ok) throw new Error()
  const octets = new Uint8Array(await rep.arrayBuffer())
  let texte = ''
  for (const o of octets) texte += String.fromCharCode(o)
  doc.addFileToVFS('Amiri-Regular.ttf', window.btoa(texte))
  doc.addFont('Amiri-Regular.ttf', 'Amiri', 'normal')
}

async function exporter(s) {
  try {
    const rep = await fetch(`/api/seances/${s.id}/presences`)
    if (!rep.ok) throw new Error()
    const data = await rep.json()
    const doc = new jsPDF()
    await ajouterPolice(doc)
    doc.setFontSize(16)
    doc.text('Feuille de présence', 14, 18)
    doc.setFontSize(11)
    doc.text([
      `Module : ${s.module}`,
      `Groupe : ${s.groupe}`,
      `Séance : ${s.nom}`,
      `Date : ${jour(s.debut)}, de ${heure(s.debut)} à ${heure(s.fin)}`,
    ], 14, 28)
    autoTable(doc, {
      didParseCell: ({ cell }) => {
        if (arabe.test(cell.text.join(''))) {
          cell.styles.font = 'Amiri'
          cell.styles.fontStyle = 'normal'
          // jsPDF écrit de gauche à droite : on lie les lettres puis on inverse
          cell.text = cell.text.map((ligne) => [...doc.processArabic(ligne)].reverse().join(''))
        }
      },
      startY: 56,
      head: [['Nom', 'Statut', 'Heure de présence']],
      body: data.etudiants.map((e) => [e.nom, libelles[e.statut] ?? 'Absent', e.heure ? heure(e.heure) : '-']),
      foot: [[`Présents : ${data.presents}`, `Absents : ${data.effectif - data.presents}`, `Effectif : ${data.effectif}`]],
    })
    doc.save(`presence-seance-${s.id}.pdf`)
    erreur.value = ''
  } catch {
    erreur.value = "Impossible d'exporter la feuille."
  }
}
</script>

<template>
  <main>
    <h1>Mes séances</h1>
    <router-link to="/prof/seance">Nouvelle séance</router-link>
    | <router-link to="/prof/bilan">Bilan</router-link>
    <p v-if="erreur">{{ erreur }}</p>
    <table>
      <thead>
        <tr><th>Séance</th><th>Module</th><th>Groupe</th><th>Date</th><th>Statut</th><th>Actions</th></tr>
      </thead>
      <tbody>
        <tr v-for="s in seances" :key="s.id">
          <td>{{ s.nom }}</td>
          <td>{{ s.module }}</td>
          <td>{{ s.groupe }}</td>
          <td>{{ jour(s.debut) }} {{ heure(s.debut) }}</td>
          <td>{{ s.statut }}</td>
          <td>
            <router-link :to="`/prof/qr/${s.id}`">Voir</router-link>
            <button @click="exporter(s)">PDF</button>
          </td>
        </tr>
      </tbody>
    </table>
  </main>
</template>

<style scoped>
main { padding: 20px; overflow-x: auto; }
table { margin-top: 16px; border-collapse: collapse; }
th, td { border: 1px solid #ccc; padding: 6px 12px; }
button { margin-left: 10px; }
</style>