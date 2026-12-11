import React, { useEffect, useState } from 'react'
import { HashRouter, Routes, Route, NavLink, useLocation } from 'react-router-dom'
import {
  Timer, Fish, BarChart3, Headphones, Flame, Droplets, Waves, Settings, Languages, Trophy, Lock, Users,
  BookOpen,
} from 'lucide-react'
import { I18nProvider, useI18n } from './hooks/useI18n'
import { AquaProvider, useAqua } from './hooks/useAqua'
import { ZenProvider, useZen } from './hooks/useZen'
import { LockdownProvider, useLockdown } from './hooks/useLockdown'
import SettingsModal from './components/SettingsModal'
import AdBanner from './components/AdBanner'
import LanguageModal from './components/LanguageModal'
import ThemeStore from './components/ThemeStore'
import PremiumModal from './components/PremiumModal'
import TimerPage from './pages/TimerPage'
import MyReef from './pages/MyReef'
import Sanctuary from './pages/Sanctuary'
import Stats from './pages/Stats'
import Sounds from './pages/Sounds'
import Achievements from './pages/Achievements'
import StudyRooms from './pages/StudyRooms'
import Flashcards from './pages/Flashcards'
const NAV = [
  { to: '/', labelKey: 'nav.timer', shortKey: 'nav.timer', icon: Timer, end: true },
  { to: '/rooms', labelKey: 'rooms.nav', shortKey: 'rooms.navShort', icon: Users },
  { to: '/flashcards', labelKey: 'nav.flashcards', shortKey: 'nav.flashcardsShort', icon: BookOpen },
  { to: '/reef', labelKey: 'nav.myReef', shortKey: 'nav.myReefShort', icon: Waves },
  { to: '/sanctuary', labelKey: 'nav.sanctuary', shortKey: 'nav.gallery', icon: Fish },
  { to: '/stats', labelKey: 'nav.stats', shortKey: 'nav.stats', icon: BarChart3 },
  { to: '/achievements', labelKey: 'nav.achievements', shortKey: 'nav.badgesShort', icon: Trophy },
  { to: '/sounds', labelKey: 'nav.sounds', shortKey: 'nav.sounds', icon: Headphones },
]

function TopBar({ onOpenSettings, onOpenLanguage }) {
  const { pearls, streak, level } = useAqua()
  const { t, lang } = useI18n()
  return (
    <header className="bar-top shrink-0 border-b border-white/[0.06] backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-2 px-4 md:px-8">
        <div className="flex min-w-0 flex-col justify-center leading-tight">
          <span className="glow-cyan text-[9px] font-semibold uppercase tracking-[0.32em] md:hidden">
            AquaFocus
          </span>
          <span className="flex items-center gap-1.5 text-[11px] font-medium text-cyan-50/80 md:text-sm">
            <Waves size={13} className="shrink-0 text-primary" />
            <span className="truncate">
              {t('level.label', { n: level.level })}
              <span className="text-cyan-50/40"> · </span>
              {level.name}
            </span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="glass flex h-9 items-center gap-1.5 rounded-full px-3">
            <Droplets size={14} className="text-primary" />
            <span className="glow-gold tabnum text-[13px] font-semibold">{pearls}</span>
          </div>
          <div className="glass flex h-9 items-center gap-1.5 rounded-full px-3">
            <Flame size={14} className="text-secondary" />
            <span className="glow-coral tabnum text-[13px] font-semibold">{streak}</span>
            <span className="hidden text-[10px] uppercase tracking-wider text-cyan-50/45 sm:inline">
              {t('common.day')}
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenLanguage}
            aria-label={t('common.openLanguage')}
            className="glass flex h-9 items-center gap-1 rounded-full px-2.5 text-cyan-50/60 transition hover:text-primary active:scale-95"
          >
            <Languages size={15} />
            <span className="hidden text-[10px] font-semibold uppercase tracking-wider sm:inline">
              {lang}
            </span>
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={t('common.openSettings')}
            className="glass flex h-9 w-9 items-center justify-center rounded-full text-cyan-50/60 transition hover:text-primary active:scale-95"
          >
            <Settings size={15} />
          </button>
        </div>
      </div>
    </header>
  )
}

