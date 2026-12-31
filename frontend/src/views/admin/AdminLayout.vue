<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import logoEnsa from '@/assets/logo_ensa.png'
import LanguageSwitch from '@/components/LanguageSwitch.vue'
import { useLangue } from '@/composables/langue'
import i from './icones.js'
import { lirePreferences } from './preferences.js'
import './admin.css'

defineProps({ titre: { type: String, required: true } })
const router = useRouter()
const { langue } = useLangue()
const seances = ref([])
const campus = ref('')
const lues = ref(lireLues())
const fenetre = ref(null)
const nonLues = computed(() => seances.value.filter((s) => !lues.value.includes(s.id)))
const annee = new Date().getFullYear()
let minuterie

function lireLues() {
  try {
    return JSON.parse(localStorage.getItem('notifications-lues')) ?? []
  } catch {
    return []
  }
}

function marquer(ids) {
  lues.value = [...new Set([...lues.value, ...ids])]
  try {
    localStorage.setItem('notifications-lues', JSON.stringify(lues.value))
  } catch {
    // stockage indisponible : l'état reste en mémoire
  }
}

async function actualiser() {
  const r = await fetch('/api/admin/notifications').catch(() => null)
  const p = lirePreferences()
  if (r?.ok) seances.value = (await r.json()).filter((s) => (s.en_cours ? p.alertes : p.recap))
}

onMounted(() => {
  actualiser()
  fetch('/api/admin/campus')
    .then((r) => r.ok && r.json())
    .then((c) => c && (campus.value = c.campus))
    .catch(() => {})
  minuterie = setInterval(actualiser, 30000)
})
onUnmounted(() => clearInterval(minuterie))

const nom = ref('')
const liens = {
  Paramètres: '/admin/parametres',
  Rapports: '/admin/rapports',
  Groupes: '/admin/groupes',
  Modules: '/admin/modules',
  'Tableau de bord': '/admin',
  Utilisateurs: '/admin/utilisateurs',
  Étudiants: '/admin/utilisateurs?role=etudiant',
  Enseignants: '/admin/utilisateurs?role=enseignant',
}
const menuOuvert = ref(false)
const fermerAvecEchap = (e) => {
  if (e.key === 'Escape') menuOuvert.value = false
}
onMounted(() => window.addEventListener('keydown', fermerAvecEchap))
onUnmounted(() => window.removeEventListener('keydown', fermerAvecEchap))

const menuPrincipal = [
  ['bord', 'Tableau de bord'],
  ['users', 'Utilisateurs'],
  ['etudiant', 'Étudiants'],
  ['livre', 'Enseignants'],
]
const menuCampus = [
  ['modules', 'Modules'],
  ['groupes', 'Groupes'],
  ['rapports', 'Rapports'],
  ['params', 'Paramètres'],
]

const aujourdhui = computed(() => new Date().toLocaleDateString(langue.value === 'fr' ? 'fr-FR' : 'en-GB', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
}))
const initiales = computed(() =>
  (nom.value ?? '')
    .split(' ')
    .filter(Boolean)
    .map((m) => m[0])
    .join('')
    .slice(0, 2)
    .toUpperCase(),
)

function aller(texte) {
  menuOuvert.value = false
  router.push(liens[texte])
}

onMounted(async () => {
  const r = await fetch('/api/auth/moi')
  if (r.ok) nom.value = (await r.json()).nom
})

async function deconnexion() {
  await fetch('/api/auth/logout', { method: 'POST' })
  router.push('/login')
}
</script>

