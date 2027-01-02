// Thème choisi (clair ou sombre), gardé d'une page à l'autre
import { ref, watch } from 'vue'

function lire() {
  try {
    return localStorage.getItem('theme') === 'sombre'
  } catch {
    return false
  }
}

const sombre = ref(lire())

watch(sombre, (v) => {
  document.documentElement.classList.toggle('sombre', v)
  try {
    localStorage.setItem('theme', v ? 'sombre' : 'clair')
  } catch {
    // stockage indisponible : le choix reste en mémoire
  }
}, { immediate: true })

export const useTheme = () => ({ sombre })
