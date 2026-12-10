import React from 'react'
import { useI18n } from '../hooks/useI18n'

const CORAL_IMG =
  'https://api.whacka.app/storage/v1/object/public/app-images/33b92abe-a738-4d02-b6be-5062a4b83d26/images/coral_reef.png'

const BUBBLES = [
  { left: '18%', size: 7, dur: 7.5, delay: 0 },
  { left: '31%', size: 4, dur: 9.2, delay: 1.6 },
  { left: '44%', size: 9, dur: 6.4, delay: 3.1 },
  { left: '57%', size: 5, dur: 8.6, delay: 0.8 },
  { left: '68%', size: 6, dur: 10.4, delay: 2.4 },
  { left: '79%', size: 3, dur: 7.1, delay: 4.2 },
  { left: '24%', size: 4, dur: 11, delay: 5.5 },
  { left: '63%', size: 8, dur: 9.8, delay: 6.3 },
]

export function formatClock(totalSeconds) {
  const s = Math.max(0, Math.round(totalSeconds))
  const m = Math.floor(s / 60)
  const sec = s % 60
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
}

export default function OceanTimer({
  remaining,
  total,
  running,
  restoration = 0,
  sessionProgress = 0,
  modeLabel = 'Focus',
  coralName = 'Ember Fan',
}) {
  const { t } = useI18n()
  const pct = total > 0 ? 1 - remaining / total : 0
  const R = 126
  const C = 2 * Math.PI * R
  // persistent reef progress + the colour the current session has earned so far
  const bleed = Math.max(0, Math.min(1, restoration + sessionProgress * 0.35))

  return (
    <div className="relative mx-auto aspect-square w-[min(78vw,340px)] sm:w-[min(60vw,360px)]">
      {/* ambient glow */}
      <div className="anim-breathe absolute inset-9 rounded-full bg-primary/30 blur-3xl" />
      <div className="absolute inset-[22%] rounded-full bg-secondary/15 blur-2xl" />

      {/* bubbles */}
      <div className="pointer-events-none absolute inset-[62px] overflow-hidden rounded-full">
        {BUBBLES.map((b, i) => (
          <span
            key={i}
            className="anim-rise absolute bottom-2 rounded-full bg-primary/50 shadow-[0_0_8px_rgb(var(--color-primary)/0.7)]"
            style={{
              left: b.left,
              width: b.size,
              height: b.size,
              animationDuration: `${running ? b.dur : b.dur * 1.8}s`,
              animationDelay: `${b.delay}s`,
            }}
          />
        ))}
      </div>

      {/* progress ring */}
      <svg viewBox="0 0 300 300" className="absolute inset-0 h-full w-full -rotate-90">
        <defs>
          <linearGradient id="aquaRing" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" style={{ stopColor: 'rgb(var(--color-primary))' }} />
            <stop offset="55%" style={{ stopColor: 'rgb(var(--neon-mint))' }} />
            <stop offset="100%" style={{ stopColor: 'rgb(var(--color-secondary))' }} />
          </linearGradient>
          <filter id="ringGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <circle cx="150" cy="150" r={R} fill="none" stroke="rgba(160,220,245,0.10)" strokeWidth="9" />
        <circle
          cx="150"
          cy="150"
          r={R}
          fill="none"
          stroke="url(#aquaRing)"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={C}
          strokeDashoffset={C * (1 - pct)}
          filter="url(#ringGlow)"
          style={{ transition: 'stroke-dashoffset 0.6s linear' }}
        />
      </svg>

      {/* slowly rotating dashed halo */}
      <div className="anim-spin pointer-events-none absolute inset-0 rounded-full border border-dashed border-primary/20" />

      {/* inner disc */}
      <div className="glass absolute inset-[34px] overflow-hidden rounded-full">
        <div className="timer-disc absolute inset-0" />

        {/* coral preview — bleached until restored, kept behind the readout */}
        <img
          src={CORAL_IMG}
          alt={t('timer.coralAlt')}
          aria-hidden="true"
          className="anim-drift absolute bottom-[-4%] left-1/2 z-0 w-[82%] -translate-x-1/2 select-none"
          style={{
            filter: `saturate(${0.04 + bleed * 1.15}) brightness(${0.6 + bleed * 0.5}) contrast(${0.9 + bleed * 0.2})`,
            opacity: 0.55 + bleed * 0.45,
            transition: running
              ? 'filter 1s linear, opacity 1s linear'
              : 'filter 1.2s ease, opacity 1.2s ease',
          }}
        />

        {/* contrast scrim behind the readout */}
        <div className="digit-scrim pointer-events-none absolute inset-0 z-[5]" />

        {/* time */}
        <div className="relative z-10 flex h-full flex-col items-center justify-center px-1 pb-7">
          <span className="glow-mint relative z-10 text-[10px] font-semibold uppercase tracking-[0.34em]">
            {modeLabel}
          </span>
          <span
            dir="ltr"
            className="neon-digits tabnum relative z-10 mt-1 block whitespace-nowrap text-center font-display text-[clamp(2.4rem,12.5vw,3.6rem)] font-normal leading-none"
          >
            {formatClock(remaining)}
          </span>
          <span className="relative z-10 mt-2 max-w-[80%] truncate text-center text-[10px] uppercase tracking-[0.18em] text-cyan-50/55">
            {coralName}
          </span>
        </div>
      </div>
    </div>
  )
}
