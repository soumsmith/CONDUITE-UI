import { useEffect, useCallback } from 'react'
import { updateActivity, clearEcoleId } from '../utils/session'

/**
 * Hook pour gérer le timeout de session et détecter l'inactivité
 * @param {number} timeout - Durée d'inactivité avant expiration (en millisecondes, défaut: 30 minutes)
 * @param {Function} onExpire - Callback appelé quand la session expire
 */
export const useSessionTimeout = (timeout = 30 * 60 * 1000, onExpire = null) => {
  useEffect(() => {
    let timeoutId = null

    const handleActivity = () => {
      // Mettre à jour le timestamp d'activité
      updateActivity()
      
      // Réinitialiser le timeout
      if (timeoutId) {
        clearTimeout(timeoutId)
      }
      
      // Programmer la vérification d'expiration
      timeoutId = setTimeout(() => {
        // Vérifier si la session a expiré
        const timestamp = sessionStorage.getItem('ecoleIdTimestamp')
        if (timestamp) {
          const lastActivity = parseInt(timestamp)
          const now = Date.now()
          if (now - lastActivity >= timeout) {
            // Session expirée
            clearEcoleId()
            if (onExpire) {
              onExpire()
            } else {
              // Par défaut, recharger la page
              alert('Votre session a expiré par inactivité. La page va être rechargée.')
              window.location.href = window.location.pathname
            }
          }
        }
      }, timeout)
    }

    // Écouter les événements d'activité utilisateur
    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click']
    events.forEach(event => {
      document.addEventListener(event, handleActivity, true)
    })

    // Initialiser le timeout
    handleActivity()

    // Nettoyage
    return () => {
      if (timeoutId) {
        clearTimeout(timeoutId)
      }
      events.forEach(event => {
        document.removeEventListener(event, handleActivity, true)
      })
    }
  }, [timeout, onExpire])
}

