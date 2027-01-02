<script setup>
defineOptions({ name: 'LoginPage' })
import { useTheme } from '@/composables/theme'
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { accueils } from '@/router'
import campus from '@/assets/ensa.png'
import logoEnsa from '@/assets/logo_ensa.png'
import { useLangue } from '@/composables/langue'

const route = useRoute()
const router = useRouter()
const email = ref('')
const motDePasse = ref('')
const seSouvenir = ref(false)
const voir = ref(false)
const chargement = ref(false)
const erreur = ref('')
const succes = ref('')
const { sombre: modeSombre } = useTheme()
const champs = reactive({ email: '', mdp: '' })
const fenetre = ref(null)
const annee = new Date().getFullYear()

const { langues, langue, changerLangue } = useLangue()
const cles = [
  'uni',
  'bienvenue',
  'ecole',
  'desc',
  'f1',
  'f2',
  'f3',
  'titre',
  'sous',
  'email',
  'emailPh',
  'mdp',
  'mdpPh',
  'voir',
  'cacher',
  'souvenir',
  'oubli',
  'bouton',
  'attente',
  'aide',
  'admin',
  'oubliTexte',
  'fermer',
  'clair',
  'sombre',
  'errEmail',
  'errMdp',
  'err401',
  'err429',
  'errAutre',
  'errReseau',
]
const textes = {
  fr: [
    'Université Cadi Ayyad',
    'La présence intelligente,',
    'au service de l’excellence.',
    'Un espace simple et sécurisé pour le suivi des présences universitaires.',
    'Pointage QR sécurisé',
    'Accès contrôlé par rôle',
    'Suivi en temps réel',
    'Connexion',
    'Connectez-vous à votre espace.',
    'Adresse e-mail',
    'Votre adresse e-mail',
    'Mot de passe',
    'Votre mot de passe',
    'Afficher le mot de passe',
    'Masquer le mot de passe',
    'Se souvenir de moi',
    'Mot de passe oublié ?',
    'Se connecter',
    'Connexion…',
    'Besoin d’aide ? Contactez',
    'l’administration',
    'Contactez l’administrateur pour obtenir un mot de passe temporaire.',
    'Fermer',
    'Mode clair',
    'Mode sombre',

    'Saisissez une adresse e-mail valide.',
    'Saisissez votre mot de passe.',
    'E-mail ou mot de passe incorrect.',
    'Trop d’essais. Réessayez plus tard.',
    'La connexion est indisponible pour le moment.',
    'Impossible de joindre le serveur.',
  ],
  en: [
    'Cadi Ayyad University',
    'Smart attendance,',
    'in service of excellence.',
    'A simple and secure space to track university attendance.',
    'Secure QR check-in',
    'Role-based access',
    'Real-time tracking',
    'Sign in',
    'Sign in to your account.',
    'Email address',
    'Your email address',
    'Password',
    'Your password',
    'Show password',
    'Hide password',
    'Remember me',
    'Forgot password?',
    'Sign in',
    'Signing in…',
    'Need help? Contact',
    'the administration',
    'Contact the administrator to get a temporary password.',
    'Close',
    'Light mode',
    'Dark mode',
    'Enter a valid email address.',
    'Enter your password.',
    'Wrong email or password.',
    'Too many attempts. Try again later.',
    'Sign-in is unavailable right now.',
    'Cannot reach the server.',
  ],
}
const t = computed(() => Object.fromEntries(cles.map((c, i) => [c, textes[langue.value][i]])))

// Liens du header et du footer : modifiez cette liste
const plateformes = [
  { nom: 'Site ENSA Safi', url: 'https://ensas.uca.ma' },
  { nom: 'E-campus', url: 'https://ecampus-ensas.uca.ma' },
  { nom: 'Université Cadi Ayyad', url: 'https://www.uca.ma' },
]

const icones = {
  qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 17l2 2 4-5',
  shield: 'M12 3l8 4v5c0 5-3.5 8.5-8 9-4.5-.5-8-4-8-9V7l8-4zM9 12l2 2 4-4',
  clock: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2',
  cadenas: 'M6 11h12v9H6zM8 11V8a4 4 0 018 0v3',
  mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
  oeil: 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6zM9 12a3 3 0 106 0 3 3 0 10-6 0',
  barre: 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6zM4 4l16 16',
  fleche: 'M4 12h16M14 6l6 6-6 6',
}

