import { useEffect, useId, useRef } from 'react'
import { ScrollText, X } from 'lucide-react'

interface WelcomeNoticeModalProps {
  open: boolean
  onDismiss: () => void
}

export function WelcomeNoticeModal({ open, onDismiss }: WelcomeNoticeModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open) {
      if (!dialog.open) {
        dialog.showModal()
      }
    } else if (dialog.open) {
      dialog.close()
    }
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      data-site-dialog
      aria-labelledby={titleId}
      onClose={onDismiss}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          event.currentTarget.close()
        }
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-1.75rem)] max-w-md overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-0 text-[var(--text-primary)] shadow-2xl backdrop:bg-slate-950/65 backdrop:backdrop-blur-xs"
    >
      <div className="flex max-h-[calc(100dvh-2rem)] flex-col">
        {/* Top Hardcover Accent Strip */}
        <div
          aria-hidden="true"
          className="h-1.5 w-full shrink-0 bg-gradient-to-r from-amber-700 via-amber-600 to-amber-800 dark:from-amber-500 dark:via-amber-400 dark:to-amber-600"
        />

        {/* Header */}
        <header className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
              <ScrollText aria-hidden="true" className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2
                id={titleId}
                className="font-book text-base sm:text-[17px] font-bold tracking-tight text-[var(--text-primary)] truncate"
              >
                入馆须知 · 文明考古
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="关闭入馆须知"
            className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] transition-colors"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </header>

        {/* Scrollable Body */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5 sm:py-5 space-y-3.5 text-sm leading-relaxed text-[var(--text-secondary)]">
          <div className="rounded-r-xl border-l-3 border-[var(--accent-primary)] bg-[var(--bg-quote)] px-3.5 py-3 text-[var(--text-primary)]">
            <p className="font-semibold leading-relaxed">
              书架收录了许多数年前的贴吧远古名帖，前往原帖阅读时，请不要在老帖底下回复「挖坟」，安安静静看就好。
            </p>
          </div>

          <ul className="space-y-2 text-xs sm:text-[13px] leading-relaxed text-[var(--text-secondary)]">
            <li className="flex items-start gap-2">
              <span
                aria-hidden="true"
                className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-primary)]"
              />
              <span>
                <strong className="text-[var(--text-primary)]">请勿顶起远古帖：</strong>
                老帖被新回复顶上吧内首页，容易打乱正常讨论秩序，也容易触发贴吧吧务的「挖坟」封禁。
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span
                aria-hidden="true"
                className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-primary)]"
              />
              <span>
                <strong className="text-[var(--text-primary)]">静静看帖就好：</strong>
                喜欢的故事可以默默收藏或点个赞；想聊聊当年往事，欢迎回群或另开新帖交流。
              </span>
            </li>
          </ul>
        </div>

        {/* Footer CTA */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/55 px-4 py-3 sm:px-5">
          <span className="text-center sm:text-left text-[11px] text-[var(--text-muted)]">
            确认后不再自动弹出（页脚可重看）
          </span>
          <button
            type="button"
            autoFocus
            onClick={() => dialogRef.current?.close()}
            className="inline-flex min-h-9 w-full sm:w-auto items-center justify-center rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[var(--accent-primary-hover)] transition-colors cursor-pointer whitespace-nowrap"
          >
            知道了，安静看帖
          </button>
        </div>
      </div>
    </dialog>
  )
}
