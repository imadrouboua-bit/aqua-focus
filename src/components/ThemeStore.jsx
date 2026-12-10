import React, { useEffect, useState } from 'react'
import { X, Palette, Check, Lock, Droplets, Sparkles, ShieldAlert } from 'lucide-react'
import { useAqua } from '../hooks/useAqua'
import { useI18n } from '../hooks/useI18n'

// miniature ocean for each theme — pure CSS, no image weight
const ART = {
  cyan: {
    bg: 'linear-gradient(180deg,#0B132B 0%,#101A38 52%,#131C3A 100%)',
    glow: 'radial-gradient(85% 70% at 18% 0%,rgba(72,202,228,0.42),transparent 62%), radial-gradient(70% 55% at 92% 108%,rgba(255,112,166,0.32),transparent 64%)',
    ink: '#C8F6FF',
  },
  aurora: {
    bg: 'linear-gradient(180deg,#070A1C 0%,#0B1030 52%,#141043 100%)',
    glow: 'radial-gradient(85% 70% at 18% 0%,rgba(110,247,192,0.4),transparent 62%), radial-gradient(70% 55% at 92% 108%,rgba(167,139,255,0.36),transparent 64%)',
    ink: '#CFFFE8',
  },
  shipwreck: {
    bg: 'linear-gradient(180deg,#16100B 0%,#221812 52%,#2E2117 100%)',
    glow: 'radial-gradient(85% 70% at 18% 0%,rgba(232,183,90,0.4),transparent 62%), radial-gradient(70% 55% at 92% 108%,rgba(214,106,79,0.34),transparent 64%)',
    ink: '#FFE7BE',
  },
  abyssGold: {
    bg: 'linear-gradient(180deg,#05060A 0%,#0A0C12 52%,#10121A 100%)',
    glow: 'radial-gradient(85% 70% at 18% 0%,rgba(255,209,102,0.38),transparent 62%), radial-gradient(70% 55% at 92% 108%,rgba(255,154,60,0.3),transparent 64%)',
    ink: '#FFF0C4',
  },
}

