import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { exigerSession } from "../middlewares/auth.middleware.js";
import * as c from "./auth.controller.js";

// Derrière le serveur Vite, tous les téléphones ont la même adresse : le blocage est donc
// compté par compte, pour qu'un étudiant qui se trompe ne bloque pas toute la classe.
const essais = (limit, keyGenerator) => rateLimit({
  windowMs: 15 * 60 * 1000,
  limit,
  ...(keyGenerator && { keyGenerator }),
  skipSuccessfulRequests: true,
  message: { message: 'Trop d’essais. Réessayez dans 15 minutes.' },
})

// Une limite par compte évite qu’une adresse IP partagée bloque toute une classe.
// La limite par adresse reste un garde-fou contre les essais sur de nombreux comptes.
const parCompte = essais(10, (req) => `compte:${String(req.body?.email ?? '').trim().toLowerCase().slice(0, 200)}`)
const parAdresse = essais(200)
const parUtilisateur = essais(10, (req) => `utilisateur:${req.user.id_utilisateur}`)

const router = Router()
router.post('/login', parAdresse, parCompte, c.login)
router.post('/logout', c.logout)
router.get('/moi', exigerSession, c.moi)
router.post('/mot-de-passe', exigerSession, parUtilisateur, c.changerMotDePasse)
export default router
