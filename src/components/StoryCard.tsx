import { useState } from 'react'
import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Eye,
  Flame,
  Layers,
  MessageSquare,
  Smartphone,
  ThumbsUp,
} from 'lucide-react'
import { CATEGORY_META, FORMAT_LABEL, formatCompactNumber } from '../constants'
import type { StoryItem } from '../types'
import { getTiebaWebUrl, type DeviceEnv, type LinkOpenMode } from '../utils/tiebaLink'

interface StoryCardProps {
  story: StoryItem
  displayRank: number
  isRead: boolean
  isDoubleColumn: boolean
  deviceEnv: DeviceEnv
  openMode: LinkOpenMode
  onOpenTieba: (tid: number) => void
  onCopyUrl: (tid: number) => void
  onToggleRead: (tid: number) => void
  onSelectTag: (tag: string) => void
}

function getRankBadgeStyle(rank: number): string {
  if (rank === 1) {
    return 'bg-amber-500 text-white shadow-sm ring-1 ring-amber-600/30'
  }
  if (rank === 2) {
    return 'bg-slate-500 text-white shadow-sm ring-1 ring-slate-600/30'
  }
  if (rank === 3) {
    return 'bg-orange-700 text-white shadow-sm ring-1 ring-orange-800/30'
  }
  return 'bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] ring-1 ring-[var(--border-subtle)]'
}

