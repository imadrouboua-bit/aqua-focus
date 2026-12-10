import React, { useEffect, useState } from 'react'
import {
  Waves, CloudRain, Feather, Music, Bell, Wind, Play, Pause, Volume2, VolumeX, Droplets,
  Lock, Check, Sparkles, Crown,
} from 'lucide-react'
import { useAmbient } from '../hooks/useAmbient'
import { useI18n } from '../hooks/useI18n'
import { useAqua } from '../hooks/useAqua'

const BUBBLES_URL =
  'https://api.whacka.app/storage/v1/object/public/app-audio/33b92abe-a738-4d02-b6be-5062a4b83d26/30a6cba8-5605-48e1-bf9a-da1c2cabe9da.mp3'

const TRACKS = [
  { id: 'ocean-waves', cat: 'nature', icon: Waves, tint: '#48CAE4' },
  { id: 'underwater-bubbles', cat: 'nature', icon: Droplets, tint: '#8FE9F2', url: BUBBLES_URL },
  { id: 'rain-roof', cat: 'nature', icon: CloudRain, tint: '#7FB8F0' },
  { id: 'rain-window', cat: 'nature', icon: CloudRain, tint: '#7FB8F0' },
  { id: 'creek', cat: 'nature', icon: Waves, tint: '#8FE9F2' },
  { id: 'forest-birds', cat: 'nature', icon: Feather, tint: '#8FE9C0' },
  { id: 'fireplace', cat: 'nature', icon: Feather, tint: '#FFB27A' },
  { id: 'white-noise', cat: 'noise', icon: Wind, tint: '#C9D6E6' },
  { id: 'pink-noise', cat: 'noise', icon: Wind, tint: '#FFB0CD' },
  { id: 'brown-noise', cat: 'noise', icon: Wind, tint: '#D8B79A' },
  { id: 'drone-warm', cat: 'noise', icon: Wind, tint: '#B7A6F0' },
  { id: 'piano-calm', cat: 'piano', icon: Music, tint: '#A8D8F0' },
  { id: 'piano-nocturne', cat: 'piano', icon: Music, tint: '#A8C4F0' },
  { id: 'lullaby', cat: 'piano', icon: Music, tint: '#FFC3DC' },
  { id: 'music-box', cat: 'piano', icon: Music, tint: '#FFD9A8' },
  { id: 'ambient-pad', cat: 'breath', icon: Wind, tint: '#9CE8DC' },
  { id: 'singing-bowl', cat: 'bells', icon: Bell, tint: '#FFD98F' },
  { id: 'meditation-bell', cat: 'bells', icon: Bell, tint: '#FFE2A8' },
  { id: 'gong-fade', cat: 'bells', icon: Bell, tint: '#EFC58F' },
  { id: 'breath-guide', cat: 'breath', icon: Wind, tint: '#A0E7F5' },
  { id: 'heartbeat', cat: 'breath', icon: Wind, tint: '#FF9FB4' },
]

// an icon per deep soundscape, chosen so each card reads at a glance
const DEEP_ICONS = {
  'deep-whispers': Waves,
  'night-rain': CloudRain,
  'coral-breeze': Feather,
  'abyss-noise': Wind,
  'whale-song': Music,
  'whisper-tides': Waves,
  'abyss-echoes': Droplets,
  'serene-lagoon': Waves,
  'midnight-current': Wind,
}

const CATS = ['all', 'nature', 'noise', 'piano', 'bells', 'breath']

