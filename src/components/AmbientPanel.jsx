import React, { useState } from 'react'
import {
  ChevronDown, Play, Pause, Volume2, VolumeX, Waves, Droplets, CloudRain, Music2,
} from 'lucide-react'
import { useAmbient } from '../hooks/useAmbient'
import { useI18n } from '../hooks/useI18n'

const BUBBLES_URL =
  'https://api.whacka.app/storage/v1/object/public/app-audio/33b92abe-a738-4d02-b6be-5062a4b83d26/30a6cba8-5605-48e1-bf9a-da1c2cabe9da.mp3'

export const AMBIENT_TRACKS = [
  { id: 'ocean-waves', icon: Waves, tint: '#48CAE4' },
  { id: 'underwater-bubbles', icon: Droplets, tint: '#8FE9F2', url: BUBBLES_URL },
  { id: 'rain-roof', icon: CloudRain, tint: '#7FB8F0' },
]

export default function AmbientPanel() {
  const store = useAmbient()
  const { t } = useI18n()
  const [open, setOpen] = useState(false)

  const selected = AMBIENT_TRACKS.find((t2) => t2.id === store.currentId) || null
  const target = selected || AMBIENT_TRACKS[0]
  const playing = store.playing
  const targetName = t(`track.${target.id}`)

  const onPlayPause = () => {
    if (playing) {
      store.pause()
      return
    }
    if (selected && store.currentId) {
      store.resume()
      return
    }
    store.play({ id: target.id, name: targetName, url: target.url })
  }

  const onPick = (track) => {
    if (store.currentId === track.id && playing) {
      store.pause()
      return
    }
    if (store.currentId === track.id) {
      store.resume()
      return
    }
    store.play({ id: track.id, name: t(`track.${track.id}`), url: track.url })
  }

  const subtitle = playing
    ? `${t(`track.${store.currentId}`)}${store.muted ? ` · ${t('ambient.muted')}` : ''}`
    : selected
    ? t('ambient.paused', { name: t(`track.${selected.id}`) })
    : t('ambient.silent')

  return (
    <div className="mx-auto mt-5 max-w-md">
      <div className="glass card-glow overflow-hidden rounded-3xl">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-white/[0.03]"
        >
          <span
            className={[
              'relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
              playing && !store.muted ? 'badge-glow-mint bg-primary/20 text-primary' : 'bg-white/[0.06] text-cyan-50/45',
            ].join(' ')}
          >
            {playing && !store.muted && (
              <span className="anim-breathe absolute inset-0 rounded-xl bg-primary/25 blur-md" />
            )}
            <Music2 size={15} className="relative" />
          </span>

          <span className="min-w-0 flex-1">
            <span className="block text-[10px] uppercase tracking-[0.22em] text-cyan-50/40">
              {t('ambient.title')}
            </span>
            <span className="block truncate text-[13px] font-medium text-white/90">{subtitle}</span>
          </span>

          <ChevronDown
            size={16}
            className={[
              'shrink-0 text-cyan-50/40 transition-transform duration-300',
              open ? 'rotate-180' : '',
            ].join(' ')}
          />
        </button>

        <div
          className={[
            'grid transition-all duration-300 ease-out',
            open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
          ].join(' ')}
        >
          <div className="overflow-hidden">
            <div className="border-t border-white/[0.07] px-3 pb-3 pt-3">
              <div className="grid grid-cols-3 gap-2">
                {AMBIENT_TRACKS.map((track) => {
                  const isActive = store.currentId === track.id
                  const isPlaying = isActive && playing
                  const Icon = track.icon
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => onPick(track)}
                      className={[
                        'flex flex-col items-center gap-1.5 rounded-2xl border px-1.5 py-2.5 transition active:scale-[0.97]',
                        isActive
                          ? 'border-primary/45 bg-primary/[0.12]'
                          : 'border-white/[0.08] bg-white/[0.03] hover:border-primary/25 hover:bg-white/[0.06]',
                      ].join(' ')}
                    >
                      <span
                        className={[
                          'flex h-8 w-8 items-center justify-center rounded-full transition',
                          isPlaying ? 'bg-primary text-[#04121F]' : 'bg-white/[0.07]',
                        ].join(' ')}
                        style={isPlaying ? undefined : { color: track.tint }}
                      >
                        {isPlaying ? <Pause size={13} /> : <Icon size={14} />}
                      </span>
                      <span
                        className={[
                          'text-center text-[10px] leading-tight',
                          isActive ? 'text-white' : 'text-cyan-50/55',
                        ].join(' ')}
                      >
                        {t(`track.${track.id}`)}
                      </span>
                    </button>
                  )
                })}
              </div>

              <div className="mt-3 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onPlayPause}
                  aria-label={playing ? t('ambient.pauseAria') : t('ambient.playAria')}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-[#7FE3F0] text-[#04121F] shadow-[0_8px_22px_-10px_rgb(var(--color-primary)/0.95)] transition hover:brightness-110 active:scale-95"
                >
                  {playing ? <Pause size={15} strokeWidth={2.6} /> : <Play size={15} strokeWidth={2.6} />}
                </button>

                <button
                  type="button"
                  onClick={() => store.toggleMuted()}
                  aria-label={store.muted ? t('ambient.unmuteAria') : t('ambient.muteAria')}
                  className={[
                    'flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition active:scale-95',
                    store.muted
                      ? 'border-secondary/50 bg-secondary/15 text-secondary'
                      : 'border-white/10 bg-white/[0.05] text-cyan-50/65 hover:text-white',
                  ].join(' ')}
                >
                  {store.muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
                </button>

                <div className="min-w-0 flex-1">
                  <input
                    type="range"
                    className="aqua-range w-full"
                    min="0"
                    max="100"
                    value={Math.round(store.volume * 100)}
                    onChange={(e) => store.setVolume(Number(e.target.value) / 100)}
                    aria-label={t('ambient.masterVolume')}
                  />
                  <div className="mt-1 flex justify-between gap-2 text-[9px] uppercase tracking-wider text-cyan-50/30">
                    <span className="truncate">{t('ambient.masterVolume')}</span>
                    <span className="tabnum shrink-0">
                      {Math.round((store.muted ? 0 : store.volume) * 100)}%
                    </span>
                  </div>
                </div>
              </div>

              {store.error && (
                <p className="mt-2 rounded-xl bg-secondary/10 px-2.5 py-1.5 text-[10px] text-secondary/90">
                  {store.error}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
