import { useCallback, useEffect, useMemo, useState } from 'react'

/**
 * Smart Review decks. Cards, their spaced-repetition state and the deck's
 * reward marker all live in localStorage: this is study material the user typed
 * themselves, and reading must keep working with no connection.
 *
 * Spacing is deliberately simple — five boxes, each with a fixed interval. A
 * card rated Hard drops a box and returns the same day; Good and Easy move it
 * up and push it further out.
 */
const STORAGE_KEY = 'aquafocus.flash.v1'
const MAX_DECKS = 40
const MAX_CARDS_PER_DECK = 500
const INTERVALS = [0, 1, 3, 7, 16]
const MAX_BOX = INTERVALS.length - 1

// what finishing a whole deck pays, once per deck per day
export const PEARL_REWARD = 5
export const LEO_XP = 1

const pad = (n) => (n < 10 ? `0${n}` : String(n))
const dayKeyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const today = () => dayKeyOf(new Date())

const addDays = (days) => {
  const d = new Date()
  d.setHours(12, 0, 0, 0)
  d.setDate(d.getDate() + days)
  return dayKeyOf(d)
}

const uid = (prefix) =>
  `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`

const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

function normalizeCard(raw, index) {
  if (!raw || typeof raw !== 'object') return null
  const front = text(raw.front, 300)
  if (!front) return null
  const box = Math.max(0, Math.min(MAX_BOX, Math.round(Number(raw.box) || 0)))
  const due = typeof raw.due === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.due) ? raw.due : today()
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : `c${index}-${front.slice(0, 6)}`,
    front,
    back: text(raw.back, 600),
    box,
    due,
    reviews: Math.max(0, Math.round(Number(raw.reviews) || 0)),
  }
}

function normalize(raw) {
  const decks = raw && Array.isArray(raw.decks) ? raw.decks : []
  const out = []
  decks.slice(0, MAX_DECKS).forEach((deck, i) => {
    if (!deck || typeof deck !== 'object') return
    const name = text(deck.name, 60)
    if (!name) return
    const cards = (Array.isArray(deck.cards) ? deck.cards : [])
      .slice(0, MAX_CARDS_PER_DECK)
      .map(normalizeCard)
      .filter(Boolean)
    out.push({
      id: typeof deck.id === 'string' && deck.id ? deck.id : `d${i}-${name.slice(0, 6)}`,
      name,
      createdAt:
        typeof deck.createdAt === 'string' && !Number.isNaN(new Date(deck.createdAt).getTime())
          ? deck.createdAt
          : new Date().toISOString(),
      // last day this deck's completion reward was paid
      lastRewardDay: typeof deck.lastRewardDay === 'string' ? deck.lastRewardDay : null,
      // how many times the whole deck was reviewed through
      runs: Math.max(0, Math.round(Number(deck.runs) || 0)),
      cards,
    })
  })
  return { decks: out }
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return normalize(null)
    return normalize(JSON.parse(raw))
  } catch {
    return normalize(null)
  }
}

const DELIMITERS = ['\t', '=>', ' : ', '：', ':', ' = ', ' - ', ' – ', '—', '؛']

/**
 * "Term : Definition", one per line, is what people actually paste. Every
 * common separator is accepted; a line with none is skipped rather than turned
 * into a card with an empty back.
 */
export function parseQuickPaste(blob) {
  const lines = String(blob || '').split(/\r?\n/)
  const cards = []
  let skipped = 0
  lines.forEach((rawLine) => {
    const line = rawLine.trim().replace(/^[-*•\u2022]\s*/, '')
    if (!line) return
    let cut = -1
    let width = 1
    DELIMITERS.forEach((d) => {
      const at = line.indexOf(d)
      if (at > 0 && (cut === -1 || at < cut)) {
        cut = at
        width = d.length
      }
    })
    if (cut === -1) {
      skipped += 1
      return
    }
    const front = line.slice(0, cut).trim()
    const back = line.slice(cut + width).trim()
    if (!front || !back) {
      skipped += 1
      return
    }
    cards.push({ front: front.slice(0, 300), back: back.slice(0, 600) })
  })
  return { cards, skipped }
}

