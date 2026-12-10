import React, { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  X, BarChart3, CalendarDays, Clock, Crown, Flame, Lock, Sparkles, TrendingUp, Droplets,
} from 'lucide-react'
import { format, subDays, addDays } from 'date-fns'
import Chart from './Chart'
import { useAqua } from '../hooks/useAqua'
import { useI18n } from '../hooks/useI18n'

const dayDate = (key) => new Date(`${key}T12:00:00`)

/** Bioluminescent depth scale: abyssal blue → glowing cyan → radiant gold. */
function heatClass(minutes) {
  if (minutes <= 0) return 'bg-[#0B1728] ring-1 ring-inset ring-white/[0.05]'
  if (minutes < 25) return 'bg-[#14425F]'
  if (minutes < 60) return 'bg-[#1E7B9B]'
  if (minutes < 120) {
    return 'bg-[rgb(var(--color-primary))] shadow-[0_0_8px_rgb(var(--color-primary)/0.6)]'
  }
  return 'bg-gradient-to-br from-[#FFD166] to-[#FF9E3D] shadow-[0_0_9px_rgba(255,209,102,0.8)]'
}

/**
 * A believable 365-day preview, used ONLY when the account has no dives yet —
 * it is labelled as a sample everywhere it shows, never passed off as real
 * history. Deterministic, so the shape doesn't flicker between renders.
 */
function buildSample() {
  const map = new Map()
  const today = new Date()
  let seed = 20260214
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648
    return seed / 2147483648
  }
  for (let i = 364; i >= 0; i -= 1) {
    const day = subDays(today, i)
    const wd = day.getDay()
    let minutes = 0
    if (rnd() > 0.24) {
      const base = wd === 0 || wd === 6 ? 14 : 42
      minutes = Math.round(base + rnd() * (wd === 3 ? 95 : 50))
      if (rnd() > 0.9) minutes += 55
    }
    const sessions = minutes === 0 ? 0 : Math.max(1, Math.round(minutes / 28))
    map.set(format(day, 'yyyy-MM-dd'), { minutes, sessions })
  }
  return map
}