export default function ThemeStore({ open, onClose }) {
  const aqua = useAqua()
  const { t } = useI18n()
  const applied = aqua.activeTheme.id
  const [preview, setPreview] = useState(null)
  const [msg, setMsg] = useState(null)

  // the whole app is repainted by this attribute, so trying a theme on is live
  useEffect(() => {
    const root = document.documentElement
    if (!open) {
      root.dataset.theme = applied
      return undefined
    }
    root.dataset.theme = preview || applied
    return undefined
  }, [open, preview, applied])

  useEffect(() => {
    if (!open) {
      setPreview(null)
      setMsg(null)
    }
  }, [open])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      if (preview && preview !== applied) setPreview(null)
      else onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, preview, applied, onClose])

  if (!open) return null

  const apply = (id) => {
    const res = aqua.setTheme(id)
    if (res.ok) {
      setPreview(null)
      setMsg({ kind: 'ok', text: t('theme.switched') })
    }
  }

  const buy = (theme) => {
    const res = aqua.unlockTheme(theme.id)
    if (res.ok) {
      setPreview(null)
      setMsg({
        kind: 'ok',
        // premium wears a theme without spending pearls, so there is no price
        text: res.premium
          ? t('theme.switched')
          : t('theme.unlockedBody', { n: res.spent, name: theme.name }),
      })
    } else if (res.reason === 'pearls') {
      setMsg({ kind: 'err', text: t('theme.needPearls', { n: theme.cost - aqua.pearls }) })
    }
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
        aria-labelledby="themes-title"
        onClick={(e) => e.stopPropagation()}
        className="anim-fadeup glass w-full max-w-lg overflow-y-auto rounded-3xl"
        style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 2rem)' }}
      >
        <div className="panel-head sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3.5 backdrop-blur-xl">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary">
              <Palette size={16} />
            </span>
            <div className="min-w-0">
              <h2 id="themes-title" className="neon-title font-display text-lg leading-tight">
                {t('theme.title')}
              </h2>
              <p className="truncate text-[10px] uppercase tracking-[0.2em] text-cyan-50/35">
                {t('theme.subtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('theme.close')}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-cyan-50/60 transition hover:text-white active:scale-95"
          >
            <X size={16} />
          </button>
        </div>

        <div className="px-4 pb-4 pt-3">
          <div className="mb-3 flex items-center justify-between gap-2 rounded-xl bg-white/[0.04] px-3 py-2">
            <span className="flex items-center gap-1.5 text-[11px] text-cyan-50/55">
              <Droplets size={13} className="text-primary" />
              {t('theme.balance', { n: aqua.pearls })}
            </span>
            <span className="flex items-center gap-1 text-[11px] text-cyan-50/45">
              <Sparkles size={12} className="glow-gold" />
              {t('theme.ownedCount', { n: aqua.themesOwned, total: aqua.themes.length })}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {aqua.themes.map((theme) => {
              const art = ART[theme.id] || ART.cyan
              const previewing = preview === theme.id
              return (
                <div
                  key={theme.id}
                  className="theme-card rounded-2xl border border-white/10 bg-white/[0.03] p-2.5"
                  data-active={theme.active ? 'true' : 'false'}
                  style={{ '--card-accent': theme.accentRgb }}
                >
                  <button
                    type="button"
                    onClick={() => setPreview(previewing ? null : theme.id)}
                    aria-label={theme.name}
                    className="block w-full overflow-hidden rounded-xl border border-white/10 transition active:scale-[0.98]"
                  >
                    <div className="theme-art relative h-24" style={{ background: art.bg }}>
                      <div className="absolute inset-0" style={{ background: art.glow }} />
                      {/* little timer ring + countdown */}
                      <div className="absolute inset-0 flex items-center justify-center gap-2.5">
                        <span
                          className="rounded-full border-2"
                          style={{
                            width: 34,
                            height: 34,
                            borderColor: theme.accent,
                            boxShadow: `0 0 16px -2px ${theme.accent}, inset 0 0 12px -4px ${theme.accent}`,
                          }}
                        />
                        <span
                          className="font-display text-[19px] font-light tabnum"
                          style={{ color: art.ink, textShadow: `0 0 14px ${theme.accent}` }}
                        >
                          25:00
                        </span>
                      </div>
                      {/* seabed light */}
                      <div
                        className="absolute inset-x-0 bottom-0 h-7"
                        style={{
                          background: `linear-gradient(0deg, ${theme.accent2}55, transparent)`,
                        }}
                      />
                      {theme.active && (
                        <span
                          className="theme-active-ring absolute right-1.5 top-1.5 flex items-center gap-1 rounded-full bg-black/45 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider"
                          style={{ color: art.ink }}
                        >
                          <Check size={9} /> {t('theme.active')}
                        </span>
                      )}
                      {previewing && !theme.active && (
                        <span className="absolute left-1.5 top-1.5 rounded-full bg-black/50 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-cyan-50/80">
                          {t('theme.previewLabel')}
                        </span>
                      )}
                    </div>
                  </button>

                  <div className="mt-2 px-0.5">
                    <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-white/90">
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ background: theme.accent, boxShadow: `0 0 8px ${theme.accent}` }}
                      />
                      <span className="truncate">{theme.name}</span>
                    </p>
                    <p className="mt-1 text-[10.5px] leading-relaxed text-cyan-50/45">
                      {theme.note}
                    </p>
                  </div>

                  <div className="mt-2.5 flex items-center gap-2">
                    {theme.active ? (
                      <span className="badge-glow-mint flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] px-2 py-1.5 text-[11px] font-semibold text-[var(--tone-ink-mint)]">
                        <Check size={12} /> {t('theme.active')}
                      </span>
                    ) : theme.owned ? (
                      <button
                        type="button"
                        onClick={() => apply(theme.id)}
                        className="is-glow-cyan flex-1 rounded-xl border border-primary/40 bg-primary/15 px-2 py-1.5 text-[11px] font-semibold text-primary transition hover:bg-primary/25 active:scale-[0.98]"
                      >
                        {t('theme.apply')}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => buy(theme)}
                        disabled={!theme.affordable}
                        className={[
                          'flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-2 py-1.5 text-[11px] font-semibold transition active:scale-[0.98]',
                          theme.affordable
                            ? 'badge-glow-gold border-white/20 bg-white/[0.07] text-[var(--tone-ink-gold)] hover:bg-white/[0.12]'
                            : 'border-white/10 bg-white/[0.04] text-cyan-50/35',
                        ].join(' ')}
                      >
                        {theme.affordable ? <Sparkles size={11} /> : <Lock size={11} />}
                        <span className="truncate">
                          {theme.affordable
                            ? t('theme.unlock', { n: theme.cost })
                            : t('theme.needPearls', { n: theme.cost - aqua.pearls })}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          <p className="mt-3 flex items-start gap-1.5 rounded-xl bg-white/[0.03] px-3 py-2 text-[10.5px] leading-relaxed text-cyan-50/40">
            <ShieldAlert size={12} className="mt-0.5 shrink-0" />
            {t('theme.lockedNote')}
          </p>
          <p className="mt-1.5 px-1 text-[10.5px] leading-relaxed text-cyan-50/35">
            {t('theme.previewHint')}
          </p>

          {msg && (
            <p
              className={[
                'mt-2.5 flex items-center gap-1.5 text-[11px]',
                msg.kind === 'ok' ? 'text-[var(--tone-ink-mint)]' : 'text-secondary',
              ].join(' ')}
            >
              {msg.kind === 'ok' ? (
                <Check size={12} className="shrink-0" />
              ) : (
                <ShieldAlert size={12} className="shrink-0" />
              )}
              {msg.text}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
