import React, { useEffect, useRef, useState } from 'react'
import {
  Play, Pause, Waves, Flame, Droplets, Fish, Info, AlertTriangle, Sparkles, Crosshair,
  Maximize2, Minimize2, Lock, BarChart3, Crown, ShieldCheck, ShieldAlert, X,
} from 'lucide-react'
import OceanTimer from '../components/OceanTimer'
import AmbientPanel from '../components/AmbientPanel'
import TaskPanel from '../components/TaskPanel'
import NotifyPrompt from '../components/NotifyPrompt'
import ReefCompanion from '../components/ReefCompanion'
import DailyQuests from '../components/DailyQuests'
import AnalyticsModal from '../components/AnalyticsModal'
import PremiumModal from '../components/PremiumModal'
import AdBanner from '../components/AdBanner'
import { useAqua, RESTORE_GOAL, PEARLS_PER_SESSION, STRICT_BONUS, STRICT_GRACE_MS } from '../hooks/useAqua'
import { useI18n } from '../hooks/useI18n'
import { useZen } from '../hooks/useZen'
import { useLockdown } from '../hooks/useLockdown'
import { showNotification } from '../notify'

const MODES = [
  { id: 'focus', labelKey: 'mode.focus', caption: '25m', minutes: 25 },
  { id: 'short', labelKey: 'mode.short', caption: '5m', minutes: 5 },
  { id: 'long', labelKey: 'mode.long', caption: '15m', minutes: 15 },
]

// soft glass-bell chime, generated once for every user
const CHIME_URL =
  'https://api.whacka.app/storage/v1/object/public/app-audio/33b92abe-a738-4d02-b6be-5062a4b83d26/6828e7af-9e3c-4c64-a772-31e1947199b1.mp3'

// fullscreen is best-effort: some browsers (and every iOS browser) refuse it
function enterFullscreen() {
  try {
    if (document.fullscreenElement) return
    const el = document.documentElement
    if (el && typeof el.requestFullscreen === 'function') {
      const p = el.requestFullscreen()
      if (p && typeof p.catch === 'function') p.catch(() => {})
    }
  } catch {
    /* the timer still runs windowed */
  }
}

function leaveFullscreen() {
  try {
    if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
      const p = document.exitFullscreen()
      if (p && typeof p.catch === 'function') p.catch(() => {})
    }
  } catch {
    /* already out */
  }
}

/** The neon penalty card shown after the user leaves a strict session. */
function StrayWarning({ stray, onResume, onDismiss, t }) {
  if (!stray) return null
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0512]/85 px-5 backdrop-blur-md"
      style={{ height: 'var(--visual-height, 100dvh)' }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="stray-title"
        className="stray-card anim-fadeup w-full max-w-sm rounded-3xl border border-secondary/50 bg-[#180D1C]/95 p-5 text-center"
      >
        <span className="stray-halo mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-secondary/15 text-secondary">
          <AlertTriangle size={24} />
        </span>
        <h2 id="stray-title" className="glow-coral mt-3 font-display text-[16px] leading-snug">
          {t('lockdown.strayTitle')}
        </h2>
        <p className="mt-2 text-[12px] leading-relaxed text-cyan-50/60">
          {t('lockdown.strayBody')}
        </p>
        {stray.penalty && stray.lost > 0 && (
          <p className="glow-gold mt-2 text-[12.5px] font-semibold">
            {t('lockdown.strayPenalty', { n: stray.lost })}
          </p>
        )}
        {stray.count > 1 && (
          <p className="mt-1.5 text-[10px] uppercase tracking-[0.18em] text-cyan-50/30">
            {t('lockdown.strayCount', { n: stray.count })}
          </p>
        )}
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={onResume}
            className="btn-neon flex-1 rounded-2xl bg-gradient-to-r from-primary to-[#7FE3F0] px-4 py-3 text-[13px] font-semibold text-[#04121F] transition hover:brightness-110 active:scale-[0.98]"
          >
            {t('lockdown.resume')}
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className="flex-1 rounded-2xl border border-white/12 bg-white/[0.05] px-4 py-3 text-[12px] font-medium text-cyan-50/70 transition hover:bg-white/10 active:scale-[0.98]"
          >
            {t('lockdown.strayDismiss')}
          </button>
        </div>
      </div>
    </div>
  )
}

