import React, {
  createContext, useContext, useMemo, useState, useCallback, useEffect, useRef,
} from 'react'
import { format, subDays, isSameDay, differenceInCalendarDays } from 'date-fns'
import { payments } from '../lib/payments'
import { auth } from '../lib/auth'
import { db } from '../lib/db'
import { useI18n } from './useI18n'

/**
 * The lifetime tier. One server-verified purchase of this sku unlocks the
 * premium features — the flag below is only ever set from the server's answer
 * (read via payments.hasPurchased), never from a tap or a local guess.
 */
export const PREMIUM_SKU = 'aquafocus-premium'
export const PREMIUM_PRICE = { amount: 10, currency: 'USD' }

export const LEVELS = [
  { level: 1, name: 'Shallow Lagoon', at: 0 },
  { level: 2, name: 'Sunlit Reef', at: 120 },
  { level: 3, name: 'Kelp Garden', at: 300 },
  { level: 4, name: 'Twilight Trench', at: 600 },
  { level: 5, name: 'Abyssal Crown', at: 1200 },
]

// focused minutes needed to fully restore one coral
export const RESTORE_GOAL = 100
// coral slots the reef can show at once
export const CORAL_SLOTS = 8
export const PEARLS_PER_SESSION = 25
// pearls lost each time the user strays from a strict focus session
export const STRAY_PENALTY = 5
// extra pearls a completed Deep Dive strict session pays on top of the base
// reward — forfeited the moment the user is away past the grace window
export const STRICT_BONUS = 0.15
// how long the user may be away from a strict dive before it is interrupted
// (milliseconds) — the Page Visibility API only tells us they left, so this is
// the forgiveness window we measure on the way back
export const STRICT_GRACE_MS = 10000

const STORAGE_KEY = 'aquafocus.stats.v1'

/**
 * Ocean themes. The first is free and always owned; the rest are bought once
 * with Ocean Pearls and kept for good. Every colour used by the stylesheet
 * comes from the ids below (see the theme blocks in index.css).
 */
export const THEMES = [
  { id: 'cyan', cost: 0, accent: '#48CAE4', accent2: '#FF70A6', accentRgb: '72 202 228' },
  { id: 'aurora', cost: 450, accent: '#6EF7C0', accent2: '#A78BFF', accentRgb: '110 247 192' },
  { id: 'shipwreck', cost: 700, accent: '#E8B75A', accent2: '#D66A4F', accentRgb: '232 183 90' },
  { id: 'abyssGold', cost: 1000, accent: '#FFD166', accent2: '#FF9A3C', accentRgb: '255 209 102' },
]
export const DEFAULT_THEME = 'cyan'

// translation keys — the display name comes from the active language bundle
const CORAL_KEYS = [
  'emberFan', 'staghorn', 'tideBlossom', 'glassAnemone', 'pearlBrain',
  'duskWhip', 'bubbleKelp', 'roseTable', 'nebulaSponge', 'saltbloom',
]

// Marine life that comes to live in the sanctuary. Two doors in: a lifetime
// focus milestone that unlocks on its own, or a price in Ocean Pearls.
export const SPECIES = [
  {
    id: 'starfish', name: 'Sunset Starfish', kind: 'starfish',
    note: 'First to cling to the warm rock.', requireMinutes: 25,
    accent: '#FF9E6D', accent2: '#FF70A6',
  },
  {
    id: 'clownfish', name: 'Clownfish', kind: 'clownfish',
    note: 'Darting between anemone arms.', requireMinutes: 75,
    accent: '#FF9E4F', accent2: '#FFD8A8',
  },
  {
    id: 'seaturtle', name: 'Hawksbill Turtle', kind: 'seaturtle',
    note: 'Patient as the tide.', requireMinutes: 200,
    accent: '#5FD6B5', accent2: '#2E8B8B',
  },
  {
    id: 'jellyfish', name: 'Glowing Jellyfish', kind: 'jellyfish',
    note: 'A lantern, drifting.', requireMinutes: 400,
    accent: '#B892FF', accent2: '#48CAE4',
  },
  {
    id: 'dolphin', name: 'Bottlenose Dolphin', kind: 'dolphin',
    note: 'Surfaces only to breathe.', requireMinutes: 800,
    accent: '#7FB8E8', accent2: '#48CAE4',
  },
  {
    id: 'angelfish', name: 'Royal Angelfish', kind: 'angelfish',
    note: 'Ribbons of gold in the gloom.', cost: 60,
    accent: '#FFD166', accent2: '#FF70A6',
  },
  {
    id: 'crab', name: 'Hermit Crab', kind: 'crab',
    note: 'Guarding the garden gate.', cost: 120,
    accent: '#FF8A80', accent2: '#C75C5C',
  },
  {
    id: 'octopus', name: 'Moon Octopus', kind: 'octopus',
    note: 'Eight arms, no hurry.', cost: 220,
    accent: '#A0A8FF', accent2: '#6E7BFF',
  },
  {
    id: 'manta', name: 'Manta Ray', kind: 'manta',
    note: 'A slow shadow overhead.', cost: 320,
    accent: '#6FD3F5', accent2: '#2A6F97',
  },
  {
    id: 'whale', name: 'Blue Whale Calm', kind: 'whale',
    note: 'The deep keeping time.', cost: 500,
    accent: '#5A8FE0', accent2: '#3A5F9E',
  },
  {
    id: 'seahorse', name: 'Crystal Seahorse', kind: 'seahorse',
    note: 'Glass-boned, drifting in the shallows.', cost: 90,
    accent: '#9FE8FF', accent2: '#C7B3FF',
  },
  {
    id: 'nautilus', name: 'Chambered Nautilus', kind: 'nautilus',
    note: 'Older than the wreck it circles.', cost: 280,
    accent: '#FFD166', accent2: '#FF9E6D',
  },
  {
    id: 'lanternfish', name: 'Lanternfish', kind: 'lanternfish',
    note: 'A string of lights in the trench dark.', requireMinutes: 1000,
    accent: '#7CF5D2', accent2: '#3A8CE0',
  },
  {
    id: 'anglerfish', name: 'Abyssal Anglerfish', kind: 'anglerfish',
    note: 'Carries its own small sun.', requireMinutes: 1500,
    accent: '#B892FF', accent2: '#48CAE4',
  },
]

/**
 * The wider world. Each terrain opens at a lifetime focus milestone and then
 * colours the reef basin with its own silhouettes.
 */
export const BIOMES = [
  { id: 'crystalShelf', at: 150, accent: '#9FE8FF' },
  { id: 'wreckReef', at: 500, accent: '#FFD166' },
  { id: 'trench', at: 900, accent: '#B892FF' },
]

/**
 * The quiet deep soundscapes. Every one starts locked behind a focus quest and
 * is claimed by hand — progress is measured from live app state, never stored.
 */
export const SOUNDSCAPES = [
  {
    id: 'deep-whispers', tint: '#48CAE4', metric: 'dives', target: 3,
    url: 'https://api.whacka.app/storage/v1/object/public/app-audio/33b92abe-a738-4d02-b6be-5062a4b83d26/749111e3-3264-461d-97a9-8654dd3203bd.mp3',
  },
  {
    id: 'night-rain', tint: '#7FB8F0', metric: 'streak', target: 3,
    url: 'https://api.whacka.app/storage/v1/object/public/app-audio/33b92abe-a738-4d02-b6be-5062a4b83d26/46b829ae-05dd-438c-8022-345a8eddccc4.mp3',
  },
  {
    id: 'coral-breeze', tint: '#8FE9C0', metric: 'species', target: 5,
    url: 'https://api.whacka.app/storage/v1/object/public/app-audio/33b92abe-a738-4d02-b6be-5062a4b83d26/62c3fcf3-ebd9-4b81-bf8e-25a9c093583e.mp3',
  },
  {
    id: 'abyss-noise', tint: '#C9D6E6', metric: 'minutes', target: 300,
    url: 'https://api.whacka.app/storage/v1/object/public/app-audio/33b92abe-a738-4d02-b6be-5062a4b83d26/8904b3ca-f42f-4d1f-baa3-c8360f9d9fe9.mp3',
  },
  {
    id: 'whale-song', tint: '#6FD3F5', metric: 'dives', target: 10,
    url: 'https://api.whacka.app/storage/v1/object/public/app-audio/33b92abe-a738-4d02-b6be-5062a4b83d26/bb1e64dd-d982-4561-a7f5-14ef5893362d.mp3',
  },
  {
    id: 'whisper-tides', tint: '#8FE9F2', metric: 'corals', target: 4,
    url: 'https://api.whacka.app/storage/v1/object/public/app-audio/33b92abe-a738-4d02-b6be-5062a4b83d26/8d579f2b-c3ea-49ee-905a-b9c19c40c21f.mp3',
  },
  {
    id: 'abyss-echoes', tint: '#B892FF', metric: 'minutes', target: 600,
    url: 'https://api.whacka.app/storage/v1/object/public/app-audio/33b92abe-a738-4d02-b6be-5062a4b83d26/3b20e0ff-c497-4091-9277-21fcec907f56.mp3',
  },
  {
    id: 'serene-lagoon', tint: '#7CF5D2', metric: 'streak', target: 7,
    url: 'https://api.whacka.app/storage/v1/object/public/app-audio/33b92abe-a738-4d02-b6be-5062a4b83d26/e7dc5336-e780-4b10-9c6a-8fe243b6833e.mp3',
  },
  {
    id: 'midnight-current', tint: '#A0A8FF', metric: 'tasks', target: 8,
    url: 'https://api.whacka.app/storage/v1/object/public/app-audio/33b92abe-a738-4d02-b6be-5062a4b83d26/1525942c-da91-4cf3-b5c5-3622a8c51b5c.mp3',
  },
]