function SideNav({ onOpenPremium }) {
  const { level, levelProgress } = useAqua()
  const { t } = useI18n()
  const { locked, diving, flash } = useLockdown()

  // strict lockdown: the reef holds the user on the timer until the dive ends
  const guard = (event) => {
    if (!locked) return
    event.preventDefault()
    event.stopPropagation()
    flash(t('lockdown.engaged'), t('lockdown.navBlocked'))
  }
  return (
    <aside className="bar-side hidden w-60 shrink-0 flex-col gap-2 overflow-y-auto overscroll-contain sidebar-edge px-4 py-6 md:flex">
      <div className="mb-4 px-2">
        <div className="neon-title font-display text-2xl tracking-tight">
          Aqua<span className="glow-cyan">Focus</span>
        </div>
        <p className="mt-1 text-[11px] uppercase tracking-[0.22em] text-cyan-50/35">
          {t('app.tagline')}
        </p>
      </div>

      <nav className="flex flex-col gap-1">
        {NAV.map(({ to, labelKey, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={guard}
            aria-disabled={locked || undefined}
            className={({ isActive }) =>
              [
                'group flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm transition',
                isActive
                  ? 'is-glow-cyan bg-primary/15 text-white'
                  : 'text-cyan-50/55 hover:bg-white/5 hover:text-cyan-50',
              ].join(' ')
            }
          >
            {({ isActive }) => (
              <>
                <Icon size={17} className={isActive ? 'text-primary' : 'text-cyan-50/45 group-hover:text-primary/80'} />
                {t(labelKey)}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="glass card-glow mt-auto shrink-0 rounded-3xl p-4">
        <p className="text-[10px] uppercase tracking-[0.22em] text-cyan-50/40">{t('level.title')}</p>
        <p className="mt-1 font-display text-base text-white">
          {t('level.label', { n: level.level })}
        </p>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-primary to-secondary transition-all duration-700"
            style={{ width: `${Math.round(levelProgress * 100)}%` }}
          />
        </div>
        <p className="mt-2 text-[11px] text-cyan-50/45">
          {t('level.toNext', { n: Math.round(levelProgress * 100) })}
        </p>
      </div>

      {/* the free tier's sponsor card — the sidebar's last resident. It folds
          away while a countdown runs, Deep Dive is armed, or zen hides the
          chrome; premium users never see it at all */}
      {!diving && (
        <AdBanner
          variant="card"
          slot="sidebar-bottom"
          className="mt-2"
          onUpgrade={onOpenPremium}
        />
      )}
    </aside>
  )
}

function BottomNav() {
  const { t } = useI18n()
  const { locked, flash } = useLockdown()

  const guard = (event) => {
    if (!locked) return
    event.preventDefault()
    event.stopPropagation()
    flash(t('lockdown.engaged'), t('lockdown.navBlocked'))
  }

  return (
    <nav className="bar-nav fixed bottom-0 left-0 right-0 z-30 border-t border-white/[0.08] pb-[env(safe-area-inset-bottom,0px)] backdrop-blur-2xl md:hidden">
      <div className="mx-auto flex max-w-lg items-stretch justify-around px-1 pt-1.5">
        {NAV.map(({ to, shortKey, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={guard}
            aria-disabled={locked || undefined}
            className={({ isActive }) =>
              [
                'relative flex min-h-[52px] flex-1 flex-col items-center justify-center gap-1 rounded-2xl px-0.5 py-1.5 transition',
                isActive ? 'text-primary' : 'text-cyan-50/45 active:scale-95',
              ].join(' ')
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <span className="absolute -top-[7px] h-[3px] w-7 rounded-full bg-primary shadow-[0_0_12px_rgb(var(--color-primary)/0.9)]" />
                )}
                <Icon
                  size={19}
                  strokeWidth={isActive ? 2.2 : 1.8}
                  className={isActive ? 'drop-shadow-[0_0_9px_rgb(var(--color-primary)/0.8)]' : ''}
                />
                <span className="w-full truncate text-center text-[9.5px] font-medium tracking-tight">{t(shortKey)}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

function LockdownBanner() {
  const { notice, clear } = useLockdown()
  const { t } = useI18n()

  React.useEffect(() => {
    if (!notice) return undefined
    const id = setTimeout(clear, 4200)
    return () => clearTimeout(id)
  }, [notice, clear])

  if (!notice) return null

  return (
    <div className="pointer-events-none fixed inset-x-0 top-[calc(0.75rem+env(safe-area-inset-top,0px))] z-40 flex justify-center px-4">
      <div
        key={notice.id}
        role="status"
        aria-live="assertive"
        className="lockdown-toast anim-fadeup flex max-w-sm items-start gap-2.5 rounded-2xl border border-secondary/45 bg-[#1B0E1E]/90 px-4 py-3 backdrop-blur-xl"
      >
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary/20 text-secondary">
          <Lock size={15} />
        </span>
        <div className="min-w-0">
          <p className="glow-coral text-[12.5px] font-semibold">{notice.title}</p>
          {notice.body && (
            <p className="mt-0.5 text-[11px] leading-snug text-cyan-50/60">{notice.body}</p>
          )}
          <p className="mt-1 text-[9.5px] uppercase tracking-[0.16em] text-cyan-50/30">
            {t('lockdown.strictLabel')}
          </p>
        </div>
      </div>
    </div>
  )
}

function ScrollReset() {
  const { pathname } = useLocation()
  useEffect(() => {
    document.querySelectorAll('[data-scroll-root]').forEach((el) => {
      el.scrollTop = 0
    })
  }, [pathname])
  return null
}

function ThemeApplier() {
  const { activeTheme } = useAqua()
  // one attribute repaints every surface — water, glow, ring, rims
  useEffect(() => {
    document.documentElement.dataset.theme = activeTheme.id
  }, [activeTheme.id])
  return null
}

function Shell() {
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [languageOpen, setLanguageOpen] = useState(false)
  const [themesOpen, setThemesOpen] = useState(false)
  const [premiumOpen, setPremiumOpen] = useState(false)
  const { zen } = useZen()

  return (
    <HashRouter>
      <div className="ocean-bg relative flex h-full">
        <ThemeApplier />
        <LockdownBanner />
        <div className="relative z-10 flex h-full w-full">
          {!zen && <SideNav onOpenPremium={() => setPremiumOpen(true)} />}
          <div className="flex min-w-0 flex-1 flex-col overflow-hidden pt-[env(safe-area-inset-top)] md:pt-0">
            {/* zen mode folds the chrome away so only the ocean and the
                countdown remain — a slow collapse, not a hard cut */}
            <div
              className={[
                'shrink-0 overflow-hidden transition-all duration-500 ease-out',
                zen ? 'max-h-0 opacity-0' : 'max-h-48 opacity-100',
              ].join(' ')}
            >
              <TopBar
                onOpenSettings={() => setSettingsOpen(true)}
                onOpenLanguage={() => setLanguageOpen(true)}
              />
            </div>
            <main className="min-h-0 flex-1 overflow-hidden">
              <ScrollReset />
              <Routes>
                <Route path="/" element={<TimerPage />} />
                <Route path="/reef" element={<MyReef />} />
                <Route path="/sanctuary" element={<Sanctuary />} />
                <Route path="/stats" element={<Stats />} />
                <Route path="/achievements" element={<Achievements />} />
                <Route path="/sounds" element={<Sounds />} />
                <Route path="/rooms" element={<StudyRooms />} />
                <Route path="/flashcards" element={<Flashcards />} />
                <Route path="/rooms/:code" element={<StudyRooms />} />
                <Route path="*" element={<TimerPage />} />
              </Routes>
            </main>
            {!zen && <BottomNav />}
          </div>
        </div>
        <SettingsModal
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          onOpenLanguage={() => {
            setSettingsOpen(false)
            setLanguageOpen(true)
          }}
          onOpenThemes={() => {
            setSettingsOpen(false)
            setThemesOpen(true)
          }}
          onOpenPremium={() => {
            setSettingsOpen(false)
            setPremiumOpen(true)
          }}
        />
        <LanguageModal open={languageOpen} onClose={() => setLanguageOpen(false)} />
        <ThemeStore open={themesOpen} onClose={() => setThemesOpen(false)} />
        <PremiumModal open={premiumOpen} onClose={() => setPremiumOpen(false)} />
      </div>
    </HashRouter>
  )
}

export default function App() {
  return (
    <I18nProvider>
      <AquaProvider>
        <ZenProvider>
          <LockdownProvider>
            <Shell />
          </LockdownProvider>
        </ZenProvider>
      </AquaProvider>
    </I18nProvider>
  )
}
