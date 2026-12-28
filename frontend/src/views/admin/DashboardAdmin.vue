<script setup>
import { computed, onMounted, ref } from 'vue'
import AdminLayout from './AdminLayout.vue'
import illustration from '@/assets/illustration-qr.svg'
import i from './icones.js'
import './admin.css'

const d = ref(null)
const erreur = ref('')
const menu = [
  ['bord', 'Tableau de bord'], ['users', 'Utilisateurs'], ['etudiant', 'Étudiants'], ['livre', 'Enseignants'],
  ['modules', 'Modules'], ['groupes', 'Groupes'], ['rapports', 'Rapports'], ['params', 'Paramètres'],
]
const nb = (role) => d.value?.roles[role] ?? 0
const total = computed(() => nb('administrateur') + nb('enseignant') + nb('etudiant'))
const roles = [['administrateur', 'Administrateur', '#7c3aed'], ['enseignant', 'Enseignant', '#6366f1'], ['etudiant', 'Étudiant', '#f472b6']]
const cartes = computed(() => [
  ['rapports', d.value.taux === null ? '—' : d.value.taux + ' %', 'Présence globale', 'c1'],
  ['etudiant', nb('etudiant'), 'Étudiants', 'c2'], ['livre', nb('enseignant'), 'Enseignants', 'c3'],
  ['modules', d.value.modules, 'Modules', 'c4'], ['groupes', d.value.groupes, 'Groupes', 'c5'],
])
const points = computed(() => {
  const e = d.value.evolution.filter((p) => p.taux !== null)
  return e.map((p, k) => ({ ...p, x: e.length === 1 ? 300 : 50 + (k * 520) / (e.length - 1), y: 150 - p.taux * 1.3 }))
})
const ligne = computed(() => points.value.map((p) => `${p.x},${p.y}`).join(' '))

onMounted(async () => {
  const r = await fetch('/api/admin/tableau-de-bord').catch(() => null)
  if (r?.ok) d.value = await r.json()
  else erreur.value = 'Impossible de charger le tableau de bord.'
})
const acces = {
  Modules: '/admin/modules', Groupes: '/admin/groupes', Rapports: '/admin/rapports', Paramètres: '/admin/parametres',
}
</script>

<template>
  <AdminLayout titre="Tableau de bord">
      <p v-if="erreur" role="alert">{{ erreur }}</p>
      <main v-if="d">
        <section class="banniere">
          <div>
            <span class="puce">✦ PILOTAGE DU CAMPUS</span>
            <h1>Bonjour, {{ d.nom.split(' ')[0] }} !</h1>
            <p>Votre campus en un coup d’œil : suivez la présence et gérez vos équipes.</p>
            <button @click="$router.push('/admin/utilisateurs')"><svg viewBox="0 0 24 24"><path :d="i.users" /></svg>Gérer les utilisateurs →</button>
          </div>
          <img :src="illustration" alt="" />
        </section>

        <section class="cartes">
          <article v-for="[icone, valeur, texte, c] in cartes" :key="texte" :class="c">
            <span><svg viewBox="0 0 24 24"><path :d="i[icone]" /></svg></span>
            <strong>{{ valeur }}</strong>{{ texte }}
          </article>
        </section>

        <div class="rangee">
          <section class="bloc">
            <h2>Évolution des présences</h2>
            <p>28 derniers jours</p>
            <svg v-if="points.length" class="graphe" viewBox="0 0 600 180" role="img" aria-label="Taux de présence par jour">
              <g v-for="v in [0, 25, 50, 75, 100]" :key="v">
                <line x1="45" x2="590" :y1="150 - v * 1.3" :y2="150 - v * 1.3" />
                <text x="0" :y="154 - v * 1.3">{{ v }}%</text>
              </g>
              <polygon :points="`${points[0].x},150 ${ligne} ${points.at(-1).x},150`" />
              <polyline :points="ligne" />
              <g v-for="(p, k) in points" :key="p.jour">
                <circle :cx="p.x" :cy="p.y" r="5"><title>{{ p.jour }} : {{ p.taux }} %</title></circle>
                <text v-if="k % Math.ceil(points.length / 10) === 0" :x="p.x - 15" y="175">{{ p.jour }}</text>
              </g>
            </svg>
            <p v-else class="vide">Aucune séance sur cette période.</p>
          </section>
          <section class="bloc">
            <h2>Répartition des utilisateurs</h2>
            <p>{{ total }} comptes sur le campus</p>
            <div class="barre">
              <i v-for="[r, , c] in roles" :key="r" :style="{ flex: nb(r), background: c }"></i>
            </div>
            <div v-for="[r, texte, c] in roles" :key="r" class="legende">
              <span :style="{ color: c }">●</span>{{ texte }}<strong>{{ nb(r) }}</strong>
            </div>
          </section>
        </div>

        <div class="rangee egale">
          <section class="bloc">
            <h2>Activité des séances</h2>
            <p>Dernières séances enregistrées</p>
            <div v-for="s in d.seances" :key="s.id" class="seance">
              <div><strong>{{ s.intitule }}</strong><small>{{ s.quand }}</small></div>
              <span :class="s.statut">● {{ { ouverte: 'Ouverte', cloturee: 'Clôturée', brouillon: 'Brouillon' }[s.statut] }}</span>
            </div>
            <p v-if="!d.seances.length" class="vide">Aucune séance pour le moment.</p>
          </section>
          <section class="bloc">
            <h2>Accès rapides</h2>
            <p>Les raccourcis pour gérer votre campus</p>
            <div class="acces">
              <button v-for="[icone, texte] in menu.slice(4)" :key="texte" @click="$router.push(acces[texte])">
                <svg viewBox="0 0 24 24"><path :d="i[icone]" /></svg>{{ texte }}
              </button>
            </div>
          </section>
        </div>
      </main>
  </AdminLayout>
</template>