<template>
  <div class="admin" :lang="langue">
    <div v-if="menuOuvert" class="voile" @click="menuOuvert = false"></div>

    <aside id="navigation" :class="{ ouvert: menuOuvert }">
      <div class="titre-nav">
        <strong>Navigation</strong>
        <button aria-label="Fermer le menu" @click="menuOuvert = false">✕</button>
      </div>

      <button class="logo" @click="aller('Tableau de bord')">
        <span class="logo-mark">
          <svg viewBox="0 0 24 24"><path :d="i.qr" /></svg>
        </span>
        <span class="logo-txt">
          <strong>Présence<b>QR</b></strong>
          <small>{{ campus || 'ENSA Safi' }} · UCA</small>
        </span>
      </button>

      <div class="espace">
        <small>Espace administrateur</small>
        <strong>{{ campus || 'ENSA Safi' }}</strong>
      </div>

      <nav aria-label="Navigation principale">
        <span class="nav-label">Pilotage</span>
        <button
          v-for="[icone, texte] in menuPrincipal"
          :key="texte"
          :class="{ actif: texte === titre }"
          :disabled="!liens[texte]"
          :title="liens[texte] ? '' : 'Bientôt disponible'"
          @click="aller(texte)"
        >
          <svg viewBox="0 0 24 24"><path :d="i[icone]" /></svg>
          <span>{{ texte }}</span>
        </button>

        <span class="nav-label" style="margin-top: 0.7rem">Académique &amp; suivi</span>
        <button
          v-for="[icone, texte] in menuCampus"
          :key="texte"
          :class="{ actif: texte === titre }"
          :disabled="!liens[texte]"
          :title="liens[texte] ? '' : 'Bientôt disponible'"
          @click="aller(texte)"
        >
          <svg viewBox="0 0 24 24"><path :d="i[icone]" /></svg>
          <span>{{ texte }}</span>
        </button>
      </nav>

      <div class="sidebar-pied">
        <div class="moi">
          <span class="avatar">{{ initiales || 'AD' }}</span>
          <div class="moi-meta">
            <strong>{{ nom || 'Administrateur' }}</strong>
            <small>Administrateur</small>
          </div>
        </div>
        <button class="sortie" @click="deconnexion">
          <svg viewBox="0 0 24 24"><path :d="i.sortie" /></svg>
          Déconnexion
        </button>
      </div>
    </aside>

    <div class="contenu">
      <header>
        <button
          class="burger"
          aria-label="Ouvrir le menu"
          aria-controls="navigation"
          :aria-expanded="menuOuvert"
          @click="menuOuvert = true"
        >
          ☰
        </button>

        <div class="header-titre">
          <small>{{ campus || 'ENSA Safi' }} / Administration</small>
          <strong>{{ titre }}</strong>
        </div>

        <div class="header-logo-chip">
          <img :src="logoEnsa" alt="ENSA Safi — Université Cadi Ayyad" />
        </div>

        <LanguageSwitch />

        <span class="date">
          <svg viewBox="0 0 24 24"><path :d="i.calendrier" /></svg>
          {{ aujourdhui }}
        </span>

        <button
          class="cloche"
          :aria-label="`Notifications, ${nonLues.length} non lue(s)`"
          @click="fenetre.showModal()"
        >
          <svg viewBox="0 0 24 24"><path :d="i.cloche" /></svg>
          <span v-if="nonLues.length" class="pastille-notif"></span>
        </button>

        <span class="avatar" :title="nom">{{ initiales || 'AD' }}</span>
      </header>

      <slot />

      <footer class="admin-footer">
        <span>© {{ annee }} <strong>{{ campus || 'ENSA Safi' }}</strong> — Université Cadi Ayyad</span>
        <span>Plateforme <strong>PrésenceQR</strong> · Espace administrateur</span>
      </footer>

      <dialog ref="fenetre">
        <button class="croix" aria-label="Fermer" @click="fenetre.close()">✕</button>
        <h2>Notifications</h2>
        <p class="sous" style="margin: 0 0 0.75rem; font-size: 0.8rem; color: var(--muted)">
          {{ nonLues.length }} notification(s) non lue(s)
        </p>
        <button v-if="nonLues.length" class="secondaire" @click="marquer(seances.map((s) => s.id))">
          Tout marquer comme lu
        </button>
        <div v-for="s in seances" :key="s.id" class="notif" :class="{ lue: lues.includes(s.id) }">
          <div>
            <strong>{{ s.en_cours ? 'Une séance est en cours' : 'Séance terminée' }}</strong>
            <small>{{ s.module }} · {{ s.groupe }}{{ s.en_cours ? '' : ` · ${s.presents} présent(s)` }}</small>
          </div>
          <button v-if="!lues.includes(s.id)" @click="marquer([s.id])">Marquer comme lue</button>
        </div>
        <p v-if="!seances.length" class="vide" style="margin-top: 0.75rem">Aucune notification.</p>
      </dialog>
    </div>
  </div>
</template>
