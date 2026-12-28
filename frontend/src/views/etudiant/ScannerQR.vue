<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import EtudiantLayout from './EtudiantLayout.vue'
import qrGuideImg from '@/assets/etudiant/qr-scan-guide.jpg'
import i from './icones.js'

const route = useRoute()
const router = useRouter()

const idSession = computed(() => route.params.id ?? null)
const jeton = computed(() => (typeof route.query.t === 'string' ? route.query.t.trim() : ''))
const titrePage = computed(() => (idSession.value ? 'Pointage de séance' : 'Pointer une séance'))

const chargement = ref(false)
const occupe = ref(false)
const seance = ref(null)
const confirmation = ref(null)
const erreur = ref('')
const codeCourt = ref('')
const codeValide = ref('')

const origines = { qr: 'QR code', code_court: 'Code court', manuel: 'Saisie manuelle' }
const fmtDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
    : '—'
const fmtHeure = (iso) =>
  iso ? new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '—'

async function appelApi(url, options) {
  erreur.value = ''
  const r = await fetch(url, { credentials: 'include', ...options }).catch(() => null)
  if (!r) {
    erreur.value = 'Impossible de joindre le serveur.'
    return null
  }
  const data = await r.json().catch(() => ({}))
  if (!r.ok) {
    erreur.value = data.message || 'Une erreur est survenue.'
    return null
  }
  return data
}

async function chargerSeance() {
  if (!idSession.value) return
  chargement.value = true
  confirmation.value = seance.value = null
  codeValide.value = ''
  const q = jeton.value ? `?t=${encodeURIComponent(jeton.value)}` : ''
  seance.value = await appelApi(`/api/etudiant/pointage/${encodeURIComponent(idSession.value)}${q}`)
  chargement.value = false
}

async function verifierCode() {
  const code = codeCourt.value.trim().replace(/\s+/g, '').toUpperCase()
  if (!/^[A-F0-9]{6}$/.test(code)) {
    erreur.value = 'Code invalide (6 caractères hexadécimaux).'
    return
  }
  occupe.value = true
  const data = await appelApi('/api/etudiant/code-court/verifier', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ codeCourt: code }),
  })
  occupe.value = false
  if (!data) return
  codeValide.value = code
  seance.value = data
}

