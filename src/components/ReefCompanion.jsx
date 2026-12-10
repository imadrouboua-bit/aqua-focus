import React, { useEffect, useMemo, useState } from 'react'
import { Droplets, Sparkles, Heart, CheckCircle2 } from 'lucide-react'
import { useAqua } from '../hooks/useAqua'
import { useI18n } from '../hooks/useI18n'

/**
 * Leo — a small bioluminescent dolphin cub that lives beside the timer.
 * The halo widens and brightens with the companion's glow level.
 */
function LeoArt({ glow = 0, mood = 'idle', crown = false, className = '' }) {
  const halo = 0.3 + glow * 0.55
  const animated = mood === 'focusing' ? 'pet-focus' : 'pet-idle'

  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      aria-hidden="true"
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <radialGradient id="leo-halo">
          <stop offset="0%" stopColor="#B6FBFF" stopOpacity="0.9" />
          <stop offset="48%" stopColor="#48CAE4" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#48CAE4" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="leo-body" x1="0.15" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#F2FFFF" />
          <stop offset="45%" stopColor="#9DEEF8" />
          <stop offset="100%" stopColor="#48CAE4" />
        </linearGradient>
        <linearGradient id="leo-crown-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFF6D2" />
          <stop offset="55%" stopColor="#FFD166" />
          <stop offset="100%" stopColor="#E8A93A" />
        </linearGradient>
      </defs>
      <circle
        className="pet-halo"
        cx="52"
        cy="54"
        r="45"
        fill="url(#leo-halo)"
        style={{ opacity: halo }}
      />

      <g className={animated} style={{ transformOrigin: '52px 54px' }}>
        {/* tail */}
        <path d="M26 48 q-14 -7 -19 -20 q12 1 21 13 z" fill="#7CF5D2" opacity="0.92" />
        {/* body */}
        <path
          d="M21 58 q7 -21 32 -25 q28 -4 34 15 q4 13 -10 19 q-23 9 -44 3 q-12 -4 -12 -12 z"
          fill="url(#leo-body)"
        />
        {/* dorsal fin */}
        <path d="M45 34 q4 -14 16 -18 q-1 13 -8 19 z" fill="#FFD166" opacity="0.92" />
        {/* belly */}
        <ellipse cx="55" cy="64" rx="22" ry="8" fill="rgba(255,255,255,0.28)" />
        {/* flipper */}
        <path d="M50 68 q10 9 19 3" fill="#7CF5D2" opacity="0.75" />
        {/* eye */}
        <circle cx="73" cy="49" r="5.2" fill="#0B132B" />
        <circle cx="74.8" cy="47.2" r="1.8" fill="#FFFFFF" />
        {/* smile */}
        <path
          d="M64 59 q9 4 15 -1"
          stroke="rgba(255,255,255,0.72)"
          strokeWidth="2.6"
          fill="none"
          strokeLinecap="round"
        />
        {/* bioluminescent freckles — brighter with each glow level */}
        <circle cx="44" cy="46" r="2.6" fill="#FFE9A8" opacity={0.25 + glow * 0.5} />
        <circle cx="36" cy="54" r="2" fill="#FFE9A8" opacity={0.2 + glow * 0.45} />
        <circle cx="52" cy="40" r="1.8" fill="#DFFFF9" opacity={0.2 + glow * 0.45} />
      </g>

      {/* the lifetime tier's crown — gold, softly floating */}
      {crown && (
        <g
          className="pet-crown"
          style={{ animation: 'petBob 3.6s ease-in-out infinite', transformOrigin: '74px 26px' }}
        >
          <path
            d="M60 30 l3 -8 l6 5 l5 -9 l5 9 l6 -5 l3 8 z"
            fill="url(#leo-crown-gold)"
            stroke="#FFF2C0"
            strokeWidth="0.8"
            strokeLinejoin="round"
            style={{ filter: 'drop-shadow(0 0 6px rgba(255,209,102,0.85))' }}
          />
          <circle cx="74" cy="21" r="1.7" fill="#FFF6D2" />
          <circle cx="60.5" cy="24" r="1.2" fill="#FFF6D2" opacity="0.9" />
          <circle cx="88" cy="24" r="1.2" fill="#FFF6D2" opacity="0.9" />
        </g>
      )}

      {mood === 'celebrate' && (
        <g>
          {[
            { x: 24, y: 26, d: '0s' },
            { x: 78, y: 24, d: '0.35s' },
            { x: 88, y: 62, d: '0.7s' },
            { x: 16, y: 70, d: '1s' },
          ].map((p) => (
            <circle
              key={`${p.x}-${p.y}`}
              className="pet-burst"
              cx={p.x}
              cy={p.y}
              r="5"
              fill="#FFE6A8"
              style={{ animationDelay: p.d, transformOrigin: `${p.x}px ${p.y}px` }}
            />
          ))}
        </g>
      )}
    </svg>
  )
}

/**
 * The interactive companion card: dialogue, glow level, and the pearl care
 * mechanic. `mood` is 'idle' | 'focusing' | 'celebrate'.
 */
