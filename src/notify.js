// Browser notifications for the end of a focus session.
// Nothing here runs on its own — permission is only ever requested from a tap.

export function notificationsSupported() {
  return typeof window !== 'undefined' && 'Notification' in window
}

export function notificationPermission() {
  if (!notificationsSupported()) return 'unsupported'
  return Notification.permission
}

export async function requestNotificationPermission() {
  if (!notificationsSupported()) return 'unsupported'
  try {
    const result = await Notification.requestPermission()
    return result
  } catch {
    return Notification.permission
  }
}

/**
 * Show a system notification. Prefers the service worker (works while the app
 * is installed and backgrounded); falls back to a plain Notification.
 * Returns true when something was actually shown.
 */
export async function showNotification(title, body, tag = 'aquafocus') {
  if (!notificationsSupported() || Notification.permission !== 'granted') return false
  const options = { body, tag, renotify: true, silent: false }

  try {
    if (navigator.serviceWorker) {
      const reg = await navigator.serviceWorker.getRegistration()
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, options)
        return true
      }
    }
  } catch {
    /* fall through to the constructor below */
  }

  try {
    new Notification(title, options) // eslint-disable-line no-new
    return true
  } catch {
    return false
  }
}
