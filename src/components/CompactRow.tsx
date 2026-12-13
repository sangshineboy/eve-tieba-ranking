import { useState } from 'react'
import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Flame,
  Layers,
  MessageSquare,
  Smartphone,
  ThumbsUp,
} from 'lucide-react'
import { CATEGORY_META, formatCompactNumber } from '../constants'
import type { StoryItem } from '../types'
import type { DeviceEnv, LinkOpenMode } from '../utils/tiebaLink'

interface CompactRowProps {
  story: StoryItem
  displayRank: number
  isRead: boolean
  isDoubleColumn: boolean
  deviceEnv: DeviceEnv
  openMode: LinkOpenMode
  onOpenTieba: (tid: number) => void
  onCopyUrl: (tid: number) => void
  onToggleRead: (tid: number) => void
}

export function CompactRow({
  story,
  displayRank,
  isRead,
  isDoubleColumn,
  deviceEnv,
  openMode,
  onOpenTieba,
  onCopyUrl,
  onToggleRead,
}: CompactRowProps) {
  const [expanded, setExpanded] = useState(false)
  const catMeta = CATEGORY_META[story.category]
  const useAppLabel = deviceEnv.isMobile && !deviceEnv.isInAppBrowser && openMode === 'auto'

  return (
    <div
      className={`overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-colors hover:border-[var(--border-strong)] ${
        isRead ? 'opacity-75' : ''
      }`}
      style={{ boxShadow: 'var(--shadow-card)' }}
    >
      <div
        className={`flex items-center gap-2.5 sm:gap-3 px-3 sm:px-3.5 py-3 ${
          isDoubleColumn ? 'md:h-[78px]' : ''
        }`}
      >
        {/* Rank */}
        <span
          className={`tabular-nums w-7 shrink-0 text-center text-xs sm:text-sm font-bold ${
            displayRank <= 3 ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'
          }`}
        >
          {String(displayRank).padStart(2, '0')}
        </span>

        {/* Main Content: 严格双行结构，保证双排每张卡片高度完全一致 */}
        <div className="min-w-0 flex-1 flex flex-col justify-center gap-1.5">
          {/* Line 1: Single-line Title */}
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              title={story.displayTitle}
              className={`text-left text-sm sm:text-[15px] font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer min-w-0 ${
                isDoubleColumn ? 'truncate' : 'truncate sm:whitespace-normal sm:break-words'
              }`}
            >
              {story.displayTitle}
            </button>
          </div>

          {/* Line 2: Compact Tags + Metrics */}
          <div
            className={`flex items-center gap-x-2 gap-y-1 text-xs text-[var(--text-muted)] tabular-nums min-w-0 ${
              isDoubleColumn ? 'flex-wrap md:flex-nowrap md:overflow-hidden' : 'flex-wrap'
            }`}
          >
            <span
              className={`inline-flex shrink-0 items-center rounded border px-1.5 py-0 text-[11px] font-medium ${catMeta.badgeClass} ${catMeta.darkBadgeClass}`}
            >
              {catMeta.shortLabel}
            </span>
            <span className="shrink-0 text-[11px] text-[var(--text-muted)]">
              {story.forumLabel}
            </span>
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
            <span className="inline-flex shrink-0 items-center gap-0.5" title="回复数">
              <MessageSquare className="h-3 w-3 shrink-0" />
              {formatCompactNumber(story.metrics.reply_num)}
            </span>
            <span className="inline-flex shrink-0 items-center gap-0.5" title="点赞数">
              <ThumbsUp className="h-3 w-3 shrink-0" />
              {formatCompactNumber(story.metrics.agree)}
            </span>
            <span className="hidden sm:inline-flex shrink-0 items-center gap-0.5" title="收藏数">
              <Bookmark className="h-3 w-3 shrink-0" />
              {formatCompactNumber(story.metrics.collect_num)}
            </span>
            <span className="inline sm:hidden xl:inline shrink-0 tabular-nums">{story.createDate}</span>
            {!isDoubleColumn && (
              <span className="hidden md:inline truncate max-w-[140px]">@{story.author}</span>
            )}
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-0.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] cursor-pointer"
            title={expanded ? '收起梗概' : '展开梗概'}
          >
            <span className="hidden sm:inline">{expanded ? '收起' : '梗概'}</span>
            {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => onOpenTieba(story.tid)}
            className="inline-flex items-center gap-1 rounded-md bg-[var(--accent-primary)] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] transition-colors cursor-pointer"
            title={useAppLabel ? '使用贴吧 App 打开' : '打开贴吧原帖'}
          >
            {useAppLabel ? (
              <Smartphone className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            )}
            <span className="hidden sm:inline">原帖</span>
          </button>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-dashed border-[var(--border-subtle)] bg-[var(--bg-quote)] px-3.5 sm:px-4 py-3 text-xs sm:text-sm space-y-2.5">
          <div className="text-xs font-semibold text-[var(--text-primary)] break-words">
            {story.displayTitle}
            <span className="ml-2 font-normal text-[var(--text-muted)]">
              （{story.createDate} · 楼主：{story.author}）
            </span>
          </div>
          <p className="leading-relaxed text-[var(--text-secondary)] break-words">{story.summary}</p>
          {story.quote && (
            <p className="border-l-2 border-[var(--accent-primary)] pl-2.5 text-xs text-[var(--text-muted)] break-words">
              “{story.quote}”
            </p>
          )}
          {story.relatedPosts && story.relatedPosts.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-0.5">
              {story.relatedPosts.map((rel) => (
                <button
                  key={rel.tid}
                  type="button"
                  onClick={() => onOpenTieba(rel.tid)}
                  className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-xs text-[var(--text-primary)] hover:border-[var(--accent-primary)] cursor-pointer max-w-full"
                >
                  <span className="text-[var(--accent-primary)] font-medium shrink-0">[{rel.label}]</span>
                  <span className="truncate max-w-[180px] sm:max-w-[260px]">{rel.title}</span>
                  <ExternalLink className="h-3 w-3 shrink-0 opacity-70" />
                </button>
              ))}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => onOpenTieba(story.tid)}
              className="inline-flex items-center gap-1 rounded-md bg-[var(--accent-primary)] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] cursor-pointer"
            >
              {useAppLabel ? <Smartphone className="h-3.5 w-3.5" /> : <ExternalLink className="h-3.5 w-3.5" />}
              <span>{useAppLabel ? '贴吧 App 阅读' : '去贴吧看原帖'}</span>
            </button>
            <button
              type="button"
              onClick={() => onCopyUrl(story.tid)}
              className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs text-[var(--text-secondary)] cursor-pointer"
            >
              <Copy className="h-3 w-3" />
              复制链接
            </button>
            <button
              type="button"
              onClick={() => onToggleRead(story.tid)}
              className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs text-[var(--text-secondary)] cursor-pointer"
            >
              <Check className="h-3 w-3" />
              {isRead ? '取消已读' : '标记已读'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
