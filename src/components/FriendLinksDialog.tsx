import type { Ref } from 'react'
import { Compass, ExternalLink, Link2 } from 'lucide-react'
import type { FriendLinkItem } from '../types'
import { SiteDialog } from './SiteDialog'

interface FriendLinksDialogProps {
  links: FriendLinkItem[]
  ref: Ref<HTMLDialogElement>
}

const CROSS_SITE_NAMES: Record<string, string> = {
  'xn--eve-0i3e503eduh.top': '星海漫游笔记',
  'www.xn--eve-0i3e503eduh.top': '星海漫游笔记',
  'tools.xn--eve-0i3e503eduh.top': '星海漫游笔记 · 工具箱',
  'videos.xn--eve-0i3e503eduh.top': '星海漫游笔记 · 视频榜',
  'tieba.xn--eve-0i3e503eduh.top': '星海漫游笔记 · 贴吧榜',
}

function resolveFriendLinkTitle(link: FriendLinkItem): string {
  try {
    const host = new URL(link.url).hostname.toLowerCase()
    const mapped = CROSS_SITE_NAMES[host]
    if (mapped) return mapped
  } catch {
    // Fall through to configured title when URL is malformed.
  }
  return link.name || link.label || link.url
}

export function FriendLinksDialog({ links, ref }: FriendLinksDialogProps) {
  return (
    <SiteDialog
      ref={ref}
      id="friend-links-dialog"
      title="友情链接"
      icon={<Link2 aria-hidden="true" className="size-5 shrink-0 text-[var(--accent-primary)]" />}
    >
      <div className="grid gap-3 p-4 sm:p-5">
        {links.map((link) => {
          const title = resolveFriendLinkTitle(link)
          const desc = link.desc || link.note || ''
          const host =
            link.displayHost || link.url.replace(/^https?:\/\//, '').replace(/\/$/, '')
          return (
            <a
              key={link.url}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex min-w-0 flex-col justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-quote)] p-4 transition-colors hover:border-[var(--accent-primary)]"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--accent-secondary)] group-hover:border-[var(--accent-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
                      <Compass className="size-4" />
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors truncate">
                      {title}
                    </h3>
                  </div>
                  {link.tag && (
                    <span className="shrink-0 rounded-md border border-[var(--accent-primary)]/30 bg-[var(--accent-primary-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-primary)]">
                      {link.tag}
                    </span>
                  )}
                </div>

                {desc && (
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)] break-words">
                    {desc}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-dashed border-[var(--border-subtle)] pt-2.5 text-xs">
                <span className="font-mono text-[11px] text-[var(--text-muted)] truncate">
                  {host}
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-[var(--accent-secondary)] group-hover:text-[var(--accent-primary)]">
                  <span>访问站点</span>
                  <ExternalLink className="size-3.5" />
                </span>
              </div>
            </a>
          )
        })}
      </div>
    </SiteDialog>
  )
}
