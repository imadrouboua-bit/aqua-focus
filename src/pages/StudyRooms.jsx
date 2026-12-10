import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Users, Lock, Globe, LogIn, Waves, Copy, Check, Sparkles, ArrowLeft, Loader2,
  Droplets, Plus, Minus, Crown, Radio, Fish, X,
} from 'lucide-react'
import OceanTimer from '../components/OceanTimer'
import { useLiveShared } from '../lib/useLive'
import { useAqua } from '../hooks/useAqua'
import { useI18n } from '../hooks/useI18n'
import { playPearlChime } from '../hooks/useChime'
import {
  POD_COLLECTION, POD_BONUS, POD_PLANS, MIN_CAPACITY, MAX_CAPACITY,
  usePod, createPod, findPod, normalizeCode, planOf,
} from '../hooks/usePod'

const NAME_KEY = 'aquafocus.pods.name.v1'
const MEMBER_KEY = 'aquafocus.pods.me.v1'
const LOGGED_KEY = 'aquafocus.pods.logged.v1'

function readString(key) {
  try {
    return localStorage.getItem(key) || ''
  } catch {
    return ''
  }
}

function writeString(key, value) {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* private mode — the value lasts this visit */
  }
}

function deviceMemberId() {
  let id = readString(MEMBER_KEY)
  if (!id) {
    id = `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`
    writeString(MEMBER_KEY, id)
  }
  return id
}

function readLogged() {
  try {
    const raw = JSON.parse(localStorage.getItem(LOGGED_KEY) || '[]')
    return Array.isArray(raw) ? raw.filter((x) => typeof x === 'string') : []
  } catch {
    return []
  }
}

function rememberLogged(key) {
  try {
    localStorage.setItem(LOGGED_KEY, JSON.stringify([key, ...readLogged().filter((k) => k !== key)].slice(0, 60)))
  } catch {
    /* ignore */
  }
}

const REACTIONS = [
  { key: 'keep', icon: '🐬', labelKey: 'rooms.reactKeep' },
  { key: 'great', icon: '✨', labelKey: 'rooms.reactGreat' },
  { key: 'breathe', icon: '🫧', labelKey: 'rooms.reactBreathe' },
  { key: 'almost', icon: '🌊', labelKey: 'rooms.reactAlmost' },
]

const STATUS_KEY = {
  focus: 'rooms.stFocus',
  break: 'rooms.stBreak',
  done: 'rooms.stDone',
  ready: 'rooms.stIdle',
}

/* ============================================================
   The pod itself — synced clock, divers, quick encouragement
   ============================================================ */

