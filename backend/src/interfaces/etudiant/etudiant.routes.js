import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { exigerConnexion } from '../../middlewares/auth.middleware.js'
import { exigerRole } from '../../middlewares/role.middleware.js'
import * as c from './controllers/etudiant.controller.js'

const router = Router()
router.use(exigerConnexion, exigerRole('etudiant'))

const limiteCode = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => `etudiant:${req.user.id_utilisateur}`,
  message: { message: 'Trop de tentatives. Réessayez dans 15 minutes.' },
})

router.get('/tableau-de-bord', c.tableauDeBord)
router.get('/profil', c.profil)
router.get('/pointage/:id', c.detailSeancePointage)
router.post('/code-court/verifier', limiteCode, c.verifierCodeCourt)
router.post('/pointage', limiteCode, c.pointer)
router.get('/historique', c.historique)
router.get('/presences/:id', c.lirePresence)
router.get('/justifications', c.listerJustifications)
router.get('/justifications/:id', c.lireJustification)
router.post('/justifications', c.deposerJustification)

export default router
