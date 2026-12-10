import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  BookOpen, Plus, Trash2, ArrowLeft, Play, Sparkles, Droplets, Check,
  Layers, RotateCcw, Target, X,
} from 'lucide-react'
import { useAqua } from '../hooks/useAqua'
import { useI18n } from '../hooks/useI18n'
import { useFlashcards, parseQuickPaste, PEARL_REWARD, LEO_XP } from '../hooks/useFlashcards'
import { playPearlChime } from '../hooks/useChime'

const FLIP_MS = 200

function Stat({ icon: Icon, label, value, tone }) {
  return (
    <span className="glass-soft flex items-center gap-2 rounded-full px-3 py-1.5 text-[11px]">
      <Icon size={12} className={tone} />
      <span className={`tabnum font-semibold ${tone}`}>{value}</span>
      <span className="text-cyan-50/40">{label}</span>
    </span>
  )
}

export default function Flashcards() {
  const { t, dir } = useI18n()
  const aqua = useAqua()
  const fc = useFlashcards()

  const [view, setView] = useState('decks') // decks | deck | review
  const [openId, setOpenId] = useState(null)

  // deck creation
  const [creating, setCreating] = useState(false)
  const [deckName, setDeckName] = useState('')

  // card authoring
  const [draft, setDraft] = useState({ front: '', back: '' })
  const [pasteBlob, setPasteBlob] = useState('')
  const [formError, setFormError] = useState('')

  // destructive confirmations, kept inline (no native dialog)
  const [confirmDeck, setConfirmDeck] = useState(null)
  const [confirmCard, setConfirmCard] = useState(null)

  // review session
  const [queue, setQueue] = useState([])
  const [flipped, setFlipped] = useState(false)
  const [busy, setBusy] = useState(false)
  const [startedWith, setStartedWith] = useState(0)
  const [finished, setFinished] = useState(false)
  const [lastPaid, setLastPaid] = useState(null)
  const [toast, setToast] = useState(null)

  const timerRef = useRef(null)
  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    },
    []
  )

  useEffect(() => {
    if (!toast) return undefined
    const id = setTimeout(() => setToast(null), 3600)
    return () => clearTimeout(id)
  }, [toast])

  const openDeck = useMemo(
    () => fc.decks.find((d) => d.id === openId) || null,
    [fc.decks, openId]
  )

  const pasted = useMemo(() => parseQuickPaste(pasteBlob), [pasteBlob])

  const goDecks = () => {
    setView('decks')
    setOpenId(null)
    setQueue([])
    setFinished(false)
    setFlipped(false)
  }

  const createDeck = () => {
    const res = fc.createDeck(deckName)
    if (!res.ok) {
      setFormError(t('fc.nameRequired'))
      return
    }
    setDeckName('')
    setCreating(false)
    setFormError('')
    setOpenId(res.id)
    setView('deck')
  }

  const addCard = () => {
    if (!draft.front.trim() || !draft.back.trim()) {
      setFormError(t('fc.needBoth'))
      return
    }
    const res = fc.addCards(openId, [draft])
    if (!res.ok) {
      setFormError(t('fc.needBoth'))
      return
    }
    setDraft({ front: '', back: '' })
    setFormError('')
  }

  const importPaste = () => {
    if (!pasted.cards.length) {
      setFormError(t('fc.parseNone'))
      return
    }
    const res = fc.addCards(openId, pasted.cards)
    setPasteBlob('')
    setFormError('')
    if (res.ok) setToast({ title: t('fc.importedN', { n: res.added }), body: t('fc.localNote') })
  }

  const startReview = (deckId) => {
    const due = fc.dueCards(deckId)
    const list = due.length ? due : fc.allCards(deckId)
    if (!list.length) return
    setQueue(list)
    setStartedWith(list.length)
    setFlipped(false)
    setFinished(false)
    setBusy(false)
    setOpenId(deckId)
    setView('review')
  }

  const finishRun = () => {
    const res = fc.finishRun(openId)
    setFinished(true)
    setLastPaid(res.paid)
    setQueue([])
    if (res.paid) {
      aqua.awardStudy({ pearls: PEARL_REWARD, xp: LEO_XP })
      playPearlChime(aqua.settings.sound)
      setToast({
        title: t('fc.doneTitle'),
        body: t('fc.rewardN', { n: PEARL_REWARD }),
      })
    } else {
      setToast({ title: t('fc.doneTitle'), body: t('fc.rewardUsed') })
    }
  }

  const rate = (rating) => {
    if (busy || !queue.length) return
    const card = queue[0]
    setBusy(true)
    fc.rateCard(openId, card.id, rating)
    // turn the card back over first, so the next front is never read through
    // the back of the previous card
    setFlipped(false)
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      timerRef.current = null
      if (rating === 'hard') {
        // a difficult card comes back two cards later — not immediately, and
        // never at the very end where it would feel like a fresh start
        const rest = queue.slice(1)
        const at = Math.min(rest.length, 2)
        setQueue([...rest.slice(0, at), card, ...rest.slice(at)])
      } else if (queue.length <= 1) {
        finishRun()
      } else {
        setQueue(queue.slice(1))
      }
      setBusy(false)
    }, FLIP_MS)
  }

  const current = queue[0] || null
  const remaining = queue.length
  // a "hard" card is re-queued, so count distinct cards still outstanding
  // rather than the queue length
  const distinctLeft = new Set(queue.map((c) => c.id)).size
  const doneCount = Math.max(0, startedWith - distinctLeft)
  const progress = startedWith ? Math.min(1, doneCount / startedWith) : 0

  // ---------- review player ----------
  if (view === 'review') {
    return (
      <div data-scroll-root className="h-full overflow-y-auto">
        <div className="mx-auto w-full max-w-3xl px-4 pb-[calc(6.4rem+env(safe-area-inset-bottom,0px))] pt-5 md:px-8 md:pb-12 md:pt-8">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                if (openId) {
                  setView('deck')
                } else goDecks()
              }}
              className="glass flex h-9 items-center gap-1.5 rounded-full px-3 text-[11px] text-cyan-50/65 transition hover:text-primary active:scale-95"
            >
              <ArrowLeft size={14} className={dir === 'rtl' ? 'rotate-180' : ''} />
              {openDeck ? openDeck.name : t('fc.backToDecks')}
            </button>
            {!finished && startedWith > 0 && (
              <span className="glass-soft tabnum rounded-full px-3 py-1.5 text-[11px] text-cyan-50/60">
                {t('fc.remaining', { n: remaining })}
              </span>
            )}
          </div>

          {finished ? (
            <div className="anim-fadeup mt-6 glass card-glow relative overflow-hidden rounded-3xl p-6 text-center">
              <span className="reef-pulse pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[#FFD166]/20 blur-2xl" />
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#FFD166]/40 bg-[#FFD166]/12">
                <Sparkles size={22} className="text-[#FFE6A8]" />
              </div>
              <h2 className="neon-title mt-3 font-display text-xl md:text-2xl">{t('fc.doneTitle')}</h2>
              <p className="mt-1 text-[12px] text-cyan-50/55">{t('fc.doneBody')}</p>
              <p className="mt-3 flex items-center justify-center gap-1.5 text-[12px] text-[#FFE6A8]">
                <Droplets size={13} />
                {lastPaid === false
                  ? t('fc.rewardUsed')
                  : t('fc.rewardN', { n: PEARL_REWARD })}
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => startReview(openId)}
                  className="btn-neon flex h-10 items-center gap-2 rounded-full bg-primary/20 px-4 text-[12px] font-semibold text-white transition active:scale-95"
                >
                  <RotateCcw size={14} />
                  {t('fc.again')}
                </button>
                <button
                  type="button"
                  onClick={goDecks}
                  className="glass flex h-10 items-center gap-2 rounded-full px-4 text-[12px] text-cyan-50/70 transition hover:text-primary active:scale-95"
                >
                  {t('fc.backToDecks')}
                </button>
              </div>
            </div>
          ) : current ? (
            <>
              <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full border border-white/10 bg-white/[0.06]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-primary to-secondary transition-all duration-500"
                  style={{ width: `${Math.max(3, Math.round(progress * 100))}%` }}
                />
              </div>

              <div className="flip-scene mt-5">
                <div
                  className={`flip-inner h-[min(58vh,340px)] w-full ${flipped ? 'is-flipped' : ''}`}
                >
                  {/* the faces are divs, not buttons: a long answer has to scroll,
                      and a scroll region inside a <button> is unreliable on touch */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setFlipped(true)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        setFlipped(true)
                      }
                    }}
                    aria-label={t('fc.flipHint')}
                    className="flip-face glass card-glow fc-rim flex cursor-pointer flex-col items-center justify-center gap-3 rounded-3xl p-5 text-start"
                  >
                    <span className="text-[9.5px] uppercase tracking-[0.22em] text-cyan-50/35">
                      {t('fc.front')}
                    </span>
                    <span className="max-h-[62%] overflow-y-auto whitespace-pre-wrap break-words text-center font-display text-lg leading-snug text-white md:text-xl">
                      {current.front}
                    </span>
                    <span className="mt-1 flex items-center gap-1.5 text-[10.5px] text-cyan-50/35">
                      <RotateCcw size={11} />
                      {t('fc.flipHint')}
                    </span>
                  </div>

                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setFlipped(false)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        setFlipped(false)
                      }
                    }}
                    aria-label={t('fc.back')}
                    className="flip-face flip-back glass card-glow fc-rim flex cursor-pointer flex-col items-center justify-center gap-3 rounded-3xl p-5 text-start"
                  >
                    <span className="text-[9.5px] uppercase tracking-[0.22em] text-cyan-50/35">
                      {t('fc.back')}
                    </span>
                    <span className="max-h-[62%] overflow-y-auto whitespace-pre-wrap break-words text-center text-[14px] leading-relaxed text-cyan-50/85">
                      {current.back || '—'}
                    </span>
                  </div>
                </div>
              </div>

              {flipped ? (
                <div className="anim-fadeup mt-5">
                  <p className="text-center text-[10px] uppercase tracking-[0.18em] text-cyan-50/35">
                    {t('fc.ratingHint')}
                  </p>
                  <div className="mt-2.5 grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => rate('hard')}
                      className="flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-2xl border border-secondary/40 bg-secondary/12 text-[12px] font-semibold text-secondary transition hover:bg-secondary/20 active:scale-[0.97] disabled:opacity-50"
                    >
                      <X size={15} />
                      {t('fc.hard')}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => rate('good')}
                      className="flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-2xl border border-primary/40 bg-primary/12 text-[12px] font-semibold text-primary transition hover:bg-primary/20 active:scale-[0.97] disabled:opacity-50"
                    >
                      <Check size={15} />
                      {t('fc.good')}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => rate('easy')}
                      className="flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-2xl border border-[#7CF5D2]/40 bg-[#7CF5D2]/12 text-[12px] font-semibold text-[#AFFFE6] transition hover:bg-[#7CF5D2]/20 active:scale-[0.97] disabled:opacity-50"
                    >
                      <Sparkles size={15} />
                      {t('fc.easy')}
                    </button>
                  </div>
                  <p className="mt-3 text-center text-[10.5px] text-cyan-50/35">{t('fc.sortNote')}</p>
                </div>
              ) : (
                <p className="mt-5 text-center text-[10.5px] text-cyan-50/30">{t('fc.flipHint')}</p>
              )}
            </>
          ) : (
            <div className="mt-6 glass rounded-3xl p-6 text-center text-[12px] text-cyan-50/50">
              {t('fc.emptyDeck')}
            </div>
          )}
        </div>

        {toast && (
          <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.6rem+env(safe-area-inset-bottom,0px))] z-40 flex justify-center px-4 md:bottom-8">
            <div className="anim-fadeup glass flex max-w-sm items-center gap-3 rounded-2xl px-4 py-3 shadow-xl">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFD166]/20">
                <Sparkles size={16} className="text-[#FFE6A8]" />
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-white">{toast.title}</p>
                <p className="text-[11px] leading-snug text-cyan-50/55">{toast.body}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }

  // ---------- one deck ----------
  if (view === 'deck' && openDeck) {
    return (
      <div data-scroll-root className="h-full overflow-y-auto">
        <div className="mx-auto w-full max-w-4xl px-4 pb-[calc(6.4rem+env(safe-area-inset-bottom,0px))] pt-5 md:px-8 md:pb-12 md:pt-8">
          <button
            type="button"
            onClick={goDecks}
            className="glass flex h-9 items-center gap-1.5 rounded-full px-3 text-[11px] text-cyan-50/65 transition hover:text-primary active:scale-95"
          >
            <ArrowLeft size={14} className={dir === 'rtl' ? 'rotate-180' : ''} />
            {t('fc.backToDecks')}
          </button>

          <header className="anim-fadeup mt-4">
            <h1 className="neon-title font-display text-2xl font-light tracking-tight md:text-3xl">
              {openDeck.name}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Stat icon={Layers} label={t('fc.statCards')} value={openDeck.count} tone="glow-cyan" />
              <Stat icon={Target} label={t('fc.statDue')} value={openDeck.due} tone="glow-coral" />
              <Stat icon={Check} label={t('fc.statMastered')} value={openDeck.mastered} tone="glow-mint" />
            </div>
          </header>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!openDeck.count}
              onClick={() => startReview(openDeck.id)}
              className="btn-neon flex min-h-[44px] items-center gap-2 rounded-full bg-primary/20 px-4 text-[12px] font-semibold text-white transition active:scale-95 disabled:opacity-40"
            >
              <Play size={14} />
              {openDeck.due > 0 ? t('fc.reviewShort', { n: openDeck.due }) : t('fc.review')}
            </button>
            {openDeck.due === 0 && openDeck.count > 0 && (
              <span className="text-[10.5px] text-cyan-50/35">{t('fc.noDue')}</span>
            )}
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {/* add one card */}
            <section className="glass card-glow rounded-3xl p-4">
              <div className="flex items-center gap-2">
                <Plus size={14} className="text-primary" />
                <h2 className="font-display text-[14px] text-white">{t('fc.addCard')}</h2>
              </div>
              <div className="mt-3 space-y-2">
                <input
                  value={draft.front}
                  onChange={(e) => setDraft((d) => ({ ...d, front: e.target.value }))}
                  placeholder={t('fc.frontPlaceholder')}
                  maxLength={300}
                  className="w-full rounded-2xl border border-white/12 bg-white/[0.05] px-3 py-2.5 text-[13px] text-white outline-none transition placeholder:text-cyan-50/30 focus:border-primary/55"
                />
                <textarea
                  value={draft.back}
                  onChange={(e) => setDraft((d) => ({ ...d, back: e.target.value }))}
                  placeholder={t('fc.backPlaceholder')}
                  maxLength={600}
                  rows={3}
                  className="w-full resize-none rounded-2xl border border-white/12 bg-white/[0.05] px-3 py-2.5 text-[13px] text-white outline-none transition placeholder:text-cyan-50/30 focus:border-primary/55"
                />
                <button
                  type="button"
                  onClick={addCard}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border border-primary/40 bg-primary/12 text-[12px] font-semibold text-primary transition hover:bg-primary/20 active:scale-[0.99]"
                >
                  <Plus size={14} />
                  {t('fc.save')}
                </button>
              </div>
            </section>

            {/* quick paste */}
            <section className="glass card-glow rounded-3xl p-4">
              <div className="flex items-center gap-2">
                <Layers size={14} className="text-[#AFFFE6]" />
                <h2 className="font-display text-[14px] text-white">{t('fc.quickPaste')}</h2>
              </div>
              <p className="mt-1 text-[10.5px] leading-relaxed text-cyan-50/40">
                {t('fc.quickPasteHint')}
              </p>
              <textarea
                value={pasteBlob}
                onChange={(e) => {
                  setPasteBlob(e.target.value)
                  setFormError('')
                }}
                placeholder={t('fc.quickPastePlaceholder')}
                rows={5}
                dir="auto"
                className="mt-2 w-full resize-none rounded-2xl border border-white/12 bg-white/[0.05] px-3 py-2.5 text-[12.5px] leading-relaxed text-white outline-none transition placeholder:text-cyan-50/25 focus:border-primary/55"
              />
              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="tabnum text-[10.5px] text-cyan-50/40">
                  {pasted.cards.length ? t('fc.parsePreview', { n: pasted.cards.length }) : ''}
                </span>
                <button
                  type="button"
                  disabled={!pasted.cards.length}
                  onClick={importPaste}
                  className="flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#7CF5D2]/40 bg-[#7CF5D2]/12 px-3 text-[11px] font-semibold text-[#AFFFE6] transition hover:bg-[#7CF5D2]/20 active:scale-95 disabled:opacity-40"
                >
                  <Plus size={12} />
                  {t('fc.import')}
                </button>
              </div>
            </section>
          </div>

          {formError && (
            <p className="anim-fadeup mt-3 rounded-2xl border border-secondary/35 bg-secondary/10 px-3 py-2 text-[11px] text-secondary">
              {formError}
            </p>
          )}

          <section className="mt-5">
            <h2 className="text-[10px] uppercase tracking-[0.18em] text-cyan-50/35">
              {t('fc.cardsInDeck')}
            </h2>
            {openDeck.count === 0 ? (
              <p className="glass mt-2 rounded-2xl px-4 py-5 text-center text-[12px] text-cyan-50/45">
                {t('fc.emptyDeck')}
              </p>
            ) : (
              <ul className="mt-2 space-y-2">
                {openDeck.cards.map((card) => (
                  <li key={card.id} className="glass rounded-2xl px-3 py-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="break-words text-[12.5px] font-medium text-white">{card.front}</p>
                        <p className="mt-0.5 break-words text-[11px] leading-relaxed text-cyan-50/45">
                          {card.back}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <span
                          className={[
                            'tabnum rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold',
                            card.box >= 3
                              ? 'bg-[#7CF5D2]/15 text-[#AFFFE6]'
                              : card.box >= 1
                                ? 'bg-primary/15 text-primary'
                                : 'bg-white/10 text-cyan-50/45',
                          ].join(' ')}
                          title={t('fc.statMastered')}
                        >
                          {card.box + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmCard(confirmCard === card.id ? null : card.id)
                          }
                          aria-label={t('fc.delete')}
                          className="flex h-7 w-7 items-center justify-center rounded-full text-cyan-50/35 transition hover:bg-secondary/15 hover:text-secondary"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                    {confirmCard === card.id && (
                      <div className="anim-fadeup mt-2 flex items-center justify-between gap-2 rounded-xl border border-secondary/35 bg-secondary/10 px-2.5 py-2">
                        <span className="text-[10.5px] text-secondary">{t('fc.deleteCardConfirm')}</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              fc.removeCard(openDeck.id, card.id)
                              setConfirmCard(null)
                            }}
                            className="rounded-full bg-secondary/25 px-2.5 py-1 text-[10px] font-semibold text-white"
                          >
                            {t('fc.delete')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmCard(null)}
                            className="rounded-full px-2.5 py-1 text-[10px] text-cyan-50/55"
                          >
                            {t('fc.cancel')}
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    )
  }

  // ---------- the deck lobby ----------
  return (
    <div data-scroll-root className="h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-6xl px-4 pb-[calc(6.4rem+env(safe-area-inset-bottom,0px))] pt-5 md:px-8 md:pb-12 md:pt-8">
        <header className="anim-fadeup">
          <h1 className="neon-title font-display text-2xl font-light tracking-tight md:text-3xl">
            {t('fc.titleA')} <span className="glow-mint italic">{t('fc.titleB')}</span>
          </h1>
          <p className="mt-1 text-[12px] text-cyan-50/45">{t('fc.subtitle')}</p>
        </header>

        <div className="anim-fadeup mt-4 flex flex-wrap items-center gap-2" style={{ animationDelay: '70ms' }}>
          <Stat icon={Layers} label={t('fc.statCards')} value={fc.totals.cards} tone="glow-cyan" />
          <Stat icon={Target} label={t('fc.statDue')} value={fc.totals.due} tone="glow-coral" />
          <Stat icon={Check} label={t('fc.statMastered')} value={fc.totals.mastered} tone="glow-mint" />
        </div>

        <div className="anim-fadeup mt-5" style={{ animationDelay: '110ms' }}>
          {creating ? (
            <div className="glass card-glow rounded-3xl p-4">
              <label className="text-[10px] uppercase tracking-[0.18em] text-cyan-50/35">
                {t('fc.deckName')}
              </label>
              <input
                value={deckName}
                onChange={(e) => {
                  setDeckName(e.target.value)
                  setFormError('')
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') createDeck()
                }}
                placeholder={t('fc.deckNamePlaceholder')}
                maxLength={60}
                autoFocus
                className="mt-1.5 w-full rounded-2xl border border-white/12 bg-white/[0.05] px-3 py-2.5 text-[13px] text-white outline-none transition placeholder:text-cyan-50/30 focus:border-primary/55"
              />
              <div className="mt-2.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={createDeck}
                  className="btn-neon flex min-h-[40px] items-center gap-1.5 rounded-full bg-primary/20 px-4 text-[12px] font-semibold text-white transition active:scale-95"
                >
                  <Check size={13} />
                  {t('fc.create')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCreating(false)
                    setDeckName('')
                    setFormError('')
                  }}
                  className="glass flex min-h-[40px] items-center rounded-full px-4 text-[12px] text-cyan-50/60 transition hover:text-cyan-50"
                >
                  {t('fc.cancel')}
                </button>
              </div>
              {formError && <p className="mt-2 text-[11px] text-secondary">{formError}</p>}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="glass card-glow flex min-h-[52px] w-full items-center justify-center gap-2 rounded-3xl text-[12.5px] font-semibold text-primary transition hover:bg-primary/10 active:scale-[0.99]"
            >
              <Plus size={16} />
              {t('fc.newDeck')}
            </button>
          )}
        </div>

        {fc.decks.length === 0 ? (
          <div className="anim-fadeup glass mt-5 rounded-3xl p-8 text-center" style={{ animationDelay: '150ms' }}>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/35 bg-primary/12">
              <BookOpen size={22} className="text-primary" />
            </div>
            <h2 className="mt-3 font-display text-lg text-white">{t('fc.emptyTitle')}</h2>
            <p className="mt-1 text-[12px] text-cyan-50/45">{t('fc.emptyBody')}</p>
          </div>
        ) : (
          <>
            <h2 className="mt-6 text-[10px] uppercase tracking-[0.18em] text-cyan-50/35">
              {t('fc.yourDecks')}
            </h2>
            <div className="mt-2 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {fc.decks.map((deck, i) => (
                <article
                  key={deck.id}
                  className="anim-fadeup glass card-glow relative flex flex-col overflow-hidden rounded-3xl p-4"
                  style={{ animationDelay: `${130 + i * 35}ms` }}
                >
                  {deck.due > 0 && (
                    <span className="pointer-events-none absolute -right-8 -top-8 h-20 w-20 rounded-full bg-primary/20 blur-2xl" />
                  )}
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="min-w-0 break-words font-display text-[15px] leading-tight text-white">
                      {deck.name}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setConfirmDeck(confirmDeck === deck.id ? null : deck.id)}
                      aria-label={t('fc.delete')}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-cyan-50/30 transition hover:bg-secondary/15 hover:text-secondary"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className="glass-soft tabnum flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] text-cyan-50/55">
                      <Layers size={10} className="text-primary" />
                      {t('fc.cardCount', { n: deck.count })}
                    </span>
                    {deck.due > 0 && (
                      <span className="flex items-center gap-1 rounded-full border border-secondary/35 bg-secondary/12 px-2 py-0.5 text-[10px] text-secondary">
                        <Target size={10} />
                        {t('fc.dueN', { n: deck.due })}
                      </span>
                    )}
                    {deck.mastered > 0 && (
                      <span className="flex items-center gap-1 rounded-full border border-[#7CF5D2]/30 bg-[#7CF5D2]/10 px-2 py-0.5 text-[10px] text-[#AFFFE6]">
                        <Check size={10} />
                        {deck.mastered}
                      </span>
                    )}
                  </div>

                  {confirmDeck === deck.id ? (
                    <div className="anim-fadeup mt-3 flex items-center justify-between gap-2 rounded-xl border border-secondary/35 bg-secondary/10 px-2.5 py-2">
                      <span className="text-[10.5px] leading-snug text-secondary">
                        {t('fc.deleteDeckConfirm')}
                      </span>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            fc.removeDeck(deck.id)
                            setConfirmDeck(null)
                          }}
                          className="rounded-full bg-secondary/25 px-2.5 py-1 text-[10px] font-semibold text-white"
                        >
                          {t('fc.delete')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeck(null)}
                          className="rounded-full px-2.5 py-1 text-[10px] text-cyan-50/55"
                        >
                          {t('fc.cancel')}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setOpenId(deck.id)
                          setView('deck')
                          setFormError('')
                        }}
                        className="flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-full border border-white/12 bg-white/[0.05] text-[11.5px] font-semibold text-cyan-50/75 transition hover:border-primary/45 hover:text-white active:scale-[0.98]"
                      >
                        <BookOpen size={12} />
                        {t('fc.open')}
                      </button>
                      <button
                        type="button"
                        disabled={deck.count === 0}
                        onClick={() => startReview(deck.id)}
                        className="flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-full border border-primary/40 bg-primary/12 text-[11.5px] font-semibold text-primary transition hover:bg-primary/20 active:scale-[0.98] disabled:opacity-35"
                      >
                        <Play size={12} />
                        {t('fc.review')}
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </>
        )}

        <p className="mt-6 text-center text-[10px] text-cyan-50/30">{t('fc.localNote')}</p>
      </div>
    </div>
  )
}
