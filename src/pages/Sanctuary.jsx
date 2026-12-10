import React, { useEffect, useMemo, useState } from 'react'
import { Lock, Sparkles, Waves, Droplets, Check, X, Fish, Compass } from 'lucide-react'
import MarineArt from '../components/MarineArt'
import { useAqua, RESTORE_GOAL } from '../hooks/useAqua'
import { useI18n } from '../hooks/useI18n'

const CORAL_IMG =
  'https://api.whacka.app/storage/v1/object/public/app-images/33b92abe-a738-4d02-b6be-5062a4b83d26/images/coral_reef.png'

const HUES = [0, 32, -34, 62, -76, 14, 96, -50]
const SCALE = [1, 1.08, 0.94, 1.04, 0.9, 1.12, 0.98, 1.06]

// a soft bubble "bloop" for a fresh arrival — no asset, no credits
function playPop() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return
    const ctx = new Ctx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(380, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(920, ctx.currentTime + 0.18)
    gain.gain.setValueAtTime(0.0001, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.16, ctx.currentTime + 0.03)
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.45)
    osc.connect(gain).connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.46)
    setTimeout(() => {
      try {
        ctx.close()
      } catch {
        /* ignore */
      }
    }, 800)
  } catch {
    /* silent — the toast still confirms it */
  }
}

function StatusBadge({ unlocked, ownedLabel, lockedLabel }) {
  return (
    <span
      className={[
        'flex h-7 w-7 items-center justify-center rounded-full border backdrop-blur',
        unlocked
          ? 'badge-glow-gold border-primary/40 bg-primary/20 text-primary'
          : 'border-white/15 bg-[#0B132B]/60 text-cyan-50/50',
      ].join(' ')}
      title={unlocked ? ownedLabel : lockedLabel}
    >
      {unlocked ? <Check size={13} strokeWidth={3} /> : <Lock size={12} />}
    </span>
  )
}