function valider() {
  champs.email = /^\S+@\S+\.\S+$/.test(email.value) ? '' : 'errEmail'
  champs.mdp = motDePasse.value ? '' : 'errMdp'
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
      const destinationDefaut = accueils[u.role] || '/login'
      const retourValide =
        typeof q === 'string' &&
        q.startsWith('/') &&
        !q.startsWith('//') &&
        !q.includes('\\') &&
        !/[\u0000-\u001f]/.test(q) &&
        new URL(q, window.location.origin).origin === window.location.origin
      const retour = retourValide ? q : destinationDefaut
      router.push(u.doitChanger ? { path: '/mot-de-passe', query: { retour } } : retour)
    } else if (r.status === 401) erreur.value = 'err401'
    else if (r.status === 429) erreur.value = 'err429'
    else erreur.value = 'errAutre'
  } catch {
    erreur.value = 'errReseau'
  } finally {
    chargement.value = false
  }
}
</script>

<template>
  <div class="portal" :class="{ sombre: modeSombre }" :lang="langue">
    <header class="header">
      <img :src="logoEnsa" alt="ENSA Safi" />
      <div class="langs" role="group" aria-label="Langue / Language">
        <button
          v-for="l in langues"
          :key="l"
          type="button"
          :aria-pressed="langue === l"
          @click="changerLangue(l)"
        >
          {{ { fr: 'Français', en: 'English' }[l] }}
        </button>
      </div>
    </header>

    <main class="hero" :style="{ backgroundImage: `url(${campus})` }">
      <div class="hero-inner">
        <div class="hero-copy">
          <span class="eyebrow">{{ t.uni }}</span>
          <h1>
            {{ t.bienvenue }} <span>{{ t.ecole }}</span>
          </h1>
          <span class="bar"></span>
          <p>{{ t.desc }}</p>
          <div class="features">
            <span
              ><svg viewBox="0 0 24 24"><path :d="icones.qr" /></svg>{{ t.f1 }}</span
            >
            <span
              ><svg viewBox="0 0 24 24"><path :d="icones.shield" /></svg>{{ t.f2 }}</span
            >
            <span
              ><svg viewBox="0 0 24 24"><path :d="icones.clock" /></svg>{{ t.f3 }}</span
            >
          </div>
        </div>

        <form class="card" novalidate @submit.prevent="seConnecter">
          <div class="brand" dir="ltr">
            <span class="mark"
              ><svg viewBox="0 0 24 24"><path :d="icones.qr" /></svg
            ></span>
            <span>Présence<strong>QR</strong></span>
          </div>
          <h2>{{ t.titre }}</h2>
          <p class="sub">{{ t.sous }}</p>

          <label for="email">{{ t.email }}</label>
          <div class="field" :class="{ invalid: champs.email }">
            <svg viewBox="0 0 24 24"><path :d="icones.mail" /></svg>
            <input
              id="email"
              v-model.trim="email"
              type="email"
              autocomplete="username"
              :placeholder="t.emailPh"
              :aria-invalid="!!champs.email"
              aria-describedby="e-email"
            />
          </div>
          <small id="e-email">{{ t[champs.email] }}</small>

          <label for="mdp">{{ t.mdp }}</label>
          <div class="field" :class="{ invalid: champs.mdp }">
            <svg viewBox="0 0 24 24"><path :d="icones.cadenas" /></svg>
            <input
              id="mdp"
              v-model="motDePasse"
              :type="voir ? 'text' : 'password'"
              autocomplete="current-password"
              :placeholder="t.mdpPh"
              :aria-invalid="!!champs.mdp"
              aria-describedby="e-mdp"
            />
            <button
              type="button"
              class="eye"
              :aria-label="voir ? t.cacher : t.voir"
              @click="voir = !voir"
            >
              <svg viewBox="0 0 24 24"><path :d="voir ? icones.barre : icones.oeil" /></svg>
            </button>
          </div>
          <small id="e-mdp">{{ t[champs.mdp] }}</small>

          <div class="options">
            <label><input v-model="seSouvenir" type="checkbox" /> {{ t.souvenir }}</label>
            <button type="button" class="link" @click="fenetre.showModal()">{{ t.oubli }}</button>
          </div>

          <p v-if="erreur" class="alert" role="alert">{{ t[erreur] }}</p>

          <p v-if="succes" class="ok" role="status">{{ succes }}</p>

          <button class="btn" :disabled="chargement" :aria-busy="chargement">
            {{ chargement ? t.attente : t.bouton }}
            <svg viewBox="0 0 24 24"><path :d="icones.fleche" /></svg>
          </button>

          <p class="help">
            {{ t.aide }} <a href="mailto:ensas@uca.ac.ma">{{ t.admin }}</a>.
          </p>
        </form>
      </div>

      <dialog ref="fenetre" aria-labelledby="oubli">
        <h2 id="oubli">{{ t.oubli }}</h2>
        <p>{{ t.oubliTexte }}</p>
        <button type="button" class="btn" @click="fenetre.close()">{{ t.fermer }}</button>
      </dialog>
    </main>

    <footer class="footer">
      <span>© {{ annee }} ENSA Safi, Université Cadi Ayyad</span>
      <nav aria-label="Liens utiles">
        <a v-for="p in plateformes" :key="p.url" :href="p.url" target="_blank" rel="noopener">{{
          p.nom
        }}</a>
      </nav>
      <div class="tools">
        <button type="button" :aria-pressed="modeSombre" @click="modeSombre = !modeSombre">
          {{ modeSombre ? '☀ ' + t.clair : '☾ ' + t.sombre }}
        </button>
      </div>
    </footer>
  </div>
