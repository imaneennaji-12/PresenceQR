import { ref } from 'vue'

const langues = ['fr', 'en']
const langue = ref(langues.includes(localStorage.getItem('langue')) ? localStorage.getItem('langue') : 'fr')

export function useLangue() {
  function changerLangue(code) {
    if (!langues.includes(code)) return
    langue.value = code
    localStorage.setItem('langue', code)
    document.documentElement.lang = code
  }

  return { langue, langues, changerLangue }
}
