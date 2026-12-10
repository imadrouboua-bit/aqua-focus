import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Droplets, Fish, Sparkles, Waves, X, CalendarDays, Compass } from 'lucide-react'
import MarineArt from '../components/MarineArt'
import { useAqua } from '../hooks/useAqua'
import { useI18n } from '../hooks/useI18n'

const CORAL_IMG =
  'https://api.whacka.app/storage/v1/object/public/app-images/33b92abe-a738-4d02-b6be-5062a4b83d26/images/coral_reef.png'

// one hue per coral slot so the bed looks varied
const CORAL_HUES = [0, 32, -34, 62, -76, 14, 96, -50]

// where the residents drift. percentages of the basin box, so the layout
// holds at any screen size
const SLOTS = [
  { left: 16, top: 26, size: 21, anim: 'reef-swim', dur: 12 },
  { left: 70, top: 16, size: 15, anim: 'reef-float', dur: 8 },
  { left: 44, top: 40, size: 24, anim: 'reef-float', dur: 9.5 },
  { left: 84, top: 48, size: 16, anim: 'reef-swim', dur: 13 },
  { left: 24, top: 58, size: 16, anim: 'reef-float', dur: 7.5 },
  { left: 56, top: 22, size: 13, anim: 'reef-float', dur: 10.5 },
  { left: 8, top: 40, size: 14, anim: 'reef-swim', dur: 14 },
  { left: 88, top: 26, size: 12, anim: 'reef-float', dur: 9 },
  { left: 36, top: 68, size: 18, anim: 'reef-float', dur: 8.5 },
  { left: 66, top: 62, size: 15, anim: 'reef-swim', dur: 11.5 },
  { left: 30, top: 14, size: 14, anim: 'reef-float', dur: 13.5 },
  { left: 78, top: 70, size: 17, anim: 'reef-float', dur: 10 },
  { left: 52, top: 54, size: 12, anim: 'reef-swim', dur: 15 },
  { left: 12, top: 74, size: 15, anim: 'reef-float', dur: 9.2 },
]

// soft rising bubbles — decorative only
const BUBBLES = [
  { left: 12, size: 7, dur: 15, delay: 0 },
  { left: 27, size: 4, dur: 19, delay: 3 },
  { left: 41, size: 9, dur: 17, delay: 7 },
  { left: 58, size: 5, dur: 21, delay: 2 },
  { left: 73, size: 6, dur: 16, delay: 9 },
  { left: 88, size: 4, dur: 22, delay: 5 },
]

// vitality stages — the basin brightens and fills as the score climbs
const GROWTH_TIERS = [0, 150, 400, 800, 1500]

// drifting plankton, revealed progressively as the reef thrives
const PLANKTON = Array.from({ length: 46 }, (_, i) => ({
  left: (i * 37 + 11) % 100,
  top: ((i * 53 + 17) % 84) + 5,
  size: 1.6 + ((i * 7) % 5) * 0.7,
  dur: 6 + ((i * 13) % 9),
  delay: (i % 11) * 0.7,
  gold: i % 6 === 0,
}))

