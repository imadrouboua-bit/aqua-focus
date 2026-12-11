import React from 'react'
import { Crown, Megaphone } from 'lucide-react'
import { useAqua } from '../hooks/useAqua'
import { useI18n } from '../hooks/useI18n'

/**
 * The Free tier's quiet house ads. Two shapes only: the slim `bar` under the
 * dashboard and the small `card` on a finished session. Hidden entirely for
 * the lifetime tier. `children` swaps in a real ad unit later — the reserved
 * frame keeps the layout stable whatever lands inside the slot.
 */
export default function AdBanner({ variant = 'bar', slot, onUpgrade, className = '', children }) {
  const { premium } = useAqua()
  const { t } = useI18n()
  if (premium) return null

  const UpgradeLink = (
    <button
      type="button"
      onClick={onUpgrade}
      className="glow-gold flex shrink-0 items-center gap-1 rounded-full bg-[#FFD166]/10 px-2.5 py-1 text-[10.5px] font-semibold text-[#FFD166] transition hover:bg-[#FFD166]/20 active:scale-95"
    >
      <Crown size={11} className="shrink-0" />
      {t('ad.upgrade')}
    </button>
  )

  if (variant === 'card') {
    return (
      <div
        data-ad-slot={slot || 'session-complete'}
        aria-label={t('ad.sponsored')}
        className={[
          'anim-fadeup relative mt-4 shrink-0 overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.03] px-4 py-3.5',
          className,
        ].join(' ')}
      >
        <span className="absolute end-3 top-3 rounded-full bg-white/[0.06] px-1.5 py-0.5 text-[8.5px] font-bold uppercase tracking-[0.14em] text-cyan-50/35">
          {t('ad.label')}
        </span>
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary/70">
            <Megaphone size={15} />
          </span>
          <div className="min-w-0 flex-1 pe-8">
            {children || (
              <>
                <p className="text-[12.5px] font-semibold leading-tight text-cyan-50/85">
                  {t('ad.cardTitle')}
                </p>
                <p className="mt-1 text-[10.5px] leading-relaxed text-cyan-50/45">
                  {t('ad.cardBody')}
                </p>
              </>
            )}
          </div>
        </div>
        <div className="mt-2.5 flex justify-end">{UpgradeLink}</div>
      </div>
    )
  }

  return (
    <div
      data-ad-slot={slot || 'dashboard-bottom'}
      aria-label={t('ad.sponsored')}
      className={[
        'mt-4 flex min-h-[2.75rem] w-full shrink-0 items-center gap-2.5 rounded-2xl border border-white/[0.07] bg-white/[0.03] px-3 py-2',
        className,
      ].join(' ')}
    >
      <span className="shrink-0 rounded-full bg-white/[0.06] px-1.5 py-0.5 text-[8.5px] font-bold uppercase tracking-[0.14em] text-cyan-50/35">
        {t('ad.label')}
      </span>
      <p className="min-w-0 flex-1 truncate text-[11px] text-cyan-50/50">
        {children || t('ad.barText')}
      </p>
      {UpgradeLink}
    </div>
  )
}
