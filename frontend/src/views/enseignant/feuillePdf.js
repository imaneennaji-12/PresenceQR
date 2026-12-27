import { jsPDF } from 'jspdf'
import { autoTable } from 'jspdf-autotable'

const VIOLET = [109, 40, 217]
const FONCE = [33, 22, 64]
const GRIS = [107, 98, 133]
const LAVANDE = [245, 240, 254]
const STATUTS = {
  present: { texte: 'Présent', fond: [220, 247, 233], encre: [16, 107, 69] },
  retard: { texte: 'En retard', fond: [254, 243, 199], encre: [146, 64, 14] },
  absent: { texte: 'Absent', fond: [253, 228, 236], encre: [159, 30, 75] },
}
const arabe = /[\u0600-\u06FF]/

const jour = (d) => new Date(d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
const heure = (d) => new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })

// s : la séance ; data : réponse de /presences ; police : fichier Amiri en base64
export function creerFeuille(s, data, police) {
  const doc = new jsPDF()
  doc.addFileToVFS('Amiri-Regular.ttf', police)
  doc.addFont('Amiri-Regular.ttf', 'Amiri', 'normal')

  const ecrire = (texte, x, y, taille, couleur = FONCE, gras = false, options) => {
    doc.setFont('helvetica', gras ? 'bold' : 'normal')
    doc.setFontSize(taille)
    doc.setTextColor(...couleur)
    doc.text(String(texte), x, y, options)
  }
  const bloc = (x, y, l, h, couleur) => {
    doc.setFillColor(...couleur)
    doc.roundedRect(x, y, l, h, 3, 3, 'F')
  }

  // Bandeau
  doc.setFillColor(...VIOLET)
  doc.rect(0, 0, 210, 42, 'F')
  doc.setFillColor(139, 53, 224)
  doc.circle(188, 4, 30, 'F')
  doc.setFillColor(157, 53, 179)
  doc.circle(205, 34, 18, 'F')
  ecrire('PrésenceQR', 14, 13, 11, [221, 214, 254], true)
  ecrire('Feuille de présence', 14, 27, 24, [255, 255, 255], true)
  ecrire(s.nom, 14, 36, 12, [237, 233, 254], false, { maxWidth: 140 })

  // Informations de la séance
  bloc(14, 49, 182, 28, LAVANDE)
  const info = (titre, valeur, x, y) => {
    ecrire(titre.toUpperCase(), x, y, 7.5, GRIS, true)
    ecrire(valeur, x, y + 5, 10.5, FONCE, false, { maxWidth: 85 })
  }
  info('Module', s.module, 20, 56)
  info('Groupe', s.groupe, 112, 56)
  info('Date', jour(s.debut), 20, 68)
  info('Horaires', `${heure(s.debut)} - ${heure(s.fin)}`, 112, 68)

  // Totaux
  const retards = data.etudiants.filter((e) => e.statut === 'retard').length
  const absents = data.effectif - data.presents
  const taux = data.effectif ? Math.round((100 * data.presents) / data.effectif) : 0
  const cartes = [
    ['Présents', data.presents, STATUTS.present],
    ['dont en retard', retards, STATUTS.retard],
    ['Absents', absents, STATUTS.absent],
    ['Effectif', data.effectif, { fond: LAVANDE, encre: VIOLET }],
  ]
  cartes.forEach(([titre, valeur, c], i) => {
    const x = 14 + i * 46.5
    bloc(x, 83, 42.5, 22, c.fond)
    ecrire(valeur, x + 6, 95, 20, c.encre, true)
    ecrire(titre, x + 6, 101, 8.5, c.encre)
  })

  // Taux de présence
  ecrire('Taux de présence', 14, 115, 9, GRIS, true)
  ecrire(`${taux} %`, 196, 115, 11, VIOLET, true, { align: 'right' })
  bloc(14, 118, 182, 4, [238, 232, 250])
  if (taux > 0) {
    doc.setFillColor(...VIOLET)
    doc.roundedRect(14, 118, Math.max((182 * taux) / 100, 4), 4, 2, 2, 'F')
  }

  // Liste nominale
  autoTable(doc, {
    startY: 130,
    margin: { left: 14, right: 14, bottom: 22 },
    theme: 'plain',
    head: [['N°', 'Nom', 'Statut', 'Heure de présence']],
    body: data.etudiants.map((e, i) => [
      i + 1, e.nom, STATUTS[e.statut ?? 'absent'].texte, e.heure ? heure(e.heure) : '-',
    ]),
    styles: { fontSize: 10, cellPadding: 3.5, textColor: FONCE, lineColor: [238, 232, 250], lineWidth: { bottom: 0.2 } },
    headStyles: { fillColor: FONCE, textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [251, 250, 255] },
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

  // Signature
  let y = doc.lastAutoTable.finalY + 16
  if (y > 262) {
    doc.addPage()
    y = 24
  }
  ecrire("Signature de l'enseignant", 132, y, 9, GRIS, true)
  doc.setDrawColor(...GRIS)
  doc.line(132, y + 14, 196, y + 14)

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