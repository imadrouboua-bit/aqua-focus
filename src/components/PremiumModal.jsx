import React, { useEffect, useState } from 'react'
import {
  X, Crown, Check, Loader2, ShieldAlert, BarChart3, Headphones, FileText, Palette, Sparkles,
  RefreshCw,
} from 'lucide-react'
import { useAqua, PREMIUM_SKU } from '../hooks/useAqua'
import { useI18n } from '../hooks/useI18n'
import { payments } from '../lib/payments'
import { auth } from '../lib/auth'
import CertificateExport from './CertificateExport'

const FEATURES = [
  { key: 'f1', icon: BarChart3 },
  { key: 'f2', icon: Headphones },
  { key: 'f3', icon: Crown },
  { key: 'f4', icon: FileText },
  { key: 'f5', icon: Palette },
]

function FeatureRow({ icon: Icon, title, body }) {
  return (
    <li className="flex items-start gap-2.5 rounded-2xl bg-white/[0.04] px-3 py-2.5">
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FFD166]/15 text-[var(--tone-ink-gold)]">
        <Icon size={13} />
      </span>
      <div className="min-w-0">
        <p className="text-[12px] font-semibold leading-tight text-white/90">{title}</p>
        <p className="mt-0.5 text-[10.5px] leading-relaxed text-cyan-50/45">{body}</p>
      </div>
    </li>
  )
}

/**
 * The lifetime tier. Purchases run on the owner's own payment account through
 * the platform checkout, and the unlock decision is the server's verified
 * record — never the return from the payment page.
 */
