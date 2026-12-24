import { soundEnabled, playPageTurn, saveSound } from './utils/pageSound'
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import {
  ArrowUp,
  Dices,
  Info,
  LayoutGrid,
  Link2,
  List,
  Monitor,
  Moon,
  PlayCircle,
  Search,
  Smartphone,
  Star,
  Sun,
  X,
} from 'lucide-react'
import {
  BookDetailModal,
  type BookModalTransition,
  type BookOpenOrigin,
} from './components/BookDetailModal'
import { BookshelfGrid } from './components/BookshelfGrid'
import { CompactRow } from './components/CompactRow'
import { FriendLinksDialog } from './components/FriendLinksDialog'
import { SiteFooter } from './components/SiteFooter'
import { WelcomeNoticeModal, type NoticeMode } from './components/WelcomeNoticeModal'
import {
  BILIBILI_INTRO_URL,
  BRAND_NAME,
  NOTICE_VERSION,
  SITE_NAME,
  STORAGE_KEY,
} from './config/siteCompliance'
import { CATEGORY_META, SORT_OPTIONS, type SortKey } from './constants'
import type { ForumKey, RankingPayload, StoryCategory, StoryItem } from './types'
import {
  detectDeviceEnv,
  getTiebaWebUrl,
  shouldAttemptTiebaApp,
  watchTiebaAppLaunch,
  type LinkOpenMode,
} from './utils/tiebaLink'

type ViewMode = 'shelf' | 'list'
type ThemeMode = 'light' | 'dark'
type ActiveModal = {
  story: StoryItem
  previousStory?: StoryItem
  previousDisplayRank?: number
  browseIndex?: number
  mode: 'browse' | 'random'
  origin?: BookOpenOrigin
  transition: BookModalTransition
  nonce: number
} | null

type ToastState = {
  message: string
  fallbackTid?: number
} | null

const LS_THEME = 'eve-tieba-theme'
const LS_VIEW = 'eve-tieba-view'
const LS_OPEN_MODE = 'eve-tieba-open-mode'
const LS_READ_TIDS = 'eve-tieba-read-tids'
const LS_FAVORITE_TIDS = 'eve-tieba-favorite-tids'
const LAYOUT_DOCK_GAP = 8

function readLocalStorage<T>(
  key: string,
  fallback: T,
  parse: (value: unknown) => T | null,
): T {
  try {
    const raw = window.localStorage.getItem(key)
    if (raw === null) return fallback
    const parsed = parse(JSON.parse(raw))
    return parsed !== null ? parsed : fallback
  } catch {
    return fallback
  }
}

function parseTheme(value: unknown): ThemeMode | null {
  return value === 'light' || value === 'dark' ? value : null
}

function parseViewMode(value: unknown): ViewMode | null {
  if (value === 'shelf' || value === 'card') return 'shelf'
  if (value === 'list' || value === 'compact') return 'list'
  return null
}

function parseOpenMode(value: unknown): LinkOpenMode | null {
  return value === 'app' || value === 'web' ? value : null
}

function parseReadTids(value: unknown): number[] | null {
  if (!Array.isArray(value)) return null
  const seen = new Set<number>()
  for (const item of value) {
    if (typeof item === 'number' && Number.isSafeInteger(item) && item > 0) {
      seen.add(item)
    }
  }
  return [...seen]
}

function hasAcceptedNotice(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === NOTICE_VERSION
  } catch {
    return false
  }
}

function compareByHeat(a: StoryItem, b: StoryItem): number {
  if (b.heatScore !== a.heatScore) return b.heatScore - a.heatScore
  if (b.metrics.reply_num !== a.metrics.reply_num) return b.metrics.reply_num - a.metrics.reply_num
  if (b.metrics.agree !== a.metrics.agree) return b.metrics.agree - a.metrics.agree
  return a.tid - b.tid
}