/** The neon banner that greets the user back from another tab or app. */
function StrictReturnBanner({ notice, t, onDismiss }) {
  if (!notice) return null
  const fail = notice.kind === 'fail'
  return (
    <div
      role="alert"
      className={[
        'strict-return anim-fadeup mx-auto mb-4 flex w-full max-w-md items-start gap-2.5 rounded-2xl border px-3.5 py-3',
        fail ? 'strict-return--fail' : 'strict-return--grace',
      ].join(' ')}
    >
      <span
        className={[
          'strict-halo flex h-9 w-9 shrink-0 items-center justify-center rounded-full',
          fail ? 'bg-secondary/20 text-secondary' : 'bg-primary/20 text-primary',
        ].join(' ')}
      >
        {fail ? <ShieldAlert size={16} /> : <ShieldCheck size={16} />}
      </span>
      <div className="min-w-0 flex-1">
        <p
          className={[
            'text-[12px] font-semibold leading-snug',
            fail ? 'glow-coral' : 'glow-cyan',
          ].join(' ')}
        >
          {t(fail ? 'strict.returnFailTitle' : 'strict.returnGraceTitle')}
        </p>
        <p className="mt-1 text-[10.5px] leading-relaxed text-cyan-50/60">
          {t(fail ? 'strict.returnFailBody' : 'strict.returnGraceBody', { n: notice.away })}
        </p>
        <button
          type="button"
          onClick={onDismiss}
          className="mt-2 inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.06] px-2.5 py-1 text-[10px] font-medium text-cyan-50/70 transition hover:bg-white/10 active:scale-95"
        >
          <X size={10} />
          {t('strict.dismiss')}
        </button>
      </div>
    </div>
  )
}

function playChime() {
  try {
    const el = new Audio(CHIME_URL)
    el.volume = 0.6
    const p = el.play()
    if (p && typeof p.catch === 'function') p.catch(() => {})
  } catch {
    /* the visual toast still confirms the session */
  }
}

