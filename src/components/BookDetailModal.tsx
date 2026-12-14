import { useEffect, useRef, useState, type MouseEvent } from 'react'
import {
  Bookmark,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  Dices,
  ExternalLink,
  Eye,
  Flame,
  Layers,
  MessageSquare,
  Smartphone,
  ThumbsUp,
  X,
} from 'lucide-react'
import { CATEGORY_META, FORMAT_LABEL, formatCompactNumber } from '../constants'
import type { StoryItem } from '../types'
import {
  getTiebaWebUrl,
  shouldAttemptTiebaApp,
  type DeviceEnv,
  type LinkOpenMode,
} from '../utils/tiebaLink'

interface BookDetailModalProps {
  story: StoryItem | null
  displayRank?: number
  isRead: boolean
  mode: 'browse' | 'random'
  hasPrev?: boolean
  hasNext?: boolean
  deviceEnv: DeviceEnv
  openMode: LinkOpenMode
  onClose: () => void
  onPrev?: () => void
  onNext?: () => void
  onRandomNext?: () => void
  onOpenTieba: (tid: number, event?: MouseEvent<HTMLAnchorElement>, storyTid?: number) => void
  onMarkRead: (storyTid: number) => void
  onCopyUrl: (tid: number) => void
  onToggleRead: (tid: number) => void
  onSelectTag: (tag: string) => void
}

