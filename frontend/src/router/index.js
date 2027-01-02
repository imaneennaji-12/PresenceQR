import { createRouter, createWebHistory } from 'vue-router'

export const accueils = {
  administrateur: '/admin',
  enseignant: '/prof',
  etudiant: '/etudiant',
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', redirect: '/login' },
    { path: '/login', component: () => import('@/views/auth/Login.vue') },
    {
      path: '/mot-de-passe',
      component: () => import('@/views/auth/MotDePasse.vue'),
      meta: { connecte: true },
    },

    // Routes administrateur
    {
      path: '/admin',
      component: () => import('@/views/admin/DashboardAdmin.vue'),
      meta: { connecte: true, role: 'administrateur' },
    },
    {
      path: '/admin/utilisateurs',
      component: () => import('@/views/admin/Utilisateurs.vue'),
      meta: { connecte: true, role: 'administrateur' },
    },
    {
      path: '/admin/modules',
      component: () => import('@/views/admin/Modules.vue'),
      meta: { connecte: true, role: 'administrateur' },
    },
    {
      path: '/admin/groupes',
      component: () => import('@/views/admin/Groupes.vue'),
      meta: { connecte: true, role: 'administrateur' },
    },
    {
      path: '/admin/journal',
      component: () => import('@/views/admin/Journal.vue'),
      meta: { connecte: true, role: 'administrateur' },
    },
    {
      path: '/admin/rapports',
      component: () => import('@/views/admin/Rapports.vue'),
      meta: { connecte: true, role: 'administrateur' },
    },
    {
      path: '/admin/parametres',
      component: () => import('@/views/admin/Parametres.vue'),
      meta: { connecte: true, role: 'administrateur' },
    },

    // Routes enseignant
    {
      path: '/prof',
      component: () => import('@/views/enseignant/DashboardEnseignant.vue'),
      meta: { connecte: true, role: 'enseignant' },
    },
    {
      path: '/prof/seance',
      component: () => import('@/views/enseignant/SeanceProfesseur.vue'),
      meta: { connecte: true, role: 'enseignant' },
    },
    {
      path: '/prof/qr/:id',
      component: () => import('@/views/SeanceQR.vue'),
      meta: { connecte: true, role: 'enseignant' },
    },
    {
      path: '/prof/bilan',
      component: () => import('@/views/enseignant/Bilan.vue'),
      meta: { connecte: true, role: 'enseignant' },
    },
    {
      path: '/prof/justifications',
      component: () => import('@/views/enseignant/Justifications.vue'),
      meta: { connecte: true, role: 'enseignant' },
    },

    // Routes étudiant
    {
      path: '/etudiant',
      component: () => import('@/views/etudiant/DashboardEtudiant.vue'),
      meta: { connecte: true, role: 'etudiant' },
    },
    {
      path: '/etudiant/scanner',
      component: () => import('@/views/etudiant/ScannerQR.vue'),
      meta: { connecte: true, role: 'etudiant' },
    },
    {
      path: '/pointage/:id',
      component: () => import('@/views/etudiant/ScannerQR.vue'),
      meta: { connecte: true, role: 'etudiant' },
    },
    {
      path: '/etudiant/historique',
      component: () => import('@/views/etudiant/Historique.vue'),
      meta: { connecte: true, role: 'etudiant' },
    },
    {
      path: '/etudiant/justifications',
      component: () => import('@/views/etudiant/Justifications.vue'),
      meta: { connecte: true, role: 'etudiant' },
    },
    {
      path: '/etudiant/profil',
      component: () => import('@/views/etudiant/ProfilEtudiant.vue'),
      meta: { connecte: true, role: 'etudiant' },
    },
    { path: '/etudiant/mot-de-passe', component: () => import('@/views/etudiant/MotDePasseEtudiant.vue'), meta: { connecte: true, role: 'etudiant' } },
    { path: '/admin/mot-de-passe', component: () => import('@/views/admin/MotDePasseAdmin.vue'), meta: { connecte: true, role: 'administrateur' } },
    { path: '/prof/profil', component: () => import('@/views/enseignant/ProfilProfesseur.vue'), meta: { connecte: true, role: 'enseignant' } },
    { path: '/prof/mot-de-passe', component: () => import('@/views/enseignant/MotDePasseProf.vue'), meta: { connecte: true, role: 'enseignant' } },
    { path: '/prof/salles', component: () => import('@/views/enseignant/Salles.vue'), meta: { connecte: true, role: 'enseignant' } },
    { path: '/prof/signalement', component: () => import('@/views/enseignant/Signalement.vue'), meta: { connecte: true, role: 'enseignant' } },
    { path: '/admin/salles', component: () => import('@/views/admin/Salles.vue'), meta: { connecte: true, role: 'administrateur' } },
  ],
})

router.beforeEach(async (to) => {
  if (!to.meta.connecte) return

  const r = await fetch('/api/auth/moi', {
    credentials: 'include',
  }).catch(() => null)

  if (!r?.ok) return { path: '/login', query: { retour: to.fullPath } }

  const u = await r.json()

  if (u.doitChanger && to.path !== '/mot-de-passe') {
    return { path: '/mot-de-passe', query: { retour: to.fullPath } }
  }

  if (to.meta.role && to.meta.role !== u.role) return accueils[u.role]
})

export default router
