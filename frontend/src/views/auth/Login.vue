<script setup>
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { accueils } from '@/router'
import illustration from '@/assets/illustration-qr.svg'

const route = useRoute()
const router = useRouter()
const email = ref('')
const motDePasse = ref('')
const seSouvenir = ref(false)
const voir = ref(false)
const chargement = ref(false)
const erreur = ref('')
const succes = ref('')
const champs = reactive({ email: '', mdp: '' })
const fenetre = ref(null)

const icones = {
  qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 17l2 2 4-5',
  cadenas: 'M6 11h12v9H6zM8 11V8a4 4 0 018 0v3',
  mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
  oeil: 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6zM9 12a3 3 0 106 0 3 3 0 10-6 0',
  barre: 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6zM4 4l16 16',
  fleche: 'M4 12h16M14 6l6 6-6 6',
}

function valider() {
  champs.email = /^\S+@\S+\.\S+$/.test(email.value) ? '' : 'Saisissez une adresse e-mail valide.'
  champs.mdp = motDePasse.value ? '' : 'Saisissez votre mot de passe.'
  return !champs.email && !champs.mdp
}

async function seConnecter() {
  erreur.value = succes.value = ''
  if (!valider()) return
  chargement.value = true
  try {
    const r = await fetch('/api/auth/login', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: email.value,
        motDePasse: motDePasse.value,
        seSouvenir: seSouvenir.value,
      }),
    })
    if (r.ok) {
      const u = await r.json()
      const q = route.query.retour
      const retour =
        typeof q === 'string' && q.startsWith('/') && !q.startsWith('//') ? q : accueils[u.role]
      router.push(u.doitChanger ? { path: '/mot-de-passe', query: { retour } } : retour)
    } else if (r.status === 401) erreur.value = 'E-mail ou mot de passe incorrect.'
    else if (r.status === 429) erreur.value = 'Trop d’essais. Réessayez plus tard.'
    else erreur.value = 'La connexion est indisponible pour le moment.'
  } catch {
    erreur.value = 'Impossible de joindre le serveur.'
  } finally {
    chargement.value = false
  }
}
</script>

<template>
  <div class="page">
    <header>
      <p class="logo">
        <span class="marque"
          ><svg viewBox="0 0 24 24"><path :d="icones.qr" /></svg
        ></span>
        Présence<b>QR</b>
      </p>
      <span class="badge espace">● Espace universitaire</span>
    </header>

    <main>
      <section class="accueil">
        <span class="badge">✦ LA PRÉSENCE RÉINVENTÉE</span>
        <h1>La présence <span>intelligente,</span> simplement<b>.</b></h1>
        <p>Un scan, et vous êtes là. Redécouvrez le suivi des présences sur votre campus.</p>
        <img :src="illustration" alt="" />
      </section>

      <form class="carte" novalidate @submit.prevent="seConnecter">
        <span class="pastille"
          ><svg viewBox="0 0 24 24"><path :d="icones.cadenas" /></svg
        ></span>
        <h2>Bon retour !</h2>
        <p class="sous">Connectez-vous à votre espace PrésenceQR.</p>

        <label for="email">Adresse e-mail</label>
        <div class="champ" :class="{ invalide: champs.email }">
          <svg viewBox="0 0 24 24"><path :d="icones.mail" /></svg>
          <input
            id="email"
            v-model.trim="email"
            type="email"
            autocomplete="username"
            placeholder="Votre adresse e-mail"
            :aria-invalid="!!champs.email"
            aria-describedby="e-email"
          />
        </div>
        <small id="e-email" class="erreur">{{ champs.email }}</small>

        <label for="mdp">Mot de passe</label>
        <div class="champ" :class="{ invalide: champs.mdp }">
          <svg viewBox="0 0 24 24"><path :d="icones.cadenas" /></svg>
          <input
            id="mdp"
            v-model="motDePasse"
            :type="voir ? 'text' : 'password'"
            autocomplete="current-password"
            placeholder="Votre mot de passe"
            :aria-invalid="!!champs.mdp"
            aria-describedby="e-mdp"
          />
          <button
            type="button"
            class="oeil"
            :aria-label="voir ? 'Masquer le mot de passe' : 'Afficher le mot de passe'"
            @click="voir = !voir"
          >
            <svg viewBox="0 0 24 24"><path :d="voir ? icones.barre : icones.oeil" /></svg>
          </button>
        </div>
        <small id="e-mdp" class="erreur">{{ champs.mdp }}</small>

        <div class="options">
          <label><input v-model="seSouvenir" type="checkbox" /> Se souvenir de moi</label>
          <button type="button" class="lien" @click="fenetre.showModal()">
            Mot de passe oublié ?
          </button>
        </div>

        <p v-if="erreur" class="erreur" role="alert">{{ erreur }}</p>
        <p v-if="succes" class="succes" role="status">{{ succes }}</p>

        <button class="principal" :disabled="chargement">
          {{ chargement ? 'Connexion…' : 'Se connecter' }}
          <svg viewBox="0 0 24 24"><path :d="icones.fleche" /></svg>
        </button>
      </form>
    </main>

    <footer>© 2026 PrésenceQR</footer>

    <dialog ref="fenetre" aria-labelledby="oubli">
      <h2 id="oubli">Mot de passe oublié</h2>
      <p>Contactez l’administrateur pour obtenir un mot de passe temporaire.</p>
      <button type="button" class="principal" @click="fenetre.close()">Fermer</button>
    </dialog>
  </div>
