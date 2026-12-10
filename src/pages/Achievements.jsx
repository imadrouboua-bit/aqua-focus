import React, { useEffect, useMemo, useState } from 'react'
import {
  Sparkles, Waves, ShieldCheck, Anchor, Flame, Sprout, Fish, CheckCircle2,
  Lock, Trophy, Droplets, Heart, Palette, Check,
} from 'lucide-react'
import { useAqua, BADGE_FRAMES } from '../hooks/useAqua'
import { useI18n } from '../hooks/useI18n'
import { playPearlChime } from '../hooks/useChime'

const LOOKS = {
  firstDive: { icon: Sparkles, ring: 'border-primary/40 bg-primary/15', text: 'text-primary', glow: 'glow-cyan' },
  fiveDives: { icon: Waves, ring: 'border-[#7CF5D2]/40 bg-[#7CF5D2]/15', text: 'text-[#AFFFE6]', glow: 'glow-mint' },
  reefProtector: { icon: ShieldCheck, ring: 'border-primary/40 bg-primary/15', text: 'text-primary', glow: 'glow-cyan' },
  deepDiver: { icon: Anchor, ring: 'border-[#7CF5D2]/40 bg-[#7CF5D2]/15', text: 'text-[#AFFFE6]', glow: 'glow-mint' },
  streak7: { icon: Flame, ring: 'border-secondary/40 bg-secondary/15', text: 'text-secondary', glow: 'glow-coral' },
  coralGardener: { icon: Sprout, ring: 'border-secondary/40 bg-secondary/15', text: 'text-secondary', glow: 'glow-coral' },
  masterCollector: { icon: Fish, ring: 'border-[#FFD166]/40 bg-[#FFD166]/15', text: 'text-[#FFE6A8]', glow: 'glow-gold' },
  taskMaster: { icon: CheckCircle2, ring: 'border-[#FFD166]/40 bg-[#FFD166]/15', text: 'text-[#FFE6A8]', glow: 'glow-gold' },
  // the newer badges — the companion, the paint shop, the long haul
  reefGuardian: { icon: Heart, ring: 'border-[#7CF5D2]/40 bg-[#7CF5D2]/15', text: 'text-[#AFFFE6]', glow: 'glow-mint' },
  oceanMaestro: { icon: Palette, ring: 'border-[#FFD166]/40 bg-[#FFD166]/15', text: 'text-[#FFE6A8]', glow: 'glow-gold' },
  zenMaster: { icon: Waves, ring: 'border-primary/40 bg-primary/15', text: 'text-primary', glow: 'glow-cyan' },
}

const FALLBACK_LOOK = {
  icon: Trophy, ring: 'border-white/20 bg-white/10', text: 'text-primary', glow: 'glow-cyan',
}

