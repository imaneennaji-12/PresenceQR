<script setup>
import { computed, onMounted, ref } from 'vue'
import EtudiantLayout from './EtudiantLayout.vue'
import profileBg from '@/assets/etudiant/profile-card-bg.svg'
import logoEnsa from '@/assets/etudiant/logo-ensa.png'
import i from './icones.js'

const p = ref(null)
const erreur = ref('')

const initiales = computed(() =>
  (p.value?.nom ?? 'ET')
    .split(' ')
    .filter(Boolean)
    .map((m) => m[0])
    .join('')
    .slice(0, 2)
    .toUpperCase(),
)

const formaterDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
    : '—'

onMounted(async () => {
  const r = await fetch('/api/etudiant/profil', { credentials: 'include' }).catch(() => null)
  if (r?.ok) p.value = await r.json()
  else erreur.value = 'Impossible de charger le profil.'
})
</script>

<template>
  <EtudiantLayout titre="Mon profil">
    <main>
      <p v-if="erreur && !p" class="etu-alert bad" role="alert">{{ erreur }}</p>
      <div v-if="!p && !erreur" class="etu-skeleton tall"></div>

      <template v-if="p">
        <!-- Carte d'identité étudiante numérique -->
        <section class="etu-id-card">
          <img class="etu-id-bg" :src="profileBg" alt="" />

          <div class="etu-id-left">
            <span class="etu-id-avatar">{{ initiales }}</span>
            <div class="etu-id-meta">
              <div class="etu-id-tags">
                <span class="etu-id-tag tabular">ETU-{{ p.id }}</span>
                <span class="etu-id-tag ok">● Compte vérifié</span>
              </div>
              <h1>{{ p.nom }}</h1>
              <div class="etu-id-tags">
                <span v-if="p.groupe" class="etu-id-tag">
                  {{ p.groupe.nom }} ({{ p.groupe.code }})
                </span>
                <span class="etu-id-tag">Étudiant</span>
              </div>
            </div>
          </div>

          <div class="etu-id-right">
            <img :src="logoEnsa" alt="ENSA Safi" />
            <div>
              <small>Carte numérique</small>
              <strong>ENSA Safi · UCA</strong>
            </div>
          </div>
        </section>

        <div class="etu-grid-2">
          <section class="etu-card">
            <div class="etu-card-head">
              <div>
                <h2>Informations du compte</h2>
                <p>Données académiques synchronisées en lecture seule.</p>
              </div>
              <span class="etu-chip">Lecture seule</span>
            </div>

            <dl class="etu-kv">
              <div class="etu-kv-row">
                <dt>
                  <svg class="ico" style="width: 0.95rem; height: 0.95rem" viewBox="0 0 24 24">
                    <path :d="i.qr" />
                  </svg>
                  Identifiant
                </dt>
                <dd class="tabular">ETU-{{ p.id }}</dd>
              </div>
              <div class="etu-kv-row">
                <dt>
                  <svg class="ico" style="width: 0.95rem; height: 0.95rem" viewBox="0 0 24 24">
                    <path :d="i.etudiant" />
                  </svg>
                  Rôle
                </dt>
                <dd>Étudiant</dd>
              </div>
              <div class="etu-kv-row">
                <dt>
                  <svg class="ico" style="width: 0.95rem; height: 0.95rem" viewBox="0 0 24 24">
                    <path :d="i.user" />
                  </svg>
                  Nom complet
                </dt>
                <dd>{{ p.nom }}</dd>
              </div>
              <div class="etu-kv-row">
                <dt>
                  <svg class="ico" style="width: 0.95rem; height: 0.95rem" viewBox="0 0 24 24">
                    <path :d="i.mail" />
                  </svg>
                  Adresse e-mail
                </dt>
                <dd>{{ p.email }}</dd>
              </div>
              <div class="etu-kv-row">
                <dt>
                  <svg class="ico" style="width: 0.95rem; height: 0.95rem" viewBox="0 0 24 24">
                    <path :d="i.groupes" />
                  </svg>
                  Groupe
                </dt>
                <dd>{{ p.groupe ? `${p.groupe.nom} (${p.groupe.code})` : '—' }}</dd>
              </div>
              <div class="etu-kv-row">
                <dt>
                  <svg class="ico" style="width: 0.95rem; height: 0.95rem" viewBox="0 0 24 24">
                    <path :d="i.horloge" />
                  </svg>
                  Créé le
                </dt>
                <dd>{{ formaterDate(p.dateCreation) }}</dd>
              </div>
            </dl>
          </section>

          <section class="etu-card">
            <div class="etu-card-head">
              <div>
                <h2>Sécurité du compte</h2>
                <p>Protégez l’accès à votre espace et à vos pointages.</p>
              </div>
              <span class="pill ok">Actif</span>
            </div>

            <div class="etu-trust-list" style="margin-bottom: 1.15rem">
              <div class="etu-trust-row">
                <span class="etu-kpi-ico blue">
                  <svg class="ico" viewBox="0 0 24 24"><path :d="i.cadenas" /></svg>
                </span>
                <div>
                  <strong>Rôle et groupe gérés par l’administration</strong>
                  <small>Contactez la scolarité ENSA Safi en cas d’erreur d’affectation.</small>
                </div>
              </div>
              <div class="etu-trust-row">
                <span class="etu-kpi-ico ok">
                  <svg class="ico" viewBox="0 0 24 24"><path :d="i.checkCircle" /></svg>
                </span>
                <div>
                  <strong>Session sécurisée</strong>
                  <small>Utilisez un mot de passe robuste et unique pour votre compte.</small>
                </div>
              </div>
            </div>

            <RouterLink class="lien-bouton" to="/mot-de-passe?retour=/etudiant/profil">
              <svg class="ico" viewBox="0 0 24 24"><path :d="i.cadenas" /></svg>
              Modifier mon mot de passe
            </RouterLink>
          </section>
        </div>
      </template>
    </main>
  </EtudiantLayout>
</template>
