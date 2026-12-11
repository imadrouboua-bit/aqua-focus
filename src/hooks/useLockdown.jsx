import React, {
  createContext, useCallback, useContext, useMemo, useRef, useState,
} from 'react'

/**
 * Strict focus lockdown. While a strict session is running the timer raises
 * `locked`, and the app shell (side nav, bottom nav, routes) refuses to move.
 * Any blocked attempt pushes a short neon notice instead of navigating.
 *
 * A browser tab cannot block the OS or another app — that part is handled by
 * the timer's visibility listener, which pauses and warns.
 */
const LockdownContext = createContext(null)

export function LockdownProvider({ children }) {
  const [locked, setLocked] = useState(false)
  // broader signal for the chrome: a focus dive is running, or Deep Dive
  // strict mode is armed — surfaces that must stay quiet (ads) watch this
  const [diving, setDiving] = useState(false)
  const [notice, setNotice] = useState(null)
  const seq = useRef(0)

  const flash = useCallback((title, body) => {
    seq.current += 1
    setNotice({ id: seq.current, title, body: body || null })
  }, [])

  const clear = useCallback(() => setNotice(null), [])

  const value = useMemo(
    () => ({ locked, setLocked, diving, setDiving, notice, flash, clear }),
    [locked, diving, notice, flash, clear]
  )

  return <LockdownContext.Provider value={value}>{children}</LockdownContext.Provider>
}

export function useLockdown() {
  const ctx = useContext(LockdownContext)
  if (!ctx) throw new Error('useLockdown must be used inside LockdownProvider')
  return ctx
}
