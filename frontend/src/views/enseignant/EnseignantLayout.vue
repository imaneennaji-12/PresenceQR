<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import logoEnsa from '@/assets/logo_ensa.png'
import LanguageSwitch from '@/components/LanguageSwitch.vue'
import ThemeSwitch from '@/components/ThemeSwitch.vue'
import { useLangue } from '@/composables/langue'
import i from './icones.js'
import './enseignant.css'

defineProps({ titre: { type: String, default: 'Mes séances' } })
const router = useRouter()
const { langue, tr } = useLangue()
const menuOuvert = ref(false)
const annee = new Date().getFullYear()
const aujourdhui = computed(() => new Date().toLocaleDateString(langue.value === 'fr' ? 'fr-FR' : 'en-GB', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
}))

const navigation = [
  { to: '/prof', label: 'Mes séances', icone: 'calendrier' },
  { to: '/prof/seance', label: 'Nouvelle séance', icone: 'plus' },
  { to: '/prof/bilan', label: "Bilan d'assiduité", icone: 'bilan' },
  { to: '/prof/justifications', label: 'Justifications', icone: 'fichier' },
  { to: '/prof/salles', label: 'Salles libres', icone: 'calendrier' },
  { to: '/prof/signalement', label: 'Signaler un problème', icone: 'fichier' },
  { to: '/prof/mot-de-passe', label: 'Changer le mot de passe', icone: 'cle' },
]

const fermerAvecEchap = (e) => {
  if (e.key === 'Escape') menuOuvert.value = false
}

onMounted(() => window.addEventListener('keydown', fermerAvecEchap))
onUnmounted(() => window.removeEventListener('keydown', fermerAvecEchap))

async function deconnexion() {
  await fetch('/api/auth/logout', { method: 'POST' })
  router.push('/login')
}
</script>

<template>
  <div class="enseignant" :lang="langue">
    <div v-if="menuOuvert" class="ens-voile" @click="menuOuvert = false"></div>

    <aside id="navigation-enseignant" :class="{ ouvert: menuOuvert }">
      <div class="ens-titre-nav">
        <strong>{{ tr(`Navigation`) }}</strong>
        <button aria-label="Fermer le menu" @click="menuOuvert = false">✕</button>
      </div>

      <router-link class="ens-logo" to="/prof" @click="menuOuvert = false">
        <span class="ens-logo-mark">
          <svg class="ico" viewBox="0 0 24 24"><path :d="i.qr" /></svg>
        </span>
        <span class="ens-logo-txt">
          <strong>Présence<b>QR</b></strong>
          <small>ENSA Safi · UCA</small>
        </span>
      </router-link>

      <div class="ens-espace">
        <small>{{ tr(`Espace enseignant`) }}</small>
        <strong>ENSA Safi</strong>
      </div>

      <nav aria-label="Menu enseignant">
        <span class="ens-nav-label">{{ tr(`Gestion des cours`) }}</span>
        <router-link
          v-for="item in navigation"
          :key="item.to"
          :to="item.to"
          @click="menuOuvert = false"
        >
          <svg class="ico" viewBox="0 0 24 24"><path :d="i[item.icone]" /></svg>
          <span>{{ tr(item.label) }}</span>
        </router-link>
      </nav>

      <div class="ens-sidebar-pied">
        <div class="ens-moi">
          <span class="ens-avatar">PR</span>
          <div class="ens-moi-meta">
            <strong>{{ tr(`Professeur`) }}</strong>
            <small>ENSA Safi</small>
          </div>
        </div>
        <button class="ens-sortie" @click="deconnexion">
          <svg class="ico" viewBox="0 0 24 24"><path :d="i.sortie" /></svg>
          {{ tr(`Déconnexion`) }}
        </button>
      </div>
    </aside>

    <div class="ens-contenu">
      <header class="ens-topbar">
        <button
          class="ens-burger"
          aria-label="Ouvrir le menu"
          aria-controls="navigation-enseignant"
          :aria-expanded="menuOuvert"
          @click="menuOuvert = true"
        >
          ☰
        </button>

        <div class="ens-header-titre">
          <small>ENSA Safi / Espace Enseignant</small>
          <strong>{{ titre }}</strong>
        </div>

        <div class="ens-logo-chip">
          <img :src="logoEnsa" alt="ENSA Safi — Université Cadi Ayyad" />
        </div>

        <LanguageSwitch />
        <ThemeSwitch />

        <span class="ens-date">
          <svg class="ico" viewBox="0 0 24 24"><path :d="i.calendrier" /></svg>
          {{ aujourdhui }}
        </span>

        <span class="ens-avatar" :title="tr(`Professeur`)">PR</span>
      </header>

      <slot />

      <footer class="ens-footer">
        <span>© {{ annee }} <strong>ENSA Safi</strong> — Université Cadi Ayyad</span>
        <span>Plateforme <strong>PrésenceQR</strong> · Espace enseignant</span>
      </footer>
    </div>
  </div>
</template>