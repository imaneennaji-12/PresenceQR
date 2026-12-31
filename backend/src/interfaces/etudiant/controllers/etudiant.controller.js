import pool from '../../../config/database.js'
import {
  calculerStatutPresence,
  calculerTauxAssiduite,
  estDansFenetrePointage,
  hacherSecret,
  normaliserCodeCourt,
  validerIdPositif,
  validerMotifJustification,
  verifierSecretValide,
} from '../services/etudiant.service.js'

const h = (fn) => (req, res, next) => fn(req, res).catch(next)
const FIN_GRACE = "s.date_heure_fin + make_interval(mins => s.delai_grace_minutes)"
const memeGroupe = (idSeanceGroupe, idUserGroupe) =>
  Boolean(idUserGroupe) && String(idSeanceGroupe) === String(idUserGroupe)

// Résume l'état d'une séance pour l'écran de pointage
function formaterPointage(s, jetonValide = null, jetonMessage = null) {
  const dansFenetre = estDansFenetrePointage(s.maintenant, s.fin, s.delai_grace)
  const ouverte = s.statut === 'ouverte' && dansFenetre
  const dejaPointee = Boolean(s.id_presence)
  let raisonBlocage = null
  if (dejaPointee) raisonBlocage = 'Vous avez déjà pointé pour cette séance.'
  else if (s.statut !== 'ouverte') raisonBlocage = 'Cette séance est clôturée.'
  else if (!dansFenetre) raisonBlocage = 'La plage horaire est dépassée.'
  else if (jetonValide === false) raisonBlocage = jetonMessage

  return {
    id: s.id,
    nom: s.nom,
    module: s.module,
    codeModule: s.code_module,
    groupe: s.groupe,
    enseignant: s.enseignant,
    statut: s.statut,
    debut: s.debut,
    fin: s.fin,
    delaiGrace: s.delai_grace,
    seuilRetard: s.seuil_retard,
    ouverte,
    dejaPointee,
    presence: dejaPointee
      ? { statut: s.statut_presence, heurePointage: s.heure_pointage, origine: s.origine_presence }
      : null,
    jetonValide,
    raisonBlocage,
    statutPrevu: ouverte ? calculerStatutPresence(s.maintenant, s.debut, s.seuil_retard) : null,
  }
}

