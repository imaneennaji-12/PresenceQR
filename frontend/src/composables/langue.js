import { computed, ref } from 'vue'
import anglais from './anglais-admin.js'
import anglaisProf from './anglais-enseignant.js'

const langues = ['fr', 'en']
const lire = () => {
  try {
    const code = localStorage.getItem('langue')
    return langues.includes(code) ? code : 'fr'
  } catch {
    return 'fr'
  }
}
const langue = ref(lire())

export function useLangue() {
  langue.value = lire()

  function changerLangue(code) {
    if (!langues.includes(code)) return
    langue.value = code
    document.documentElement.lang = code
    try {
      localStorage.setItem('langue', code)
    } catch {
      // stockage indisponible
    }
  }

  // Le français sert de clé : un texte sans traduction reste en français.
  const tr = (texte) => (langue.value === 'en' ? (anglais[texte] ?? anglaisProf[texte] ?? texte) : texte)
  const locale = computed(() => (langue.value === 'en' ? 'en-GB' : 'fr-FR'))

  return { langue, langues, changerLangue, tr, locale }
}