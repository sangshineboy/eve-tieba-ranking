import {
  BRAND_NAME,
  GITHUB_REPO_URL,
  ICP_NUMBER,
  ICP_URL,
  PUBLIC_SECURITY_NUMBER,
  PUBLIC_SECURITY_URL,
} from '../config/siteCompliance'
import { SiteNotices } from './SiteNotices'

interface SiteFooterProps {
  onShowFullNotice: () => void
}

export function SiteFooter({ onShowFullNotice }: SiteFooterProps) {
  return (
    <footer className="mt-12 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/85">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-2.5 px-3 sm:px-5 py-5 text-center text-xs">
        {/* Row 1: Site notice links */}
        <nav
          aria-label="站点信息与声明"
          className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 font-medium text-[var(--text-secondary)]"
        >
          <SiteNotices onShowFullNotice={onShowFullNotice} />
          {GITHUB_REPO_URL && (
            <>
              <span aria-hidden="true" className="text-[var(--border-strong)]">
                ·
              </span>
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-[var(--accent-primary)] transition-colors"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="size-3.5 shrink-0"
                  aria-hidden="true"
                >
                  <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.02 1.75 2.69 1.25 3.34.95.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11.02 11.02 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.59.23 2.76.11 3.05.74.81 1.18 1.83 1.18 3.09 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.13 0 1.54-.01 2.78-.01 3.16 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
                </svg>
                <span>GitHub 开源仓库</span>
              </a>
            </>
          )}
        </nav>

        {/* Row 2: Copyright + ICP / Public security record */}
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[var(--text-muted)]">
          <span className="whitespace-nowrap">© 2026 {BRAND_NAME}</span>
          <span aria-hidden="true" className="text-[var(--border-strong)]">
            ·
          </span>
          <a
            href={ICP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="break-words hover:text-[var(--accent-primary)] transition-colors"
          >
            {ICP_NUMBER}
          </a>
          {PUBLIC_SECURITY_NUMBER && (
            <>
              <span aria-hidden="true" className="text-[var(--border-strong)]">
                ·
              </span>
              <a
                href={PUBLIC_SECURITY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="break-words hover:text-[var(--accent-primary)] transition-colors"
              >
                {PUBLIC_SECURITY_NUMBER}
              </a>
            </>
          )}
        </div>
      </div>
    </footer>
  )
}
