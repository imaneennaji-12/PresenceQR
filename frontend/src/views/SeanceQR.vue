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
const reste = ref(null)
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
    reste.value = data.expireDans ?? null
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

const decompte = setInterval(() => reste.value > 0 && reste.value--, 1000)
onUnmounted(() => clearInterval(decompte))

onMounted(() => {
  charger()
  minuteur = setInterval(charger, 3000)
})

onUnmounted(() => {
  clearInterval(minuteur)
})
</script>

<template>
  <EnseignantLayout>
    <main class="appel">
      <section class="bloc scan">
        <template v-if="image">
          <h1>Scannez pour marquer votre présence</h1>
          <img :src="image" alt="QR Code de présence" />
          <p class="discret">Pas de caméra ? Tapez ce code :</p>
          <p class="code">{{ code }}</p>
          <p v-if="reste !== null" class="compte">Nouveau code dans {{ reste }} secondes</p>
          <button class="plein" @click="cloturer">Terminer l'appel</button>
        </template>
        <p v-else class="alerte">{{ erreur || 'Chargement du QR Code...' }}</p>
      </section>
      <section class="bloc"><Presences :id="id" /></section>
    </main>
  </EnseignantLayout>
</template>