</template>

<style>
html,
body,
#app {
  margin: 0;
  padding: 0;
  width: 100%;
  max-width: none;
  min-height: 100%;
}

#app {
  display: block;
}
</style>

<style scoped>
* {
  box-sizing: border-box;
}

.portal {
  --orange: #c76f37;
  --orange-dark: #a95a29;
  --black: #222020;
  --black-soft: #302c29;
  --white: #ffffff;
  --surface: #ffffff;
  --soft: #f8f6f4;
  --line: #e7e1dc;
  --text: #262626;
  --muted: #77716c;

  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
  font-family: 'Segoe UI', system-ui, sans-serif;
  background: var(--white);
  color: var(--text);
}

.portal.sombre {
  --surface: #262220;
  --soft: #332e2b;
  --line: #4a4440;
  --text: #f3efec;
  --muted: #c9c2bc;
}

button {
  font: inherit;
  cursor: pointer;
  transition: all 0.25s ease;
}

button:focus-visible,
a:focus-visible,
input:focus-visible {
  outline: 2px solid var(--orange);
  outline-offset: 3px;
}

svg {
  width: 1.1rem;
  height: 1.1rem;
  flex: none;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}

h2 {
  font-family: Georgia, 'Times New Roman', serif;
}

/* =========================
   HEADER
========================= */

.header {
  position: relative;
  z-index: 2;
  flex: 0 0 auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.8rem 1.5rem;
  padding: 0.45rem clamp(1.2rem, 5vw, 4rem);
  background: var(--surface);
  border-bottom: 3px solid var(--orange);
  box-shadow: 0 3px 15px #0000000d;
}

.header img {
  height: 2.8rem;
  max-width: 100%;
  object-fit: contain;
}

.sombre .header img {
  padding: 0.2rem 0.4rem;
  border-radius: 0.4rem;
  background: #fff;
}

/* =========================
   LANGUES
========================= */

.langs {
  display: flex;
  gap: 0.25rem;
  padding: 0.25rem;
  border: 1px solid var(--line);
  border-radius: 2rem;
  background: var(--soft);
}

.langs button {
  padding: 0.4rem 0.85rem;
  border: none;
  border-radius: 2rem;
  background: transparent;
  color: var(--muted);
  font-size: 0.8rem;
  font-weight: 600;
}

.langs button:hover {
  color: var(--orange);
}

.langs button[aria-pressed='true'] {
  background: var(--orange);
  color: var(--white);
  box-shadow: 0 3px 8px #c76f3740;
}

/* =========================
   IMAGE PRINCIPALE / HERO
========================= */

.hero {
  position: relative;
  isolation: isolate;
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  align-items: center;
  padding: 1.5rem clamp(1.2rem, 5vw, 4rem);
  background-position: center;
  background-size: cover;
  background-repeat: no-repeat;
}

/* Voile sombre léger : l'image reste visible */

