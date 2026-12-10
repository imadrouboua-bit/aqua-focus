import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { db } from '../lib/db'
import { realtime } from '../lib/realtime'

/**
 * Deep Sea Study Pods — one shared row per pod carries the name, the plan and
 * the synced clock; presence carries who is inside and how they are doing.
 * The countdown itself is never written every second: the host writes a start
 * time once and every device derives the same remaining seconds from it.
 */
export const POD_COLLECTION = 'study-rooms'
export const POD_BONUS = 0.2
export const MIN_CAPACITY = 2
export const MAX_CAPACITY = 10
// a pod row lives for half a day; past that nobody is diving in it any more
const POD_LIFETIME_MS = 12 * 60 * 60 * 1000

export const POD_PLANS = {
  '25/5': { id: '25/5', focus: 25, rest: 5 },
  '50/10': { id: '50/10', focus: 50, rest: 10 },
}

export function planOf(id) {
  return POD_PLANS[id] || POD_PLANS['25/5']
}

// no I, O, 0 or 1 — codes get read out loud and typed by hand
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function makeCode() {
  let out = ''
  for (let i = 0; i < 6; i += 1) {
    out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)]
  }
  return out
}

export function normalizeCode(raw) {
  return String(raw || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6)
}

/* ---------- which pods this device hosts ---------- */

const HOSTED_KEY = 'aquafocus.pods.hosted.v1'

function readHosted() {
  try {
    const raw = JSON.parse(localStorage.getItem(HOSTED_KEY) || '[]')
    return Array.isArray(raw) ? raw.filter((c) => typeof c === 'string') : []
  } catch {
    return []
  }
}

export function isHostedHere(code) {
  return !!code && readHosted().indexOf(code) !== -1
}

function rememberHosted(code) {
  try {
    const next = [code, ...readHosted().filter((c) => c !== code)].slice(0, 40)
    localStorage.setItem(HOSTED_KEY, JSON.stringify(next))
  } catch {
    /* private mode — the pod still works this visit */
  }
}

function forgetHosted(code) {
  try {
    localStorage.setItem(HOSTED_KEY, JSON.stringify(readHosted().filter((c) => c !== code)))
  } catch {
    /* ignore */
  }
}

/* ---------- the synced clock ---------- */

/** Everything the UI needs to draw the pod's clock, derived from one timestamp. */
export function readTimer(room, at) {
  const plan = planOf(room && room.planId)
  const saved = (room && room.timer) || {}
  const phase = saved.phase === 'break' ? 'break' : 'focus'
  const total = (phase === 'break' ? plan.rest : plan.focus) * 60
  const running = saved.running === true
  const endsAt = Number(saved.endsAt) || 0
  const paused = Number(saved.remainingSec)
  const raw = running && endsAt ? Math.ceil((endsAt - at) / 1000) : paused
  const remaining = Number.isFinite(raw) ? Math.max(0, Math.min(total, raw)) : total
  return {
    phase,
    total,
    running,
    remaining,
    sessionKey: saved.sessionKey || null,
    done: remaining <= 0,
  }
}

/* ---------- create / look up ---------- */

export async function createPod({ name, isPublic, capacity, planId, hostName }) {
  const clean = String(name || '').trim().slice(0, 40)
  if (!clean) return { ok: false, reason: 'name' }
  const plan = planOf(planId)
  const cap = Math.min(MAX_CAPACITY, Math.max(MIN_CAPACITY, Number(capacity) || 4))

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const code = makeCode()
    try {
      const taken = await db.getShared(POD_COLLECTION, code)
      if (taken) continue
      await db.insertShared(
        POD_COLLECTION,
        {
          code,
          name: clean,
          hostName: String(hostName || '').slice(0, 32) || 'Diver',
          isPublic: isPublic !== false,
          capacity: cap,
          planId: plan.id,
          status: 'live',
          timer: {
            phase: 'focus',
            running: false,
            endsAt: null,
            remainingSec: plan.focus * 60,
            sessionKey: null,
          },
        },
        code,
        { expiresAt: new Date(Date.now() + POD_LIFETIME_MS).toISOString() }
      )
      rememberHosted(code)
      return { ok: true, code }
    } catch (err) {
      // a clash on the id means the row appeared between our check and the
      // insert — try another code; anything else is a real failure
      if (attempt < 3) continue
      return { ok: false, reason: 'network', error: err }
    }
  }
  return { ok: false, reason: 'network' }
}

