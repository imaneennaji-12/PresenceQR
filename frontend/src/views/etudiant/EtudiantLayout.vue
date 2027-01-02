<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import logoEnsa from '@/assets/etudiant/logo-ensa.png'
import LanguageSwitch from '@/components/LanguageSwitch.vue'
import ThemeSwitch from '@/components/ThemeSwitch.vue'
import { useLangue } from '@/composables/langue'
import i from './icones.js'
import './etudiant.css'

defineProps({ titre: { type: String, required: true } })

const router = useRouter()
const { langue } = useLangue()
const profil = ref(null)
const seancesOuvertes = ref([])
const lues = ref(lireLues())
const fenetre = ref(null)
const menuOuvert = ref(false)
let minuterie

const liens = {
  'Tableau de bord': '/etudiant',
  'Pointer une séance': '/etudiant/scanner',
  Historique: '/etudiant/historique',
  Justifications: '/etudiant/justifications',
  'Mon profil': '/etudiant/profil',
}

const navPrincipal = [
  ['bord', 'Tableau de bord'],
  ['scan', 'Pointer une séance'],
  ['historique', 'Historique'],
  ['fichier', 'Justifications'],
]

const navCompte = [['user', 'Mon profil']]

function lireLues() {
  try {
    return JSON.parse(localStorage.getItem('etudiant-notifications-lues')) ?? []
  } catch {
    return []
  }
}

function marquer(ids) {
  lues.value = [...new Set([...lues.value, ...ids])]
  try {
    localStorage.setItem('etudiant-notifications-lues', JSON.stringify(lues.value))
  } catch {
    // stockage indisponible : l'état reste en mémoire
  }
}

const nonLues = computed(() =>
  seancesOuvertes.value.filter((s) => !s.statut_presence && !lues.value.includes(s.id)),
)
const nom = computed(() => profil.value?.nom ?? 'Étudiant')
const email = computed(() => profil.value?.email ?? 'ENSA Safi')
const groupeNom = computed(() => profil.value?.groupe?.nom ?? 'Groupe étudiant')
const initiales = computed(() =>
  (profil.value?.nom ?? 'ET')
    .split(' ')
    .filter(Boolean)
    .map((m) => m[0])
    .join('')
    .slice(0, 2)
    .toUpperCase(),
)
const aujourdhui = computed(() => new Date().toLocaleDateString(langue.value === 'fr' ? 'fr-FR' : 'en-GB', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
}))

function aller(texte) {
  menuOuvert.value = false
  router.push(liens[texte])
}

async function actualiser() {
  const r = await fetch('/api/etudiant/tableau-de-bord', { credentials: 'include' }).catch(
    () => null,
  )
  if (r?.ok) seancesOuvertes.value = (await r.json()).seancesOuvertes ?? []
}

const fermerAvecEchap = (e) => {
  if (e.key === 'Escape') menuOuvert.value = false
}

onMounted(async () => {
  window.addEventListener('keydown', fermerAvecEchap)
  const r = await fetch('/api/etudiant/profil', { credentials: 'include' }).catch(() => null)
  if (r?.ok) profil.value = await r.json()
  await actualiser()
  minuterie = setInterval(actualiser, 30000)
})

onUnmounted(() => {
  window.removeEventListener('keydown', fermerAvecEchap)
  clearInterval(minuterie)
})

async function deconnexion() {
  await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' })
  router.push('/login')
}
</script>

