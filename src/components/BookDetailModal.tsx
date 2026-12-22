import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type TouchEvent,
} from 'react'
import {
  Volume2, VolumeX,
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
  Star,
  ThumbsUp,
  X,
} from 'lucide-react'
import { CATEGORY_META, FORMAT_LABEL, formatCompactNumber, splitBookTitle } from '../constants'
import { SITE_NAME } from '../config/siteCompliance'
import type { StoryItem } from '../types'
import {
  getTiebaAnchorProps,
  getTiebaWebUrl,
  shouldAttemptTiebaApp,
  type DeviceEnv,
  type LinkOpenMode,
} from '../utils/tiebaLink'

export interface BookOpenOrigin {
  x: number
  y: number
}

export type BookModalTransition = 'open' | 'next' | 'prev' | 'random'

type ActivePageEffect = 'cover-open' | 'paper-next' | 'paper-prev' | null

interface SwipeDragState {
  offsetX: number
  direction: 'prev' | 'next'
  ready: boolean
  available: boolean
}

const SWIPE_LOCK_PX = 10
const SWIPE_TRIGGER_PX = 56
const SWIPE_FLICK_MIN_PX = 34
const SWIPE_FLICK_VELOCITY = 0.42

interface BookDetailModalProps {
  story: StoryItem | null
  previousStory?: StoryItem
  previousDisplayRank?: number
  displayRank?: number
  isMainRanking?: boolean
  isRead: boolean
  isFavorite: boolean
  mode: 'browse' | 'random'
  origin?: BookOpenOrigin
  transition?: BookModalTransition
  transitionNonce?: number
  hasPrev?: boolean
  hasNext?: boolean
  randomNoNextLabel?: string
  deviceEnv: DeviceEnv
  openMode: LinkOpenMode
  onClose: () => void
  soundOn: boolean
  onToggleSound: () => void
  onPrev?: () => void
  onNext?: () => void
  onRandomNext?: () => void
  onOpenTieba: (tid: number, event?: MouseEvent<HTMLAnchorElement>, storyTid?: number) => void
  onMarkRead: (storyTid: number) => void
  onCopyUrl: (tid: number) => void
  onToggleRead: (tid: number) => void
  onToggleFavorite: (tid: number) => void
  onSelectTag: (tag: string) => void
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function getObiClass(rank: number | undefined, isMainRanking: boolean): string {
  if (isMainRanking && rank !== undefined) {
    if (rank === 1) return 'book-obi-gold'
    if (rank === 2) return 'book-obi-silver'
    if (rank === 3) return 'book-obi-bronze'
  }
  return 'book-obi-default'
}

function BookPageSnapshot({
  story,
  displayRank,
  mode = 'browse',
}: {
  story: StoryItem
  displayRank?: number
  mode?: 'browse' | 'random'
}) {
  const catMeta = CATEGORY_META[story.category]
  const hasSeries = Boolean(story.relatedPosts?.length || story.timeline?.length)

  return (
    <div className="flex h-full w-full overflow-hidden rounded-l-[4px] rounded-r-2xl bg-[var(--bg-surface)]">
      {/* Left Hardcover Spine Edge */}
      <div aria-hidden="true" className={`w-[5px] sm:w-[6px] shrink-0 ${catMeta.spineClass}`} />

      <div className="relative flex min-w-0 flex-1 flex-col">
        <div
          aria-hidden="true"
          className="book-page-gutter pointer-events-none absolute inset-y-0 left-0 z-10 w-3.5 sm:w-5"
        />

        {/* Header Mirror */}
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
          <span className="rounded-lg p-1.5 text-[var(--text-muted)] opacity-60 shrink-0">
            <X className="h-4 w-4" />
          </span>
        </div>

        {/* Printed Page Content Mirror */}
        <div className="min-h-0 flex-1 overflow-hidden px-4 py-4 sm:px-6 sm:py-5 space-y-4">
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

          <div>
            <div className="font-book text-lg sm:text-xl font-bold leading-snug tracking-tight text-[var(--text-primary)] break-words">
              {story.displayTitle}
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--text-muted)]">
              <span className="tabular-nums">{story.createDate}</span>
              <span>·</span>
              <span>{story.readHint}</span>
              <span>·</span>
              <span>原帖作者：{story.author}</span>
            </div>
            {story.displayTitle !== story.title && (
              <p className="mt-1.5 text-xs text-[var(--text-muted)] break-words">
                原帖标题：{story.title}
              </p>
            )}
          </div>

