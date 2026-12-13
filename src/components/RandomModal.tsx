import { useEffect } from 'react'
import {
  Bookmark,
  Copy,
  Dices,
  ExternalLink,
  Flame,
  MessageSquare,
  Smartphone,
  ThumbsUp,
  X,
} from 'lucide-react'
import { CATEGORY_META, FORMAT_LABEL, formatCompactNumber } from '../constants'
import type { StoryItem } from '../types'
import type { DeviceEnv, LinkOpenMode } from '../utils/tiebaLink'

interface RandomModalProps {
  story: StoryItem | null
  deviceEnv: DeviceEnv
  openMode: LinkOpenMode
  onClose: () => void
  onNext: () => void
  onOpenTieba: (tid: number) => void
  onCopyUrl: (tid: number) => void
}

export function RandomModal({
  story,
  deviceEnv,
  openMode,
  onClose,
  onNext,
  onOpenTieba,
  onCopyUrl,
}: RandomModalProps) {
  useEffect(() => {
    if (!story) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [story, onClose])

  if (!story) return null

  const catMeta = CATEGORY_META[story.category]
  const useAppLabel = deviceEnv.isMobile && !deviceEnv.isInAppBrowser && openMode === 'auto'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="随机推荐一篇贴吧故事"
    >
      <div
        className="w-full max-w-xl max-h-[88vh] overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)]">
            <Dices className="h-4 w-4 shrink-0" />
            <span>随机翻牌 · 总榜 #{story.rank}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            aria-label="关闭弹窗"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
          <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-2 py-0.5 font-medium text-[var(--text-secondary)]">
            {story.forumLabel}
          </span>
          <span
            className={`rounded-md border px-2 py-0.5 font-medium ${catMeta.badgeClass} ${catMeta.darkBadgeClass}`}
          >
            {catMeta.label}
          </span>
          <span className="rounded-md border border-[var(--border-subtle)] px-2 py-0.5 text-[var(--text-muted)]">
            {FORMAT_LABEL[story.format]}
          </span>
          <span className="tabular-nums text-[var(--text-muted)]">{story.createDate}</span>
        </div>

        <h3 className="mt-2.5 text-lg sm:text-xl font-bold leading-snug text-[var(--text-primary)] break-words">
          {story.displayTitle}
        </h3>

        <p className="mt-3 text-sm sm:text-[15px] leading-relaxed text-[var(--text-secondary)] break-words">
          {story.summary}
        </p>

        {story.quote && (
          <blockquote className="mt-3 rounded-r-lg border-l-2 border-[var(--accent-primary)] bg-[var(--bg-quote)] px-3 py-2 text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)] break-words">
            “{story.quote}”
          </blockquote>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[var(--text-muted)] tabular-nums">
          <span className="inline-flex items-center gap-1 font-bold text-[var(--accent-primary)]">
            <Flame className="h-3.5 w-3.5" />
            热度 {story.heatScore.toLocaleString('zh-CN')}
          </span>
          <span className="inline-flex items-center gap-1">
            <MessageSquare className="h-3.5 w-3.5" />
            {formatCompactNumber(story.metrics.reply_num)} 回复
          </span>
          <span className="inline-flex items-center gap-1">
            <ThumbsUp className="h-3.5 w-3.5" />
            {formatCompactNumber(story.metrics.agree)} 赞
          </span>
          <span className="inline-flex items-center gap-1">
            <Bookmark className="h-3.5 w-3.5" />
            {formatCompactNumber(story.metrics.collect_num)} 藏
          </span>
          <span>楼主：{story.author}</span>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onNext}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs sm:text-sm font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] cursor-pointer"
            >
              <Dices className="h-4 w-4 shrink-0" />
              <span>再换一篇</span>
            </button>
            <button
              type="button"
              onClick={() => onCopyUrl(story.tid)}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs sm:text-sm text-[var(--text-secondary)] hover:border-[var(--border-strong)] cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5 shrink-0" />
              <span>复制链接</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => onOpenTieba(story.tid)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[var(--accent-primary-hover)] cursor-pointer"
          >
            {useAppLabel ? (
              <>
                <Smartphone className="h-4 w-4 shrink-0" />
                <span>贴吧 App 阅读</span>
              </>
            ) : (
              <>
                <ExternalLink className="h-4 w-4 shrink-0" />
                <span>去贴吧看原帖</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
