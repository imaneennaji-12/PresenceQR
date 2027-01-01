<script setup>
import { useLangue } from '@/composables/langue'
import EnseignantLayout from './EnseignantLayout.vue'
import { reactive, ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import campusModules from '@/assets/admin/campus-modules.jpg'
import i from './icones.js'

const { tr, locale } = useLangue()

const router = useRouter()
const seance = reactive({ id_module: '', id_groupe: '', nom: '', date: '', debut: '', fin: '', delai: 10, seuil: 15 })
const message = ref('')
const modules = ref([])
const groupes = ref([])

onMounted(async () => {
  try {
    const rep = await fetch('/api/seances/options')
    if (!rep.ok) throw new Error()
    const data = await rep.json()
    modules.value = data.modules
    groupes.value = data.groupes
  } catch {
    message.value = tr(`Impossible de charger les modules et les groupes.`)
  }
})

async function creer() {
  try {
    const rep = await fetch('/api/seances', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(seance),
    })
    const data = await rep.json()
    if (!rep.ok) return (message.value = data.message)
    const ouverture = await fetch(`/api/seances/${data.id}/ouvrir`, { method: 'POST' })
    if (!ouverture.ok) throw new Error()
    router.push(`/prof/qr/${data.id}`)
  } catch {
    message.value = tr(`Erreur : vérifie que le backend est lancé.`)
  }
}
</script>

<template>
  <EnseignantLayout :titre="tr(`Nouvelle séance`)">
    <main>
      <section class="ens-banner" :style="{ backgroundImage: `url(${campusModules})` }">
        <div>
          <h2>{{ tr(`Créer et ouvrir une séance`) }}</h2>
          <p>{{ tr(`Renseignez les informations du cours pour lancer immédiatement la projection QR.`) }}</p>
        </div>
        <router-link class="bouton" style="background: #fff; border-color: #fff; color: var(--charcoal)" to="/prof">
          {{ tr(`Retour aux séances`) }}
        </router-link>
      </section>

      <section class="bloc">
        <form @submit.prevent="creer">
          <div class="ens-form-grille">
            <label class="pleine">
              {{ tr(`Nom de la séance`) }}
              <input v-model="seance.nom" placeholder="Ex. Cours magistral — Chapitre 3" required />
            </label>

            <label>
              {{ tr(`Module`) }}
              <select v-model="seance.id_module" required>
                <option v-for="m in modules" :key="m.id_module" :value="m.id_module">{{ m.nom_module }}</option>
              </select>
            </label>

            <label>
              {{ tr(`Groupe`) }}
              <select v-model="seance.id_groupe" required>
                <option v-for="g in groupes" :key="g.id_groupe" :value="g.id_groupe">{{ g.nom_groupe }}</option>
              </select>
            </label>

            <span class="ens-section-titre">{{ tr(`Planification`) }}</span>

            <label class="pleine">
              {{ tr(`Date`) }}
              <input v-model="seance.date" type="date" required />
            </label>

            <label>
              {{ tr(`Début`) }}
              <input v-model="seance.debut" type="time" required />
            </label>

            <label>
              {{ tr(`Fin`) }}
              <input v-model="seance.fin" type="time" required />
            </label>

            <span class="ens-section-titre">{{ tr(`Règles de présence`) }}</span>

            <label>
              {{ tr(`Délai de grâce (min)`) }}
              <input v-model.number="seance.delai" type="number" min="0" required />
            </label>

            <label>
              {{ tr(`Seuil de retard (min)`) }}
              <input v-model.number="seance.seuil" type="number" min="0" required />
            </label>
          </div>

          <p v-if="message" class="alerte" style="margin-top: 1rem" role="alert">{{ message }}</p>

          <div class="ens-form-pied">
            <router-link class="bouton" to="/prof">{{ tr(`Annuler`) }}</router-link>
            <button type="submit">
              <svg class="ico" viewBox="0 0 24 24"><path :d="i.qr" /></svg>
              {{ tr(`Créer la séance`) }}
            </button>
          </div>
        </form>
      </section>
    </main>
  </EnseignantLayout>
</template>