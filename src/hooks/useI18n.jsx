import React, {
  createContext, useCallback, useContext, useEffect, useMemo, useState,
} from 'react'
import { DEFAULT_LANG, LANGUAGES, dirFor, isSupported, translate } from '../i18n'

const STORAGE_KEY = 'aquafocus.lang.v1'

function readLang() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (isSupported(saved)) return saved
  } catch {
    /* storage blocked — fall back to the browser's language */
  }
  return DEFAULT_LANG
}

const I18nContext = createContext(null)

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(readLang)

  // the whole document flips: lang drives fonts + number/date formatting,
  // dir flips the layout for Arabic (the platform's own screens follow it too)
  useEffect(() => {
    const dir = dirFor(lang)
    document.documentElement.lang = lang
    document.documentElement.dir = dir
    try {
      localStorage.setItem(STORAGE_KEY, lang)
    } catch {
      /* private mode — the choice lasts for this visit */
    }
  }, [lang])

  const setLang = useCallback((code) => {
    if (isSupported(code)) setLangState(code)
  }, [])

  const t = useCallback((key, vars) => translate(lang, key, vars), [lang])

  const value = useMemo(
    () => ({ lang, dir: dirFor(lang), t, setLang, languages: LANGUAGES, defaultLang: DEFAULT_LANG }),
    [lang, t, setLang]
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider')
  return ctx
}
