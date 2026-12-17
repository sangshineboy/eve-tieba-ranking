import { useId, type ReactNode, type Ref } from 'react'
import { X } from 'lucide-react'

interface SiteDialogProps {
  ref: Ref<HTMLDialogElement>
  id?: string
  title: string
  subtitle?: string
  icon?: ReactNode
  children: ReactNode
  onClose?: () => void
}

export function SiteDialog({ ref, id, title, subtitle, icon, children, onClose }: SiteDialogProps) {
  const titleId = useId()

  return (
    <dialog
      ref={ref}
      id={id}
      data-site-dialog
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close()
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto overscroll-contain rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-0 text-[var(--text-primary)] shadow-2xl backdrop:bg-slate-950/60 backdrop:backdrop-blur-xs"
    >
      <div>
        <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2 pl-4 pr-2 sm:pl-5">
          <div className="min-w-0">
            <h2 id={titleId} className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
              {icon}
              <span className="truncate">{title}</span>
            </h2>
            {subtitle && (
              <p className={`mt-0.5 text-[11px] leading-snug text-[var(--text-muted)] break-words ${icon ? 'pl-7' : ''}`}>
                {subtitle}
              </p>
            )}
          </div>
          <form method="dialog">
            <button
              type="submit"
              autoFocus
              aria-label={`关闭${title}`}
              className="grid size-10 cursor-pointer place-items-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] transition-colors"
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          </form>
        </header>
        {children}
      </div>
    </dialog>
  )
}
