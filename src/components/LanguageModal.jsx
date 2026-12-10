import React, { useEffect } from 'react'
import { Check, Languages, X } from 'lucide-react'
import { useI18n } from '../hooks/useI18n'

/**
 * Language picker. Selecting a language switches the whole app at once and
 * flips the document direction (Arabic reads right to left).
 */
export default function LanguageModal({ open, onClose }) {
  const { t, lang, setLang, languages } = useI18n()

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const pick = (code) => {
    setLang(code)
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#04091A]/75 px-4 pb-4 backdrop-blur-sm md:items-center md:pb-0"
      style={{ height: 'var(--visual-height, 100dvh)' }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="lang-title"
        onClick={(e) => e.stopPropagation()}
        className="anim-fadeup glass w-full max-w-md overflow-y-auto rounded-3xl"
        style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 2rem)' }}
      >
        <div className="panel-head sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3.5 backdrop-blur-xl">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <Languages size={15} />
            </span>
            <div>
              <h2 id="lang-title" className="neon-title font-display text-lg leading-tight">
                {t('lang.title')}
              </h2>
              <p className="text-[10px] uppercase tracking-[0.2em] text-cyan-50/35">
                {languages.length} · AquaFocus
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-cyan-50/60 transition hover:text-white active:scale-95"
          >
            <X size={16} />
          </button>
        </div>

        <div className="px-3 pb-4 pt-3">
          <p className="px-1 pb-2.5 text-[11px] leading-relaxed text-cyan-50/40">
            {t('lang.subtitle')}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {languages.map((l) => {
              const active = l.code === lang
              return (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => pick(l.code)}
                  aria-pressed={active}
                  className={[
                    'flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-left transition active:scale-[0.98]',
                    active
                      ? 'is-glow-cyan border-primary/50 bg-primary/[0.14]'
                      : 'border-white/[0.08] bg-white/[0.03] hover:border-primary/30 hover:bg-white/[0.07]',
                  ].join(' ')}
                >
                  <span
                    className={[
                      'tabnum flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold',
                      active ? 'bg-primary/25 text-primary' : 'bg-white/[0.07] text-cyan-50/50',
                    ].join(' ')}
                  >
                    {l.flag}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      className={[
                        'block truncate text-[13px] font-medium leading-tight',
                        active ? 'text-white' : 'text-cyan-50/80',
                      ].join(' ')}
                    >
                      {l.native}
                    </span>
                    <span className="block truncate text-[10px] uppercase tracking-wider text-cyan-50/35">
                      {l.label}
                    </span>
                  </span>
                  {active && <Check size={14} strokeWidth={3} className="shrink-0 text-primary" />}
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