// Achievements. Each badge watches one metric, pays a pearl reward once, and
// the user claims it by hand (so the reward lands with a little celebration).
export const BADGES = [
  { id: 'firstDive', metric: 'completed', target: 1, reward: 25, unit: 'dives' },
  { id: 'fiveDives', metric: 'completed', target: 5, reward: 50, unit: 'dives' },
  { id: 'reefProtector', metric: 'focusMinutes', target: 600, reward: 150, unit: 'minutes' },
  // Deep Diver counts dives (ten of them, any length) rather than raw minutes
  { id: 'deepDiver', metric: 'completed', target: 10, reward: 250, unit: 'dives' },
  { id: 'streak7', metric: 'bestStreak', target: 7, reward: 100, unit: 'days' },
  { id: 'coralGardener', metric: 'restored', target: CORAL_SLOTS, reward: 120, unit: 'corals' },
  { id: 'masterCollector', metric: 'speciesUnlocked', target: SPECIES.length, reward: 200, unit: 'species' },
  { id: 'taskMaster', metric: 'doneTasks', target: 10, reward: 80, unit: 'tasks' },
  // the companion, the paint shop, and the long haul — badge.reefGuardian
  // targets PET.maxLevel (5), oceanMaestro every theme in the shop
  { id: 'reefGuardian', metric: 'petLevel', target: 5, reward: 300, unit: 'levels' },
  { id: 'oceanMaestro', metric: 'themesCount', target: THEMES.length, reward: 400, unit: 'themes' },
  { id: 'zenMaster', metric: 'focusMinutes', target: 500, reward: 180, unit: 'minutes' },
]

// The neon frame a badge hands out. Claiming a badge with a given frame lets
// the user wear that frame around their companion's profile.
export const BADGE_FRAMES = {
  firstDive: 'cyan',
  fiveDives: 'mint',
  reefProtector: 'cyan',
  deepDiver: 'mint',
  streak7: 'coral',
  coralGardener: 'coral',
  masterCollector: 'gold',
  taskMaster: 'gold',
  reefGuardian: 'mint',
  oceanMaestro: 'gold',
  zenMaster: 'cyan',
}

export const FRAME_IDS = ['cyan', 'mint', 'coral', 'gold']

// ---------- companion ----------
// Leo the reef companion. Three feedings of pearls raise one glow level.
export const PET = {
  feedCost: 25,
  feedsPerLevel: 3,
  maxLevel: 5,
}

// ---------- daily quests ----------
// Three small promises measured from today's dives only. They reset the moment
// the date changes, so nothing has to be cleared on a schedule.
export const DAILY_QUESTS = [
  { id: 'sessions', metric: 'todaySessions', target: 2, reward: 20 },
  { id: 'minutes', metric: 'todayMinutes', target: 50, reward: 30 },
  { id: 'feed', metric: 'todayFeeds', target: 1, reward: 40 },
]

/** How far the user has come on the metric one badge watches. */
function badgeValue(state, metric) {
  switch (metric) {
    case 'completed':
      return state.completed
    case 'focusMinutes':
      return state.focusMinutes
    case 'bestStreak':
      return Math.max(state.bestStreak || 0, state.streak || 0)
    case 'restored':
      return Math.floor(state.focusMinutes / RESTORE_GOAL)
    case 'speciesUnlocked':
      return SPECIES.filter(
        (sp) =>
          state.owned.includes(sp.id) ||
          (sp.requireMinutes != null && state.focusMinutes >= sp.requireMinutes)
      ).length
    case 'doneTasks':
      return state.tasks.filter((t) => t.done).length
    // the companion's glow level — maxing Leo earns Reef Guardian
    case 'petLevel':
      return Math.max(1, num(state.pet && state.pet.level, 1))
    // every theme the user owns; premium opens the whole shop at once
    case 'themesCount':
      return state.premium === true ? THEMES.length : state.themesOwned.length
    default:
      return 0
  }
}

/** How far along one soundscape's focus quest the user is. */
function questValue(state, metric) {
  switch (metric) {
    case 'dives':
      return state.completed
    case 'streak':
      return Math.max(state.bestStreak || 0, state.streak || 0)
    case 'minutes':
      return state.focusMinutes
    case 'species':
      return SPECIES.filter(
        (sp) =>
          state.owned.includes(sp.id) ||
          (sp.requireMinutes != null && state.focusMinutes >= sp.requireMinutes)
      ).length
    case 'corals':
      return Math.floor(state.focusMinutes / RESTORE_GOAL)
    case 'tasks':
      return state.tasks.filter((t) => t.done).length
    default:
      return 0
  }
}

/** How far along one daily quest the user is — today's dives only. */
function dailyValue(state, metric) {
  const today = new Date()
  const todays = state.sessions.filter((s) => isSameDay(new Date(s.at), today))
  switch (metric) {
    case 'todaySessions':
      return todays.length
    case 'todayMinutes':
      return todays.reduce((a, s) => a + s.minutes, 0)
    case 'todayFeeds':
      return state.daily && state.daily.day === dayKey(today) ? Math.max(0, num(state.daily.fed)) : 0
    case 'coralsToday':
      return Object.keys(state.coralsAt).filter((k) => {
        const d = new Date(state.coralsAt[k])
        return !Number.isNaN(d.getTime()) && isSameDay(d, today)
      }).length
    default:
      return 0
  }
}

// ---------- daily quest streak ----------
// Claiming quests on consecutive days builds a streak; from the third day on,
// every quest payout is worth 1.5x. One missed day drops it back to zero.
export const DAILY_STREAK_GOAL = 3
export const DAILY_STREAK_MULT = 1.5

/**
 * Consecutive days a quest has been claimed, counting today. A streak whose
 * last claim was yesterday still counts — claiming today carries it on.
 */
function questStreak(state) {
  const today = new Date()
  const todayKey = dayKey(today)
  const d = state.daily
  if (!d || typeof d.streakDay !== 'string') return 0
  const stored = Math.max(0, num(d.streak))
  if (d.streakDay === todayKey) return Math.max(1, stored)
  const gap = differenceInCalendarDays(today, parseDayKey(d.streakDay))
  return gap === 1 ? stored + 1 : 0
}

const streakMultiplier = (streak) =>
  streak >= DAILY_STREAK_GOAL ? DAILY_STREAK_MULT : 1

/** A quest's pearl payout at the streak the user is currently on. */
const payoutFor = (reward, streak) => Math.round(reward * streakMultiplier(streak))

const DEFAULT_SETTINGS = {
  sound: true,
  notifications: true,
  // strict lockdown: leaving the app mid-dive pauses the timer and warns
  strict: false,
  // Deep Dive Strict Mode: a per-session guard that measures time away from the
  // app and forfeits the +15% bonus instead of pausing the clock
  deepDive: false,
  penalty: true,
  fullscreen: true,
}

const EMPTY_STATE = {
  pearls: 0,
  // lifetime pearls paid out (dives, quests, badges) — never spent down
  pearlsEarned: 0,
  streak: 0,
  bestStreak: 0,
  focusMinutes: 0,
  completed: 0,
  polluted: 0,
  lastFocusDay: null,
  sessions: [],
  owned: [],
  // when each resident / coral first arrived — the reef basin dates them
  ownedAt: {},
  coralsAt: {},
  tasks: [],
  activeTaskId: null,
  claimedBadges: [],
  badgesAt: {},
  // the neon frame the user chose to wear around their profile (null = none)
  equippedFrame: null,
  unlockedSounds: [],
  // how many times the user left a strict session mid-dive
  strayed: 0,
  // the companion's glow level and its progress toward the next one
  pet: { level: 1, fed: 0 },
  // daily quest claims, valid only for the day they were made; streakDay is
  // the last day a quest was claimed, streak the run of days up to it
  daily: { day: null, claimed: [], fed: 0, streak: 0, streakDay: null },
  // the ocean's paint job — the free theme is always in the collection
  theme: DEFAULT_THEME,
  themesOwned: [DEFAULT_THEME],
  // lifetime premium tier — cached here for an instant paint, verified on load
  premium: false,
  premiumAt: null,
  settings: DEFAULT_SETTINGS,
}

const dayKey = (d) => format(d, 'yyyy-MM-dd')
const parseDayKey = (key) => new Date(`${key}T12:00:00`)

