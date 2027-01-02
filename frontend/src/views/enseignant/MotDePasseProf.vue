<script setup>
import { ref } from 'vue'
import { useLangue } from '@/composables/langue'
import EnseignantLayout from './EnseignantLayout.vue'

const { tr } = useLangue()
const actuel = ref('')
const nouveau = ref('')
const confirmation = ref('')
const erreur = ref('')
const succes = ref('')
const envoi = ref(false)

async function enregistrer() {
  erreur.value = succes.value = ''
  if (nouveau.value !== confirmation.value) return (erreur.value = tr('Les deux mots de passe sont différents.'))
  envoi.value = true
  const r = await fetch('/api/auth/mot-de-passe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ancien: actuel.value, nouveau: nouveau.value }),
  }).catch(() => null)
  envoi.value = false
  if (!r?.ok) return (erreur.value = (await r?.json().catch(() => null))?.message ?? tr('Échec du changement.'))
  actuel.value = nouveau.value = confirmation.value = ''
  succes.value = tr('Mot de passe modifié.')
}
</script>

<template>
  <EnseignantLayout :titre="tr('Changer le mot de passe')">
    <form class="mdp-prof" @submit.prevent="enregistrer">
      <label>{{ tr('Mot de passe actuel') }}
        <input v-model="actuel" type="password" autocomplete="current-password" required />
      </label>
      <label>{{ tr('Nouveau mot de passe') }}
        <input v-model="nouveau" type="password" autocomplete="new-password" minlength="8" required />
      </label>
      <label>{{ tr('Confirmer') }}
        <input v-model="confirmation" type="password" autocomplete="new-password" required />
      </label>
      <p v-if="erreur" class="mdp-erreur" role="alert">{{ erreur }}</p>
      <p v-if="succes" class="mdp-succes" role="status">{{ succes }}</p>
      <button type="submit" :disabled="envoi">{{ tr('Enregistrer') }}</button>
    </form>
  </EnseignantLayout>
</template>

<style scoped>
.mdp-prof { box-sizing: border-box; width: min(100%, 380px); margin: 24px; display: flex; flex-direction: column; gap: 14px; padding: 24px; background: #fff; color: #222020; border: 1px solid #e7e1dc; border-radius: 16px; }
.mdp-prof label { display: flex; flex-direction: column; gap: 6px; font-weight: 600; }
.mdp-prof input { box-sizing: border-box; width: 100%; padding: 11px; font: inherit; border: 1px solid #d9d2cc; border-radius: 10px; }
.mdp-prof button { padding: 12px; border: 0; border-radius: 10px; background: #a04d1d; color: #fff; font: inherit; font-weight: 700; cursor: pointer; }
.mdp-erreur, .mdp-succes { margin: 0; } .mdp-erreur { color: #9b2c2c; } .mdp-succes { color: #1d6b45; }
@media (max-width: 480px) { .mdp-prof { margin: 12px; width: auto; } }
</style>
