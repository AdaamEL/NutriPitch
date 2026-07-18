'use client'

import { useEffect } from 'react'

/**
 * Enregistre le service worker (PWA installable + coquille offline).
 * Ne fait rien si le navigateur ne supporte pas les SW.
 */
export function PwaRegister() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return
    const register = () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {})
    }
    if (document.readyState === 'complete') register()
    else window.addEventListener('load', register, { once: true })
  }, [])

  return null
}