async function confirmer() {
  if (!seance.value) return
  occupe.value = true
  const payload = codeValide.value
    ? { codeCourt: codeValide.value }
    : { idSession: seance.value.id, jeton: jeton.value }
  const data = await appelApi('/api/etudiant/pointage', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  occupe.value = false
  if (!data) return
  confirmation.value = data
  seance.value = {
    ...seance.value,
    dejaPointee: true,
    raisonBlocage: null,
    presence: {
      statut: data.presence.statut,
      heurePointage: data.presence.heure_pointage,
      origine: data.presence.origine,
    },
  }
}

function resetCode() {
  seance.value = confirmation.value = null
  codeValide.value = codeCourt.value = erreur.value = ''
}

onMounted(chargerSeance)
watch(() => [route.params.id, route.query.t], chargerSeance)
</script>

<template>
  <EtudiantLayout :titre="titrePage">
    <main>
      <section class="etu-page-head">
        <div>
          <h1>{{ titrePage }}</h1>
          <p>Enregistrez votre présence en quelques secondes via QR code ou code court temporaire.</p>
        </div>
        <button class="btn" @click="router.push('/etudiant/historique')">
          <svg class="ico" viewBox="0 0 24 24"><path :d="i.historique" /></svg>
          Voir l’historique
        </button>
      </section>

      <div class="etu-grid-split">
        <!-- Colonne gauche : action / statut / confirmation -->
        <section v-if="confirmation" class="etu-card">
          <div
            class="etu-confirm-badge"
            :class="{ warn: confirmation.presence.statut === 'retard' }"
          >
            <svg class="ico" style="width: 1.85rem; height: 1.85rem" viewBox="0 0 24 24">
              <path :d="i.check" />
            </svg>
          </div>
          <div class="etu-card-head" style="margin-bottom: 1rem">
            <div>
              <h2>
                {{
                  confirmation.presence.statut === 'present'
                    ? 'Présence enregistrée'
                    : 'Présence enregistrée (en retard)'
                }}
              </h2>
              <p>{{ confirmation.seance.module }} · {{ confirmation.seance.nom }}</p>
            </div>
          </div>

          <dl class="etu-kv">
            <div class="etu-kv-row">
              <dt>Statut</dt>
              <dd>
                <span class="pill" :class="confirmation.presence.statut === 'retard' ? 'warn' : 'ok'">
                  {{ confirmation.presence.statut === 'retard' ? 'En retard' : 'Présent' }}
                </span>
              </dd>
            </div>
            <div class="etu-kv-row">
              <dt>Heure serveur</dt>
              <dd class="tabular">{{ fmtHeure(confirmation.presence.heure_pointage) }}</dd>
            </div>
            <div class="etu-kv-row">
              <dt>Méthode</dt>
              <dd>{{ origines[confirmation.presence.origine] ?? confirmation.presence.origine }}</dd>
            </div>
          </dl>

          <div class="etu-actions-row">
            <button class="btn-primary" @click="router.push('/etudiant/historique')">
              Voir l’historique
            </button>
            <button class="btn" @click="router.push('/etudiant')">Tableau de bord</button>
          </div>
        </section>

        <section v-else-if="chargement" class="etu-skeleton tall"></section>

        <section v-else-if="seance" class="etu-card">
          <div class="etu-card-head">
            <div>
              <h2>{{ seance.module }}</h2>
              <p>{{ seance.nom }}</p>
            </div>
            <span v-if="seance.dejaPointee" class="pill ok">Déjà pointée</span>
            <span v-else-if="seance.raisonBlocage" class="pill bad">Indisponible</span>
            <span v-else class="pill info">Prête au pointage</span>
          </div>

          <dl class="etu-kv">
            <div class="etu-kv-row">
              <dt>Groupe</dt>
              <dd>{{ seance.groupe }}</dd>
            </div>
            <div class="etu-kv-row">
              <dt>Enseignant</dt>
              <dd>{{ seance.enseignant }}</dd>
            </div>
            <div class="etu-kv-row">
              <dt>Date</dt>
              <dd style="text-transform: capitalize">{{ fmtDate(seance.debut) }}</dd>
            </div>
            <div class="etu-kv-row">
              <dt>Horaires</dt>
              <dd class="tabular">{{ fmtHeure(seance.debut) }} – {{ fmtHeure(seance.fin) }}</dd>
            </div>
          </dl>

          <p v-if="seance.dejaPointee" class="etu-alert ok" style="margin-top: 1rem" role="status">
            Présence déjà validée à {{ fmtHeure(seance.presence?.heurePointage) }}.
          </p>
          <p
            v-else-if="seance.raisonBlocage"
            class="etu-alert bad"
            style="margin-top: 1rem"
            role="alert"
          >
            {{ seance.raisonBlocage }}
          </p>

          <form
            v-else-if="idSession && !jeton && !codeValide"
            class="etu-form"
            style="margin-top: 1.15rem"
            @submit.prevent="verifierCode"
          >
            <div class="etu-field">
              <label for="code-seance">Code court projeté (6 caractères)</label>
              <input
                id="code-seance"
                v-model="codeCourt"
                class="etu-code-input"
                maxlength="6"
                autocomplete="off"
                placeholder="A1B2C3"
                required
              />
            </div>
            <p v-if="erreur" class="etu-alert bad" role="alert">{{ erreur }}</p>
            <div class="etu-actions-row" style="margin-top: 0.25rem">
              <button class="btn-primary" :disabled="occupe">
                {{ occupe ? 'Vérification…' : 'Vérifier le code' }}
              </button>
            </div>
          </form>

          <template v-else>
            <p
              v-if="seance.statutPrevu === 'retard'"
              class="etu-alert warn"
              style="margin-top: 1rem"
            >
              Le seuil de retard est dépassé : votre présence sera enregistrée avec le statut « En retard ».
            </p>
            <p v-if="erreur" class="etu-alert bad" style="margin-top: 0.8rem" role="alert">
              {{ erreur }}
            </p>
            <div class="etu-actions-row">
              <button class="btn-primary" :disabled="occupe" @click="confirmer">
                <svg class="ico" viewBox="0 0 24 24"><path :d="i.check" /></svg>
                {{ occupe ? 'Validation…' : 'Confirmer ma présence' }}
              </button>
              <button v-if="codeValide" class="btn" @click="resetCode">Autre code</button>
            </div>
          </template>
        </section>

        <section v-if="!idSession && !confirmation && !seance" class="etu-card">
          <div class="etu-card-head">
            <div>
              <h2>Saisir le code court</h2>
              <p>Entrez le code à 6 caractères affiché sous le QR code du projecteur.</p>
            </div>
            <span class="etu-chip">Hexadécimal</span>
          </div>

          <form class="etu-form" @submit.prevent="verifierCode">
            <div class="etu-field">
              <label for="code-court">Code de séance</label>
              <input
                id="code-court"
                v-model="codeCourt"
                class="etu-code-input"
                maxlength="6"
                autocomplete="off"
                placeholder="A1B2C3"
                required
              />
              <small>Les lettres A–F et chiffres 0–9 ne sont pas sensibles à la casse.</small>
            </div>
            <p v-if="erreur" class="etu-alert bad" role="alert">{{ erreur }}</p>
            <div class="etu-actions-row" style="margin-top: 0.25rem">
              <button class="btn-primary" :disabled="occupe">
                <svg class="ico" viewBox="0 0 24 24"><path :d="i.scan" /></svg>
                {{ occupe ? 'Vérification…' : 'Vérifier le code' }}
              </button>
            </div>
          </form>
        </section>

        <section v-if="idSession && !chargement && !seance && erreur" class="etu-card">
          <div class="etu-card-head">
            <div>
              <h2>Pointage impossible</h2>
              <p>Nous n’avons pas pu valider le lien de cette séance.</p>
            </div>
          </div>
          <p class="etu-alert bad" role="alert">{{ erreur }}</p>
          <div class="etu-actions-row">
            <button class="btn-primary" @click="router.push('/etudiant/scanner')">
              Utiliser le code court
            </button>
            <button class="btn" @click="router.push('/etudiant')">Tableau de bord</button>
          </div>
        </section>

        <!-- Colonne droite : Guide visuel QR & Sécurité -->
        <section class="etu-card">
          <img
            class="etu-guide-img"
            :src="qrGuideImg"
            alt="Illustration de scan QR sécurisé"
          />
          <div class="etu-card-head" style="margin-bottom: 0.9rem">
            <div>
              <h2>Pointage sécurisé par QR</h2>
              <p>Scannez le code projeté en salle avec l’appareil photo de votre téléphone.</p>
            </div>
          </div>
          <div class="etu-trust-list">
            <div class="etu-trust-row">
              <span class="etu-kpi-ico blue">
                <svg class="ico" viewBox="0 0 24 24"><path :d="i.horloge" /></svg>
              </span>
              <div>
                <strong>Horodatage serveur garanti</strong>
                <small>L’heure de pointage est fixée exclusivement par le serveur.</small>
              </div>
            </div>
            <div class="etu-trust-row">
              <span class="etu-kpi-ico indigo">
                <svg class="ico" viewBox="0 0 24 24"><path :d="i.cadenas" /></svg>
              </span>
              <div>
                <strong>Code à rotation rapide</strong>
                <small>Chaque jeton QR et code court expire automatiquement.</small>
              </div>
            </div>
            <div class="etu-trust-row">
              <span class="etu-kpi-ico ok">
                <svg class="ico" viewBox="0 0 24 24"><path :d="i.checkCircle" /></svg>
              </span>
              <div>
                <strong>Unicité vérifiée</strong>
                <small>Une seule présence est enregistrée par étudiant et par séance.</small>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  </EtudiantLayout>
</template>
