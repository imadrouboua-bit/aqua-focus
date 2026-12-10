import React, { useState } from 'react'
import {
  Cloud, CloudOff, CloudUpload, Check, ShieldAlert, LogIn, LogOut, KeyRound,
  RefreshCw, ChevronDown, Copy, ArrowDownToLine, Sparkles, Loader2,
} from 'lucide-react'
import { useAqua } from '../hooks/useAqua'
import { useI18n } from '../hooks/useI18n'

/**
 * Account & Sync — the sign-in door, the live sync state, the 1-click Ocean
 * Recovery Key and the long offline backup code. Cloud mirroring itself lives
 * in useAqua: this component only reflects it and starts the journeys.
 */
export default function AccountSync() {
  const aqua = useAqua()
  const { t } = useI18n()
  const [confirmOut, setConfirmOut] = useState(false)
  const [keyOpen, setKeyOpen] = useState(false)
  const [offlineOpen, setOfflineOpen] = useState(false)
  const [offlineValue, setOfflineValue] = useState('')
  const [pasteValue, setPasteValue] = useState('')
  const [copied, setCopied] = useState(false)
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(null)

  const signedIn = !!aqua.account
  const status = aqua.syncStatus
  const oceanKey = aqua.oceanKey

  const statusText =
    status === 'synced'
      ? t('sync.status.synced')
      : status === 'syncing'
      ? t('sync.status.syncing')
      : status === 'error'
      ? t('sync.status.error')
      : signedIn
      ? t('sync.status.offline')
      : t('sync.status.local')

  const tone =
    status === 'synced'
      ? 'border-primary/40 bg-primary/12 text-primary'
      : status === 'error'
      ? 'border-secondary/45 bg-secondary/12 text-secondary'
      : status === 'syncing'
      ? 'border-[#FFD166]/40 bg-[#FFD166]/12 text-[var(--tone-ink-gold)]'
      : 'border-white/15 bg-white/[0.06] text-cyan-50/60'

  const Icon =
    status === 'synced' ? Check : status === 'syncing' ? CloudUpload : status === 'error' ? ShieldAlert : CloudOff

  const timeLabel = aqua.syncAt
    ? new Date(aqua.syncAt).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
    : ''

  const doSignIn = async () => {
    setBusy('signin')
    setMsg(null)
    try {
      const user = await aqua.signInToSync()
      if (!user) setMsg({ kind: 'err', text: t('sync.errNote') })
    } catch {
      setMsg({ kind: 'err', text: t('sync.errNote') })
    } finally {
      setBusy(null)
    }
  }

  const doSyncNow = async () => {
    setBusy('sync')
    setMsg(null)
    try {
      const ok = await aqua.syncNow()
      if (!ok) setMsg({ kind: 'err', text: t('sync.errNote') })
    } catch {
      setMsg({ kind: 'err', text: t('sync.errNote') })
    } finally {
      setBusy(null)
    }
  }

  const copyText = async (value) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  const makeOceanKey = async () => {
    setBusy('mint')
    setMsg(null)
    try {
      const res = await aqua.buildOceanKey()
      if (res && res.ok) setMsg({ kind: 'ok', text: t('sync.oceanDone') })
      else setMsg({ kind: 'err', text: t('sync.errNote') })
    } catch {
      setMsg({ kind: 'err', text: t('sync.oceanBad') })
    } finally {
      setBusy(null)
    }
  }

  const showOfflineCode = () => {
    if (offlineOpen) {
      setOfflineOpen(false)
      return
    }
    try {
      setOfflineValue(aqua.buildRecoveryKey())
      setCopied(false)
      setOfflineOpen(true)
    } catch {
      setMsg({ kind: 'err', text: t('sync.recoveryBad') })
    }
  }

  const doRestore = async () => {
    const raw = pasteValue.trim()
    if (!raw) return
    setBusy('restore')
    setMsg(null)
    try {
      if (aqua.isOceanKey(raw)) {
        const res = await aqua.restoreOceanKey(raw)
        if (res && res.ok) {
          setMsg({ kind: 'ok', text: t('sync.oceanDone') })
          setPasteValue('')
        } else {
          const reason = res && res.reason
          setMsg({
            kind: 'err',
            text:
              reason === 'notfound'
                ? t('sync.oceanNotFound')
                : reason === 'invalid'
                ? t('sync.oceanBad')
                : t('sync.errNote'),
          })
        }
      } else {
        const res = aqua.applyRecoveryKey(raw)
        if (res && res.ok) {
          setMsg({ kind: 'ok', text: t('sync.recoveryDone') })
          setPasteValue('')
        } else {
          setMsg({ kind: 'err', text: t('sync.recoveryBad') })
        }
      }
    } catch {
      setMsg({ kind: 'err', text: t('sync.errNote') })
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="rounded-2xl border border-primary/25 bg-primary/[0.05] px-3 py-3">
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon size={14} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-medium text-white/90">{t('sync.title')}</p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-cyan-50/45">
            {signedIn ? t('sync.signedInAs', { who: aqua.accountEmail || aqua.accountName || '—' }) : t('sync.signInSub')}
          </p>
        </div>
        <span
          className={[
            'shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider',
            tone,
          ].join(' ')}
        >
          {statusText}
        </span>
      </div>

      {signedIn && aqua.syncAt && (
        <p className="mt-2 text-[10px] text-cyan-50/35">{t('sync.lastAt', { time: timeLabel })}</p>
      )}

      {/* the two journeys */}
      <div className="mt-3 flex gap-2">
        {signedIn ? (
          <>
            <button
              type="button"
              onClick={doSyncNow}
              disabled={busy !== null}
              className="is-glow-cyan flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-primary/40 bg-primary/15 px-3 py-2 text-[12px] font-semibold text-primary transition hover:bg-primary/25 active:scale-[0.98] disabled:opacity-50"
            >
              <RefreshCw size={13} className={busy === 'sync' ? 'animate-spin' : ''} />
              <span className="truncate">{t('sync.now')}</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmOut(true)}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.05] px-3 py-2 text-[12px] font-medium text-cyan-50/70 transition hover:bg-white/10 active:scale-[0.98]"
            >
              <LogOut size={13} />
              <span className="truncate">{t('sync.signOut')}</span>
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={doSignIn}
            disabled={busy !== null}
            className="is-glow-cyan flex w-full items-center justify-center gap-1.5 rounded-xl border border-primary/40 bg-primary/15 px-3 py-2 text-[12px] font-semibold text-primary transition hover:bg-primary/25 active:scale-[0.98] disabled:opacity-50"
          >
            <LogIn size={13} />
            <span className="truncate">{busy === 'signin' ? t('sync.status.syncing') : t('sync.signIn')}</span>
          </button>
        )}
      </div>

      {confirmOut && (
        <div className="mt-2 rounded-xl border border-secondary/30 bg-secondary/[0.08] px-3 py-2.5">
          <p className="text-[11px] leading-relaxed text-white/85">{t('sync.signOutAsk')}</p>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => setConfirmOut(false)}
              className="flex-1 rounded-lg border border-white/12 bg-white/[0.05] px-2 py-1.5 text-[11px] font-medium text-cyan-50/70 transition hover:bg-white/10"
            >
              {t('sync.cancel')}
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmOut(false)
                aqua.signOutOfSync()
              }}
              className="flex-1 rounded-lg bg-secondary px-2 py-1.5 text-[11px] font-semibold text-[#1A0714] transition hover:brightness-110"
            >
              {t('sync.signOut')}
            </button>
          </div>
        </div>
      )}

      {/* how conflicts are handled — stated, not hidden */}
      <p className="mt-2.5 text-[10px] leading-relaxed text-cyan-50/35">
        {signedIn ? (status === 'error' ? t('sync.errNote') : t('sync.mergeNote')) : t('sync.off')}
      </p>

      {msg && (
        <p
          className={[
            'mt-2 flex items-start gap-1.5 text-[11px]',
            msg.kind === 'ok' ? 'text-[#AFFFE6]' : 'text-secondary',
          ].join(' ')}
        >
          {msg.kind === 'ok' ? (
            <Check size={12} className="mt-0.5 shrink-0" />
          ) : (
            <ShieldAlert size={12} className="mt-0.5 shrink-0" />
          )}
          {msg.text}
        </p>
      )}

      {/* ---------- 1-click Ocean Recovery Key ---------- */}
      <div className="mt-3 rounded-xl border border-[#FFD166]/25 bg-[#FFD166]/[0.05]">
        <button type="button" onClick={() => setKeyOpen((v) => !v)} className="flex w-full items-center gap-2 px-3 py-2.5 text-left">
          <KeyRound size={13} className="shrink-0 text-[var(--tone-ink-gold)]" />
          <span className="min-w-0 flex-1">
            <span className="block text-[12px] font-medium text-white/85">{t('sync.ocean')}</span>
            <span className="mt-0.5 block text-[10.5px] leading-relaxed text-cyan-50/40">{t('sync.oceanSub')}</span>
          </span>
          <ChevronDown size={14} className={['shrink-0 text-cyan-50/45 transition-transform', keyOpen ? 'rotate-180' : ''].join(' ')} />
        </button>

        {keyOpen && (
          <div className="px-3 pb-3">
            {oceanKey ? (
              <>
                <div className="flex items-center gap-2 rounded-lg border border-[#FFD166]/30 bg-[#04121F]/60 px-2.5 py-2">
                  <Sparkles size={13} className="shrink-0 text-[var(--tone-ink-gold)]" />
                  <span
                    dir="ltr"
                    className="select-text min-w-0 flex-1 truncate font-mono text-[13px] font-semibold tracking-[0.14em] text-[var(--tone-ink-gold)]"
                  >
                    {oceanKey}
                  </span>
                </div>
                <div className="mt-1.5 flex gap-2">
                  <button
                    type="button"
                    onClick={() => copyText(oceanKey)}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#FFD166]/35 bg-[#FFD166]/12 px-2 py-1.5 text-[11px] font-semibold text-[var(--tone-ink-gold)] transition hover:bg-[#FFD166]/20 active:scale-[0.98]"
                  >
                    <Copy size={12} />
                    {copied ? t('sync.recoveryCopied') : t('sync.recoveryCopy')}
                  </button>
                  <button
                    type="button"
                    onClick={makeOceanKey}
                    disabled={busy !== null}
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.05] px-2 py-1.5 text-[11px] font-medium text-cyan-50/65 transition hover:bg-white/10 active:scale-[0.98] disabled:opacity-40"
                  >
                    <RefreshCw size={12} className={busy === 'mint' ? 'animate-spin' : ''} />
                    {t('sync.oceanRemake')}
                  </button>
                </div>
              </>
            ) : (
              <button
                type="button"
                onClick={makeOceanKey}
                disabled={busy !== null}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#FFD166]/40 bg-[#FFD166]/15 px-2 py-2 text-[11.5px] font-semibold text-[var(--tone-ink-gold)] transition hover:bg-[#FFD166]/25 active:scale-[0.98] disabled:opacity-50"
              >
                {busy === 'mint' ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
                {busy === 'mint' ? t('sync.oceanMaking') : t('sync.oceanMake')}
              </button>
            )}

            <p className="mt-1.5 flex items-start gap-1.5 text-[10px] leading-relaxed text-cyan-50/35">
              <ShieldAlert size={11} className="mt-0.5 shrink-0" />
              {t('sync.oceanKeep')}
            </p>
            <p className="mt-1 text-[10px] leading-relaxed text-cyan-50/30">{t('sync.oceanNeedsNet')}</p>
          </div>
        )}
      </div>

      {/* ---------- paste a key of either kind ---------- */}
      <div className="mt-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2.5">
        <textarea
          value={pasteValue}
          onChange={(e) => setPasteValue(e.target.value)}
          rows={2}
          dir="ltr"
          placeholder={t('sync.oceanPaste')}
          aria-label={t('sync.oceanPaste')}
          className="select-text w-full resize-none rounded-lg border border-white/10 bg-[#04121F]/60 px-2 py-1.5 font-mono text-[10px] leading-relaxed text-cyan-50/80 outline-none placeholder:text-cyan-50/25"
        />
        <button
          type="button"
          onClick={doRestore}
          disabled={!pasteValue.trim() || busy !== null}
          className="mt-1.5 flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.06] px-2 py-1.5 text-[11px] font-semibold text-cyan-50/75 transition hover:bg-white/10 active:scale-[0.98] disabled:opacity-40"
        >
          {busy === 'restore' ? <Loader2 size={12} className="animate-spin" /> : <ArrowDownToLine size={12} />}
          {aqua.isOceanKey(pasteValue) ? t('sync.oceanRestore') : t('sync.recoveryApply')}
        </button>
      </div>

      {/* ---------- the long offline code ---------- */}
      <div className="mt-2 rounded-xl border border-white/[0.08] bg-white/[0.03]">
        <button type="button" onClick={showOfflineCode} className="flex w-full items-center gap-2 px-3 py-2.5 text-left">
          <CloudOff size={13} className="shrink-0 text-primary/70" />
          <span className="min-w-0 flex-1">
            <span className="block text-[11.5px] font-medium text-white/80">{t('sync.offlineTitle')}</span>
            <span className="mt-0.5 block text-[10px] leading-relaxed text-cyan-50/40">{t('sync.offlineSub')}</span>
          </span>
          <ChevronDown size={14} className={['shrink-0 text-cyan-50/45 transition-transform', offlineOpen ? 'rotate-180' : ''].join(' ')} />
        </button>

        {offlineOpen && (
          <div className="px-3 pb-3">
            <textarea
              readOnly
              value={offlineValue}
              rows={3}
              dir="ltr"
              aria-label={t('sync.offlineTitle')}
              onFocus={(e) => e.currentTarget.select()}
              className="select-text w-full resize-none rounded-lg border border-white/10 bg-[#04121F]/60 px-2 py-1.5 font-mono text-[9.5px] leading-relaxed text-cyan-50/70 outline-none"
            />
            <div className="mt-1.5 flex gap-2">
              <button
                type="button"
                onClick={() => copyText(offlineValue)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-primary/35 bg-primary/12 px-2 py-1.5 text-[11px] font-semibold text-primary transition hover:bg-primary/20 active:scale-[0.98]"
              >
                <Copy size={12} />
                {copied ? t('sync.recoveryCopied') : t('sync.recoveryCopy')}
              </button>
              <button
                type="button"
                onClick={() => setOfflineOpen(false)}
                className="rounded-lg border border-white/12 bg-white/[0.05] px-2 py-1.5 text-[11px] font-medium text-cyan-50/60 transition hover:bg-white/10"
              >
                {t('sync.recoveryHide')}
              </button>
            </div>
            <p className="mt-1.5 flex items-start gap-1.5 text-[10px] leading-relaxed text-cyan-50/35">
              <ShieldAlert size={11} className="mt-0.5 shrink-0" />
              {t('sync.recoveryKeep')}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
