import en from './en'
import ar from './ar'
import fr from './fr'
import es from './es'
import de from './de'
import ja from './ja'
import pt from './pt'
import { PREMIUM_STRINGS } from './premium'
import { ACHIEVEMENT_STRINGS } from './achievements'
import { SYNC_STRINGS } from './sync'
import { ROOM_STRINGS } from './rooms'
import { DEEP_STRINGS } from './deep'
import { FLASHCARD_STRINGS } from './flashcards'
import { STRICT_STRINGS } from './strict'
import { AD_STRINGS } from './ads'

export const DEFAULT_LANG = 'en'

export const LANGUAGES = [
  { code: 'en', label: 'English', native: 'English', flag: 'EN' },
  { code: 'ar', label: 'Arabic', native: 'العربية', flag: 'AR' },
  { code: 'fr', label: 'French', native: 'Français', flag: 'FR' },
  { code: 'es', label: 'Spanish', native: 'Español', flag: 'ES' },
  { code: 'de', label: 'German', native: 'Deutsch', flag: 'DE' },
  { code: 'ja', label: 'Japanese', native: '日本語', flag: 'JA' },
  { code: 'pt', label: 'Portuguese', native: 'Português', flag: 'PT' },
]

// the premium tier's strings live in their own file and are merged in here,
// so every new key exists in all seven languages from one edit
const BUNDLES = {
  en: { ...en, ...PREMIUM_STRINGS.en, ...ACHIEVEMENT_STRINGS.en, ...SYNC_STRINGS.en, ...ROOM_STRINGS.en, ...DEEP_STRINGS.en, ...FLASHCARD_STRINGS.en, ...STRICT_STRINGS.en, ...AD_STRINGS.en },
  ar: { ...ar, ...PREMIUM_STRINGS.ar, ...ACHIEVEMENT_STRINGS.ar, ...SYNC_STRINGS.ar, ...ROOM_STRINGS.ar, ...DEEP_STRINGS.ar, ...FLASHCARD_STRINGS.ar, ...STRICT_STRINGS.ar, ...AD_STRINGS.ar },
  fr: { ...fr, ...PREMIUM_STRINGS.fr, ...ACHIEVEMENT_STRINGS.fr, ...SYNC_STRINGS.fr, ...ROOM_STRINGS.fr, ...DEEP_STRINGS.fr, ...FLASHCARD_STRINGS.fr, ...STRICT_STRINGS.fr, ...AD_STRINGS.fr },
  es: { ...es, ...PREMIUM_STRINGS.es, ...ACHIEVEMENT_STRINGS.es, ...SYNC_STRINGS.es, ...ROOM_STRINGS.es, ...DEEP_STRINGS.es, ...FLASHCARD_STRINGS.es, ...STRICT_STRINGS.es, ...AD_STRINGS.es },
  de: { ...de, ...PREMIUM_STRINGS.de, ...ACHIEVEMENT_STRINGS.de, ...SYNC_STRINGS.de, ...ROOM_STRINGS.de, ...DEEP_STRINGS.de, ...FLASHCARD_STRINGS.de, ...STRICT_STRINGS.de, ...AD_STRINGS.de },
  ja: { ...ja, ...PREMIUM_STRINGS.ja, ...ACHIEVEMENT_STRINGS.ja, ...SYNC_STRINGS.ja, ...ROOM_STRINGS.ja, ...DEEP_STRINGS.ja, ...FLASHCARD_STRINGS.ja, ...STRICT_STRINGS.ja, ...AD_STRINGS.ja },
  pt: { ...pt, ...PREMIUM_STRINGS.pt, ...ACHIEVEMENT_STRINGS.pt, ...SYNC_STRINGS.pt, ...ROOM_STRINGS.pt, ...DEEP_STRINGS.pt, ...FLASHCARD_STRINGS.pt, ...STRICT_STRINGS.pt, ...AD_STRINGS.pt },
}
const RTL_LANGS = ['ar']

export function isSupported(code) {
  return typeof code === 'string' && Object.prototype.hasOwnProperty.call(BUNDLES, code)
}

export function dirFor(code) {
  return RTL_LANGS.indexOf(code) !== -1 ? 'rtl' : 'ltr'
}

const PATTERN = /\{(\w+)\}/g

/**
 * Look a message up for `lang`, falling back to English and finally to the key
 * itself so a missing string never blanks the UI.
 */
export function translate(lang, key, vars) {
  const bundle = BUNDLES[lang] || BUNDLES[DEFAULT_LANG]
  let out = bundle[key]
  if (out == null) out = en[key]
  if (out == null) return key
  if (!vars) return out
  return out.replace(PATTERN, (match, name) =>
    vars[name] != null ? String(vars[name]) : match
  )
}

/** Pick the reader's own language when we support it, otherwise English. */
export function detectLang() {
  try {
    const list = navigator.languages && navigator.languages.length
      ? navigator.languages
      : [navigator.language || DEFAULT_LANG]
    for (let i = 0; i < list.length; i += 1) {
      const base = String(list[i] || '').toLowerCase().split('-')[0]
      if (isSupported(base)) return base
    }
  } catch {
    /* no navigator — fall through */
  }
  return DEFAULT_LANG
}