</template>

<style>
body {
  margin: 0;
}
#app {
  max-width: none;
  margin: 0;
  padding: 0;
  display: block;
}
</style>

<style scoped>
* {
  box-sizing: border-box;
}
.page {
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  padding: 1rem clamp(1rem, 4vw, 4rem);
  background:
    radial-gradient(circle at 10% 35%, #ead9ff, transparent 45%),
    radial-gradient(circle at 60% 90%, #f1dcff, transparent 35%), #f9f7ff;
  color: #211640;
  font-family: 'Segoe UI', system-ui, sans-serif;
}
svg {
  width: 1.2rem;
  height: 1.2rem;
  flex: none;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}
header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.logo {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0;
  font-size: 1.25rem;
  font-weight: 700;
}
b {
  color: #7433e0;
}
.marque,
.pastille {
  display: grid;
  place-items: center;
  width: 2.3rem;
  height: 2.3rem;
  border-radius: 0.65rem;
}
.marque {
  background: #7433e0;
  color: #fff;
}
.pastille {
  background: #eee5ff;
  color: #6d28d9;
}
.badge {
  align-self: flex-start;
  padding: 0.3rem 0.8rem;
  border: 1px solid #ddd0f5;
  border-radius: 2rem;
  background: #ffffff80;
  font-size: 0.7rem;
  font-weight: 700;
  color: #5b1fa8;
}
.espace {
  align-self: center;
}
main {
  flex: 1;
  width: 100%;
  max-width: 75rem;
  margin: 0 auto;
  display: grid;
  grid-template-columns: 1.15fr 1fr;
  align-items: center;
  gap: clamp(1.5rem, 5vw, 5rem);
  padding: 1rem 0;
}
.accueil {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
h1 {
  margin: 0.8rem 0;
  font-size: clamp(2rem, min(4.5vw, 8vh), 3.8rem);
  line-height: 1.03;
  letter-spacing: -0.03em;
}
h1 span {
  display: block;
  width: max-content;
  background: linear-gradient(90deg, #6d28d9, #b0368f);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
.accueil p {
  max-width: 24rem;
  margin: 0;
  line-height: 1.6;
  color: #5d5478;
}
img {
  width: 100%;
  max-width: 28rem;
  max-height: 34vh;
  object-fit: contain;
  margin-top: 0.8rem;
  -webkit-mask-image: radial-gradient(closest-side, #000 75%, transparent);
  mask-image: radial-gradient(closest-side, #000 75%, transparent);
}
.carte {
  width: 100%;
  max-width: 24rem;
  justify-self: center;
  display: flex;
  flex-direction: column;
  padding: clamp(1.25rem, 3vw, 2rem);
  background: #fff;
  border-radius: 1.5rem;
  box-shadow: 0 1.5rem 4rem #6d28d91f;
}
h2 {
  margin: 0.8rem 0 0.2rem;
  font-size: 1.6rem;
}
.sous {
  margin: 0 0 1rem;
  font-size: 0.85rem;
  color: #5d5478;
}
label {
  font-size: 0.85rem;
  font-weight: 600;
}
.champ {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin-top: 0.4rem;
  padding: 0 0.8rem;
  border: 1px solid #e4daf7;
  border-radius: 0.7rem;
  background: #fbfaff;
  color: #8a7da8;
}
.champ:focus-within {
  border-color: #7433e0;
  box-shadow: 0 0 0 3px #7433e026;
}
.champ.invalide {
  border-color: #b00020;
}
.champ input {
  flex: 1;
  min-width: 0;
  height: 2.8rem;
  border: 0;
  outline: 0;
  background: none;
  font: inherit;
  font-size: 1rem;
}
small {
  min-height: 1.2rem;
  font-size: 0.75rem;
}
button {
  font: inherit;
  cursor: pointer;
}
.oeil,
.lien {
  border: 0;
  background: none;
  padding: 0.25rem;
}
.oeil {
  display: flex;
  color: inherit;
}
.lien {
  font-size: 0.8rem;
  font-weight: 600;
  color: #5b1fa8;
}
.options {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
}
.options label {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  font-weight: 400;
  font-size: 0.8rem;
}
input[type='checkbox'] {
  accent-color: #7433e0;
}
.principal {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 0.6rem;
  width: 100%;
  margin-top: 1rem;
  padding: 0.85rem;
  border: 0;
  border-radius: 0.7rem;
  color: #fff;
  font-weight: 600;
  background: linear-gradient(90deg, #6d28d9, #8b35e0);
  transition:
    transform 0.2s,
    box-shadow 0.2s;
}
.principal:hover:enabled {
  transform: translateY(-2px);
  box-shadow: 0 0.6rem 1.2rem #6d28d955;
}
.principal:disabled {
  opacity: 0.6;
  cursor: wait;
}
button:focus-visible {
  outline: 2px solid #7433e0;
  outline-offset: 2px;
}
.erreur {
  color: #b00020;
}
.succes {
  color: #106b35;
}
footer {
  padding-top: 0.8rem;
  border-top: 1px solid #e8defa;
  font-size: 0.8rem;
  color: #5d5478;
}
dialog {
  max-width: min(22rem, 90vw);
  border: 0;
  border-radius: 1.2rem;
  padding: 1.5rem;
  color: #211640;
}
dialog::backdrop {
  background: #21164066;
}

@media (max-width: 1023px) {
  main {
    grid-template-columns: 1fr 1fr;
    gap: 1.5rem;
  }
  h1 {
    font-size: clamp(2rem, 4.5vw, 2.8rem);
  }
}
@media (max-width: 700px) {
  .accueil,
  .espace,
  footer {
    display: none;
  }
  header {
    justify-content: center;
  }
  main {
    grid-template-columns: minmax(0, 1fr);
    align-content: center;
  }
}
@media (min-width: 1024px) {
  main {
    max-width: 72rem;
    grid-template-columns: minmax(0, 1fr) minmax(0, 26rem);
    gap: clamp(2rem, 4vw, 4rem);
  }
  .carte {
    max-width: none;
  }
  img {
    max-width: 32rem;
    max-height: 40vh;
  }
}
@media (min-width: 701px) and (max-height: 700px) {
  .page {
    padding-top: 0.5rem;
    padding-bottom: 0.5rem;
  }
  main {
    padding: 0.5rem 0;
  }
  .carte {
    padding: 1rem 1.5rem;
  }
  .pastille {
    width: 1.9rem;
    height: 1.9rem;
  }
  h2 {
    margin: 0.35rem 0 0;
    font-size: 1.35rem;
  }
  .sous {
    margin-bottom: 0.4rem;
  }
  .champ {
    margin-top: 0.2rem;
  }
  .champ input {
    height: 2.2rem;
  }
  small {
    min-height: 0.8rem;
  }
  .carte p.erreur,
  .carte p.succes {
    margin: 0.3rem 0 0;
    font-size: 0.8rem;
  }
  .principal {
    margin-top: 0.5rem;
    padding: 0.6rem;
  }
  h1 {
    margin: 0.5rem 0;
    font-size: clamp(2rem, 8.5vh, 3.8rem);
  }
  img {
    max-height: 31vh;
    margin-top: 0.3rem;
  }
  footer {
    padding-top: 0.4rem;
  }
}
</style>
