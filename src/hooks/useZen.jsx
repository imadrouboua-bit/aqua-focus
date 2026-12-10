import React, { createContext, useCallback, useContext, useMemo, useState } from 'react'

/**
 * Zen / deep-focus mode: a single app-wide flag that strips the chrome away so
 * only the countdown and the ocean remain. Not persisted on purpose — a reload
 * should hand the app back in its normal shape.
 */
const ZenContext = createContext(null)

export function ZenProvider({ children }) {
  const [zen, setZen] = useState(false)
  const toggleZen = useCallback(() => setZen((v) => !v), [])
  const value = useMemo(() => ({ zen, setZen, toggleZen }), [zen, toggleZen])
  return <ZenContext.Provider value={value}>{children}</ZenContext.Provider>
}

export function useZen() {
  const ctx = useContext(ZenContext)
  if (!ctx) throw new Error('useZen must be used inside ZenProvider')
  return ctx
}
