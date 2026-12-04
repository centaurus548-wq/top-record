'use client'

import { useEffect } from 'react'

/**
 * Revisi 9: registrasi service worker (hanya production) supaya aplikasi
 * bisa di-install ke home screen HP (PWA) — terasa seperti aplikasi native.
 */
export function PwaRegister() {
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      !('serviceWorker' in navigator) ||
      process.env.NODE_ENV !== 'production'
    ) {
      return
    }
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // ignore — PWA adalah enhancement, bukan kebutuhan
    })
  }, [])
  return null
}