export function BookDetailModal({
  story,
  displayRank,
  isRead,
  mode,
  hasPrev = false,
  hasNext = false,
  deviceEnv,
  openMode,
  onClose,
  onPrev,
  onNext,
  onRandomNext,
  onOpenTieba,
  onMarkRead,
  onCopyUrl,
  onToggleRead,
  onSelectTag,
}: BookDetailModalProps) {
  const [showBreakdown, setShowBreakdown] = useState(false)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const closeButtonRef = useRef<HTMLButtonElement | null>(null)
  const isOpen = story !== null

  useEffect(() => {
    setShowBreakdown(false)
  }, [story?.tid])

  useEffect(() => {
    if (!isOpen) return
    previousFocusRef.current = document.activeElement as HTMLElement | null
    closeButtonRef.current?.focus()
    return () => {
      previousFocusRef.current?.focus()
      previousFocusRef.current = null
    }
  }, [isOpen])

  useEffect(() => {
    if (!story) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      } else if (mode === 'browse' && e.key === 'ArrowLeft' && hasPrev) {
        onPrev?.()
      } else if (mode === 'browse' && e.key === 'ArrowRight' && hasNext) {
        onNext?.()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [story, mode, hasPrev, hasNext, onClose, onPrev, onNext])

  if (!story) return null

  const catMeta = CATEGORY_META[story.category]
  const useAppLabel = shouldAttemptTiebaApp(openMode, deviceEnv)
  const hasSeries = Boolean(story.relatedPosts?.length || story.timeline?.length)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`故事详情：${story.displayTitle}`}
    >
      <div
        className="flex w-full max-w-2xl max-h-[90dvh] flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Book Spine Accent Bar */}
        <div aria-hidden="true" className={`h-1.5 w-full shrink-0 ${catMeta.spineClass}`} />

        {/* Sticky Modal Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2 min-w-0 text-xs font-semibold text-[var(--accent-primary)]">
            {mode === 'random' ? (
              <Dices className="h-4 w-4 shrink-0" />
            ) : (
              <BookOpen className="h-4 w-4 shrink-0" />
            )}
            <span className="truncate">
              {mode === 'random' ? '随机抽一本' : '翻开书页'} · 总榜 #{story.rank}
              {displayRank && displayRank !== story.rank ? `（当前第 ${displayRank} 位）` : ''}
            </span>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
            aria-label="关闭弹窗"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Book Page Content */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5 space-y-4">
          {/* Meta Badges */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="inline-flex items-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-2 py-0.5 font-medium text-[var(--text-secondary)]">
              {story.forumLabel}
            </span>
            <span
              className={`inline-flex items-center rounded-md border px-2 py-0.5 font-medium ${catMeta.badgeClass} ${catMeta.darkBadgeClass}`}
            >
              {catMeta.label}
            </span>
            <span className="inline-flex items-center rounded-md border border-[var(--border-subtle)] px-2 py-0.5 text-[var(--text-muted)]">
              {FORMAT_LABEL[story.format]}
            </span>
            {isRead && (
              <span className="inline-flex items-center gap-1 rounded-md border border-emerald-300 bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300">
                <Check className="h-3 w-3" />
                已读
              </span>
            )}
          </div>

          {/* Full Unclipped Title + Original Title + Author/Date */}
          <div>
            <h2 className="font-book text-lg sm:text-xl font-bold leading-snug tracking-tight text-[var(--text-primary)] break-words">
              {story.displayTitle}
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--text-muted)]">
              <span className="tabular-nums">{story.createDate}</span>
              <span>·</span>
              <span>{story.readHint}</span>
              <span>·</span>
              <span>楼主：{story.author}</span>
            </div>
            {story.displayTitle !== story.title && (
              <p className="mt-1.5 text-xs text-[var(--text-muted)] break-words">
                原帖标题：{story.title}
              </p>
            )}
          </div>

          {/* Full Summary */}
          <p className="text-sm sm:text-[15px] leading-relaxed text-[var(--text-secondary)] break-words">
            {story.summary}
          </p>

          {/* Original Quote */}
          {story.quote && (
            <blockquote className="rounded-r-lg border-l-2 border-[var(--accent-primary)] bg-[var(--bg-quote)] px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)] break-words">
              <span className="text-[var(--accent-primary)] font-semibold mr-1">“</span>
              {story.quote}
              <span className="text-[var(--accent-primary)] font-semibold ml-1">”</span>
            </blockquote>
          )}

          {/* Highlights & Clickable Tags */}
          {(story.highlights.length > 0 || story.tags.length > 0) && (
            <div className="flex flex-wrap items-center gap-1.5">
              {story.highlights.map((hl) => (
                <span
                  key={hl}
                  className="inline-flex items-center rounded-md bg-[var(--bg-surface-muted)] px-2 py-0.5 text-xs text-[var(--text-secondary)]"
                >
                  · {hl}
                </span>
              ))}
              {story.tags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    onSelectTag(tag)
                    onClose()
                  }}
                  className="inline-flex items-center rounded-md px-1.5 py-0.5 text-xs text-[var(--accent-secondary)] hover:bg-[var(--accent-secondary-soft)] transition-colors cursor-pointer"
                >
                  #{tag}
                </button>
              ))}
            </div>
          )}

          {/* Multi-post Series / Timeline */}
          {hasSeries && (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-quote)] p-3.5 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                <Layers className="h-3.5 w-3.5 text-[var(--accent-primary)] shrink-0" />
                <span>多帖事件合辑与时间线（共 {1 + (story.relatedPosts?.length ?? 0)} 帖）</span>
              </div>

              {story.timeline && story.timeline.length > 0 && (
                <ol className="space-y-1.5 text-xs text-[var(--text-secondary)]">
                  {story.timeline.map((beat, idx) => (
                    <li
                      key={idx}
                      className="flex flex-col sm:flex-row sm:items-baseline gap-0.5 sm:gap-2"
                    >
                      <span className="tabular-nums shrink-0 font-mono text-[11px] text-[var(--accent-primary)]">
                        {beat.date}
                      </span>
                      <span className="break-words">{beat.event}</span>
                    </li>
                  ))}
                </ol>
              )}

              {story.relatedPosts && story.relatedPosts.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {story.relatedPosts.map((rel) => (
                    <a
                      key={rel.tid}
                      href={getTiebaWebUrl(rel.tid)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => onOpenTieba(rel.tid, e, story.tid)}
                      onAuxClick={(e) => {
                        if (e.button === 1) onMarkRead(story.tid)
                      }}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] transition-colors max-w-full"
                      title={rel.note || rel.title}
                    >
                      <span className="shrink-0 font-semibold text-[var(--accent-primary)]">
                        [{rel.label}]
                      </span>
                      <span className="truncate max-w-[180px] sm:max-w-[260px]">{rel.title}</span>
                      <ExternalLink className="h-3 w-3 shrink-0 opacity-70" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Metrics & Expandable Heat Breakdown */}
          <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-3.5">
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs text-[var(--text-muted)]">
              <button
                type="button"
                onClick={() => setShowBreakdown((v) => !v)}
                className="tabular-nums inline-flex items-center gap-1 rounded-md bg-[var(--accent-primary-soft)] px-2 py-1 font-bold text-[var(--accent-primary)] hover:opacity-90 transition-opacity cursor-pointer"
                title="点击展开综合热度构成"
              >
                <Flame className="h-3.5 w-3.5 shrink-0" />
                <span>热度 {story.heatScore.toLocaleString('zh-CN')}</span>
                {showBreakdown ? (
                  <ChevronUp className="h-3 w-3 shrink-0" />
                ) : (
                  <ChevronDown className="h-3 w-3 shrink-0" />
                )}
              </button>
              <span className="tabular-nums inline-flex items-center gap-1" title="回复数">
                <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                {formatCompactNumber(story.metrics.reply_num)} 回复
              </span>
              <span className="tabular-nums inline-flex items-center gap-1" title="点赞数">
                <ThumbsUp className="h-3.5 w-3.5 shrink-0" />
                {formatCompactNumber(story.metrics.agree)} 赞
              </span>
              <span className="tabular-nums inline-flex items-center gap-1" title="收藏数">
                <Bookmark className="h-3.5 w-3.5 shrink-0" />
                {formatCompactNumber(story.metrics.collect_num)} 藏
              </span>
              <span className="tabular-nums inline-flex items-center gap-1" title="浏览量">
                <Eye className="h-3.5 w-3.5 shrink-0" />
                {formatCompactNumber(story.metrics.view_num)} 阅
              </span>
            </div>

            {showBreakdown && (
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[var(--text-secondary)]">
                  <span className="font-semibold">综合热度拆解（tieba-heat-v1）</span>
                  <span className="tabular-nums text-[var(--text-muted)]">tid: {story.tid}</span>
                </div>
                <div className="mt-2 flex h-2 w-full overflow-hidden rounded-full bg-[var(--border-subtle)]">
                  <div
                    style={{ width: `${story.scoreShares.reply}%` }}
                    className="bg-amber-500"
                    title={`回复贡献 ${story.scoreShares.reply}%`}
                  />
                  <div
                    style={{ width: `${story.scoreShares.agree}%` }}
                    className="bg-sky-500"
                    title={`点赞贡献 ${story.scoreShares.agree}%`}
                  />
                  <div
                    style={{ width: `${story.scoreShares.collect}%` }}
                    className="bg-emerald-500"
                    title={`收藏贡献 ${story.scoreShares.collect}%`}
                  />
                  <div
                    style={{ width: `${story.scoreShares.view}%` }}
                    className="bg-purple-500"
                    title={`浏览贡献 ${story.scoreShares.view}%`}
                  />
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 tabular-nums text-[var(--text-secondary)]">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-amber-500 shrink-0" />
                    <span>
                      回复 +{story.scoreBreakdown.reply.toLocaleString('zh-CN')} ({story.scoreShares.reply}%)
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-sky-500 shrink-0" />
                    <span>
                      点赞 +{story.scoreBreakdown.agree.toLocaleString('zh-CN')} ({story.scoreShares.agree}%)
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
                    <span>
                      收藏 +{story.scoreBreakdown.collect.toLocaleString('zh-CN')} ({story.scoreShares.collect}%)
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-purple-500 shrink-0" />
                    <span>
                      浏览 +{story.scoreBreakdown.view.toLocaleString('zh-CN')} ({story.scoreShares.view}%)
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/55 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-1.5">
            {mode === 'random' ? (
              <button
                type="button"
                onClick={onRandomNext}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] cursor-pointer"
              >
                <Dices className="h-3.5 w-3.5 shrink-0" />
                <span>再换一本</span>
              </button>
            ) : (
              <div className="inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5">
                <button
                  type="button"
                  onClick={onPrev}
                  disabled={!hasPrev}
                  className="inline-flex items-center gap-0.5 rounded-md px-2 py-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                  title="上一本（←）"
                >
                  <ChevronLeft className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden sm:inline">上一本</span>
                </button>
                <button
                  type="button"
                  onClick={onNext}
                  disabled={!hasNext}
                  className="inline-flex items-center gap-0.5 rounded-md px-2 py-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                  title="下一本（→）"
                >
                  <span className="hidden sm:inline">下一本</span>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => onToggleRead(story.tid)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                isRead
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
              }`}
            >
              <Check className="h-3.5 w-3.5 shrink-0" />
              <span>{isRead ? '已读' : '标已读'}</span>
            </button>

            <button
              type="button"
              onClick={() => onCopyUrl(story.tid)}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] cursor-pointer"
              title="复制贴吧原帖链接"
            >
              <Copy className="h-3.5 w-3.5 shrink-0" />
              <span>复制</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {useAppLabel && (
              <a
                href={getTiebaWebUrl(story.tid)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onMarkRead(story.tid)}
                onAuxClick={(e) => {
                  if (e.button === 1) onMarkRead(story.tid)
                }}
                className="inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap"
              >
                网页版
              </a>
            )}
            <a
              href={getTiebaWebUrl(story.tid)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => onOpenTieba(story.tid, e, story.tid)}
              onAuxClick={(e) => {
                if (e.button === 1) onMarkRead(story.tid)
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-white hover:bg-[var(--accent-primary-hover)] transition-colors whitespace-nowrap"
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
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