export default function PremiumModal({ open, onClose }) {
  const aqua = useAqua()
  const { t } = useI18n()
  const [busy, setBusy] = useState(false)
  const [restoring, setRestoring] = useState(false)
  const [rail, setRail] = useState(null)
  const [note, setNote] = useState(null)

  useEffect(() => {
    if (!open) {
      setBusy(false)
      setRestoring(false)
      setNote(null)
    }
  }, [open])

  // ask what can actually be charged here, and re-verify the entitlement
  useEffect(() => {
    if (!open) return undefined
    let alive = true
    void (async () => {
      let web = null
      let store = null
      try {
        web = await payments.status()
      } catch {
        web = null
      }
      try {
        store = await payments.storeStatus()
      } catch {
        store = null
      }
      if (!alive) return
      const storeReady = !!(store && store.available)
      setRail({
        storeReady,
        available: storeReady || !!(web && web.available),
        checked: true,
      })
    })()
    void aqua.refreshPremium()
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  const buy = async () => {
    if (busy) return
    setBusy(true)
    setNote(null)
    try {
      // purchases bind to an identity — an anonymous one dies with the browser
      if (!auth.isAuthenticated()) {
        const user = await auth.signIn()
        if (!user) {
          setBusy(false)
          return
        }
      }
      await payments.checkout({
        sku: PREMIUM_SKU,
        name: t('premium.title'),
        amount: aqua.premiumPrice.amount,
        currency: aqua.premiumPrice.currency,
      })
    } catch (err) {
      const code = err && err.code
      setNote({
        kind: 'err',
        text:
          code === 'NO_CONNECTION' || code === 'NOT_CONFIGURED'
            ? t('premium.notConnected')
            : code === 'STORE_UNMAPPED' || code === 'STORE_NOT_READY'
            ? (err && err.message) || t('premium.error')
            : t('premium.error'),
      })
    } finally {
      setBusy(false)
    }
  }

  const restore = async () => {
    if (restoring) return
    setRestoring(true)
    try {
      await payments.restorePurchases()
    } catch {
      /* the entitlement check below still runs */
    }
    const owned = await aqua.refreshPremium()
    setRestoring(false)
    setNote(
      owned
        ? { kind: 'ok', text: t('premium.active') }
        : { kind: 'err', text: t('premium.restoreDone') }
    )
  }

  const price = t('premium.price')

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#04091A]/78 px-3 pb-3 backdrop-blur-sm md:items-center md:px-6 md:pb-0"
      style={{ height: 'var(--visual-height, 100dvh)' }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="premium-title"
        onClick={(e) => e.stopPropagation()}
        className="anim-fadeup glass w-full max-w-md overflow-y-auto rounded-3xl p-4"
        style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 1.5rem)' }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="premium-title"
              className="flex items-center gap-2 font-display text-lg leading-tight"
            >
              <Crown size={17} className="shrink-0 text-[#FFD166]" />
              <span className="glow-gold truncate">{t('premium.title')}</span>
            </h2>
            <p className="mt-1 text-[11px] leading-relaxed text-cyan-50/45">
              {t('premium.subtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('premium.close')}
            className="glass flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-cyan-50/55 transition hover:text-primary active:scale-95"
          >
            <X size={15} />
          </button>
        </div>

        {/* hero — price or the active ribbon */}
        <div className="premium-card relative mt-3 overflow-hidden rounded-2xl px-4 py-3.5">
          <div className="premium-shine pointer-events-none absolute inset-0" />
          {aqua.premium ? (
            <div className="relative flex items-center gap-3">
              <span className="badge-glow-gold flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FFD166]/20 text-[#FFE6A8]">
                <Crown size={20} />
              </span>
              <div className="min-w-0">
                <p className="glow-gold text-[14px] font-semibold">{t('premium.active')}</p>
                <p className="mt-0.5 text-[11px] leading-snug text-cyan-50/55">
                  {t('premium.activeSub')}
                </p>
              </div>
            </div>
          ) : (
            <div className="relative flex items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="flex items-baseline gap-1.5">
                  <span className="glow-gold font-display text-[30px] leading-none">{price}</span>
                  <span className="text-[10px] uppercase tracking-[0.16em] text-cyan-50/45">
                    {t('premium.vip')}
                  </span>
                </p>
                <p className="mt-1 text-[10.5px] text-cyan-50/50">{t('premium.once')}</p>
              </div>
              <span className="badge-glow-gold flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FFD166]/20 text-[#FFE6A8]">
                <Crown size={18} />
              </span>
            </div>
          )}
        </div>

        {/* feature list */}
        <p className="mt-3.5 px-1 text-[10px] uppercase tracking-[0.2em] text-cyan-50/35">
          {t('premium.features')}
        </p>
        <ul className="mt-2 space-y-1.5">
          {FEATURES.map(({ key, icon }) => (
            <FeatureRow
              key={key}
              icon={aqua.premium ? Check : icon}
              title={t(`premium.${key}.title`)}
              body={t(`premium.${key}.body`)}
            />
          ))}
        </ul>

        {/* action */}
        {aqua.premium ? (
          <div className="mt-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3">
            <p className="text-[12px] font-semibold text-white/90">{t('premium.certTitle')}</p>
            <p className="mt-1 text-[10.5px] leading-relaxed text-cyan-50/45">
              {t('premium.certBody')}
            </p>
            <CertificateExport className="mt-2.5" />
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={buy}
              disabled={busy}
              className="btn-neon mt-3.5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#FFD166] via-[#FFE6A8] to-[#FF9E3C] px-4 py-3 text-[13.5px] font-semibold text-[#231603] transition hover:brightness-110 active:scale-[0.99] disabled:opacity-70"
            >
              {busy ? (
                <Loader2 size={15} className="shrink-0 animate-spin" />
              ) : (
                <Crown size={15} className="shrink-0" />
              )}
              <span className="truncate">{t('premium.upgrade', { price })}</span>
            </button>

            <p className="mt-2 flex items-start gap-1.5 px-1 text-[10.5px] leading-relaxed text-cyan-50/40">
              <Sparkles size={11} className="mt-0.5 shrink-0 text-[#FFD166]/70" />
              {t('premium.buyNote', { price })}
            </p>
            <p className="mt-1 px-1 text-[10.5px] leading-relaxed text-cyan-50/35">
              {t('premium.accountNote')}
            </p>
            <p className="mt-1 px-1 text-[10.5px] leading-relaxed text-cyan-50/35">
              {t('premium.noAds')}
            </p>

            {rail && rail.checked && !rail.available && (
              <p className="mt-2 flex items-start gap-1.5 rounded-xl border border-secondary/25 bg-secondary/[0.07] px-3 py-2 text-[10.5px] leading-relaxed text-secondary/90">
                <ShieldAlert size={12} className="mt-0.5 shrink-0" />
                {t('premium.notConnected')}
              </p>
            )}

            {rail && rail.storeReady && (
              <button
                type="button"
                onClick={restore}
                disabled={restoring}
                className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.05] px-3 py-2 text-[11.5px] font-medium text-cyan-50/70 transition hover:bg-white/10 active:scale-[0.98] disabled:opacity-60"
              >
                <RefreshCw size={12} className={restoring ? 'shrink-0 animate-spin' : 'shrink-0'} />
                {t('premium.restore')}
              </button>
            )}
          </>
        )}

        {note && (
          <p
            className={[
              'mt-2.5 flex items-center gap-1.5 text-[11px]',
              note.kind === 'ok' ? 'text-[var(--tone-ink-mint)]' : 'text-secondary',
            ].join(' ')}
          >
            {note.kind === 'ok' ? (
              <Check size={12} className="shrink-0" />
            ) : (
              <ShieldAlert size={12} className="shrink-0" />
            )}
            {note.text}
          </p>
        )}
      </div>
    </div>
  )
}
