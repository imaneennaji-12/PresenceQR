<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import './enseignant.css'

// Mêmes icônes que l'espace étudiant
const i = {
  qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 17l2 2 4-5',
  bord: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  scan: 'M4 8V6a2 2 0 012-2h2M16 4h2a2 2 0 012 2v2M20 16v2a2 2 0 01-2 2h-2M8 20H6a2 2 0 01-2-2v-2M7 12h10',
  horloge: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2',
  historique: 'M3 12a9 9 0 109-9 9.75 9.75 0 00-6.74 2.74L3 8M3 3v5h5M12 7v5l4 2',
  fichier: 'M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8zM14 2v6h6M8 13h8M8 17h5',
  user: 'M12 11a4 4 0 100-8 4 4 0 000 8zM4 21v-2a6 6 0 0112 0v2',
  check: 'M20 6L9 17l-5-5',
  checkCircle: 'M12 22a10 10 0 100-20 10 10 0 000 20zM9 12l2 2 4-4',
  alerte: 'M12 9v4M12 17h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z',
  xCircle: 'M12 22a10 10 0 100-20 10 10 0 000 20zM15 9l-6 6M9 9l6 6',
  cloche: 'M6 16v-6a6 6 0 0112 0v6l2 2H4zM10 21h4',
  sortie: 'M10 4H4v16h6M9 12h11M16 8l4 4-4 4',
  etudiant: 'M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5',
  modules: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5',
  groupes: 'M3 4h18v4H3zM5 8v12h14V8M10 12h4',
  rapports: 'M4 4v16h16M9 16v-4M13 16V8M17 16v-6',
  cadenas: 'M6 11h12v9H6zM8 11V8a4 4 0 018 0v3',
  plus: 'M12 5v14M5 12h14',
  fleche: 'M5 12h14M13 6l6 6-6 6',
  mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
}

defineProps({ titre: { type: String, required: true } })

const router = useRouter()
const nom = ref('')
const menuOuvert = ref(false)
const initiales = computed(() =>
  nom.value.split(' ').filter(Boolean).map((m) => m[0]).join('').slice(0, 2).toUpperCase(),
)
const aujourdhui = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })

onMounted(async () => {
  const r = await fetch('/api/auth/moi').catch(() => null)
  if (r?.ok) nom.value = (await r.json()).nom
})

async function deconnexion() {
  await fetch('/api/auth/logout', { method: 'POST' })
  router.push('/login')
}
</script>

<template>
  <div class="enseignant">
    <div v-if="menuOuvert" class="voile" @click="menuOuvert = false"></div>
    <aside :class="{ ouvert: menuOuvert }">
      <div class="titre-nav">
        <strong>Navigation</strong>
        <button aria-label="Fermer le menu" @click="menuOuvert = false">✕</button>
      </div>
      <p class="logo"><span><svg viewBox="0 0 24 24"><path :d="i.qr" /></svg></span>Présence<b>QR</b></p>
      <div class="espace"><small>ESPACE ENSEIGNANT</small><strong>{{ nom }}</strong></div>
      <nav @click="menuOuvert = false">
        <router-link to="/prof"><svg viewBox="0 0 24 24"><path :d="i.bord" /></svg>Mes séances</router-link>
        <router-link to="/prof/seance"><svg viewBox="0 0 24 24"><path :d="i.scan" /></svg>Nouvelle séance</router-link>
        <router-link to="/prof/bilan"><svg viewBox="0 0 24 24"><path :d="i.historique" /></svg>Bilan</router-link>
        <router-link to="/prof/justifications"><svg viewBox="0 0 24 24"><path :d="i.historique" /></svg>Justifications</router-link>
      </nav>
      <div class="moi"><span class="avatar">{{ initiales }}</span>{{ nom }}</div>
      <button class="sortie" @click="deconnexion"><svg viewBox="0 0 24 24"><path :d="i.sortie" /></svg>Déconnexion</button>
    </aside>

    <div class="contenu">
      <header>
        <button class="burger" aria-label="Ouvrir le menu" @click="menuOuvert = true">☰</button>
        <strong>{{ titre }}</strong>
        <span class="date">{{ aujourdhui }}</span>
        <span class="avatar">{{ initiales }}</span>
      </header>
      <slot />
    </div>
  </div>
</template>