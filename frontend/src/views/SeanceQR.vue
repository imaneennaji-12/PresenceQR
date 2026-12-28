<script setup>
import EnseignantLayout from './enseignant/EnseignantLayout.vue'
import { ref, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import QRCode from 'qrcode'
import Presences from './enseignant/Presences.vue'

const route = useRoute()
const id = route.params.id

const image = ref('')
const code = ref('')
const erreur = ref('')
let minuteur = null

async function charger() {
  try {
    const rep = await fetch(`/api/seances/${id}/qr`)

    if (!rep.ok) {
      const data = await rep.json()
      image.value = ''
      erreur.value = data.message || 'QR Code indisponible'
      return
    }

    const data = await rep.json()

    code.value = data.code
    image.value = await QRCode.toDataURL(data.url, {
  width: 800,
  errorCorrectionLevel: 'M'
})

    erreur.value = ''
  } catch (error) {
    erreur.value = 'Impossible de contacter le backend.'
  }
}

async function cloturer() {
  const rep = await fetch(`/api/seances/${id}/cloturer`, { method: 'POST' })
  if (!rep.ok) return (erreur.value = 'Clôture impossible.')
  clearInterval(minuteur)
  image.value = ''
  erreur.value = 'Séance clôturée.'
}

onMounted(() => {
  charger()
  minuteur = setInterval(charger, 3000)
})

onUnmounted(() => {
  clearInterval(minuteur)
})
</script>

<template>
  <EnseignantLayout titre="QR code de la séance">
    <main class="centre">


    <p>Séance numéro : {{ id }}</p>

    <div v-if="image">
      <img :src="image" alt="QR Code de présence" style="width: min(70vh, 85vw)" />
      <h2>Code : {{ code }}</h2>
      <p>Présentez ce QR Code aux étudiants.</p>
      <button @click="cloturer">Clôturer la séance</button>
    </div>

    <p v-else class="error">{{ erreur || 'Chargement du QR Code...' }}</p>
    <Presences :id="id" />
    </main>
  </EnseignantLayout>
</template>