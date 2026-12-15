import { useEffect, useRef, useState } from 'react'
import type { RankingPayload } from '../types'
import { FriendLinksDialog } from './FriendLinksDialog'
import { SiteNotices, VisitorStatsNotice } from './SiteNotices'

function SiteVersion() {
  const { version, build } = __RELEASE__
  const [status, setStatus] = useState('检查中')

  useEffect(() => {
    if (import.meta.env.DEV) return
    let active = true
    async function check() {
      try {
        const response = await fetch('./version.json', {
          cache: 'no-store',
          signal: AbortSignal.timeout(8000),
        })
        if (!response.ok) throw new Error()
        const remote = (await response.json()) as { version?: unknown; build?: unknown }
        if (!Number.isFinite(remote.build) || typeof remote.version !== 'string') {
          throw new Error()
        }
        if (!active) return
        setStatus(
          remote.build === build && remote.version === version
            ? '已是最新版'
            : '部署已变更，刷新页面',
        )
      } catch {
        if (active) setStatus('无法检查更新')
      }
    }
    void check()
    window.addEventListener('focus', check)
    return () => {
      active = false
      window.removeEventListener('focus', check)
    }
  }, [build, version])

  return (
    <div
      className="text-left sm:text-right text-xs text-[var(--text-muted)] tabular-nums shrink-0"
      title={`构建时间：${new Date(build).toLocaleString('zh-CN')}`}
    >
      网站 v{version} ·{' '}
      {import.meta.env.DEV ? (
        '开发预览'
      ) : status.startsWith('部署') ? (
        <button
          type="button"
          className="cursor-pointer text-[var(--accent-secondary)] underline underline-offset-2"
          onClick={() => window.location.reload()}
        >
          {status}
        </button>
      ) : (
        status
      )}
    </div>
  )
}

interface SiteFooterProps {
  site?: RankingPayload['site']
  onShowFormula: () => void
  onShowWelcome: () => void
}

export function SiteFooter({ site, onShowFormula, onShowWelcome }: SiteFooterProps) {
  const friendLinksDialog = useRef<HTMLDialogElement>(null)
  const siteName = site?.name ?? 'EVE 贴吧榜'
  const siteEn = site?.siteEn ?? 'EVE Tieba Ranking'
  const footerIntro =
    site?.footerIntro ||
    '玩家独立维护的非官方站点。榜单依据已收录贴吧主题帖的公开数据快照计算，剧情梗概由站方整理。原帖文字、图片等内容的权利归各自权利人，点击标题或按钮可访问百度贴吧原帖。'
  const friendLinks = site?.friendLinks ?? []
  const repositoryUrl = site?.githubUrl?.replace(/\/$/, '')
  const githubFeedbackHref = repositoryUrl ? `${repositoryUrl}/issues/new` : undefined

  return (
    <>
      <footer className="mt-12 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/85">
        {/* Top Row: Left Site Intro + Right Navigation Links */}
        <div className="mx-auto max-w-7xl px-3 sm:px-5 pt-7 pb-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 text-xs text-[var(--text-muted)]">
          <div className="space-y-1.5 min-w-0 max-w-2xl">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-sm font-bold text-[var(--text-primary)]">
              <span>{siteName}</span>
              <span className="font-mono text-[11px] font-normal text-[var(--accent-primary)]">
                // {siteEn}
              </span>
            </div>
            <p className="text-[11px] leading-relaxed text-[var(--text-muted)] break-words">
              {footerIntro}
            </p>
          </div>

          <div className="flex flex-wrap md:justify-end items-center gap-x-4 sm:gap-x-5 gap-y-2 font-medium text-[var(--text-secondary)]">
            <button
              type="button"
              onClick={onShowWelcome}
              className="cursor-pointer hover:text-[var(--accent-primary)] transition-colors"
            >
              入馆须知
            </button>
            <button
              type="button"
              onClick={onShowFormula}
              className="cursor-pointer hover:text-[var(--accent-primary)] transition-colors"
            >
              收录与计分
            </button>
            <SiteNotices feedback={site?.feedback} githubFeedbackHref={githubFeedbackHref} />
            {friendLinks.length > 0 && (
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => friendLinksDialog.current?.showModal()}
                className="cursor-pointer hover:text-[var(--accent-primary)] transition-colors"
              >
                友情链接
              </button>
            )}
            {repositoryUrl && (
              <a
                href={repositoryUrl}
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
            )}
          </div>
        </div>

        {/* Bottom Row: Left Visitor Counts + Stats Notice + Right Site Version */}
        <div className="mx-auto max-w-7xl px-3 sm:px-5 pb-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-t border-[var(--border-subtle)]/70 pt-3.5">
            <div className="min-w-0 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs text-[var(--text-secondary)]">
              <span
                data-eve-visitor-counts
                role="status"
                className="contents tabular-nums"
              >
                <span className="whitespace-nowrap">今日访问量 —</span>
                <span className="whitespace-nowrap">总访问量 —</span>
                <span className="whitespace-nowrap">总访问人数 —</span>
              </span>
              <VisitorStatsNotice />
            </div>
            <SiteVersion />
          </div>
        </div>
      </footer>

      <FriendLinksDialog ref={friendLinksDialog} links={friendLinks} />
    </>
  )
}
