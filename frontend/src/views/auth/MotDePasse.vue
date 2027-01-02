<script setup>
import ThemeSwitch from '@/components/ThemeSwitch.vue'
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import logoEnsa from '@/assets/logo_ensa.png'

const route = useRoute()
const router = useRouter()
const ancien = ref('')
const nouveau = ref('')
const confirmation = ref('')
const erreur = ref('')
const voirAncien = ref(false)
const voirNouveau = ref(false)
const voirConfirmation = ref(false)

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
  <main class="secure-page">
    <ThemeSwitch class="theme-flottant" />
    <header class="secure-header">
      <div class="secure-brand" aria-label="PrésenceQR">
        <span class="secure-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 17l2 2 4-5" /></svg>
        </span>
        <span>Présence<strong>QR</strong></span>
      </div>
      <img :src="logoEnsa" alt="ENSA Safi" />
    </header>

    <section class="secure-content">
      <div class="secure-intro">
        <span class="secure-eyebrow">Université Cadi Ayyad · ENSA Safi</span>
        <h1>Un accès personnel et sécurisé</h1>
        <p>Protégez votre espace PrésenceQR avec un mot de passe que vous seul connaissez.</p>
        <div class="secure-note">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 4v5c0 5-3.5 8.5-8 9-4.5-.5-8-4-8-9V7l8-4zM9 12l2 2 4-4" /></svg>
          <span>Votre compte est protégé par l’authentification ENSA Safi.</span>
        </div>
      </div>

      <form class="secure-card" @submit.prevent="valider">
        <span class="secure-kicker">PREMIÈRE CONNEXION</span>
        <h2>Sécurisez votre compte</h2>
        <p class="secure-description">Pour votre première connexion, veuillez définir un nouveau mot de passe personnel.</p>

        <label for="ancien">Ancien mot de passe</label>
        <div class="secure-field">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 11h12v9H6zM8 11V8a4 4 0 018 0v3" /></svg>
          <input id="ancien" v-model="ancien" :type="voirAncien ? 'text' : 'password'" autocomplete="current-password" required />
          <button type="button" class="secure-toggle" :aria-label="voirAncien ? 'Masquer le mot de passe' : 'Afficher le mot de passe'" @click="voirAncien = !voirAncien">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path v-if="!voirAncien" d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6zM9 12a3 3 0 106 0 3 3 0 10-6 0" /><path v-else d="M3 3l18 18M10.6 6.2A10.7 10.7 0 0112 6c6 0 10 6 10 6a16 16 0 01-3.1 3.5M6.2 6.2C3.5 8 2 12 2 12s4 6 10 6c1.2 0 2.3-.3 3.3-.7" /></svg>
          </button>
        </div>

        <label for="nouveau">Nouveau mot de passe</label>
        <div class="secure-field">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 11h12v9H6zM8 11V8a4 4 0 018 0v3" /></svg>
          <input id="nouveau" v-model="nouveau" :type="voirNouveau ? 'text' : 'password'" autocomplete="new-password" minlength="8" required />
          <button type="button" class="secure-toggle" :aria-label="voirNouveau ? 'Masquer le mot de passe' : 'Afficher le mot de passe'" @click="voirNouveau = !voirNouveau">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path v-if="!voirNouveau" d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6zM9 12a3 3 0 106 0 3 3 0 10-6 0" /><path v-else d="M3 3l18 18M10.6 6.2A10.7 10.7 0 0112 6c6 0 10 6 10 6a16 16 0 01-3.1 3.5M6.2 6.2C3.5 8 2 12 2 12s4 6 10 6c1.2 0 2.3-.3 3.3-.7" /></svg>
          </button>
        </div>
        <p class="secure-hint">8 caractères minimum.</p>

        <label for="confirmation">Confirmer le nouveau mot de passe</label>
        <div class="secure-field">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 11h12v9H6zM8 11V8a4 4 0 018 0v3" /></svg>
          <input id="confirmation" v-model="confirmation" :type="voirConfirmation ? 'text' : 'password'" autocomplete="new-password" required />
          <button type="button" class="secure-toggle" :aria-label="voirConfirmation ? 'Masquer le mot de passe' : 'Afficher le mot de passe'" @click="voirConfirmation = !voirConfirmation">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path v-if="!voirConfirmation" d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6zM9 12a3 3 0 106 0 3 3 0 10-6 0" /><path v-else d="M3 3l18 18M10.6 6.2A10.7 10.7 0 0112 6c6 0 10 6 10 6a16 16 0 01-3.1 3.5M6.2 6.2C3.5 8 2 12 2 12s4 6 10 6c1.2 0 2.3-.3 3.3-.7" /></svg>
          </button>
        </div>

        <p v-if="erreur" class="secure-error" role="alert">{{ erreur }}</p>
        <button class="secure-submit" type="submit">
          Mettre à jour mon mot de passe
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16M14 6l6 6-6 6" /></svg>
        </button>
        <p class="secure-footnote">Choisissez un mot de passe personnel et gardez-le confidentiel.</p>
      </form>
    </section>
  </main>
</template>

