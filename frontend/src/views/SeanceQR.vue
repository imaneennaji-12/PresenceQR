<script setup>
import { useLangue } from '@/composables/langue'
import EnseignantLayout from './enseignant/EnseignantLayout.vue'
import { ref, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import QRCode from 'qrcode'
import AlertesIA from './enseignant/AlertesIA.vue'
import Presences from './enseignant/Presences.vue'
import i from './enseignant/icones.js'

const { tr, locale } = useLangue()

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
      erreur.value = data.message || tr(`QR Code indisponible`)
      return
    }

    const data = await rep.json()

    code.value = data.code
    reste.value = data.expireDans ?? null
    image.value = await QRCode.toDataURL(data.url, {
      width: 800,
      errorCorrectionLevel: 'M',
    })

    erreur.value = ''
  } catch {
    erreur.value = tr(`Impossible de contacter le backend.`)
  }
}

async function cloturer() {
  const rep = await fetch(`/api/seances/${id}/cloturer`, { method: 'POST' })
  if (!rep.ok) return (erreur.value = tr(`Clôture impossible.`))
  clearInterval(minuteur)
  image.value = ''
  erreur.value = tr(`Séance clôturée.`)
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
  <EnseignantLayout :titre="tr(`Appel en direct & QR Code`)">
    <main>
      <AlertesIA :id="id" />
      <div class="appel">
        <section class="bloc scan">
          <template v-if="image">
            <span class="ens-puce" style="background: var(--ok-soft); border-color: var(--ok-border); color: var(--ok); margin-bottom: 0.7rem">
              <span class="ens-puce-dot"></span>
              {{ tr(`Projection active`) }}
            </span>
            <h1>{{ tr(`Scannez pour marquer votre présence`) }}</h1>

            <div class="qr-cadre">
              <img :src="image" alt="QR Code de présence" />
            </div>

            <div class="code-box">
              <span class="discret" style="margin: 0">{{ tr(`Pas de caméra ? Tapez ce code :`) }}</span>
              <p class="code">{{ code }}</p>
            </div>

            <p v-if="reste !== null" class="compte">
              <svg class="ico" style="width: 0.95rem; height: 0.95rem" viewBox="0 0 24 24">
                <path :d="i.horloge" />
              </svg>
              {{ tr(`Nouveau code dans`) }} {{ reste }} {{ tr(`secondes`) }}
            </p>
            <div v-if="reste !== null" class="compte-barre">
              <i :style="{ width: Math.min(100, (reste / 30) * 100) + '%' }"></i>
            </div>

            <button class="danger" @click="cloturer">
              <svg class="ico" viewBox="0 0 24 24"><path :d="i.stop" /></svg>
              {{ tr(`Terminer l'appel`) }}
            </button>
          </template>
          <p v-else class="alerte" style="width: 100%">{{ erreur || tr(`Chargement du QR Code...`) }}</p>
        </section>

        <section class="bloc">
          <Presences :id="id" />
        </section>
      </div>
    </main>
  </EnseignantLayout>
</template>