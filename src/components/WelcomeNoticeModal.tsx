import { useEffect, useId, useRef, useState } from 'react'
import { ScrollText, X } from 'lucide-react'
import {
  BRAND_NAME,
  CONTACT_EMAIL,
  FULL_NOTICE_SECTIONS,
  NOTICE_TITLE,
  WELCOME_NOTICE_POINTS,
} from '../config/siteCompliance'

function getSectionTabLabel(heading: string): string {
  return heading.replace(/^[一二三四五六七八九十]+、/, '').replace(/（[^）]*）$/, '')
}

function splitNoticeItem(item: string): { lead: string; body: string } {
  const index = item.indexOf('：')
  if (index <= 0) return { lead: '', body: item }
  return { lead: item.slice(0, index + 1), body: item.slice(index + 1) }
}

export type NoticeMode = 'gate' | 'view'

interface WelcomeNoticeModalProps {
  mode: NoticeMode | null
  onAccept: () => void
  onClose: () => void
}

export function WelcomeNoticeModal({ mode, onAccept, onClose }: WelcomeNoticeModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const [agreed, setAgreed] = useState(false)
  const [activeSection, setActiveSection] = useState(0)

  useEffect(() => {
    if (mode === 'gate') {
      setAgreed(false)
    }
    if (mode) {
      setActiveSection(0)
    }
  }, [mode])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (mode) {
      if (!dialog.open) dialog.showModal()
    } else if (dialog.open) {
      dialog.close()
    }
  }, [mode])

  const closeDialog = () => {
    dialogRef.current?.close()
  }

  return (
    <dialog
      ref={dialogRef}
      data-site-dialog
      aria-labelledby={titleId}
      onCancel={(event) => {
        if (mode === 'gate') event.preventDefault()
      }}
      onClose={() => {
        if (mode === 'view') onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && mode !== 'gate') {
          closeDialog()
        }
      }}
      className="m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-xl overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-0 text-[var(--text-primary)] shadow-2xl backdrop:bg-slate-950/65 backdrop:backdrop-blur-xs sm:max-w-2xl"
    >
      <div className="flex max-h-[calc(100dvh-1.5rem)] flex-col">
        {/* Top Hardcover Accent Strip */}
        <div
          aria-hidden="true"
          className="h-1.5 w-full shrink-0 bg-gradient-to-r from-amber-700 via-amber-600 to-amber-800 dark:from-amber-500 dark:via-amber-400 dark:to-amber-600"
        />

        {/* Header */}
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
              <ScrollText aria-hidden="true" className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2
                id={titleId}
                className="font-book truncate text-base font-bold tracking-tight text-[var(--text-primary)] sm:text-[17px]"
              >
                {NOTICE_TITLE}
              </h2>
              <p className="truncate text-[11px] text-[var(--text-muted)]">
                {BRAND_NAME} · 完整声明
              </p>
            </div>
          </div>

          {mode === 'view' && (
            <button
              type="button"
              onClick={closeDialog}
              aria-label={`关闭${NOTICE_TITLE}`}
              className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] transition-colors"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
          )}
        </header>

        {/* Scrollable Body */}
        <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto overscroll-contain px-4 py-4 text-sm leading-relaxed text-[var(--text-secondary)] sm:px-5 sm:py-5">
          {mode === 'gate' && (
            <>
              <div className="rounded-r-xl border-l-3 border-[var(--accent-primary)] bg-[var(--bg-quote)] px-3.5 py-3 text-xs leading-relaxed text-[var(--text-primary)] sm:text-[13px]">
                <p className="font-semibold">访客须知</p>
                <p className="mt-1 text-[var(--text-secondary)]">
                  首次访问请先阅读以下要点，并可按四类声明查阅完整版《{NOTICE_TITLE}》。
                </p>
              </div>

              <ol className="space-y-2.5">
                {WELCOME_NOTICE_POINTS.map((point, index) => (
                  <li
                    key={point.title}
                    className="flex items-start gap-2.5 text-xs leading-relaxed sm:text-[13px]"
                  >
                    <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary-soft)] text-[11px] font-bold text-[var(--accent-primary)]">
                      {index + 1}
                    </span>
                    <span className="min-w-0 break-words">
                      <strong className="font-semibold text-[var(--text-primary)]">
                        {point.title}：
                      </strong>
                      {point.text}
                    </span>
                  </li>
                ))}
              </ol>

              <h3 className="border-t border-dashed border-[var(--border-subtle)] pt-3 text-xs font-semibold text-[var(--text-primary)] sm:text-[13px]">
                完整版《{NOTICE_TITLE}》
              </h3>
            </>
          )}

          <div
            role="tablist"
            aria-label={`${NOTICE_TITLE}目录`}
            className="grid grid-cols-2 gap-2 sm:grid-cols-4"
          >
            {FULL_NOTICE_SECTIONS.map((section, index) => {
              const selected = activeSection === index
              return (
                <button
                  key={section.heading}
                  id={`${titleId}-tab-${index}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`${titleId}-panel-${index}`}
                  onClick={() => setActiveSection(index)}
                  className={`min-h-9 cursor-pointer rounded-lg border px-2 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                    selected
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]'
                  }`}
                >
                  {getSectionTabLabel(section.heading)}
                </button>
              )
            })}
          </div>

          {FULL_NOTICE_SECTIONS.map((section, index) =>
            activeSection === index ? (
              <section
                key={section.heading}
                id={`${titleId}-panel-${index}`}
                role="tabpanel"
                aria-labelledby={`${titleId}-tab-${index}`}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 sm:p-4"
              >
                <div className="max-h-[48dvh] space-y-2.5 overflow-y-auto overscroll-contain pr-1">
                  <h3 className="font-book text-base font-bold text-[var(--text-primary)]">
                    {section.heading}
                  </h3>
                  <div className="space-y-2">
                    {section.items.map((item) => {
                      const { lead, body } = splitNoticeItem(item)
                      return (
                        <p
                          key={item}
                          className="break-words text-xs leading-relaxed text-[var(--text-secondary)] sm:text-[13px]"
                        >
                          {lead && (
                            <strong className="font-semibold text-[var(--text-primary)]">
                              {lead}
                            </strong>
                          )}
                          {body}
                          {item.startsWith('2. EVE Online 知识产权声明：') && (
                            <>
                              <br /><span lang="en">EVE Online and all related marks are the property of Fenris Creations. This is an independent fan project and is neither affiliated with nor endorsed by Fenris Creations.</span>
                              <br /><a className="underline" href="https://support.eveonline.com/hc/en-us/articles/8563917741084-EVE-Online-Content-Creation-Terms-of-Use" target="_blank" rel="noopener noreferrer">EVE Online 内容创作条款 ↗</a>
                            </>
                          )}
                        </p>
                      )
                    })}
                  </div>
                </div>
              </section>
            ) : null,
          )}

          <p className="break-words text-xs text-[var(--text-muted)]">
            联系邮箱：
            <span className="break-all font-mono">{CONTACT_EMAIL}</span>
          </p>
        </div>

        {/* Footer Actions */}
        {mode === 'gate' && (
          <div className="shrink-0 space-y-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/55 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-5">
            <label className="flex cursor-pointer select-none items-start gap-2 text-xs leading-relaxed text-[var(--text-secondary)]">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(event) => setAgreed(event.target.checked)}
                className="mt-0.5 size-4 shrink-0 cursor-pointer accent-[var(--accent-primary)]"
              />
              <span>我已阅读并同意《{NOTICE_TITLE}》</span>
            </label>
            <button
              type="button"
              disabled={!agreed}
              onClick={onAccept}
              className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-primary-hover)] disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
            >
              确认并进入网站
            </button>
          </div>
        )}

        {mode === 'view' && (
          <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/55 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-5">
            <span className="text-[11px] text-[var(--text-muted)]">纯查阅模式</span>
            <button
              type="button"
              onClick={closeDialog}
              className="inline-flex min-h-9 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] sm:text-sm"
            >
              关闭
            </button>
          </div>
        )}
      </div>
    </dialog>
  )
}