export default function App() {
  const [payload, setPayload] = useState<RankingPayload | null>(null)
  const [error, setError] = useState<string>('')

  const [theme, setTheme] = useState<ThemeMode>(() =>
    readLocalStorage<ThemeMode>(LS_THEME, 'light', parseTheme),
  )
  const [viewMode, setViewMode] = useState<ViewMode>(() =>
    readLocalStorage<ViewMode>(LS_VIEW, 'shelf', parseViewMode),
  )
  const [openMode, setOpenMode] = useState<LinkOpenMode>(() =>
    readLocalStorage<LinkOpenMode>(LS_OPEN_MODE, 'web', parseOpenMode),
  )
  const [readTids, setReadTids] = useState<number[]>(() =>
    readLocalStorage<number[]>(LS_READ_TIDS, [], parseReadTids),
  )
  const [favoriteTids, setFavoriteTids] = useState<number[]>(() =>
    readLocalStorage<number[]>(LS_FAVORITE_TIDS, [], parseReadTids),
  )

  const [forumFilter, setForumFilter] = useState<'all' | ForumKey>('all')
  const [categoryFilter, setCategoryFilter] = useState<'all' | StoryCategory>('all')
  const [sortBy, setSortBy] = useState<SortKey>('heat')
  const [onlyUnread, setOnlyUnread] = useState(false)
  const [onlyFavorites, setOnlyFavorites] = useState(false)
  const [query, setQuery] = useState('')
  const [showGuide, setShowGuide] = useState(false)
  const [activeModal, setActiveModal] = useState<ActiveModal>(null)
  const [toast, setToast] = useState<ToastState>(null)
  const [dockedLayoutTop, setDockedLayoutTop] = useState<number | null>(null)
  const [showBackToTop, setShowBackToTop] = useState(false)
  const [noticeMode, setNoticeMode] = useState<NoticeMode | null>(() =>
    hasAcceptedNotice() ? null : 'gate',
  )
  const [randomHistory, setRandomHistory] = useState<{ items: StoryItem[]; index: number }>({
    items: [],
    index: -1,
  })

  const headerRef = useRef<HTMLElement>(null)
  const mainRef = useRef<HTMLElement>(null)
  const filterRef = useRef<HTMLElement>(null)
  const searchInputRef = useRef<HTMLInputElement | null>(null)
  const toastTimerRef = useRef<number | null>(null)
  const modalNonceRef = useRef(0)
  const friendLinksDialogRef = useRef<HTMLDialogElement>(null)
  const deviceEnv = useMemo(() => detectDeviceEnv(), [])
  const readSet = useMemo(() => new Set(readTids), [readTids])
  const favoriteSet = useMemo(() => new Set(favoriteTids), [favoriteTids])

  useEffect(() => {
    const header = headerRef.current
    const main = mainRef.current
    const filters = filterRef.current
    if (!header || !main || !filters) return

    let currentTop: number | null = null
    let currentBackToTop = false
    const updateDock = () => {
      const top = header.getBoundingClientRect().bottom + LAYOUT_DOCK_GAP
      const nextTop = filters.getBoundingClientRect().bottom <= top ? top : null
      if (nextTop !== currentTop) {
        currentTop = nextTop
        setDockedLayoutTop(nextTop)
      }
      const nextBackToTop = window.scrollY > 360
      if (nextBackToTop !== currentBackToTop) {
        currentBackToTop = nextBackToTop
        setShowBackToTop(nextBackToTop)
      }
    }

    updateDock()
    const observer = new ResizeObserver(updateDock)
    observer.observe(header)
    observer.observe(main)
    observer.observe(filters)
    window.addEventListener('scroll', updateDock, { passive: true })
    window.addEventListener('resize', updateDock)
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', updateDock)
      window.removeEventListener('resize', updateDock)
    }
  }, [])

  const handleCloseNotice = useCallback(() => {
    setNoticeMode(null)
  }, [])

  const handleAcceptNotice = useCallback(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, NOTICE_VERSION)
    } catch {
      // ignore storage errors
    }
    setNoticeMode(null)
  }, [])

  const handleBackToTop = useCallback(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' })
  }, [])

  const showToast = useCallback((msg: string, options?: { fallbackTid?: number; durationMs?: number }) => {
    setToast({ message: msg, fallbackTid: options?.fallbackTid })
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current)
    }
    const duration = options?.durationMs ?? (options?.fallbackTid ? 6500 : 2600)
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null)
    }, duration)
  }, [])

  // Fetch ranking data
  useEffect(() => {
    let active = true
    fetch('./data/ranking.json')
      .then((res) => {
        if (!res.ok) throw new Error(`加载榜单数据失败（HTTP ${res.status}）`)
        return res.json() as Promise<RankingPayload>
      })
      .then((data) => {
        if (active) setPayload(data)
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : '加载榜单数据失败')
        }
      })
    return () => {
      active = false
    }
  }, [])

  // Sync preferences to document root & localStorage
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    try {
      window.localStorage.setItem(LS_THEME, JSON.stringify(theme))
    } catch {
      // ignore storage errors
    }
  }, [theme])

  useEffect(() => {
    try {
      window.localStorage.setItem(LS_VIEW, JSON.stringify(viewMode))
    } catch {
      // ignore
    }
  }, [viewMode])

  useEffect(() => {
    try {
      window.localStorage.setItem(LS_OPEN_MODE, JSON.stringify(openMode))
    } catch {
      // ignore
    }
  }, [openMode])

  useEffect(() => {
    try {
      window.localStorage.setItem(LS_READ_TIDS, JSON.stringify(readTids))
    } catch {
      // ignore
    }
  }, [readTids])

  useEffect(() => {
    try {
      window.localStorage.setItem(LS_FAVORITE_TIDS, JSON.stringify(favoriteTids))
    } catch {
      // ignore
    }
  }, [favoriteTids])

  // Keyboard shortcut '/' to focus search (paused when any modal/dialog is open)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeModal !== null || noticeMode !== null) return
      if (friendLinksDialogRef.current?.open) return
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      e.preventDefault()
      searchInputRef.current?.focus()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeModal, noticeMode])

  const handleMarkRead = useCallback((storyTid: number) => {
    setReadTids((prev) => (prev.includes(storyTid) ? prev : [...prev, storyTid]))
  }, [])

  const handleOpenTieba = useCallback(
    (tid: number, event?: MouseEvent<HTMLAnchorElement>, storyTid?: number) => {
      handleMarkRead(storyTid ?? tid)

      // 组合键或非左键点击，直接交给浏览器原生 <a> 行为
      if (
        event &&
        (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0)
      ) {
        return
      }

      // 移动端原生 <a href="intent://..."> 或 <a href="com.baidu.tieba://..."> 直接触发，
      // 严禁 preventDefault() 与强制超时跳转，以免被 Chrome 拦截或把用户送进贴吧 H5 下载页
      if (shouldAttemptTiebaApp(openMode, deviceEnv)) {
        watchTiebaAppLaunch({
          onStatus: (msg) => showToast(msg),
          onStillHere: () => {
            showToast('未自动打开贴吧 App？', { fallbackTid: tid, durationMs: 7000 })
          },
        })
        return
      }

      if (deviceEnv.isMobile && deviceEnv.isInAppBrowser && openMode === 'app') {
        showToast('内置浏览器不支持直唤贴吧 App，若提示下载可复制链接', {
          fallbackTid: tid,
          durationMs: 5500,
        })
      }
    },
    [deviceEnv, handleMarkRead, openMode, showToast],
  )

  const handleCopyUrl = useCallback(
    async (tid: number) => {
      const url = getTiebaWebUrl(tid)
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(url)
        } else {
          const ta = document.createElement('textarea')
          ta.value = url
          ta.style.position = 'fixed'
          ta.style.opacity = '0'
          document.body.appendChild(ta)
          ta.select()
          document.execCommand('copy')
          document.body.removeChild(ta)
        }
        showToast(`已复制原帖链接：${url}`)
      } catch {
        showToast(`原帖地址：${url}`)
      }
    },
    [showToast],
  )

  const handleToggleRead = useCallback((tid: number) => {
    setReadTids((prev) =>
      prev.includes(tid) ? prev.filter((id) => id !== tid) : [...prev, tid],
    )
  }, [])

  const handleToggleFavorite = useCallback(
    (tid: number) => {
      const removing = favoriteSet.has(tid)
      setFavoriteTids((prev) =>
        prev.includes(tid) ? prev.filter((id) => id !== tid) : [...prev, tid],
      )
      showToast(removing ? '已取消收藏' : '已收藏到「我的收藏」')
    },
    [favoriteSet, showToast],
  )

  const handleSelectTag = useCallback((tag: string) => {
    setQuery(tag)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const handleCloseModal = useCallback(() => {
    setActiveModal(null)
  }, [])

  const handleDockedCategoryChange = useCallback((nextCategory: 'all' | StoryCategory) => {
    setCategoryFilter(nextCategory)
    const header = headerRef.current
    const filters = filterRef.current
    if (!header || !filters) return
    const threshold =
      window.scrollY +
      filters.getBoundingClientRect().bottom -
      (header.getBoundingClientRect().bottom + LAYOUT_DOCK_GAP)
    const targetY = Math.max(0, Math.ceil(threshold) + 2)
    if (window.scrollY > targetY + 40) {
      window.scrollTo({ top: targetY, behavior: 'smooth' })
    }
  }, [])

  const handleDockedForumChange = useCallback((nextForum: 'all' | ForumKey) => {
    setForumFilter(nextForum)
    const header = headerRef.current
    const filters = filterRef.current
    if (!header || !filters) return
    const threshold =
      window.scrollY +
      filters.getBoundingClientRect().bottom -
      (header.getBoundingClientRect().bottom + LAYOUT_DOCK_GAP)
    const targetY = Math.max(0, Math.ceil(threshold) + 2)
    if (window.scrollY > targetY + 40) {
      window.scrollTo({ top: targetY, behavior: 'smooth' })
    }
  }, [])

  const filteredStories = useMemo(() => {
    if (!payload) return []
    const q = query.trim().toLowerCase()
    const aliasQuery = q.replace(/\bpla\s*军团/g, '蜜蜂中文军团').replace(/\bpla\b/g, '蜜蜂中文团')

    const list = payload.stories.filter((s) => {
      if (forumFilter !== 'all' && s.forum !== forumFilter) return false
      if (categoryFilter !== 'all' && s.category !== categoryFilter) return false
      if (onlyUnread && readSet.has(s.tid)) return false
      if (onlyFavorites && !favoriteSet.has(s.tid)) return false
      if (q) {
        const haystack = [
          s.displayTitle,
          s.title,
          s.summary,
          s.quote ?? '',
          s.author,
          s.forumLabel,
          String(s.tid),
          ...s.tags,
          ...s.highlights,
        ]
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(q) && !haystack.includes(aliasQuery)) return false
      }
      return true
    })

    const sorted = [...list]
    sorted.sort((a, b) => {
      switch (sortBy) {
        case 'reply':
          return b.metrics.reply_num - a.metrics.reply_num || compareByHeat(a, b)
        case 'agree':
          return b.metrics.agree - a.metrics.agree || compareByHeat(a, b)
        case 'collect':
          return b.metrics.collect_num - a.metrics.collect_num || compareByHeat(a, b)
        case 'newest':
          return b.createDate.localeCompare(a.createDate) || b.tid - a.tid
        case 'oldest':
          return a.createDate.localeCompare(b.createDate) || a.tid - b.tid
        case 'heat':
        default:
          return compareByHeat(a, b)
      }
    })
    return sorted
  }, [payload, forumFilter, categoryFilter, onlyUnread, onlyFavorites, readSet, favoriteSet, query, sortBy])

  const readStoryCount = useMemo(() => {
    if (!payload) return 0
    return payload.stories.reduce((acc, story) => acc + (readSet.has(story.tid) ? 1 : 0), 0)
  }, [payload, readSet])

  const favoriteStoryCount = useMemo(() => {
    if (!payload) return 0
    return payload.stories.reduce((acc, story) => acc + (favoriteSet.has(story.tid) ? 1 : 0), 0)
  }, [payload, favoriteSet])

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: 0 }
    if (!payload) return counts
    for (const s of payload.stories) {
      if (forumFilter !== 'all' && s.forum !== forumFilter) continue
      counts.all += 1
      counts[s.category] = (counts[s.category] || 0) + 1
    }
    return counts
  }, [payload, forumFilter])

  const [soundOn, setSoundOn] = useState(soundEnabled)

  const randomPool = filteredStories

  const canRandomNext = useMemo(() => {
    if (randomPool.length === 0) return false
    const currentTid = activeModal?.story.tid
    if (currentTid === undefined) return true
    return randomPool.some((s) => s.tid !== currentTid)
  }, [randomPool, activeModal])

  const activeModalIndex = useMemo(() => {
    if (!activeModal) return -1
    return filteredStories.findIndex((s) => s.tid === activeModal.story.tid)
  }, [activeModal, filteredStories])

  const pickRandomStory = useCallback(() => {
    if (randomPool.length === 0) {
      showToast('当前筛选没有可选故事')
      return
    }
    const currentTid = activeModal?.story.tid
    const unreadPool = randomPool.filter((s) => !readSet.has(s.tid) && s.tid !== currentTid)
    const candidates =
      unreadPool.length > 0 ? unreadPool : randomPool.filter((s) => s.tid !== currentTid)
    const targetPool = candidates.length > 0 ? candidates : randomPool
    const picked = targetPool[Math.floor(Math.random() * targetPool.length)]

    if (currentTid === picked.tid) {
      showToast('当前筛选仅有这一本')
      return
    }
    const isAlreadyOpen = activeModal !== null
    if (currentTid && soundOn) playPageTurn()
    if (activeModal?.mode === 'random') {
      setRandomHistory((prev) => {
        const base = prev.index >= 0 ? prev.items.slice(0, prev.index + 1) : []
        return { items: [...base, picked], index: base.length }
      })
    } else {
      setRandomHistory({ items: [picked], index: 0 })
    }

    modalNonceRef.current += 1
    setActiveModal({
      story: picked,
      previousStory: isAlreadyOpen ? activeModal.story : undefined,
      previousDisplayRank:
        isAlreadyOpen && activeModalIndex >= 0 ? activeModalIndex + 1 : undefined,
      mode: 'random',
      transition: isAlreadyOpen ? 'next' : 'random',
      nonce: modalNonceRef.current,
    })
  }, [randomPool, readSet, activeModal, activeModalIndex, soundOn, showToast])

  const canRandomPrev =
    activeModal?.mode === 'random' && randomHistory.index > 0 && randomHistory.items.length > 0

  const handleRandomPrev = useCallback(() => {
    if (!activeModal || activeModal.mode !== 'random' || randomHistory.index <= 0) return
    const targetIndex = randomHistory.index - 1
    const target = randomHistory.items[targetIndex]
    if (!target) return
    if (soundOn) playPageTurn()
    setRandomHistory((prev) => ({ ...prev, index: targetIndex }))
    modalNonceRef.current += 1
    setActiveModal({
      story: target,
      previousStory: activeModal.story,
      previousDisplayRank: activeModalIndex >= 0 ? activeModalIndex + 1 : undefined,
      mode: 'random',
      transition: 'prev',
      nonce: modalNonceRef.current,
    })
  }, [activeModal, activeModalIndex, randomHistory, soundOn])

  const handleSelectStory = useCallback(
    (story: StoryItem, origin?: BookOpenOrigin) => {
      const idx = filteredStories.findIndex((s) => s.tid === story.tid)
      modalNonceRef.current += 1
      setActiveModal({
        story,
        browseIndex: idx >= 0 ? idx : undefined,
        mode: 'browse',
        origin,
        transition: 'open',
        nonce: modalNonceRef.current,
      })
    },
    [filteredStories],
  )

  const browsePrevIndex = useMemo(() => {
    if (!activeModal || activeModal.mode !== 'browse' || filteredStories.length === 0) return -1
    if (activeModalIndex >= 0) return activeModalIndex > 0 ? activeModalIndex - 1 : -1
    const anchor = activeModal.browseIndex
    if (anchor === undefined || anchor <= 0) return -1
    return Math.min(anchor - 1, filteredStories.length - 1)
  }, [activeModal, activeModalIndex, filteredStories])

  const browseNextIndex = useMemo(() => {
    if (!activeModal || activeModal.mode !== 'browse' || filteredStories.length === 0) return -1
    if (activeModalIndex >= 0) {
      return activeModalIndex < filteredStories.length - 1 ? activeModalIndex + 1 : -1
    }
    const anchor = activeModal.browseIndex
    if (anchor === undefined || anchor < 0 || anchor >= filteredStories.length) return -1
    return anchor
  }, [activeModal, activeModalIndex, filteredStories])

  const handleModalPrev = useCallback(() => {
    if (browsePrevIndex >= 0 && activeModal) {
      if (soundOn) playPageTurn()
      modalNonceRef.current += 1
      setActiveModal({
        story: filteredStories[browsePrevIndex],
        previousStory: activeModal.story,
        previousDisplayRank: activeModalIndex >= 0 ? activeModalIndex + 1 : undefined,
        browseIndex: browsePrevIndex,
        mode: 'browse',
        transition: 'prev',
        nonce: modalNonceRef.current,
      })
    }
  }, [activeModal, activeModalIndex, browsePrevIndex, filteredStories, soundOn])

  const handleModalNext = useCallback(() => {
    if (browseNextIndex >= 0 && activeModal) {
      if (soundOn) playPageTurn()
      modalNonceRef.current += 1
      setActiveModal({
        story: filteredStories[browseNextIndex],
        previousStory: activeModal.story,
        previousDisplayRank: activeModalIndex >= 0 ? activeModalIndex + 1 : undefined,
        browseIndex: browseNextIndex,
        mode: 'browse',
        transition: 'next',
        nonce: modalNonceRef.current,
      })
    }
  }, [activeModal, activeModalIndex, browseNextIndex, filteredStories, soundOn])

  const resetFilters = () => {
    setForumFilter('all')
    setCategoryFilter('all')
    setSortBy('heat')
    setOnlyUnread(false)
    setOnlyFavorites(false)
    setQuery('')
  }

  const hasActiveFilters =
    forumFilter !== 'all' ||
    categoryFilter !== 'all' ||
    onlyUnread ||
    onlyFavorites ||
    Boolean(query)
  const isMainRanking = sortBy === 'heat' && !hasActiveFilters

  const renderRankingControls = (compact = false) => (
    <>
      <label className="inline-flex shrink-0 items-center gap-1.5 text-xs text-[var(--text-muted)]">
        <span className="hidden sm:inline">排序</span>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortKey)}
          className={`h-[34px] rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-1.5 sm:px-2.5 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none cursor-pointer ${
            compact ? 'max-w-[84px] sm:max-w-none' : ''
          }`}
          aria-label="选择排序方式"
        >
          {SORT_OPTIONS.map((option) => (
            <option
              key={option.key}
              value={option.key}
              className="bg-[var(--bg-surface)] text-[var(--text-primary)]"
            >
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <div className="inline-flex shrink-0 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5">
        <button
          type="button"
          onClick={() => setViewMode('shelf')}
          className={`inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-md px-1.5 sm:px-2 text-xs font-medium transition-colors cursor-pointer ${
            viewMode === 'shelf'
              ? 'bg-[var(--accent-primary)] text-white'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
          aria-pressed={viewMode === 'shelf'}
          title="精装书架视图"
        >
          <LayoutGrid className="h-3.5 w-3.5 shrink-0" />
          <span className={compact ? 'hidden sm:inline' : undefined}>书架</span>
        </button>
        <button
          type="button"
          onClick={() => setViewMode('list')}
          className={`inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-md px-1.5 sm:px-2 text-xs font-medium transition-colors cursor-pointer ${
            viewMode === 'list'
              ? 'bg-[var(--accent-primary)] text-white'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
          aria-pressed={viewMode === 'list'}
          title="紧凑目录视图"
        >
          <List className="h-3.5 w-3.5 shrink-0" />
          <span className={compact ? 'hidden sm:inline' : undefined}>目录</span>
        </button>
      </div>
    </>
  )

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Sticky Masthead */}
      <header
        ref={headerRef}
        className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-page)]/92 backdrop-blur-md"
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:px-5">
          {/* Brand */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary)] text-white shadow-xs">
              <span aria-hidden="true" className="text-base sm:text-lg font-black leading-none">
                贴
              </span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1
                  className="min-w-0 truncate text-sm font-extrabold tracking-tight text-[var(--text-primary)] sm:text-lg"
                  title={SITE_NAME}
                >
                  <span>{BRAND_NAME}</span>
                  <span className="text-[11px] font-semibold text-[var(--text-muted)] sm:text-sm">
                    {' '}
                    · 贴吧故事集
                  </span>
                </h1>
              </div>
              <p className="text-[11px] sm:text-xs text-[var(--text-muted)] truncate">
                EVE 吧 · EVE 欧服吧经典名帖精选
                {payload && (
                  <span className="hidden sm:inline"> · {payload.stats.totalStories} 篇</span>
                )}
              </p>
            </div>
          </div>

          {/* Right Quick Actions */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={pickRandomStory}
              disabled={randomPool.length === 0}
              className="inline-flex h-8 sm:h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 sm:px-2.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:border-[var(--border-subtle)] disabled:hover:text-[var(--text-primary)]"
              title={
                randomPool.length === 0
                  ? '当前筛选没有可选故事'
                  : '不知道看哪篇？随机从书架抽一本'
              }
            >
              <Dices className="h-3.5 w-3.5 shrink-0" />
              <span>随机抽一本</span>
            </button>

            {!!payload?.site.friendLinks.length && (
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => friendLinksDialogRef.current?.showModal()}
                title="友情链接"
                className="flex h-8 sm:h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
              >
                <Link2 aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                <span className="sr-only sm:not-sr-only">友情链接</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              className="inline-flex size-8 sm:size-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              title={theme === 'light' ? '切换到深空暗色模式' : '切换到晨曦浅色阅读模式'}
              aria-label="切换明暗主题"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Sticky Anti-Necroposting Banner */}
        <aside
          aria-label="安静看帖提醒"
          className="border-t border-[var(--accent-primary)]/20 bg-[var(--accent-primary-soft)]/70 dark:bg-amber-500/12"
        >
          <div className="mx-auto flex max-w-7xl items-center justify-center gap-x-2 px-3 py-1.5 sm:px-5 text-[11px] sm:text-xs leading-snug text-[var(--text-primary)]">
            <strong className="shrink-0 font-bold text-[var(--accent-primary)]">
              安静看帖，请勿挖坟
            </strong>
            <span aria-hidden="true" className="shrink-0 text-[var(--accent-primary)]/50">
              ·
            </span>
            <span className="sm:hidden truncate text-[var(--text-secondary)]">
              早年名帖请勿回复顶帖，喜欢可收藏
            </span>
            <span className="hidden sm:inline text-[var(--text-secondary)]">
              书架收录了不少早年的名帖，请别回复顶帖，以免打乱吧内讨论；喜欢的故事可以收藏，想聊往事可以另开新帖。
            </span>
          </div>
        </aside>
      </header>

      <main ref={mainRef} className="mx-auto w-full max-w-7xl flex-1 px-3 sm:px-5 py-3.5 sm:py-5 space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs leading-relaxed text-[var(--text-secondary)]">
          <div className="min-w-0 space-y-0.5">
            <p>
              收录 EVE 吧与 EVE 欧服吧百余篇经典长帖，<strong>故事梗概由 AI 撰写并经人工校对整理</strong>，方便先挑书再前往百度贴吧阅读原文。
            </p>
            <p>
              回复、点赞、收藏和浏览量来自百度贴吧原帖快照（{payload?.snapshotDate ?? '加载中'}），综合热度由本站计算，「我的收藏」与已读记录仅保存在本机。
            </p>
          </div>
          {BILIBILI_INTRO_URL && (
            <a
              href={BILIBILI_INTRO_URL}
              target="_blank"
              rel="noopener noreferrer"
              title="前往 B 站观看本站介绍视频（1 分 43 秒）"
              className="inline-flex shrink-0 self-start sm:self-center items-center gap-1.5 rounded-full border border-pink-300/80 bg-pink-50/90 px-3 py-1 text-xs font-medium text-pink-700 hover:border-pink-400 hover:bg-pink-100/90 dark:border-pink-500/35 dark:bg-pink-500/12 dark:text-pink-300 dark:hover:border-pink-400/60 dark:hover:bg-pink-500/20 transition-colors whitespace-nowrap"
            >
              <PlayCircle aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
              <span>B 站介绍视频</span>
              <span className="tabular-nums text-[11px] opacity-75">1:43</span>
            </a>
          )}
        </div>
        <section
          ref={filterRef}
          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-3 sm:px-4 sm:py-3.5 space-y-2.5"
          style={{ boxShadow: 'var(--shadow-card)' }}
        >
          {/* Row 1: Forum Tabs + Search + Sort/View */}
          <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { key: 'all', label: `全部 (${payload?.stats.totalStories ?? 0})` },
                  { key: 'eve', label: `EVE 吧 (${payload?.stats.eveCount ?? 0})` },
                  { key: 'eve欧服', label: `EVE 欧服吧 (${payload?.stats.serenityCount ?? 0})` },
                ] as const
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setForumFilter(item.key)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    forumFilter === item.key
                      ? 'bg-[var(--text-primary)] text-[var(--bg-surface)]'
                      : 'bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center lg:justify-end">
              <div className="relative w-full sm:w-56 md:w-64">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="搜书名、势力、原帖作者…（/）"
                  className="h-8 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] pl-8 pr-7 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:bg-[var(--bg-surface)] focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    aria-label="清空搜索"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div
                role="group"
                aria-label="排序与书架视图"
                className={`flex items-center justify-between sm:justify-end gap-1.5 ${
                  dockedLayoutTop !== null ? 'invisible' : ''
                }`}
              >
                {renderRankingControls()}
              </div>
            </div>
          </div>

          {/* Row 2: Color-Coded Category Shelf Tabs + Unread & Guide */}
          <div className="flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-2.5 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  categoryFilter === 'all'
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                <span>全部题材</span>
                <span className="tabular-nums opacity-75">{categoryCounts.all ?? 0}</span>
              </button>
              {(Object.keys(CATEGORY_META) as StoryCategory[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    categoryFilter === cat
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 rounded-full shrink-0 ${CATEGORY_META[cat].dotClass}`}
                  />
                  <span>{CATEGORY_META[cat].label}</span>
                  <span className="tabular-nums opacity-70">{categoryCounts[cat] ?? 0}</span>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 shrink-0 text-xs text-[var(--text-muted)]">
              <button
                type="button"
                onClick={() => setOnlyFavorites((v) => !v)}
                aria-pressed={onlyFavorites}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  onlyFavorites
                    ? 'border-rose-400 bg-rose-50 text-rose-700 dark:border-rose-400/50 dark:bg-rose-500/15 dark:text-rose-300'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:border-rose-300 hover:text-rose-600 dark:hover:text-rose-300'
                }`}
                title="只看我收藏的故事"
              >
                <Star className={`h-3 w-3 shrink-0 ${onlyFavorites ? 'fill-current' : ''}`} />
                <span>我的收藏</span>
                <span className="tabular-nums opacity-80">{favoriteStoryCount}</span>
              </button>

              <label className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] cursor-pointer select-none whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={onlyUnread}
                  onChange={(e) => setOnlyUnread(e.target.checked)}
                  className="accent-[var(--accent-primary)] rounded cursor-pointer"
                />
                <span>只看未读</span>
                {payload && (
                  <span className="tabular-nums text-[11px] text-[var(--text-muted)]">
                    （已读 {readStoryCount}/{payload.stats.totalStories}）
                  </span>
                )}
              </label>

              {/* Standalone Link-Jump Setting */}
              {deviceEnv.isMobile && !deviceEnv.isInAppBrowser ? (
                <div className="inline-flex items-center gap-1.5 text-xs">
                  <span className="inline-flex items-center gap-1 text-[var(--text-secondary)] whitespace-nowrap">
                    <Smartphone className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                    <span>原文打开：</span>
                  </span>
                  <div
                    role="group"
                    aria-label="贴吧原帖跳转方式"
                    className="inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-0.5 text-[11px]"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenMode('app')}
                      aria-pressed={openMode === 'app'}
                      className={`rounded-md px-2 py-0.5 font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        openMode === 'app'
                          ? 'bg-[var(--accent-primary)] text-white shadow-2xs'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      贴吧 App
                    </button>
                    <button
                      type="button"
                      onClick={() => setOpenMode('web')}
                      aria-pressed={openMode === 'web'}
                      className={`rounded-md px-2 py-0.5 font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        openMode === 'web'
                          ? 'bg-[var(--accent-primary)] text-white shadow-2xs'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      网页
                    </button>
                  </div>
                </div>
              ) : (
                <span
                  className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)] whitespace-nowrap"
                  title={
                    deviceEnv.isInAppBrowser
                      ? '当前处于应用内浏览器，原帖将直接以网页方式打开'
                      : '桌面端将直接在新标签页打开百度贴吧网页版'
                  }
                >
                  {deviceEnv.isMobile ? (
                    <Smartphone className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <Monitor className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span>原文打开：网页版</span>
                </span>
              )}

              <button
                type="button"
                onClick={() => setShowGuide((v) => !v)}
                className="inline-flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Info className="h-3.5 w-3.5 shrink-0" />
                <span>{showGuide ? '收起规则' : '热度规则'}</span>
              </button>
            </div>
          </div>

          {/* Collapsible Formula Drawer */}
          {showGuide && (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-quote)] p-3 text-xs leading-relaxed text-[var(--text-secondary)] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-semibold text-[var(--text-primary)]">
                  {payload?.formulaText ??
                    '原帖综合热度 = 原帖回复 × 12 + 原帖点赞 × 5 + 原帖收藏 × 18 + 原帖浏览 × 0.08'}
                </div>
                <span className="tabular-nums text-[var(--text-muted)]">
                  原帖数据快照：{payload?.snapshotDate ?? '加载中'}
                </span>
              </div>
              <p>
                针对纯文字贴吧故事提高<strong>收藏（×18）</strong>与<strong>回复（×12）</strong>权重，多帖合辑合并去重后计算；点击任意书封可翻看 AI 撰写的完整剧情梗概、时间线与四项热度构成，或直接点书架搁板「原文」跳往百度贴吧。
              </p>
            </div>
          )}
        </section>

        {/* Floating Category / Sort / View Controls */}
        {dockedLayoutTop !== null && (
          <div
            role="group"
            aria-label="悬浮贴吧、题材筛选、排序与书架视图"
            style={{ top: dockedLayoutTop }}
            className="fixed right-2.5 sm:right-3 z-20 flex max-w-[calc(100%-1.25rem)] sm:max-w-[calc(100%-1.5rem)] items-center gap-0.5 sm:gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 p-1 sm:p-1.5 shadow-lg backdrop-blur-xs"
          >
            <label className="inline-flex min-w-0 shrink items-center gap-1.5 text-xs text-[var(--text-muted)]">
              <span className="hidden sm:inline shrink-0">贴吧</span>
              <select
                value={forumFilter}
                onChange={(e) => handleDockedForumChange(e.target.value as 'all' | ForumKey)}
                className={`h-[34px] max-w-[92px] sm:max-w-none rounded-lg border px-1.5 sm:px-2.5 text-xs font-medium focus:border-[var(--accent-primary)] focus:outline-none cursor-pointer ${
                  forumFilter !== 'all'
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-semibold'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-primary)]'
                }`}
                aria-label="选择贴吧分类"
              >
                <option value="all" className="bg-[var(--bg-surface)] text-[var(--text-primary)]">
                  全部贴吧
                </option>
                <option value="eve" className="bg-[var(--bg-surface)] text-[var(--text-primary)]">
                  EVE 吧
                </option>
                <option
                  value="eve欧服"
                  className="bg-[var(--bg-surface)] text-[var(--text-primary)]"
                >
                  EVE 欧服吧
                </option>
              </select>
            </label>
            <label className="inline-flex min-w-0 shrink items-center gap-1.5 text-xs text-[var(--text-muted)]">
              <span className="hidden sm:inline shrink-0">题材</span>
              <select
                value={categoryFilter}
                onChange={(e) => handleDockedCategoryChange(e.target.value as 'all' | StoryCategory)}
                className={`h-[34px] max-w-[92px] sm:max-w-none rounded-lg border px-1.5 sm:px-2.5 text-xs font-medium focus:border-[var(--accent-primary)] focus:outline-none cursor-pointer ${
                  categoryFilter !== 'all'
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-semibold'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-primary)]'
                }`}
                aria-label="选择题材分类"
              >
                <option value="all" className="bg-[var(--bg-surface)] text-[var(--text-primary)]">
                  全部题材
                </option>
                {(Object.keys(CATEGORY_META) as StoryCategory[]).map((cat) => (
                  <option
                    key={cat}
                    value={cat}
                    className="bg-[var(--bg-surface)] text-[var(--text-primary)]"
                  >
                    {CATEGORY_META[cat].label}
                  </option>
                ))}
              </select>
            </label>
            {renderRankingControls(true)}
          </div>
        )}

        {/* Lightweight Status Line */}
        {payload && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[var(--text-muted)]">
            <span className="tabular-nums">
              共 <strong className="text-[var(--text-primary)]">{filteredStories.length}</strong> 本
              · 按{SORT_OPTIONS.find((o) => o.key === sortBy)?.label}
              <span className="hidden sm:inline"> · 点击书封翻看完整梗概，或点搁板「原文」直达贴吧</span>
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-[var(--accent-primary)] hover:underline cursor-pointer"
              >
                重置筛选
              </button>
            )}
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-300">
            {error}
          </div>
        )}

        {/* Loading Skeleton */}
        {!payload && !error && (
          <div className="space-y-6 sm:space-y-8">
            {[0, 1].map((row) => (
              <div key={row}>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-3.5 px-2.5 sm:gap-x-5 sm:px-5 lg:gap-x-6 lg:px-6 xl:gap-x-7">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div
                      key={i}
                      className={`aspect-[2/3] animate-pulse rounded-l-[2px] rounded-r-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] ${
                        i === 3
                          ? 'hidden sm:block'
                          : i === 4
                            ? 'hidden lg:block'
                            : i === 5
                              ? 'hidden xl:block'
                              : ''
                      }`}
                    />
                  ))}
                </div>
                <div className="bookshelf-deck mt-[-4px] w-full opacity-60" />
                <div className="bookshelf-fascia h-8 w-full opacity-60" />
              </div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {payload && filteredStories.length === 0 && (
          <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-10 text-center space-y-2.5">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              {onlyFavorites && favoriteStoryCount === 0
                ? '还没有收藏任何故事'
                : '书架上没有找到符合当前条件的故事'}
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              {onlyFavorites && favoriteStoryCount === 0
                ? '点击书架搁板上的星标，或翻开书页点「收藏」，即可把喜欢的故事收入这里。'
                : '可以清空关键词、切换贴吧或取消“我的收藏 / 只看未读”再试试。'}
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-2 inline-flex items-center rounded-lg bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] cursor-pointer"
            >
              查看全部故事
            </button>
          </div>
        )}

        {/* Bookshelf Grid View */}
        {payload && filteredStories.length > 0 && viewMode === 'shelf' && (
          <BookshelfGrid
            stories={filteredStories}
            isMainRanking={isMainRanking}
            readSet={readSet}
            favoriteSet={favoriteSet}
            deviceEnv={deviceEnv}
            openMode={openMode}
            onSelectStory={handleSelectStory}
            onOpenTieba={handleOpenTieba}
            onMarkRead={handleMarkRead}
            onToggleFavorite={handleToggleFavorite}
          />
        )}

        {/* Compact Directory List View */}
        {payload && filteredStories.length > 0 && viewMode === 'list' && (
          <section className="flex flex-col gap-2" aria-label="星海漫游笔记故事目录">
            {filteredStories.map((story, idx) => (
              <CompactRow
                key={story.id}
                story={story}
                displayRank={idx + 1}
                isMainRanking={isMainRanking}
                isRead={readSet.has(story.tid)}
                isFavorite={favoriteSet.has(story.tid)}
                deviceEnv={deviceEnv}
                openMode={openMode}
                onSelectStory={handleSelectStory}
                onOpenTieba={handleOpenTieba}
                onMarkRead={handleMarkRead}
                onToggleFavorite={handleToggleFavorite}
              />
            ))}
          </section>
        )}
      </main>

      {/* Footer */}
      <SiteFooter onShowFullNotice={() => setNoticeMode('view')} />

      {/* First-Visit Compliance Notice */}
      <WelcomeNoticeModal
        mode={noticeMode}
        onAccept={handleAcceptNotice}
        onClose={handleCloseNotice}
      />

      {/* Friend Links Dialog */}
      <FriendLinksDialog
        ref={friendLinksDialogRef}
        links={payload?.site.friendLinks ?? []}
      />

      {/* Unified Open-Book Detail / Random Modal */}
      <BookDetailModal
        story={activeModal?.story ?? null}
        previousStory={activeModal?.previousStory}
        previousDisplayRank={activeModal?.previousDisplayRank}
        displayRank={activeModalIndex >= 0 ? activeModalIndex + 1 : undefined}
        isMainRanking={isMainRanking}
        isRead={activeModal ? readSet.has(activeModal.story.tid) : false}
        isFavorite={activeModal ? favoriteSet.has(activeModal.story.tid) : false}
        mode={activeModal?.mode ?? 'browse'}
        origin={activeModal?.origin}
        transition={activeModal?.transition ?? 'open'}
        transitionNonce={activeModal?.nonce ?? 0}
        hasPrev={activeModal?.mode === 'random' ? canRandomPrev : browsePrevIndex >= 0}
        hasNext={activeModal?.mode === 'random' ? canRandomNext : browseNextIndex >= 0}
        randomNoNextLabel={
          randomPool.length === 0 ? '当前筛选没有可选故事' : '当前筛选仅有这一本'
        }
        deviceEnv={deviceEnv}
        openMode={openMode}
        onClose={handleCloseModal}
        onPrev={activeModal?.mode === 'random' ? handleRandomPrev : handleModalPrev}
        onNext={handleModalNext}
        soundOn={soundOn}
        onToggleSound={() => {
          saveSound(!soundOn)
          setSoundOn(!soundOn)
        }}
        onRandomNext={pickRandomStory}
        onOpenTieba={handleOpenTieba}
        onMarkRead={handleMarkRead}
        onCopyUrl={handleCopyUrl}
        onToggleRead={handleToggleRead}
        onToggleFavorite={handleToggleFavorite}
        onSelectTag={handleSelectTag}
      />

      {/* Floating Back-to-Top Button */}
      <button
        type="button"
        onClick={handleBackToTop}
        aria-label="回到顶部"
        title="回到顶部"
        aria-hidden={!showBackToTop}
        tabIndex={showBackToTop ? 0 : -1}
        className={`fixed right-3 sm:right-5 z-30 inline-flex size-10 sm:size-11 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 text-[var(--text-primary)] shadow-lg backdrop-blur-xs transition-all duration-200 hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] cursor-pointer ${
          toast ? 'bottom-16 sm:bottom-6' : 'bottom-5 sm:bottom-6'
        } ${
          showBackToTop
            ? 'opacity-100 translate-y-0'
            : 'pointer-events-none opacity-0 translate-y-2'
        }`}
      >
        <ArrowUp className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
      </button>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 max-w-[92vw] flex-wrap items-center justify-center gap-2 rounded-xl bg-[var(--text-primary)] px-3.5 py-2.5 text-xs sm:text-sm font-medium text-[var(--bg-surface)] shadow-xl text-center break-words">
          <span>{toast.message}</span>
          {toast.fallbackTid !== undefined && (
            <div className="inline-flex items-center gap-1.5">
              <a
                href={getTiebaWebUrl(toast.fallbackTid)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setToast(null)}
                className="inline-flex items-center rounded-md bg-[var(--accent-primary)] px-2 py-0.5 text-xs font-semibold text-white hover:opacity-90 whitespace-nowrap"
              >
                网页版
              </a>
              <button
                type="button"
                onClick={() => handleCopyUrl(toast.fallbackTid!)}
                className="inline-flex items-center rounded-md border border-current/25 px-2 py-0.5 text-xs font-medium hover:bg-white/10 cursor-pointer whitespace-nowrap"
              >
                复制链接
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