function PodRoom({ code, profile, onExit }) {
  const aqua = useAqua()
  const { t } = useI18n()
  const pod = usePod({ code, profile })
  const [toast, setToast] = useState(null)
  const [copied, setCopied] = useState(false)
  const [floats, setFloats] = useState([])
  const seenRef = useRef(new Map())
  const timersRef = useRef([])
  const loggedRef = useRef('')

  const plan = planOf(pod.room && pod.room.planId)
  const timer = pod.timer
  const others = pod.users.filter((u) => u.memberId !== profile.memberId)
  const groupActive = pod.users.length >= 2

  /* ---------- encouragement stickers floating up ---------- */
  useEffect(() => {
    const fresh = []
    pod.users.forEach((u) => {
      const r = u.reaction
      if (!r || !r.key || !r.at) return
      const who = u.memberId || u.userId || u.name || 'diver'
      const stamp = String(r.n || r.at)
      if (seenRef.current.get(who) === stamp) return
      seenRef.current.set(who, stamp)
      if (Date.now() - Number(r.at) > 8000) return
      fresh.push({ id: `${who}:${stamp}`, key: r.key, name: u.name || '' })
    })
    if (!fresh.length) return
    setFloats((list) => [...list.slice(-4), ...fresh])
    fresh.forEach((f) => {
      const id = setTimeout(() => {
        setFloats((list) => list.filter((x) => x.id !== f.id))
      }, 3800)
      timersRef.current.push(id)
    })
  }, [pod.users])

  useEffect(
    () => () => {
      timersRef.current.forEach((id) => clearTimeout(id))
      timersRef.current = []
    },
    []
  )

  /* ---------- a finished group dive pays every diver inside ---------- */
  useEffect(() => {
    if (!pod.room) return
    if (timer.phase !== 'focus' || timer.remaining > 0 || !timer.sessionKey) return
    const key = `${code}:${timer.sessionKey}`
    if (loggedRef.current === key) return
    if (readLogged().indexOf(key) !== -1) {
      loggedRef.current = key
      return
    }
    // only a diver who was in the pod for at least half the dive is credited
    const dwell = Date.now() - pod.joinedAt
    if (dwell < (plan.focus * 60000) / 2) return
    loggedRef.current = key
    rememberLogged(key)
    const bonus = groupActive ? POD_BONUS : 0
    const result = aqua.logFocus(plan.focus, { bonus })
    playPearlChime(aqua.settings.sound)
    setToast({
      title: t('rooms.sessionTitle'),
      body: bonus
        ? t('rooms.sessionBody', { pearls: result.pearls, min: plan.focus })
        : t('rooms.sessionSolo'),
      bonus: bonus > 0,
    })
  }, [pod.room, pod.joinedAt, timer.phase, timer.remaining, timer.sessionKey, code, plan.focus, groupActive, aqua, t])

  useEffect(() => {
    if (!toast) return undefined
    const id = setTimeout(() => setToast(null), 6000)
    return () => clearTimeout(id)
  }, [toast])

  const copyCode = useCallback(async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(code)
      } else {
        const el = document.createElement('textarea')
        el.value = code
        el.setAttribute('readonly', '')
        el.style.position = 'fixed'
        el.style.opacity = '0'
        document.body.appendChild(el)
        el.select()
        document.execCommand('copy')
        document.body.removeChild(el)
      }
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }, [code])

  const leave = async () => {
    if (pod.isHost) await pod.close()
    onExit()
  }

  const head = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <button
        type="button"
        onClick={leave}
        className="glass inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3.5 text-[12px] font-medium text-cyan-50/65 transition hover:text-primary active:scale-95"
      >
        <ArrowLeft size={14} className="rtl:rotate-180" />
        {t('rooms.leave')}
      </button>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={copyCode}
          className="glass inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3.5 text-[12px] font-semibold text-cyan-50/75 transition hover:text-primary active:scale-95"
        >
          {copied ? <Check size={13} className="text-primary" /> : <Copy size={13} />}
          <span dir="ltr" className="tabnum tracking-[0.18em]">{code}</span>
        </button>
        <span className="glass-soft inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[10.5px] text-cyan-50/50">
          <Users size={11} className="text-primary/70" />
          {pod.users.length}/{pod.room ? pod.room.capacity : '—'}
        </span>
      </div>
    </div>
  )

  if (pod.loading) {
    return (
      <div data-scroll-root className="flex h-full items-center justify-center px-6">
        <div className="flex items-center gap-2 text-[12px] text-cyan-50/50">
          <Loader2 size={16} className="animate-spin text-primary" />
          {t('rooms.joining')}
        </div>
      </div>
    )
  }

  if (pod.missing || !pod.room) {
    return (
      <div data-scroll-root className="h-full overflow-y-auto">
        <div className="mx-auto w-full max-w-md px-4 pb-[calc(6.2rem+env(safe-area-inset-bottom,0px))] pt-8">
          <div className="glass card-glow rounded-3xl p-6 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-secondary/15 text-secondary">
              <Lock size={20} />
            </span>
            <h2 className="glow-coral mt-3 font-display text-lg">{t('rooms.missingTitle')}</h2>
            <p className="mt-1.5 text-[12px] leading-relaxed text-cyan-50/55">{t('rooms.errMissing')}</p>
            <button
              type="button"
              onClick={onExit}
              className="btn-neon mt-4 w-full rounded-2xl bg-gradient-to-r from-primary to-[#7FE3F0] px-4 py-3 text-[13px] font-semibold text-[#04121F] transition hover:brightness-110 active:scale-[0.98]"
            >
              {t('rooms.backLobby')}
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div data-scroll-root className="h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-6xl px-4 pb-[calc(6.2rem+env(safe-area-inset-bottom,0px))] pt-5 md:px-8 md:pb-10 md:pt-7">
        {head}

        <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1fr)_336px] lg:items-start">
          {/* ---------- the synced clock ---------- */}
          <section className="anim-fadeup">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="neon-title min-w-0 flex-1 truncate font-display text-xl font-light md:text-2xl">
                {pod.room.name}
              </h1>
              {pod.isHost && (
                <span className="glow-gold inline-flex items-center gap-1 rounded-full border border-[#FFD166]/35 bg-[#FFD166]/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em]">
                  <Crown size={11} />
                  {t('rooms.hostBadge')}
                </span>
              )}
              <span className="glass-soft inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] text-cyan-50/55">
                {pod.room.isPublic === false ? <Lock size={10} /> : <Globe size={10} />}
                {pod.room.isPublic === false ? t('rooms.privateTag') : t('rooms.publicTag')}
              </span>
              <span className="glass-soft tabnum inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] text-cyan-50/55">
                <span dir="ltr">{plan.focus}/{plan.rest}</span>
              </span>
            </div>

            <div className="relative mt-5 md:mt-6">
              <OceanTimer
                remaining={timer.remaining}
                total={timer.total}
                running={timer.running}
                restoration={aqua.restorePercent / 100}
                sessionProgress={timer.total > 0 ? 1 - timer.remaining / timer.total : 0}
                modeLabel={timer.phase === 'break' ? t('rooms.phaseBreak') : t('rooms.phaseFocus')}
                coralName={aqua.coralName}
              />

              {/* encouragement stickers rise out of the timer */}
              <div className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center">
                <div className="relative h-24 w-full max-w-sm">
                  {floats.map((f, i) => {
                    const preset = REACTIONS.find((r) => r.key === f.key)
                    return (
                      <span
                        key={f.id}
                        className="pod-sticker absolute bottom-0 flex items-center gap-1.5 rounded-full border border-primary/40 bg-[#071426]/90 px-2.5 py-1 text-[11px] text-cyan-50 shadow-[0_0_18px_rgb(var(--color-primary)/0.35)]"
                        style={{ left: `${8 + ((i + f.id.length) % 5) * 18}%` }}
                      >
                        <span aria-hidden="true">{preset ? preset.icon : '🐬'}</span>
                        <span className="max-w-[130px] truncate">
                          {preset ? t(preset.labelKey) : ''}
                        </span>
                      </span>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* host controls / waiting */}
            <div className="mx-auto mt-5 w-full max-w-md">
              {pod.full ? (
                <div className="rounded-2xl border border-secondary/40 bg-secondary/10 px-4 py-3 text-center text-[12px] text-secondary/90">
                  {t('rooms.errFull', { n: pod.room.capacity })}
                </div>
              ) : pod.isHost ? (
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={timer.running ? pod.pause : pod.start}
                    className="btn-neon relative overflow-hidden rounded-2xl bg-gradient-to-r from-primary via-[#6BDCEA] to-[#48CAE4] px-5 py-3.5 text-sm font-semibold text-[#04121F] transition hover:brightness-110 active:scale-[0.985]"
                  >
                    <span className="relative z-10 flex items-center justify-center gap-2">
                      <Radio size={16} strokeWidth={2.3} />
                      {timer.running
                        ? t('rooms.pause')
                        : timer.remaining > 0 && timer.remaining < timer.total
                        ? t('rooms.resume')
                        : t('rooms.start')}
                    </span>
                  </button>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={pod.reset}
                      className="flex-1 rounded-2xl border border-white/12 bg-white/[0.04] px-3 py-2.5 text-[12px] font-medium text-cyan-50/65 transition hover:bg-white/10 active:scale-[0.98]"
                    >
                      {t('rooms.reset')}
                    </button>
                    <p className="flex min-w-0 flex-1 items-center gap-1.5 text-[10.5px] leading-snug text-cyan-50/35">
                      <Lock size={11} className="shrink-0" />
                      {t('rooms.closeNote')}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="glass-soft flex items-start gap-2.5 rounded-2xl px-3.5 py-3">
                  <Waves size={15} className="mt-0.5 shrink-0 text-primary" />
                  <div className="min-w-0">
                    <p className="text-[12px] font-medium text-cyan-50/80">{t('rooms.hostWait')}</p>
                    <p className="mt-0.5 text-[10.5px] leading-snug text-cyan-50/45">{t('rooms.hostWaitSub')}</p>
                  </div>
                </div>
              )}
            </div>

            {/* quick encouragement */}
            <div className="mx-auto mt-5 w-full max-w-md">
              <p className="mb-2 text-[10px] uppercase tracking-[0.2em] text-cyan-50/40">
                {t('rooms.reactions')}
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {REACTIONS.map((r) => (
                  <button
                    key={r.key}
                    type="button"
                    onClick={() => pod.sendReaction(r.key)}
                    className="pod-react flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-2xl px-2 py-2 text-[10.5px] font-medium text-cyan-50/70 transition hover:text-white active:scale-95"
                  >
                    <span className="text-[15px]" aria-hidden="true">{r.icon}</span>
                    <span className="text-center leading-tight">{t(r.labelKey)}</span>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* ---------- the reef the divers share ---------- */}
          <aside className="anim-fadeup grid gap-3.5 sm:grid-cols-2 lg:grid-cols-1" style={{ animationDelay: '110ms' }}>
            <div className="glass card-glow rounded-3xl p-4">
              <div className="flex items-center justify-between">
                <p className="text-[10px] uppercase tracking-[0.2em] text-cyan-50/40">
                  {t('rooms.participants')}
                </p>
                <span className="flex items-center gap-1 text-[10px] text-primary/70">
                  <span className="pod-live h-1.5 w-1.5 rounded-full bg-primary" />
                  {pod.users.length}
                </span>
              </div>

              <div className="pod-basin mt-3 rounded-2xl p-2">
                <ul className="grid grid-cols-2 gap-2">
                  {pod.users.length === 0 && (
                    <li className="col-span-2 py-4 text-center text-[11px] text-cyan-50/35">
                      {t('rooms.joining')}
                    </li>
                  )}
                  {pod.users.map((u) => {
                    const mine = u.memberId === profile.memberId
                    const level = Number(u.petLevel) || 1
                    const glow = Math.min(1, Math.max(0, (level - 1) / 4))
                    const st = STATUS_KEY[u.status] || 'rooms.stIdle'
                    const host = u.name === pod.room.hostName
                    return (
                      <li
                        key={u.memberId || u.userId || u.name}
                        className="pod-diver flex min-w-0 flex-col items-center gap-1 rounded-xl px-1.5 py-2 text-center"
                      >
                        <span
                          className="pod-avatar flex h-9 w-9 items-center justify-center rounded-full text-[15px]"
                          style={{ boxShadow: `0 0 ${6 + glow * 16}px rgb(var(--color-primary) / ${0.3 + glow * 0.5})` }}
                          aria-hidden="true"
                        >
                          🐬
                        </span>
                        <span className="w-full truncate text-[11px] font-medium text-cyan-50/85">
                          {u.name || t('rooms.diverName')}
                          {mine && <span className="text-cyan-50/40"> · {t('rooms.you')}</span>}
                        </span>
                        <span className="text-[9px] text-cyan-50/40">{t('rooms.leoLevel', { n: level })}</span>
                        <span
                          className={[
                            'mt-0.5 max-w-full truncate rounded-full px-1.5 py-0.5 text-[9px] font-semibold',
                            u.status === 'focus'
                              ? 'bg-primary/15 text-primary'
                              : u.status === 'break'
                              ? 'bg-secondary/15 text-secondary'
                              : u.status === 'done'
                              ? 'bg-[#FFD166]/15 text-[#FFD166]'
                              : 'bg-white/[0.06] text-cyan-50/45',
                          ].join(' ')}
                        >
                          {t(st)}
                        </span>
                        {host && (
                          <span className="text-[8.5px] uppercase tracking-[0.14em] text-[#FFD166]/70">
                            {t('rooms.hostBadge')}
                          </span>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </div>

              <p className="mt-2.5 flex items-start gap-1.5 text-[10.5px] leading-snug text-cyan-50/35">
                <Sparkles size={11} className="mt-0.5 shrink-0" />
                {t('rooms.invite')}
              </p>
            </div>

            <div
              className={[
                'rounded-3xl border p-4 transition',
                groupActive
                  ? 'border-[#FFD166]/45 bg-[#FFD166]/[0.07]'
                  : 'border-white/10 bg-white/[0.03]',
              ].join(' ')}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="glow-gold flex items-center gap-1.5 text-[12px] font-semibold">
                  <Droplets size={13} />
                  {t('rooms.bonus')}
                </p>
                {groupActive && <Check size={13} className="text-[#FFD166]" />}
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-cyan-50/50">
                {t('rooms.bonusNote')}
              </p>
              {others.length > 0 && (
                <p className="mt-2 truncate text-[10px] text-cyan-50/35">
                  {t('rooms.hostedBy', { name: pod.room.hostName || '—' })}
                </p>
              )}
            </div>

            <div className="glass-soft flex items-start gap-2 rounded-2xl px-3.5 py-3 sm:col-span-2 lg:col-span-1">
              <Fish size={14} className="mt-0.5 shrink-0 text-primary/70" />
              <p className="text-[10.5px] leading-snug text-cyan-50/45">{t('rooms.syncNote')}</p>
            </div>
          </aside>
        </div>
      </div>

      {/* the pod dive landed */}
      {toast && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.4rem+env(safe-area-inset-bottom,0px))] z-40 flex justify-center px-4 md:bottom-8">
          <div className="anim-fadeup glass flex max-w-sm items-center gap-3 rounded-2xl px-4 py-3 shadow-xl">
            <div
              className={[
                'flex h-9 w-9 shrink-0 items-center justify-center rounded-full',
                toast.bonus ? 'bg-[#FFD166]/20 text-[#FFD166]' : 'bg-primary/20 text-primary',
              ].join(' ')}
            >
              {toast.bonus ? <Crown size={16} /> : <Sparkles size={16} />}
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-white">{toast.title}</p>
              <p className="text-[11px] leading-snug text-cyan-50/55">{toast.body}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/* ============================================================
   The lobby — open a pod, join with a code, browse live pods
   ============================================================ */

function PodLobby({ profile, onNameChange, onEnter }) {
  const { t } = useI18n()
  const { data: rows, loading } = useLiveShared(POD_COLLECTION, {
    filters: { status: 'live' },
    order: '-createdAt',
    limit: 40,
  })
  const [podName, setPodName] = useState('')
  const [isPublic, setIsPublic] = useState(true)
  const [capacity, setCapacity] = useState(4)
  const [planId, setPlanId] = useState('25/5')
  const [joinCode, setJoinCode] = useState('')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')

  const publicPods = (rows || []).filter((r) => r.isPublic !== false)

  const onCreate = async () => {
    if (!podName.trim()) {
      setError(t('rooms.errName'))
      return
    }
    setBusy('create')
    setError('')
    const res = await createPod({
      name: podName,
      isPublic,
      capacity,
      planId,
      hostName: profile.name,
    })
    setBusy('')
    if (res.ok) onEnter(res.code)
    else setError(t('rooms.errCreate'))
  }

  const onJoin = async (raw) => {
    const code = normalizeCode(raw)
    if (code.length !== 6) {
      setError(t('rooms.errCode'))
      return
    }
    setBusy('join')
    setError('')
    const row = await findPod(code)
    setBusy('')
    if (!row) {
      setError(t('rooms.errCode'))
      return
    }
    onEnter(code)
  }

  return (
    <div data-scroll-root className="h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-6xl px-4 pb-[calc(6.2rem+env(safe-area-inset-bottom,0px))] pt-5 md:px-8 md:pb-10 md:pt-7">
        <header className="anim-fadeup">
          <p className="glow-cyan text-[9.5px] font-semibold uppercase tracking-[0.3em]">
            AquaFocus
          </p>
          <h1 className="neon-title mt-1 font-display text-2xl font-light md:text-3xl">
            {t('rooms.title')}
          </h1>
          <p className="mt-1.5 max-w-xl text-[12px] leading-relaxed text-cyan-50/50 md:text-[13px]">
            {t('rooms.subtitle')}
          </p>
        </header>

        {/* your diver name */}
        <div className="glass anim-fadeup mt-4 flex flex-col gap-2 rounded-2xl px-3.5 py-3 sm:flex-row sm:items-center" style={{ animationDelay: '60ms' }}>
          <label htmlFor="pod-name" className="text-[10.5px] uppercase tracking-[0.16em] text-cyan-50/40">
            {t('rooms.yourName')}
          </label>
          <input
            id="pod-name"
            value={profile.name}
            onChange={(e) => onNameChange(e.target.value.slice(0, 24))}
            placeholder={t('rooms.diverName')}
            className="min-h-[40px] w-full flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-[13px] text-cyan-50 outline-none transition placeholder:text-cyan-50/25 focus:border-primary/50"
          />
          <span className="text-[10px] leading-snug text-cyan-50/30">{t('rooms.yourNameHint')}</span>
        </div>

        {error && (
          <div className="anim-fadeup mt-3 flex items-center gap-2 rounded-2xl border border-secondary/40 bg-secondary/10 px-3.5 py-2.5">
            <X size={13} className="shrink-0 text-secondary" />
            <p className="text-[11.5px] text-secondary/90">{error}</p>
          </div>
        )}

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {/* ---------- open a pod ---------- */}
          <section className="glass card-glow anim-fadeup rounded-3xl p-4" style={{ animationDelay: '100ms' }}>
            <h2 className="flex items-center gap-2 font-display text-base text-white">
              <Plus size={15} className="text-primary" />
              {t('rooms.createTitle')}
            </h2>

            <label htmlFor="new-pod" className="mt-3 block text-[10px] uppercase tracking-[0.16em] text-cyan-50/40">
              {t('rooms.nameLabel')}
            </label>
            <input
              id="new-pod"
              value={podName}
              onChange={(e) => setPodName(e.target.value.slice(0, 40))}
              placeholder={t('rooms.namePlaceholder')}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 text-[13px] text-cyan-50 outline-none transition placeholder:text-cyan-50/25 focus:border-primary/50"
            />

            <p className="mt-3 text-[10px] uppercase tracking-[0.16em] text-cyan-50/40">
              {t('rooms.planLabel')}
            </p>
            <div className="mt-1.5 flex gap-2">
              {Object.keys(POD_PLANS).map((id) => {
                const active = planId === id
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPlanId(id)}
                    className={[
                      'min-h-[44px] flex-1 rounded-xl text-[12px] font-medium transition active:scale-[0.98]',
                      active
                        ? 'is-glow-cyan bg-gradient-to-r from-primary to-[#7FE3F0] text-[#06162B]'
                        : 'border border-white/10 bg-white/[0.04] text-cyan-50/60 hover:bg-white/[0.08]',
                    ].join(' ')}
                  >
                    <span dir="ltr" className="tabnum">
                      {POD_PLANS[id].focus} / {POD_PLANS[id].rest}
                    </span>
                  </button>
                )
              })}
            </div>

            <p className="mt-3 text-[10px] uppercase tracking-[0.16em] text-cyan-50/40">
              {t('rooms.capacityLabel')}
            </p>
            <div className="mt-1.5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCapacity((c) => Math.max(MIN_CAPACITY, c - 1))}
                aria-label="-"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-cyan-50/65 transition hover:bg-white/10 active:scale-95"
              >
                <Minus size={14} />
              </button>
              <span className="glow-cyan tabnum min-w-[64px] text-center font-display text-xl">
                {capacity}
              </span>
              <button
                type="button"
                onClick={() => setCapacity((c) => Math.min(MAX_CAPACITY, c + 1))}
                aria-label="+"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-cyan-50/65 transition hover:bg-white/10 active:scale-95"
              >
                <Plus size={14} />
              </button>
              <span className="text-[10.5px] text-cyan-50/30">{t('rooms.spots', { n: capacity })}</span>
            </div>

            <p className="mt-3 text-[10px] uppercase tracking-[0.16em] text-cyan-50/40">
              {t('rooms.visibilityLabel')}
            </p>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setIsPublic(true)}
                className={[
                  'min-h-[44px] rounded-xl px-2 text-[12px] font-medium transition active:scale-[0.98]',
                  isPublic
                    ? 'is-glow-cyan bg-primary/20 text-white'
                    : 'border border-white/10 bg-white/[0.04] text-cyan-50/55 hover:bg-white/[0.08]',
                ].join(' ')}
              >
                <span className="flex items-center justify-center gap-1.5">
                  <Globe size={12} />
                  {t('rooms.public')}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setIsPublic(false)}
                className={[
                  'min-h-[44px] rounded-xl px-2 text-[12px] font-medium transition active:scale-[0.98]',
                  !isPublic
                    ? 'is-glow-cyan bg-primary/20 text-white'
                    : 'border border-white/10 bg-white/[0.04] text-cyan-50/55 hover:bg-white/[0.08]',
                ].join(' ')}
              >
                <span className="flex items-center justify-center gap-1.5">
                  <Lock size={12} />
                  {t('rooms.private')}
                </span>
              </button>
            </div>
            <p className="mt-1.5 text-[10.5px] leading-snug text-cyan-50/35">
              {isPublic ? t('rooms.publicNote') : t('rooms.privateNote')}
            </p>

            <button
              type="button"
              onClick={onCreate}
              disabled={busy === 'create'}
              className="btn-neon mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-primary via-[#6BDCEA] to-[#48CAE4] px-4 py-3 text-[13px] font-semibold text-[#04121F] transition hover:brightness-110 active:scale-[0.985] disabled:opacity-60"
            >
              {busy === 'create' ? <Loader2 size={15} className="animate-spin" /> : <Waves size={15} />}
              {busy === 'create' ? t('rooms.creating') : t('rooms.create')}
            </button>
          </section>

          {/* ---------- join with a code + live pods ---------- */}
          <div className="grid gap-4">
            <section className="glass card-glow anim-fadeup rounded-3xl p-4" style={{ animationDelay: '150ms' }}>
              <h2 className="flex items-center gap-2 font-display text-base text-white">
                <LogIn size={15} className="text-primary" />
                {t('rooms.joinTitle')}
              </h2>
              <form
                className="mt-3 flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault()
                  onJoin(joinCode)
                }}
              >
                <input
                  value={joinCode}
                  onChange={(e) => setJoinCode(normalizeCode(e.target.value))}
                  placeholder={t('rooms.codePlaceholder')}
                  dir="ltr"
                  aria-label={t('rooms.codePlaceholder')}
                  maxLength={6}
                  className="tabnum min-h-[44px] min-w-0 flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-center text-[15px] font-semibold uppercase tracking-[0.28em] text-cyan-50 outline-none transition placeholder:tracking-[0.18em] placeholder:text-cyan-50/25 focus:border-primary/50"
                />
                <button
                  type="submit"
                  disabled={busy === 'join'}
                  className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-primary/40 bg-primary/15 px-4 text-[12.5px] font-semibold text-primary transition hover:bg-primary/25 active:scale-95 disabled:opacity-60"
                >
                  {busy === 'join' ? <Loader2 size={14} className="animate-spin" /> : <LogIn size={14} />}
                  {t('rooms.join')}
                </button>
              </form>
            </section>

            <section className="glass card-glow anim-fadeup rounded-3xl p-4" style={{ animationDelay: '200ms' }}>
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-base text-white">
                  <Radio size={15} className="text-primary" />
                  {t('rooms.openTitle')}
                </h2>
                <span className="flex items-center gap-1 text-[10px] text-primary/70">
                  <span className="pod-live h-1.5 w-1.5 rounded-full bg-primary" />
                  {publicPods.length}
                </span>
              </div>

              {loading ? (
                <div className="mt-4 flex items-center justify-center py-6 text-cyan-50/35">
                  <Loader2 size={16} className="animate-spin" />
                </div>
              ) : publicPods.length === 0 ? (
                <div className="mt-3 rounded-2xl bg-white/[0.03] px-3 py-6 text-center">
                  <p className="text-[12px] font-medium text-cyan-50/60">{t('rooms.empty')}</p>
                  <p className="mt-1 text-[10.5px] leading-snug text-cyan-50/35">{t('rooms.emptySub')}</p>
                </div>
              ) : (
                <ul className="mt-3 space-y-2">
                  {publicPods.map((row) => {
                    const plan = planOf(row.planId)
                    return (
                      <li key={row.id}>
                        <button
                          type="button"
                          onClick={() => onEnter(row.id)}
                          className="pod-row flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-start transition hover:brightness-115 active:scale-[0.99]"
                        >
                          <span className="pod-avatar flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[14px]">
                            🐬
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[12.5px] font-semibold text-cyan-50/90">
                              {row.name}
                            </span>
                            <span className="mt-0.5 block truncate text-[10px] text-cyan-50/40">
                              {t('rooms.hostedBy', { name: row.hostName || '—' })}
                            </span>
                          </span>
                          <span className="flex shrink-0 flex-col items-end gap-0.5">
                            <span className="glass-soft tabnum rounded-full px-2 py-0.5 text-[9.5px] text-cyan-50/55">
                              <span dir="ltr">{plan.focus}/{plan.rest}</span>
                            </span>
                            <span className="text-[9px] text-cyan-50/35">
                              {t('rooms.spots', { n: row.capacity })}
                            </span>
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ============================================================
   Route — lobby or a pod, depending on the code in the URL
   ============================================================ */

export default function StudyRooms() {
  const { code: routeCode } = useParams()
  const navigate = useNavigate()
  const aqua = useAqua()
  const { t } = useI18n()
  const code = normalizeCode(routeCode)
  const [name, setName] = useState(() => readString(NAME_KEY) || aqua.accountName || '')
  const memberId = useRef(deviceMemberId()).current

  const setNameSaved = useCallback((value) => {
    setName(value)
    writeString(NAME_KEY, value)
  }, [])

  const profile = {
    name: name.trim() || '',
    memberId,
    petLevel: aqua.pet.level,
  }

  if (code && code.length === 6) {
    return (
      <PodRoom
        code={code}
        profile={{ ...profile, name: profile.name || t('rooms.diverName') }}
        onExit={() => navigate('/rooms')}
      />
    )
  }

  return (
    <PodLobby
      profile={profile}
      onNameChange={setNameSaved}
      onEnter={(next) => navigate(`/rooms/${next}`)}
    />
  )
}
