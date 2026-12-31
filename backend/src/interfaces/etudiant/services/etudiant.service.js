import crypto from 'node:crypto'

export const hacherSecret = (valeur) =>
  crypto.createHash('sha256').update(String(valeur)).digest('hex')

export function comparerHashSecurise(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false
  const bufA = Buffer.from(a, 'utf8')
  const bufB = Buffer.from(b, 'utf8')
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB)
}

export function normaliserCodeCourt(code) {
  if (typeof code !== 'string') return null
  const propre = code.trim().replace(/\s+/g, '').toUpperCase()
  return /^[A-F0-9]{6}$/.test(propre) ? propre : null
}

export function validerIdPositif(valeur) {
  if (typeof valeur !== 'string' && typeof valeur !== 'number') return null
  const texte = String(valeur).trim()
  if (!/^\d{1,15}$/.test(texte)) return null
  const n = Number(texte)
  return Number.isSafeInteger(n) && n > 0 ? n : null
}

export function calculerStatutPresence(maintenant, debut, seuilRetard = 15) {
  const limite = new Date(debut).getTime() + Math.max(0, Number(seuilRetard) || 0) * 60000
  return new Date(maintenant).getTime() <= limite ? 'present' : 'retard'
}

export function estDansFenetrePointage(maintenant, fin, delaiGrace = 0) {
  const limite = new Date(fin).getTime() + Math.max(0, Number(delaiGrace) || 0) * 60000
  return new Date(maintenant).getTime() < limite
}

export function verifierSecretValide(valeur, hashAttendu, expiration, maintenant = new Date()) {
  if (typeof valeur !== 'string' || !valeur.trim()) {
    return { valide: false, raison: 'Secret manquant.' }
  }
  if (!hashAttendu || !expiration) {
    return { valide: false, raison: 'Aucun code actif pour cette séance.' }
  }
  if (new Date(maintenant).getTime() >= new Date(expiration).getTime()) {
    return { valide: false, raison: 'Le QR code a expiré. Veuillez rescanner.' }
  }
  if (!comparerHashSecurise(hacherSecret(valeur.trim()), hashAttendu)) {
    return { valide: false, raison: 'Le code fourni est invalide.' }
  }
  return { valide: true, raison: null }
}

export function calculerTauxAssiduite(presents, retards, total) {
  const t = Number(total) || 0
  if (t <= 0) return null
  return Math.min(100, Math.round((100 * ((Number(presents) || 0) + (Number(retards) || 0))) / t))
}

export function validerMotifJustification(motif) {
  if (typeof motif !== 'string') {
    return { valide: false, motif: '', message: 'Le motif est obligatoire.' }
  }
  const propre = motif.trim()
  if (propre.length < 5) {
    return { valide: false, motif: propre, message: 'Décrivez le motif en au moins 5 caractères.' }
  }
  if (propre.length > 1000) {
    return { valide: false, motif: propre, message: 'Maximum 1000 caractères.' }
  }
  return { valide: true, motif: propre, message: null }
}
