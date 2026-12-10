import React, { useEffect, useRef, useState } from 'react'
import {
  X, Bell, BellOff, BellRing, Volume2, VolumeX, Smartphone, Trash2,
  ShieldAlert, Check, Download, Upload, Database, Languages, Lock, Droplets, Maximize2, Palette,
  Crown, Sparkles,
} from 'lucide-react'
import { useAqua } from '../hooks/useAqua'
import AccountSync from './AccountSync'
import { useAmbient } from '../hooks/useAmbient'
import { useInstallPrompt } from '../hooks/useInstallPrompt'
import { useI18n } from '../hooks/useI18n'
import { storage } from '../lib/storage'
import { download } from '../lib/download'
import {
  notificationsSupported, notificationPermission, requestNotificationPermission,
} from '../notify'

function Row({ icon: Icon, title, subtitle, children, tint = 'text-primary' }) {
  return (
    <div className="flex items-center gap-3 px-1 py-3">
      <span className={['flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.06]', tint].join(' ')}>
        <Icon size={15} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-medium text-white/90">{title}</p>
        <p className="mt-0.5 text-[11px] leading-relaxed text-cyan-50/45">{subtitle}</p>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  )
}

function Toggle({ on, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={[
        'relative h-6 w-11 shrink-0 rounded-full border transition-colors duration-300',
        on ? 'border-primary/50 bg-primary/35' : 'border-white/15 bg-white/[0.07]',
      ].join(' ')}
    >
      <span
        className={[
          'absolute top-0.5 rounded-full transition-all duration-300',
          on
            ? 'left-[22px] bg-primary shadow-[0_0_10px_rgb(var(--color-primary)/0.9)]'
            : 'left-0.5 bg-white/45',
        ].join(' ')}
        style={{ height: 18, width: 18 }}
      />
    </button>
  )
}

