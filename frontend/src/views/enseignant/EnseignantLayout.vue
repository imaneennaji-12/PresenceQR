<script setup>
import { useRouter } from 'vue-router'
import './enseignant.css'

defineProps({ titre: { type: String, default: '' } })
const router = useRouter()

// Fichiers facultatifs : src/assets/logos/logo-ensa.png et ensa-batiment.jpg
const images = import.meta.glob('@/assets/logos/*.{png,jpg}', { eager: true, query: '?url', import: 'default' })
const chercher = (nom) => Object.entries(images).find(([chemin]) => chemin.includes(nom))?.[1]
const logo = chercher('logo-ensa')
const batiment = chercher('ensa-batiment')

async function deconnexion() {
  await fetch('/api/auth/logout', { method: 'POST' })
  router.push('/login')
}
</script>

<template>
  <div class="enseignant">
    <header class="barre-haut">
      <div class="identite">
        <img v-if="logo" :src="logo" alt="Logo ENSA Safi" />
        <div><div class="marque">PrésenceQR</div><small>École Nationale des Sciences Appliquées de Safi</small></div>
      </div>
      <nav>
        <router-link to="/prof">Mes séances</router-link>
        <router-link to="/prof/seance">Nouvelle séance</router-link>
        <router-link to="/prof/bilan">Bilan</router-link>
        <router-link to="/prof/justifications">Justifications</router-link>
      </nav>
      <button @click="deconnexion">Déconnexion</button>
    </header>
    <div v-if="batiment" class="fond" :style="{ backgroundImage: `url(${batiment})` }"></div>
    <img v-if="logo" class="filigrane" :src="logo" alt="" />
    <slot />
  </div>
</template>