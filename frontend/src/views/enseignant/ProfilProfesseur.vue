<script setup>
import { computed, onMounted, ref } from 'vue'
import { useLangue } from '@/composables/langue'
import logoEnsa from '@/assets/logo_ensa.png'
import EnseignantLayout from './EnseignantLayout.vue'
import i from './icones.js'

const { tr } = useLangue()
const p = ref(null)
const erreur = ref(false)

const initiales = computed(() =>
  (p.value?.nom ?? 'PR').split(' ').filter(Boolean).map((m) => m[0]).join('').slice(0, 2).toUpperCase(),
)

onMounted(async () => {
  const r = await fetch('/api/auth/moi', { credentials: 'include' }).catch(() => null)
  if (r?.ok) p.value = await r.json()
  else erreur.value = true
})
</script>

<template>
  <EnseignantLayout :titre="tr('Mon profil')">
    <main class="profil">
      <p v-if="erreur" role="alert">{{ tr('Impossible de charger le profil.') }}</p>

      <template v-if="p">
        <section class="profil-identite">
          <span class="profil-avatar">{{ initiales }}</span>
          <div class="profil-nom">
            <small>PROF-{{ p.id }} · ● {{ tr('Compte vérifié') }}</small>
            <h1>{{ p.nom }}</h1>
            <small>{{ tr('Professeur') }}</small>
          </div>
          <img :src="logoEnsa" alt="ENSA Safi" />
        </section>

        <div class="profil-grille">
          <section class="profil-carte">
            <h2>{{ tr('Informations du compte') }}</h2>
            <dl>
              <div><dt>{{ tr('Identifiant') }}</dt><dd>PROF-{{ p.id }}</dd></div>
              <div><dt>{{ tr('Rôle') }}</dt><dd>{{ tr('Professeur') }}</dd></div>
              <div><dt>{{ tr('Nom complet') }}</dt><dd>{{ p.nom }}</dd></div>
              <div><dt>{{ tr('Adresse e-mail') }}</dt><dd>{{ p.email }}</dd></div>
            </dl>
          </section>

          <section class="profil-carte">
            <h2>{{ tr('Sécurité du compte') }}</h2>
            <p>{{ tr('Utilisez un mot de passe robuste et unique.') }}</p>
            <router-link class="profil-bouton" to="/prof/mot-de-passe">
              <svg class="ico" viewBox="0 0 24 24"><path :d="i.cle" /></svg>
              {{ tr('Modifier mon mot de passe') }}
            </router-link>
          </section>
        </div>
      </template>
    </main>
  </EnseignantLayout>
</template>

<style scoped>
.profil { display: flex; flex-direction: column; gap: 20px; padding: 24px; }
.profil-identite { display: flex; align-items: center; gap: 18px; padding: 24px; border-radius: 16px; background: #222020; color: #ffffff; }
.profil-avatar { flex: none; display: grid; place-items: center; width: 64px; height: 64px; border-radius: 16px; background: #a04d1d; font-weight: 700; font-size: 1.3rem; }
.profil-nom { flex: 1; min-width: 0; } .profil-nom h1 { margin: 4px 0; font-size: 1.5rem; overflow-wrap: anywhere; }
.profil-identite img { height: 44px; padding: 6px; border-radius: 10px; background: #ffffff; }
.profil-grille { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 20px; align-items: start; }
.profil-carte { padding: 22px; background: #fff; color: #222020; border: 1px solid #e7e1dc; border-radius: 16px; }
.profil-carte h2 { margin: 0 0 14px; font-size: 1.1rem; }
.profil-carte dl { margin: 0; }
.profil-carte dl div { display: flex; justify-content: space-between; gap: 12px; padding: 12px 0; border-top: 1px solid #e7e1dc; }
.profil-carte dd { margin: 0; font-weight: 600; text-align: right; overflow-wrap: anywhere; }
.profil-bouton { display: flex; justify-content: center; align-items: center; gap: 8px; padding: 12px; border-radius: 10px; background: #a04d1d; color: #fff; font-weight: 700; text-decoration: none; }
.profil-bouton .ico { width: 18px; height: 18px; }
@media (max-width: 480px) { .profil { padding: 12px; } .profil-identite { flex-wrap: wrap; } }
</style>