export function StoryCard({
  story,
  displayRank,
  isRead,
  isDoubleColumn,
  deviceEnv,
  openMode,
  onOpenTieba,
  onCopyUrl,
  onToggleRead,
  onSelectTag,
}: StoryCardProps) {
  const [showBreakdown, setShowBreakdown] = useState(false)
  const [showSeries, setShowSeries] = useState(false)

  const catMeta = CATEGORY_META[story.category]
  const useAppLabel = deviceEnv.isMobile && !deviceEnv.isInAppBrowser && openMode === 'auto'
  const hasSeries = Boolean(story.relatedPosts?.length || story.timeline?.length)

  return (
    <article
      className={`group relative flex h-full flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 transition-colors hover:border-[var(--border-strong)] ${
        isRead ? 'opacity-80' : ''
      }`}
      style={{ boxShadow: 'var(--shadow-card)' }}
    >
      {/* Top Row: Rank + Metadata Ribbon */}
      <div className="flex items-start gap-3 sm:gap-4">
        <div
          className={`tabular-nums flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-lg text-sm sm:text-base font-bold ${getRankBadgeStyle(
            displayRank,
          )}`}
          title={`当前列表第 ${displayRank} 名（总榜 #${story.rank}）`}
        >
          {String(displayRank).padStart(2, '0')}
        </div>

        <div className="min-w-0 flex-1">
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
          </div>

          {/* Title */}
          <h2
            className={`mt-2 text-base sm:text-[17px] font-bold leading-snug tracking-tight text-[var(--text-primary)] break-words ${
              isDoubleColumn ? 'md:line-clamp-2 md:min-h-[2.85rem]' : ''
            }`}
          >
            <button
              type="button"
              onClick={() => onOpenTieba(story.tid)}
              title={story.displayTitle}
              className="text-left hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
            >
              {story.displayTitle}
            </button>
          </h2>

          {/* Date, Read Hint & Author */}
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--text-muted)]">
            <span className="tabular-nums">{story.createDate}</span>
            <span>·</span>
            <span>{story.readHint}</span>
            <span>·</span>
            <span className="truncate max-w-[160px]" title={`楼主：${story.author}`}>
              楼主：{story.author}
            </span>
          </div>

          {story.displayTitle !== story.title && (
            <p className="mt-1 text-xs text-[var(--text-muted)] break-words line-clamp-1" title={story.title}>
              原帖：{story.title}
            </p>
          )}
        </div>
      </div>

      {/* Story Summary */}
      <p
        className={`mt-3 text-sm sm:text-[15px] leading-relaxed text-[var(--text-secondary)] break-words ${
          isDoubleColumn ? 'md:line-clamp-3 md:min-h-[4.65rem]' : ''
        }`}
        title={isDoubleColumn ? story.summary : undefined}
      >
        {story.summary}
      </p>

      {/* Original Quote Block */}
      {story.quote && (
        <blockquote
          className={`mt-3 rounded-r-lg border-l-2 border-[var(--accent-primary)] bg-[var(--bg-quote)] px-3 py-2 text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)] break-words ${
            isDoubleColumn ? 'md:line-clamp-2 md:min-h-[3.5rem]' : ''
          }`}
          title={isDoubleColumn ? story.quote : undefined}
        >
          <span className="text-[var(--accent-primary)] font-semibold mr-1">“</span>
          {story.quote}
          <span className="text-[var(--accent-primary)] font-semibold ml-1">”</span>
        </blockquote>
      )}

      {/* Highlights & Tags */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {(isDoubleColumn ? story.highlights.slice(0, 2) : story.highlights).map((hl) => (
          <span
            key={hl}
            className="inline-flex items-center rounded-md bg-[var(--bg-surface-muted)] px-2 py-0.5 text-xs text-[var(--text-secondary)]"
          >
            · {hl}
          </span>
        ))}
        {(isDoubleColumn ? story.tags.slice(0, 3) : story.tags).map((tag) => (
          <button
            key={tag}
            type="button"
            onClick={() => onSelectTag(tag)}
            className="inline-flex items-center rounded-md px-1.5 py-0.5 text-xs text-[var(--accent-secondary)] hover:bg-[var(--accent-secondary-soft)] transition-colors cursor-pointer"
          >
            #{tag}
          </button>
        ))}
      </div>

      {/* Multi-post Series / Timeline Drawer */}
      {hasSeries && (
        <div className="mt-3.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-quote)] p-3">
          <button
            type="button"
            onClick={() => setShowSeries((v) => !v)}
            className="flex w-full items-center justify-between gap-2 text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-[var(--accent-primary)] shrink-0" />
              多帖事件合辑与时间线（共 {1 + (story.relatedPosts?.length ?? 0)} 帖）
            </span>
            {showSeries ? (
              <ChevronUp className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
            )}
          </button>

          {showSeries && (
            <div className="mt-2.5 space-y-2.5 border-t border-[var(--border-subtle)] pt-2.5">
              {story.timeline && story.timeline.length > 0 && (
                <ol className="space-y-1.5 text-xs text-[var(--text-secondary)]">
                  {story.timeline.map((beat, idx) => (
                    <li key={idx} className="flex flex-col sm:flex-row sm:items-baseline gap-0.5 sm:gap-2">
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
                    <button
                      key={rel.tid}
                      type="button"
                      onClick={() => onOpenTieba(rel.tid)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer max-w-full"
                      title={rel.note || rel.title}
                    >
                      <span className="shrink-0 font-semibold text-[var(--accent-primary)]">
                        [{rel.label}]
                      </span>
                      <span className="truncate max-w-[200px] sm:max-w-[260px]">{rel.title}</span>
                      <ExternalLink className="h-3 w-3 shrink-0 opacity-70" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Footer Metrics + Action Bar */}
      <div className="mt-auto pt-4">
        <div
          className={`border-t border-[var(--border-subtle)] pt-3 ${
            isDoubleColumn
              ? 'space-y-2.5'
              : 'flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between'
          }`}
        >
          {/* Sub-row 1: Heat Score + Metrics */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[var(--text-muted)]">
            <button
              type="button"
              onClick={() => setShowBreakdown((v) => !v)}
              className="tabular-nums inline-flex items-center gap-1 rounded-md bg-[var(--accent-primary-soft)] px-2 py-1 font-bold text-[var(--accent-primary)] hover:opacity-90 transition-opacity cursor-pointer"
              title="点击展开综合热度构成"
            >
              <Flame className="h-3.5 w-3.5 shrink-0" />
              <span>{story.heatScore.toLocaleString('zh-CN')}</span>
              {showBreakdown ? (
                <ChevronUp className="h-3 w-3 shrink-0" />
              ) : (
                <ChevronDown className="h-3 w-3 shrink-0" />
              )}
            </button>

            <span className="tabular-nums inline-flex items-center gap-1" title="回复数">
              <MessageSquare className="h-3.5 w-3.5 shrink-0" />
              {formatCompactNumber(story.metrics.reply_num)}
            </span>
            <span className="tabular-nums inline-flex items-center gap-1" title="点赞数">
              <ThumbsUp className="h-3.5 w-3.5 shrink-0" />
              {formatCompactNumber(story.metrics.agree)}
            </span>
            <span className="tabular-nums inline-flex items-center gap-1" title="收藏数">
              <Bookmark className="h-3.5 w-3.5 shrink-0" />
              {formatCompactNumber(story.metrics.collect_num)}
            </span>
            <span className="tabular-nums inline-flex items-center gap-1" title="浏览量">
              <Eye className="h-3.5 w-3.5 shrink-0" />
              {formatCompactNumber(story.metrics.view_num)}
            </span>
          </div>

          {/* Sub-row 2: Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => onToggleRead(story.tid)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  isRead
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                }`}
                title="标记已读（保存在本地浏览器）"
              >
                <Check className="h-3.5 w-3.5 shrink-0" />
                <span>{isRead ? '已读' : '标记已读'}</span>
              </button>

              <button
                type="button"
                onClick={() => onCopyUrl(story.tid)}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                title="复制贴吧原帖链接"
              >
                <Copy className="h-3.5 w-3.5 shrink-0" />
                <span>复制</span>
              </button>

              {useAppLabel && (
                <a
                  href={getTiebaWebUrl(story.tid)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] transition-colors"
                >
                  网页版
                </a>
              )}
            </div>

            <button
              type="button"
              onClick={() => onOpenTieba(story.tid)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] transition-colors cursor-pointer whitespace-nowrap"
            >
              {useAppLabel ? (
                <>
                  <Smartphone className="h-3.5 w-3.5 shrink-0" />
                  <span>贴吧 App 阅读</span>
                </>
              ) : (
                <>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  <span>去贴吧看原帖</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Expandable Score Breakdown */}
      {showBreakdown && (
        <div className="mt-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[var(--text-secondary)]">
            <span className="font-semibold">综合热度拆解（tieba-heat-v1）</span>
            <span className="tabular-nums text-[var(--text-muted)]">
              tid: {story.tid} · 总榜 #{story.rank}
            </span>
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
    </article>
  )
}
