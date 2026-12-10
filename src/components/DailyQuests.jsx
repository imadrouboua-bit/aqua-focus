import React, { useEffect, useMemo, useState } from 'react'
import {
  CalendarCheck, Waves, Timer, Heart, Droplets, CheckCircle2, Lock, Sparkles, Flame,
} from 'lucide-react'
import { useAqua } from '../hooks/useAqua'
import { useI18n } from '../hooks/useI18n'
import { playPearlChime } from '../hooks/useChime'

const LOOKS = {
  sessions: { icon: Waves, tint: 'text-primary', ring: 'border-primary/35 bg-primary/10' },
  minutes: { icon: Timer, tint: 'text-[#AFFFE6]', ring: 'border-[#7CF5D2]/35 bg-[#7CF5D2]/10' },
  feed: { icon: Heart, tint: 'text-secondary', ring: 'border-secondary/35 bg-secondary/10' },
}

const FALLBACK = { icon: CalendarCheck, tint: 'text-primary', ring: 'border-white/15 bg-white/[0.06]' }

/**
 * Three daily quests, measured from today's dives. They reset on their own the
 * moment the date changes — no cleanup, no stored counters. Claiming quests on
 * consecutive days builds a streak bonus, applied to the pearls on offer.
 */
export default function DailyQuests() {
  const aqua = useAqua()
  const { t } = useI18n()
  const [toast, setToast] = useState(null)
  const [burst, setBurst] = useState(null)

  useEffect(() => {
    if (!toast) return undefined
    const id = setTimeout(() => setToast(null), 4200)
    return () => clearTimeout(id)
  }, [toast])

  // the gold particle burst is tied to one claim — it clears itself
  useEffect(() => {
    if (!burst) return undefined
    const id = setTimeout(() => setBurst(null), 1700)
    return () => clearTimeout(id)
  }, [burst])

  const particles = useMemo(() => {
    if (!burst) return []
    return Array.from({ length: 16 }).map((_, i) => {
      const seed = ((i * 9301 + 49297) % 233280) / 233280
      return {
        id: i,
        left: `${6 + ((i * 37) % 88)}%`,
        drift: `${Math.round((seed - 0.5) * 52)}px`,
        delay: `${(i % 6) * 55}ms`,
        size: 4 + ((i * 3) % 4),
      }
    })
  }, [burst])

  const onClaim = (quest) => {
    const res = aqua.claimDailyQuest(quest.id)
    if (res.ok) {
      setToast({ title: t('daily.toastTitle'), body: t('daily.toastBody', { n: res.reward }) })
      setBurst({ key: Date.now(), id: quest.id })
      playPearlChime(aqua.settings.sound)
    }
  }

  const streak = aqua.questStreak || 0
  const goal = aqua.questStreakGoal || 3
  const mult = aqua.questMultiplier || 1
  const bonusOn = mult > 1
  const streakPct = Math.round((aqua.questStreakProgress || 0) * 100)

  return (
    <>
      <section className="anim-fadeup mx-auto mt-5 w-full max-w-md">
        <div className="glass card-glow relative overflow-hidden rounded-3xl p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="flex items-center gap-1.5 text-[13px] font-semibold text-white">
                <CalendarCheck size={14} className="shrink-0 text-primary" />
                {t('daily.title')}
              </h2>
              <p className="mt-0.5 text-[11px] text-cyan-50/45">{t('daily.subtitle')}</p>
            </div>
            {aqua.dailyClaimable > 0 ? (
              <span className="badge-glow-gold flex shrink-0 items-center gap-1 rounded-full border border-[#FFD166]/35 bg-[#FFD166]/10 px-2 py-1 text-[10px] font-semibold text-[#FFE6A8]">
                <Sparkles size={10} />
                {aqua.dailyClaimable}
              </span>
            ) : (
              <span className="shrink-0 text-[9.5px] uppercase tracking-[0.12em] text-cyan-50/28">
                {t('daily.reset')}
              </span>
            )}
          </div>

          {/* streak multiplier — three days of claims turns on 1.5x pearls */}
          <div
            className={[
              'mt-3 rounded-2xl border px-2.5 py-2 transition',
              bonusOn
                ? 'border-[#FFD166]/40 bg-[#FFD166]/[0.09] badge-glow-gold'
                : 'border-[#FFD166]/20 bg-[#FFD166]/[0.04]',
            ].join(' ')}
          >
            <div className="flex items-center gap-2">
              <span
                className={[
                  'flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border',
                  bonusOn
                    ? 'border-[#FFD166]/50 bg-[#FFD166]/15 text-[#FFE6A8]'
                    : 'border-[#FFD166]/25 bg-[#FFD166]/[0.07] text-[#FFD166]/60',
                ].join(' ')}
              >
                <Flame size={13} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-[11px] font-medium text-cyan-50/80">
                    {t('daily.streak.label')}
                  </span>
                  <span className="tabnum shrink-0 text-[10px] text-cyan-50/45">
                    {t('daily.streak.progress', { n: Math.min(streak, goal), goal })}
                  </span>
                </div>
                <p
                  className={[
                    'mt-0.5 text-[10px] leading-snug',
                    bonusOn ? 'glow-gold font-medium' : 'text-cyan-50/40',
                  ].join(' ')}
                >
                  {bonusOn ? t('daily.streak.active', { mult }) : t('daily.streak.next')}
                </p>
              </div>
            </div>
            <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/[0.07]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#FFD166] to-[#FFE6A8] transition-all duration-700 ease-out"
                style={{ width: `${Math.max(streakPct, streak > 0 ? 6 : 0)}%` }}
              />
            </div>
          </div>

          <ul className="mt-3 space-y-2.5">
            {aqua.dailyQuests.map((quest) => {
              const look = LOOKS[quest.id] || FALLBACK
              const Icon = look.icon
              const pct = Math.round(quest.progress * 100)
              const boosted = bonusOn && quest.baseReward && quest.reward > quest.baseReward
              return (
                <li key={quest.id} className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-2.5">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={[
                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border',
                        quest.complete ? look.ring : 'border-white/10 bg-white/[0.04]',
                        quest.complete ? look.tint : 'text-cyan-50/35',
                      ].join(' ')}
                    >
                      <Icon size={14} />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p
                          className={[
                            'truncate text-[12px] font-medium',
                            quest.complete ? 'text-white/90' : 'text-cyan-50/70',
                          ].join(' ')}
                        >
                          {quest.title}
                        </p>
                        <span className="tabnum shrink-0 text-[10px] text-cyan-50/40">
                          {quest.value} / {quest.target}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                        <div
                          className={[
                            'h-full rounded-full transition-all duration-700 ease-out',
                            quest.complete
                              ? 'bg-gradient-to-r from-[#FFD166] via-[#7CF5D2] to-primary'
                              : 'bg-gradient-to-r from-primary/80 to-secondary/70',
                          ].join(' ')}
                          style={{ width: `${Math.max(pct, quest.progress > 0 ? 6 : 0)}%` }}
                        />
                      </div>
                    </div>

                    <div className="shrink-0">
                      {quest.claimed ? (
                        <span className="flex items-center gap-1 text-[10px] text-[#AFFFE6]">
                          <CheckCircle2 size={12} />
                          {t('daily.claimed')}
                        </span>
                      ) : quest.claimable ? (
                        <button
                          type="button"
                          onClick={() => onClaim(quest)}
                          className="btn-neon flex items-center gap-1 rounded-xl bg-gradient-to-r from-[#FFD166] via-[#AFFFE6] to-primary px-2.5 py-1.5 text-[11px] font-semibold text-[#04121F] transition hover:brightness-110 active:scale-[0.97]"
                        >
                          <Droplets size={10} />
                          {t('daily.claim', { n: quest.reward })}
                          {boosted && (
                            <span className="rounded-full bg-[#04121F]/15 px-1 text-[9px] font-bold">
                              {mult}×
                            </span>
                          )}
                        </button>
                      ) : (
                        <span className="flex items-center gap-1 text-[10px] text-cyan-50/30">
                          <Lock size={11} />
                        </span>
                      )}
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>

          {/* gold particles rise out of the card on a successful claim */}
          {burst && (
            <div key={burst.key} className="pointer-events-none absolute inset-0 overflow-hidden">
              {particles.map((p) => (
                <span
                  key={p.id}
                  className="quest-particle"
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
        </div>
      </section>

      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.4rem+env(safe-area-inset-bottom,0px))] z-40 flex justify-center px-4 md:bottom-8">
        {toast && (
          <div className="anim-fadeup glass flex max-w-sm items-center gap-3 rounded-2xl px-4 py-3 shadow-xl">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFD166]/20">
              <Sparkles size={16} className="text-[#FFE6A8]" />
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-white">{toast.title}</p>
              <p className="text-[11px] leading-snug text-cyan-50/55">{toast.body}</p>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