export default function TimerPage() {
  const aqua = useAqua()
  const { t, lang } = useI18n()
  const { zen, setZen } = useZen()
  const { setLocked, setDiving } = useLockdown()
  const [modeId, setModeId] = useState('focus')
  const mode = MODES.find((m) => m.id === modeId)
  const [remaining, setRemaining] = useState(MODES[0].minutes * 60)
  const [running, setRunning] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [toast, setToast] = useState(null)
  const [alertPromptArmed, setAlertPromptArmed] = useState(false)
  const [stray, setStray] = useState(null)
  // Deep Dive Strict Mode: how long the user was away, and the banner they get
  // back. `interrupted` sticks for the rest of the dive — it costs the bonus.
  const [interrupted, setInterrupted] = useState(false)
  const [awaySeconds, setAwaySeconds] = useState(0)
  const [strictNotice, setStrictNotice] = useState(null)
  // the companion celebrates for a few seconds after a finished dive
  const [celebrating, setCelebrating] = useState(false)
  const [analyticsOpen, setAnalyticsOpen] = useState(false)
  const [premiumOpen, setPremiumOpen] = useState(false)

  const deadlineRef = useRef(0)
  const finishedRef = useRef(false)
  const completeRef = useRef(() => {})
  const strayCountRef = useRef(0)
  // when the tab went hidden during a strict dive (0 = they are here)
  const awayAtRef = useRef(0)
  // the interruption flag as a ref too: the dive can complete on the very
  // return that crosses the grace window, before React re-renders
  const interruptedRef = useRef(false)
  // set while WE leave fullscreen, so the exit is not counted as a stray
  const selfExitRef = useRef(false)

  // leaving fullscreen on purpose (session over, mode switched, giving up)
  const leaveQuiet = () => {
    selfExitRef.current = true
    leaveFullscreen()
    setTimeout(() => {
      selfExitRef.current = false
    }, 500)
  }

  // strict lockdown only bites during a running FOCUS dive — breaks stay free
  const deepArmed = aqua.settings.deepDive && modeId === 'focus'
  // the classic instant-pause lockdown steps aside while a Deep Dive owns the clock
  const strictArmed = aqua.settings.strict && modeId === 'focus' && !deepArmed
  const strictRunning = strictArmed && running
  const deepRunning = deepArmed && running
  // either guard holds the navigation shut while the dive runs
  const guarding = strictRunning || deepRunning

  const total = mode.minutes * 60
  const modeLabel = t(mode.labelKey)

  completeRef.current = () => {
    if (finishedRef.current) return
    finishedRef.current = true
    setRunning(false)
    setRemaining(0)
    if (aqua.settings.strict) leaveQuiet()

    if (modeId === 'focus') {
      const task = aqua.activeTask ? aqua.activeTask.text : null
      // Deep Dive Strict Mode pays +15% — but only for a dive the user never
      // walked away from past the grace window. If the clock ran out while the
      // tab was hidden, the away-at stamp is still set here, so the bonus is
      // refused even before the return handler has re-rendered.
      let strictStray = interruptedRef.current
      if (deepArmed && awayAtRef.current) {
        strictStray = Date.now() - awayAtRef.current > STRICT_GRACE_MS
      }
      const strictBonus = deepArmed && !strictStray ? STRICT_BONUS : 0
      const logged = aqua.logFocus(mode.minutes, { bonus: strictBonus })
      const pearls =
        logged && Number.isFinite(logged.pearls) ? logged.pearls : PEARLS_PER_SESSION
      setCelebrating(true)
      setToast({
        kind: 'success',
        title: strictBonus > 0 ? t('strict.bonusTitle') : t('timer.toastCompleteTitle'),
        body:
          strictBonus > 0
            ? t('strict.bonusBody', { pearls })
            : deepArmed && strictStray
            ? t('strict.doneInterruptedBody', { pearls })
            : task
            ? t('timer.toastCompleteBodyTask', { pearls, min: mode.minutes, task })
            : t('timer.toastCompleteBody', { pearls, min: mode.minutes }),
      })
      if (aqua.settings.notifications) {
        showNotification(
          t('timer.notifCompleteTitle'),
          task
            ? t('timer.notifCompleteBodyTask', { pearls, min: mode.minutes, task })
            : t('timer.notifCompleteBody', { pearls, min: mode.minutes })
        )
      }
    } else {
      setToast({ kind: 'calm', title: t('timer.toastBreakTitle'), body: t('timer.toastBreakBody') })
      if (aqua.settings.notifications) {
        showNotification(t('timer.notifBreakTitle'), t('timer.notifBreakBody'))
      }
    }

    if (aqua.settings.sound) playChime()
  }

  // the actual countdown — anchored to a wall-clock deadline so it never drifts
  useEffect(() => {
    if (!running) return undefined
    const tick = () => {
      const left = Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000))
      setRemaining(left)
      if (left <= 0) completeRef.current()
    }
    tick()
    const id = setInterval(tick, 250)
    return () => clearInterval(id)
  }, [running])

  // a backgrounded tab throttles timers hard — re-check the wall-clock deadline
  // the moment the tab comes back so the session finishes on the right second
  useEffect(() => {
    if (!running) return undefined
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return
      const left = Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000))
      setRemaining(left)
      if (left <= 0) completeRef.current()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [running])

  useEffect(() => {
    if (!toast) return undefined
    const id = setTimeout(() => setToast(null), 4600)
    return () => clearTimeout(id)
  }, [toast])

  // the welcome-back banner is urgent, not permanent: it fades once read, while
  // the small "interrupted" chip stays for the rest of the dive
  useEffect(() => {
    if (!strictNotice) return undefined
    const id = setTimeout(() => setStrictNotice(null), 12000)
    return () => clearTimeout(id)
  }, [strictNotice])

  // the celebration is a moment, not a permanent mood
  useEffect(() => {
    if (!celebrating) return undefined
    const id = setTimeout(() => setCelebrating(false), 7000)
    return () => clearTimeout(id)
  }, [celebrating])

  /* ---------- strict lockdown ---------- */

  // hold the navigation shut while a strict dive runs
  useEffect(() => {
    setLocked(guarding)
    return () => setLocked(false)
  }, [guarding, setLocked])

  // tell the app shell when the timer owns the screen — a running countdown
  // (any mode) or an armed Deep Dive keeps the sidebar quiet
  useEffect(() => {
    setDiving(running || deepArmed)
    return () => setDiving(false)
  }, [running, deepArmed, setDiving])

  /**
   * The user switched tabs / apps mid-dive. We cannot stop them leaving the
   * browser, but we can make it count: the clock stops at the moment of the
   * breach and, if the penalty is on, a few pearls are lost.
   */
  useEffect(() => {
    if (!strictRunning) return undefined
    const onVisibility = () => {
      if (document.visibilityState === 'visible') return
      setRunning(false)
      const lost = aqua.applyStrayPenalty()
      strayCountRef.current += 1
      setStray({ count: strayCountRef.current, lost, penalty: aqua.settings.penalty })
      if (aqua.settings.fullscreen) leaveQuiet()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [strictRunning, aqua])

  /**
   * Deep Dive Strict Mode. The clock is NOT paused when the user leaves — the
   * dive runs on the wall clock, and that is exactly what makes walking away
   * costly. The Page Visibility API only tells us they left; how long they were
   * gone is measured on the way back, and anything past the grace window marks
   * the dive interrupted and forfeits the +15% completion bonus.
   */
  useEffect(() => {
    if (!deepRunning) return undefined
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        awayAtRef.current = Date.now()
        return
      }
      const leftAt = awayAtRef.current
      awayAtRef.current = 0
      if (!leftAt) return
      const awayMs = Math.max(0, Date.now() - leftAt)
      const away = Math.max(0, Math.round(awayMs / 1000))
      setAwaySeconds(away)
      if (awayMs > STRICT_GRACE_MS) {
        interruptedRef.current = true
        setInterrupted(true)
        setStrictNotice({ kind: 'fail', away })
      } else {
        setStrictNotice({ kind: 'grace', away })
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [deepRunning])
  /**
   * Dropping out of fullscreen is the desktop equivalent of walking away from
   * the tab, so the screen lock treats it the same way: the clock stops and the
   * stray is counted. Only armed when the lock actually engaged.
   */
  useEffect(() => {
    if (!strictRunning || !aqua.settings.fullscreen) return undefined
    const onFsChange = () => {
      if (selfExitRef.current) return
      if (document.fullscreenElement) return
      if (!document.fullscreenEnabled) return
      setRunning(false)
      const lost = aqua.applyStrayPenalty()
      strayCountRef.current += 1
      setStray({ count: strayCountRef.current, lost, penalty: aqua.settings.penalty })
    }
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [strictRunning, aqua])

  useEffect(() => {
    if (!confirmOpen) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') setConfirmOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [confirmOpen])

  const started = remaining < total
  // the companion's mood follows the dive: it swims while you focus and
  // bursts into light the moment a session lands
  const petMood = celebrating
    ? 'celebrate'
    : running && modeId === 'focus'
    ? 'focusing'
    : 'idle'
  const completed = !running && remaining === 0
  const elapsedFraction = total > 0 ? Math.max(0, Math.min(1, (total - remaining) / total)) : 0
  const pendingFraction = completed ? 0 : elapsedFraction

  const start = () => {
    if (running) return
    setAlertPromptArmed(true)
    const base = remaining > 0 ? remaining : total
    finishedRef.current = false
    setRemaining(base)
    deadlineRef.current = Date.now() + base * 1000
    // a fresh dive starts a fresh stray count AND a clean strict record;
    // resuming keeps both
    if (base === total) {
      strayCountRef.current = 0
      interruptedRef.current = false
      setInterrupted(false)
      setAwaySeconds(0)
    }
    awayAtRef.current = 0
    setStrictNotice(null)
    setStray(null)
    // the tap itself is the user gesture fullscreen needs
    if (strictArmed && aqua.settings.fullscreen) enterFullscreen()
    setRunning(true)
  }

  const pause = () => {
    if (!running) return
    setRunning(false)
  }

  const resetToMode = () => {
    setRunning(false)
    setRemaining(total)
    finishedRef.current = false
  }

  const askGiveUp = () => {
    if (completed) {
      resetToMode()
      setToast({
        kind: 'calm',
        title: t('timer.toastAlreadyTitle'),
        body: t('timer.toastAlreadyBody'),
      })
      return
    }
    if (!running && remaining === total) {
      setToast({
        kind: 'calm',
        title: t('timer.toastNothingTitle'),
        body: t('timer.toastNothingBody'),
      })
      return
    }
    setConfirmOpen(true)
  }

  const confirmGiveUp = () => {
    const elapsedSeconds = total - remaining
    setConfirmOpen(false)
    setRunning(false)
    leaveQuiet()
    resetToMode()
    if (elapsedSeconds > 0 && !completed) aqua.logGiveUp(elapsedSeconds)
    setToast({
      kind: 'warn',
      title: t('timer.toastAbandonedTitle'),
      body: t('timer.toastAbandonedBody'),
    })
  }

  const pickMode = (id) => {
    if (id === modeId) return
    setRunning(false)
    if (strictArmed) leaveQuiet()
    finishedRef.current = false
    const next = MODES.find((m) => m.id === id)
    setModeId(id)
    setRemaining(next.minutes * 60)
  }

  // Esc leaves zen mode
  useEffect(() => {
    if (!zen) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') setZen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [zen, setZen])

  /* ---------- zen / deep focus: the ocean and the countdown, nothing else ---------- */
  if (zen) {
    return (
      <div
        data-scroll-root
        className="relative flex h-full w-full flex-col items-center justify-center overflow-y-auto px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] pt-[calc(1.5rem+env(safe-area-inset-top,0px))]"
      >
        <div className="ambient-radial anim-breathe pointer-events-none absolute inset-0 -z-10" />

        <button
          type="button"
          onClick={() => setZen(false)}
          aria-label={t('zen.exit')}
          title={t('zen.exit')}
          className="glass absolute end-4 top-[calc(1rem+env(safe-area-inset-top,0px))] z-20 flex h-10 w-10 items-center justify-center rounded-full text-cyan-50/45 transition hover:text-primary active:scale-95"
        >
          <Minimize2 size={16} />
        </button>

        {/* Deep Dive: the urgent neon banner that greets a returning diver */}
        {deepArmed && (
          <div className="w-full max-w-md">
            <StrictReturnBanner
              notice={strictNotice}
              t={t}
              onDismiss={() => setStrictNotice(null)}
            />
            {interrupted && !strictNotice && (
              <div className="strict-return strict-return--fail mb-4 flex w-full items-center gap-2.5 rounded-2xl border px-3 py-2">
                <ShieldAlert size={13} className="shrink-0 text-secondary" />
                <p className="min-w-0 text-[10px] leading-snug text-cyan-50/60">
                  {t('strict.interruptedSub', { n: awaySeconds })}
                </p>
              </div>
            )}
          </div>
        )}

        <p className="mb-3 text-[10px] uppercase tracking-[0.34em] text-cyan-50/30">{modeLabel}</p>

        <div className="w-full max-w-md">
          <OceanTimer
            remaining={remaining}
            total={total}
            running={running}
            restoration={aqua.restorePercent / 100}
            sessionProgress={pendingFraction}
            modeLabel={modeLabel}
            coralName={aqua.coralName}
          />
        </div>

        <button
          type="button"
          onClick={running ? pause : start}
          aria-label={running ? t('zen.pause') : t('zen.play')}
          className="btn-neon mt-7 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-r from-primary via-[#6BDCEA] to-[#48CAE4] text-[#04121F] transition hover:brightness-110 active:scale-95"
        >
          {running ? (
            <Pause size={22} strokeWidth={2.4} />
          ) : (
            <Play size={22} strokeWidth={2.4} />
          )}
        </button>
        <p className="mt-3 text-[10px] tracking-wide text-cyan-50/25">{t('zen.hint')}</p>

        {toast && (
          <div className="anim-fadeup glass mt-6 flex max-w-xs items-center gap-2.5 rounded-2xl px-3.5 py-2.5">
            <Sparkles size={14} className="shrink-0 text-primary" />
            <div className="min-w-0">
              <p className="text-[12px] font-semibold text-white">{toast.title}</p>
              <p className="text-[10px] leading-snug text-cyan-50/50">{toast.body}</p>
            </div>
          </div>
        )}

        <StrayWarning
          stray={stray}
          t={t}
          onResume={() => {
            setStray(null)
            start()
          }}
          onDismiss={() => setStray(null)}
        />
      </div>
    )
  }

  const sessionPercent =
    modeId === 'focus' ? (pendingFraction * mode.minutes * 100) / RESTORE_GOAL : 0
  const displayPercent = Math.max(0, Math.min(100, Math.round(aqua.restorePercent + sessionPercent)))
  const minutesToNext = Math.max(0, RESTORE_GOAL - aqua.intoCoral)
  const restoreTotal = aqua.restored * RESTORE_GOAL + aqua.intoCoral

  return (
    <div data-scroll-root className="h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-6xl px-4 pb-[calc(6.2rem+env(safe-area-inset-bottom,0px))] pt-5 md:px-8 md:pb-10 md:pt-8">
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-6">
          {/* ---------- center stage ---------- */}
          <section className="anim-fadeup">
            {/* Deep Dive: greeted on the way back from another tab or app */}
            {deepArmed && (
              <StrictReturnBanner
                notice={strictNotice}
                t={t}
                onDismiss={() => setStrictNotice(null)}
              />
            )}

            {/* Deep Dive guard, live while the strict dive is running */}
            {deepRunning && !interrupted && (
              <div className="strict-return strict-return--grace anim-fadeup mx-auto mb-4 flex w-full max-w-md items-center gap-2.5 rounded-2xl border px-3.5 py-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                  <Lock size={14} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="glow-cyan text-[11.5px] font-semibold">{t('strict.armed')}</p>
                  <p className="text-[10px] leading-snug text-cyan-50/50">
                    {t('strict.armedSub')}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-[#FFD166]/20 px-1.5 py-0.5 text-[9px] font-bold text-[#FFE6A8]">
                  +15%
                </span>
              </div>
            )}

            {/* the interrupted state sticks for the rest of the dive */}
            {interrupted && (
              <div className="strict-return strict-return--fail anim-fadeup mx-auto mb-4 flex w-full max-w-md items-center gap-2.5 rounded-2xl border px-3.5 py-2.5">
                <span className="strict-halo flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary/20 text-secondary">
                  <ShieldAlert size={14} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="glow-coral text-[11.5px] font-semibold">
                    {t('strict.interrupted')}
                  </p>
                  <p className="text-[10px] leading-snug text-cyan-50/50">
                    {t('strict.interruptedSub', { n: awaySeconds })}
                  </p>
                </div>
              </div>
            )}

            {/* legacy strict lockdown banner while the dive is protected */}
            {strictRunning && (
              <div className="lockdown-banner anim-fadeup mx-auto mb-4 flex w-full max-w-md items-center gap-2.5 rounded-2xl border border-secondary/40 bg-secondary/[0.08] px-3.5 py-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary/15 text-secondary">
                  <Lock size={14} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="glow-coral text-[11.5px] font-semibold">{t('lockdown.engaged')}</p>
                  <p className="text-[10px] leading-snug text-cyan-50/50">
                    {t('lockdown.engagedSub')}
                  </p>
                </div>
              </div>
            )}

            {/* mode selector + zen toggle */}
            <div className="mx-auto flex w-full max-w-md items-center gap-2">
              <div className="glass flex flex-1 gap-1 rounded-full p-1">
              {MODES.map((m) => {
                const active = m.id === modeId
                return (
                  <button
                    key={m.id}
                    onClick={() => pickMode(m.id)}
                    className={[
                      'flex-1 rounded-full px-2 py-2.5 text-[11px] font-medium transition-all duration-300 sm:text-xs',
                      active
                        ? 'is-glow-cyan bg-gradient-to-r from-primary to-[#7FE3F0] text-[#06162B]'
                        : 'text-cyan-50/55 hover:bg-white/5 hover:text-cyan-50',
                    ].join(' ')}
                  >
                    <span className="block leading-tight">{t(m.labelKey)}</span>
                    <span className={['text-[9px] tracking-wide', active ? 'text-[#06162B]/60' : 'text-cyan-50/35'].join(' ')}>
                      {m.caption}
                    </span>
                  </button>
                )
              })}
              </div>

              <button
                type="button"
                onClick={() => setZen(true)}
                aria-label={t('zen.enter')}
                title={t('zen.enter')}
                className="glass flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-cyan-50/55 transition hover:border-primary/40 hover:text-primary active:scale-95"
              >
                <Maximize2 size={16} />
              </button>
            </div>

            {/* Deep Dive Strict Mode — armed before the dive, never mid-dive */}
            {modeId === 'focus' && (
              <button
                type="button"
                role="switch"
                aria-checked={aqua.settings.deepDive}
                aria-label={t('strict.toggle')}
                disabled={started}
                onClick={() => {
                  if (started) return
                  aqua.setSetting('deepDive', !aqua.settings.deepDive)
                }}
                className={[
                  'mx-auto mt-3 flex w-full max-w-md items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-start transition',
                  aqua.settings.deepDive
                    ? 'strict-arm strict-arm--on glass'
                    : 'strict-arm border-white/10 bg-white/[0.03]',
                  started
                    ? 'cursor-not-allowed opacity-55'
                    : 'hover:border-primary/40 active:scale-[0.995]',
                ].join(' ')}
              >
                <span
                  className={[
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition',
                    aqua.settings.deepDive
                      ? 'bg-primary/20 text-primary'
                      : 'bg-white/[0.06] text-cyan-50/45',
                  ].join(' ')}
                >
                  <ShieldCheck size={15} />
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className={[
                      'block text-[12px] font-semibold leading-tight',
                      aqua.settings.deepDive ? 'glow-cyan' : 'text-cyan-50/80',
                    ].join(' ')}
                  >
                    {t('strict.toggle')}
                  </span>
                  <span className="mt-0.5 block text-[10px] leading-snug text-cyan-50/45">
                    {started ? t('strict.lockedHint') : t('strict.toggleSub')}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-1.5">
                  <span
                    className={[
                      'rounded-full px-1.5 py-0.5 text-[9px] font-bold',
                      aqua.settings.deepDive
                        ? 'bg-[#FFD166]/20 text-[#FFE6A8]'
                        : 'bg-white/[0.06] text-cyan-50/35',
                    ].join(' ')}
                  >
                    +15%
                  </span>
                  <span
                    className={[
                      'relative block h-5 w-9 rounded-full transition-colors duration-300',
                      aqua.settings.deepDive ? 'bg-primary/60' : 'bg-white/15',
                    ].join(' ')}
                  >
                    <span
                      className="absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all duration-300"
                      style={{
                        insetInlineStart: aqua.settings.deepDive ? '1.15rem' : '2px',
                        boxShadow: aqua.settings.deepDive
                          ? '0 0 10px rgb(var(--color-primary) / 0.9)'
                          : 'none',
                      }}
                    />
                  </span>
                </span>
              </button>
            )}

            {/* timer */}
            <div className="mt-6 md:mt-8">
              <OceanTimer
                remaining={remaining}
                total={total}
                running={running}
                restoration={aqua.restorePercent / 100}
                sessionProgress={pendingFraction}
                modeLabel={modeLabel}
                coralName={aqua.coralName}
              />
            </div>

            {/* Leo the companion — reacts to whether you are diving */}
            <ReefCompanion mood={petMood} />

            {/* linked session task */}
            {aqua.activeTask && (
              <div className="mt-4 flex justify-center">
                <span className="glass-soft flex max-w-[85%] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] text-cyan-50/65">
                  <Crosshair size={11} className="shrink-0 text-primary" />
                  <span className="truncate">{aqua.activeTask.text}</span>
                </span>
              </div>
            )}

            {/* controls */}
            <div className="mx-auto mt-6 flex max-w-md items-stretch gap-2.5 md:mt-8">
              <button
                onClick={running ? pause : start}
                className="btn-neon group relative flex-1 overflow-hidden rounded-2xl bg-gradient-to-r from-primary via-[#6BDCEA] to-[#48CAE4] px-5 py-3.5 text-sm font-semibold text-[#04121F] transition-all duration-200 hover:brightness-110 active:scale-[0.985]"
              >
                <span className="relative z-10 flex items-center justify-center gap-2">
                  {running ? <Pause size={17} strokeWidth={2.4} /> : <Play size={17} strokeWidth={2.4} />}
                  {running ? t('timer.pause') : started && remaining > 0 ? t('timer.resume') : t('timer.start')}
                </span>
                <span className="sheen pointer-events-none absolute inset-0 opacity-40" />
              </button>

              <button
                onClick={askGiveUp}
                disabled={!running && remaining === total}
                className="rounded-2xl border border-secondary/35 bg-secondary/10 px-4 py-3.5 text-sm font-medium text-secondary/90 transition hover:bg-secondary/20 active:scale-[0.985] disabled:cursor-not-allowed disabled:border-white/10 disabled:bg-white/[0.03] disabled:text-cyan-50/25 md:px-5"
              >
                {t('timer.giveUp')}
              </button>
            </div>

            {/* the free tier's quiet sponsor card — only on a landed dive,
                never while a clock runs or Deep Dive strict mode is armed */}
            {completed && !deepArmed && (
              <AdBanner
                variant="card"
                slot="session-complete"
                onUpgrade={() => setPremiumOpen(true)}
              />
            )}

            {/* restoration progress */}
            <div className="mx-auto mt-5 max-w-md">
              <div className="mb-2 flex items-end justify-between gap-3 text-[11px]">
                <span className="uppercase tracking-[0.16em] text-cyan-50/50">
                  {t('timer.restoration')}
                </span>
                <span className="glow-mint tabnum shrink-0 font-semibold">{displayPercent}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full border border-white/10 bg-white/[0.06]">
                <div
                  className="relative h-full rounded-full bg-gradient-to-r from-primary via-[#8FE9F2] to-secondary transition-all duration-700 ease-out"
                  style={{ width: `${Math.max(displayPercent, 2)}%` }}
                >
                  <span className="sheen absolute inset-0 rounded-full opacity-60" />
                </div>
              </div>
              <p className="mt-2 flex items-start gap-1.5 text-[11px] text-cyan-50/40">
                <Info size={11} className="mt-0.5 shrink-0" />
                {t('timer.minutesToNext', { n: minutesToNext, coral: aqua.coralName })}
              </p>
            </div>

            {/* three promises that renew every midnight */}
            <DailyQuests />

            {/* one-time offer to turn on completion alerts — held back while a
                dive is running so nothing interrupts the session */}
            {!running && !strictRunning && (
              <NotifyPrompt armed={alertPromptArmed && modeId === 'focus'} />
            )}

            {/* session tasks */}
            <TaskPanel />

            {/* collapsible ambient audio */}
            <AmbientPanel />

            {/* the lifetime tier — a quiet gold card under the tools */}
            {!aqua.premium && (
              <button
                type="button"
                onClick={() => setPremiumOpen(true)}
                className="premium-card anim-fadeup mt-4 flex w-full items-center gap-3 overflow-hidden rounded-2xl px-3.5 py-3 text-left transition hover:brightness-110 active:scale-[0.99]"
                style={{ animationDelay: '160ms' }}
              >
                <span className="badge-glow-gold flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FFD166]/20 text-[#FFE6A8]">
                  <Crown size={17} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="glow-gold block truncate text-[12.5px] font-semibold">
                    {t('premium.banner')}
                  </span>
                  <span className="mt-0.5 block text-[10.5px] leading-snug text-cyan-50/50">
                    {t('premium.bannerSub')}
                  </span>
                </span>
                <Sparkles size={15} className="shrink-0 text-[#FFD166]" />
              </button>
            )}
          </section>

          {/* ---------- side column ---------- */}
          <aside className="anim-fadeup grid gap-3.5 sm:grid-cols-2 lg:grid-cols-1" style={{ animationDelay: '120ms' }}>
            <div className="glass card-glow rounded-3xl p-4">
              <div className="flex items-center justify-between">
                <p className="text-[10px] uppercase tracking-[0.2em] text-cyan-50/40">{t('timer.today')}</p>
                <span className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setAnalyticsOpen(true)}
                    aria-label={t('analytics.open')}
                    title={t('analytics.open')}
                    className="flex h-7 w-7 items-center justify-center rounded-full text-cyan-50/45 transition hover:text-primary active:scale-95"
                  >
                    <BarChart3 size={13} />
                  </button>
                  <Droplets size={14} className="text-primary/70" />
                </span>
              </div>
              <p className="glow-cyan tabnum mt-2 font-display text-3xl leading-none">
                {aqua.minutesToday}
                <span className="text-sm font-light text-cyan-50/45"> {t('common.min')}</span>
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-cyan-50/50">
                <span className="flex items-center gap-1">
                  <Fish size={12} className="text-primary/70" />
                  {t('timer.sessionsToday', { n: aqua.sessionsToday })}
                </span>
                <span className="flex items-center gap-1">
                  <Flame size={12} className="text-secondary/80" />
                  {t('timer.streakDays', { n: aqua.streak })}
                </span>
              </div>
            </div>

            <div className="glass card-glow rounded-3xl p-4">
              <div className="flex items-center justify-between">
                <p className="text-[10px] uppercase tracking-[0.2em] text-cyan-50/40">
                  {t('timer.restoredTotal')}
                </p>
                <Waves size={14} className="text-primary/70" />
              </div>
              <p className="glow-gold tabnum mt-2 font-display text-3xl leading-none">
                {Math.round(restoreTotal)}
                <span className="text-sm font-light text-cyan-50/45"> {t('common.min')}</span>
              </p>
              <div className="mt-3 flex flex-wrap gap-1">
                {aqua.corals.map((c) => (
                  <span
                    key={c.id}
                    className={[
                      'h-2 flex-1 rounded-full',
                      c.unlocked
                        ? 'bg-gradient-to-r from-primary/90 to-secondary/80'
                        : c.partial > 0
                        ? 'bg-primary/40'
                        : 'bg-white/10',
                    ].join(' ')}
                  />
                ))}
              </div>
              <p className="mt-2 flex flex-wrap items-center justify-between gap-1 text-[11px] text-cyan-50/40">
                <span>{t('timer.reefsAlive', { n: aqua.restored })}</span>
                <span className="text-primary/60">
                  {t('timer.residents', { a: aqua.speciesUnlocked, b: aqua.speciesTotal })}
                </span>
              </p>
            </div>

            <div className="glass card-glow rounded-3xl p-4 sm:col-span-2 lg:col-span-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] uppercase tracking-[0.2em] text-cyan-50/40">
                  {t('timer.recentDives')}
                </p>
                {aqua.polluted > 0 && (
                  <span className="shrink-0 text-[10px] text-secondary/60">
                    {t('timer.abandoned', { n: aqua.polluted })}
                  </span>
                )}
              </div>
              {aqua.sessions.length === 0 ? (
                <p className="mt-3 rounded-xl bg-white/[0.03] px-3 py-4 text-center text-[11px] text-cyan-50/35">
                  {t('timer.noDives')}
                </p>
              ) : (
                <ul className="mt-2.5 space-y-1.5">
                  {aqua.sessions.slice(0, 4).map((s) => (
                    <li
                      key={s.id}
                      className="flex items-center justify-between gap-2 rounded-xl px-2 py-1.5 text-[12px] text-cyan-50/70 odd:bg-white/[0.03]"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <Waves size={12} className="shrink-0 text-primary/60" />
                        <span className="min-w-0 truncate">
                          {s.minutes} {t('common.min')}
                          {s.task ? (
                            <span className="text-cyan-50/35"> · {s.task}</span>
                          ) : (
                            ` ${t('timer.focusWord')}`
                          )}
                        </span>
                      </span>
                      <span className="tabnum shrink-0 text-cyan-50/35">
                        {new Date(s.at).toLocaleDateString(lang, { month: 'short', day: 'numeric' })}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        </div>

        {/* the free tier's slim sponsor bar — the last thing on the dashboard,
            held back mid-dive, in Deep Dive mode, and on a landed dive (the
            session-complete card owns that moment) */}
        {!running && !deepArmed && !completed && (
          <AdBanner
            variant="bar"
            slot="dashboard-bottom"
            onUpgrade={() => setPremiumOpen(true)}
          />
        )}
      </div>

      {/* straying from the reef — strict mode only */}
      <StrayWarning
        stray={stray}
        t={t}
        onResume={() => {
          setStray(null)
          start()
        }}
        onDismiss={() => setStray(null)}
      />

      {/* weekly bars + heatmap in a neon sheet */}
      <AnalyticsModal
        open={analyticsOpen}
        onClose={() => setAnalyticsOpen(false)}
        onOpenPremium={() => setPremiumOpen(true)}
      />

      {/* the lifetime tier */}
      <PremiumModal open={premiumOpen} onClose={() => setPremiumOpen(false)} />

      {/* give up confirmation */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-[#04091A]/70 px-4 pb-4 backdrop-blur-sm md:items-center md:pb-0"
          style={{ height: 'var(--visual-height, 100dvh)' }}
          onClick={() => setConfirmOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="giveup-title"
            onClick={(e) => e.stopPropagation()}
            className="anim-fadeup glass w-full max-w-sm overflow-y-auto rounded-3xl p-5"
            style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 2rem)' }}
          >
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-secondary/15 text-secondary">
                <AlertTriangle size={18} />
              </span>
              <div>
                <h2 id="giveup-title" className="font-display text-lg text-white">
                  {t('timer.giveUpTitle')}
                </h2>
                <p className="mt-1 text-[12px] leading-relaxed text-cyan-50/55">
                  {t('timer.giveUpBody')}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <button
                onClick={() => setConfirmOpen(false)}
                className="flex-1 rounded-2xl bg-gradient-to-r from-primary to-[#7FE3F0] px-4 py-3 text-[13px] font-semibold text-[#04121F] transition hover:brightness-110 active:scale-[0.985]"
              >
                {t('timer.keepFocusing')}
              </button>
              <button
                onClick={confirmGiveUp}
                className="flex-1 rounded-2xl border border-secondary/40 bg-secondary/10 px-4 py-3 text-[13px] font-medium text-secondary transition hover:bg-secondary/20 active:scale-[0.985]"
              >
                {t('timer.giveUpConfirm')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* toast */}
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
                <AlertTriangle size={16} className="text-secondary" />
              ) : toast.kind === 'success' ? (
                <Sparkles size={16} className="text-primary" />
              ) : (
                <Fish size={16} className="text-primary" />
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