const num = (v, fallback = 0) => (Number.isFinite(Number(v)) ? Number(v) : fallback)
const str = (v, max = 120) => (typeof v === 'string' ? v.slice(0, max) : '')

function normalize(raw) {
  if (!raw || typeof raw !== 'object') return { ...EMPTY_STATE }
  const sessions = Array.isArray(raw.sessions)
    ? raw.sessions
        .filter((s) => s && typeof s.at === 'string' && Number.isFinite(Number(s.minutes)))
        .slice(0, 400)
        .map((s, i) => ({
          id: typeof s.id === 'string' ? s.id : `s${i}-${s.at}`,
          at: s.at,
          minutes: num(s.minutes),
          mode: s.mode === 'break' ? 'break' : 'focus',
          task: str(s.task) || null,
        }))
    : []

  const tasks = Array.isArray(raw.tasks)
    ? raw.tasks
        .filter((t) => t && typeof t.text === 'string' && t.text.trim())
        .slice(0, 80)
        .map((t, i) => ({
          id: typeof t.id === 'string' ? t.id : `t${i}-${Date.now()}`,
          text: str(t.text, 80),
          done: !!t.done,
          minutes: Math.max(0, num(t.minutes)),
          sessions: Math.max(0, num(t.sessions)),
          createdAt: typeof t.createdAt === 'string' ? t.createdAt : new Date().toISOString(),
        }))
    : []

  const activeTaskId =
    typeof raw.activeTaskId === 'string' &&
    tasks.some((t) => t.id === raw.activeTaskId && !t.done)
      ? raw.activeTaskId
      : null

  const ownedIds = Array.isArray(raw.owned)
    ? raw.owned.filter((id) => typeof id === 'string' && SPECIES.some((s) => s.id === id)).slice(0, 40)
    : []

  // keep only ids we recognise, and only real timestamps
  const stampMap = (src, keys) => {
    const out = {}
    if (!src || typeof src !== 'object') return out
    Object.keys(src).forEach((k) => {
      if (keys && keys.indexOf(k) === -1) return
      const v = src[k]
      if (typeof v === 'string' && !Number.isNaN(new Date(v).getTime())) out[k] = v
    })
    return out
  }

  const claimedBadges = Array.isArray(raw.claimedBadges)
    ? raw.claimedBadges.filter((id) => typeof id === 'string' && BADGES.some((b) => b.id === id))
    : []

  // a frame can only be worn while a badge that grants it is claimed
  const equippedFrame =
    typeof raw.equippedFrame === 'string' &&
    FRAME_IDS.indexOf(raw.equippedFrame) !== -1 &&
    claimedBadges.some((id) => BADGE_FRAMES[id] === raw.equippedFrame)
      ? raw.equippedFrame
      : null

  // themes: the free one is always owned, whatever the file says
  const savedThemes = Array.isArray(raw.themesOwned)
    ? raw.themesOwned.filter((id) => typeof id === 'string' && THEMES.some((th) => th.id === id))
    : []
  const themesOwned =
    savedThemes.indexOf(DEFAULT_THEME) === -1 ? [DEFAULT_THEME, ...savedThemes] : savedThemes

  return {
    pearls: Math.max(0, num(raw.pearls)),
    // a build before this counter existed has no total — every logged dive
    // paid at least PEARLS_PER_SESSION, so that is the honest floor
    pearlsEarned: Math.max(
      0,
      num(raw.pearlsEarned),
      Math.max(0, num(raw.completed)) * PEARLS_PER_SESSION
    ),
    streak: Math.max(0, num(raw.streak)),
    // an older build never tracked the best streak — the current one is the floor
    bestStreak: Math.max(Math.max(0, num(raw.streak)), Math.max(0, num(raw.bestStreak))),
    focusMinutes: Math.max(0, num(raw.focusMinutes)),
    completed: Math.max(0, num(raw.completed)),
    polluted: Math.max(0, num(raw.polluted)),
    lastFocusDay: typeof raw.lastFocusDay === 'string' ? raw.lastFocusDay : null,
    sessions,
    owned: ownedIds,
    ownedAt: stampMap(raw.ownedAt, SPECIES.map((sp) => sp.id)),
    coralsAt: stampMap(
      raw.coralsAt,
      Array.from({ length: CORAL_SLOTS }).map((_, i) => String(i))
    ),
    tasks,
    activeTaskId,
    claimedBadges,
    badgesAt: stampMap(raw.badgesAt, BADGES.map((b) => b.id)),
    equippedFrame,
    unlockedSounds: Array.isArray(raw.unlockedSounds)
      ? raw.unlockedSounds.filter((id) => SOUNDSCAPES.some((sc) => sc.id === id))
      : [],
    pet: {
      level: Math.min(
        PET.maxLevel,
        Math.max(1, Math.round(num(raw.pet && raw.pet.level, 1)))
      ),
      fed: Math.max(0, Math.min(PET.feedsPerLevel - 1, Math.round(num(raw.pet && raw.pet.fed, 0)))),
    },
    daily: {
      day: raw.daily && typeof raw.daily.day === 'string' ? raw.daily.day : null,
      fed: Math.max(0, num(raw.daily && raw.daily.fed)),
      claimed:
        raw.daily && Array.isArray(raw.daily.claimed)
          ? raw.daily.claimed.filter((id) => DAILY_QUESTS.some((q) => q.id === id))
          : [],
      streak: Math.max(0, num(raw.daily && raw.daily.streak)),
      streakDay:
        raw.daily &&
        typeof raw.daily.streakDay === 'string' &&
        !Number.isNaN(parseDayKey(raw.daily.streakDay).getTime())
          ? raw.daily.streakDay
          : null,
    },
    theme: themesOwned.indexOf(raw.theme) !== -1 ? raw.theme : DEFAULT_THEME,
    themesOwned,
    premium: raw.premium === true,
    premiumAt:
      typeof raw.premiumAt === 'string' && !Number.isNaN(new Date(raw.premiumAt).getTime())
        ? raw.premiumAt
        : null,
    // an older build only stored sound/notifications — the lockdown switches
    // default to off / on and are then persisted like any other setting
    strayed: Math.max(0, num(raw.strayed)),
    settings: {
      sound: !(raw.settings && raw.settings.sound === false),
      notifications: !(raw.settings && raw.settings.notifications === false),
      strict: !!(raw.settings && raw.settings.strict === true),
      deepDive: !!(raw.settings && raw.settings.deepDive === true),
      penalty: !(raw.settings && raw.settings.penalty === false),
      fullscreen: !(raw.settings && raw.settings.fullscreen === false),
    },
  }
}

/**
 * Older progress carries no arrival dates. Rebuild them from the dive log:
 * walk the sessions oldest-first and note the moment each milestone was
 * crossed. Anything still undated (a pearl purchase from an older build) is
 * left without a date rather than being given a made-up day.
 */
function backfillDates(state) {
  const ownedAt = { ...state.ownedAt }
  const coralsAt = { ...state.coralsAt }
  let cum = 0
  const ascending = [...state.sessions].reverse()
  ascending.forEach((s) => {
    if (s.mode !== 'focus' || !s.minutes) return
    const before = cum
    cum += s.minutes
    SPECIES.forEach((sp) => {
      if (sp.requireMinutes == null || ownedAt[sp.id]) return
      if (before < sp.requireMinutes && cum >= sp.requireMinutes) ownedAt[sp.id] = s.at
    })
    const from = Math.floor(before / RESTORE_GOAL)
    const to = Math.floor(cum / RESTORE_GOAL)
    for (let i = from; i < to && i < CORAL_SLOTS; i += 1) {
      if (!coralsAt[i]) coralsAt[i] = s.at
    }
  })
  return { ...state, ownedAt, coralsAt }
}

function loadStats() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return normalize(null)
    return backfillDates(normalize(JSON.parse(raw)))
  } catch {
    return normalize(null)
  }
}

// ---------- cloud sync ----------
// The signed-in account's own private row holds a mirror of this state, so the
// same login finds the same reef on any device. localStorage stays the instant
// store; the cloud copy is reconciled against it, never written over blindly.
const CLOUD_COLLECTION = 'progress'
const CLOUD_ROW = 'current'

// ---------- the short Ocean Recovery Key ----------
// Eight characters can't carry a reef inside them, so the 1-click code points
// at one row that holds the snapshot. Minting or using it needs a connection;
// the long AQF1 code stays the path that works with no network at all.
const OCEAN_KEY_COLLECTION = 'recovery-keys'
const OCEAN_KEY_LS = 'aquafocus.oceanKey'
const OCEAN_KEY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // no I, O, 0, 1