export default function AnalyticsModal({ open, onClose, onOpenPremium }) {
  const aqua = useAqua()
  const { t, lang } = useI18n()
  const [range, setRange] = useState('3m')
  const [tip, setTip] = useState(null)

  const fmtDay = (key, opts) => {
    try {
      return dayDate(key).toLocaleDateString(lang, opts)
    } catch {
      return dayDate(key).toLocaleDateString('en', opts)
    }
  }

  /* ---------- data ---------- */
  const focused = useMemo(
    () => aqua.sessions.filter((s) => s.mode !== 'break' && Number(s.minutes) > 0),
    [aqua.sessions]
  )
  const hasData = focused.length > 0

  const sample = useMemo(buildSample, [])

  const realDays = useMemo(() => {
    const map = new Map()
    focused.forEach((s) => {
      const d = new Date(s.at)
      const key = format(d, 'yyyy-MM-dd')
      const cur = map.get(key) || { minutes: 0, sessions: 0 }
      cur.minutes += s.minutes
      cur.sessions += 1
      map.set(key, cur)
    })
    return map
  }, [focused])

  const dayMap = hasData ? realDays : sample

  /* ---------- totals, best day, active days ---------- */
  const totals = useMemo(() => {
    let minutes = 0
    let sessions = 0
    let activeDays = 0
    let best = null
    dayMap.forEach((v, key) => {
      minutes += v.minutes
      sessions += v.sessions
      if (v.minutes > 0) activeDays += 1
      if (!best || v.minutes > best.minutes) best = { key, minutes: v.minutes }
    })
    return { minutes, sessions, activeDays, best }
  }, [dayMap])

  const weekday = useMemo(() => {
    const sums = new Array(7).fill(0)
    dayMap.forEach((v, key) => {
      sums[dayDate(key).getDay()] += v.minutes
    })
    // Sunday-first grid → Monday-first chart
    const order = [1, 2, 3, 4, 5, 6, 0]
    const base = new Date(2024, 0, 7) // a Sunday
    return order.map((i) => ({
      idx: i,
      minutes: sums[i],
      label: addDays(base, i).toLocaleDateString(lang, { weekday: 'short' }),
    }))
  }, [dayMap, lang])

  const chartSpec = useMemo(
    () => ({
      kind: 'bar',
      labels: weekday.map((w) => w.label),
      series: [
        {
          name: t('stats.focusMinutes'),
          data: weekday.map((w) => w.minutes),
          color: aqua.activeTheme.accent,
        },
      ],
      options: { yMax: Math.max(30, ...weekday.map((w) => w.minutes)) },
    }),
    [weekday, t, aqua.activeTheme.accent]
  )

  /* ---------- heatmap grid ---------- */
  const heat = useMemo(() => {
    const weeks = range === '1y' ? 53 : 13
    const today = new Date()
    const start = subDays(today, today.getDay() + (weeks - 1) * 7)
    const cells = []
    for (let i = 0; i < weeks * 7; i += 1) {
      const day = addDays(start, i)
      const key = format(day, 'yyyy-MM-dd')
      const v = dayMap.get(key) || { minutes: 0, sessions: 0 }
      cells.push({
        key,
        minutes: v.minutes,
        sessions: v.sessions,
        future: day.getTime() > today.getTime(),
      })
    }
    return { weeks, cells }
  }, [range, dayMap])

  // month labels sit above the columns of the 12-month view
  const months = useMemo(() => {
    const out = []
    let last = -1
    for (let c = 0; c < heat.weeks; c += 1) {
      const first = heat.cells[c * 7]
      if (!first) continue
      const m = dayDate(first.key).getMonth()
      if (m !== last) {
        out.push({ col: c, label: dayDate(first.key).toLocaleDateString(lang, { month: 'short' }) })
        last = m
      }
    }
    return out
  }, [heat, lang])

  /* ---------- peak hours (Premium) ---------- */
  const peaks = useMemo(() => {
    if (!hasData) return []
    const buckets = new Array(24).fill(0)
    focused.forEach((s) => {
      buckets[new Date(s.at).getHours()] += s.minutes
    })
    return buckets
      .map((minutes, hour) => ({ hour, minutes }))
      .filter((b) => b.minutes > 0)
      .sort((a, b) => b.minutes - a.minutes)
      .slice(0, 3)
  }, [focused, hasData])

  /* ---------- tooltip ---------- */
  const showTip = (e, cell) => {
    if (cell.future) return
    const r = e.currentTarget.getBoundingClientRect()
    const w = typeof window !== 'undefined' ? window.innerWidth : 360
    setTip({
      minutes: cell.minutes,
      sessions: cell.sessions,
      date: fmtDay(cell.key, { weekday: 'short', day: 'numeric', month: 'short' }),
      x: Math.min(Math.max(r.left + r.width / 2, 80), Math.max(80, w - 80)),
      y: r.top,
    })
  }
  const hideTip = () => setTip(null)

  useEffect(() => {
    if (!open) {
      setTip(null)
      return undefined
    }
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  useEffect(() => {
    hideTip()
  }, [range])

  if (!open) return null

  const cellPx = range === '1y' ? 8 : 16
  const gapPx = range === '1y' ? 2 : 3
  const weekdayBase = new Date(2024, 0, 7)

  const longestStreak = aqua.bestStreak
  const avg = totals.activeDays > 0 ? Math.round(totals.minutes / totals.activeDays) : 0
  const pearlTotal = hasData
    ? aqua.pearlsEarned || 0
    : totals.sessions * 25

  const metricCard = 'rounded-2xl border border-white/[0.07] bg-white/[0.03] px-2.5 py-2'

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#04091A]/72 px-3 pb-3 backdrop-blur-sm md:items-center md:px-6 md:pb-0"
      style={{ height: 'var(--visual-height, 100dvh)' }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="analytics-title"
        onClick={(e) => e.stopPropagation()}
        className="anim-fadeup glass w-full max-w-lg overflow-y-auto rounded-3xl p-4 md:p-5"
        style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 1.5rem)' }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="analytics-title"
              className="neon-title flex items-center gap-2 font-display text-lg font-light md:text-xl"
            >
              <BarChart3 size={16} className="shrink-0 text-primary" />
              {t('deep.title')}
            </h2>
            <p className="mt-1 text-[11px] text-cyan-50/45">{t('deep.subtitle')}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('deep.close')}
            className="glass flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-cyan-50/55 transition hover:text-primary active:scale-95"
          >
            <X size={15} />
          </button>
        </div>

        {/* sample preview notice */}
        {!hasData && (
          <div className="mt-3 flex items-start gap-2 rounded-2xl border border-primary/30 bg-primary/[0.08] px-2.5 py-2">
            <Sparkles size={12} className="mt-0.5 shrink-0 text-primary" />
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-primary">
                {t('deep.sample')}
              </p>
              <p className="mt-0.5 text-[10.5px] leading-relaxed text-cyan-50/55">
                {t('deep.sampleNote')}
              </p>
            </div>
          </div>
        )}

        {/* ---------- summary metrics ---------- */}
        <div className="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className={metricCard}>
            <p className="flex items-center gap-1 text-[9px] uppercase tracking-[0.12em] text-cyan-50/35">
              <Flame size={9} className="shrink-0 text-secondary/80" />
              <span className="truncate">{t('deep.mLongest')}</span>
            </p>
            <p className="glow-coral tabnum mt-1 text-[17px] font-semibold leading-none">
              {longestStreak}
              <span className="ms-1 text-[9px] font-normal text-cyan-50/40">
                {longestStreak === 1 ? t('common.day') : t('common.days')}
              </span>
            </p>
          </div>
          <div className={metricCard}>
            <p className="flex items-center gap-1 text-[9px] uppercase tracking-[0.12em] text-cyan-50/35">
              <CalendarDays size={9} className="shrink-0 text-primary/70" />
              <span className="truncate">{t('deep.mBestDay')}</span>
            </p>
            <p className="glow-cyan tabnum mt-1 text-[17px] font-semibold leading-none">
              {totals.best && totals.best.minutes > 0 ? totals.best.minutes : '—'}
              {totals.best && totals.best.minutes > 0 && (
                <span className="ms-1 text-[9px] font-normal text-cyan-50/40">{t('common.min')}</span>
              )}
            </p>
            {totals.best && totals.best.minutes > 0 && (
              <p className="mt-0.5 truncate text-[9px] text-cyan-50/35">
                {fmtDay(totals.best.key, { day: 'numeric', month: 'short' })}
              </p>
            )}
          </div>
          <div className={metricCard}>
            <p className="flex items-center gap-1 text-[9px] uppercase tracking-[0.12em] text-cyan-50/35">
              <TrendingUp size={9} className="shrink-0 text-[#AFFFE6]" />
              <span className="truncate">{t('deep.mAvg')}</span>
            </p>
            <p className="glow-mint tabnum mt-1 text-[17px] font-semibold leading-none">
              {avg}
              <span className="ms-1 text-[9px] font-normal text-cyan-50/40">{t('common.min')}</span>
            </p>
            <p className="mt-0.5 truncate text-[9px] text-cyan-50/35">
              {t('deep.activeDays', { n: totals.activeDays })}
            </p>
          </div>
          <div className={metricCard}>
            <p className="flex items-center gap-1 text-[9px] uppercase tracking-[0.12em] text-cyan-50/35">
              <Sparkles size={9} className="shrink-0 text-[#FFD166]" />
              <span className="truncate">{t('deep.mPearls')}</span>
            </p>
            <p className="glow-gold tabnum mt-1 text-[17px] font-semibold leading-none">
              {pearlTotal}
            </p>
            <p className="mt-0.5 truncate text-[9px] text-cyan-50/35">
              {totals.sessions === 1
                ? `${totals.sessions} ${t('common.dive')}`
                : `${totals.sessions} ${t('common.dives')}`}
            </p>
          </div>
        </div>

        {/* ---------- focus heatmap ---------- */}
        <div className="mt-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3">
          <div className="mb-2 flex items-center justify-between gap-2 px-0.5">
            <h3 className="flex min-w-0 items-center gap-1.5 text-[12px] font-semibold text-white">
              <Droplets size={12} className="shrink-0 text-primary/80" />
              <span className="truncate">{t('deep.heatmapTitle')}</span>
            </h3>
            <div className="flex shrink-0 gap-1 rounded-full border border-white/10 bg-white/[0.04] p-0.5">
              {[
                { id: '3m', label: t('deep.range3') },
                { id: '1y', label: t('deep.range12') },
              ].map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRange(r.id)}
                  className={`rounded-full px-2 py-1 text-[9.5px] font-semibold transition ${
                    range === r.id
                      ? 'bg-primary/20 text-primary'
                      : 'text-cyan-50/45 hover:text-cyan-50/70'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <div dir="ltr" className="flex items-start">
            <div
              className="me-1.5 flex shrink-0 flex-col"
              style={{ gap: `${gapPx}px`, paddingTop: range === '1y' ? 0 : 0 }}
            >
              {Array.from({ length: 7 }).map((_, row) => (
                <div
                  key={row}
                  className="flex items-center justify-end text-[7.5px] leading-none text-cyan-50/30"
                  style={{ height: cellPx }}
                >
                  {range === '1y'
                    ? [1, 3, 5].includes(row)
                      ? addDays(weekdayBase, row).toLocaleDateString(lang, { weekday: 'narrow' })
                      : ''
                    : addDays(weekdayBase, row).toLocaleDateString(lang, { weekday: 'narrow' })}
                </div>
              ))}
            </div>

            <div className="min-w-0 flex-1 overflow-x-auto pb-1" onMouseLeave={hideTip}>
              {range === '1y' && (
                <div className="mb-1 flex" style={{ gap: `${gapPx}px` }}>
                  {Array.from({ length: heat.weeks }).map((_, c) => {
                    const m = months.find((x) => x.col === c)
                    return (
                      <span
                        key={c}
                        className="shrink-0 overflow-visible text-[7px] uppercase tracking-wide text-cyan-50/35"
                        style={{ width: cellPx }}
                      >
                        {m ? m.label : ''}
                      </span>
                    )
                  })}
                </div>
              )}
              <div
                className="grid"
                style={{
                  gridTemplateRows: `repeat(7, ${cellPx}px)`,
                  gridAutoFlow: 'column',
                  gridAutoColumns: `${cellPx}px`,
                  gap: `${gapPx}px`,
                }}
              >
                {heat.cells.map((cell) => (
                  <button
                    key={cell.key}
                    type="button"
                    tabIndex={cell.future ? -1 : 0}
                    aria-label={`${cell.key} · ${cell.minutes} ${t('common.min')}`}
                    onMouseEnter={(e) => showTip(e, cell)}
                    onFocus={(e) => showTip(e, cell)}
                    onMouseLeave={hideTip}
                    onBlur={hideTip}
                    onClick={(e) => showTip(e, cell)}
                    className={`rounded-[2px] transition ${
                      cell.future ? 'bg-transparent' : heatClass(cell.minutes)
                    }`}
                    style={{ height: cellPx, width: cellPx }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="mt-2 flex items-center justify-between gap-2 px-0.5">
            <p className="min-w-0 truncate text-[9.5px] text-cyan-50/35">{t('deep.heatmapHint')}</p>
            <div className="flex shrink-0 items-center gap-1">
              <span className="text-[8.5px] text-cyan-50/30">{t('deep.legendLow')}</span>
              {[0, 10, 40, 90, 150].map((m) => (
                <span
                  key={m}
                  className={`h-[8px] w-[8px] rounded-[2px] ${heatClass(m)}`}
                  aria-hidden="true"
                />
              ))}
              <span className="text-[8.5px] text-cyan-50/30">{t('deep.legendHigh')}</span>
            </div>
          </div>
        </div>

        {/* ---------- weekday bars ---------- */}
        <div className="mt-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3">
          <div className="mb-2 flex items-baseline justify-between gap-2 px-0.5">
            <h3 className="min-w-0 truncate text-[12px] font-semibold text-white">
              {t('deep.weekdayTitle')}
            </h3>
            <span className="tabnum shrink-0 text-[10px] text-cyan-50/40">
              {t('deep.weekdaySub', { min: totals.minutes })}
            </span>
          </div>
          <div className="overflow-hidden rounded-xl bg-[#F3FAFD] p-2">
            <Chart spec={chartSpec} />
          </div>
        </div>

        {/* ---------- peak hours (Premium) ---------- */}
        {aqua.premium ? (
          <div className="mt-3 rounded-2xl border border-[#FFD166]/28 bg-[#FFD166]/[0.045] p-3">
            <div className="mb-2 flex items-center justify-between gap-2 px-0.5">
              <span className="flex min-w-0 items-center gap-1.5 text-[12px] font-semibold text-white">
                <Clock size={12} className="shrink-0 text-[#FFD166]" />
                <span className="truncate">{t('deep.hourTitle')}</span>
              </span>
              <span className="badge-glow-gold shrink-0 rounded-full px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[var(--tone-ink-gold)]">
                {t('premium.vip')}
              </span>
            </div>
            {peaks.length === 0 ? (
              <p className="px-0.5 text-[10.5px] text-cyan-50/40">{t('deep.hourEmpty')}</p>
            ) : (
              <div className="flex flex-wrap gap-1.5 px-0.5">
                {peaks.map((p) => (
                  <span
                    key={p.hour}
                    className="flex items-center gap-1 rounded-full border border-[#FFD166]/25 bg-[#FFD166]/[0.08] px-2 py-1 text-[10.5px] text-[var(--tone-ink-gold)]"
                  >
                    <span className="tabnum font-semibold">
                      {String(p.hour).padStart(2, '0')}:00
                    </span>
                    <span className="text-cyan-50/40">
                      {p.minutes} {t('common.min')}
                    </span>
                  </span>
                ))}
              </div>
            )}
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-white/[0.05] px-2 py-1.5">
                <p className="truncate text-[8.5px] uppercase tracking-[0.12em] text-cyan-50/35">
                  {t('premium.hours')}
                </p>
                <p className="glow-gold tabnum mt-0.5 text-[14px] font-semibold leading-none">
                  {(aqua.focusMinutes / 60).toFixed(1)}
                  <span className="ms-0.5 text-[9px] font-normal text-cyan-50/40">h</span>
                </p>
              </div>
              <div className="rounded-xl bg-white/[0.05] px-2 py-1.5">
                <p className="truncate text-[8.5px] uppercase tracking-[0.12em] text-cyan-50/35">
                  {t('premium.currentStreak')}
                </p>
                <p className="glow-coral tabnum mt-0.5 text-[14px] font-semibold leading-none">
                  {aqua.streak}
                  <span className="ms-0.5 text-[9px] font-normal text-cyan-50/40">
                    {t('common.day')}
                  </span>
                </p>
              </div>
              <div className="rounded-xl bg-white/[0.05] px-2 py-1.5">
                <p className="truncate text-[8.5px] uppercase tracking-[0.12em] text-cyan-50/35">
                  {t('premium.totalDives')}
                </p>
                <p className="glow-cyan tabnum mt-0.5 text-[14px] font-semibold leading-none">
                  {aqua.completed}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="premium-card mt-3 rounded-2xl p-3">
            <div className="flex items-start gap-2.5">
              <span className="badge-glow-gold flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FFD166]/15 text-[var(--tone-ink-gold)]">
                <Lock size={13} />
              </span>
              <div className="min-w-0">
                <p className="glow-gold flex items-center gap-1.5 text-[12.5px] font-semibold">
                  <Crown size={11} className="shrink-0" />
                  {t('deep.hourTitle')}
                </p>
                <p className="mt-0.5 text-[10.5px] leading-relaxed text-cyan-50/50">
                  {t('deep.premiumHint')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose()
                if (onOpenPremium) onOpenPremium()
              }}
              className="badge-glow-gold mt-2.5 w-full rounded-xl bg-gradient-to-r from-[#FFD166] via-[#FFE6A8] to-[#FF9E3C] px-3 py-2 text-[12px] font-semibold text-[#231603] transition hover:brightness-110 active:scale-[0.98]"
            >
              {t('premium.unlockCta')}
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-3.5 w-full rounded-2xl bg-gradient-to-r from-primary to-[#7FE3F0] px-4 py-2.5 text-[12.5px] font-semibold text-[#04121F] transition hover:brightness-110 active:scale-[0.99]"
        >
          {t('deep.close')}
        </button>
      </div>

      {tip &&
        createPortal(
          <div
            className="pointer-events-none fixed z-[60] -translate-x-1/2 -translate-y-full"
            style={{ left: tip.x, top: tip.y - 6 }}
          >
            <div className="glass rounded-xl px-2.5 py-1.5 text-center shadow-[0_10px_24px_-12px_rgba(0,0,0,0.9)]">
              <p className="whitespace-nowrap text-[10px] font-semibold text-white">{tip.date}</p>
              {tip.minutes > 0 ? (
                <>
                  <p className="glow-cyan tabnum whitespace-nowrap text-[11px] font-semibold">
                    {tip.minutes} {t('common.min')}
                  </p>
                  <p className="whitespace-nowrap text-[9.5px] text-cyan-50/50">
                    {tip.sessions} {tip.sessions === 1 ? t('common.dive') : t('common.dives')}
                  </p>
                </>
              ) : (
                <p className="whitespace-nowrap text-[9.5px] text-cyan-50/45">
                  {t('deep.tooltipNo')}
                </p>
              )}
            </div>
          </div>,
          document.getElementById('app-shell') || document.body
        )}
    </div>
  )
}
