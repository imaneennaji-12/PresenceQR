<script setup>
import { useLangue } from '@/composables/langue.js'
import { onMounted, ref } from 'vue'
import AdminLayout from './AdminLayout.vue'
import { lirePreferences } from './preferences.js'

const { tr } = useLangue()

defineOptions({ name: 'ParametresAdmin' })

const p = ref(null)
const emailInitial = ref('')
const erreur = ref('')
const occupe = ref(false)
const campus = ref('')
const prefs = ref(lirePreferences())
const erreurCampus = ref('')

async function enregistrerCampus() {
  erreurCampus.value = ''
  try {
    localStorage.setItem('preferences-notifications', JSON.stringify(prefs.value))
    const r = await fetch('/api/admin/campus', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ campus: campus.value }),
    })
    if (!r.ok) throw new Error()
    window.location.reload()
  } catch {
    erreurCampus.value = 'Enregistrement impossible.'
  }
}

async function enregistrer() {
  erreur.value = ''
  occupe.value = true
  try {
    const r = await fetch('/api/admin/profil', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(p.value),
    })
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).message ?? 'Une erreur est survenue.')
    window.location.reload()
  } catch (e) {
    erreur.value = e.message
    occupe.value = false
  }
}

onMounted(async () => {
  const c = await fetch('/api/admin/campus').catch(() => null)
  if (c?.ok) campus.value = (await c.json()).campus
  const r = await fetch('/api/admin/profil').catch(() => null)
  if (r?.ok) {
    p.value = await r.json()
    emailInitial.value = p.value.email
  } else {
    erreur.value = 'Impossible de charger le profil.'
  }
})
</script>

<template>
  <AdminLayout titre="Paramètres">
    <main>
      <p v-if="erreur && !p" class="alerte" role="alert">{{ tr(erreur) }}</p>

      <div v-if="p" class="rangee egale-haut">
        <section class="bloc">
          <div class="bloc-tete" style="margin-bottom: 0.4rem">
            <div>
              <h2>{{ tr('Mon profil') }}</h2>
              <p class="sous">{{ tr('Vos informations de compte administrateur.') }}</p>
            </div>
          </div>

          <form class="formulaire" @submit.prevent="enregistrer">
            <div class="info"><span>{{ tr('Identifiant') }}</span>ADM-{{ p.id }}</div>
            <div class="info"><span>{{ tr('Rôle') }}</span>{{ tr('Administrateur') }}</div>
            <label>{{ tr('Nom complet') }}<input v-model="p.nom" maxlength="120" required /></label>
            <label>{{ tr('Adresse e-mail') }}<input v-model="p.email" type="email" maxlength="180" required /></label>
            <label v-if="p.email !== emailInitial">
              {{ tr('Mot de passe actuel') }}
              <input v-model="p.motDePasse" type="password" autocomplete="current-password" required />
            </label>
            <p v-if="erreur" class="alerte" role="alert">{{ tr(erreur) }}</p>
            <button class="plein" :disabled="occupe">{{ tr('Enregistrer') }}</button>
            <RouterLink class="lien-securite" to="/mot-de-passe?retour=/admin/parametres">
              {{ tr('Changer mon mot de passe') }}
            </RouterLink>
          </form>
        </section>

        <section class="bloc">
          <div class="bloc-tete" style="margin-bottom: 0.4rem">
            <div>
              <h2>{{ tr('Paramètres du campus') }}</h2>
              <p class="sous">{{ tr('Personnalisez le nom et vos préférences de notification.') }}</p>
            </div>
          </div>

          <form class="formulaire" @submit.prevent="enregistrerCampus">
            <label>{{ tr('Nom du campus') }}<input v-model="campus" maxlength="80" required /></label>
            <fieldset class="choix">
              <legend>{{ tr('Notifications (sur cet appareil)') }}</legend>
              <label><input v-model="prefs.alertes" type="checkbox" />{{ tr('Recevoir les alertes de séance') }}</label>
              <label><input v-model="prefs.recap" type="checkbox" />{{ tr('Recevoir un récapitulatif à la clôture') }}</label>
            </fieldset>
            <p v-if="erreurCampus" class="alerte" role="alert">{{ tr(erreurCampus) }}</p>
            <button class="plein">{{ tr('Enregistrer') }}</button>
          </form>
        </section>
      </div>
    </main>
  </AdminLayout>
</template>
