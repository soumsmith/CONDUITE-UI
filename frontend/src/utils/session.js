/**
 * Utilitaire de gestion de session pour l'identifiant d'école
 * L'identifiant est stocké dans sessionStorage pour persister pendant la navigation
 * La session expire après une période d'inactivité (par défaut 30 minutes)
 */

const SESSION_KEY = 'ecoleId'
const SESSION_TIMESTAMP_KEY = 'ecoleIdTimestamp'
const DEFAULT_TIMEOUT = 30 * 60 * 1000 // 30 minutes en millisecondes

/**
 * Vérifie si la session a expiré
 * @param {number} timeout - Durée d'expiration en millisecondes (par défaut 30 minutes)
 * @returns {boolean} - true si la session a expiré
 */
const isSessionExpired = (timeout = DEFAULT_TIMEOUT) => {
  const timestamp = sessionStorage.getItem(SESSION_TIMESTAMP_KEY)
  if (!timestamp) return true
  
  const lastActivity = parseInt(timestamp)
  if (isNaN(lastActivity)) return true
  
  const now = Date.now()
  return (now - lastActivity) > timeout
}

/**
 * Met à jour le timestamp de dernière activité
 */
const updateActivityTimestamp = () => {
  sessionStorage.setItem(SESSION_TIMESTAMP_KEY, Date.now().toString())
}

/**
 * Récupère l'identifiant d'école depuis l'URL ou la session
 * @param {URLSearchParams} searchParams - Les paramètres de recherche de l'URL
 * @param {number} timeout - Durée d'expiration en millisecondes (par défaut 30 minutes)
 * @returns {number|null} - L'identifiant d'école ou null
 */
export const getEcoleId = (searchParams, timeout = DEFAULT_TIMEOUT) => {
  // Priorité 1: Vérifier l'URL
  const ecoleIdFromUrl = searchParams?.get('ecoleId')
  if (ecoleIdFromUrl) {
    const ecoleId = parseInt(ecoleIdFromUrl)
    if (!isNaN(ecoleId)) {
      // Sauvegarder dans la session avec timestamp
      sessionStorage.setItem(SESSION_KEY, ecoleId.toString())
      updateActivityTimestamp()
      return ecoleId
    }
  }
  
  // Priorité 2: Vérifier la session (si elle n'a pas expiré)
  if (isSessionExpired(timeout)) {
    // Session expirée, la nettoyer
    clearEcoleId()
    return null
  }
  
  const ecoleIdFromSession = sessionStorage.getItem(SESSION_KEY)
  if (ecoleIdFromSession) {
    const ecoleId = parseInt(ecoleIdFromSession)
    if (!isNaN(ecoleId)) {
      // Mettre à jour le timestamp d'activité
      updateActivityTimestamp()
      return ecoleId
    }
  }
  
  return null
}

/**
 * Sauvegarde l'identifiant d'école dans la session
 * @param {number} ecoleId - L'identifiant d'école à sauvegarder
 */
export const setEcoleId = (ecoleId) => {
  if (ecoleId && !isNaN(ecoleId)) {
    sessionStorage.setItem(SESSION_KEY, ecoleId.toString())
    updateActivityTimestamp()
  }
}

/**
 * Supprime l'identifiant d'école de la session
 */
export const clearEcoleId = () => {
  sessionStorage.removeItem(SESSION_KEY)
  sessionStorage.removeItem(SESSION_TIMESTAMP_KEY)
}

/**
 * Réinitialise complètement la session
 */
export const resetSession = () => {
  clearEcoleId()
  // Forcer un rechargement de la page pour réinitialiser l'état de l'application
  window.location.href = window.location.pathname
}

/**
 * Vérifie si un identifiant d'école est disponible et valide
 * @param {number} timeout - Durée d'expiration en millisecondes (par défaut 30 minutes)
 * @returns {boolean}
 */
export const hasEcoleId = (timeout = DEFAULT_TIMEOUT) => {
  if (isSessionExpired(timeout)) {
    clearEcoleId()
    return false
  }
  return sessionStorage.getItem(SESSION_KEY) !== null
}

/**
 * Met à jour le timestamp d'activité (à appeler lors d'interactions utilisateur)
 */
export const updateActivity = () => {
  if (hasEcoleId()) {
    updateActivityTimestamp()
  }
}

/**
 * Obtient le temps restant avant expiration de la session (en millisecondes)
 * @param {number} timeout - Durée d'expiration en millisecondes (par défaut 30 minutes)
 * @returns {number|null} - Temps restant en millisecondes ou null si pas de session
 */
export const getTimeRemaining = (timeout = DEFAULT_TIMEOUT) => {
  const timestamp = sessionStorage.getItem(SESSION_TIMESTAMP_KEY)
  if (!timestamp) return null
  
  const lastActivity = parseInt(timestamp)
  if (isNaN(lastActivity)) return null
  
  const now = Date.now()
  const elapsed = now - lastActivity
  const remaining = timeout - elapsed
  
  return remaining > 0 ? remaining : 0
}

