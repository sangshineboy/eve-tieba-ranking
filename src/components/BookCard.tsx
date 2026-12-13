import type { MouseEvent } from 'react'
import { Check, ExternalLink, Flame, Layers, Smartphone } from 'lucide-react'
import { CATEGORY_META, formatCompactNumber, splitBookTitle } from '../constants'
import type { StoryCategory, StoryItem } from '../types'
import {
  getTiebaWebUrl,
  shouldAttemptTiebaApp,
  type DeviceEnv,
  type LinkOpenMode,
} from '../utils/tiebaLink'

interface BookCardProps {
  story: StoryItem
  displayRank: number
  isRead: boolean
  deviceEnv: DeviceEnv
  openMode: LinkOpenMode
  onSelectStory: (story: StoryItem) => void
  onOpenTieba: (tid: number, event?: MouseEvent<HTMLAnchorElement>, storyTid?: number) => void
  onMarkRead: (storyTid: number) => void
}

function getRankStampClass(rank: number): string {
  if (rank === 1) return 'bg-amber-500 text-white shadow-2xs'
  if (rank === 2) return 'bg-slate-500 text-white shadow-2xs'
  if (rank === 3) return 'bg-orange-700 text-white shadow-2xs'
  return 'text-[var(--text-muted)]'
}

function CoverMotif({ category }: { category: StoryCategory }) {
  switch (category) {
    case 'history':
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 120 120"
          fill="none"
          className="pointer-events-none absolute -right-6 -bottom-6 h-32 w-32 opacity-[0.07] dark:opacity-[0.11]"
        >
          <circle cx="64" cy="64" r="46" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="64" cy="64" r="31" stroke="currentColor" strokeWidth="1" strokeDasharray="3 4" />
          <circle cx="64" cy="64" r="14" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="95" cy="40" r="3" fill="currentColor" />
        </svg>
      )
    case 'warfare':
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 120 120"
          fill="none"
          className="pointer-events-none absolute -right-5 -bottom-5 h-32 w-32 opacity-[0.07] dark:opacity-[0.11]"
        >
          <polygon points="60,12 104,36 104,84 60,108 16,84 16,36" stroke="currentColor" strokeWidth="1.2" />
          <line x1="60" y1="22" x2="60" y2="98" stroke="currentColor" strokeWidth="1" strokeDasharray="3 4" />
          <line x1="22" y1="60" x2="98" y2="60" stroke="currentColor" strokeWidth="1" strokeDasharray="3 4" />
          <circle cx="60" cy="60" r="12" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      )
    case 'memoir':
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 120 120"
          fill="none"
          className="pointer-events-none absolute -right-5 -bottom-5 h-32 w-32 opacity-[0.07] dark:opacity-[0.11]"
        >
          <path d="M14 94 L42 66 L66 74 L98 28" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="42" cy="66" r="3.5" fill="currentColor" />
          <circle cx="66" cy="74" r="3" fill="currentColor" />
          <circle cx="98" cy="28" r="4" stroke="currentColor" strokeWidth="1.5" />
          <path d="M18 42 Q56 26 98 28" stroke="currentColor" strokeWidth="1" strokeDasharray="3 4" />
        </svg>
      )
    case 'drama':
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 120 120"
          fill="none"
          className="pointer-events-none absolute -right-5 -bottom-5 h-32 w-32 opacity-[0.07] dark:opacity-[0.11]"
        >
          <path d="M16 74 Q42 36 68 62 T110 42" stroke="currentColor" strokeWidth="1.4" />
          <path d="M16 90 Q46 56 72 78 T110 60" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" />
          <circle cx="68" cy="62" r="3.5" fill="currentColor" />
        </svg>
      )
    case 'culture':
    default:
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 120 120"
          fill="none"
          className="pointer-events-none absolute -right-5 -bottom-5 h-32 w-32 opacity-[0.07] dark:opacity-[0.11]"
        >
          <circle cx="30" cy="78" r="2.5" fill="currentColor" />
          <circle cx="56" cy="54" r="3.5" fill="currentColor" />
          <circle cx="84" cy="66" r="2.5" fill="currentColor" />
          <circle cx="92" cy="34" r="3" fill="currentColor" />
          <path d="M30 78 L56 54 L84 66 L92 34" stroke="currentColor" strokeWidth="1.1" />
        </svg>
      )
  }
}

