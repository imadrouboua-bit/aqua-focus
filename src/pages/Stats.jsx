import React, { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Flame, Droplets, Timer, Fish, Trophy, TrendingUp, ChevronRight } from 'lucide-react'
import Chart from '../components/Chart'
import { useAqua, LEVELS } from '../hooks/useAqua'
import { useI18n } from '../hooks/useI18n'
import { format, subDays, isSameDay } from 'date-fns'

function Metric({ icon: Icon, label, value, unit, accent, glow = 'glow-cyan' }) {
  return (
    <div className="glass card-glow rounded-3xl p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] uppercase tracking-[0.2em] text-cyan-50/40">{label}</p>
        <Icon size={14} className={accent} />
      </div>
      <p className={`tabnum mt-2 font-display text-2xl leading-none md:text-3xl ${glow}`}>
        {value}
        {unit && <span className="ms-1 text-xs font-light text-cyan-50/40">{unit}</span>}
      </p>
    </div>
  )
}

const dayDate = (key) => new Date(`${key}T12:00:00`)

export default function Stats() {
  const aqua = useAqua()
  const { t, lang } = useI18n()

  const dayLabel = (key, opts) => {
    try {
      return dayDate(key).toLocaleDateString(lang, opts)
    } catch {
      return dayDate(key).toLocaleDateString('en', opts)
    }
  }

  const chartSpec = useMemo(
    () => ({
      kind: 'bar',
      labels: aqua.week.map((w) => dayLabel(w.key, { weekday: 'narrow' })),
      series: [{ name: t('stats.focusMinutes'), data: aqua.week.map((w) => w.minutes), color: '#48CAE4' }],
      options: { yMax: Math.max(60, ...aqua.week.map((w) => w.minutes)) },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [aqua.week, lang, t]
  )

  const days = useMemo(() => {
    const today = new Date()
    return Array.from({ length: 28 }).map((_, i) => {
      const day = subDays(today, 27 - i)
      const minutes = aqua.sessions
        .filter((s) => isSameDay(new Date(s.at), day))
        .reduce((a, s) => a + s.minutes, 0)
      return { key: format(day, 'yyyy-MM-dd'), minutes }
    })
  }, [aqua.sessions])

  const totalMinutes = aqua.focusMinutes
  const hours = Math.floor(totalMinutes / 60)
  const restMinutes = totalMinutes % 60
  const weekMinutes = aqua.week.reduce((a, w) => a + w.minutes, 0)
  const weekSessions = aqua.week.reduce((a, w) => a + w.sessions, 0)
  const weekMax = Math.max(25, ...aqua.week.map((w) => w.minutes))
  const bestDay = aqua.week.reduce((best, w) => (w.minutes > best.minutes ? w : best), aqua.week[0])

  return (
    <div data-scroll-root className="h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-6xl px-4 pb-[calc(6.2rem+env(safe-area-inset-bottom,0px))] pt-5 md:px-8 md:pb-10 md:pt-8">
        <header className="anim-fadeup">
          <h1 className="neon-title font-display text-2xl font-light tracking-tight md:text-3xl">
            {t('stats.titleA')}{' '}
            <span className="glow-cyan italic">{t('stats.titleB')}</span>
          </h1>
          <p className="mt-1 text-[12px] text-cyan-50/45">{t('stats.subtitle')}</p>
        </header>

        <div className="anim-fadeup mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4" style={{ animationDelay: '80ms' }}>
          <Metric
            icon={Timer}
            label={t('stats.totalFocus')}
            value={hours > 0 ? `${hours}h ${restMinutes}m` : `${restMinutes}m`}
            accent="text-primary/70"
            glow="glow-cyan"
          />
          <Metric
            icon={Fish}
            label={t('stats.sessions')}
            value={aqua.sessionCount}
            unit={aqua.sessionCount === 1 ? t('common.dive') : t('common.dives')}
            accent="text-primary/70"
            glow="glow-mint"
          />
          <Metric
            icon={Flame}
            label={t('stats.streak')}
            value={aqua.streak}
            unit={aqua.streak === 1 ? t('common.day') : t('common.days')}
            accent="text-secondary/80"
            glow="glow-coral"
          />
          <Metric
            icon={Droplets}
            label={t('stats.pearls')}
            value={aqua.pearls}
            accent="text-secondary/80"
            glow="glow-gold"
          />
        </div>

        <Link
          to="/achievements"
          className="anim-fadeup glass card-glow mt-3.5 flex items-center gap-3 rounded-3xl p-3.5 transition hover:border-primary/40 active:scale-[0.995]"
          style={{ animationDelay: '100ms' }}
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[#FFD166]/35 bg-[#FFD166]/10 text-[#FFE6A8]">
            <Trophy size={17} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-medium text-white/90">{t('nav.achievements')}</p>
            <p className="mt-0.5 text-[11px] text-cyan-50/45">
              {t('ach.summary', { a: aqua.badgesClaimed, b: aqua.badgeCount })}
            </p>
          </div>
          {aqua.badgesClaimable > 0 && (
            <span className="shrink-0 rounded-full border border-[#FFD166]/35 bg-[#FFD166]/10 px-2.5 py-1 text-[10px] font-semibold text-[#FFE6A8]">
              {t('ach.claimable', { n: aqua.badgesClaimable })}
            </span>
          )}
          <ChevronRight size={15} className="shrink-0 text-cyan-50/30" />
        </Link>

        {/* ---------- past week at a glance ---------- */}
        <section
          className="anim-fadeup mt-3.5 glass card-glow rounded-3xl p-3.5 md:p-4"
          style={{ animationDelay: '120ms' }}
        >
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 px-1">
            <h2 className="text-sm font-semibold text-white">{t('stats.week')}</h2>
            <span className="tabnum flex items-center gap-1.5 text-[11px] text-cyan-50/40">
              <TrendingUp size={11} className="shrink-0 text-primary/60" />
              {t('stats.weekSummary', { min: weekMinutes, n: weekSessions })}
            </span>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-0.5 sm:grid sm:grid-cols-7 sm:overflow-visible">
            {aqua.week.map((d, i) => {
              const pct = Math.round((d.minutes / weekMax) * 100)
              return (
                <div
                  key={d.key}
                  className={[
                    'min-w-[82px] flex-1 rounded-2xl border px-2.5 pb-2.5 pt-2 transition sm:min-w-0',
                    d.isToday
                      ? 'border-primary/40 bg-primary/[0.12]'
                      : 'border-white/[0.07] bg-white/[0.025]',
                  ].join(' ')}
                  style={{ animationDelay: `${140 + i * 35}ms` }}
                >
                  <div className="flex items-baseline justify-between gap-1">
                    <span
                      className={[
                        'truncate text-[10px] font-medium uppercase tracking-wider',
                        d.isToday ? 'text-primary' : 'text-cyan-50/40',
                      ].join(' ')}
                    >
                      {dayLabel(d.key, { weekday: 'short' })}
                    </span>
                    <span className="tabnum shrink-0 text-[9px] text-cyan-50/25">
                      {dayLabel(d.key, { day: 'numeric' })}
                    </span>
                  </div>
                  <p
                    className={[
                      'tabnum mt-1 text-[17px] font-semibold leading-none',
                      d.minutes > 0 ? 'text-white' : 'text-cyan-50/25',
                    ].join(' ')}
                  >
                    {d.minutes}
                    <span className="ml-0.5 text-[9px] font-normal text-cyan-50/35">
                      {t('common.min')}
                    </span>
                  </p>
                  <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/[0.08]">
                    <div
                      className={[
                        'h-full rounded-full transition-all duration-700',
                        d.isToday ? 'bg-gradient-to-r from-primary to-secondary' : 'bg-primary/60',
                      ].join(' ')}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="mt-1 text-[9px] leading-none text-cyan-50/30">
                    {d.sessions} {d.sessions === 1 ? t('common.dive') : t('common.dives')}
                  </p>
                </div>
              )
            })}
          </div>
          {bestDay && bestDay.minutes > 0 && (
            <p className="mt-3 px-1 text-[11px] text-cyan-50/40">
              {t('stats.bestDay', {
                day: dayLabel(bestDay.key, { weekday: 'long' }),
                min: bestDay.minutes,
              })}
            </p>
          )}
        </section>

        <div className="mt-3.5 grid gap-3.5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          {/* weekly chart — a pale logbook page */}
          <section className="anim-fadeup glass card-glow overflow-hidden rounded-3xl p-4 md:p-5" style={{ animationDelay: '160ms' }}>
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <h2 className="text-sm font-semibold text-white">{t('stats.focusMinutes')}</h2>
              <span className="tabnum shrink-0 text-[11px] text-cyan-50/40">
                {weekMinutes} {t('common.min')}
              </span>
            </div>
            <div className="overflow-hidden rounded-2xl bg-[#F3FAFD] p-3">
              <Chart spec={chartSpec} />
            </div>
          </section>

          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-1">
            <section className="anim-fadeup glass card-glow rounded-3xl p-4" style={{ animationDelay: '200ms' }}>
              <h2 className="text-sm font-semibold text-white">{t('stats.last28')}</h2>
              <div className="mt-3 grid grid-cols-7 gap-1">
                {days.map((d) => {
                  const intensity = d.minutes === 0 ? 0 : d.minutes < 26 ? 1 : d.minutes < 51 ? 2 : 3
                  const cls = [
                    'bg-white/[0.06]',
                    'bg-primary/25',
                    'bg-primary/55',
                    'bg-primary shadow-[0_0_10px_rgb(var(--color-primary)/0.6)]',
                  ][intensity]
                  return (
                    <div
                      key={d.key}
                      title={`${d.key} · ${d.minutes} ${t('common.min')}`}
                      className={`aspect-square rounded-[5px] ${cls}`}
                    />
                  )
                })}
              </div>
              <p className="mt-3 text-[11px] text-cyan-50/40">{t('stats.depthLegend')}</p>
              {aqua.polluted > 0 && (
                <p className="mt-1 text-[11px] text-secondary/60">
                  {aqua.polluted === 1
                    ? t('stats.abandonedOne')
                    : t('stats.abandonedMany', { n: aqua.polluted })}
                </p>
              )}
            </section>

            <section className="anim-fadeup glass card-glow rounded-3xl p-4" style={{ animationDelay: '240ms' }}>
              <div className="flex items-center gap-2">
                <Trophy size={14} className="shrink-0 text-secondary" />
                <h2 className="text-sm font-semibold text-white">{t('stats.levels')}</h2>
              </div>
              <ul className="mt-3 space-y-2">
                {LEVELS.map((l) => {
                  const reached = aqua.focusMinutes >= l.at
                  const isCurrent = aqua.level.level === l.level
                  return (
                    <li key={l.level} className="flex items-center gap-2.5 text-[12px]">
                      <span
                        className={[
                          'flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold',
                          reached ? 'bg-primary/25 text-primary' : 'bg-white/[0.07] text-cyan-50/30',
                          isCurrent ? 'ring-1 ring-primary/60' : '',
                        ].join(' ')}
                      >
                        {l.level}
                      </span>
                      <span className={`min-w-0 truncate ${reached ? 'text-cyan-50/80' : 'text-cyan-50/35'}`}>
                        {t(`level.${l.level}`)}
                      </span>
                      <span className="tabnum ms-auto shrink-0 text-[10px] text-cyan-50/25">
                        {l.at} {t('common.min')}
                      </span>
                    </li>
                  )
                })}
              </ul>
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}
