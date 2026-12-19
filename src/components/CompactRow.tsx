import type { MouseEvent } from 'react'
import {
  Bookmark,
  Check,
  ExternalLink,
  Flame,
  Layers,
  MessageSquare,
  Smartphone,
  Star,
  ThumbsUp,
} from 'lucide-react'
import { CATEGORY_META, formatCompactNumber } from '../constants'
import type { StoryItem } from '../types'
import {
  getTiebaAnchorProps,
  shouldAttemptTiebaApp,
  type DeviceEnv,
  type LinkOpenMode,
} from '../utils/tiebaLink'

interface CompactRowProps {
  story: StoryItem
  displayRank: number
  isMainRanking: boolean
  isRead: boolean
  isFavorite: boolean
  deviceEnv: DeviceEnv
  openMode: LinkOpenMode
  onSelectStory: (story: StoryItem) => void
  onOpenTieba: (tid: number, event?: MouseEvent<HTMLAnchorElement>, storyTid?: number) => void
  onMarkRead: (storyTid: number) => void
  onToggleFavorite: (storyTid: number) => void
}

export function CompactRow({
  story,
  displayRank,
  isMainRanking,
  isRead,
  isFavorite,
  deviceEnv,
  openMode,
  onSelectStory,
  onOpenTieba,
  onMarkRead,
  onToggleFavorite,
}: CompactRowProps) {
  const catMeta = CATEGORY_META[story.category]
  const useAppLabel = shouldAttemptTiebaApp(openMode, deviceEnv)
  const linkProps = getTiebaAnchorProps(story.tid, openMode, deviceEnv)

  return (
    <div
      className={`group flex items-center gap-2.5 sm:gap-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 sm:px-4 py-2.5 sm:py-3 transition-colors hover:border-[var(--border-strong)] ${
        isRead ? 'opacity-70 hover:opacity-100' : ''
      }`}
      style={{ boxShadow: 'var(--shadow-card)' }}
    >
      {/* Left Spine Color Dot + Rank */}
      <div className="flex items-center gap-2 shrink-0">
        <span aria-hidden="true" className={`h-6 w-1 rounded-full ${catMeta.spineClass}`} />
        <span
          className={`tabular-nums w-8 text-center font-mono text-xs sm:text-sm font-bold ${
            isMainRanking && displayRank <= 3
              ? 'text-[var(--accent-primary)]'
              : 'text-[var(--text-muted)]'
          }`}
          title={
            isMainRanking
              ? `总榜第 ${story.rank} 名`
              : `总榜第 ${story.rank} 名（当前列表第 ${displayRank} 位）`
          }
        >
          {isMainRanking ? String(displayRank).padStart(2, '0') : `#${story.rank}`}
        </span>
      </div>

      {/* Main Clickable Title & Compact Meta */}
      <button
        type="button"
        onClick={() => onSelectStory(story)}
        className="min-w-0 flex-1 text-left cursor-pointer space-y-1"
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            title={story.displayTitle}
            className="text-sm sm:text-[15px] font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors truncate sm:whitespace-normal sm:break-words"
          >
            {story.displayTitle}
          </span>
          {isRead && (
            <span
              className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-600/15 text-emerald-700 dark:text-emerald-300"
              title="已读"
            >
              <Check className="h-2.5 w-2.5 stroke-[3]" />
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] sm:text-xs text-[var(--text-muted)] tabular-nums">
          <span
            className={`inline-flex shrink-0 items-center rounded border px-1.5 py-0 text-[11px] font-medium ${catMeta.badgeClass} ${catMeta.darkBadgeClass}`}
          >
            {catMeta.shortLabel}
          </span>
          <span className="shrink-0">{story.forumLabel}</span>
          {story.format === 'series' && (
            <span
              className="inline-flex shrink-0 items-center gap-0.5 rounded bg-[var(--accent-primary-soft)] px-1.5 py-0 text-[11px] font-medium text-[var(--accent-primary)]"
              title="多帖事件合辑"
            >
              <Layers className="h-2.5 w-2.5 shrink-0" />
              合辑
            </span>
          )}
          <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-[var(--accent-primary)]">
            <Flame className="h-3 w-3 shrink-0" />
            {story.heatScore.toLocaleString('zh-CN')}
          </span>
          <span className="inline-flex shrink-0 items-center gap-0.5" title="原帖回复数">
            <MessageSquare className="h-3 w-3 shrink-0" />
            {formatCompactNumber(story.metrics.reply_num)}
          </span>
          <span className="hidden sm:inline-flex shrink-0 items-center gap-0.5" title="原帖点赞数">
            <ThumbsUp className="h-3 w-3 shrink-0" />
            {formatCompactNumber(story.metrics.agree)}
          </span>
          <span className="hidden md:inline-flex shrink-0 items-center gap-0.5" title="原帖收藏数">
            <Bookmark className="h-3 w-3 shrink-0" />
            {formatCompactNumber(story.metrics.collect_num)}
          </span>
          <span className="shrink-0 tabular-nums">{story.createDate}</span>
          <span className="hidden lg:inline truncate max-w-[140px]">@{story.author}</span>
        </div>
      </button>

      {/* Favorite Toggle + Direct Tieba Link */}
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={() => onToggleFavorite(story.tid)}
          aria-pressed={isFavorite}
          aria-label={isFavorite ? `取消收藏《${story.displayTitle}》` : `收藏《${story.displayTitle}》`}
          title={isFavorite ? '取消收藏' : '收藏到我的书架'}
          className={`inline-flex h-8 shrink-0 items-center justify-center gap-1 rounded-lg border px-2 sm:px-2.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
            isFavorite
              ? 'border-rose-300 bg-rose-50 text-rose-600 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-300'
              : 'border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-muted)] hover:border-rose-300 hover:text-rose-600 dark:hover:text-rose-300'
          }`}
        >
          <span className="hidden sm:inline">收藏</span>
          <Star className={`h-3.5 w-3.5 shrink-0 ${isFavorite ? 'fill-current' : ''}`} />
        </button>

        <a
          href={linkProps.href}
          target={linkProps.target}
          rel={linkProps.rel}
          onClick={(e) => onOpenTieba(story.tid, e, story.tid)}
          onAuxClick={(e) => {
            if (e.button === 1) onMarkRead(story.tid)
          }}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[var(--accent-primary)] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] transition-colors whitespace-nowrap"
          title={useAppLabel ? '使用贴吧 App 打开' : '打开贴吧原帖'}
        >
          {useAppLabel ? (
            <Smartphone className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
          )}
          <span className="hidden sm:inline">原文</span>
        </a>
      </div>
    </div>
  )
}
