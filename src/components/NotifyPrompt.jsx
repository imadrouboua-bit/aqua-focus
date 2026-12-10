import React, { useEffect, useState } from 'react'
import { Bell, X } from 'lucide-react'
import { useI18n } from '../hooks/useI18n'
import {
  notificationsSupported, notificationPermission, requestNotificationPermission,
} from '../notify'

const DISMISS_KEY = 'aquafocus.alertPrompt.v1'

function readDismissed() {
  try {
    return localStorage.getItem(DISMISS_KEY) === '1'
  } catch {
    return false
  }
}

function remember() {
  try {
    localStorage.setItem(DISMISS_KEY, '1')
  } catch {
    /* private mode — the card simply comes back next visit */
  }
}

/**
 * A one-time, in-context offer to turn on completion alerts. It only appears
 * AFTER the user has started a dive (a real gesture), never on page load, and
 * once dismissed or allowed it stays gone.
 */
export default function NotifyPrompt({ armed }) {
  const { t } = useI18n()
  const [permission, setPermission] = useState(notificationPermission())
  const [dismissed, setDismissed] = useState(readDismissed)
  const [busy, setBusy] = useState(false)

  // permissions can change while the tab is in the background
  useEffect(() => {
    const sync = () => setPermission(notificationPermission())
    document.addEventListener('visibilitychange', sync)
    return () => document.removeEventListener('visibilitychange', sync)
  }, [])

  if (!armed || dismissed) return null
  if (!notificationsSupported() || permission !== 'default') return null

  const allow = async () => {
    setBusy(true)
    const result = await requestNotificationPermission()
    setPermission(result)
    setBusy(false)
    if (result !== 'default') {
      setDismissed(true)
      remember()
    }
  }

  const later = () => {
    setDismissed(true)
    remember()
  }

  return (
    <div className="mx-auto mt-3 max-w-md">
      <div className="glass-soft anim-fadeup flex items-center gap-3 rounded-2xl px-3 py-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
          <Bell size={14} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-medium leading-tight text-white/90">{t('notify.title')}</p>
          <p className="mt-0.5 text-[10.5px] leading-relaxed text-cyan-50/40">{t('notify.body')}</p>
        </div>
        <button
          type="button"
          onClick={allow}
          disabled={busy}
          className="shrink-0 rounded-full bg-gradient-to-r from-primary to-[#7FE3F0] px-3 py-1.5 text-[11px] font-semibold text-[#04121F] transition hover:brightness-110 active:scale-95 disabled:opacity-60"
        >
          {busy ? '…' : t('notify.allow')}
        </button>
        <button
          type="button"
          onClick={later}
          aria-label={t('notify.later')}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-cyan-50/30 transition hover:text-white active:scale-90"
        >
          <X size={13} />
        </button>
      </div>
    </div>
  )
}
