import { useEffect, useState } from 'react'
import { audio } from '../lib/audio'

// Module-level player so ambience keeps drifting while the user moves between
// Timer / Sanctuary / Stats / Sounds.
const PREF_KEY = 'aquafocus.ambient.v1'

let el = null
let current = null // { id, name }
let volume = 0.4
let muted = false
let loadToken = 0
let lastError = ''
const listeners = new Set()

try {
  const raw = localStorage.getItem(PREF_KEY)
  if (raw) {
    const pref = JSON.parse(raw)
    if (Number.isFinite(Number(pref.volume))) volume = Math.min(1, Math.max(0, Number(pref.volume)))
    if (typeof pref.muted === 'boolean') muted = pref.muted
  }
} catch {
  /* first visit */
}

function savePrefs() {
  try {
    localStorage.setItem(PREF_KEY, JSON.stringify({ volume, muted }))
  } catch {
    /* ignore */
  }
}

const emit = () => listeners.forEach((fn) => fn())

function applyVolume() {
  if (el) el.volume = muted ? 0 : volume
}

function teardown() {
  if (el) {
    try {
      el.pause()
    } catch {
      /* ignore */
    }
    try {
      el.src = ''
    } catch {
      /* ignore */
    }
    el = null
  }
}

function asTrack(track, name) {
  if (typeof track === 'string') return { id: track, name: name || track }
  if (!track || !track.id) return null
  return { id: track.id, name: track.name || track.id, url: track.url }
}

export const ambientStore = {
  get currentId() {
    return current ? current.id : null
  },
  get currentName() {
    return current ? current.name : ''
  },
  get playing() {
    return !!el && !el.paused
  },
  get volume() {
    return volume
  },
  get muted() {
    return muted
  },
  get error() {
    return lastError
  },

  /** Start (or restart) a track. Accepts { id, name, url } or (id, name). */
  async play(track, name) {
    const t = asTrack(track, name)
    if (!t) return
    const token = ++loadToken
    teardown()
    current = { id: t.id, name: t.name, url: t.url }
    lastError = ''
    emit()
    try {
      const url = t.url || (await audio.ambient.get(t.id))
      if (token !== loadToken) return
      const node = new Audio(url)
      node.loop = true
      node.preload = 'auto'
      node.volume = muted ? 0 : volume
      el = node
      await node.play()
    } catch (err) {
      if (token !== loadToken) return
      teardown()
      lastError = err?.message?.includes('not found')
        ? 'That loop is unavailable right now.'
        : 'Sound could not play — tap play to try again.'
    }
    emit()
  },

  /** Play / pause a specific track (switching tracks when a different id arrives). */
  async toggle(track, name) {
    const t = asTrack(track, name)
    if (!t) return
    if (current && current.id === t.id && el) {
      if (el.paused) {
        try {
          await el.play()
          lastError = ''
        } catch {
          lastError = 'Sound could not play — tap play to try again.'
        }
      } else {
        try {
          el.pause()
        } catch {
          /* ignore */
        }
      }
      emit()
      return
    }
    await ambientStore.play(t)
  },

  pause() {
    if (el) {
      try {
        el.pause()
      } catch {
        /* ignore */
      }
    }
    emit()
  },

  resume() {
    if (!el && current) {
      ambientStore.play(current)
      return
    }
    if (el) {
      el.play()
        .then(() => {
          lastError = ''
          emit()
        })
        .catch(() => {
          lastError = 'Sound could not play — tap play to try again.'
          emit()
        })
    }
  },

  stop() {
    loadToken += 1
    teardown()
    current = null
    lastError = ''
    emit()
  },

  setVolume(v) {
    volume = Math.min(1, Math.max(0, Number(v) || 0))
    applyVolume()
    savePrefs()
    emit()
  },

  setMuted(next) {
    muted = !!next
    applyVolume()
    savePrefs()
    emit()
  },

  toggleMuted() {
    ambientStore.setMuted(!muted)
  },

  subscribe(fn) {
    listeners.add(fn)
    return () => listeners.delete(fn)
  },
}

export function useAmbient() {
  const [, force] = useState(0)
  useEffect(() => {
    const off = ambientStore.subscribe(() => force((n) => n + 1))
    return () => off()
  }, [])
  return ambientStore
}
