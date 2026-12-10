import { useEffect, useState } from 'react'

/**
 * "Add to Home Screen" support. The app is already installable (the platform
 * ships the manifest + service worker); this hook exposes the browser's own
 * install prompt so we can offer it inside Settings instead of nagging on load.
 */
export function useInstallPrompt() {
  const [deferred, setDeferred] = useState(null)
  const [installed, setInstalled] = useState(false)

  useEffect(() => {
    const onPrompt = (e) => {
      e.preventDefault()
      setDeferred(e)
    }
    const onInstalled = () => {
      setInstalled(true)
      setDeferred(null)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    try {
      if (window.matchMedia('(display-mode: standalone)').matches) setInstalled(true)
    } catch {
      /* matchMedia unavailable — treat as a normal browser tab */
    }
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const promptInstall = async () => {
    if (!deferred) return false
    try {
      deferred.prompt()
      await deferred.userChoice
    } catch {
      /* the browser declined — the manual Add to Home Screen path still works */
    }
    setDeferred(null)
    return true
  }

  return { canInstall: !!deferred && !installed, installed, promptInstall }
}