<template>
  <div class="etudiant" :lang="langue">
    <div v-if="menuOuvert" class="etu-backdrop" @click="menuOuvert = false"></div>

    <aside id="navigation" :class="{ ouvert: menuOuvert }">
      <div class="etu-mobile-head">
        <span>Navigation</span>
        <button class="etu-icon-btn" aria-label="Fermer le menu" @click="menuOuvert = false">
          ✕
        </button>
      </div>

      <button class="etu-brand" @click="aller('Tableau de bord')">
        <img class="etu-brand-logo" :src="logoEnsa" alt="ENSA Safi" />
        <span class="etu-brand-txt">
          <strong>Présence<b>QR</b></strong>
          <small>ENSA Safi · UCA</small>
        </span>
      </button>

      <div class="etu-space-card">
        <span class="etu-space-icon">
          <svg class="ico" viewBox="0 0 24 24"><path :d="i.etudiant" /></svg>
        </span>
        <div class="etu-space-meta">
          <small>Espace étudiant</small>
          <strong>{{ groupeNom }}</strong>
        </div>
      </div>

      <nav aria-label="Menu principal">
        <div class="etu-nav-group">
          <p class="etu-nav-label">Principal</p>
          <button
            v-for="[icone, texte] in navPrincipal"
            :key="texte"
            :class="{ actif: texte === titre }"
            @click="aller(texte)"
          >
            <svg class="ico" viewBox="0 0 24 24"><path :d="i[icone]" /></svg>
            <span>{{ texte }}</span>
            <span v-if="texte === 'Pointer une séance' && nonLues.length" class="etu-nav-badge">
              {{ nonLues.length }}
            </span>
          </button>
        </div>

        <div class="etu-nav-group">
          <p class="etu-nav-label">Compte</p>
          <button
            v-for="[icone, texte] in navCompte"
            :key="texte"
            :class="{ actif: texte === titre }"
            @click="aller(texte)"
          >
            <svg class="ico" viewBox="0 0 24 24"><path :d="i[icone]" /></svg>
            <span>{{ texte }}</span>
          </button>
        </div>
      </nav>

      <div class="etu-aside-footer">
        <button class="etu-me" @click="aller('Mon profil')">
          <span class="avatar">{{ initiales }}</span>
          <div class="etu-me-meta">
            <strong>{{ nom }}</strong>
            <small>{{ email }}</small>
          </div>
        </button>

        <button class="etu-logout" @click="deconnexion">
          <svg class="ico" viewBox="0 0 24 24"><path :d="i.sortie" /></svg>
          Déconnexion
        </button>
      </div>
    </aside>

    <div class="contenu">
      <header class="etu-topbar">
        <button
          class="etu-icon-btn etu-burger"
          aria-label="Ouvrir le menu"
          aria-controls="navigation"
          :aria-expanded="menuOuvert"
          @click="menuOuvert = true"
        >
          ☰
        </button>

        <div class="etu-top-title">
          <small>ENSA Safi / Espace étudiant</small>
          <strong>{{ titre }}</strong>
        </div>

        <LanguageSwitch />
        <ThemeSwitch />

        <span class="etu-date-pill">
          <svg class="ico" style="width: 0.95rem; height: 0.95rem" viewBox="0 0 24 24">
            <path :d="i.horloge" />
          </svg>
          {{ aujourdhui }}
        </span>

        <button
          class="etu-icon-btn"
          :aria-label="`Notifications, ${nonLues.length} non lue(s)`"
          @click="fenetre.showModal()"
        >
          <svg class="ico" viewBox="0 0 24 24"><path :d="i.cloche" /></svg>
          <span v-if="nonLues.length" class="etu-notif-count">{{ nonLues.length }}</span>
        </button>

        <button class="etu-avatar-btn" aria-label="Mon profil" @click="aller('Mon profil')">
          <span class="avatar">{{ initiales }}</span>
        </button>
      </header>

      <slot />

      <footer class="etu-footer">
        <span>© {{ new Date().getFullYear() }} <strong>ENSA Safi</strong> — Université Cadi Ayyad</span>
        <span>Plateforme <strong>PrésenceQR</strong> · Espace étudiant</span>
      </footer>

      <dialog ref="fenetre">
        <div class="etu-dlg-head">
          <div>
            <h2>Notifications</h2>
            <p>{{ nonLues.length }} séance(s) à pointer</p>
          </div>
          <button class="etu-icon-btn" aria-label="Fermer" @click="fenetre.close()">✕</button>
        </div>

        <button
          v-if="nonLues.length"
          class="btn btn-sm"
          @click="marquer(seancesOuvertes.map((s) => s.id))"
        >
          Tout marquer comme lu
        </button>

        <div class="etu-notif-list">
          <div
            v-for="s in seancesOuvertes"
            :key="s.id"
            class="etu-notif-item"
            :class="{ lue: s.statut_presence || lues.includes(s.id) }"
          >
            <div>
              <strong>{{ s.statut_presence ? 'Présence enregistrée' : 'Séance ouverte' }}</strong>
              <small>{{ s.module }} · {{ s.nom }}</small>
            </div>
            <button
              v-if="!s.statut_presence"
              class="btn-primary btn-sm"
              @click="
                () => {
                  fenetre.close()
                  router.push(`/pointage/${s.id}`)
                }
              "
            >
              Pointer
            </button>
            <span v-else class="pill ok">Pointée</span>
          </div>
        </div>

        <div v-if="!seancesOuvertes.length" class="etu-empty" style="padding: 1.5rem 0.5rem">
          <strong>Tout est à jour</strong>
          <p>Aucune séance ouverte ne requiert votre présence pour le moment.</p>
        </div>
      </dialog>
    </div>
  </div>
</template>