export async function findPod(rawCode) {
  const code = normalizeCode(rawCode)
  if (code.length !== 6) return null
  try {
    const row = await db.getShared(POD_COLLECTION, code)
    if (!row || row.status !== 'live') return null
    return row
  } catch {
    return null
  }
}

/* ---------- the live pod ---------- */

export function usePod({ code, profile }) {
  const [room, setRoom] = useState(null)
  const [loading, setLoading] = useState(Boolean(code))
  const [missing, setMissing] = useState(false)
  const [users, setUsers] = useState([])
  const [now, setNow] = useState(() => Date.now())
  const [full, setFull] = useState(false)

  const presenceRef = useRef(null)
  const profileRef = useRef(profile)
  const statusRef = useRef('ready')
  const lastReactionRef = useRef(null)
  const advanceRef = useRef('')
  const joinedRef = useRef(Date.now())

  profileRef.current = profile
  const profileName = (profile && profile.name) || ''
  const profileLevel = (profile && profile.petLevel) || 1

  /* the row: read once, then follow every change */
  useEffect(() => {
    if (!code) {
      setRoom(null)
      setLoading(false)
      setMissing(false)
      return undefined
    }
    let alive = true
    setLoading(true)
    setMissing(false)
    setRoom(null)
    joinedRef.current = Date.now()

    db.getShared(POD_COLLECTION, code)
      .then((row) => {
        if (!alive) return
        if (!row || row.status !== 'live') {
          setMissing(true)
        } else {
          setRoom(row)
        }
        setLoading(false)
      })
      .catch(() => {
        if (!alive) return
        setMissing(true)
        setLoading(false)
      })

    let sub = null
    try {
      sub = db.subscribeShared(POD_COLLECTION, (event) => {
        if (!alive || !event || !event.data) return
        if (event.data.id !== code) return
        if (event.type === 'DELETE') {
          setRoom(null)
          setMissing(true)
          return
        }
        if (event.data.status && event.data.status !== 'live') {
          setRoom(null)
          setMissing(true)
          return
        }
        // merge into what we hold: an event that carries only the changed
        // fields must never wipe the name or the plan off the row
        setRoom((prev) => (prev && prev.id === event.data.id ? { ...prev, ...event.data } : event.data))
      })
    } catch {
      sub = null
    }

    return () => {
      alive = false
      if (typeof sub === 'function') sub()
      else if (sub && typeof sub.unsubscribe === 'function') sub.unsubscribe()
    }
  }, [code])

  const timer = useMemo(() => readTimer(room, now), [room, now])

  /* the clock only needs tick-ing while it is actually running */
  useEffect(() => {
    if (!timer.running) return undefined
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [timer.running])

  const roomCode = (room && room.id) || null

  /* who is inside — presence, so it clears the moment someone closes the tab */
  useEffect(() => {
    if (!code || !roomCode) return undefined
    const handle = realtime.presence(`aquafocus-pod-${code}`, {
      ...(profileRef.current || {}),
      status: statusRef.current,
    })
    presenceRef.current = handle
    const off = handle.onSync((list) => setUsers(Array.isArray(list) ? list : []))
    return () => {
      if (typeof off === 'function') off()
      presenceRef.current = null
      setUsers([])
      handle.leave()
    }
  }, [code, roomCode])

  const status = timer.done
    ? timer.phase === 'focus'
      ? 'done'
      : 'ready'
    : timer.running
    ? timer.phase === 'focus'
      ? 'focus'
      : 'break'
    : 'ready'
  statusRef.current = status

  /* keep everyone's view of me current — name, glow level, what I am doing */
  useEffect(() => {
    const handle = presenceRef.current
    if (!handle) return
    void handle.updateInfo({
      ...(profileRef.current || {}),
      status,
      reaction: lastReactionRef.current,
    })
  }, [status, profileName, profileLevel])

  /* a pod beyond its capacity is closed to newcomers */
  useEffect(() => {
    if (!room || users.length === 0) {
      setFull(false)
      return
    }
    const cap = Number(room.capacity) || MAX_CAPACITY
    setFull(users.length > cap)
  }, [room, users])

  const isHost = isHostedHere(code)

  /* when the clock runs out, the host moves the room on to the next phase */
  useEffect(() => {
    if (!isHost || !room || !timer.running || timer.remaining > 0) return
    const endsAt = (room.timer && room.timer.endsAt) || ''
    const key = `${timer.phase}:${timer.sessionKey || ''}:${endsAt}`
    if (advanceRef.current === key) return
    advanceRef.current = key
    const plan = planOf(room.planId)
    const next =
      timer.phase === 'focus'
        ? {
            phase: 'break',
            running: false,
            endsAt: null,
            remainingSec: plan.rest * 60,
            sessionKey: timer.sessionKey || null,
          }
        : {
            phase: 'focus',
            running: false,
            endsAt: null,
            remainingSec: plan.focus * 60,
            sessionKey: null,
          }
    void db.updateShared(POD_COLLECTION, code, { timer: next }).catch(() => {})
  }, [isHost, room, timer, code])

  const writeTimer = useCallback(
    async (next) => {
      if (!code) return false
      try {
        await db.updateShared(POD_COLLECTION, code, { timer: next })
        return true
      } catch {
        return false
      }
    },
    [code]
  )

  const start = useCallback(() => {
    if (!room) return Promise.resolve(false)
    const t = readTimer(room, Date.now())
    const seconds = t.remaining > 0 ? t.remaining : t.total
    const sessionKey = t.sessionKey || `k${Date.now().toString(36)}`
    return writeTimer({
      phase: t.phase,
      running: true,
      endsAt: Date.now() + seconds * 1000,
      remainingSec: seconds,
      sessionKey,
    })
  }, [room, writeTimer])

  const pause = useCallback(() => {
    if (!room) return Promise.resolve(false)
    const t = readTimer(room, Date.now())
    return writeTimer({
      phase: t.phase,
      running: false,
      endsAt: null,
      remainingSec: t.remaining,
      sessionKey: t.sessionKey,
    })
  }, [room, writeTimer])

  const reset = useCallback(() => {
    const plan = planOf(room && room.planId)
    return writeTimer({
      phase: 'focus',
      running: false,
      endsAt: null,
      remainingSec: plan.focus * 60,
      sessionKey: null,
    })
  }, [room, writeTimer])

  const close = useCallback(async () => {
    if (!code) return
    forgetHosted(code)
    try {
      await db.updateShared(POD_COLLECTION, code, { status: 'closed' })
    } catch {
      /* the pod row expires on its own anyway */
    }
  }, [code])

  const sendReaction = useCallback((key) => {
    const reaction = { key, at: Date.now(), n: Math.random().toString(36).slice(2, 8) }
    lastReactionRef.current = reaction
    const handle = presenceRef.current
    if (!handle) return
    void handle.updateInfo({
      ...(profileRef.current || {}),
      status: statusRef.current,
      reaction,
    })
  }, [])

  return {
    room,
    loading,
    missing,
    users,
    timer,
    status,
    full,
    isHost,
    joinedAt: joinedRef.current,
    start,
    pause,
    reset,
    close,
    sendReaction,
  }
}