const oceanKeyBody = (raw) =>
  String(raw || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .replace(/^AQUA/, '')

const isOceanKey = (raw) => /^AQUA-?[A-Z0-9]{4}-?[A-Z0-9]{4}$/i.test(String(raw || '').trim())

const formatOceanKey = (body) => `AQUA-${body.slice(0, 4)}-${body.slice(4, 8)}`

const mintOceanKeyBody = () => {
  const bytes = new Uint8Array(8)
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(bytes)
  else for (let i = 0; i < 8; i += 1) bytes[i] = Math.floor(Math.random() * 256)
  let out = ''
  for (let i = 0; i < 8; i += 1) out += OCEAN_KEY_ALPHABET[bytes[i] % OCEAN_KEY_ALPHABET.length]
  return out
}

const unionIds = (...lists) => {
  const out = []
  lists.forEach((list) => {
    if (!Array.isArray(list)) return
    list.forEach((id) => {
      if (typeof id === 'string' && out.indexOf(id) === -1) out.push(id)
    })
  })
  return out
}

/** Keep the earlier of two arrival stamps (the first sighting wins). */
const earliestStamp = (a, b) => {
  if (!a) return typeof b === 'string' ? b : null
  if (!b) return a
  return Date.parse(a) <= Date.parse(b) ? a : b
}

const laterDay = (a, b) => {
  if (!a) return typeof b === 'string' ? b : null
  if (!b) return a
  return a >= b ? a : b
}

const mergeStamps = (a, b) => {
  const out = { ...(a || {}) }
  Object.keys(b || {}).forEach((key) => {
    out[key] = earliestStamp(out[key], b[key])
  })
  return out
}

/** Today's quest board: same day → combine, different day → the newer one. */
const mergeDaily = (a, b) => {
  if (!a) return b || EMPTY_STATE.daily
  if (!b) return a
  const ad = typeof a.day === 'string' ? a.day : ''
  const bd = typeof b.day === 'string' ? b.day : ''
  if (ad !== bd) return ad > bd ? a : b
  return {
    day: ad || null,
    claimed: unionIds(a.claimed, b.claimed),
    fed: Math.max(num(a.fed), num(b.fed)),
    streak: Math.max(num(a.streak), num(b.streak)),
    streakDay: laterDay(a.streakDay, b.streakDay),
  }
}

/**
 * Reconcile two copies of the reef. Nothing is thrown away: pearls, minutes,
 * dives and streaks take the higher of the two, every unlocked thing is kept,
 * and the longest streak and earliest arrival dates survive.
 */
function mergeProgress(localRaw, cloudRaw) {
  const l = normalize(localRaw)
  const c = normalize(cloudRaw)

  const sessionById = new Map()
  ;[...l.sessions, ...c.sessions].forEach((s) => {
    if (!sessionById.has(s.id)) sessionById.set(s.id, s)
  })
  const sessions = Array.from(sessionById.values())
    .sort((a, b) => new Date(b.at) - new Date(a.at))
    .slice(0, 400)

  const taskById = new Map()
  ;[...l.tasks, ...c.tasks].forEach((t) => {
    const prev = taskById.get(t.id)
    if (!prev) {
      taskById.set(t.id, t)
      return
    }
    const keep = prev.minutes + prev.sessions >= t.minutes + t.sessions ? prev : t
    taskById.set(t.id, {
      ...keep,
      done: prev.done || t.done,
      minutes: Math.max(prev.minutes, t.minutes),
      sessions: Math.max(prev.sessions, t.sessions),
    })
  })
  const tasks = Array.from(taskById.values())

  const pet =
    l.pet.level === c.pet.level
      ? { level: l.pet.level, fed: Math.max(l.pet.fed, c.pet.fed) }
      : l.pet.level > c.pet.level
      ? l.pet
      : c.pet

  const themesOwned = unionIds(l.themesOwned, c.themesOwned)
  if (themesOwned.indexOf(DEFAULT_THEME) === -1) themesOwned.unshift(DEFAULT_THEME)
  const theme =
    l.premium || themesOwned.indexOf(l.theme) !== -1
      ? l.theme
      : themesOwned.indexOf(c.theme) !== -1
      ? c.theme
      : DEFAULT_THEME

  const activeTaskId =
    l.activeTaskId && tasks.some((t) => t.id === l.activeTaskId && !t.done)
      ? l.activeTaskId
      : c.activeTaskId && tasks.some((t) => t.id === c.activeTaskId && !t.done)
      ? c.activeTaskId
      : null

  return {
    ...l,
    pearls: Math.max(l.pearls, c.pearls),
    pearlsEarned: Math.max(l.pearlsEarned, c.pearlsEarned),
    focusMinutes: Math.max(l.focusMinutes, c.focusMinutes),
    completed: Math.max(l.completed, c.completed),
    polluted: Math.max(l.polluted, c.polluted),
    strayed: Math.max(l.strayed, c.strayed),
    streak: Math.max(l.streak, c.streak),
    bestStreak: Math.max(l.bestStreak, c.bestStreak),
    lastFocusDay: laterDay(l.lastFocusDay, c.lastFocusDay),
    sessions,
    tasks,
    activeTaskId,
    owned: unionIds(l.owned, c.owned),
    ownedAt: mergeStamps(l.ownedAt, c.ownedAt),
    coralsAt: mergeStamps(l.coralsAt, c.coralsAt),
    claimedBadges: unionIds(l.claimedBadges, c.claimedBadges),
    badgesAt: mergeStamps(l.badgesAt, c.badgesAt),
    // whichever device chose a frame keeps it
    equippedFrame: l.equippedFrame || c.equippedFrame || null,
    unlockedSounds: unionIds(l.unlockedSounds, c.unlockedSounds),
    pet,
    daily: mergeDaily(l.daily, c.daily),
    theme,
    themesOwned,
    premium: l.premium || c.premium,
    premiumAt: earliestStamp(l.premiumAt, c.premiumAt),
    // sound, strict locks and the like are this device's own preferences
    settings: l.settings,
  }
}

const b64encode = (text) => {
  const bytes = new TextEncoder().encode(text)
  let bin = ''
  for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i])
  return btoa(bin)
}

const b64decode = (code) => {
  const bin = atob(code)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i)
  return new TextDecoder().decode(bytes)
}

const AquaContext = createContext(null)