export function useFlashcards() {
  const [data, setData] = useState(load)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    } catch {
      /* storage blocked — the session still works while the app is open */
    }
  }, [data])

  const decks = data.decks

  const statsFor = useCallback((deck) => {
    const now = today()
    const cards = deck ? deck.cards : []
    return {
      cards: cards.length,
      due: cards.filter((c) => c.due <= now).length,
      mastered: cards.filter((c) => c.box >= 3).length,
    }
  }, [])

  const deckList = useMemo(
    () =>
      decks.map((deck) => {
        const s = statsFor(deck)
        return {
          id: deck.id,
          name: deck.name,
          createdAt: deck.createdAt,
          // the cards themselves, plus the counts the lobby shows
          cards: deck.cards,
          count: s.cards,
          due: s.due,
          mastered: s.mastered,
          runs: deck.runs,
          lastRewardDay: deck.lastRewardDay,
        }
      }),
    [decks, statsFor]
  )

  const totals = useMemo(() => {
    const now = today()
    let cards = 0
    let due = 0
    let mastered = 0
    decks.forEach((deck) => {
      cards += deck.cards.length
      deck.cards.forEach((c) => {
        if (c.due <= now) due += 1
        if (c.box >= 3) mastered += 1
      })
    })
    return { cards, due, mastered, decks: decks.length }
  }, [decks])

  const createDeck = useCallback((name) => {
    const clean = text(name, 60)
    if (!clean) return { ok: false, reason: 'name' }
    const id = uid('d')
    setData((prev) => {
      if (prev.decks.length >= MAX_DECKS) return prev
      return {
        decks: [
          {
            id,
            name: clean,
            createdAt: new Date().toISOString(),
            lastRewardDay: null,
            runs: 0,
            cards: [],
          },
          ...prev.decks,
        ],
      }
    })
    return { ok: true, id }
  }, [])

  const removeDeck = useCallback((deckId) => {
    setData((prev) => ({ decks: prev.decks.filter((d) => d.id !== deckId) }))
    return { ok: true }
  }, [])

  const addCards = useCallback((deckId, pairs) => {
    const clean = (Array.isArray(pairs) ? pairs : [])
      .map((p) => ({ front: text(p && p.front, 300), back: text(p && p.back, 600) }))
      .filter((p) => p.front && p.back)
    if (!clean.length) return { ok: false, reason: 'empty', added: 0 }
    const deck = decks.find((d) => d.id === deckId)
    if (!deck) return { ok: false, reason: 'unknown', added: 0 }
    // dedupe against what the deck already holds, so pasting the same block
    // twice doesn't clone every card
    const seen = new Set(deck.cards.map((c) => `${c.front}\u0000${c.back}`))
    const fresh = []
    clean.forEach((p) => {
      const key = `${p.front}\u0000${p.back}`
      if (seen.has(key)) return
      if (deck.cards.length + fresh.length >= MAX_CARDS_PER_DECK) return
      seen.add(key)
      fresh.push({
        id: uid('c'),
        front: p.front,
        back: p.back,
        box: 0,
        due: today(),
        reviews: 0,
      })
    })
    if (!fresh.length) return { ok: true, added: 0 }
    setData((prev) => ({
      decks: prev.decks.map((d) =>
        d.id === deckId ? { ...d, cards: [...fresh, ...d.cards] } : d
      ),
    }))
    return { ok: true, added: fresh.length }
  }, [decks])

  const removeCard = useCallback((deckId, cardId) => {
    setData((prev) => ({
      decks: prev.decks.map((deck) =>
        deck.id === deckId
          ? { ...deck, cards: deck.cards.filter((c) => c.id !== cardId) }
          : deck
      ),
    }))
    return { ok: true }
  }, [])

  /** Record one self-rating and schedule the card's next appearance. */
  const rateCard = useCallback(
    (deckId, cardId, rating) => {
      const deck = decks.find((d) => d.id === deckId)
      const card = deck ? deck.cards.find((c) => c.id === cardId) : null
      if (!card) return { ok: false, reason: 'unknown' }
      let box = card.box
      let due = today()
      if (rating === 'hard') {
        box = Math.max(0, card.box - 1)
        due = today()
      } else if (rating === 'good') {
        box = Math.min(MAX_BOX, card.box + 1)
        due = addDays(Math.max(1, INTERVALS[box]))
      } else {
        box = Math.min(MAX_BOX, card.box + 2)
        due = addDays(Math.max(2, INTERVALS[box]))
      }
      setData((prev) => ({
        decks: prev.decks.map((d) =>
          d.id !== deckId
            ? d
            : {
                ...d,
                cards: d.cards.map((c) =>
                  c.id !== cardId ? c : { ...c, box, due, reviews: c.reviews + 1 }
                ),
              }
        ),
      }))
      return { ok: true, box, due }
    },
    [decks]
  )

  /**
   * Called when a session reaches the end of its queue. Counts the run, and
   * reports whether this deck's pearls are being paid now — once per deck per
   * day, so re-running the same small deck can't farm them.
   */
  const finishRun = useCallback(
    (deckId) => {
      const deck = decks.find((d) => d.id === deckId)
      const paid = !!deck && deck.lastRewardDay !== today()
      setData((prev) => ({
        decks: prev.decks.map((d) =>
          d.id !== deckId
            ? d
            : {
                ...d,
                runs: d.runs + 1,
                lastRewardDay: paid ? today() : d.lastRewardDay,
              }
        ),
      }))
      return { ok: !!deck, paid }
    },
    [decks]
  )

  /** The cards a session starts with: due today, hardest (lowest box) first. */
  const dueCards = useCallback(
    (deckId) => {
      const deck = decks.find((d) => d.id === deckId)
      if (!deck) return []
      const now = today()
      return deck.cards
        .filter((c) => c.due <= now)
        .slice()
        .sort((a, b) => (a.box === b.box ? (a.due < b.due ? -1 : 1) : a.box - b.box))
    },
    [decks]
  )

  const allCards = useCallback(
    (deckId) => {
      const deck = decks.find((d) => d.id === deckId)
      return deck ? deck.cards.slice() : []
    },
    [decks]
  )

  return {
    decks: deckList,
    totals,
    createDeck,
    removeDeck,
    addCards,
    removeCard,
    rateCard,
    finishRun,
    dueCards,
    allCards,
    statsFor,
  }
}
