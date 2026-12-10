import React, { useState } from 'react'
import { Plus, Check, X, Crosshair, ListTodo, ChevronDown } from 'lucide-react'
import { useAqua } from '../hooks/useAqua'
import { useI18n } from '../hooks/useI18n'

/**
 * Minimal task list on the timer screen. One task can be "linked" to the
 * current dive — the running session credits its minutes to that task.
 */
export default function TaskPanel() {
  const aqua = useAqua()
  const { t } = useI18n()
  const [draft, setDraft] = useState('')
  const [open, setOpen] = useState(true)

  const submit = (e) => {
    e.preventDefault()
    const text = draft.trim()
    if (!text) return
    aqua.addTask(text)
    setDraft('')
    setOpen(true)
  }

  const tasks = aqua.tasks
  const linked = aqua.activeTask
  const headerLabel = linked
    ? linked.text
    : tasks.length
    ? t('task.pickTask')
    : t('task.noTasks')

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
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
              linked ? 'badge-glow-mint bg-primary/20 text-primary' : 'bg-white/[0.06] text-cyan-50/45',
            ].join(' ')}
          >
            <ListTodo size={15} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[10px] uppercase tracking-[0.22em] text-cyan-50/40">
              {t('task.title')}
            </span>
            <span className="block truncate text-[13px] font-medium text-white/90">
              {headerLabel}
            </span>
          </span>
          {aqua.openTasks > 0 && (
            <span className="tabnum shrink-0 rounded-full bg-white/[0.07] px-2 py-0.5 text-[10px] text-cyan-50/55">
              {aqua.openTasks}
            </span>
          )}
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
              <form onSubmit={submit} className="flex items-center gap-2">
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  maxLength={80}
                  enterKeyHint="done"
                  placeholder={t('task.placeholder')}
                  aria-label={t('task.newAria')}
                  className="min-w-0 flex-1 rounded-2xl border border-white/[0.08] bg-white/[0.04] px-3.5 py-2.5 text-[13px] text-white placeholder:text-cyan-50/30 focus:border-primary/45 focus:outline-none focus:ring-1 focus:ring-primary/30"
                />
                <button
                  type="submit"
                  disabled={!draft.trim()}
                  aria-label={t('task.addAria')}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-[#7FE3F0] text-[#04121F] shadow-[0_8px_22px_-10px_rgb(var(--color-primary)/0.95)] transition hover:brightness-110 active:scale-95 disabled:from-white/10 disabled:to-white/10 disabled:text-cyan-50/25 disabled:shadow-none"
                >
                  <Plus size={17} strokeWidth={2.6} />
                </button>
              </form>

              {tasks.length === 0 ? (
                <p className="mt-3 rounded-2xl bg-white/[0.03] px-3 py-4 text-center text-[11px] leading-relaxed text-cyan-50/35">
                  {t('task.empty')}
                </p>
              ) : (
                <ul className="mt-2.5 space-y-1">
                  {tasks.map((task) => {
                    const isActive = aqua.activeTaskId === task.id && !task.done
                    return (
                      <li
                        key={task.id}
                        className={[
                          'group flex items-center gap-2 rounded-2xl border px-2 py-1.5 transition',
                          isActive
                            ? 'border-primary/40 bg-primary/[0.10]'
                            : 'border-transparent hover:bg-white/[0.04]',
                        ].join(' ')}
                      >
                        <button
                          type="button"
                          onClick={() => aqua.toggleTask(task.id)}
                          aria-label={
                            task.done
                              ? t('task.reopenAria', { task: task.text })
                              : t('task.completeAria', { task: task.text })
                          }
                          className={[
                            'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition active:scale-90',
                            task.done
                              ? 'border-primary/60 bg-primary/25 text-primary'
                              : 'border-white/20 text-transparent hover:border-primary/60 hover:text-primary/50',
                          ].join(' ')}
                        >
                          <Check size={13} strokeWidth={3} />
                        </button>

                        <button
                          type="button"
                          onClick={() => !task.done && aqua.setActiveTask(task.id)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <span
                            className={[
                              'block truncate text-[12.5px] leading-tight',
                              task.done
                                ? 'text-cyan-50/30 line-through'
                                : isActive
                                ? 'text-white'
                                : 'text-cyan-50/75',
                            ].join(' ')}
                          >
                            {task.text}
                          </span>
                          <span className="mt-0.5 flex items-center gap-1.5 text-[10px] text-cyan-50/35">
                            {isActive ? (
                              <>
                                <Crosshair size={9} className="text-primary" />
                                <span className="text-primary/80">{t('task.linked')}</span>
                              </>
                            ) : task.sessions > 0 ? (
                              <span className="tabnum">
                                {t('task.taskStats', { m: task.minutes, n: task.sessions })}
                              </span>
                            ) : (
                              <span>{t('task.tapToLink')}</span>
                            )}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => aqua.removeTask(task.id)}
                          aria-label={t('task.deleteAria', { task: task.text })}
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-cyan-50/25 transition hover:bg-secondary/15 hover:text-secondary active:scale-90"
                        >
                          <X size={13} />
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}

              {aqua.doneTasks > 0 && (
                <p className="mt-2 px-1 text-[10px] text-cyan-50/30">
                  {t('task.doneCount', { n: aqua.doneTasks })}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
