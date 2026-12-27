<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import './auth.css'

const route = useRoute()
const router = useRouter()
const ancien = ref('')
const nouveau = ref('')
const confirmation = ref('')
const erreur = ref('')

async function valider() {
  erreur.value = ''
  if (nouveau.value !== confirmation.value) {
    erreur.value = 'Les deux mots de passe sont différents.'
    return
  }
  const r = await fetch('/api/auth/mot-de-passe', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ancien: ancien.value, nouveau: nouveau.value }),
  })
  if (r.ok) router.push(typeof route.query.retour === 'string' ? route.query.retour : '/login')
  else erreur.value = (await r.json().catch(() => ({}))).message ?? 'Échec du changement.'
}
</script>

<template>
  <main class="auth-page">
    <p class="auth-logo">Présence<b>QR</b></p>
    <form class="auth-carte" @submit.prevent="valider">
      <h1>Changer le mot de passe</h1>
      <p>Choisissez un mot de passe connu de vous seul.</p>
      <label
        >Ancien mot de passe
        <input v-model="ancien" type="password" autocomplete="current-password" required
      /></label>
      <label
        >Nouveau (8 caractères minimum)
        <input v-model="nouveau" type="password" autocomplete="new-password" minlength="8" required
      /></label>
      <label
        >Confirmation
        <input v-model="confirmation" type="password" autocomplete="new-password" required
      /></label>
      <p v-if="erreur" class="auth-erreur" role="alert">{{ erreur }}</p>
      <button class="auth-bouton">Enregistrer</button>
    </form>
  </main>
</template>