function BadgeCard({ badge, onClaim, onEquip, equippedFrame }) {
  const { t, lang } = useI18n()
  const look = LOOKS[badge.id] || FALLBACK_LOOK
  const Icon = look.icon
  const frame = BADGE_FRAMES[badge.id] || 'cyan'
  const worn = badge.claimed && equippedFrame === frame
  // a claimed badge always reads as complete, even if its criteria was retuned
  // after it was earned
  const pct = badge.claimed ? 100 : Math.round(badge.progress * 100)
  const shown = badge.claimed ? badge.target : badge.value
  const open = badge.complete || badge.claimed

  const claimedDate = badge.claimedAt ? new Date(badge.claimedAt) : null
  let dateLabel = ''
  if (claimedDate && !Number.isNaN(claimedDate.getTime())) {
    try {
      dateLabel = claimedDate.toLocaleDateString(lang, { month: 'short', day: 'numeric' })
    } catch {
      dateLabel = claimedDate.toLocaleDateString('en', { month: 'short', day: 'numeric' })
    }
  }

  return (
    <article
      className={[
        'glass card-glow relative flex h-full flex-col overflow-hidden rounded-3xl p-4 transition',
        badge.claimable ? 'is-glow-cyan' : '',
        // an unlocked badge wears a gold rim for good
        badge.claimed ? 'border-[#FFD166]/30' : '',
      ].join(' ')}
    >
      {badge.claimable && (
        <span className="reef-pulse pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-[#FFD166]/25 blur-2xl" />
      )}

      <div className="flex items-start gap-3">
        <span
          className={[
            'relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border',
            open ? look.ring : 'border-white/10 bg-white/[0.05] text-cyan-50/35',
            open ? look.text : '',
            // a claimed badge keeps its glowing frame for good
            badge.claimed ? `ach-frame ach-frame-${frame}` : '',
          ].join(' ')}
        >
          {open ? <Icon size={19} /> : <Lock size={16} />}
          {badge.claimed && (
            <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#7CF5D2] text-[#062B24]">
              <CheckCircle2 size={11} strokeWidth={3} />
            </span>
          )}
        </span>

        <div className="min-w-0 flex-1">
          <h3 className="font-display text-[15px] leading-tight text-white">{badge.title}</h3>
          <p className="mt-0.5 text-[11px] leading-relaxed text-cyan-50/45">{badge.desc}</p>
        </div>

        <span className="badge-glow-gold flex shrink-0 items-center gap-1 rounded-full border border-[#FFD166]/30 bg-[#FFD166]/10 px-2 py-1 text-[10px] font-semibold">
          <Droplets size={10} className="text-[#FFE6A8]" />
          <span className="glow-gold tabnum">+{badge.reward}</span>
        </span>
      </div>

      {/* the dynamic progress bar — filled to the milestone */}
      <div className="mt-3">
        <div className="mb-1.5 flex items-baseline justify-between gap-2 text-[10px]">
          <span className="uppercase tracking-[0.16em] text-cyan-50/35">{t('ach.reward')}</span>
          <span className="tabnum shrink-0 text-cyan-50/55">
            {shown} / {badge.target}{' '}
            <span className="text-cyan-50/30">{t(`ach.unit.${badge.unit}`)}</span>
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full border border-white/10 bg-white/[0.06]">
          <div
            className={[
              'h-full rounded-full transition-all duration-700 ease-out',
              badge.complete
                ? 'bg-gradient-to-r from-[#FFD166] via-[#7CF5D2] to-primary'
                : 'bg-gradient-to-r from-primary/80 to-secondary/70',
            ].join(' ')}
            style={{ width: `${Math.max(pct, badge.progress > 0 ? 4 : 0)}%` }}
          />
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        {badge.claimed ? (
          <>
            <span className="flex min-w-0 items-center gap-1.5 text-[11px] text-[#AFFFE6]">
              <CheckCircle2 size={12} className="shrink-0" />
              <span className="truncate">
                {dateLabel ? t('ach.claimedOn', { date: dateLabel }) : t('ach.claimed')}
              </span>
            </span>
            {worn ? (
              <span className="badge-glow-gold flex shrink-0 items-center gap-1 rounded-full border border-[#FFD166]/40 bg-[#FFD166]/12 px-2 py-1 text-[10px] font-semibold text-[#FFE6A8]">
                <Check size={10} strokeWidth={3} />
                {t('ach.wearing')}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onEquip(frame)}
                className="flex shrink-0 items-center gap-1 rounded-full border border-[#FFD166]/35 bg-white/[0.04] px-2 py-1 text-[10px] font-semibold text-[#FFE6A8] transition hover:bg-[#FFD166]/12 active:scale-[0.97]"
              >
                <Sparkles size={10} />
                {t('ach.equip')}
              </button>
            )}
          </>
        ) : badge.claimable ? (
          <button
            type="button"
            onClick={() => onClaim(badge)}
            className="btn-neon flex-1 rounded-xl bg-gradient-to-r from-[#FFD166] via-[#AFFFE6] to-primary px-3 py-2 text-[12px] font-semibold text-[#04121F] transition hover:brightness-110 active:scale-[0.98]"
          >
            {t('ach.claim', { n: badge.reward })}
          </button>
        ) : (
          <span className="flex items-center gap-1.5 text-[11px] text-cyan-50/35">
            <Lock size={11} className="shrink-0" />
            {t('ach.locked')}
          </span>
        )}
      </div>
    </article>
  )
}

