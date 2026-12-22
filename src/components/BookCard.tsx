import { useEffect, useRef, useState, type MouseEvent, type TouchEvent } from 'react'
import { Check, Flame, Layers, Star } from 'lucide-react'
import { CATEGORY_META, formatCompactNumber, splitBookTitle } from '../constants'
import type { StoryCategory, StoryItem } from '../types'
import type { BookOpenOrigin } from './BookDetailModal'

interface BookCardProps {
  story: StoryItem
  displayRank: number
  isMainRanking: boolean
  isRead: boolean
  isFavorite: boolean
  onSelectStory: (story: StoryItem, origin?: BookOpenOrigin) => void
}

function getObiClass(rank: number, isMainRanking: boolean): string {
  if (isMainRanking) {
    if (rank === 1) return 'book-obi-gold'
    if (rank === 2) return 'book-obi-silver'
    if (rank === 3) return 'book-obi-bronze'
  }
  return 'book-obi-default'
}

function getObiFlameClass(rank: number, isMainRanking: boolean): string {
  if (isMainRanking && rank <= 3) return 'opacity-80'
  return 'text-amber-700 dark:text-amber-900'
}

function CoverMotif({ category }: { category: StoryCategory }) {
  switch (category) {
    case 'history':
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 120 120"
          fill="none"
          className="pointer-events-none absolute -right-5 bottom-10 h-28 w-28 sm:h-32 sm:w-32 opacity-[0.1]"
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
          className="pointer-events-none absolute -right-4 bottom-10 h-28 w-28 sm:h-32 sm:w-32 opacity-[0.1]"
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
          className="pointer-events-none absolute -right-4 bottom-10 h-28 w-28 sm:h-32 sm:w-32 opacity-[0.1]"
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
          className="pointer-events-none absolute -right-4 bottom-10 h-28 w-28 sm:h-32 sm:w-32 opacity-[0.1]"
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
          className="pointer-events-none absolute -right-4 bottom-10 h-28 w-28 sm:h-32 sm:w-32 opacity-[0.1]"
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
  isMainRanking,
  isRead,
  isFavorite,
  onSelectStory,
}: BookCardProps) {
  const catMeta = CATEGORY_META[story.category]
  const { main, sub } = splitBookTitle(story)
  const shortForum = story.forum === 'eve欧服' ? '欧服吧' : 'EVE 吧'
  const obiClass = getObiClass(displayRank, isMainRanking)
  const rankLabel = isMainRanking
    ? `No.${String(displayRank).padStart(2, '0')}`
    : `总 #${story.rank}`
  const rankTitle = isMainRanking
    ? `总榜第 ${story.rank} 名`
    : `总榜第 ${story.rank} 名（当前列表第 ${displayRank} 位）`

  const [isLongPressed, setIsLongPressed] = useState(false)
  const longPressTimerRef = useRef<number | null>(null)
  const touchStartRef = useRef<{ x: number; y: number } | null>(null)
  const longPressTriggeredRef = useRef(false)

  const clearLongPressTimer = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current)
      longPressTimerRef.current = null
    }
  }

  useEffect(() => clearLongPressTimer, [])

  const cancelLongPress = () => {
    clearLongPressTimer()
    touchStartRef.current = null
    longPressTriggeredRef.current = false
    setIsLongPressed(false)
  }

  const handleTouchStart = (event: TouchEvent<HTMLButtonElement>) => {
    cancelLongPress()
    if (event.touches.length !== 1) return
    const touch = event.touches[0]
    touchStartRef.current = { x: touch.clientX, y: touch.clientY }
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTimerRef.current = null
      longPressTriggeredRef.current = true
      setIsLongPressed(true)
    }, 400)
  }

  const handleTouchMove = (event: TouchEvent<HTMLButtonElement>) => {
    const start = touchStartRef.current
    if (!start) return
    if (event.touches.length !== 1) return cancelLongPress()
    const touch = event.touches[0]
    if (Math.hypot(touch.clientX - start.x, touch.clientY - start.y) > 10) {
      cancelLongPress()
    }
  }

  const handleTouchEnd = (event: TouchEvent<HTMLButtonElement>) => {
    // Only suppress the synthetic click belonging to this long press.
    if (longPressTriggeredRef.current && event.cancelable) event.preventDefault()
    cancelLongPress()
  }

  const handleOpenBook = (event: MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const rawX = rect.left + rect.width / 2 - window.innerWidth / 2
    const rawY = rect.top + rect.height / 2 - window.innerHeight / 2
    const clamp = (val: number, max: number) => Math.max(-max, Math.min(max, val))
    onSelectStory(story, {
      x: Math.round(clamp(rawX * 0.32, 115)),
      y: Math.round(clamp(rawY * 0.28, 70)),
    })
  }

  const statusNote = [isFavorite ? '已收藏' : '', isRead ? '已读' : ''].filter(Boolean).join('、')
  const colophonRightPad =
    isRead && isFavorite
      ? 'pr-[44px] sm:pr-[54px]'
      : isRead || isFavorite
        ? 'pr-[28px] sm:pr-[34px]'
        : 'pr-3 sm:pr-4'

  return (
    <article
      className={`book-slot group relative flex min-w-0 flex-col ${
        isLongPressed ? 'book-slot-pressed' : ''
      }`}
    >
      <button
        type="button"
        onClick={handleOpenBook}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={cancelLongPress}
        onContextMenu={(event) => {
          if (longPressTriggeredRef.current) event.preventDefault()
        }}
        className={`book-volume select-none [-webkit-touch-callout:none] ${
          story.format === 'series' ? 'book-volume-series' : ''
        } relative aspect-[2/3] w-full rounded-l-[2px] rounded-r-[4px] border text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-primary)] cursor-pointer ${catMeta.coverClass}`}
        aria-label={`翻看《${story.displayTitle}》详情${statusNote ? `（${statusNote}）` : ''}`}
      >
        {/* Silk Bookmark Ribbons (Favorite Crimson Star + Read Gold Check) */}
        {isFavorite && (
          <span
            className="book-ribbon-favorite pointer-events-none absolute -top-[6px] right-1.5 sm:right-2.5 z-30 flex h-[25px] w-[14px] sm:h-[29px] sm:w-[16px] items-start justify-center pt-[4.5px] sm:pt-[5.5px]"
            title="已收藏"
            aria-hidden="true"
          >
            <Star className="h-2.5 w-2.5 fill-amber-100 text-amber-100" />
          </span>
        )}
        {isRead && (
          <span
            className={`book-ribbon pointer-events-none absolute -top-[6px] z-30 flex h-[24px] w-[14px] sm:h-[28px] sm:w-[16px] items-start justify-center pt-[4px] sm:pt-[5px] ${
              isFavorite ? 'right-[23px] sm:right-[29px]' : 'right-1.5 sm:right-2.5'
            }`}
            title="已读"
            aria-hidden="true"
          >
            <Check className="h-2.5 w-2.5 text-[#5c3d0c] stroke-[3.2]" />
          </span>
        )}

        {/* Inner Clipped Hardcover Surface */}
        <div className={`relative flex h-full w-full flex-col overflow-hidden rounded-l-[1px] rounded-r-[3px] ${catMeta.foilTextClass}`}>
          {/* Deeper Left Binding Cloth Strip */}
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute inset-y-0 left-0 w-[10px] sm:w-[13px] ${catMeta.bookSpineClass}`}
          />

          {/* Woven Cloth Sheen & Directional Lighting */}
          <span
            aria-hidden="true"
            className="book-cloth-sheen pointer-events-none absolute inset-0"
          />

          {/* Embossed Foil Inner Hairline Frame */}
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute top-[6px] right-[6px] bottom-[6px] left-[16px] sm:top-[8px] sm:right-[8px] sm:bottom-[8px] sm:left-[20px] rounded-[1px] border ${catMeta.frameClass}`}
          />

          {/* Subtle Category Emblem */}
          <CoverMotif category={story.category} />

          {/* Subtle Year Imprint */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-2.5 bottom-12 sm:right-3.5 sm:bottom-14 select-none font-mono text-2xl sm:text-3xl font-black tracking-tighter opacity-[0.08] tabular-nums"
          >
            {story.year}
          </span>

          {/* Top Colophon / Imprint Line */}
          <div
            className={`relative z-10 flex items-center justify-between gap-1.5 pl-[18px] pt-2.5 sm:pl-[23px] sm:pt-3.5 text-[10px] sm:text-[11px] leading-none tracking-wide ${colophonRightPad}`}
          >
            <span className="truncate font-medium opacity-85">{catMeta.shortLabel}</span>
            <span className="inline-flex shrink-0 items-center gap-1 opacity-80">
              {story.format === 'series' && (
                <span
                  className="inline-flex items-center gap-0.5 font-semibold"
                  title="多帖合辑"
                >
                  <Layers className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">合辑</span>
                </span>
              )}
              {story.format === 'series' && (
                <span aria-hidden="true" className="hidden sm:inline opacity-45">
                  ·
                </span>
              )}
              <span className="whitespace-nowrap">{shortForum}</span>
            </span>
          </div>

          {/* Center Serif Book Title + Subtitle */}
          <div className="relative z-10 flex min-h-0 flex-1 flex-col justify-center pl-[18px] pr-3 py-1.5 sm:pl-[23px] sm:pr-4 sm:py-2.5">
            <h2
              className={`font-book text-[14px] sm:text-[16px] lg:text-[16.5px] font-bold leading-[1.38] tracking-[0.015em] ${catMeta.titleTextClass} line-clamp-3 break-words`}
              title={story.displayTitle}
            >
              {main}
            </h2>

            {sub && (
              <>
                <span
                  aria-hidden="true"
                  className={`mt-2 sm:mt-2.5 block h-[1px] w-7 rounded-full ${catMeta.ruleClass}`}
                />
                <p
                  className={`mt-1.5 sm:mt-2 text-[11px] sm:text-[12px] leading-[1.45] ${catMeta.subTextClass} opacity-90 line-clamp-2 break-words`}
                  title={sub}
                >
                  {sub}
                </p>
              </>
            )}
          </div>

          {/* Wrapped Paper Obi Band (腰封：排位 + 原帖综合热度) */}
          <div
            className={`book-obi relative z-10 mb-2 sm:mb-2.5 flex shrink-0 items-center justify-between gap-1 pl-[18px] pr-2.5 py-1.5 sm:pl-[23px] sm:pr-3.5 sm:py-2 ${obiClass}`}
          >
            <span
              className="tabular-nums font-mono text-[11px] sm:text-xs font-extrabold tracking-tight leading-none whitespace-nowrap"
              title={rankTitle}
            >
              {rankLabel}
            </span>
            <span
              className="tabular-nums inline-flex shrink-0 items-center gap-0.5 text-[11px] sm:text-xs font-bold leading-none whitespace-nowrap"
              title={`原帖综合热度 ${story.heatScore.toLocaleString('zh-CN')}`}
            >
              <Flame
                aria-hidden="true"
                className={`h-3 w-3 shrink-0 ${getObiFlameClass(displayRank, isMainRanking)}`}
              />
              <span>{formatCompactNumber(story.heatScore)}</span>
            </span>
          </div>

          {/* Full-Height Curved Spine Lighting & French-Groove Crease (wraps over obi too) */}
          <span
            aria-hidden="true"
            className="book-spine-overlay pointer-events-none absolute inset-y-0 left-0 z-20 w-[10px] sm:w-[13px]"
          />
          <span
            aria-hidden="true"
            className="book-hinge-crease pointer-events-none absolute inset-y-0 left-[10px] sm:left-[13px] z-20 w-[4px] sm:w-[5px]"
          />
        </div>
      </button>
    </article>
  )
}