export default function Sounds() {
  const store = useAmbient()
  const aqua = useAqua()
  const { t } = useI18n()
  const [cat, setCat] = useState('all')
  const [toast, setToast] = useState(null)

  const deep = aqua.soundscapes.map((sc) => ({
    ...sc,
    icon: DEEP_ICONS[sc.id] || Waves,
  }))
  const allTracks = [...TRACKS, ...deep]
  const list = cat === 'all' ? TRACKS : TRACKS.filter((track) => track.cat === cat)
  const active = allTracks.find((track) => track.id === store.currentId) || null
  const activeName = active ? t(`track.${active.id}`) : null

  useEffect(() => {
    if (!toast) return undefined
    const id = setTimeout(() => setToast(null), 4000)
    return () => clearTimeout(id)
  }, [toast])

  const claim = (sc) => {
    const res = aqua.claimSound(sc.id)
    if (res.ok) {
      setToast({ title: t('locker.claimToastTitle'), body: t('locker.claimToastBody', { name: sc.name }) })
    }
  }

  return (
    <div data-scroll-root className="h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-6xl px-4 pb-[calc(6.2rem+env(safe-area-inset-bottom,0px))] pt-5 md:px-8 md:pb-10 md:pt-8">
        <header className="anim-fadeup">
          <h1 className="neon-title font-display text-2xl font-light tracking-tight md:text-3xl">
            {t('sounds.titleA')} <span className="glow-cyan italic">{t('sounds.titleB')}</span>
          </h1>
          <p className="mt-1 text-[12px] text-cyan-50/45">{t('sounds.subtitle')}</p>
        </header>

        {/* now playing */}
        <section className="anim-fadeup glass card-glow mt-4 overflow-hidden rounded-3xl" style={{ animationDelay: '70ms' }}>
          <div className="flex flex-wrap items-center gap-4 p-4 md:p-5">
            <div
              className={[
                'relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl',
                store.playing ? 'bg-primary/20' : 'bg-white/[0.06]',
              ].join(' ')}
            >
              {store.playing && (
                <span className="anim-breathe absolute inset-0 rounded-2xl bg-primary/25 blur-lg" />
              )}
              <Waves size={22} className={store.playing ? 'relative text-primary' : 'relative text-cyan-50/40'} />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-[10px] uppercase tracking-[0.22em] text-cyan-50/40">
                {store.playing ? t('sounds.drifting') : active ? t('sounds.paused') : t('sounds.silent')}
              </p>
              <p className="glow-cyan truncate font-display text-lg">
                {activeName || t('sounds.choose')}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => store.toggleMuted()}
                aria-label={store.muted ? t('ambient.unmuteAria') : t('ambient.muteAria')}
                className={[
                  'flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition active:scale-95',
                  store.muted
                    ? 'border-secondary/50 bg-secondary/15 text-secondary'
                    : 'border-white/10 bg-white/[0.05] text-cyan-50/60 hover:text-white',
                ].join(' ')}
              >
                {store.muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
              </button>
              <div className="hidden items-center gap-2 sm:flex">
                <Volume2 size={14} className="text-cyan-50/45" />
                <input
                  type="range"
                  className="aqua-range w-28"
                  min="0"
                  max="100"
                  value={Math.round(store.volume * 100)}
                  onChange={(e) => store.setVolume(Number(e.target.value) / 100)}
                  aria-label={t('sounds.volumeAria')}
                />
              </div>
              <button
                onClick={() =>
                  active
                    ? store.toggle({
                        id: active.id,
                        name: t(`track.${active.id}`),
                        url: active.url,
                      })
                    : store.play({
                        id: TRACKS[0].id,
                        name: t(`track.${TRACKS[0].id}`),
                        url: TRACKS[0].url,
                      })
                }
                className="btn-neon flex h-11 items-center gap-2 rounded-full bg-gradient-to-r from-primary to-[#7FE3F0] px-4 text-[13px] font-semibold text-[#04121F] transition hover:brightness-110 active:scale-[0.97]"
              >
                {store.playing ? <Pause size={14} /> : <Play size={14} />}
                {store.playing ? t('sounds.pause') : t('sounds.play')}
              </button>
            </div>
          </div>
          <div className="flex items-center gap-2 border-t border-white/[0.06] px-4 py-2.5 sm:hidden">
            <Volume2 size={14} className="shrink-0 text-cyan-50/45" />
            <input
              type="range"
              className="aqua-range w-full"
              min="0"
              max="100"
              value={Math.round(store.volume * 100)}
              onChange={(e) => store.setVolume(Number(e.target.value) / 100)}
              aria-label={t('sounds.volumeAria')}
            />
          </div>
        </section>

        {/* ---------- audio locker: nine quest-locked soundscapes ---------- */}
        <section className="anim-fadeup mt-5" style={{ animationDelay: '100ms' }}>
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div className="min-w-0">
              <h2 className="neon-title flex items-center gap-2 font-display text-lg font-light md:text-xl">
                <Lock size={15} className="text-secondary" />
                {t('locker.titleA')}{' '}
                <span className="glow-coral italic">{t('locker.titleB')}</span>
              </h2>
              <p className="mt-1 max-w-2xl text-[12px] leading-relaxed text-cyan-50/45">
                {t('locker.subtitle')}
              </p>
            </div>
            <span className="glass is-glow-gold flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5">
              <Sparkles size={12} className="text-[#FFD166]" />
              <span className="tabnum glow-gold text-[12px] font-semibold">
                {t('locker.count', { a: aqua.soundsUnlocked, b: aqua.soundsTotal })}
              </span>
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {deep.map((sc, i) => {
              const Icon = sc.icon
              const isActive = store.currentId === sc.id
              const isPlaying = isActive && store.playing
              const playable = sc.unlocked

              return (
                <article
                  key={sc.id}
                  className={[
                    'anim-fadeup relative overflow-hidden rounded-3xl border p-3.5 transition',
                    sc.unlocked
                      ? 'shadow-[0_0_28px_-14px_rgb(var(--color-primary)/0.85)] border-primary/35 bg-gradient-to-b from-[#123050]/65 to-[#101B3C]/80'
                      : sc.claimable
                      ? 'border-[#FFD166]/40 bg-gradient-to-b from-[#2A2418]/60 to-[#101B3C]/80'
                      : 'border-white/[0.07] bg-white/[0.025]',
                  ].join(' ')}
                  style={{ animationDelay: `${130 + i * 30}ms` }}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
                      style={{
                        backgroundColor: `${sc.tint}1F`,
                        color: sc.unlocked ? sc.tint : 'rgba(200,220,235,0.45)',
                        boxShadow: sc.unlocked ? `0 0 18px -6px ${sc.tint}` : 'none',
                      }}
                    >
                      <Icon size={18} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={[
                          'truncate text-[13px] font-semibold leading-tight',
                          sc.unlocked ? 'text-white' : 'text-cyan-50/65',
                        ].join(' ')}
                      >
                        {sc.name}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-[10px] uppercase tracking-wider text-cyan-50/35">
                        {sc.unlocked ? (
                          sc.premium ? (
                            <>
                              <Crown size={10} className="text-[#FFD166]" />
                              {t('premium.soundBadge')}
                            </>
                          ) : (
                            <>
                              <Check size={10} className="text-primary" strokeWidth={3} />
                              {t('locker.claimed')}
                            </>
                          )
                        ) : sc.claimable ? (
                          <>
                            <Sparkles size={10} className="text-[#FFD166]" />
                            {t('locker.ready')}
                          </>
                        ) : (
                          <>
                            <Lock size={10} />
                            {t('locker.locked')}
                          </>
                        )}
                      </p>
                    </div>

                    {playable ? (
                      <button
                        onClick={() =>
                          store.toggle({ id: sc.id, name: sc.name, url: sc.url })
                        }
                        aria-label={t('locker.playAria', { name: sc.name })}
                        className={[
                          'flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition active:scale-95',
                          isPlaying
                            ? 'bg-primary text-[#04121F] shadow-[0_0_18px_rgb(var(--color-primary)/0.7)]'
                            : 'bg-white/[0.07] text-cyan-50/65 hover:bg-primary/20 hover:text-primary',
                        ].join(' ')}
                      >
                        {isPlaying ? <Pause size={13} /> : <Play size={13} />}
                      </button>
                    ) : (
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/[0.05] text-cyan-50/25">
                        <Lock size={12} />
                      </span>
                    )}
                  </div>

                  {/* quest + progress */}
                  {!sc.unlocked && (
                    <div className="mt-3">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="truncate text-cyan-50/55">{sc.quest}</span>
                        <span className="tabnum shrink-0 text-cyan-50/40">
                          {t('locker.progress', { a: sc.value, b: sc.target })}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className={[
                            'h-full rounded-full transition-all duration-700',
                            sc.claimable
                              ? 'bg-gradient-to-r from-[#FFD166] to-[#FF9E6D] shadow-[0_0_12px_rgba(255,209,102,0.8)]'
                              : 'bg-gradient-to-r from-primary/70 to-secondary/70',
                          ].join(' ')}
                          style={{ width: `${Math.max(3, Math.round(sc.progress * 100))}%` }}
                        />
                      </div>
                      {sc.claimable && (
                        <button
                          onClick={() => claim(sc)}
                          className="btn-neon mt-2.5 w-full rounded-xl bg-gradient-to-r from-[#FFD166] to-[#FF9E6D] px-3 py-2 text-[12px] font-semibold text-[#231603] transition hover:brightness-110 active:scale-[0.98]"
                        >
                          {t('locker.claim')}
                        </button>
                      )}
                      {!sc.claimable && (
                        <p className="mt-2 text-[10px] text-cyan-50/30">{t('locker.lockedHint')}</p>
                      )}
                    </div>
                  )}

                  {sc.unlocked && (
                    <p className="mt-2.5 flex items-center gap-1 text-[10px] text-cyan-50/30">
                      <Waves size={10} className="text-primary/60" />
                      {t('locker.playHint')}
                    </p>
                  )}
                </article>
              )
            })}
          </div>
        </section>

        {/* categories */}
        <div className="anim-fadeup mt-6 flex gap-2 overflow-x-auto pb-1" style={{ animationDelay: '160ms' }}>
          {CATS.map((id) => (
            <button
              key={id}
              onClick={() => setCat(id)}
              className={[
                'shrink-0 rounded-full border px-3.5 py-1.5 text-[12px] transition',
                cat === id
                  ? 'is-glow-cyan border-primary/50 bg-primary/15 text-white'
                  : 'border-white/10 bg-white/[0.03] text-cyan-50/50 hover:bg-white/[0.07] hover:text-cyan-50',
              ].join(' ')}
            >
              {t(`cat.${id}`)}
            </button>
          ))}
        </div>

        {/* track grid */}
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((track, i) => {
            const isActive = store.currentId === track.id
            const isPlaying = isActive && store.playing
            const Icon = track.icon
            return (
              <button
                key={track.id}
                onClick={() =>
                  store.toggle({
                    id: track.id,
                    name: t(`track.${track.id}`),
                    url: track.url,
                  })
                }
                className={[
                  'anim-fadeup group flex items-center gap-3 rounded-2xl border p-3 text-left transition',
                  isActive
                    ? 'shadow-[0_0_26px_-12px_rgb(var(--color-primary)/0.9)] border-primary/45 bg-primary/[0.10]'
                    : 'border-white/[0.08] bg-white/[0.03] hover:border-primary/25 hover:bg-white/[0.06]',
                ].join(' ')}
                style={{ animationDelay: `${180 + i * 25}ms` }}
              >
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                  style={{ backgroundColor: `${track.tint}1F`, color: track.tint }}
                >
                  <Icon size={17} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium text-white">
                    {t(`track.${track.id}`)}
                  </span>
                  <span className="block text-[10px] uppercase tracking-wider text-cyan-50/35">
                    {t(`cat.${track.cat}`)}
                  </span>
                </span>
                <span
                  className={[
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition',
                    isPlaying
                      ? 'bg-primary text-[#04121F]'
                      : 'bg-white/[0.07] text-cyan-50/60 group-hover:bg-primary/20 group-hover:text-primary',
                  ].join(' ')}
                >
                  {isPlaying ? <Pause size={12} /> : <Play size={12} />}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* claim toast */}
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.4rem+env(safe-area-inset-bottom,0px))] z-40 flex justify-center px-4 md:bottom-8">
        {toast && (
          <div className="anim-fadeup glass is-glow-gold flex max-w-sm items-center gap-3 rounded-2xl px-4 py-3 shadow-xl">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFD166]/20">
              <Sparkles size={16} className="text-[#FFD166]" />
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
