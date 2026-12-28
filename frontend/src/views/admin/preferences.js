export function lirePreferences() {
  const defaut = { alertes: true, recap: false }
  try {
    return { ...defaut, ...JSON.parse(localStorage.getItem('preferences-notifications')) }
  } catch {
    return defaut
  }
}
