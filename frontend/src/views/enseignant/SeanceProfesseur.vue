<script setup>
import { reactive, ref } from 'vue'

const seance = reactive({ module: '', groupe: '', date: '', debut: '', fin: '' })
const message = ref('')

// Données provisoires, à remplacer par celles du backend
const modules = ['Développement backend', 'Intelligence artificielle']
const groupes = ['GI2-G1', 'GI2-G2']

function creer() {
  if (seance.fin <= seance.debut) {
    message.value = "L'heure de fin doit être après l'heure de début."
    return
  }
  message.value = 'Formulaire valide (pas encore enregistré).'
}
</script>

<template>
  <h1>Nouvelle séance</h1>
  <form @submit.prevent="creer">
    <label>Module
      <select v-model="seance.module" required>
        <option v-for="m in modules" :key="m">{{ m }}</option>
      </select>
    </label>
    <label>Groupe
      <select v-model="seance.groupe" required>
        <option v-for="g in groupes" :key="g">{{ g }}</option>
      </select>
    </label>
    <label>Date <input type="date" v-model="seance.date" required></label>
    <label>Début <input type="time" v-model="seance.debut" required></label>
    <label>Fin <input type="time" v-model="seance.fin" required></label>
    <button type="submit">Créer la séance</button>
  </form>
  <p>{{ message }}</p>
</template>
<style scoped>
h1, form, p {
  max-width: 400px;
  margin: 16px auto;
}
form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
label {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
input, select, button {
  padding: 8px;
  font-size: 1rem;
}
</style>