export default function SettingsModal({ open, onClose, onOpenLanguage, onOpenThemes, onOpenPremium }) {
  const aqua = useAqua()
  const ambient = useAmbient()
  const install = useInstallPrompt()
  const { t, lang, languages } = useI18n()
  const [permission, setPermission] = useState(notificationPermission())
  const [confirmReset, setConfirmReset] = useState(false)
  const [justReset, setJustReset] = useState(false)
  const [busy, setBusy] = useState(null)
  const [backupMsg, setBackupMsg] = useState(null)
  const fileRef = useRef(null)

  useEffect(() => {
    if (!open) {
      setConfirmReset(false)
      setJustReset(false)
      setBusy(null)
      setBackupMsg(null)
    }
  }, [open])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const askPermission = async () => {
    const result = await requestNotificationPermission()
    setPermission(result)
    if (result === 'granted') aqua.setSetting('notifications', true)
  }

  const doReset = () => {
    aqua.resetProgress()
    setConfirmReset(false)
    setJustReset(true)
  }

  // Export: the progress file is uploaded to app storage, then handed to the
  // platform download helper (works on iOS, installed apps and desktop).
  const doExport = async () => {
    setBusy('export')
    setBackupMsg(null)
    try {
      const name = `aquafocus-backup-${new Date().toISOString().slice(0, 10)}.json`
      const text = JSON.stringify(aqua.exportSnapshot(), null, 2)
      const file = new File([text], name, { type: 'application/json' })
      const { url } = await storage.upload(file, name, { private: true })
      await download.saveFile(url, name)
      setBackupMsg({ kind: 'ok', text: t('settings.exportDone') })
    } catch (err) {
      setBackupMsg({ kind: 'err', text: t('settings.exportFail') })
    } finally {
      setBusy(null)
    }
  }

  const doImport = async (event) => {
    const file = event.target.files && event.target.files[0]
    event.target.value = ''
    if (!file) return
    setBusy('import')
    setBackupMsg(null)
    try {
      const text = await file.text()
      const result = aqua.importProgress(JSON.parse(text))
      setBackupMsg(
        result.ok
          ? { kind: 'ok', text: t('settings.importDone') }
          : { kind: 'err', text: t('settings.importInvalid') }
      )
    } catch {
      setBackupMsg({ kind: 'err', text: t('settings.importInvalid') })
    } finally {
      setBusy(null)
    }
  }

  const notifyStatusText = !notificationsSupported()
    ? t('settings.notifyUnsupported')
    : permission === 'granted'
    ? t('settings.notifyGranted')
    : permission === 'denied'
    ? t('settings.notifyDenied')
    : t('settings.notifyDefault')

  const ambientSubtitle = ambient.muted
    ? t('settings.ambientMuted')
    : ambient.currentId
    ? t('settings.ambientPlaying', { name: t(`track.${ambient.currentId}`) })
    : t('settings.ambientIdle')

  const installSubtitle = install.installed
    ? t('settings.installInstalled')
    : install.canInstall
    ? t('settings.installCan')
    : t('settings.installOther')

  const currentLanguage = languages.find((l) => l.code === lang) || languages[0]

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#04091A]/75 px-4 pb-4 backdrop-blur-sm md:items-center md:pb-0"
      style={{ height: 'var(--visual-height, 100dvh)' }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        onClick={(e) => e.stopPropagation()}
        className="anim-fadeup glass w-full max-w-md overflow-y-auto rounded-3xl"
        style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 2rem)' }}
      >
        <div className="panel-head sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3.5 backdrop-blur-xl">
          <div className="min-w-0">
            <h2 id="settings-title" className="neon-title font-display text-lg leading-tight">
              {t('settings.title')}
            </h2>
            <p className="text-[10px] uppercase tracking-[0.2em] text-cyan-50/35">
              {t('settings.savedOn')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('settings.close')}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-cyan-50/60 transition hover:text-white active:scale-95"
          >
            <X size={16} />
          </button>
        </div>

        <div className="px-4 pb-4 pt-1">
          {/* lifetime premium */}
          <div className="mb-2 rounded-2xl border border-[#FFD166]/28 bg-[#FFD166]/[0.06]">
            <button
              type="button"
              onClick={() => onOpenPremium && onOpenPremium()}
              className="flex w-full items-center gap-3 px-2 py-3 text-left"
            >
              <span className="badge-glow-gold flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFD166]/15 text-[var(--tone-ink-gold)]">
                <Crown size={15} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-medium text-white/90">
                  {t('premium.open')}
                </span>
                <span className="mt-0.5 block text-[11px] leading-relaxed text-cyan-50/45">
                  {aqua.premium
                    ? t('premium.activeSub')
                    : t('premium.openSub', { price: t('premium.price') })}
                </span>
              </span>
              <span className="badge-glow-gold flex shrink-0 items-center gap-1 rounded-full border border-[#FFD166]/30 bg-[#FFD166]/10 px-2.5 py-1.5 text-[10.5px] font-semibold text-[var(--tone-ink-gold)]">
                {aqua.premium ? <Check size={11} /> : <Sparkles size={11} />}
                {aqua.premium ? t('premium.vip') : t('premium.price')}
              </span>
            </button>
          </div>

          {/* account & cloud sync */}
          <div className="mt-2">
            <AccountSync />
          </div>

          {/* language */}
          <div className="rounded-2xl bg-primary/[0.06]">
            <button
              type="button"
              onClick={() => onOpenLanguage && onOpenLanguage()}
              className="flex w-full items-center gap-3 px-1 py-3 text-left"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-primary">
                <Languages size={15} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-medium text-white/90">
                  {t('settings.language')}
                </span>
                <span className="mt-0.5 block text-[11px] leading-relaxed text-cyan-50/45">
                  {t('settings.languageSub')}
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 text-[11px] font-semibold text-primary">
                {currentLanguage.native}
              </span>
            </button>
          </div>

          {/* ocean themes */}
          <div className="mt-2 rounded-2xl bg-white/[0.04]">
            <button
              type="button"
              onClick={() => onOpenThemes && onOpenThemes()}
              className="flex w-full items-center gap-3 px-2 py-3 text-left"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-primary">
                <Palette size={15} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-medium text-white/90">
                  {t('theme.open')}
                </span>
                <span className="mt-0.5 block text-[11px] leading-relaxed text-cyan-50/45">
                  {t('theme.openSub')}
                </span>
              </span>
              <span className="max-w-[8.5rem] shrink-0 truncate rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 text-[11px] font-semibold text-primary">
                {t(`theme.${aqua.activeTheme.id}.name`)}
              </span>
            </button>
          </div>

          {/* notifications / alarm / ambient / install */}
          <div className="divide-y divide-white/[0.06]">
            <Row
              icon={permission === 'granted' ? BellRing : permission === 'denied' ? BellOff : Bell}
              title={t('settings.notifications')}
              subtitle={notifyStatusText}
              tint={permission === 'granted' ? 'text-primary' : 'text-cyan-50/50'}
            >
              {permission === 'granted' ? (
                <Toggle
                  on={aqua.settings.notifications}
                  onChange={(v) => aqua.setSetting('notifications', v)}
                  label={t('settings.notifications')}
                />
              ) : (
                <button
                  type="button"
                  onClick={askPermission}
                  disabled={!notificationsSupported() || permission === 'denied'}
                  className="rounded-full bg-gradient-to-r from-primary to-[#7FE3F0] px-3 py-1.5 text-[11px] font-semibold text-[#04121F] transition hover:brightness-110 active:scale-95 disabled:from-white/10 disabled:to-white/10 disabled:text-cyan-50/30"
                >
                  {t('settings.allow')}
                </button>
              )}
            </Row>

            <Row
              icon={aqua.settings.sound ? Volume2 : VolumeX}
              title={t('settings.alarm')}
              subtitle={t('settings.alarmSub')}
              tint={aqua.settings.sound ? 'text-primary' : 'text-cyan-50/50'}
            >
              <Toggle
                on={aqua.settings.sound}
                onChange={(v) => aqua.setSetting('sound', v)}
                label={t('settings.alarm')}
              />
            </Row>

            <Row
              icon={ambient.muted ? VolumeX : Volume2}
              title={t('settings.ambient')}
              subtitle={ambientSubtitle}
              tint={ambient.muted ? 'text-cyan-50/50' : 'text-primary'}
            >
              <Toggle
                on={!ambient.muted}
                onChange={(v) => ambient.setMuted(!v)}
                label={t('settings.ambient')}
              />
            </Row>

            <Row
              icon={install.installed ? Check : Smartphone}
              title={t('settings.install')}
              subtitle={installSubtitle}
              tint={install.installed ? 'text-primary' : 'text-cyan-50/50'}
            >
              {install.canInstall ? (
                <button
                  type="button"
                  onClick={install.promptInstall}
                  className="flex items-center gap-1 rounded-full border border-primary/40 bg-primary/15 px-3 py-1.5 text-[11px] font-semibold text-primary transition hover:bg-primary/25 active:scale-95"
                >
                  <Download size={12} /> {t('settings.installBtn')}
                </button>
              ) : install.installed ? (
                <span className="text-[10px] uppercase tracking-wider text-primary/70">
                  {t('settings.installedBadge')}
                </span>
              ) : null}
            </Row>
          </div>

          {/* strict focus lockdown */}
          <div className="mt-3 rounded-2xl border border-secondary/25 bg-secondary/[0.06] px-3 py-1">
            <div className="divide-y divide-white/[0.06]">
              <Row
                icon={Lock}
                title={t('settings.strict')}
                subtitle={t('settings.strictSub')}
                tint={aqua.settings.strict ? 'text-secondary' : 'text-cyan-50/50'}
              >
                <Toggle
                  on={aqua.settings.strict}
                  onChange={(v) => aqua.setSetting('strict', v)}
                  label={t('settings.strict')}
                />
              </Row>

              {aqua.settings.strict && (
                <>
                  <Row
                    icon={Droplets}
                    title={t('settings.penalty')}
                    subtitle={t('settings.penaltySub', { n: aqua.strayPenalty })}
                    tint={aqua.settings.penalty ? 'text-[#FFD166]' : 'text-cyan-50/50'}
                  >
                    <Toggle
                      on={aqua.settings.penalty}
                      onChange={(v) => aqua.setSetting('penalty', v)}
                      label={t('settings.penalty')}
                    />
                  </Row>

                  <Row
                    icon={Maximize2}
                    title={t('settings.fullscreen')}
                    subtitle={t('settings.fullscreenSub')}
                    tint={aqua.settings.fullscreen ? 'text-primary' : 'text-cyan-50/50'}
                  >
                    <Toggle
                      on={aqua.settings.fullscreen}
                      onChange={(v) => aqua.setSetting('fullscreen', v)}
                      label={t('settings.fullscreen')}
                    />
                  </Row>
                </>
              )}
            </div>

            <p className="flex items-start gap-1.5 px-1 pb-2.5 pt-2 text-[10px] leading-relaxed text-cyan-50/40">
              <ShieldAlert size={11} className="mt-0.5 shrink-0" />
              {t('settings.strictNote')}
            </p>
          </div>

          {/* master volume */}
          <div className="mt-3 rounded-2xl bg-white/[0.03] px-3 py-2.5">
            <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.18em] text-cyan-50/35">
              <span className="truncate">{t('settings.ambientVolume')}</span>
              <span className="tabnum shrink-0 text-cyan-50/55">
                {Math.round((ambient.muted ? 0 : ambient.volume) * 100)}%
              </span>
            </div>
            <input
              type="range"
              className="aqua-range mt-2 w-full"
              min="0"
              max="100"
              value={Math.round(ambient.volume * 100)}
              onChange={(e) => {
                const next = Number(e.target.value)
                ambient.setVolume(next / 100)
                if (next > 0 && ambient.muted) ambient.setMuted(false)
              }}
              aria-label={t('settings.ambientVolume')}
            />
            <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] text-cyan-50/30">
              <span>{ambient.playing ? t('settings.playingNow') : t('settings.idle')}</span>
              <span className="truncate">{t('settings.savedWithProgress')}</span>
            </div>
          </div>

          {/* backup / restore */}
          <div className="mt-3 rounded-2xl border border-primary/25 bg-primary/[0.05] px-3 py-3">
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Database size={14} />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-white/90">{t('settings.backup')}</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-cyan-50/45">
                  {t('settings.backupNote')}
                </p>
              </div>
            </div>

            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={doExport}
                disabled={busy !== null}
                className="is-glow-cyan flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-primary/40 bg-primary/15 px-3 py-2 text-[12px] font-semibold text-primary transition hover:bg-primary/25 active:scale-[0.98] disabled:opacity-50"
              >
                <Download size={13} className="shrink-0" />
                <span className="truncate">
                  {busy === 'export' ? t('settings.exporting') : t('settings.exportBtn')}
                </span>
              </button>
              <button
                type="button"
                onClick={() => fileRef.current && fileRef.current.click()}
                disabled={busy !== null}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.05] px-3 py-2 text-[12px] font-medium text-cyan-50/70 transition hover:bg-white/10 active:scale-[0.98] disabled:opacity-50"
              >
                <Upload size={13} className="shrink-0" />
                <span className="truncate">{t('settings.importBtn')}</span>
              </button>
            </div>

            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              onChange={doImport}
              className="hidden"
            />

            {backupMsg && (
              <p
                className={[
                  'mt-2 flex items-center gap-1.5 text-[11px]',
                  backupMsg.kind === 'ok' ? 'text-[#AFFFE6]' : 'text-secondary',
                ].join(' ')}
              >
                {backupMsg.kind === 'ok' ? (
                  <Check size={12} className="shrink-0" />
                ) : (
                  <ShieldAlert size={12} className="shrink-0" />
                )}
                {backupMsg.text}
              </p>
            )}
          </div>

          {/* storage note */}
          <div className="mt-3 flex items-start gap-2 rounded-2xl bg-white/[0.03] px-3 py-2.5">
            <ShieldAlert size={13} className="mt-0.5 shrink-0 text-cyan-50/35" />
            <p className="text-[10.5px] leading-relaxed text-cyan-50/40">{t('settings.storageNote')}</p>
          </div>

          {/* reset */}
          <div className="mt-3 rounded-2xl border border-secondary/25 bg-secondary/[0.06] px-3 py-3">
            {justReset ? (
              <div className="flex items-center gap-2 text-[12px] text-primary">
                <Check size={14} /> {t('settings.resetDone')}
              </div>
            ) : confirmReset ? (
              <>
                <p className="text-[12px] leading-relaxed text-white/85">
                  {t('settings.resetConfirm', { n: aqua.sessionCount })}
                </p>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="flex-1 rounded-xl border border-white/12 bg-white/[0.05] px-3 py-2 text-[12px] font-medium text-cyan-50/70 transition hover:bg-white/10 active:scale-[0.98]"
                  >
                    {t('settings.keepReef')}
                  </button>
                  <button
                    type="button"
                    onClick={doReset}
                    className="flex-1 rounded-xl bg-secondary px-3 py-2 text-[12px] font-semibold text-[#1A0714] transition hover:brightness-110 active:scale-[0.98]"
                  >
                    {t('settings.erase')}
                  </button>
                </div>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="flex w-full items-center gap-3 text-left"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-secondary/15 text-secondary">
                  <Trash2 size={15} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-medium text-white/90">
                    {t('settings.reset')}
                  </span>
                  <span className="block text-[11px] text-cyan-50/45">{t('settings.resetSub')}</span>
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