export function BookCard({
  story,
  displayRank,
  isRead,
  deviceEnv,
  openMode,
  onSelectStory,
  onOpenTieba,
  onMarkRead,
}: BookCardProps) {
  const catMeta = CATEGORY_META[story.category]
  const { main, sub } = splitBookTitle(story)
  const useAppLabel = shouldAttemptTiebaApp(openMode, deviceEnv)
  const shortForum = story.forum === 'eve欧服' ? '欧服吧' : 'EVE 吧'

  return (
    <article className={`group flex flex-col min-w-0 ${isRead ? 'opacity-75 hover:opacity-100 transition-opacity' : ''}`}>
      {/* Hardcover Book Cover */}
      <button
        type="button"
        onClick={() => onSelectStory(story)}
        className={`book-cover relative flex h-[232px] sm:h-[266px] w-full overflow-hidden rounded-l-[4px] rounded-r-xl border text-left transition-all duration-200 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] cursor-pointer ${catMeta.coverClass}`}
        aria-label={`翻看《${story.displayTitle}》详情`}
      >
        {/* Left Binding Spine */}
        <span
          aria-hidden="true"
          className={`book-spine-crease w-2 sm:w-2.5 shrink-0 ${catMeta.spineClass}`}
        />

        {/* Cover Surface */}
        <div className={`relative flex min-w-0 flex-1 flex-col px-2.5 py-2.5 sm:px-4 sm:py-3.5 ${catMeta.accentTextClass}`}>
          <CoverMotif category={story.category} />

          {/* Faint Year Watermark */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-2.5 bottom-7 select-none font-mono text-3xl sm:text-4xl font-black tracking-tighter opacity-[0.06] dark:opacity-[0.09] tabular-nums"
          >
            {story.year}
          </span>

          {/* Cover Top Ribbon */}
          <div className="relative z-10 flex items-center justify-between gap-1">
            <span
              className={`tabular-nums inline-flex items-center rounded px-1.5 py-0.5 font-mono text-[11px] font-bold leading-none ${getRankStampClass(
                displayRank,
              )}`}
              title={`当前第 ${displayRank} 位（总榜 #${story.rank}）`}
            >
              No.{String(displayRank).padStart(2, '0')}
            </span>

            <div className="flex items-center gap-1 min-w-0">
              {story.format === 'series' && (
                <span
                  className={`inline-flex shrink-0 items-center gap-0.5 rounded border px-1 py-0.5 text-[10px] font-semibold leading-none ${catMeta.sealClass}`}
                  title="多帖合辑"
                >
                  <Layers className="h-2.5 w-2.5 shrink-0" />
                  <span className="hidden sm:inline">合辑</span>
                </span>
              )}
              <span
                className={`inline-flex shrink-0 items-center rounded border px-1.5 py-0.5 text-[10px] font-medium leading-none ${catMeta.sealClass}`}
              >
                {shortForum}
              </span>
              {isRead && (
                <span
                  className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white dark:bg-emerald-500"
                  title="已读"
                  aria-label="已读"
                >
                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                </span>
              )}
            </div>
          </div>

          {/* Center Book Title + Subtitle */}
          <div className="relative z-10 flex flex-1 flex-col justify-center py-2">
            <h2
              className="text-[14px] sm:text-[16px] font-bold leading-[1.38] tracking-tight text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors line-clamp-3 break-words"
              title={story.displayTitle}
            >
              {main}
            </h2>

            {sub && (
              <>
                <span
                  aria-hidden="true"
                  className={`mt-2 sm:mt-2.5 block h-[2px] w-6 rounded-full ${catMeta.ruleClass}`}
                />
                <p
                  className="mt-1.5 sm:mt-2 text-[11px] sm:text-xs leading-[1.45] text-[var(--text-secondary)] line-clamp-2 break-words"
                  title={sub}
                >
                  {sub}
                </p>
              </>
            )}
          </div>

          {/* Cover Footer */}
          <div className="relative z-10 flex items-center justify-between gap-1.5 border-t border-current/10 pt-2 text-[11px]">
            <span className="truncate font-medium opacity-85">{catMeta.shortLabel}</span>
            <span
              className="tabular-nums inline-flex shrink-0 items-center gap-0.5 font-semibold"
              title={`综合热度 ${story.heatScore.toLocaleString('zh-CN')}`}
            >
              <Flame className="h-3 w-3 shrink-0" />
              {formatCompactNumber(story.heatScore)}
            </span>
          </div>
        </div>
      </button>

      {/* Minimal Shelf Ledge Meta + Direct Tieba Link */}
      <div className="mt-2 flex items-center justify-between gap-2 px-1 text-[11px] text-[var(--text-muted)]">
        <span className="tabular-nums truncate" title={`发帖日期：${story.createDate} · 楼主：${story.author}`}>
          {story.createDate}
        </span>
        <a
          href={getTiebaWebUrl(story.tid)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => onOpenTieba(story.tid, e, story.tid)}
          onAuxClick={(e) => {
            if (e.button === 1) onMarkRead(story.tid)
          }}
          className="inline-flex shrink-0 items-center gap-0.5 font-medium text-[var(--text-secondary)] hover:text-[var(--accent-primary)] transition-colors whitespace-nowrap"
          title={useAppLabel ? '使用贴吧 App 阅读原帖' : '前往百度贴吧阅读原帖'}
        >
          <span>原帖</span>
          {useAppLabel ? (
            <Smartphone className="h-3 w-3 shrink-0" />
          ) : (
            <ExternalLink className="h-3 w-3 shrink-0" />
          )}
        </a>
      </div>
    </article>
  )
}