function SpeciesCard({ sp, index, onUnlock }) {
  const { t } = useI18n()
  const locked = !sp.unlocked
  return (
    <article
      className={[
        'anim-fadeup group relative overflow-hidden rounded-3xl border transition duration-300',
        sp.unlocked
          ? 'shadow-[0_0_30px_-14px_rgb(var(--color-primary)/0.8)] border-primary/30 bg-gradient-to-b from-[#123050]/70 to-[#101B3C]/85 hover:border-primary/60'
          : 'border-white/[0.07] bg-white/[0.028] hover:border-white/15',
      ].join(' ')}
      style={{ animationDelay: `${index * 45}ms` }}
    >
      <div className="relative aspect-square overflow-hidden">
        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{
            background: sp.unlocked
              ? `radial-gradient(circle at 50% 72%, ${sp.accent}33, transparent 66%)`
              : 'radial-gradient(circle at 50% 72%, rgba(140,165,195,0.10), transparent 66%)',
          }}
        />
        <div
          className="absolute inset-0 transition-all duration-500 group-hover:scale-[1.04]"
          style={{
            filter: sp.unlocked
              ? 'none'
              : `grayscale(${0.85 - (sp.progress || 0) * 0.55}) brightness(${0.52 + (sp.progress || 0) * 0.3})`,
            opacity: sp.unlocked ? 1 : 0.8,
          }}
        >
          <MarineArt
            kind={sp.kind}
            id={sp.id}
            accent={sp.accent}
            accent2={sp.accent2}
            className="h-full w-full p-3"
          />
        </div>

        <div className="absolute right-2 top-2">
          <StatusBadge
            unlocked={sp.unlocked}
            ownedLabel={t('sanctuary.badgeOwned')}
            lockedLabel={t('sanctuary.badgeLocked')}
          />
        </div>

        {locked && sp.requireMinutes != null && sp.progress > 0 && (
          <div className="absolute inset-x-2.5 bottom-2.5">
            <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-primary/70"
                style={{ width: `${Math.max(4, Math.round(sp.progress * 100))}%` }}
              />
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-white/[0.06] px-3 pb-3 pt-2.5">
        <p
          className={[
            'truncate text-[12px] font-medium leading-tight',
            sp.unlocked ? 'text-white' : 'text-cyan-50/55',
          ].join(' ')}
        >
          {sp.name}
        </p>

        {sp.unlocked ? (
          <p className="mt-0.5 flex items-center gap-1 text-[10px] uppercase tracking-wider text-primary/70">
            <Sparkles size={9} className="shrink-0" />
            <span className="truncate">
              {sp.source === 'pearls'
                ? t('sanctuary.boughtWithPearls')
                : t('sanctuary.unlockedAt', { n: sp.requireMinutes })}
            </span>
          </p>
        ) : sp.cost != null ? (
          <div className="mt-1.5">
            <span className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-cyan-50/40">
              <Droplets size={9} className="shrink-0 text-primary/60" />
              {t('sanctuary.pearlsCost', { n: sp.cost })}
            </span>
            <button
              onClick={() => onUnlock(sp)}
              disabled={!sp.affordable}
              className={[
                'mt-1.5 w-full rounded-xl px-2 py-1.5 text-[11px] font-semibold transition active:scale-[0.97]',
                sp.affordable
                  ? 'bg-gradient-to-r from-primary to-[#7FE3F0] text-[#04121F] hover:brightness-110'
                  : 'cursor-not-allowed bg-white/[0.05] text-cyan-50/35',
              ].join(' ')}
            >
              {sp.affordable
                ? t('sanctuary.welcomeIn')
                : t('sanctuary.morePearls', { n: sp.shortBy })}
            </button>
          </div>
        ) : (
          <p className="mt-0.5 text-[10px] uppercase tracking-wider text-cyan-50/35">
            {t('sanctuary.minutesToGo', { n: sp.minutesLeft })}
          </p>
        )}
      </div>
    </article>
  )
}

export default function Sanctuary() {
  const aqua = useAqua()
  const { t } = useI18n()
  const [pending, setPending] = useState(null)
  const [toast, setToast] = useState(null)

  const toNextCoral = Math.max(1, Math.round(RESTORE_GOAL - (aqua.focusMinutes % RESTORE_GOAL)))
  const allSpecies = useMemo(() => aqua.species, [aqua.species])

  useEffect(() => {
    if (!toast) return undefined
    const id = setTimeout(() => setToast(null), 4200)
    return () => clearTimeout(id)
  }, [toast])

  useEffect(() => {
    if (!pending) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') setPending(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [pending])

  const confirmUnlock = () => {
    if (!pending) return
    const res = aqua.unlockWithPearls(pending.id)
    setPending(null)
    if (res.ok) {
      playPop()
      setToast({
        kind: 'success',
        title: t('sanctuary.movedIn', { name: t(`sp.${res.id}.name`) }),
        body: t('sanctuary.spent', { n: res.spent, m: aqua.pearls - res.spent }),
      })
    } else {
      setToast({
        kind: 'warn',
        title: t('sanctuary.notEnoughTitle'),
        body: t('sanctuary.notEnoughBody'),
      })
    }
  }

  return (
    <div data-scroll-root className="h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-6xl px-4 pb-[calc(6.2rem+env(safe-area-inset-bottom,0px))] pt-5 md:px-8 md:pb-10 md:pt-8">
        <header className="anim-fadeup flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 className="neon-title font-display text-2xl font-light tracking-tight md:text-3xl">
              {t('sanctuary.titleA')}{' '}
              <span className="glow-cyan italic">{t('sanctuary.titleB')}</span>
            </h1>
            <p className="mt-1 text-[12px] text-cyan-50/45">
              {t('sanctuary.subtitle', {
                a: aqua.speciesUnlocked,
                b: aqua.speciesTotal,
                r: aqua.restored,
              })}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="glass flex items-center gap-1.5 rounded-full px-3 py-2 text-[12px] text-cyan-50/80">
              <Droplets size={13} className="text-[#FFD166]" />
              <span className="glow-gold tabnum font-semibold">{aqua.pearls}</span>
              <span className="text-[10px] uppercase tracking-wider text-cyan-50/40">
                {t('common.pearls')}
              </span>
            </div>
            <div className="glass hidden items-center gap-1.5 rounded-full px-3 py-2 text-[11px] text-cyan-50/65 sm:flex">
              <Waves size={13} className="text-primary" />
              {t('sanctuary.percentInto', { n: aqua.restorePercent, coral: aqua.coralName })}
            </div>
          </div>
        </header>

        {/* ---------- marine life ---------- */}
        <section className="mt-6">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="neon-title flex items-center gap-2 text-sm font-semibold">
              <Fish size={14} className="text-primary" />
              {t('sanctuary.marineLife')}
            </h2>
            <span className="text-[11px] text-cyan-50/35">{t('sanctuary.unlockHint')}</span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {allSpecies.map((sp, i) => (
              <SpeciesCard key={sp.id} sp={sp} index={i} onUnlock={setPending} />
            ))}
          </div>
        </section>

        {/* ---------- ocean terrains ---------- */}
        <section className="mt-8">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="neon-title flex items-center gap-2 text-sm font-semibold">
              <Compass size={14} className="text-primary" />
              {t('sanctuary.lands')}
            </h2>
            <span className="text-[11px] text-cyan-50/35">{t('sanctuary.landsHint')}</span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {aqua.biomes.map((biome, i) => (
              <article
                key={biome.id}
                className={[
                  'anim-fadeup relative overflow-hidden rounded-3xl border p-4 transition',
                  biome.unlocked
                    ? 'card-glow border-primary/35 bg-gradient-to-b from-[#123050]/60 to-[#101B3C]/85'
                    : 'border-white/[0.07] bg-white/[0.025]',
                ].join(' ')}
                style={{ animationDelay: `${i * 55}ms` }}
              >
                <div
                  className="pointer-events-none absolute -right-6 -top-8 h-24 w-24 rounded-full blur-2xl"
                  style={{
                    background: biome.unlocked
                      ? `radial-gradient(circle, ${biome.accent}44, transparent 70%)`
                      : 'radial-gradient(circle, rgba(140,165,195,0.10), transparent 70%)',
                  }}
                />
                <div className="relative flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p
                      className={[
                        'font-display text-[15px] leading-tight',
                        biome.unlocked ? 'glow-cyan text-white' : 'text-cyan-50/55',
                      ].join(' ')}
                    >
                      {biome.name}
                    </p>
                    <p className="mt-1 text-[11px] italic leading-snug text-cyan-50/40">
                      {biome.note}
                    </p>
                  </div>
                  <span
                    className={[
                      'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border',
                      biome.unlocked
                        ? 'border-primary/40 bg-primary/20 text-primary'
                        : 'border-white/15 bg-[#0B132B]/60 text-cyan-50/45',
                    ].join(' ')}
                  >
                    {biome.unlocked ? <Check size={13} strokeWidth={3} /> : <Lock size={12} />}
                  </span>
                </div>

                <div className="relative mt-3">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${Math.max(3, Math.round(biome.progress * 100))}%`,
                        background: biome.unlocked
                          ? `linear-gradient(90deg, ${biome.accent}, #7CF5D2)`
                          : 'rgb(var(--color-primary)/0.55)',
                      }}
                    />
                  </div>
                  <p className="mt-1.5 text-[10px] uppercase tracking-wider text-cyan-50/35">
                    {biome.unlocked
                      ? t('sanctuary.landUnlocked', { n: biome.at })
                      : t('sanctuary.landLocked', { n: biome.minutesLeft })}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* ---------- coral reefs ---------- */}
        <section className="mt-8">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="neon-title flex items-center gap-2 text-sm font-semibold">
              <Waves size={14} className="text-primary" />
              {t('sanctuary.coralReefs')}
            </h2>
            <span className="text-[11px] text-cyan-50/35">
              {t('sanctuary.nextBloom', { n: toNextCoral })}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4">
            {aqua.corals.map((coral, i) => (
              <article
                key={coral.id}
                className={[
                  'anim-fadeup group relative overflow-hidden rounded-3xl border transition duration-300',
                  coral.unlocked
                    ? 'shadow-[0_0_30px_-14px_rgb(var(--color-primary)/0.8)] border-primary/30 bg-gradient-to-b from-[#143253]/70 to-[#101B3C]/80 hover:border-primary/60'
                    : 'border-white/[0.07] bg-white/[0.03]',
                ].join(' ')}
                style={{ animationDelay: `${i * 55}ms` }}
              >
                <div className="relative aspect-square overflow-hidden">
                  <div
                    className={[
                      'absolute inset-0',
                      coral.unlocked
                        ? 'land-radial'
                        : 'bg-[radial-gradient(circle_at_50%_75%,rgba(120,140,170,0.12),transparent_65%)]',
                    ].join(' ')}
                  />
                  <img
                    src={CORAL_IMG}
                    alt={coral.name}
                    loading="lazy"
                    className={[
                      'absolute bottom-0 left-1/2 w-[86%] -translate-x-1/2 select-none transition-transform duration-500',
                      coral.unlocked ? 'group-hover:scale-105' : '',
                    ].join(' ')}
                    style={{
                      filter: coral.unlocked
                        ? `saturate(1.15) brightness(1.05) hue-rotate(${HUES[i]}deg)`
                        : `saturate(${0.04 + coral.partial * 0.8}) brightness(${0.62 + coral.partial * 0.3}) grayscale(${1 - coral.partial})`,
                      opacity: coral.unlocked ? 1 : 0.75,
                      transform: `translateX(-50%) scale(${SCALE[i]})`,
                    }}
                  />

                  <div className="absolute right-2 top-2">
                    <StatusBadge
                      unlocked={coral.unlocked}
                      ownedLabel={t('sanctuary.badgeOwned')}
                      lockedLabel={t('sanctuary.badgeLocked')}
                    />
                  </div>
                  {!coral.unlocked && coral.partial === 0 && (
                    <div className="absolute inset-x-0 bottom-2 flex justify-center">
                      <span className="glass rounded-full px-2.5 py-1 text-[10px] font-medium text-cyan-50/60">
                        {t('sanctuary.mLeft', { n: toNextCoral })}
                      </span>
                    </div>
                  )}
                </div>

                <div className="border-t border-white/[0.06] px-3 py-2.5">
                  <p
                    className={[
                      'truncate text-[12px] font-medium',
                      coral.unlocked ? 'text-white' : 'text-cyan-50/40',
                    ].join(' ')}
                  >
                    {coral.name}
                  </p>
                  <p className="mt-0.5 text-[10px] uppercase tracking-wider text-cyan-50/30">
                    {coral.unlocked
                      ? t('sanctuary.restored')
                      : coral.partial > 0
                      ? t('sanctuary.percentRestored', { n: Math.round(coral.partial * 100) })
                      : t('sanctuary.bleached')}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>

      {/* ---------- purchase confirmation ---------- */}
      {pending && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-[#04091A]/70 px-4 pb-4 backdrop-blur-sm md:items-center md:pb-0"
          style={{ height: 'var(--visual-height, 100dvh)' }}
          onClick={() => setPending(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="adopt-title"
            onClick={(e) => e.stopPropagation()}
            className="anim-fadeup glass w-full max-w-sm overflow-y-auto rounded-3xl p-5"
            style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 2rem)' }}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className="h-14 w-14 shrink-0 rounded-2xl p-1"
                  style={{
                    background: `radial-gradient(circle at 50% 70%, ${pending.accent}33, transparent 70%)`,
                  }}
                >
                  <MarineArt
                    kind={pending.kind}
                    id={`dlg-${pending.id}`}
                    accent={pending.accent}
                    accent2={pending.accent2}
                    className="h-full w-full"
                  />
                </div>
                <div className="min-w-0">
                  <h2 id="adopt-title" className="font-display text-lg leading-tight text-white">
                    {pending.name}
                  </h2>
                  <p className="text-[11px] italic text-cyan-50/45">{pending.note}</p>
                </div>
              </div>
              <button
                onClick={() => setPending(null)}
                aria-label={t('common.close')}
                className="-mr-1 -mt-1 shrink-0 rounded-full p-1.5 text-cyan-50/45 transition hover:bg-white/10 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.04] p-3">
              <div className="flex items-center justify-between gap-2 text-[12px]">
                <span className="text-cyan-50/55">{t('sanctuary.cost')}</span>
                <span className="tabnum flex shrink-0 items-center gap-1 font-semibold text-primary">
                  <Droplets size={12} />
                  {t('sanctuary.pearlsCost', { n: pending.cost })}
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-2 text-[12px]">
                <span className="text-cyan-50/55">{t('sanctuary.balance')}</span>
                <span className="tabnum shrink-0 text-cyan-50/80">
                  {aqua.pearls} → {aqua.pearls - pending.cost}
                </span>
              </div>
            </div>

            <p className="mt-3 text-[11px] leading-relaxed text-cyan-50/40">
              {t('sanctuary.dialogNote')}
            </p>

            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <button
                onClick={confirmUnlock}
                disabled={aqua.pearls < pending.cost}
                className="flex-1 rounded-2xl bg-gradient-to-r from-primary to-[#7FE3F0] px-4 py-3 text-[13px] font-semibold text-[#04121F] transition hover:brightness-110 active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {t('sanctuary.bringHome')}
              </button>
              <button
                onClick={() => setPending(null)}
                className="flex-1 rounded-2xl border border-white/15 bg-white/[0.04] px-4 py-3 text-[13px] font-medium text-cyan-50/70 transition hover:bg-white/10 active:scale-[0.985]"
              >
                {t('sanctuary.notYet')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------- toast ---------- */}
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.4rem+env(safe-area-inset-bottom,0px))] z-40 flex justify-center px-4 md:bottom-8">
        {toast && (
          <div className="anim-fadeup glass flex max-w-sm items-center gap-3 rounded-2xl px-4 py-3 shadow-xl">
            <div
              className={[
                'flex h-9 w-9 shrink-0 items-center justify-center rounded-full',
                toast.kind === 'warn' ? 'bg-secondary/20' : 'bg-primary/20',
              ].join(' ')}
            >
              {toast.kind === 'warn' ? (
                <Droplets size={16} className="text-secondary" />
              ) : (
                <Sparkles size={16} className="text-primary" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-white">{toast.title}</p>
              <p className="text-[11px] leading-snug text-cyan-50/55">{toast.body}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