export const profil = h(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT u.id_utilisateur AS id, u.nom, u.email, u.role, u.date_creation,
            g.id_groupe, g.code_groupe, g.nom_groupe
     FROM utilisateurs u LEFT JOIN groupes g ON g.id_groupe = u.id_groupe
     WHERE u.id_utilisateur = $1`,
    [req.user.id_utilisateur],
  )
  const u = rows[0]
  if (!u) return res.status(404).json({ message: 'Profil introuvable.' })
  res.json({
    id: u.id,
    nom: u.nom,
    email: u.email,
    role: u.role,
    dateCreation: u.date_creation,
    groupe: u.id_groupe ? { id: u.id_groupe, code: u.code_groupe, nom: u.nom_groupe } : null,
  })
})

export const tableauDeBord = h(async (req, res) => {
  const idEtu = req.user.id_utilisateur
  const idGrp = req.user.id_groupe

  const [grp, st, ouv, evo, rec, jus] = await Promise.all([
    pool.query('SELECT id_groupe AS id, code_groupe AS code, nom_groupe AS nom FROM groupes WHERE id_groupe = $1', [idGrp]),
    pool.query(
      `SELECT COUNT(*) FILTER (WHERE p.statut = 'present')::int AS presents,
              COUNT(*) FILTER (WHERE p.statut = 'retard')::int AS retards,
              COUNT(*) FILTER (WHERE p.id_presence IS NULL AND (s.statut = 'cloturee' OR NOW() >= ${FIN_GRACE}))::int AS absences,
              COUNT(*) FILTER (WHERE p.id_presence IS NOT NULL OR s.statut = 'cloturee' OR NOW() >= ${FIN_GRACE})::int AS total
       FROM seances s LEFT JOIN presences p ON p.id_session = s.id_session AND p.id_etudiant = $1
       WHERE s.id_groupe = $2 AND s.statut <> 'brouillon'`,
      [idEtu, idGrp],
    ),
    pool.query(
      `SELECT s.id_session AS id, s.nom_session AS nom, m.nom_module AS module, m.code_module,
              u.nom AS enseignant, s.date_heure_debut AS debut, s.date_heure_fin AS fin,
              s.delai_grace_minutes AS delai_grace, p.statut AS statut_presence, p.date_heure_pointage AS heure_pointage
       FROM seances s
       JOIN modules m ON m.id_module = s.id_module
       JOIN utilisateurs u ON u.id_utilisateur = s.id_enseignant
       LEFT JOIN presences p ON p.id_session = s.id_session AND p.id_etudiant = $1
       WHERE s.id_groupe = $2 AND s.statut = 'ouverte' AND NOW() < ${FIN_GRACE}
       ORDER BY s.date_heure_debut ASC`,
      [idEtu, idGrp],
    ),
    pool.query(
      `SELECT to_char(s.date_heure_debut, 'DD/MM') AS jour,
              ROUND(100.0 * COUNT(p.id_presence) / NULLIF(COUNT(*), 0))::int AS taux
       FROM seances s LEFT JOIN presences p ON p.id_session = s.id_session AND p.id_etudiant = $1
       WHERE s.id_groupe = $2 AND s.statut <> 'brouillon'
         AND s.date_heure_debut > NOW() - INTERVAL '28 days' AND s.date_heure_debut <= NOW()
       GROUP BY jour, s.date_heure_debut::date ORDER BY s.date_heure_debut::date`,
      [idEtu, idGrp],
    ),
    pool.query(
      `SELECT s.id_session AS id, s.nom_session AS nom, m.nom_module AS module,
              to_char(s.date_heure_debut, 'DD/MM · HH24:MI') AS quand,
              p.statut AS statut_presence,
              (s.statut = 'ouverte' AND NOW() < ${FIN_GRACE}) AS en_cours
       FROM seances s JOIN modules m ON m.id_module = s.id_module
       LEFT JOIN presences p ON p.id_session = s.id_session AND p.id_etudiant = $1
       WHERE s.id_groupe = $2 AND s.statut <> 'brouillon'
       ORDER BY s.date_heure_debut DESC LIMIT 5`,
      [idEtu, idGrp],
    ),
    pool.query(
      `SELECT COUNT(*) FILTER (WHERE statut = 'en_attente')::int AS en_attente,
              COUNT(*) FILTER (WHERE statut = 'acceptee')::int AS acceptees,
              COUNT(*) FILTER (WHERE statut = 'refusee')::int AS refusees
       FROM justifications WHERE id_etudiant = $1`,
      [idEtu],
    ),
  ])

  const stats = st.rows[0] ?? { presents: 0, retards: 0, absences: 0, total: 0 }
  res.json({
    nom: req.user.nom,
    email: req.user.email,
    groupe: grp.rows[0] ?? null,
    taux: calculerTauxAssiduite(stats.presents, stats.retards, stats.total),
    stats: {
      ...stats,
      justificationsEnAttente: jus.rows[0]?.en_attente ?? 0,
      justificationsAcceptees: jus.rows[0]?.acceptees ?? 0,
      justificationsRefusees: jus.rows[0]?.refusees ?? 0,
    },
    seancesOuvertes: ouv.rows,
    evolution: evo.rows,
    recentes: rec.rows.map((r) => ({ ...r, etat: r.statut_presence ?? (r.en_cours ? 'en_cours' : 'absent') })),
  })
})

export const detailSeancePointage = h(async (req, res) => {
  const idSession = validerIdPositif(req.params.id)
  if (!idSession) return res.status(404).json({ message: 'Séance introuvable.' })
  const jeton = typeof req.query.t === 'string' ? req.query.t.trim() : ''

  const { rows } = await pool.query(
    `SELECT s.id_session AS id, s.id_groupe, s.nom_session AS nom, s.statut,
            s.date_heure_debut AS debut, s.date_heure_fin AS fin,
            s.delai_grace_minutes AS delai_grace, s.seuil_retard_minutes AS seuil_retard,
            m.nom_module AS module, m.code_module, g.nom_groupe AS groupe, u.nom AS enseignant,
            NOW() AS maintenant, p.id_presence, p.statut AS statut_presence,
            p.date_heure_pointage AS heure_pointage, p.origine AS origine_presence,
            ss.jeton_qr_hash, ss.date_expiration
     FROM seances s
     JOIN modules m ON m.id_module = s.id_module
     JOIN groupes g ON g.id_groupe = s.id_groupe
     JOIN utilisateurs u ON u.id_utilisateur = s.id_enseignant
     LEFT JOIN presences p ON p.id_session = s.id_session AND p.id_etudiant = $2
     LEFT JOIN seance_secrets ss ON ss.id_session = s.id_session
     WHERE s.id_session = $1`,
    [idSession, req.user.id_utilisateur],
  )
  const s = rows[0]
  if (!s || s.statut === 'brouillon') return res.status(404).json({ message: 'Séance introuvable.' })
  if (!memeGroupe(s.id_groupe, req.user.id_groupe)) {
    return res.status(403).json({ message: 'Cette séance ne correspond pas à votre groupe.' })
  }
  const check = jeton ? verifierSecretValide(jeton, s.jeton_qr_hash, s.date_expiration, s.maintenant) : null
  res.json(formaterPointage(s, check?.valide ?? null, check?.raison ?? null))
})

export const verifierCodeCourt = h(async (req, res) => {
  const code = normaliserCodeCourt(req.body?.codeCourt ?? req.body?.code_court)
  if (!code) return res.status(400).json({ message: 'Code invalide (6 caractères hexadécimaux).' })

  const { rows } = await pool.query(
    `SELECT s.id_session AS id, s.id_groupe, s.nom_session AS nom, s.statut,
            s.date_heure_debut AS debut, s.date_heure_fin AS fin,
            s.delai_grace_minutes AS delai_grace, s.seuil_retard_minutes AS seuil_retard,
            m.nom_module AS module, m.code_module, g.nom_groupe AS groupe, u.nom AS enseignant,
            NOW() AS maintenant, p.id_presence, p.statut AS statut_presence,
            p.date_heure_pointage AS heure_pointage, p.origine AS origine_presence
     FROM seance_secrets ss
     JOIN seances s ON s.id_session = ss.id_session
     JOIN modules m ON m.id_module = s.id_module
     JOIN groupes g ON g.id_groupe = s.id_groupe
     JOIN utilisateurs u ON u.id_utilisateur = s.id_enseignant
     LEFT JOIN presences p ON p.id_session = s.id_session AND p.id_etudiant = $2
     WHERE ss.code_court_hash = $1 AND ss.date_expiration > NOW()`,
    [hacherSecret(code), req.user.id_utilisateur],
  )
  const s = rows[0]
  if (!s) return res.status(404).json({ message: 'Code de séance invalide ou expiré.' })
  if (!memeGroupe(s.id_groupe, req.user.id_groupe)) {
    return res.status(403).json({ message: 'Cette séance ne correspond pas à votre groupe.' })
  }
  res.json(formaterPointage(s))
})

// Pointage transactionnel : identité = req.user, heure = CURRENT_TIMESTAMP serveur
export async function pointer(req, res, next) {
  const body = req.body ?? {}
  const jeton = typeof body.jeton === 'string' ? body.jeton.trim() : ''
  const code = normaliserCodeCourt(body.codeCourt ?? body.code_court)
  const modeQr = Boolean(jeton)
  const idSession = modeQr ? validerIdPositif(body.idSession ?? body.id_session) : null

  if (!modeQr && !code) return res.status(400).json({ message: 'Jeton QR ou code court requis.' })
  if (modeQr && !idSession) return res.status(400).json({ message: 'Séance invalide.' })

  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const { rows } = modeQr
      ? await client.query(
          `SELECT s.*, m.nom_module, ss.jeton_qr_hash AS secret_hash, ss.date_expiration, CURRENT_TIMESTAMP AS maintenant
           FROM seances s JOIN modules m ON m.id_module = s.id_module
           LEFT JOIN seance_secrets ss ON ss.id_session = s.id_session
           WHERE s.id_session = $1 FOR SHARE OF s`,
          [idSession],
        )
      : await client.query(
          `SELECT s.*, m.nom_module, ss.code_court_hash AS secret_hash, ss.date_expiration, CURRENT_TIMESTAMP AS maintenant
           FROM seance_secrets ss JOIN seances s ON s.id_session = ss.id_session
           JOIN modules m ON m.id_module = s.id_module
           WHERE ss.code_court_hash = $1 AND ss.date_expiration > CURRENT_TIMESTAMP FOR SHARE OF s`,
          [hacherSecret(code)],
        )

    const s = rows[0]
    if (!s || s.statut === 'brouillon') {
      await client.query('ROLLBACK')
      return res.status(404).json({ message: modeQr ? 'Séance introuvable.' : 'Code invalide ou expiré.' })
    }
    if (!memeGroupe(s.id_groupe, req.user.id_groupe)) {
      await client.query('ROLLBACK')
      return res.status(403).json({ message: 'Vous ne pouvez pointer que pour votre groupe.' })
    }
    const check = verifierSecretValide(modeQr ? jeton : code, s.secret_hash, s.date_expiration, s.maintenant)
    if (!check.valide) {
      await client.query('ROLLBACK')
      return res.status(403).json({ message: check.raison })
    }
    if (s.statut !== 'ouverte' || !estDansFenetrePointage(s.maintenant, s.date_heure_fin, s.delai_grace_minutes)) {
      await client.query('ROLLBACK')
      return res.status(409).json({ message: 'Cette séance n’accepte plus de pointage.' })
    }

    const statut = calculerStatutPresence(s.maintenant, s.date_heure_debut, s.seuil_retard_minutes)
    const { rows: [presence] } = await client.query(
      `INSERT INTO presences (id_session, id_etudiant, date_heure_pointage, statut, origine, id_auteur)
       VALUES ($1, $2, CURRENT_TIMESTAMP, $3, $4, $2)
       RETURNING id_presence AS id, id_session, date_heure_pointage AS heure_pointage, statut, origine`,
      [s.id_session, req.user.id_utilisateur, statut, modeQr ? 'qr' : 'code_court'],
    )
    await client.query('COMMIT')
    res.status(201).json({
      message: statut === 'present' ? 'Présence enregistrée.' : 'Présence enregistrée (en retard).',
      presence,
      seance: { id: s.id_session, nom: s.nom_session, module: s.nom_module },
    })
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {})
    if (e?.code === '23505') return res.status(409).json({ message: 'Vous avez déjà pointé pour cette séance.' })
    next(e)
  } finally {
    client.release()
  }
}

export const historique = h(async (req, res) => {
  const idEtu = req.user.id_utilisateur
  const idGrp = req.user.id_groupe
  const moduleFiltre = req.query.module ? validerIdPositif(req.query.module) : null
  const statutFiltre = typeof req.query.statut === 'string' ? req.query.statut.trim() : ''

  const [mods, rowsRes] = await Promise.all([
    pool.query(
      `SELECT DISTINCT m.id_module AS id, m.code_module AS code, m.nom_module AS nom
       FROM seances s JOIN modules m ON m.id_module = s.id_module
       WHERE s.id_groupe = $1 AND s.statut <> 'brouillon' ORDER BY m.nom_module`,
      [idGrp],
    ),
    pool.query(
      `SELECT s.id_session, s.nom_session, s.id_module, m.code_module, m.nom_module AS module,
              u.nom AS enseignant, s.date_heure_debut AS debut, s.date_heure_fin AS fin,
              p.id_presence, p.date_heure_pointage AS heure_pointage, p.statut AS statut_presence, p.origine,
              j.id_justification, j.statut AS statut_justification, j.commentaire_enseignant
       FROM seances s
       JOIN modules m ON m.id_module = s.id_module
       JOIN utilisateurs u ON u.id_utilisateur = s.id_enseignant
       LEFT JOIN presences p ON p.id_session = s.id_session AND p.id_etudiant = $1
       LEFT JOIN justifications j ON j.id_session = s.id_session AND j.id_etudiant = $1
       WHERE s.id_groupe = $2 AND s.statut <> 'brouillon'
         AND (p.id_presence IS NOT NULL OR s.statut = 'cloturee' OR NOW() >= ${FIN_GRACE})
       ORDER BY s.date_heure_debut DESC`,
      [idEtu, idGrp],
    ),
  ])

  const toutes = rowsRes.rows.map((r) => ({
    idSession: r.id_session,
    idPresence: r.id_presence,
    nomSession: r.nom_session,
    idModule: r.id_module,
    codeModule: r.code_module,
    module: r.module,
    enseignant: r.enseignant,
    debut: r.debut,
    fin: r.fin,
    heurePointage: r.heure_pointage,
    origine: r.origine,
    statut: r.statut_presence ?? 'absent',
    justification: r.id_justification
      ? { id: r.id_justification, statut: r.statut_justification, commentaire: r.commentaire_enseignant }
      : null,
  }))
  const presents = toutes.filter((r) => r.statut === 'present').length
  const retards = toutes.filter((r) => r.statut === 'retard').length
  const absences = toutes.filter((r) => r.statut === 'absent').length

  res.json({
    modules: mods.rows,
    resume: { total: toutes.length, presents, retards, absences, taux: calculerTauxAssiduite(presents, retards, toutes.length) },
    historique: toutes.filter((r) =>
      (!moduleFiltre || Number(r.idModule) === moduleFiltre) &&
      (!['present', 'retard', 'absent'].includes(statutFiltre) || r.statut === statutFiltre),
    ),
  })
})

export const lirePresence = h(async (req, res) => {
  const id = validerIdPositif(req.params.id)
  if (!id) return res.status(404).json({ message: 'Présence introuvable.' })
  const { rows } = await pool.query(
    `SELECT p.id_presence AS id, p.id_session, p.date_heure_pointage AS heure_pointage,
            p.statut, p.origine, s.nom_session, s.date_heure_debut AS debut, s.date_heure_fin AS fin, m.nom_module AS module
     FROM presences p JOIN seances s ON s.id_session = p.id_session JOIN modules m ON m.id_module = s.id_module
     WHERE p.id_presence = $1 AND p.id_etudiant = $2`,
    [id, req.user.id_utilisateur],
  )
  if (!rows[0]) return res.status(404).json({ message: 'Présence introuvable.' })
  res.json(rows[0])
})

export const listerJustifications = h(async (req, res) => {
  const [justifs, absences] = await Promise.all([
    pool.query(
      `SELECT j.id_justification AS id, j.id_session, j.motif, j.statut,
              j.commentaire_enseignant AS commentaire, j.date_depot, j.date_traitement,
              s.nom_session, s.date_heure_debut AS debut, s.date_heure_fin AS fin, m.nom_module AS module, u.nom AS enseignant
       FROM justifications j
       JOIN seances s ON s.id_session = j.id_session
       JOIN modules m ON m.id_module = s.id_module
       JOIN utilisateurs u ON u.id_utilisateur = s.id_enseignant
       WHERE j.id_etudiant = $1 ORDER BY j.date_depot DESC`,
      [req.user.id_utilisateur],
    ),
    pool.query(
      `SELECT s.id_session AS id, s.nom_session AS nom, s.date_heure_debut AS debut,
              s.date_heure_fin AS fin, m.nom_module AS module, u.nom AS enseignant
       FROM seances s
       JOIN modules m ON m.id_module = s.id_module
       JOIN utilisateurs u ON u.id_utilisateur = s.id_enseignant
       LEFT JOIN presences p ON p.id_session = s.id_session AND p.id_etudiant = $1
       LEFT JOIN justifications j ON j.id_session = s.id_session AND j.id_etudiant = $1
       WHERE s.id_groupe = $2 AND s.statut <> 'brouillon'
         AND (s.statut = 'cloturee' OR NOW() >= ${FIN_GRACE})
         AND p.id_presence IS NULL AND j.id_justification IS NULL
       ORDER BY s.date_heure_debut DESC`,
      [req.user.id_utilisateur, req.user.id_groupe],
    ),
  ])
  res.json({ justifications: justifs.rows, absencesAJustifier: absences.rows })
})

export const lireJustification = h(async (req, res) => {
  const id = validerIdPositif(req.params.id)
  if (!id) return res.status(404).json({ message: 'Justification introuvable.' })
  const { rows } = await pool.query(
    `SELECT j.id_justification AS id, j.id_session, j.motif, j.statut,
            j.commentaire_enseignant AS commentaire, j.date_depot, j.date_traitement,
            s.nom_session, s.date_heure_debut AS debut, m.nom_module AS module
     FROM justifications j JOIN seances s ON s.id_session = j.id_session JOIN modules m ON m.id_module = s.id_module
     WHERE j.id_justification = $1 AND j.id_etudiant = $2`,
    [id, req.user.id_utilisateur],
  )
  if (!rows[0]) return res.status(404).json({ message: 'Justification introuvable.' })
  res.json(rows[0])
})

export const deposerJustification = h(async (req, res) => {
  const idSession = validerIdPositif(req.body?.idSession ?? req.body?.id_session)
  if (!idSession) return res.status(400).json({ message: 'Séance invalide.' })
  const v = validerMotifJustification(req.body?.motif)
  if (!v.valide) return res.status(400).json({ message: v.message })

  const { rows } = await pool.query(
    `SELECT s.id_groupe, s.statut, s.date_heure_fin, s.delai_grace_minutes,
            CURRENT_TIMESTAMP AS maintenant, p.id_presence, j.id_justification
     FROM seances s
     LEFT JOIN presences p ON p.id_session = s.id_session AND p.id_etudiant = $2
     LEFT JOIN justifications j ON j.id_session = s.id_session AND j.id_etudiant = $2
     WHERE s.id_session = $1`,
    [idSession, req.user.id_utilisateur],
  )
  const s = rows[0]
  if (!s || s.statut === 'brouillon') return res.status(404).json({ message: 'Séance introuvable.' })
  if (!memeGroupe(s.id_groupe, req.user.id_groupe)) {
    return res.status(403).json({ message: 'Vous ne pouvez justifier qu’une absence de votre groupe.' })
  }
  if (s.statut !== 'cloturee' && estDansFenetrePointage(s.maintenant, s.date_heure_fin, s.delai_grace_minutes)) {
    return res.status(409).json({ message: 'La séance n’est pas encore clôturée.' })
  }
  if (s.id_presence) return res.status(409).json({ message: 'Vous êtes déjà présent à cette séance.' })
  if (s.id_justification) return res.status(409).json({ message: 'Justification déjà déposée.' })

  try {
    const { rows: [justification] } = await pool.query(
      `INSERT INTO justifications (id_session, id_etudiant, motif, statut, date_depot)
       VALUES ($1, $2, $3, 'en_attente', CURRENT_TIMESTAMP)
       RETURNING id_justification AS id, id_session, motif, statut, date_depot`,
      [idSession, req.user.id_utilisateur, v.motif],
    )
    res.status(201).json({ message: 'Justification envoyée.', justification })
  } catch (e) {
    if (e?.code === '23505') return res.status(409).json({ message: 'Justification déjà déposée.' })
    throw e
  }
})