<style scoped>
* { box-sizing: border-box; }
.secure-page {
  --orange: #c76f37;
  --orange-dark: #a95a29;
  --navy: #222020;
  --surface: #fff;
  --soft: #f8f6f4;
  --line: #e7e1dc;
  --text: #262626;
  --muted: #77716c;
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  background: var(--soft);
  color: var(--text);
  font-family: 'Segoe UI', system-ui, sans-serif;
}
.secure-page svg { width: 1.1rem; height: 1.1rem; flex: none; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.secure-header { display: flex; align-items: center; justify-content: space-between; min-height: 4.2rem; padding: 0.55rem clamp(1.2rem, 5vw, 4rem); background: var(--surface); border-bottom: 3px solid var(--orange); box-shadow: 0 3px 15px #0000000d; }
.secure-brand { display: flex; align-items: center; gap: 0.65rem; color: var(--navy); font-size: 1.45rem; font-weight: 700; letter-spacing: -0.04em; }
.secure-brand strong { color: var(--orange); }
.secure-mark { display: grid; place-items: center; width: 2.45rem; height: 2.45rem; border-radius: 0.7rem; background: var(--navy); color: #fff; }
.secure-header img { width: auto; height: 2.8rem; max-width: 45vw; object-fit: contain; }
.secure-content { display: grid; grid-template-columns: minmax(0, 1fr) minmax(20rem, 29rem); align-items: center; gap: clamp(2rem, 7vw, 7rem); width: min(72rem, calc(100% - 3rem)); margin: auto; padding: 3rem 0; }
.secure-intro { max-width: 31rem; color: var(--navy); }
.secure-eyebrow, .secure-kicker { display: inline-block; color: var(--orange-dark); font-size: 0.72rem; font-weight: 700; letter-spacing: 0.09em; text-transform: uppercase; }
.secure-intro h1 { margin: 1rem 0 0.7rem; font-family: Georgia, 'Times New Roman', serif; font-size: clamp(2rem, 4vw, 3.25rem); line-height: 1.12; letter-spacing: -0.035em; }
.secure-intro > p { max-width: 26rem; margin: 0; color: var(--muted); font-size: 1rem; line-height: 1.7; }
.secure-note { display: flex; align-items: center; gap: 0.7rem; margin-top: 2rem; color: var(--navy); font-size: 0.83rem; line-height: 1.5; }
.secure-note svg { width: 1.35rem; height: 1.35rem; color: var(--orange); }
.secure-card { display: flex; flex-direction: column; padding: clamp(1.4rem, 3vw, 2.2rem); border: 1px solid var(--line); border-radius: 1rem; background: var(--surface); box-shadow: 0 1rem 3rem #302c2910; }
.secure-card h2 { margin: 0.55rem 0 0; color: var(--navy); font-family: Georgia, 'Times New Roman', serif; font-size: 1.8rem; line-height: 1.2; }
.secure-description { margin: 0.55rem 0 1.4rem; color: var(--muted); font-size: 0.88rem; line-height: 1.55; }
.secure-card label { margin: 0.75rem 0 0.4rem; color: var(--text); font-size: 0.82rem; font-weight: 600; }
.secure-field { display: flex; align-items: center; gap: 0.65rem; min-height: 2.9rem; padding: 0 0.7rem; border: 1px solid var(--line); border-radius: 0.65rem; background: #fff; color: var(--muted); transition: border-color 0.2s, box-shadow 0.2s; }
.secure-field:focus-within { border-color: var(--orange); box-shadow: 0 0 0 3px #c76f371a; }
.secure-field > svg { width: 1rem; height: 1rem; }
.secure-field input { flex: 1; width: 0; min-width: 0; height: 2.8rem; padding: 0; border: 0; outline: 0; background: transparent; color: var(--text); font: inherit; font-size: 0.9rem; }
.secure-toggle { display: grid; place-items: center; width: 2rem; height: 2rem; padding: 0; border: 0; border-radius: 0.45rem; background: transparent; color: var(--muted); cursor: pointer; }
.secure-toggle:hover { background: var(--soft); color: var(--orange-dark); }
.secure-toggle svg { width: 1rem; height: 1rem; }
.secure-hint { margin: 0.35rem 0 0; color: var(--muted); font-size: 0.73rem; }
.secure-error { margin: 1rem 0 0; padding: 0.7rem 0.8rem; border: 1px solid #f1c9c0; border-radius: 0.6rem; background: #fff5f2; color: #9f3528; font-size: 0.83rem; line-height: 1.45; }
.secure-submit { display: flex; align-items: center; justify-content: center; gap: 0.65rem; min-height: 3rem; margin-top: 1.2rem; padding: 0.75rem 1rem; border: 0; border-radius: 0.65rem; background: var(--orange); color: #fff; font: inherit; font-size: 0.88rem; font-weight: 700; cursor: pointer; transition: background 0.2s, transform 0.2s; }
.secure-submit:hover { background: var(--orange-dark); transform: translateY(-1px); }
.secure-submit:focus-visible, .secure-toggle:focus-visible { outline: 2px solid var(--navy); outline-offset: 3px; }
.secure-footnote { margin: 0.85rem 0 0; color: var(--muted); font-size: 0.72rem; line-height: 1.5; text-align: center; }
@media (max-width: 760px) {
  .secure-content { grid-template-columns: minmax(0, 1fr); gap: 1.5rem; width: min(34rem, calc(100% - 2rem)); padding: 2rem 0; }
  .secure-intro { text-align: center; }
  .secure-intro h1 { margin-top: 0.7rem; font-size: 2rem; }
  .secure-intro > p { margin-inline: auto; }
  .secure-note { justify-content: center; margin-top: 1rem; }
}
@media (max-width: 480px) {
  .secure-header { min-height: 3.8rem; padding-inline: 1rem; }
  .secure-brand { gap: 0.45rem; font-size: 1.25rem; }
  .secure-mark { width: 2.2rem; height: 2.2rem; }
  .secure-header img { height: 2.3rem; }
  .secure-content { width: calc(100% - 1.25rem); padding: 1.25rem 0; }
  .secure-intro h1 { font-size: 1.7rem; }
  .secure-intro > p { font-size: 0.87rem; }
  .secure-card { padding: 1.2rem; }
  .secure-card h2 { font-size: 1.55rem; }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { transition-duration: 0.01ms !important; }
}
</style>
