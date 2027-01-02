<script setup>
defineOptions({
  name: 'AccueilPage',
})
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import './auth.css'

const router = useRouter()
const u = ref(null)
onMounted(async () => {
  const r = await fetch('/api/auth/moi', {
    credentials: 'include',
  })
  if (r.ok) u.value = await r.json()
})
async function deconnexion() {
  await fetch('/api/auth/logout', {
    method: 'POST',
    credentials: 'include',
  })
  router.push('/login')
}
</script>

<template>
  <main class="auth-page">
    <p class="auth-logo">Présence<b>QR</b></p>
    <section class="auth-carte">
      <h1 v-if="u">Bonjour {{ u.nom }}</h1>
      <p v-if="u">Rôle : {{ u.role }}</p>
      <RouterLink to="/mot-de-passe">Changer mon mot de passe</RouterLink>
      <button class="auth-bouton" @click="deconnexion">Se déconnecter</button>
    </section>
  </main>
</template>
