import express, { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { exigerConnexion } from '../../middlewares/auth.middleware.js'
import { exigerRole } from '../../middlewares/role.middleware.js'
import { tableauDeBord } from './controllers/admin.controller.js'
import * as u from './controllers/utilisateurs.controller.js'

import * as m from './controllers/modules.controller.js'

import * as g from './controllers/groupes.controller.js'

import { rapports } from './controllers/rapports.controller.js'

import { modifierProfil, profil } from './controllers/profil.controller.js'

import { notifications } from './controllers/notifications.controller.js'

import { ecrireCampus, lireCampus } from './controllers/campus.controller.js'

import { assiduite } from './controllers/assiduite.controller.js'

import { journal } from './controllers/audit.controller.js'
import * as sa from './controllers/salles.controller.js'

const router = Router()
router.use(exigerConnexion, exigerRole('administrateur'))
// demande sans corps : objet vide au lieu d'une erreur 500
router.use((req, res, next) => {
  req.body ??= {}
  next()
})
router.param('id', (req, res, next, id) =>
  /^\d{1,18}$/.test(id) ? next() : res.status(400).json({ message: 'Identifiant invalide' }))
router.get('/tableau-de-bord', tableauDeBord)
router.get('/salles', sa.listerSalles)
router.post('/salles', sa.ajouterSalle)
router.patch('/salles/:id', sa.activerSalle)
router.get('/signalements', sa.listerSignalements)
router.patch('/signalements/:id', sa.resoudreSignalement)
router.get('/utilisateurs', u.lister)
router.post('/utilisateurs', u.ajouter)
router.patch('/utilisateurs/:id', u.modifier)
router.post('/utilisateurs/:id/reinitialiser', u.reinitialiser)
router.post('/import', express.text({ type: 'text/csv', limit: '500kb' }), u.importer)
router.get('/modules', m.lister)
router.post('/modules', m.enregistrer)
router.put('/modules/:id', m.enregistrer)
router.delete('/modules/:id', m.supprimer)
router.get('/groupes', g.lister)
router.post('/groupes', g.enregistrer)
router.put('/groupes/:id', g.enregistrer)
router.get('/rapports', rapports)
router.get('/journal', journal)
router.get('/profil', profil)
router.patch('/profil',
  rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, skipSuccessfulRequests: true }), modifierProfil)
router.get('/notifications', notifications)
router.get('/campus', lireCampus)
router.put('/campus', ecrireCampus)
router.get('/utilisateurs/:id/assiduite', assiduite)
// valeurs refusées par PostgreSQL (nombre trop grand, texte trop long...) : 400
router.use((e, req, res, next) =>
  ['22003', '22P02', '22001', '23503'].includes(e.code)
    ? res.status(400).json({ message: 'Valeur invalide' })
    : next(e))
export default router