.hero::before {
  content: '';
  position: absolute;
  z-index: -1;
  inset: 0;
  background: linear-gradient(110deg, #171513a6 0%, #22202080 50%, #30231b66 100%);
}

.sombre .hero::before {
  background: linear-gradient(110deg, #151311b8 0%, #22202099 55%, #30231b80 100%);
}

/* =========================
   CONTENU PRINCIPAL
========================= */

.hero-inner {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: 1.15fr minmax(0, 26rem);
  gap: clamp(2rem, 5vw, 5rem);
  align-items: center;
  width: 100%;
  max-width: 78rem;
  margin: 0 auto;
}

/* =========================
   PRESENTATION
========================= */

.hero-copy {
  color: var(--white);
  animation: apparition 0.7s ease both;
}

.eyebrow {
  display: inline-block;
  padding: 0.45rem 0.9rem;
  border: 1px solid #c76f3780;
  border-radius: 2rem;
  background: #ffffff20;
  color: #efa879;
  font-size: 0.85rem;
  font-weight: 700;
  letter-spacing: 0.3px;
}

h1 {
  font-family: 'Playfair Display', Georgia, 'Times New Roman', serif;
  margin: 1rem 0 0;
  font-size: clamp(2.3rem, 4.2vw, 3.8rem);
  line-height: 1.15;
  font-weight: 700;
  letter-spacing: -1px;
}

h1 span {
  display: block;
  margin-top: 0.3rem;
  color: var(--orange);
}

.bar {
  display: block;
  width: 4.5rem;
  height: 4px;
  margin-top: 1.3rem;
  border-radius: 5px;
  background: var(--orange);
}

.hero-copy p {
  max-width: 34rem;
  margin: 1.1rem 0 1.5rem;
  color: #ffffffed;
  font-size: 1rem;
  line-height: 1.7;
}

/* =========================
   FONCTIONNALITES
========================= */

.features {
  display: flex;
  flex-wrap: wrap;
  gap: 0.65rem;
}

.features span {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.65rem 0.8rem;
  border: 1px solid #ffffff50;
  border-radius: 0.6rem;
  background: #17151335;
  color: var(--white);
  font-size: 0.78rem;
  font-weight: 600;
  backdrop-filter: blur(4px);
}

.features span:hover {
  border-color: var(--orange);
  background: #c76f3725;
}

.features svg {
  color: var(--orange);
}

/* =========================
   CARTE DE CONNEXION
========================= */

.card {
  display: flex;
  flex-direction: column;
  padding: 1.5rem 1.8rem;
  border: 1px solid #ffffff80;
  border-top: 4px solid var(--orange);
  border-radius: 1rem;
  background: var(--surface);
  color: var(--text);
  box-shadow: 0 20px 50px #00000040;
  animation: apparition 0.8s ease both;
}

/* LOGO PRESENCE QR */

.brand {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 0.7rem;
  color: var(--black);
  font:
    700 1.8rem Georgia,
    serif;
}

.sombre .brand {
  color: var(--white);
}

.brand strong {
  color: var(--orange);
}

.mark {
  display: grid;
  place-items: center;
  width: 2.7rem;
  height: 2.7rem;
  border-radius: 0.8rem;
  background: var(--orange);
  color: var(--white);
  box-shadow: 0 5px 13px #c76f3740;
}

.mark svg {
  width: 1.7rem;
  height: 1.7rem;
}

/* TITRE DU FORMULAIRE */

.card h2 {
  margin: 1rem 0 0;
  color: var(--text);
  font-size: 1.55rem;
  text-align: center;
}

.sub {
  margin: 0.35rem 0 1rem;
  color: var(--muted);
  font-size: 0.88rem;
  text-align: center;
}

/* =========================
   LABELS
========================= */

.card > label {
  margin-bottom: 0.15rem;
  color: var(--text);
  font-size: 0.84rem;
  font-weight: 650;
}

/* =========================
   CHAMPS DE SAISIE
========================= */

.field {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  margin-top: 0.35rem;
  padding: 0 0.9rem;
  border: 1px solid var(--line);
  border-radius: 0.6rem;
  background: var(--soft);
  color: var(--muted);
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}

.field:focus-within {
  border-color: var(--orange);
  box-shadow: 0 0 0 3px #c76f3725;
}

.field.invalid {
  border-color: #c0393b;
  box-shadow: 0 0 0 2px #c0393b15;
}

.field input {
  flex: 1;
  min-width: 0;
  height: 2.7rem;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--text);
  font-size: 0.92rem;
}

.field input::placeholder {
  color: #aaa39c;
  font-size: 0.85rem;
}

small {
  min-height: 1.1rem;
  padding-top: 0.15rem;
  color: #c0393b;
  font-size: 0.74rem;
}

/* =========================
   AFFICHER LE MOT DE PASSE
========================= */

.eye,
.link {
  padding: 0.25rem;
  border: 0;
  background: transparent;
}

.eye {
  display: flex;
  align-items: center;
  color: var(--muted);
}

.eye:hover {
  color: var(--orange);
}

/* =========================
   OPTIONS
========================= */

.options {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 0.6rem;
  margin: 0.5rem 0 0.8rem;
}

.options label {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  color: var(--muted);
  font-size: 0.8rem;
  font-weight: 500;
}

input[type='checkbox'] {
  width: 1rem;
  height: 1rem;
  accent-color: var(--orange);
  cursor: pointer;
}

.link {
  color: var(--orange);
  font-size: 0.8rem;
  font-weight: 650;
}

.link:hover {
  color: var(--orange-dark);
  text-decoration: underline;
}

/* =========================
   MESSAGES
========================= */

.alert,
.ok {
  margin: 0 0 0.7rem;
  padding: 0.65rem 0.8rem;
  border-radius: 0.5rem;
  font-size: 0.8rem;
}

.alert {
  border: 1px solid #c0393b35;
  background: #c0393b12;
  color: #c0393b;
}

.ok {
  border: 1px solid #2e8b5735;
  background: #2e8b5712;
  color: #2e8b57;
}

/* =========================
   BOUTON CONNEXION
========================= */

.btn {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 0.7rem;
  width: 100%;
  padding: 0.85rem 1rem;
  border: 0;
  border-radius: 0.6rem;
  background: var(--orange);
  color: var(--white);
  font-size: 0.93rem;
  font-weight: 700;
  box-shadow: 0 5px 13px #c76f3735;
}

.btn:hover:enabled {
  background: var(--orange-dark);
  transform: translateY(-2px);
  box-shadow: 0 8px 18px #c76f3745;
}

.btn:active:enabled {
  transform: translateY(0);
}

.btn:disabled {
  opacity: 0.7;
  cursor: wait;
}

[dir='rtl'] .btn svg {
  transform: scaleX(-1);
}

/* =========================
   AIDE
========================= */

.help {
  margin: 0.8rem 0 0;
  color: var(--muted);
  font-size: 0.78rem;
  line-height: 1.5;
  text-align: center;
}

.help a {
  color: var(--orange);
  font-weight: 650;
  text-decoration: none;
}

.help a:hover {
  text-decoration: underline;
}

/* =========================
   FENETRE MOT DE PASSE OUBLIE
========================= */

dialog {
  width: min(26rem, 92vw);
  padding: 2rem;
  border: 1px solid var(--line);
  border-top: 4px solid var(--orange);
  border-radius: 0.8rem;
  background: var(--surface);
  color: var(--text);
  box-shadow: 0 20px 60px #00000040;
}

dialog h2 {
  color: var(--text);
}

dialog p {
  color: var(--muted);
  line-height: 1.7;
}

dialog::backdrop {
  background: #151311a0;
  backdrop-filter: blur(3px);
}

/* =========================
   FOOTER
========================= */

.footer {
  flex: 0 0 auto;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem 1rem;
  padding: 0.65rem clamp(1.2rem, 5vw, 4rem);
  border-top: 3px solid var(--orange);
  background: var(--black);
  color: #e5e1dc;
  font-size: 0.75rem;
}

.footer nav {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.footer a,
.tools button {
  padding: 0.4rem 0.8rem;
  border: 1px solid #ffffff35;
  border-radius: 2rem;
  background: transparent;
  color: var(--white);
  text-decoration: none;
}

.footer a:hover,
.tools button:hover {
  border-color: var(--orange);
  background: var(--orange);
}

/* =========================
   ANIMATION
========================= */

@keyframes apparition {
  from {
    opacity: 0;
    transform: translateY(12px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* =========================
   PETITS ECRANS
========================= */

@media (max-width: 900px) {
  .portal {
    height: auto;
    min-height: 100vh;
    min-height: 100dvh;
    overflow-y: auto;
  }

  .hero {
    padding: 2rem 1.2rem;
  }

  .hero-inner {
    grid-template-columns: 1fr;
    max-width: 32rem;
    gap: 1.5rem;
  }

  .hero-copy {
    text-align: center;
  }

  .hero-copy p {
    margin-left: auto;
    margin-right: auto;
  }

  .bar {
    margin-left: auto;
    margin-right: auto;
  }

  .features {
    justify-content: center;
  }
}

/* TELEPHONE */

@media (max-width: 520px) {
  .header {
    padding: 0.6rem 1rem;
  }

  .header img {
    height: 2.5rem;
  }

  .langs button {
    padding: 0.35rem 0.65rem;
    font-size: 0.72rem;
  }

  .hero {
    padding: 1.5rem 1rem;
  }

  h1 {
    font-size: 2.2rem;
  }

  .hero-copy p {
    font-size: 0.9rem;
  }

  .features {
    flex-direction: column;
    align-items: stretch;
  }

  .features span {
    justify-content: center;
  }

  .card {
    padding: 1.3rem 1rem;
  }

  .brand {
    font-size: 1.7rem;
  }

  .footer {
    flex-direction: column;
    text-align: center;
  }

  .footer nav {
    justify-content: center;
  }
}

/* =========================
   ACCESSIBILITE
========================= */

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
</style>