export default function Achievements() {
  const aqua = useAqua()
  const { t } = useI18n()
  const [toast, setToast] = useState(null)
  // one claim = one gold-and-cyan bubble burst
  const [burst, setBurst] = useState(null)

  useEffect(() => {
    if (!toast) return undefined
    const id = setTimeout(() => setToast(null), 3800)
    return () => clearTimeout(id)
  }, [toast])

  useEffect(() => {
    if (!burst) return undefined
    const id = setTimeout(() => setBurst(null), 1800)
    return () => clearTimeout(id)
  }, [burst])

  const particles = useMemo(() => {
    if (!burst) return []
    return Array.from({ length: 18 }).map((_, i) => {
      const seed = ((i * 7919 + 104729) % 233280) / 233280
      return {
        id: i,
        tint: i % 3 === 0 ? 'ach-bubble-cyan' : 'ach-bubble-gold',
        left: `${5 + ((i * 41) % 90)}%`,
        drift: `${Math.round((seed - 0.5) * 58)}px`,
        delay: `${(i % 7) * 60}ms`,
        size: 5 + ((i * 3) % 5),
      }
    })
  }, [burst])

  const onClaim = (badge) => {
    const res = aqua.claimBadge(badge.id)
    if (res.ok) {
      setToast({ title: t('ach.toastTitle'), body: t('ach.toastBody', { n: res.reward }) })
      setBurst({ key: Date.now(), id: badge.id })
      playPearlChime(aqua.settings.sound)
    }
  }

  const onEquip = (frame) => {
    const res = aqua.equipFrame(frame)
    if (!res.ok) return
    setToast({
      title: t('ach.frameOn'),
      body: t('ach.frameHint'),
    })
  }

  const onRemoveFrame = () => {
    const res = aqua.equipFrame(null)
    if (!res.ok) return
    setToast({ title: t('ach.frameOff'), body: t('ach.frameHint') })
  }

  const earned = aqua.badgesClaimed
  const frames = aqua.frameOptions || []

  return (
    <div data-scroll-root className="h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-6xl px-4 pb-[calc(6.2rem+env(safe-area-inset-bottom,0px))] pt-5 md:px-8 md:pb-10 md:pt-8">
        <header className="anim-fadeup">
          <h1 className="neon-title font-display text-2xl font-light tracking-tight md:text-3xl">
            {t('ach.titleA')} <span className="glow-gold italic">{t('ach.titleB')}</span>
          </h1>
          <p className="mt-1 text-[12px] text-cyan-50/45">{t('ach.subtitle')}</p>
        </header>

        <div
          className="anim-fadeup mt-4 flex flex-wrap items-center gap-2"
          style={{ animationDelay: '70ms' }}
        >
          <span className="glass-soft flex items-center gap-2 rounded-full px-3 py-1.5 text-[11px]">
            <Trophy size={12} className="text-[#AFFFE6]" />
            <span className="glow-mint tabnum font-semibold">{earned}</span>
            <span className="text-cyan-50/45">/ {aqua.badgeCount}</span>
          </span>
          {aqua.badgesClaimable > 0 ? (
            <span className="badge-glow-gold flex items-center gap-1.5 rounded-full border border-[#FFD166]/35 bg-[#FFD166]/10 px-3 py-1.5 text-[11px] font-medium text-[#FFE6A8]">
              <Sparkles size={12} className="shrink-0" />
              {t('ach.claimable', { n: aqua.badgesClaimable })}
            </span>
          ) : earned >= aqua.badgeCount ? (
            <span className="badge-glow-mint glass-soft flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] text-[#AFFFE6]">
              <CheckCircle2 size={12} className="shrink-0" />
              {t('ach.allClaimed')}
            </span>
          ) : (
            <span className="glass-soft rounded-full px-3 py-1.5 text-[11px] text-cyan-50/45">
              {t('ach.summary', { a: earned, b: aqua.badgeCount })}
            </span>
          )}
        </div>

        {/* the frames you have earned — tap one to wear it on your profile */}
        {frames.length > 0 && (
          <div
            className="anim-fadeup glass mt-3 rounded-2xl px-3 py-2.5"
            style={{ animationDelay: '110ms' }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[9.5px] uppercase tracking-[0.16em] text-cyan-50/30">
                {t('ach.frames')}
              </span>
              {aqua.equippedFrame && (
                <button
                  type="button"
                  onClick={onRemoveFrame}
                  className="text-[10px] text-cyan-50/40 transition hover:text-cyan-50/70"
                >
                  {t('ach.removeFrame')}
                </button>
              )}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {frames.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onEquip(f.id)}
                  aria-pressed={f.worn}
                  title={t('ach.equip')}
                  className={[
                    'relative flex h-8 w-8 items-center justify-center rounded-xl border transition active:scale-95',
                    f.worn
                      ? 'border-[#FFD166]/55 bg-[#FFD166]/15'
                      : 'border-white/10 bg-white/[0.05] hover:border-white/25',
                    `ach-frame ach-frame-${f.id}`,
                  ].join(' ')}
                >
                  {f.worn ? (
                    <Check size={13} strokeWidth={3} className="text-[#FFE6A8]" />
                  ) : (
                    <span className="tabnum text-[10px] text-cyan-50/50">{f.count}</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {aqua.badges.map((badge, i) => (
            <div key={badge.id} className="anim-fadeup" style={{ animationDelay: `${100 + i * 40}ms` }}>
              <BadgeCard
                badge={badge}
                onClaim={onClaim}
                onEquip={onEquip}
                equippedFrame={aqua.equippedFrame}
              />
            </div>
          ))}
        </div>
      </div>

      {/* the claim burst — gold and cyan bubbles rising out of the page */}
      {burst && (
        <div
          key={burst.key}
          className="pointer-events-none fixed inset-x-0 bottom-[calc(6.6rem+env(safe-area-inset-bottom,0px))] z-40 mx-auto h-36 w-full max-w-md md:bottom-16"
        >
          {particles.map((p) => (
            <span
              key={p.id}
              className={`ach-bubble ${p.tint}`}
              style={{
                left: p.left,
                width: `${p.size}px`,
                height: `${p.size}px`,
                animationDelay: p.delay,
                '--drift': p.drift,
              }}
            />
          ))}
        </div>
      )}

      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.4rem+env(safe-area-inset-bottom,0px))] z-40 flex justify-center px-4 md:bottom-8">
        {toast && (
          <div className="anim-fadeup glass flex max-w-sm items-center gap-3 rounded-2xl px-4 py-3 shadow-xl">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFD166]/20">
              <Trophy size={16} className="text-[#FFE6A8]" />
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
