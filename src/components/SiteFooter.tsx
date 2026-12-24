import { useRef } from 'react'
import { HelpCircle, PlayCircle } from 'lucide-react'
import {
  BILIBILI_INTRO_URL,
  BRAND_NAME,
  GITHUB_REPO_URL,
  ICP_NUMBER,
  ICP_URL,
  PUBLIC_SECURITY_NUMBER,
  PUBLIC_SECURITY_URL,
} from '../config/siteCompliance'
import { SiteDialog } from './SiteDialog'
import { SiteNotices } from './SiteNotices'

interface SiteFooterProps {
  onShowFullNotice: () => void
}

export function SiteFooter({ onShowFullNotice }: SiteFooterProps) {
  const statsDialogRef = useRef<HTMLDialogElement>(null)

  return (
    <footer className="mt-12 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/85">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-2.5 px-3 sm:px-5 py-5 text-center text-xs">
        {/* Row 1: Site notice links + GitHub + Visitor counts + Stats info pill */}
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1.5 font-medium text-[var(--text-secondary)]">
          <nav
            aria-label="站点信息与声明"
            className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1"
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
                  className="inline-flex items-center gap-1 hover:text-[var(--accent-primary)] transition-colors whitespace-nowrap"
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
            {BILIBILI_INTRO_URL && (
              <>
                <span aria-hidden="true" className="text-[var(--border-strong)]">
                  ·
                </span>
                <a
                  href={BILIBILI_INTRO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-[var(--accent-primary)] transition-colors whitespace-nowrap"
                >
                  <PlayCircle aria-hidden="true" className="size-3.5 shrink-0" />
                  <span>B 站介绍视频</span>
                </a>
              </>
            )}
          </nav>

          <span aria-hidden="true" className="text-[var(--border-strong)]">
            ·
          </span>

          {/* Anonymous visitor counts (populated by /src/visitor-counts.js) */}
          <span
            data-eve-visitor-counts=""
            aria-label="站点访问统计"
            className="inline-flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 font-normal tabular-nums text-[var(--text-muted)]"
          />

          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => statsDialogRef.current?.showModal()}
            className="inline-flex items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer whitespace-nowrap"
          >
            <HelpCircle aria-hidden="true" className="size-3.5 shrink-0" />
            <span>统计说明</span>
          </button>
        </div>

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

      <SiteDialog
        ref={statsDialogRef}
        title="访问统计说明"
        subtitle="匿名计数口径与隐私保护"
        icon={<HelpCircle aria-hidden="true" className="size-5 shrink-0 text-[var(--accent-primary)]" />}
      >
        <div className="space-y-3 px-4 py-5 text-left text-sm leading-relaxed text-[var(--text-secondary)] sm:px-5">
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong className="text-[var(--text-primary)]">统计口径</strong>
              ：展示今日访问量（PV）、总访问量（PV）与总访问人数（UV），今日数据按北京时间（UTC+8）每日零点重置。
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">去重与冷却</strong>
              ：同一浏览器在 30 分钟内重复刷新不会重复计数；总访问人数以本机浏览器本地标记做基础匿名去重（清理缓存或更换设备会重新计入）。
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">隐私保护</strong>
              ：本站为纯静态页面，不设账号系统，不落追踪 Cookie，不采集或关联个人身份信息；本地预览仅只读展示，不产生额外上报。
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">容错显示</strong>
              ：如遇网络波动或统计服务暂时不可达，数值会显示为「—」，不影响正常浏览。
            </li>
          </ul>
          <form method="dialog" className="flex justify-end pt-1">
            <button
              type="submit"
              className="min-h-10 cursor-pointer rounded-lg border border-[var(--accent-primary)]/40 bg-[var(--accent-primary-soft)] px-4 text-xs sm:text-sm font-semibold text-[var(--accent-primary)] hover:opacity-90 transition-opacity"
            >
              了解了
            </button>
          </form>
        </div>
      </SiteDialog>
    </footer>
  )
}
