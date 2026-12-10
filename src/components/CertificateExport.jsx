import React, { useState } from 'react'
import { FileText, Loader2, Check, ShieldAlert } from 'lucide-react'
import { format, subDays, isSameDay } from 'date-fns'
import { docs } from '../lib/docs'
import { download } from '../lib/download'
import { useAqua } from '../hooks/useAqua'
import { useI18n } from '../hooks/useI18n'

/**
 * Premium export — builds a real PDF (vector text, not a screenshot) from the
 * user's focus record and hands it to the device through the platform's
 * download helper. Only rendered for premium members.
 */
export default function CertificateExport({ className = '' }) {
  const aqua = useAqua()
  const { t, lang } = useI18n()
  const [status, setStatus] = useState('idle')

  const run = async () => {
    if (status === 'busy') return
    setStatus('busy')
    try {
      const today = new Date()
      const rows = Array.from({ length: 14 }).map((_, i) => {
        const day = subDays(today, 13 - i)
        const minutes = aqua.sessions
          .filter((s) => s.mode !== 'break' && isSameDay(new Date(s.at), day))
          .reduce((a, s) => a + s.minutes, 0)
        return { day: format(day, 'yyyy-MM-dd'), minutes: String(minutes) }
      })

      const spec = {
        title: t('premium.cert.doc'),
        dir: lang === 'ar' ? 'rtl' : 'ltr',
        pages: [
          {
            sections: [
              {
                type: 'cover',
                title: t('premium.cert.doc'),
                subtitle: t('premium.cert.docSub'),
                meta: [
                  { label: t('premium.cert.kMinutes'), value: String(aqua.focusMinutes) },
                  { label: t('premium.cert.kDives'), value: String(aqua.completed) },
                  { label: t('premium.cert.kStreak'), value: String(aqua.bestStreak) },
                  { label: t('premium.cert.kResidents'), value: String(aqua.speciesUnlocked) },
                  {
                    label: t('level.title'),
                    value: t('level.label', { n: aqua.level.level }),
                  },
                ],
              },
              { type: 'pageBreak' },
              { type: 'heading', text: t('premium.certTitle') },
              { type: 'paragraph', text: t('premium.cert.note') },
              {
                type: 'table',
                columns: [
                  { header: t('premium.cert.day'), key: 'day' },
                  { header: t('premium.cert.minutes'), key: 'minutes' },
                ],
                rows,
              },
              {
                type: 'signature',
                label: t('premium.cert.keeper'),
                name: t('pet.name'),
                date: format(today, 'yyyy-MM-dd'),
              },
            ],
          },
        ],
      }

      const file = await docs.pdf(spec, { filename: 'aquafocus-certificate.pdf' })
      await download.saveFile(file, 'aquafocus-certificate.pdf')
      setStatus('done')
    } catch {
      setStatus('error')
    }
  }

  return (
    <div className={className}>
      <button
        type="button"
        onClick={run}
        disabled={status === 'busy'}
        className="badge-glow-gold flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/[0.07] px-3 py-2.5 text-[12px] font-semibold text-[var(--tone-ink-gold)] transition hover:bg-white/[0.12] active:scale-[0.98] disabled:opacity-60"
      >
        {status === 'busy' ? (
          <Loader2 size={13} className="shrink-0 animate-spin" />
        ) : (
          <FileText size={13} className="shrink-0" />
        )}
        <span className="truncate">
          {status === 'busy' ? t('premium.certBusy') : t('premium.certBtn')}
        </span>
      </button>
      {status === 'done' && (
        <p className="mt-1.5 flex items-center gap-1.5 text-[10.5px] text-[var(--tone-ink-mint)]">
          <Check size={11} className="shrink-0" />
          {t('premium.certDone')}
        </p>
      )}
      {status === 'error' && (
        <p className="mt-1.5 flex items-center gap-1.5 text-[10.5px] text-secondary">
          <ShieldAlert size={11} className="shrink-0" />
          {t('premium.certFail')}
        </p>
      )}
    </div>
  )
}
