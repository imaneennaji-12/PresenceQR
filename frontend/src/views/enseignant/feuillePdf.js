import { jsPDF } from 'jspdf'
import { autoTable } from 'jspdf-autotable'

const ROUILLE = [160, 77, 29]
const BLEU = [23, 49, 79]
const GRIS = [91, 107, 128]
const CREME = [247, 246, 242]
const STATUTS = {
  present: { texte: 'Présent', fond: [220, 247, 233], encre: [16, 107, 69] },
  retard: { texte: 'En retard', fond: [254, 243, 199], encre: [146, 64, 14] },
  absent: { texte: 'Absent', fond: [253, 228, 236], encre: [159, 30, 75] },
}
const arabe = /[\u0600-\u06FF]/

const jour = (d) => new Date(d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
const heure = (d) => new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })

// s : la séance ; data : réponse de /presences ; police : fichier Amiri en base64
export function creerFeuille(s, data, police, logos = {}) {
  const doc = new jsPDF()
  doc.addFileToVFS('Amiri-Regular.ttf', police)
  doc.addFont('Amiri-Regular.ttf', 'Amiri', 'normal')

  const ecrire = (texte, x, y, taille, couleur = BLEU, gras = false, options) => {
    doc.setFont('helvetica', gras ? 'bold' : 'normal')
    doc.setFontSize(taille)
    doc.setTextColor(...couleur)
    doc.text(String(texte), x, y, options)
  }
  const bloc = (x, y, l, h, couleur) => {
    doc.setFillColor(...couleur)
    doc.roundedRect(x, y, l, h, 3, 3, 'F')
  }

  // En-tête sobre : logo et nom de l'école
  let x = 14
  if (logos.ensa) {
    const { width, height } = doc.getImageProperties(logos.ensa)
    const echelle = Math.min(40 / width, 18 / height)
    doc.addImage(logos.ensa, x, 10, width * echelle, height * echelle)
    x += width * echelle + 6
  }
  ecrire('École Nationale des Sciences Appliquées de Safi', x, 18, 12, BLEU, true)
  ecrire('PrésenceQR · Gestion des présences', x, 24, 9, GRIS)
  doc.setDrawColor(...BLEU)
  doc.setLineWidth(0.8)
  doc.line(14, 32, 196, 32)
  doc.setLineWidth(0.2)

  ecrire('FEUILLE DE PRÉSENCE', 105, 43, 16, BLEU, true, { align: 'center' })
  ecrire(s.nom, 105, 50, 11, GRIS, false, { align: 'center', maxWidth: 180 })

  // Informations de la séance
  autoTable(doc, {
    startY: 56,
    margin: { left: 14, right: 14 },
    theme: 'grid',
    body: [
      ['Module', s.module, 'Groupe', s.groupe],
      ['Date', jour(s.debut), 'Horaires', `${heure(s.debut)} - ${heure(s.fin)}`],
    ],
    styles: { fontSize: 9.5, cellPadding: 3, textColor: BLEU, lineColor: [210, 205, 196] },
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: CREME, cellWidth: 24 },
      2: { fontStyle: 'bold', fillColor: CREME, cellWidth: 24 },
    },
  })

  // Totaux sur une ligne
  const retards = data.etudiants.filter((e) => e.statut === 'retard').length
  const taux = data.effectif ? Math.round((100 * data.presents) / data.effectif) : 0
  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 5,
    margin: { left: 14, right: 14 },
    theme: 'grid',
    head: [['Effectif', 'Présents', 'dont en retard', 'Absents', 'Taux de présence']],
    body: [[data.effectif, data.presents, retards, data.effectif - data.presents, `${taux} %`]],
    styles: { halign: 'center', textColor: BLEU, lineColor: [210, 205, 196] },
    headStyles: { fillColor: CREME, textColor: GRIS, fontSize: 8.5 },
    bodyStyles: { fontSize: 12, fontStyle: 'bold' },
  })

  // Liste nominale
  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 8,
    margin: { left: 14, right: 14, bottom: 22 },
    theme: 'plain',
    head: [['N°', 'Nom', 'Statut', 'Heure de présence']],
    body: data.etudiants.map((e, i) => [
      i + 1, e.nom, STATUTS[e.statut ?? 'absent'].texte, e.heure ? heure(e.heure) : '-',
    ]),
    styles: { fontSize: 10, cellPadding: 3.5, textColor: BLEU, lineColor: [230, 226, 218], lineWidth: { bottom: 0.2 } },
    headStyles: { fillColor: BLEU, textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [251, 250, 247] },
    columnStyles: { 0: { cellWidth: 14 }, 2: { cellWidth: 36 }, 3: { cellWidth: 42 } },
    didParseCell: ({ cell, column, section }) => {
      if (section !== 'body') return
      if (column.index === 2) {
        const c = Object.values(STATUTS).find((v) => v.texte === cell.raw)
        cell.styles.fillColor = c.fond
        cell.styles.textColor = c.encre
        cell.styles.fontStyle = 'bold'
      }
      if (arabe.test(cell.text.join(''))) {
        cell.styles.font = 'Amiri'
        cell.styles.fontStyle = 'normal'
        // jsPDF écrit de gauche à droite : on lie les lettres puis on inverse
        cell.text = cell.text.map((ligne) => [...doc.processArabic(ligne)].reverse().join(''))
      }
    },
  })

  // Pied de page
  const pages = doc.getNumberOfPages()
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p)
    doc.setDrawColor(238, 232, 250)
    doc.line(14, 283, 196, 283)
    ecrire(`Généré le ${new Date().toLocaleString('fr-FR')}`, 14, 289, 8, GRIS)
    ecrire(`Page ${p} / ${pages}`, 196, 289, 8, GRIS, false, { align: 'right' })
  }
  return doc
}

// Lit les logos déposés dans src/assets/logos/ (logo-ensa.png)
export async function lireLogos() {
  const fichiers = import.meta.glob('@/assets/logos/*.png', { eager: true, query: '?url', import: 'default' })
  const logos = {}
  for (const [chemin, url] of Object.entries(fichiers)) {
    const blob = await (await fetch(url)).blob()
    const image = await new Promise((ok) => {
      const lecteur = new FileReader()
      lecteur.onload = () => ok(lecteur.result)
      lecteur.readAsDataURL(blob)
    })
    if (chemin.includes('logo-ensa')) logos.ensa = image
  }
  return logos
}