          <p className="text-sm sm:text-[15px] leading-relaxed text-[var(--text-secondary)] break-words">
            {story.summary}
          </p>

          {story.quote && (
            <blockquote className="rounded-r-lg border-l-2 border-[var(--accent-primary)] bg-[var(--bg-quote)] px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)] break-words">
              <span className="text-[var(--accent-primary)] font-semibold mr-1">“</span>
              {story.quote}
              <span className="text-[var(--accent-primary)] font-semibold ml-1">”</span>
            </blockquote>
          )}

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
                <span
                  key={tag}
                  className="inline-flex items-center rounded-md px-1.5 py-0.5 text-xs text-[var(--accent-secondary)]"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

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
                    <span
                      key={rel.tid}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs text-[var(--text-primary)] max-w-full"
                    >
                      <span className="shrink-0 font-semibold text-[var(--accent-primary)]">
                        [{rel.label}]
                      </span>
                      <span className="truncate max-w-[180px] sm:max-w-[260px]">{rel.title}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 border-t border-[var(--border-subtle)] pt-3.5 text-xs text-[var(--text-muted)]">
            <span className="tabular-nums inline-flex items-center gap-1 rounded-md bg-[var(--accent-primary-soft)] px-2 py-1 font-bold text-[var(--accent-primary)]">
              <Flame className="h-3.5 w-3.5 shrink-0" />
              <span>原帖热度 {story.heatScore.toLocaleString('zh-CN')}</span>
            </span>
            <span className="tabular-nums inline-flex items-center gap-1">
              <MessageSquare className="h-3.5 w-3.5 shrink-0" />
              原帖回复 {formatCompactNumber(story.metrics.reply_num)}
            </span>
            <span className="tabular-nums inline-flex items-center gap-1">
              <ThumbsUp className="h-3.5 w-3.5 shrink-0" />
              原帖点赞 {formatCompactNumber(story.metrics.agree)}
            </span>
            <span className="tabular-nums inline-flex items-center gap-1">
              <Bookmark className="h-3.5 w-3.5 shrink-0" />
              原帖收藏 {formatCompactNumber(story.metrics.collect_num)}
            </span>
            <span className="tabular-nums inline-flex items-center gap-1">
              <Eye className="h-3.5 w-3.5 shrink-0" />
              原帖浏览 {formatCompactNumber(story.metrics.view_num)}
            </span>
          </div>
        </div>

        {/* Quiet Footer Band */}
        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/55 px-4 py-3 sm:px-6 text-xs text-[var(--text-muted)] tabular-nums">
          <span className="font-mono text-[11px] opacity-75">{SITE_NAME}</span>
          <span className="font-mono text-[11px] opacity-75">
            p.{String(story.rank).padStart(2, '0')}
          </span>
        </div>
      </div>
    </div>
  )
}

