import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/prof/seance', component: () => import('@/views/enseignant/SeanceProfesseur.vue') },
    { path: '/prof/qr/:id', component: () => import('@/views/SeanceQR.vue') },
    { path: '/prof', component: () => import('@/views/enseignant/DashboardEnseignant.vue') },
    { path: '/prof/bilan', component: () => import('@/views/enseignant/Bilan.vue') },
  ],
})

export default router