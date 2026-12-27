<script setup>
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
      width: 400,
      margin: 2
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
  <main class="qr-page">
    <h1>QR Code de présence</h1>

    <p>Séance numéro : {{ id }}</p>

    <div v-if="image">
      <img :src="image" alt="QR Code de présence" />
      <h2>Code : {{ code }}</h2>
      <p>Présentez ce QR Code aux étudiants.</p>
      <button @click="cloturer">Clôturer la séance</button>
    </div>

    <p v-else class="error">{{ erreur || 'Chargement du QR Code...' }}</p>
    <Presences :id="id" />
  </main>
</template>

<style scoped>
.qr-page {
  text-align: center;
  padding: 30px;
}

img {
  width: 300px;
  max-width: 100%;
  margin: 20px auto;
}

.error {
  color: red;
}
</style>