export function BookDetailModal({
  story,
  previousStory,
  previousDisplayRank,
  displayRank,
  isMainRanking = false,
  isRead,
  isFavorite,
  mode,
  origin,
  transition = 'open',
  transitionNonce = 0,
  hasPrev = false,
  hasNext = false,
  randomNoNextLabel = '当前筛选仅有这一本',
  deviceEnv,
  openMode,
  onClose,
  soundOn,
  onToggleSound,
  onPrev,
  onNext,
  onRandomNext,
  onOpenTieba,
  onMarkRead,
  onCopyUrl,
  onToggleRead,
  onToggleFavorite,
  onSelectTag,
}: BookDetailModalProps) {
  const [showBreakdown, setShowBreakdown] = useState(false)
  const [isClosing, setIsClosing] = useState(false)
  const [swipeDrag, setSwipeDrag] = useState<SwipeDragState | null>(null)
  const [animState, setAnimState] = useState<{
    nonce: number
    effect: ActivePageEffect
  }>({ nonce: -1, effect: null })

  const previousFocusRef = useRef<HTMLElement | null>(null)
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const closeButtonRef = useRef<HTMLButtonElement | null>(null)
  const contentScrollRef = useRef<HTMLDivElement | null>(null)
  const closeTimerRef = useRef<number | null>(null)
  const effectTimerRef = useRef<number | null>(null)
  const swipeRef = useRef<{
    startX: number
    startY: number
    startTime: number
    axis: 'undecided' | 'horizontal' | 'vertical'
    lastDx: number
  } | null>(null)

  const isOpen = story !== null

  // Synchronously initialize animation state before first paint to avoid any 1-frame flash
  if (story && animState.nonce !== transitionNonce) {
    const nextEffect: ActivePageEffect = prefersReducedMotion()
      ? null
      : transition === 'next'
        ? 'paper-next'
        : transition === 'prev'
          ? 'paper-prev'
          : 'cover-open'
    setAnimState({ nonce: transitionNonce, effect: nextEffect })
    if (isClosing) setIsClosing(false)
  } else if (
    !story &&
    (animState.nonce !== -1 || animState.effect !== null || isClosing || swipeDrag !== null)
  ) {
    setAnimState({ nonce: -1, effect: null })
    if (isClosing) setIsClosing(false)
    if (swipeDrag !== null) setSwipeDrag(null)
  }

  const activeEffect = animState.effect

  const clearTimers = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
    if (effectTimerRef.current !== null) {
      window.clearTimeout(effectTimerRef.current)
      effectTimerRef.current = null
    }
  }, [])

  const clearActiveEffect = useCallback(() => {
    setAnimState((prev) => (prev.effect === null ? prev : { ...prev, effect: null }))
  }, [])

  const requestClose = useCallback(() => {
    if (!isOpen || isClosing) return
    if (prefersReducedMotion()) {
      clearTimers()
      onClose()
      return
    }
    clearActiveEffect()
    swipeRef.current = null
    setSwipeDrag(null)
    setIsClosing(true)
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current)
    }
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null
      setIsClosing(false)
      onClose()
    }, 240)
  }, [clearActiveEffect, clearTimers, isClosing, isOpen, onClose])

  useEffect(() => {
    return () => clearTimers()
  }, [clearTimers])

  useEffect(() => {
    if (!story) {
      clearTimers()
      return
    }

    setShowBreakdown(false)
    if (contentScrollRef.current) {
      contentScrollRef.current.scrollTop = 0
    }
  }, [story, transitionNonce, clearTimers])

  useEffect(() => {
    if (!activeEffect) return
    if (effectTimerRef.current !== null) {
      window.clearTimeout(effectTimerRef.current)
    }
    const durationMs = activeEffect === 'cover-open' ? 680 : 580
    effectTimerRef.current = window.setTimeout(() => {
      effectTimerRef.current = null
      clearActiveEffect()
    }, durationMs)
    return () => {
      if (effectTimerRef.current !== null) {
        window.clearTimeout(effectTimerRef.current)
        effectTimerRef.current = null
      }
    }
  }, [activeEffect, transitionNonce, clearActiveEffect])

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
    const prevOverflow = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        requestClose()
      } else if (e.key === 'Tab') {
        const dialog = dialogRef.current
        if (!dialog) return
        const focusables = Array.from(
          dialog.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        ).filter((el) => el.getClientRects().length > 0)
        if (focusables.length === 0) {
          e.preventDefault()
          return
        }
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        const active = document.activeElement as HTMLElement | null
        if (e.shiftKey) {
          if (!active || !dialog.contains(active) || active === first) {
            e.preventDefault()
            last.focus()
          }
        } else if (!active || !dialog.contains(active) || active === last) {
          e.preventDefault()
          first.focus()
        }
      } else if (e.key === 'ArrowLeft' && hasPrev && !isClosing) {
        onPrev?.()
      } else if (e.key === 'ArrowRight' && hasNext && !isClosing) {
        if (mode === 'random') {
          onRandomNext?.()
        } else {
          onNext?.()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.documentElement.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [story, mode, hasPrev, hasNext, isClosing, requestClose, onPrev, onNext, onRandomNext])

  if (!story) return null

  const catMeta = CATEGORY_META[story.category]
  const { main, sub } = splitBookTitle(story)
  const shortForum = story.forum === 'eve欧服' ? '欧服吧' : 'EVE 吧'
  const useAppLabel = shouldAttemptTiebaApp(openMode, deviceEnv)
  const primaryLinkProps = getTiebaAnchorProps(story.tid, openMode, deviceEnv)
  const hasSeries = Boolean(story.relatedPosts?.length || story.timeline?.length)
  const obiClass = getObiClass(displayRank, isMainRanking)
  const coverRankLabel =
    isMainRanking && displayRank !== undefined
      ? `No.${String(displayRank).padStart(2, '0')}`
      : `总 #${story.rank}`

  const showCoverLeaf = activeEffect === 'cover-open' || isClosing
  const showPaperLeaf = !isClosing && (activeEffect === 'paper-next' || activeEffect === 'paper-prev')
  const is3DStageActive = showCoverLeaf || showPaperLeaf || isClosing
  const canSwipePrev = hasPrev
  const canSwipeNext = hasNext && (mode === 'random' ? Boolean(onRandomNext) : Boolean(onNext))
  const canSwipeAny = canSwipePrev || canSwipeNext

  const resetSwipe = () => {
    swipeRef.current = null
    setSwipeDrag(null)
  }

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    if (isClosing || e.touches.length !== 1) return
    const touch = e.touches[0]
    swipeRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      startTime: performance.now(),
      axis: 'undecided',
      lastDx: 0,
    }
  }

  const handleTouchMove = (e: TouchEvent<HTMLDivElement>) => {
    const state = swipeRef.current
    if (!state || isClosing || e.touches.length !== 1) return
    const touch = e.touches[0]
    const dx = touch.clientX - state.startX
    const dy = touch.clientY - state.startY

    if (state.axis === 'undecided') {
      if (Math.hypot(dx, dy) < SWIPE_LOCK_PX) return
      if (Math.abs(dx) > Math.abs(dy) * 1.35) {
        state.axis = 'horizontal'
      } else {
        state.axis = 'vertical'
        return
      }
    }

    if (state.axis !== 'horizontal') return

    state.lastDx = dx
    const direction: 'prev' | 'next' = dx < 0 ? 'next' : 'prev'
    const available = direction === 'next' ? canSwipeNext : canSwipePrev
    const factor = available ? 0.36 : 0.12
    const maxOffset = available ? 64 : 18
    const offsetX = Math.max(-maxOffset, Math.min(maxOffset, dx * factor))
    const ready = available && Math.abs(dx) >= SWIPE_TRIGGER_PX

    setSwipeDrag({ offsetX, direction, ready, available })
  }

  const handleTouchEnd = () => {
    const state = swipeRef.current
    resetSwipe()
    if (!state || state.axis !== 'horizontal' || isClosing) return

    const dx = state.lastDx
    const absDx = Math.abs(dx)
    const elapsed = Math.max(1, performance.now() - state.startTime)
    const triggered =
      absDx >= SWIPE_TRIGGER_PX ||
      (absDx >= SWIPE_FLICK_MIN_PX && absDx / elapsed >= SWIPE_FLICK_VELOCITY)

    if (!triggered) return

    if (dx < 0 && canSwipeNext) {
      if (mode === 'random') {
        onRandomNext?.()
      } else {
        onNext?.()
      }
    } else if (dx > 0 && canSwipePrev) {
      onPrev?.()
    }
  }

  const pageDragStyle: CSSProperties | undefined = prefersReducedMotion()
    ? undefined
    : swipeDrag
      ? {
          transform: `translate3d(${Math.round(swipeDrag.offsetX * 0.5)}px, 0, 0)`,
          transition: 'none',
        }
      : {
          transition: 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
        }

  const stageStyle = {
    '--book-origin-x': `${origin?.x ?? 0}px`,
    '--book-origin-y': `${origin?.y ?? 18}px`,
  } as CSSProperties

  const handleBackdropClick = (e: MouseEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return
    requestClose()
  }

  return (
    <div
      ref={dialogRef}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`故事详情：${story.displayTitle}`}
    >
      {/* Isolated Backdrop Layer (keeps 3D stage free from ancestor opacity/backdrop-filter flattening) */}
      <div
        aria-hidden="true"
        onClick={handleBackdropClick}
        className={`absolute inset-0 bg-black/50 sm:backdrop-blur-[2px] ${
          isClosing ? 'book-modal-backdrop-close' : 'book-modal-backdrop-open'
        }`}
      />

      {/* 3D Book Perspective Stage (fixed consistent page height across all books; 3D layer only while animating/dragging to keep text crisp on mobile) */}
      <div
        className={`book-modal-stage relative h-[min(620px,84dvh)] sm:h-[min(640px,86dvh)] w-full max-w-2xl ${
          is3DStageActive ? 'book-modal-stage-3d' : ''
        } ${isClosing ? 'book-modal-stage-close' : 'book-modal-stage-open'}`}
        style={stageStyle}
      >
        {/* Opened Book Page Shell */}
        <div
          className="book-modal-page touch-pan-y relative flex h-full w-full overflow-hidden rounded-l-[4px] rounded-r-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
          style={pageDragStyle}
          onClick={(e) => e.stopPropagation()}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={resetSwipe}
        >
          {/* Edge Indicator Pill During Horizontal Touch Swipe */}
          {swipeDrag && Math.abs(swipeDrag.offsetX) >= 8 && (
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute top-1/2 z-30 -translate-y-1/2 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-md transition-colors ${
                swipeDrag.direction === 'prev' ? 'left-3' : 'right-3'
              } ${
                swipeDrag.ready
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 text-[var(--text-secondary)]'
              }`}
            >
              {swipeDrag.direction === 'prev' && <ChevronLeft className="h-3.5 w-3.5 shrink-0" />}
              <span>
                {swipeDrag.direction === 'prev'
                  ? swipeDrag.available
                    ? swipeDrag.ready
                      ? '松手翻上一本'
                      : '上一本'
                    : '已是第一本'
                  : swipeDrag.available
                    ? swipeDrag.ready
                      ? mode === 'random'
                        ? '松手换一本'
                        : '松手翻下一本'
                      : mode === 'random'
                        ? '再换一本'
                        : '下一本'
                    : mode === 'random'
                      ? randomNoNextLabel
                      : '已是最后一本'}
              </span>
              {swipeDrag.direction === 'next' && <ChevronRight className="h-3.5 w-3.5 shrink-0" />}
            </div>
          )}
          {/* Outgoing Page Under-Sheet While Returning Page Swings Back Down (Prev Flip) */}
          {activeEffect === 'paper-prev' && !isClosing && previousStory && (
            <div
              key={`under-${previousStory.tid}-${transitionNonce}`}
              aria-hidden="true"
              className="book-paper-under pointer-events-none absolute inset-0 z-20 overflow-hidden"
            >
              <BookPageSnapshot story={previousStory} displayRank={previousDisplayRank} mode={mode} />
              <div className="book-page-turn-shadow-prev pointer-events-none absolute inset-0 z-10" />
            </div>
          )}

          {/* Left Hardcover Binding Spine Edge */}
          <div aria-hidden="true" className={`w-[5px] sm:w-[6px] shrink-0 ${catMeta.spineClass}`} />

          {/* Main Book Page Column */}
          <div className="relative flex h-full min-w-0 flex-1 flex-col">
            {/* Soft Inner Spine Gutter Shadow */}
            <div
              aria-hidden="true"
              className="book-page-gutter pointer-events-none absolute inset-y-0 left-0 z-10 w-3.5 sm:w-5"
            />

            {/* Dynamic Shadow Sweeping Off the Page as Cover or Forward Page Turns */}
            {(activeEffect === 'cover-open' || activeEffect === 'paper-next') && !isClosing && (
              <div
                key={`shadow-${activeEffect}-${story.tid}-${transitionNonce}`}
                aria-hidden="true"
                className={`${
                  activeEffect === 'cover-open'
                    ? 'book-page-reveal-shadow'
                    : 'book-page-turn-shadow-next'
                } pointer-events-none absolute inset-0 z-20`}
              />
            )}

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
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={requestClose}
                  className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
                  aria-label="关闭弹窗"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Book Page Content */}
            <div
              ref={contentScrollRef}
              key={`page-${story.tid}-${transitionNonce}`}
              className="book-content-enter min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5 space-y-4"
            >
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
                {isFavorite && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-rose-300 bg-rose-50 px-2 py-0.5 font-medium text-rose-700 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-300">
                    <Star className="h-3 w-3 fill-current" />
                    已收藏
                  </span>
                )}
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
                  <span>原帖作者：{story.author}</span>
                </div>
                {story.displayTitle !== story.title && (
                  <p className="mt-1.5 text-xs text-[var(--text-muted)] break-words">
                    原帖标题：{story.title}
                  </p>
                )}
              </div>

              {/* Full Summary */}
              <div className="space-y-1.5">
                <p className="text-sm sm:text-[15px] leading-relaxed text-[var(--text-secondary)] break-words">
                  {story.summary}
                </p>
                <p className="text-[11px] text-[var(--text-muted)] opacity-80">
                  * 本页剧情梗概由 AI 撰写整理，完整细节与楼层讨论请前往原帖阅读。
                </p>
              </div>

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
                        clearTimers()
                        setIsClosing(false)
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
                      {story.relatedPosts.map((rel) => {
                        const relLinkProps = getTiebaAnchorProps(rel.tid, openMode, deviceEnv)
                        return (
                          <a
                            key={rel.tid}
                            href={relLinkProps.href}
                            target={relLinkProps.target}
                            rel={relLinkProps.rel}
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
                        )
                      })}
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
                    title="点击展开原帖综合热度构成"
                  >
                    <Flame className="h-3.5 w-3.5 shrink-0" />
                    <span>原帖热度 {story.heatScore.toLocaleString('zh-CN')}</span>
                    {showBreakdown ? (
                      <ChevronUp className="h-3 w-3 shrink-0" />
                    ) : (
                      <ChevronDown className="h-3 w-3 shrink-0" />
                    )}
                  </button>
                  <span className="tabular-nums inline-flex items-center gap-1" title="原帖回复数">
                    <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                    原帖回复 {formatCompactNumber(story.metrics.reply_num)}
                  </span>
                  <span className="tabular-nums inline-flex items-center gap-1" title="原帖点赞数">
                    <ThumbsUp className="h-3.5 w-3.5 shrink-0" />
                    原帖点赞 {formatCompactNumber(story.metrics.agree)}
                  </span>
                  <span className="tabular-nums inline-flex items-center gap-1" title="原帖收藏数">
                    <Bookmark className="h-3.5 w-3.5 shrink-0" />
                    原帖收藏 {formatCompactNumber(story.metrics.collect_num)}
                  </span>
                  <span className="tabular-nums inline-flex items-center gap-1" title="原帖浏览量">
                    <Eye className="h-3.5 w-3.5 shrink-0" />
                    原帖浏览 {formatCompactNumber(story.metrics.view_num)}
                  </span>
                </div>

                {showBreakdown && (
                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[var(--text-secondary)]">
                      <span className="font-semibold">原帖综合热度拆解（tieba-heat-v1）</span>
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
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={onPrev}
                      disabled={!hasPrev || isClosing}
                      className="inline-flex items-center gap-0.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                      title="上一本（←）"
                    >
                      <ChevronLeft className="h-3.5 w-3.5 shrink-0" />
                      <span className="hidden sm:inline">上一本</span>
                    </button>
                    <button
                      type="button"
                      onClick={onRandomNext}
                      disabled={!hasNext || isClosing}
                      title={hasNext ? '再换一本（→）' : randomNoNextLabel}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Dices className="h-3.5 w-3.5 shrink-0" />
                      <span>再换一本</span>
                    </button>
                    {!hasNext && (
                      <span className="text-[11px] text-[var(--text-muted)] whitespace-nowrap">
                        {randomNoNextLabel}
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5">
                    <button
                      type="button"
                      onClick={onPrev}
                      disabled={!hasPrev || isClosing}
                      className="inline-flex items-center gap-0.5 rounded-md px-2 py-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                      title="上一本（←）"
                    >
                      <ChevronLeft className="h-3.5 w-3.5 shrink-0" />
                      <span className="hidden sm:inline">上一本</span>
                    </button>
                    <button
                      type="button"
                      onClick={onNext}
                      disabled={!hasNext || isClosing}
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
                  onClick={() => onToggleFavorite(story.tid)}
                  aria-pressed={isFavorite}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    isFavorite
                      ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-300'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-rose-300 hover:text-rose-600 dark:hover:text-rose-300'
                  }`}
                >
                  <Star className={`h-3.5 w-3.5 shrink-0 ${isFavorite ? 'fill-current' : ''}`} />
                  <span>{isFavorite ? '已收藏' : '收藏'}</span>
                </button>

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

                <button
                  type="button"
                  onClick={onToggleSound}
                  aria-label="翻页音效"
                  aria-pressed={soundOn}
                  title={soundOn ? '关闭切书音效' : '开启切书音效'}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    soundOn
                      ? 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-muted)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {soundOn ? (
                    <Volume2 className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span className="hidden sm:inline">{soundOn ? '音效' : '静音'}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {canSwipeAny && (
                  <span className="sm:hidden text-[11px] text-[var(--text-muted)] opacity-80 whitespace-nowrap mr-0.5">
                    左右滑动切书
                  </span>
                )}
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
                  href={primaryLinkProps.href}
                  target={primaryLinkProps.target}
                  rel={primaryLinkProps.rel}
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
                      <span>去贴吧读原文</span>
                    </>
                  )}
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* 3D Swinging Hardcover Front Cover Leaf (Open / Random / Close) */}
        {showCoverLeaf && (
          <div
            key={`cover-${story.tid}-${transitionNonce}-${isClosing ? 'close' : 'open'}`}
            aria-hidden="true"
            onAnimationEnd={(e) => {
              if (e.target === e.currentTarget && !isClosing) {
                clearActiveEffect()
              }
            }}
            className={`book-cover-leaf pointer-events-none absolute inset-0 z-30 ${
              isClosing ? 'book-cover-leaf-close' : 'book-cover-leaf-open'
            }`}
          >
            {/* Front Face: Matching Hardcover Cloth Cover */}
            <div
              className={`book-leaf-face book-leaf-front absolute inset-0 flex flex-col overflow-hidden rounded-l-[4px] rounded-r-2xl border shadow-2xl ${catMeta.coverClass} ${catMeta.foilTextClass}`}
            >
              <span
                className={`pointer-events-none absolute inset-y-0 left-0 w-4 sm:w-5 ${catMeta.bookSpineClass}`}
              />
              <span className="book-cloth-sheen pointer-events-none absolute inset-0" />
              <span
                className={`pointer-events-none absolute top-3 right-3 bottom-3 left-7 sm:top-4 sm:right-4 sm:bottom-4 sm:left-9 rounded-[2px] border ${catMeta.frameClass}`}
              />

              {/* Cover Top Imprint */}
              <div className="relative z-10 flex items-center justify-between gap-2 pl-9 pr-5 pt-5 sm:pl-12 sm:pr-8 sm:pt-7 text-xs tracking-wider opacity-85">
                <span className="font-medium">{catMeta.label}</span>
                <span className="inline-flex items-center gap-1.5">
                  {story.format === 'series' && (
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <Layers className="h-3 w-3 shrink-0" />
                      <span>合辑</span>
                    </span>
                  )}
                  {story.format === 'series' && <span className="opacity-45">·</span>}
                  <span>{shortForum}</span>
                </span>
              </div>

              {/* Cover Center Title */}
              <div className="relative z-10 flex flex-1 flex-col justify-center pl-9 pr-6 sm:pl-12 sm:pr-10 py-4">
                <div
                  className={`font-book text-xl sm:text-3xl font-bold leading-snug tracking-wide ${catMeta.titleTextClass} line-clamp-3 break-words`}
                >
                  {main}
                </div>
                {sub && (
                  <>
                    <span className={`mt-3.5 block h-[1.5px] w-10 rounded-full ${catMeta.ruleClass}`} />
                    <p
                      className={`mt-3 text-xs sm:text-sm leading-relaxed ${catMeta.subTextClass} opacity-90 line-clamp-2 break-words`}
                    >
                      {sub}
                    </p>
                  </>
                )}
              </div>

              {/* Cover Obi Band */}
              <div
                className={`book-obi relative z-10 mb-4 sm:mb-6 flex items-center justify-between gap-2 pl-9 pr-5 py-2.5 sm:pl-12 sm:pr-8 sm:py-3 ${obiClass}`}
              >
                <span className="tabular-nums font-mono text-xs sm:text-sm font-extrabold tracking-tight">
                  {coverRankLabel}
                </span>
                <span className="tabular-nums inline-flex items-center gap-1 text-xs sm:text-sm font-bold">
                  <Flame className="h-3.5 w-3.5 shrink-0 opacity-85" />
                  <span>{formatCompactNumber(story.heatScore)}</span>
                </span>
              </div>

              {/* Full-Height Spine Lighting & French Groove Crease */}
              <span className="book-spine-overlay pointer-events-none absolute inset-y-0 left-0 z-20 w-4 sm:w-5" />
              <span className="book-hinge-crease pointer-events-none absolute inset-y-0 left-4 sm:left-5 z-20 w-1.5" />
            </div>

            {/* Back Face: Archival Cream / Deep-Space Endpaper (环衬) */}
            <div
              className={`book-leaf-face book-leaf-back ${
                isClosing ? 'book-leaf-back-close' : 'book-leaf-back-open'
              } absolute inset-0 flex flex-col items-center justify-center rounded-l-2xl rounded-r-[4px] border border-[var(--border-subtle)] p-6`}
            >
              <div className="flex h-full w-full flex-col items-center justify-center rounded-lg border border-black/8 dark:border-white/8 px-6 text-center">
                <span className="font-mono text-[10px] tracking-[0.28em] uppercase text-[var(--text-muted)] opacity-70">
                  NEW EDEN ARCHIVES
                </span>
                <span className="mt-2 h-px w-10 bg-[var(--border-strong)] opacity-60" />
                <span className="font-book mt-2 text-xs text-[var(--text-muted)] opacity-75">
                  {SITE_NAME} · 馆藏扉页
                </span>
              </div>
            </div>
          </div>
        )}

        {/* 3D Two-Sided Inner Paper Page Turn Leaf (Prev / Next Story) */}
        {showPaperLeaf && (
          <div
            key={`paper-${story.tid}-${transitionNonce}`}
            aria-hidden="true"
            onAnimationEnd={(e) => {
              if (e.target === e.currentTarget) {
                clearActiveEffect()
              }
            }}
            className={`book-paper-leaf pointer-events-none absolute inset-0 z-30 ${
              activeEffect === 'paper-next' ? 'book-paper-leaf-next' : 'book-paper-leaf-prev'
            }`}
          >
            {/* Front Printed Face of the Turning Page */}
            <div className="book-leaf-face book-leaf-front book-paper-front absolute inset-0 overflow-hidden rounded-l-[4px] rounded-r-2xl border border-[var(--border-subtle)]">
              <BookPageSnapshot
                story={activeEffect === 'paper-next' ? (previousStory ?? story) : story}
                displayRank={
                  activeEffect === 'paper-next' ? (previousDisplayRank ?? displayRank) : displayRank
                }
                mode={mode}
              />
              <span
                className={`book-paper-curl-shade pointer-events-none absolute inset-0 z-20 ${
                  activeEffect === 'paper-next' ? 'book-paper-curl-next' : 'book-paper-curl-prev'
                }`}
              />
            </div>

            {/* Reverse Side of the Turning Paper Sheet (visible past 90deg) */}
            <div
              className={`book-leaf-face book-paper-reverse ${
                activeEffect === 'paper-next'
                  ? 'book-paper-reverse-next'
                  : 'book-paper-reverse-prev'
              } absolute inset-0 overflow-hidden rounded-l-2xl rounded-r-[4px]`}
            >
              <BookPageSnapshot
                story={activeEffect === 'paper-next' ? story : (previousStory ?? story)}
                displayRank={
                  activeEffect === 'paper-next' ? displayRank : (previousDisplayRank ?? displayRank)
                }
                mode={mode}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