export function AquaProvider({ children }) {
  const { t } = useI18n()
  const [state, setState] = useState(loadStats)

  // ---------- account ----------
  const [account, setAccount] = useState(() => {
    try {
      return auth.getCurrentUser()
    } catch {
      return null
    }
  })
  const [sync, setSync] = useState(() => ({
    status: auth.isAuthenticated() ? 'syncing' : 'offline',
    at: null,
    error: null,
  }))

  // bookkeeping the sync engine needs across renders
  const stateRef = useRef(state)
  stateRef.current = state
  const pushedRef = useRef('')
  const readyRef = useRef(false)
  const pushTimer = useRef(null)
  const aliveRef = useRef(true)

  useEffect(() => {
    // set in the body (not just on cleanup) so a re-mount after the dev-time
    // double invoke still counts as alive
    aliveRef.current = true
    return () => {
      aliveRef.current = false
      if (pushTimer.current) clearTimeout(pushTimer.current)
    }
  }, [])

  /**
   * Ask the server whether this identity owns the lifetime tier. The cached
   * flag paints instantly on load; this call is what actually decides.
   * A failed request keeps the cached answer (offline, or no connection yet).
   */
  const refreshPremium = useCallback(async () => {
    try {
      const owned = await payments.hasPurchased(PREMIUM_SKU)
      setState((s) => {
        if (owned) {
          return s.premium ? s : { ...s, premium: true, premiumAt: s.premiumAt || new Date().toISOString() }
        }
        return s.premium ? { ...s, premium: false, premiumAt: null } : s
      })
      return owned
    } catch {
      return null
    }
  }, [])

  // verify on mount, and again the moment a payment confirms
  useEffect(() => {
    void refreshPremium()
    const handle = payments.onPayment(() => {
      void refreshPremium()
    })
    return () => {
      if (handle && typeof handle.unsubscribe === 'function') handle.unsubscribe()
    }
  }, [refreshPremium])

  // persist every change — pearls, streak, sessions, tasks and coral progress
  // all survive a refresh. This is the app's only store.
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      /* storage full or blocked — the session still counts for this visit */
    }
  }, [state])

  /**
   * Fetch the account's saved reef and reconcile it with this device. A failed
   * fetch leaves the gate shut, so a cold offline start can never overwrite the
   * cloud copy with whatever this device happens to hold.
   */
  const pullFromCloud = useCallback(async () => {
    if (!auth.isAuthenticated()) return false
    setSync((prev) => ({ ...prev, status: 'syncing', error: null }))
    try {
      const row = await db.get(CLOUD_COLLECTION, CLOUD_ROW)
      const cloud = row && row.state && typeof row.state === 'object' ? row.state : null
      if (cloud) setState((s) => mergeProgress(s, cloud))
      else setState((s) => ({ ...s }))
      pushedRef.current = ''
      readyRef.current = true
      if (aliveRef.current) {
        setSync({ status: 'synced', at: new Date().toISOString(), error: null })
      }
      return true
    } catch (err) {
      if (aliveRef.current) {
        setSync({ status: 'error', at: null, error: (err && err.code) || 'failed' })
      }
      return false
    }
  }, [])

  // watch the identity, and re-sync the moment the network returns
  useEffect(() => {
    const stop = auth.onAuthChange((user) => {
      setAccount(user || null)
      readyRef.current = false
      pushedRef.current = ''
      if (!user) {
        if (aliveRef.current) setSync({ status: 'offline', at: null, error: null })
        return
      }
      void refreshPremium()
      void pullFromCloud()
    })
    const onOnline = () => {
      if (auth.isAuthenticated()) void pullFromCloud()
    }
    window.addEventListener('online', onOnline)
    return () => {
      if (typeof stop === 'function') stop()
      window.removeEventListener('online', onOnline)
    }
  }, [pullFromCloud, refreshPremium])

  // push this device's changes up, quietly and debounced
  useEffect(() => {
    if (!readyRef.current || !auth.isAuthenticated()) return undefined
    const payload = JSON.stringify(state)
    if (payload === pushedRef.current) return undefined
    if (pushTimer.current) clearTimeout(pushTimer.current)
    pushTimer.current = setTimeout(() => {
      pushTimer.current = null
      if (!aliveRef.current || !auth.isAuthenticated()) return
      setSync((prev) => ({ ...prev, status: 'syncing' }))
      db.upsert(CLOUD_COLLECTION, { state, savedAt: new Date().toISOString() }, CLOUD_ROW)
        .then(() => {
          pushedRef.current = payload
          if (aliveRef.current) {
            setSync({ status: 'synced', at: new Date().toISOString(), error: null })
          }
        })
        .catch((err) => {
          if (aliveRef.current) {
            setSync({ status: 'error', at: null, error: (err && err.code) || 'failed' })
          }
        })
    }, 1800)
    return () => {
      if (pushTimer.current) {
        clearTimeout(pushTimer.current)
        pushTimer.current = null
      }
    }
  }, [state])

  /** Open the platform's own sign-in sheet (email, Google, Apple, recovery). */
  const signInToSync = useCallback(async () => {
    try {
      const user = await auth.signIn()
      return user || null
    } catch {
      return null
    }
  }, [])

  const signOutOfSync = useCallback(() => {
    readyRef.current = false
    pushedRef.current = ''
    if (pushTimer.current) {
      clearTimeout(pushTimer.current)
      pushTimer.current = null
    }
    auth.signOut()
  }, [])

  // this device's own short key, remembered so re-minting refreshes the same
  // row instead of scattering a new code per tap
  const [oceanKey, setOceanKey] = useState(() => {
    try {
      const saved = localStorage.getItem(OCEAN_KEY_LS)
      return saved && isOceanKey(saved) ? formatOceanKey(oceanKeyBody(saved)) : null
    } catch {
      return null
    }
  })

  /**
   * Mint (or refresh) the 1-click Ocean Recovery Key: the whole reef written
   * under an AQUA-XXXX-XXXX code anyone can type on another device to pull it
   * back. Needs a connection — the offline code below is the no-network path.
   */
  const buildOceanKey = useCallback(async () => {
    const current = stateRef.current
    const body = oceanKeyBody(oceanKey) || mintOceanKeyBody()
    const payload = { ...current, sessions: current.sessions.slice(0, 120) }
    delete payload.premium
    delete payload.premiumAt
    try {
      await db.upsertShared(
        OCEAN_KEY_COLLECTION,
        { state: payload, savedAt: new Date().toISOString() },
        body,
        { visibleTo: 'public' }
      )
      const shown = formatOceanKey(body)
      setOceanKey(shown)
      try {
        localStorage.setItem(OCEAN_KEY_LS, shown)
      } catch {
        /* storage blocked — the key still works, it just isn't remembered */
      }
      return { ok: true, key: shown }
    } catch (err) {
      return { ok: false, reason: (err && err.code) || 'failed', say: err && err.say }
    }
  }, [oceanKey])

  /** Pull a reef back from a short Ocean Key — merged, never overwritten. */
  const restoreOceanKey = useCallback(async (code) => {
    if (!isOceanKey(code)) return { ok: false, reason: 'invalid' }
    const body = oceanKeyBody(code)
    if (body.length !== 8) return { ok: false, reason: 'invalid' }
    try {
      const row = await db.getShared(OCEAN_KEY_COLLECTION, body)
      const saved = row && row.state && typeof row.state === 'object' ? row.state : null
      if (!saved) return { ok: false, reason: 'notfound' }
      setState((s) => ({
        ...backfillDates(mergeProgress(s, saved)),
        premium: s.premium,
        premiumAt: s.premiumAt,
      }))
      const shown = formatOceanKey(body)
      setOceanKey(shown)
      try {
        localStorage.setItem(OCEAN_KEY_LS, shown)
      } catch {
        /* storage blocked — the reef is restored either way */
      }
      return { ok: true }
    } catch (err) {
      return { ok: false, reason: (err && err.code) || 'failed', say: err && err.say }
    }
  }, [])

  /**
   * A focus session was completed: +25 pearls, +1 session, streak rolls forward,
   * and the linked task gets credited. `opts.bonus` (0–1) tops the pearls up —
   * a group pod dive pays 20% more when at least two divers are inside.
   */
  const logFocus = useCallback((minutes, opts) => {
    const bonus =
      opts && Number.isFinite(opts.bonus) && opts.bonus > 0 ? Math.min(1, opts.bonus) : 0
    const earned = Math.round(PEARLS_PER_SESSION * (1 + bonus))
    const today = new Date()
    const todayKey = dayKey(today)
    let loggedTask = null
    setState((s) => {
      let streak = s.streak
      if (s.lastFocusDay !== todayKey) {
        const continued =
          s.lastFocusDay && differenceInCalendarDays(today, parseDayKey(s.lastFocusDay)) === 1
        streak = continued ? s.streak + 1 : 1
      }
      // stamp arrival days for anything this dive just unlocked
      const nowIso = today.toISOString()
      const nextMinutes = s.focusMinutes + minutes
      const ownedAt = { ...s.ownedAt }
      const coralsAt = { ...s.coralsAt }
      SPECIES.forEach((sp) => {
        if (sp.requireMinutes == null || ownedAt[sp.id]) return
        if (nextMinutes >= sp.requireMinutes) ownedAt[sp.id] = nowIso
      })
      const restoredFrom = Math.floor(s.focusMinutes / RESTORE_GOAL)
      const restoredTo = Math.floor(nextMinutes / RESTORE_GOAL)
      for (let i = restoredFrom; i < restoredTo && i < CORAL_SLOTS; i += 1) {
        if (!coralsAt[i]) coralsAt[i] = nowIso
      }

      const active = s.tasks.find((t) => t.id === s.activeTaskId && !t.done) || null
      loggedTask = active ? active.text : null
      const tasks = active
        ? s.tasks.map((t) =>
            t.id === active.id
              ? { ...t, minutes: t.minutes + minutes, sessions: t.sessions + 1 }
              : t
          )
        : s.tasks
      return {
        ...s,
        pearls: s.pearls + earned,
        pearlsEarned: (s.pearlsEarned || 0) + earned,
        focusMinutes: s.focusMinutes + minutes,
        completed: s.completed + 1,
        streak,
        bestStreak: Math.max(s.bestStreak || 0, streak),
        lastFocusDay: todayKey,
        ownedAt,
        coralsAt,
        tasks,
        sessions: [
          { id: `s${Date.now()}`, at: today.toISOString(), minutes, mode: 'focus', task: loggedTask },
          ...s.sessions,
        ].slice(0, 400),
      }
    })
    return { task: loggedTask, pearls: earned }
  }, [])

  /**
   * Buy a sanctuary resident with Ocean Pearls. Returns { ok, reason } so the
   * UI can explain a refusal instead of silently doing nothing.
   */
  const unlockWithPearls = useCallback(
    (id) => {
      const sp = SPECIES.find((s) => s.id === id)
      if (!sp || !sp.cost) return { ok: false, reason: 'not-for-sale' }
      if (state.owned.includes(id)) return { ok: false, reason: 'owned' }
      if (state.pearls < sp.cost) return { ok: false, reason: 'pearls' }
      setState((s) => {
        if (s.owned.includes(id) || s.pearls < sp.cost) return s
        return {
          ...s,
          pearls: s.pearls - sp.cost,
          owned: [...s.owned, id],
          ownedAt: { ...s.ownedAt, [id]: new Date().toISOString() },
        }
      })
      return { ok: true, spent: sp.cost, id: sp.id, name: t(`sp.${sp.id}.name`) }
    },
    [state.owned, state.pearls, t]
  )

  /**
   * Collect a finished badge's pearl reward. Returns { ok, reward } so the UI
   * can celebrate the exact amount — or explain that it is not ready yet.
   */
  const claimBadge = useCallback(
    (id) => {
      const badge = BADGES.find((b) => b.id === id)
      if (!badge) return { ok: false, reason: 'unknown' }
      if (state.claimedBadges.includes(id)) return { ok: false, reason: 'claimed' }
      if (badgeValue(state, badge.metric) < badge.target) return { ok: false, reason: 'not-ready' }
      setState((s) => {
        if (s.claimedBadges.includes(id)) return s
        if (badgeValue(s, badge.metric) < badge.target) return s
        return {
          ...s,
          pearls: s.pearls + badge.reward,
          pearlsEarned: (s.pearlsEarned || 0) + badge.reward,
          claimedBadges: [...s.claimedBadges, id],
          badgesAt: { ...s.badgesAt, [id]: new Date().toISOString() },
        }
      })
      return { ok: true, reward: badge.reward }
    },
    [state]
  )

  /**
   * Wear the neon frame a claimed badge handed out — or pass null to take it
   * off. Only frames the user actually earned can be worn.
   */
  const equipFrame = useCallback(
    (frame) => {
      if (frame == null) {
        setState((s) => (s.equippedFrame ? { ...s, equippedFrame: null } : s))
        return { ok: true, frame: null }
      }
      if (FRAME_IDS.indexOf(frame) === -1) return { ok: false, reason: 'unknown' }
      if (!state.claimedBadges.some((id) => BADGE_FRAMES[id] === frame)) {
        return { ok: false, reason: 'locked' }
      }
      setState((s) =>
        s.claimedBadges.some((id) => BADGE_FRAMES[id] === frame) ? { ...s, equippedFrame: frame } : s
      )
      return { ok: true, frame }
    },
    [state.claimedBadges]
  )

  /**
   * Claim a soundscape once its focus quest is satisfied. Unlocks are kept for
   * good — the quest only ever needs to be met once.
   */
  const claimSound = useCallback(
    (id) => {
      const sc = SOUNDSCAPES.find((s) => s.id === id)
      if (!sc) return { ok: false, reason: 'unknown' }
      if (state.unlockedSounds.includes(id)) return { ok: false, reason: 'unlocked' }
      if (questValue(state, sc.metric) < sc.target) return { ok: false, reason: 'not-ready' }
      setState((s) =>
        s.unlockedSounds.includes(id)
          ? s
          : { ...s, unlockedSounds: [...s.unlockedSounds, id] }
      )
      return { ok: true, id, name: t(`track.${id}`) }
    },
    [state, t]
  )

  /**
   * Feed the companion pearls. Three feedings raise one glow level. Returns the
   * outcome so the UI can celebrate a level-up (or explain a refusal).
   */
  const feedPet = useCallback(() => {
    const { level, fed } = state.pet
    if (level >= PET.maxLevel) return { ok: false, reason: 'max' }
    if (state.pearls < PET.feedCost) return { ok: false, reason: 'pearls' }
    const leveledUp = fed + 1 >= PET.feedsPerLevel
    setState((s) => {
      if (s.pet.level >= PET.maxLevel || s.pearls < PET.feedCost) return s
      const nextFed = s.pet.fed + 1
      const key = dayKey(new Date())
      const sameDay = s.daily && s.daily.day === key
      return {
        ...s,
        pearls: s.pearls - PET.feedCost,
        pet: nextFed >= PET.feedsPerLevel
          ? { level: Math.min(PET.maxLevel, s.pet.level + 1), fed: 0 }
          : { level: s.pet.level, fed: nextFed },
        daily: {
          day: key,
          claimed: sameDay ? s.daily.claimed : [],
          fed: (sameDay ? Math.max(0, num(s.daily.fed)) : 0) + 1,
          // feeding does not touch the quest streak
          streak: Math.max(0, num(s.daily.streak)),
          streakDay: typeof s.daily.streakDay === 'string' ? s.daily.streakDay : null,
        },
      }
    })
    return {
      ok: true,
      cost: PET.feedCost,
      leveledUp,
      level: leveledUp ? Math.min(PET.maxLevel, level + 1) : level,
    }
  }, [state.pet, state.pearls])

  /** Collect a daily quest's pearls. Claims expire automatically at midnight. */
  const claimDailyQuest = useCallback(
    (id) => {
      const quest = DAILY_QUESTS.find((q) => q.id === id)
      if (!quest) return { ok: false, reason: 'unknown' }
      const todayKey = dayKey(new Date())
      const claimedToday = state.daily.day === todayKey ? state.daily.claimed : []
      if (claimedToday.indexOf(id) !== -1) return { ok: false, reason: 'claimed' }
      if (dailyValue(state, quest.metric) < quest.target) return { ok: false, reason: 'not-ready' }
      // the streak the claim lands on decides what it is worth
      const streak = questStreak(state)
      const multiplier = streakMultiplier(streak)
      const reward = payoutFor(quest.reward, streak)
      setState((s) => {
        const key = dayKey(new Date())
        const done = s.daily.day === key ? s.daily.claimed : []
        if (done.indexOf(id) !== -1) return s
        if (dailyValue(s, quest.metric) < quest.target) return s
        const liveStreak = questStreak(s)
        return {
          ...s,
          pearls: s.pearls + payoutFor(quest.reward, liveStreak),
          pearlsEarned: (s.pearlsEarned || 0) + payoutFor(quest.reward, liveStreak),
          daily: {
            day: key,
            claimed: [...done, id],
            fed: s.daily.day === key ? Math.max(0, num(s.daily.fed)) : 0,
            streak: Math.max(1, liveStreak),
            streakDay: key,
          },
        }
      })
      return { ok: true, reward, multiplier, streak }
    },
    [state]
  )

  /**
   * A finished Smart Review deck pays Ocean Pearls and nudges the companion
   * forward. XP is not a new currency: each point advances Leo's feeding
   * progress by one step, as if he had been fed — without charging pearls.
   */
  const awardStudy = useCallback(
    (opts) => {
      const pearls = Math.max(0, Math.round(num(opts && opts.pearls, 0)))
      const xp = Math.max(0, Math.round(num(opts && opts.xp, 0)))
      const before = state.pet.level
      let level = state.pet.level
      let fed = state.pet.fed
      for (let i = 0; i < xp && level < PET.maxLevel; i += 1) {
        fed += 1
        if (fed >= PET.feedsPerLevel) {
          level += 1
          fed = 0
        }
      }
      if (level >= PET.maxLevel) fed = 0
      const leveledUp = level > before
      setState((s) => {
        const nextLevel = Math.max(s.pet.level, level)
        const nextFed =
          nextLevel >= PET.maxLevel
            ? 0
            : nextLevel === s.pet.level
              ? Math.max(s.pet.fed, fed)
              : fed
        return {
          ...s,
          pearls: s.pearls + pearls,
          pearlsEarned: (s.pearlsEarned || 0) + pearls,
          pet: { level: nextLevel, fed: nextFed },
        }
      })
      return { ok: true, pearls, xp, level, leveledUp }
    },
    [state.pet]
  )

  /** The user bailed out — nothing earned, the session is marked as polluted. */
  const logGiveUp = useCallback((elapsedSeconds = 0) => {
    setState((s) => ({
      ...s,
      polluted: s.polluted + 1,
      lastGiveUp: { at: new Date().toISOString(), seconds: Math.max(0, Math.round(elapsedSeconds)) },
    }))
  }, [])

  /**
   * The user left the tab during a strict focus session. The timer is paused by
   * the caller; here we count the stray and — when the penalty is on — take a
   * few pearls. Returns the number of pearls actually lost.
   */
  const applyStrayPenalty = useCallback(() => {
    const armed = state.settings.penalty
    const lost = armed ? Math.min(state.pearls, STRAY_PENALTY) : 0
    setState((s) => ({
      ...s,
      pearls: s.settings.penalty ? Math.max(0, s.pearls - STRAY_PENALTY) : s.pearls,
      strayed: (s.strayed || 0) + 1,
    }))
    return lost
  }, [state.settings.penalty, state.pearls])

  // ---------- tasks ----------
  const addTask = useCallback((text) => {
    const clean = str(String(text || '').trim(), 80)
    if (!clean) return
    setState((s) => {
      if (s.tasks.length >= 80) return s
      const task = {
        id: `t${Date.now()}${Math.random().toString(36).slice(2, 6)}`,
        text: clean,
        done: false,
        minutes: 0,
        sessions: 0,
        createdAt: new Date().toISOString(),
      }
      return {
        ...s,
        tasks: [...s.tasks, task],
        activeTaskId: s.activeTaskId || task.id,
      }
    })
  }, [])

  const toggleTask = useCallback((id) => {
    setState((s) => {
      const tasks = s.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
      const target = tasks.find((t) => t.id === id)
      return {
        ...s,
        tasks,
        activeTaskId: target && target.done ? null : s.activeTaskId,
      }
    })
  }, [])

  const removeTask = useCallback((id) => {
    setState((s) => ({
      ...s,
      tasks: s.tasks.filter((t) => t.id !== id),
      activeTaskId: s.activeTaskId === id ? null : s.activeTaskId,
    }))
  }, [])

  const setActiveTask = useCallback((id) => {
    setState((s) => ({
      ...s,
      activeTaskId: s.activeTaskId === id ? null : id,
    }))
  }, [])

  // ---------- settings ----------
  const setSetting = useCallback((key, value) => {
    if (!Object.prototype.hasOwnProperty.call(DEFAULT_SETTINGS, key)) return
    setState((s) => ({ ...s, settings: { ...s.settings, [key]: !!value } }))
  }, [])

  // ---------- ocean themes ----------
  /** Buy a theme with Ocean Pearls and wear it straight away. */
  const unlockTheme = useCallback(
    (id) => {
      const th = THEMES.find((x) => x.id === id)
      if (!th) return { ok: false, reason: 'unknown' }
      // premium wears any theme without spending pearls
      if (state.premium) {
        setState((s) => ({ ...s, theme: id }))
        return { ok: true, premium: true, id }
      }
      if (state.themesOwned.includes(id)) return { ok: false, reason: 'owned' }
      if (state.pearls < th.cost) return { ok: false, reason: 'pearls' }
      setState((s) => {
        if (s.themesOwned.includes(id) || s.pearls < th.cost) return s
        return {
          ...s,
          pearls: s.pearls - th.cost,
          themesOwned: [...s.themesOwned, id],
          theme: id,
        }
      })
      return { ok: true, spent: th.cost, id: th.id, name: t(`theme.${th.id}.name`) }
    },
    [state.themesOwned, state.pearls, state.premium, t]
  )

  /** Wear a theme you already own. */
  const setTheme = useCallback(
    (id) => {
      if (!THEMES.some((x) => x.id === id)) return { ok: false, reason: 'unknown' }
      if (!state.premium && !state.themesOwned.includes(id)) return { ok: false, reason: 'locked' }
      setState((s) => (s.premium || s.themesOwned.includes(id) ? { ...s, theme: id } : s))
      return { ok: true }
    },
    [state.themesOwned, state.premium]
  )

  /**
   * Wipe pearls, streaks, stats, sessions, tasks and sanctuary — keep settings.
   * A theme was paid for with pearls, so the paint job survives the reset.
   */
  const resetProgress = useCallback(() => {
    setState((s) => ({
      ...normalize(null),
      settings: s.settings,
      theme: s.theme,
      themesOwned: s.themesOwned,
      // a tier that was paid for is not progress — it survives the reset
      premium: s.premium,
      premiumAt: s.premiumAt,
    }))
  }, [])

  /** Everything worth keeping, in a shape a backup file can carry. */
  const exportSnapshot = useCallback(
    () => ({
      app: 'aquafocus',
      version: 1,
      exportedAt: new Date().toISOString(),
      data: { ...state },
    }),
    [state]
  )

  /**
   * Restore a backup file. Accepts either our own wrapper ({ app, data }) or a
   * bare saved state. Everything is funnelled through normalize() so a hand-
   * edited or truncated file can never leave the app in a broken shape.
   */
  const importProgress = useCallback((raw) => {
    let payload = raw
    if (payload && typeof payload === 'object' && payload.app === 'aquafocus' && payload.data) {
      payload = payload.data
    }
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return { ok: false, reason: 'invalid' }
    }
    const looksLikeUs = ['pearls', 'focusMinutes', 'sessions', 'owned', 'tasks'].some(
      (k) => k in payload
    )
    if (!looksLikeUs) return { ok: false, reason: 'invalid' }
    // a backup carries progress, not a paid tier — the server decides that
    setState((s) => ({
      ...backfillDates(normalize(payload)),
      premium: s.premium,
      premiumAt: s.premiumAt,
    }))
    return { ok: true }
  }, [])

  /** A copyable code that carries this reef to another device. */
  const buildRecoveryKey = useCallback(() => {
    const current = stateRef.current
    const payload = {
      ...current,
      // keep the code short enough to save by hand — the newest dives only
      sessions: current.sessions.slice(0, 60),
    }
    delete payload.premium
    delete payload.premiumAt
    return `AQF1-${b64encode(JSON.stringify(payload))}`
  }, [])

  /** Restore a reef from a recovery key. Shaped exactly like a backup file. */
  const applyRecoveryKey = useCallback(
    (code) => {
      const cleaned = String(code || '').replace(/\s+/g, '')
      if (!cleaned) return { ok: false, reason: 'invalid' }
      const body = cleaned.slice(0, 5).toUpperCase() === 'AQF1-' ? cleaned.slice(5) : cleaned
      try {
        const parsed = JSON.parse(b64decode(body))
        return importProgress(parsed)
      } catch {
        return { ok: false, reason: 'invalid' }
      }
    },
    [importProgress]
  )

  const value = useMemo(() => {
    const { pearls, focusMinutes, sessions } = state
    const isPremium = state.premium === true
    const today = new Date()
    // daily quest claims are only valid for the day they were made
    const dailyClaimed = state.daily && state.daily.day === dayKey(today) ? state.daily.claimed : []
    // the streak bonus quests pay at right now
    const questStreakNow = questStreak(state)
    const questMultiplier = streakMultiplier(questStreakNow)

    const levelIndex = LEVELS.reduce((acc, l, i) => (focusMinutes >= l.at ? i : acc), 0)
    const rawLevel = LEVELS[levelIndex]
    const level = { ...rawLevel, name: t(`level.${rawLevel.level}`) }
    const rawNext = LEVELS[levelIndex + 1] || null
    const nextLevel = rawNext ? { ...rawNext, name: t(`level.${rawNext.level}`) } : null
    const levelSpan = nextLevel ? nextLevel.at - level.at : 1
    const levelProgress = nextLevel
      ? Math.min(1, Math.max(0, (focusMinutes - level.at) / levelSpan))
      : 1

    const restored = Math.floor(focusMinutes / RESTORE_GOAL)
    const intoCoral = focusMinutes % RESTORE_GOAL
    const restorePercent = Math.min(100, Math.round((intoCoral / RESTORE_GOAL) * 100))

    // a streak only stays alive if the last focus day is today or yesterday
    const streakAlive =
      state.lastFocusDay && differenceInCalendarDays(today, parseDayKey(state.lastFocusDay)) <= 1
    const streak = streakAlive ? state.streak : 0

    const minutesToday = sessions
      .filter((s) => isSameDay(new Date(s.at), today))
      .reduce((a, s) => a + s.minutes, 0)

    const sessionsToday = sessions.filter((s) => isSameDay(new Date(s.at), today)).length

    const week = Array.from({ length: 7 }).map((_, i) => {
      const day = subDays(today, 6 - i)
      const daySessions = sessions.filter((s) => isSameDay(new Date(s.at), day))
      const minutes = daySessions.reduce((a, s) => a + s.minutes, 0)
      return {
        key: dayKey(day),
        label: format(day, 'EEEEE'),
        dayName: format(day, 'EEE'),
        date: format(day, 'd'),
        minutes,
        sessions: daySessions.length,
        isToday: isSameDay(day, today),
      }
    })

    const activeTask = state.tasks.find((t) => t.id === state.activeTaskId && !t.done) || null

    return {
      pearls,
      pearlsEarned: state.pearlsEarned || 0,
      streak,
      focusMinutes,
      sessions,
      logFocus,
      logGiveUp,
      completed: state.completed,
      polluted: state.polluted,
      lastFocusDay: state.lastFocusDay,
      level,
      nextLevel,
      levelProgress,
      restored,
      restorePercent,
      intoCoral,
      coralName: t(`coral.${CORAL_KEYS[restored % CORAL_KEYS.length]}`),
      minutesToday,
      sessionsToday,
      sessionCount: sessions.length,
      week,
      owned: state.owned,
      unlockWithPearls,
      // tasks
      tasks: state.tasks,
      activeTask,
      activeTaskId: state.activeTaskId,
      openTasks: state.tasks.filter((t) => !t.done).length,
      doneTasks: state.tasks.filter((t) => t.done).length,
      taskMinutes: state.tasks.reduce((a, t) => a + t.minutes, 0),
      addTask,
      toggleTask,
      removeTask,
      setActiveTask,
      // settings + reset
      settings: state.settings,
      setSetting,
      resetProgress,
      // strict lockdown
      strayed: state.strayed || 0,
      strayPenalty: STRAY_PENALTY,
      applyStrayPenalty,
      species: SPECIES.map((sp) => {
        const bought = state.owned.includes(sp.id)
        const byTime = sp.requireMinutes != null && focusMinutes >= sp.requireMinutes
        const minutesLeft = sp.requireMinutes != null ? Math.max(0, sp.requireMinutes - focusMinutes) : 0
        return {
          ...sp,
          name: t(`sp.${sp.id}.name`),
          note: t(`sp.${sp.id}.note`),
          unlocked: bought || byTime,
          source: bought ? 'pearls' : byTime ? 'time' : null,
          // the day this resident arrived — null when an older build recorded
          // the unlock but never a date
          unlockedAt: state.ownedAt[sp.id] || null,
          minutesLeft,
          progress: sp.requireMinutes ? Math.min(1, focusMinutes / sp.requireMinutes) : 0,
          affordable: sp.cost != null && pearls >= sp.cost,
          shortBy: sp.cost != null ? Math.max(0, sp.cost - pearls) : 0,
        }
      }),
      corals: Array.from({ length: CORAL_SLOTS }).map((_, i) => ({
        id: `c${i}`,
        slot: i,
        name: t(`coral.${CORAL_KEYS[i % CORAL_KEYS.length]}`),
        unlocked: i < restored,
        partial: i === restored ? restorePercent / 100 : 0,
        unlockedAt: state.coralsAt[i] || null,
      })),
      // ---------- achievements ----------
      badges: BADGES.map((b) => {
        const value = badgeValue(state, b.metric)
        const claimed = state.claimedBadges.includes(b.id)
        const complete = value >= b.target
        return {
          id: b.id,
          unit: b.unit,
          target: b.target,
          reward: b.reward,
          value: Math.min(value, b.target),
          progress: b.target > 0 ? Math.min(1, value / b.target) : 1,
          title: t(`badge.${b.id}.title`),
          desc: t(`badge.${b.id}.desc`),
          complete,
          claimed,
          claimable: complete && !claimed,
          claimedAt: state.badgesAt[b.id] || null,
        }
      }),
      claimBadge,
      // ---------- wearable badge frames ----------
      equippedFrame: state.equippedFrame || null,
      equipFrame,
      // one entry per frame the user has actually earned, with how many badges
      // grant it — the Achievements page turns these into wear buttons
      frameOptions: FRAME_IDS.filter((f) =>
        state.claimedBadges.some((id) => BADGE_FRAMES[id] === f)
      ).map((f) => ({
        id: f,
        count: state.claimedBadges.filter((id) => BADGE_FRAMES[id] === f).length,
        worn: state.equippedFrame === f,
      })),
      // ---------- deep soundscapes, terrains ----------
      soundscapes: SOUNDSCAPES.map((sc) => {
        const value = questValue(state, sc.metric)
        // premium opens every loop immediately; the quest is still there to
        // claim for good once the tier is gone
        const claimed = state.unlockedSounds.includes(sc.id)
        const unlocked = claimed || isPremium
        return {
          id: sc.id,
          premium: isPremium && !claimed,
          url: sc.url,
          tint: sc.tint,
          metric: sc.metric,
          name: t(`track.${sc.id}`),
          quest: t(`quest.${sc.metric}`, { n: sc.target }),
          target: sc.target,
          value: Math.min(value, sc.target),
          progress: sc.target > 0 ? Math.min(1, value / sc.target) : 1,
          unlocked,
          claimed,
          claimable: !unlocked && value >= sc.target,
        }
      }),
      claimSound,
      soundsUnlocked: isPremium
        ? SOUNDSCAPES.length
        : SOUNDSCAPES.filter((sc) => state.unlockedSounds.includes(sc.id)).length,
      soundsTotal: SOUNDSCAPES.length,
      biomes: BIOMES.map((b) => ({
        id: b.id,
        at: b.at,
        accent: b.accent,
        name: t(`biome.${b.id}.name`),
        note: t(`biome.${b.id}.note`),
        unlocked: focusMinutes >= b.at,
        minutesLeft: Math.max(0, b.at - focusMinutes),
        progress: Math.min(1, focusMinutes / b.at),
      })),
      badgeCount: BADGES.length,
      badgesClaimed: state.claimedBadges.length,
      badgesClaimable: BADGES.filter(
        (b) => badgeValue(state, b.metric) >= b.target && !state.claimedBadges.includes(b.id)
      ).length,
      // ---------- companion ----------
      pet: {
        name: t('pet.name'),
        level: state.pet.level,
        fed: state.pet.level >= PET.maxLevel ? 0 : state.pet.fed,
        feedsPerLevel: PET.feedsPerLevel,
        maxLevel: PET.maxLevel,
        maxed: state.pet.level >= PET.maxLevel,
        cost: PET.feedCost,
        affordable: pearls >= PET.feedCost,
        // the lifetime tier puts a gold crown on the companion
        crown: isPremium,
        // 0 → 1 across the glow levels — drives the halo in the UI
        glow: PET.maxLevel > 1 ? (state.pet.level - 1) / (PET.maxLevel - 1) : 1,
      },
      feedPet,
      // ---------- daily quests ----------
      dailyQuests: DAILY_QUESTS.map((q) => {
        const claimedToday = dailyClaimed.indexOf(q.id) !== -1
        const value = dailyValue(state, q.metric)
        return {
          id: q.id,
          target: q.target,
          baseReward: q.reward,
          // what this quest actually pays right now, streak included
          reward: payoutFor(q.reward, questStreakNow),
          title: t(`daily.${q.id}.title`, { n: q.target }),
          value: Math.min(value, q.target),
          progress: q.target > 0 ? Math.min(1, value / q.target) : 1,
          complete: value >= q.target,
          claimed: claimedToday,
          claimable: value >= q.target && !claimedToday,
        }
      }),
      claimDailyQuest,
      // ---------- Smart Review — a finished deck pays pearls + Leo XP ----------
      awardStudy,
      dailyClaimable: DAILY_QUESTS.filter((q) => {
        const v = dailyValue(state, q.metric)
        return v >= q.target && dailyClaimed.indexOf(q.id) === -1
      }).length,
      todayFeeds: dailyValue(state, 'todayFeeds'),
      // ---------- daily quest streak ----------
      // consecutive days of claimed quests, and the bonus they now pay
      questStreak: questStreakNow,
      questMultiplier,
      questStreakGoal: DAILY_STREAK_GOAL,
      questStreakProgress: Math.min(1, questStreakNow / DAILY_STREAK_GOAL),
      bestStreak: Math.max(state.bestStreak || 0, streak),
      // ---------- ocean themes ----------
      activeTheme: THEMES.find((th) => th.id === state.theme) || THEMES[0],
      themes: THEMES.map((th) => {
        const bought = state.themesOwned.indexOf(th.id) !== -1
        // premium wears every theme without spending pearls
        const owned = bought || isPremium
        return {
          id: th.id,
          cost: th.cost,
          accent: th.accent,
          accent2: th.accent2,
          accentRgb: th.accentRgb,
          name: t(`theme.${th.id}.name`),
          note: t(`theme.${th.id}.note`),
          owned,
          free: isPremium && !bought,
          active: state.theme === th.id,
          affordable: pearls >= th.cost,
        }
      }),
      themesOwned: isPremium ? THEMES.length : state.themesOwned.length,
      unlockTheme,
      setTheme,
      exportSnapshot,
      importProgress,
      // ---------- lifetime premium ----------
      premium: isPremium,
      premiumAt: state.premiumAt,
      premiumPrice: PREMIUM_PRICE,
      refreshPremium,
      // ---------- account + cloud sync ----------
      // localStorage stays the instant store; the cloud row follows the account
      account,
      accountName: (account && (account.displayName || account.email)) || null,
      accountEmail: (account && account.email) || null,
      syncStatus: account ? sync.status : 'offline',
      syncAt: sync.at,
      syncError: sync.error,
      signInToSync,
      signOutOfSync,
      syncNow: pullFromCloud,
      buildRecoveryKey,
      applyRecoveryKey,
      // the short 1-click Ocean key (cloud lookup) + the long offline code
      oceanKey,
      buildOceanKey,
      restoreOceanKey,
      isOceanKey,
      // what lives in the personal basin right now — unlocked things only
      reefSpecies: SPECIES.filter(
        (sp) =>
          state.owned.includes(sp.id) ||
          (sp.requireMinutes != null && focusMinutes >= sp.requireMinutes)
      ).map((sp) => ({
        ...sp,
        type: 'species',
        name: t(`sp.${sp.id}.name`),
        note: t(`sp.${sp.id}.note`),
        via: state.owned.includes(sp.id) ? 'pearls' : 'time',
        unlockedAt: state.ownedAt[sp.id] || null,
      })),
      reefCorals: Array.from({ length: CORAL_SLOTS })
        .map((_, i) => ({
          id: `c${i}`,
          slot: i,
          type: 'coral',
          name: t(`coral.${CORAL_KEYS[i % CORAL_KEYS.length]}`),
          unlockedAt: state.coralsAt[i] || null,
          unlocked: i < restored,
        }))
        .filter((c) => c.unlocked),
      speciesTotal: SPECIES.length,
      coralTotal: CORAL_SLOTS,
      speciesUnlocked: SPECIES.filter(
        (sp) =>
          state.owned.includes(sp.id) ||
          (sp.requireMinutes != null && focusMinutes >= sp.requireMinutes)
      ).length,
      nextSpecies:
        SPECIES.filter((sp) => sp.requireMinutes != null && focusMinutes < sp.requireMinutes).sort(
          (a, b) => a.requireMinutes - b.requireMinutes
        )[0] || null,
    }
  }, [
    state, t, logFocus, logGiveUp, unlockWithPearls, addTask, toggleTask, removeTask,
    setActiveTask, setSetting, resetProgress, claimBadge, equipFrame, claimSound, exportSnapshot,
    importProgress, applyStrayPenalty, feedPet, claimDailyQuest, unlockTheme, setTheme,
    refreshPremium, account, sync, signInToSync, signOutOfSync, pullFromCloud,
    buildRecoveryKey, applyRecoveryKey, awardStudy,
  ])

  return <AquaContext.Provider value={value}>{children}</AquaContext.Provider>
}

export function useAqua() {
  const ctx = useContext(AquaContext)
  if (!ctx) throw new Error('useAqua must be used inside AquaProvider')
  return ctx
}
