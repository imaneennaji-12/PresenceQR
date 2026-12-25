import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/prof/seance', component: () => import('@/views/enseignant/SeanceProfesseur.vue') },
  ],
})

export default router