function useDateLabel() {
  const { lang } = useI18n()
  return (iso) => {
    if (!iso) return null
    try {
      return new Date(iso).toLocaleDateString(lang, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    } catch {
      return null
    }
  }
}

function Creature({ sp, slot, index, onPick, glow = 0.5 }) {
  const alpha = Math.round(0x30 + glow * 0x52).toString(16).padStart(2, '0')
  const size = slot.size * (0.92 + glow * 0.16)
  return (
    <div
      className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
      style={{ left: `${slot.left}%`, top: `${slot.top}%`, width: `${size}%` }}
    >
      <button
        type="button"
        onClick={() => onPick(sp)}
        aria-label={sp.name}
        className="reef-creature group relative block w-full"
      >
        <span
          className={`${slot.anim} block`}
          style={{ animationDuration: `${slot.dur}s`, animationDelay: `${index * 0.7}s` }}
        >
          <span className="relative block">
            <span
              className="reef-halo pointer-events-none absolute rounded-full transition-opacity duration-300"
              style={{
                inset: `${-8 - glow * 12}%`,
                background: `radial-gradient(circle at 50% 55%, ${sp.accent}${alpha}, transparent 68%)`,
                filter: `blur(${5 + glow * 9}px)`,
              }}
            />
            <span
              className="relative block h-full w-full"
              style={{
                filter: `drop-shadow(0 0 ${7 + glow * 16}px ${sp.accent}80) drop-shadow(0 6px 18px rgba(0,0,0,0.55))`,
              }}
            >
              <MarineArt
                kind={sp.kind}
                id={`reef-${sp.id}`}
                accent={sp.accent}
                accent2={sp.accent2}
                className="h-full w-full"
              />
            </span>
          </span>
        </span>
      </button>
    </div>
  )
}

/**
 * Terrrain silhouettes for the personal basin — only the grounds the user has
 * actually opened with focus minutes are drawn.
 */
function TerrainLayer({ biomes }) {
  const has = (id) => biomes.some((b) => b.id === id)
  return (
    <div className="pointer-events-none absolute inset-0 z-[4] overflow-hidden">
      {has('crystalShelf') && (
        <svg
          viewBox="0 0 400 120"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-[15%] h-[30%] w-full opacity-80"
          aria-hidden="true"
        >
          <polygon points="38,120 64,40 90,120" fill="rgba(159,232,255,0.16)" stroke="rgba(159,232,255,0.45)" strokeWidth="1.2" />
          <polygon points="96,120 116,68 140,120" fill="rgba(199,179,255,0.14)" stroke="rgba(199,179,255,0.4)" strokeWidth="1.2" />
          <polygon points="262,120 290,30 318,120" fill="rgba(159,232,255,0.15)" stroke="rgba(159,232,255,0.4)" strokeWidth="1.2" />
          <polygon points="316,120 334,74 354,120" fill="rgba(199,179,255,0.12)" stroke="rgba(199,179,255,0.35)" strokeWidth="1.2" />
        </svg>
      )}

      {has('wreckReef') && (
        <svg
          viewBox="0 0 400 150"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-[13%] h-[24%] w-full opacity-90"
          aria-hidden="true"
        >
          <path
            d="M212 148 q4 -44 42 -56 q64 -18 116 4 q22 9 20 28 q-2 18 -26 22 q-72 16 -152 2 z"
            fill="rgba(8,22,40,0.9)"
            stroke="rgba(255,209,102,0.26)"
            strokeWidth="1.5"
          />
          <path d="M300 92 l0 -46 l36 0 z" fill="rgba(8,22,40,0.9)" stroke="rgba(255,209,102,0.2)" strokeWidth="1.4" />
          <circle cx="252" cy="118" r="3" fill="rgba(255,209,102,0.3)" />
          <circle cx="322" cy="124" r="2.4" fill="rgba(255,209,102,0.25)" />
        </svg>
      )}

      {has('trench') && (
        <div className="absolute inset-0">
          {[
            { l: 18, t: 22, s: 3, d: 5.5 },
            { l: 34, t: 52, s: 2, d: 7 },
            { l: 62, t: 30, s: 2.5, d: 6 },
            { l: 76, t: 64, s: 3.5, d: 8 },
            { l: 88, t: 38, s: 2, d: 6.5 },
            { l: 48, t: 72, s: 2.5, d: 9 },
            { l: 8, t: 60, s: 2, d: 7.5 },
          ].map((dot, i) => (
            <span
              key={`dot${i}`}
              className="anim-breathe absolute rounded-full"
              style={{
                left: `${dot.l}%`,
                top: `${dot.t}%`,
                width: `${dot.s * 2}px`,
                height: `${dot.s * 2}px`,
                background: i % 2 ? '#B892FF' : '#7CF5D2',
                boxShadow: `0 0 10px 2px ${i % 2 ? 'rgba(184,146,255,0.55)' : 'rgba(124,245,210,0.5)'}`,
                animationDuration: `${dot.d}s`,
                animationDelay: `${i * 0.6}s`,
              }}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function CoralBed({ corals, onPick, glow = 0.5 }) {
  if (!corals.length) return null
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[9] flex h-[38%] items-end justify-around px-1 sm:px-3">
      {corals.map((coral, i) => {
        const hue = CORAL_HUES[coral.slot % CORAL_HUES.length]
        const height = 62 + ((coral.slot * 13) % 34)
        return (
          <button
            key={coral.id}
            type="button"
            onClick={() => onPick(coral)}
            aria-label={coral.name}
            className="reef-creature pointer-events-auto relative flex-1 origin-bottom"
            style={{ maxWidth: `${Math.max(11, 74 / corals.length)}%` }}
          >
            <span
              className="reef-sway block"
              style={{
                animationDuration: `${6 + (coral.slot % 4)}s`,
                animationDelay: `${i * 0.5}s`,
                height: `${height}%`,
              }}
            >
              <img
                src={CORAL_IMG}
                alt=""
                loading="lazy"
                className="h-full w-full object-contain object-bottom"
                style={{
                  filter: `hue-rotate(${hue}deg) saturate(${1.15 + glow * 0.2}) brightness(${1.02 + glow * 0.1}) drop-shadow(0 0 ${10 + glow * 20}px rgb(var(--color-primary)/${0.28 + glow * 0.32}))`,
                }}
              />
            </span>
          </button>
        )
      })}
    </div>
  )
}

export default function MyReef() {
  const aqua = useAqua()
  const { t } = useI18n()
  const dateLabel = useDateLabel()
  const [picked, setPicked] = useState(null)

  const residents = aqua.reefSpecies
  const corals = aqua.reefCorals
  const empty = residents.length + corals.length === 0
  const openTerrains = aqua.biomes.filter((b) => b.unlocked)
  const deepest = openTerrains.length ? openTerrains[openTerrains.length - 1] : null
  const nextTerrain = aqua.biomes.find((b) => !b.unlocked) || null

  // ---- growth: pearls + finished dives thicken the water and brighten it ----
  const vitalityScore =
    aqua.focusMinutes + Math.round((aqua.pearls || 0) * 0.6) + (aqua.sessionCount || 0) * 8
  const tierIndex = GROWTH_TIERS.reduce((acc, th, i) => (vitalityScore >= th ? i : acc), 0)
  const nextTier = GROWTH_TIERS[tierIndex + 1] == null ? null : GROWTH_TIERS[tierIndex + 1]
  const growth = {
    score: vitalityScore,
    tierIndex,
    next: nextTier,
    pct:
      nextTier == null
        ? 1
        : Math.min(1, (vitalityScore - GROWTH_TIERS[tierIndex]) / (nextTier - GROWTH_TIERS[tierIndex])),
    glow: Math.min(1, 0.3 + 0.7 * (vitalityScore / GROWTH_TIERS[GROWTH_TIERS.length - 1])),
  }
  const planktonShown = Math.round(8 + growth.glow * 36)
  const bubbleShown = Math.round(4 + growth.glow * BUBBLES.length)

  useEffect(() => {
    if (!picked) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') setPicked(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [picked])

  const pickedDate = picked ? dateLabel(picked.unlockedAt) : null

  return (
    <div data-scroll-root className="h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-6xl px-4 pb-[calc(6.2rem+env(safe-area-inset-bottom,0px))] pt-5 md:px-8 md:pb-10 md:pt-8">
        <header className="anim-fadeup flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 className="neon-title font-display text-2xl font-light tracking-tight md:text-3xl">
              {t('reef.titleA')} <span className="glow-mint italic">{t('reef.titleB')}</span>
            </h1>
            <p className="mt-1 max-w-xl text-[12px] text-cyan-50/45">{t('reef.subtitle')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="glass is-glow-cyan flex items-center gap-1.5 rounded-full px-3 py-2">
              <Fish size={13} className="text-primary" />
              <span className="tabnum glow-mint text-[12px] font-semibold">
                {t('reef.counter', { a: residents.length, b: aqua.speciesTotal })}
              </span>
            </div>
            <div className="glass flex items-center gap-1.5 rounded-full px-3 py-2 text-[11px] text-cyan-50/70">
              <Waves size={12} className="text-primary/80" />
              <span className="tabnum">{t('reef.coralsCount', { n: corals.length })}</span>
            </div>
            {deepest && (
              <div className="glass is-glow-cyan flex items-center gap-1.5 rounded-full px-3 py-2 text-[11px] text-cyan-50/75">
                <Compass size={12} style={{ color: deepest.accent }} />
                <span className="max-w-[9rem] truncate">{deepest.name}</span>
              </div>
            )}
            <div className="glass flex items-center gap-1.5 rounded-full px-3 py-2 text-[11px]">
              <Droplets size={12} className="text-[#FFD166]" />
              <span className="tabnum glow-gold font-semibold">{aqua.pearls}</span>
            </div>
          </div>
        </header>

        {/* ---------- the basin ---------- */}
        <section
          aria-label={t('reef.basinAlt')}
          className="anim-fadeup card-glow relative mt-4 overflow-hidden rounded-[2rem] border border-primary/20"
          style={{ animationDelay: '70ms' }}
        >
          <div className="relative aspect-[4/5] w-full sm:aspect-[16/11] lg:aspect-[16/9]">
            {/* water column */}
            <div className="reef-water absolute inset-0" />
            {/* surface glow */}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-1/3 bg-[radial-gradient(120%_100%_at_50%_-20%,rgba(124,245,210,0.28),transparent_70%)]" />
            {/* caustic light shafts */}
            <div
              className="pointer-events-none absolute inset-0 overflow-hidden"
              style={{ opacity: 0.5 + growth.glow * 0.5 }}
            >
              <div
                className="reef-caustic absolute -top-1/4 h-[150%] w-1/3 bg-[linear-gradient(180deg,rgba(160,240,255,0.22),transparent_78%)] blur-md"
                style={{ left: '8%' }}
              />
              <div
                className="reef-caustic absolute -top-1/4 h-[150%] w-1/4 bg-[linear-gradient(180deg,rgba(124,245,210,0.18),transparent_74%)] blur-md"
                style={{ left: '46%', animationDelay: '2.5s', animationDuration: '16s' }}
              />
              <div
                className="reef-caustic absolute -top-1/4 h-[150%] w-1/5 bg-[linear-gradient(180deg,rgba(255,166,201,0.14),transparent_70%)] blur-md"
                style={{ left: '74%', animationDelay: '5s', animationDuration: '19s' }}
              />
            </div>
            {/* bubbles */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              {BUBBLES.slice(0, bubbleShown).map((b, i) => (
                <span
                  key={`b${i}`}
                  className="anim-rise absolute bottom-0 rounded-full border border-white/40 bg-white/15"
                  style={{
                    left: `${b.left}%`,
                    width: `${b.size}px`,
                    height: `${b.size}px`,
                    animationDuration: `${b.dur}s`,
                    animationDelay: `${b.delay}s`,
                  }}
                />
              ))}
            </div>

            {/* ground the user has opened */}
            <TerrainLayer biomes={openTerrains} />

            {/* plankton — thickens as the reef thrives */}
            <div className="pointer-events-none absolute inset-0 z-[5] overflow-hidden">
              {PLANKTON.slice(0, planktonShown).map((p, i) => (
                <span
                  key={`pk${i}`}
                  className="anim-breathe absolute rounded-full"
                  style={{
                    left: `${p.left}%`,
                    top: `${p.top}%`,
                    width: `${p.size}px`,
                    height: `${p.size}px`,
                    background: p.gold ? '#FFD166' : '#7CF5D2',
                    boxShadow: `0 0 ${4 + growth.glow * 8}px ${1 + growth.glow * 2}px ${
                      p.gold ? 'rgba(255,209,102,0.5)' : 'rgba(124,245,210,0.45)'
                    }`,
                    opacity: 0.35 + growth.glow * 0.55,
                    animationDuration: `${p.dur}s`,
                    animationDelay: `${p.delay}s`,
                  }}
                />
              ))}
            </div>

            {/* living bed glow */}
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 z-[6] h-[32%]"
              style={{
                background: `radial-gradient(120% 100% at 50% 130%, rgba(124,245,210,${
                  0.1 + growth.glow * 0.24
                }), transparent 70%)`,
              }}
            />

            {/* residents */}
            {residents.map((sp, i) => (
              <Creature
                key={sp.id}
                sp={sp}
                slot={SLOTS[i % SLOTS.length]}
                index={i}
                onPick={setPicked}
                glow={growth.glow}
              />
            ))}

            {/* seabed */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[26%] bg-[linear-gradient(180deg,transparent,rgba(6,20,38,0.75))]" />
            <CoralBed corals={corals} onPick={setPicked} glow={growth.glow} />

            {/* empty water */}
            {empty && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 px-6 text-center">
                <div className="reef-pulse flex h-16 w-16 items-center justify-center rounded-full border border-primary/30 bg-primary/10">
                  <Fish size={26} className="text-primary/80" />
                </div>
                <p className="neon-title font-display text-lg">{t('reef.emptyTitle')}</p>
                <p className="max-w-xs text-[12px] leading-relaxed text-cyan-50/50">
                  {t('reef.emptyBody')}
                </p>
                <Link
                  to="/"
                  className="btn-neon mt-1 rounded-2xl bg-gradient-to-r from-primary to-secondary px-4 py-2.5 text-[12px] font-semibold text-[#04121F] transition hover:brightness-110 active:scale-[0.98]"
                >
                  {t('reef.emptyCta')}
                </Link>
              </div>
            )}

            {/* caption */}
            {!empty && (
              <div className="pointer-events-none absolute inset-x-0 bottom-2 z-20 flex justify-center">
                <span className="glass rounded-full px-3 py-1 text-[10px] uppercase tracking-[0.18em] text-cyan-50/50">
                  {t('reef.tapHint')}
                </span>
              </div>
            )}
          </div>
        </section>

        {!empty && (
          <section
            aria-label={t('reef.vitality')}
            className="anim-fadeup glass card-glow is-glow-cyan mt-3 rounded-2xl px-4 py-3.5"
            style={{ animationDelay: '90ms' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <div className="flex min-w-0 items-center gap-2">
                <Sparkles size={13} className="shrink-0 text-primary" />
                <span className="text-[10px] uppercase tracking-[0.18em] text-cyan-50/50">
                  {t('reef.vitality')}
                </span>
                <span className="glow-mint truncate text-[12px] font-semibold">
                  {t(`reef.tier${growth.tierIndex}`)}
                </span>
              </div>
              <span className="text-[11px] text-cyan-50/45">
                {growth.next == null
                  ? t('reef.vitalityMax')
                  : t('reef.vitalityNext', {
                      n: growth.next - growth.score,
                      tier: t(`reef.tier${growth.tierIndex + 1}`),
                    })}
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-primary via-[#7CF5D2] to-[#FFD166] transition-[width] duration-700"
                style={{
                  width: `${Math.round(growth.pct * 100)}%`,
                  boxShadow: '0 0 12px rgba(124,245,210,0.55)',
                }}
              />
            </div>
            <p className="mt-2 text-[11px] leading-snug text-cyan-50/40">{t('reef.vitalitySub')}</p>
          </section>
        )}

        {nextTerrain && !empty && (
          <p className="anim-fadeup mt-2 flex items-center gap-1.5 text-[11px] text-cyan-50/40" style={{ animationDelay: '100ms' }}>
            <Compass size={11} className="shrink-0 text-primary/60" />
            {t('reef.terrainNext', { name: nextTerrain.name, n: nextTerrain.minutesLeft })}
          </p>
        )}

        {/* ---------- what is in the water ---------- */}
        {!empty && (
          <div className="anim-fadeup mt-3 grid grid-cols-2 gap-3 md:grid-cols-4" style={{ animationDelay: '120ms' }}>
            <div className="glass card-glow rounded-2xl px-4 py-3">
              <p className="text-[10px] uppercase tracking-[0.18em] text-cyan-50/40">
                {t('reef.residentsCount', { n: residents.length })}
              </p>
              <p className="tabnum glow-mint mt-1 font-display text-xl leading-none">
                {residents.length}
                <span className="text-xs text-cyan-50/35"> / {aqua.speciesTotal}</span>
              </p>
            </div>
            <div className="glass card-glow rounded-2xl px-4 py-3">
              <p className="text-[10px] uppercase tracking-[0.18em] text-cyan-50/40">
                {t('reef.coralsCount', { n: corals.length })}
              </p>
              <p className="tabnum glow-cyan mt-1 font-display text-xl leading-none">
                {corals.length}
                <span className="text-xs text-cyan-50/35"> / {aqua.coralTotal}</span>
              </p>
            </div>
            <div className="glass card-glow rounded-2xl px-4 py-3">
              <p className="flex items-center gap-1 text-[10px] uppercase tracking-[0.18em] text-cyan-50/40">
                <Compass size={10} className="text-primary/70" />
                {t('stats.totalFocus')}
              </p>
              <p className="tabnum glow-cyan mt-1 font-display text-xl leading-none">
                {Math.floor(aqua.focusMinutes / 60)}
                <span className="text-xs font-light text-cyan-50/35">
                  h {aqua.focusMinutes % 60}m
                </span>
              </p>
            </div>
            <div className="glass card-glow rounded-2xl px-4 py-3">
              <p className="text-[10px] uppercase tracking-[0.18em] text-cyan-50/40">
                {t('stats.pearls')}
              </p>
              <p className="tabnum glow-gold mt-1 font-display text-xl leading-none">
                {aqua.pearls}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* ---------- creature card ---------- */}
      {picked && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-[#04091A]/72 px-4 pb-4 backdrop-blur-sm md:items-center md:pb-0"
          style={{ height: 'var(--visual-height, 100dvh)' }}
          onClick={() => setPicked(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="creature-title"
            onClick={(e) => e.stopPropagation()}
            className="anim-fadeup glass is-glow-cyan w-full max-w-sm overflow-y-auto rounded-3xl p-5"
            style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 2rem)' }}
          >
            <div className="flex items-start justify-between gap-2">
              <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] text-primary/70">
                <Sparkles size={11} />
                {picked.type === 'coral' ? t('sanctuary.restored') : t('nav.myReef')}
              </p>
              <button
                onClick={() => setPicked(null)}
                aria-label={t('common.close')}
                className="-mr-1 -mt-1 shrink-0 rounded-full p-1.5 text-cyan-50/45 transition hover:bg-white/10 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-2 flex items-center gap-4">
              <div
                className="reef-pulse flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-white/10 p-1.5"
                style={{
                  background:
                    picked.type === 'coral'
                      ? 'radial-gradient(circle at 50% 70%, rgb(var(--color-primary)/0.28), transparent 70%)'
                      : `radial-gradient(circle at 50% 60%, ${picked.accent}44, transparent 70%)`,
                }}
              >
                {picked.type === 'coral' ? (
                  <img
                    src={CORAL_IMG}
                    alt=""
                    className="h-full w-full object-contain"
                    style={{
                      filter: `hue-rotate(${CORAL_HUES[picked.slot % CORAL_HUES.length]}deg) saturate(1.2) brightness(1.05) drop-shadow(0 0 12px rgb(var(--color-primary)/0.45))`,
                    }}
                  />
                ) : (
                  <MarineArt
                    kind={picked.kind}
                    id={`card-${picked.id}`}
                    accent={picked.accent}
                    accent2={picked.accent2}
                    className="h-full w-full"
                  />
                )}
              </div>
              <div className="min-w-0">
                <h2
                  id="creature-title"
                  className="neon-title font-display text-xl leading-tight"
                >
                  {picked.name}
                </h2>
                <p className="mt-0.5 text-[12px] italic leading-snug text-cyan-50/55">
                  {picked.type === 'coral' ? t('reef.coralNote') : picked.note}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-1.5 rounded-2xl border border-white/10 bg-white/[0.04] p-3">
              <div className="flex items-center justify-between gap-2 text-[12px]">
                <span className="flex items-center gap-1.5 text-cyan-50/55">
                  <CalendarDays size={12} className="text-primary/70" />
                  {t('common.day')}
                </span>
                <span className="tabnum shrink-0 text-cyan-50/85">
                  {pickedDate
                    ? t('reef.unlockedOn', { date: pickedDate })
                    : t('reef.joined')}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-[12px]">
                <span className="flex items-center gap-1.5 text-cyan-50/55">
                  <Droplets size={12} className="text-[#FFD166]" />
                  {picked.type === 'coral' ? t('sanctuary.coralReefs') : t('sanctuary.marineLife')}
                </span>
                <span className="shrink-0 text-[11px] text-cyan-50/70">
                  {picked.type === 'coral'
                    ? t('sanctuary.percentRestored', { n: 100 })
                    : picked.via === 'pearls'
                    ? t('reef.viaPearls', { n: picked.cost })
                    : t('reef.viaTime', { n: picked.requireMinutes })}
                </span>
              </div>
            </div>

            <button
              onClick={() => setPicked(null)}
              className="btn-neon mt-4 w-full rounded-2xl bg-gradient-to-r from-primary to-secondary px-4 py-3 text-[13px] font-semibold text-[#04121F] transition hover:brightness-110 active:scale-[0.985]"
            >
              {t('common.close')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