export default function ReefCompanion({ mood = 'idle' }) {
  const aqua = useAqua()
  const { t } = useI18n()
  const { pet } = aqua
  // the neon badge frame the user chose to wear, shown around Leo's profile
  const frame = aqua.equippedFrame
  const [lineIndex, setLineIndex] = useState(0)
  const [toast, setToast] = useState(null)

  const lines = useMemo(() => {
    if (mood === 'celebrate') return [t('pet.done1'), t('pet.done2')]
    if (mood === 'focusing') return [t('pet.start1'), t('pet.start2')]
    return [t('pet.line1'), t('pet.line2'), t('pet.line3'), t('pet.line4')]
  }, [mood, t])

  // a new mood (dive started, dive finished) starts its own line
  useEffect(() => {
    setLineIndex(0)
  }, [mood, t])

  useEffect(() => {
    if (!toast) return undefined
    const id = setTimeout(() => setToast(null), 4400)
    return () => clearTimeout(id)
  }, [toast])

  const line = lines[lineIndex % lines.length]

  const onFeed = () => {
    const res = aqua.feedPet()
    if (!res.ok) {
      setToast(
        res.reason === 'max'
          ? { kind: 'level', title: t('pet.maxed'), body: t('pet.levelBody', { n: pet.maxLevel }) }
          : {
              kind: 'warn',
              title: t('pet.feedNeed', { n: Math.max(0, pet.cost - aqua.pearls) }),
              body: t('pet.needBody'),
            }
      )
      return
    }
    setToast(
      res.leveledUp
        ? {
            kind: 'level',
            title: t('pet.levelTitle'),
            body: t('pet.levelBody', { n: res.level }),
          }
        : {
            kind: 'fed',
            title: t('pet.fedTitle'),
            body: t('pet.fedBody', { n: res.cost }),
          }
    )
  }

  const pips = Array.from({ length: pet.feedsPerLevel })

  return (
    <section className="anim-fadeup relative mx-auto mt-5 w-full max-w-md">
      <div className="pet-card glass flex items-center gap-3 rounded-3xl p-3">
        <button
          type="button"
          onClick={() => setLineIndex((i) => i + 1)}
          aria-label={t('pet.tapHint')}
          title={t('pet.tapHint')}
          className={[
            'relative flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-full transition active:scale-95',
            // the neon frame the user chose to wear glows around Leo's profile
            frame ? `ach-frame ach-frame-${frame}` : '',
          ].join(' ')}
        >
          <span
            className="pointer-events-none absolute inset-0 rounded-full"
            style={{
              background:
                'radial-gradient(circle at 50% 55%, rgb(var(--color-primary)/0.34), rgb(var(--color-primary)/0) 70%)',
              opacity: 0.45 + pet.glow * 0.5,
            }}
          />
          <LeoArt glow={pet.glow} mood={mood} crown={pet.crown} className="relative h-full w-full" />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] text-cyan-50/40">
              <Heart size={10} className="shrink-0 text-secondary/80" />
              {pet.name}
              {pet.crown && (
                <span className="badge-glow-gold shrink-0 rounded-full bg-[#FFD166]/20 px-1.5 py-[1px] text-[8px] font-semibold tracking-[0.1em] text-[var(--tone-ink-gold)]">
                  {t('premium.vip')}
                </span>
              )}
            </p>
            <span
              className={[
                'shrink-0 text-[10px] font-semibold',
                pet.maxed ? 'glow-gold' : 'glow-cyan',
              ].join(' ')}
            >
              {pet.maxed ? t('pet.maxed') : t('pet.glow', { n: pet.level })}
            </span>
          </div>

          <p className="mt-1 min-h-[34px] text-[11.5px] leading-snug text-cyan-50/70">{line}</p>

          <div className="mt-1.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1" aria-hidden="true">
              {pips.map((_, i) => (
                <span
                  key={i}
                  className={[
                    'h-1.5 w-4 rounded-full transition-all duration-500',
                    i < (pet.maxed ? pet.feedsPerLevel : pet.fed)
                      ? 'bg-gradient-to-r from-[#FFD166] to-[#7CF5D2] shadow-[0_0_8px_rgba(255,209,102,0.7)]'
                      : 'bg-white/10',
                  ].join(' ')}
                />
              ))}
            </div>

            {pet.maxed ? (
              <span className="flex items-center gap-1.5 rounded-full border border-[#FFD166]/30 bg-[#FFD166]/10 px-2.5 py-1.5 text-[10.5px] font-semibold text-[#FFE6A8]">
                <CheckCircle2 size={11} className="shrink-0" />
                {t('pet.maxed')}
              </span>
            ) : (
              <button
                type="button"
                onClick={onFeed}
                aria-disabled={!pet.affordable || undefined}
                className={[
                  'flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[10.5px] font-semibold transition active:scale-[0.97]',
                  pet.affordable
                    ? 'btn-neon bg-gradient-to-r from-[#FFD166] via-[#AFFFE6] to-primary text-[#04121F] hover:brightness-110'
                    : 'border border-white/10 bg-white/[0.04] text-cyan-50/35 hover:text-cyan-50/55',
                ].join(' ')}
              >
                <Droplets size={11} className="shrink-0" />
                {t('pet.feed', { n: pet.cost })}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.4rem+env(safe-area-inset-bottom,0px))] z-40 flex justify-center px-4 md:bottom-8">
        {toast && (
          <div className="anim-fadeup glass flex max-w-sm items-center gap-3 rounded-2xl px-4 py-3 shadow-xl">
            <div
              className={[
                'flex h-9 w-9 shrink-0 items-center justify-center rounded-full',
                toast.kind === 'warn' ? 'bg-secondary/20' : 'bg-[#FFD166]/20',
              ].join(' ')}
            >
              {toast.kind === 'warn' ? (
                <Droplets size={16} className="text-secondary" />
              ) : (
                <Sparkles size={16} className="text-[#FFE6A8]" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-white">{toast.title}</p>
              <p className="text-[11px] leading-snug text-cyan-50/55">{toast.body}</p>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
