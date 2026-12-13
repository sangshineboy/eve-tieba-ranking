import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  BookOpen,
  Columns2,
  Dices,
  ExternalLink,
  Flame,
  Info,
  LayoutGrid,
  Link2,
  List,
  Monitor,
  Moon,
  Rows2,
  Search,
  Smartphone,
  Sun,
  X,
} from 'lucide-react'
import { CompactRow } from './components/CompactRow'
import { RandomModal } from './components/RandomModal'
import { SiteFooter } from './components/SiteFooter'
import { StoryCard } from './components/StoryCard'
import { CATEGORY_META, SORT_OPTIONS, formatCompactNumber, type SortKey } from './constants'
import type { ForumKey, RankingPayload, StoryCategory, StoryItem } from './types'
import {
  detectDeviceEnv,
  getTiebaWebUrl,
  openTiebaThread,
  type LinkOpenMode,
} from './utils/tiebaLink'

type ViewMode = 'card' | 'compact'
type ColumnMode = 'single' | 'double'
type ThemeMode = 'light' | 'dark'

const LS_THEME = 'eve-tieba-theme'
const LS_VIEW = 'eve-tieba-view'
const LS_COLUMNS = 'eve-tieba-columns'
const LS_OPEN_MODE = 'eve-tieba-open-mode'
const LS_READ_TIDS = 'eve-tieba-read-tids'
const LAYOUT_DOCK_GAP = 8

function readLocalStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    if (raw === null) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export default function App() {
  const [payload, setPayload] = useState<RankingPayload | null>(null)
  const [error, setError] = useState<string>('')

  const [theme, setTheme] = useState<ThemeMode>(() =>
    readLocalStorage<ThemeMode>(LS_THEME, 'light'),
  )
  const [viewMode, setViewMode] = useState<ViewMode>(() =>
    readLocalStorage<ViewMode>(LS_VIEW, 'card'),
  )
  const [columnMode, setColumnMode] = useState<ColumnMode>(() =>
    readLocalStorage<ColumnMode>(LS_COLUMNS, 'double'),
  )
  const [openMode, setOpenMode] = useState<LinkOpenMode>(() =>
    readLocalStorage<LinkOpenMode>(LS_OPEN_MODE, 'auto'),
  )
  const [readTids, setReadTids] = useState<number[]>(() =>
    readLocalStorage<number[]>(LS_READ_TIDS, []),
  )

  const [forumFilter, setForumFilter] = useState<'all' | ForumKey>('all')
  const [categoryFilter, setCategoryFilter] = useState<'all' | StoryCategory>('all')
  const [sortBy, setSortBy] = useState<SortKey>('heat')
  const [onlyUnread, setOnlyUnread] = useState(false)
  const [query, setQuery] = useState('')
  const [showFormula, setShowFormula] = useState(false)
  const [randomStory, setRandomStory] = useState<StoryItem | null>(null)
  const [toast, setToast] = useState<string>('')
  const [dockedLayoutTop, setDockedLayoutTop] = useState<number | null>(null)

  const headerRef = useRef<HTMLElement>(null)
  const mainRef = useRef<HTMLElement>(null)
  const filterRef = useRef<HTMLElement>(null)
  const searchInputRef = useRef<HTMLInputElement | null>(null)
  const toastTimerRef = useRef<number | null>(null)
  const deviceEnv = useMemo(() => detectDeviceEnv(), [])
  const readSet = useMemo(() => new Set(readTids), [readTids])

  useEffect(() => {
    const header = headerRef.current
    const main = mainRef.current
    const filters = filterRef.current
    if (!header || !main || !filters) return

    let currentTop: number | null = null
    const updateDock = () => {
      const top = header.getBoundingClientRect().bottom + LAYOUT_DOCK_GAP
      const nextTop = filters.getBoundingClientRect().bottom <= top ? top : null
      if (nextTop === currentTop) return
      currentTop = nextTop
      setDockedLayoutTop(nextTop)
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

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current)
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast('')
    }, 2600)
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

  // Sync theme to document root & localStorage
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
      window.localStorage.setItem(LS_COLUMNS, JSON.stringify(columnMode))
    } catch {
      // ignore
    }
  }, [columnMode])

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

  // Keyboard shortcut '/' to focus search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      e.preventDefault()
      searchInputRef.current?.focus()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const handleOpenTieba = useCallback(
    (tid: number) => {
      setReadTids((prev) => (prev.includes(tid) ? prev : [...prev, tid]))
      openTiebaThread(tid, {
        mode: openMode,
        onStatus: showToast,
      })
    },
    [openMode, showToast],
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

  const handleSelectTag = useCallback((tag: string) => {
    setQuery(tag)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const filteredStories = useMemo(() => {
    if (!payload) return []
    const q = query.trim().toLowerCase()

    const list = payload.stories.filter((s) => {
      if (forumFilter !== 'all' && s.forum !== forumFilter) return false
      if (categoryFilter !== 'all' && s.category !== categoryFilter) return false
      if (onlyUnread && readSet.has(s.tid)) return false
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
        if (!haystack.includes(q)) return false
      }
      return true
    })

    const sorted = [...list]
    sorted.sort((a, b) => {
      switch (sortBy) {
        case 'reply':
          return b.metrics.reply_num - a.metrics.reply_num || b.heatScore - a.heatScore
        case 'agree':
          return b.metrics.agree - a.metrics.agree || b.heatScore - a.heatScore
        case 'collect':
          return b.metrics.collect_num - a.metrics.collect_num || b.heatScore - a.heatScore
        case 'newest':
          return b.createDate.localeCompare(a.createDate) || b.heatScore - a.heatScore
        case 'heat':
        default:
          return b.heatScore - a.heatScore
      }
    })
    return sorted
  }, [payload, forumFilter, categoryFilter, onlyUnread, readSet, query, sortBy])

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

  const pickRandomStory = useCallback(() => {
    const pool = filteredStories.length > 0 ? filteredStories : payload?.stories ?? []
    if (pool.length === 0) return
    const unreadPool = pool.filter((s) => !readSet.has(s.tid) && s.tid !== randomStory?.tid)
    const candidates =
      unreadPool.length > 0
        ? unreadPool
        : pool.filter((s) => s.tid !== randomStory?.tid)
    const targetPool = candidates.length > 0 ? candidates : pool
    const picked = targetPool[Math.floor(Math.random() * targetPool.length)]
    setRandomStory(picked)
  }, [filteredStories, payload, readSet, randomStory])

  const resetFilters = () => {
    setForumFilter('all')
    setCategoryFilter('all')
    setSortBy('heat')
    setOnlyUnread(false)
    setQuery('')
  }

  const rankingControls = (
    <>
      <label className="inline-flex shrink-0 items-center gap-1.5 text-xs text-[var(--text-muted)]">
        <span>排序</span>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortKey)}
          className="min-h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-2 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none cursor-pointer"
          aria-label="选择排序方式"
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.key} value={option.key}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      {/* View Toggle */}
      <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5">
        <button
          type="button"
          onClick={() => setViewMode('card')}
          className={`inline-flex items-center min-h-9 gap-1 whitespace-nowrap rounded-md px-2 text-xs font-medium transition-colors cursor-pointer ${
            viewMode === 'card'
              ? 'bg-[var(--accent-primary)] text-white'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
          aria-pressed={viewMode === 'card'}
          title="精读卡片视图"
        >
          <LayoutGrid className="h-3.5 w-3.5 shrink-0" />
          <span>卡片</span>
        </button>
        <button
          type="button"
          onClick={() => setViewMode('compact')}
          className={`inline-flex items-center min-h-9 gap-1 whitespace-nowrap rounded-md px-2 text-xs font-medium transition-colors cursor-pointer ${
            viewMode === 'compact'
              ? 'bg-[var(--accent-primary)] text-white'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
          aria-pressed={viewMode === 'compact'}
          title="紧凑榜单视图"
        >
          <List className="h-3.5 w-3.5 shrink-0" />
          <span>榜单</span>
        </button>
      </div>

      {/* Single / Double Column Toggle (Desktop / Tablet) */}
      <div className="hidden md:inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5">
        <button
          type="button"
          onClick={() => setColumnMode('single')}
          className={`inline-flex items-center min-h-9 gap-1 whitespace-nowrap rounded-md px-2 text-xs font-medium transition-colors cursor-pointer ${
            columnMode === 'single'
              ? 'bg-[var(--text-primary)] text-[var(--bg-surface)]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
          aria-pressed={columnMode === 'single'}
          title="单排列表布局"
        >
          <Rows2 className="h-3.5 w-3.5 shrink-0" />
          <span>单排</span>
        </button>
        <button
          type="button"
          onClick={() => setColumnMode('double')}
          className={`inline-flex items-center min-h-9 gap-1 whitespace-nowrap rounded-md px-2 text-xs font-medium transition-colors cursor-pointer ${
            columnMode === 'double'
              ? 'bg-[var(--text-primary)] text-[var(--bg-surface)]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
          aria-pressed={columnMode === 'double'}
          title="双排等高列表布局"
        >
          <Columns2 className="h-3.5 w-3.5 shrink-0" />
          <span>双排</span>
        </button>
      </div>
    </>
  )

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Sticky Masthead */}
      <header ref={headerRef} className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-page)]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-start justify-between gap-2 px-3 py-3 sm:items-center sm:px-5">
          {/* Brand */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary)] text-white shadow-xs">
              <BookOpen className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-[var(--text-primary)] truncate">
                  {payload?.site.name ?? 'EVE 贴吧榜'}
                </h1>
                <span className="hidden sm:inline-flex rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
                  纯文字故事榜
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-[var(--text-muted)] truncate">
                EVE 吧 · EVE 欧服吧 · 看懂梗概再进原帖
              </p>
            </div>
          </div>

          {/* Right Quick Actions */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={pickRandomStory}
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
              title="不知道看哪篇？随机翻一篇故事"
            >
              <Dices className="h-3.5 w-3.5 shrink-0" />
              <span>随机一篇</span>
            </button>

            {!!payload?.site.friendLinks.length && (
              <details
                className="relative"
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false
                }}
                onKeyDown={(event) => {
                  const links = event.currentTarget
                  if (event.key !== 'Escape' || !links.open) return
                  links.open = false
                  links.querySelector('summary')?.focus()
                }}
              >
                <summary
                  title="友情链接"
                  className="flex h-9 list-none items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer [&::-webkit-details-marker]:hidden"
                >
                  <Link2 aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                  <span className="sr-only sm:not-sr-only">友情链接</span>
                </summary>
                <nav
                  aria-label="友情链接"
                  className="absolute right-0 top-full mt-2 max-h-[50dvh] w-52 max-w-[calc(100vw-4rem)] overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 shadow-lg"
                >
                  {payload.site.friendLinks.map((link) => (
                    <a
                      key={link.url}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-h-9 items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--accent-primary)]"
                    >
                      <span>{link.label}</span>
                      <ExternalLink aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                    </a>
                  ))}
                </nav>
              </details>
            )}

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              className="inline-flex size-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              title={theme === 'light' ? '切换到深空暗色模式' : '切换到晨曦浅色阅读模式'}
              aria-label="切换明暗主题"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      <main ref={mainRef} className="mx-auto w-full max-w-7xl flex-1 px-3 sm:px-5 py-5 sm:py-6 space-y-5">
        {/* Hero Intro & Device Dispatch Strip */}
        <section
          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-6"
          style={{ boxShadow: 'var(--shadow-card)' }}
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0 flex-1 space-y-2">
              <div className="inline-flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-primary-soft)] px-2.5 py-0.5 font-semibold text-[var(--accent-primary)]">
                  <Flame className="h-3.5 w-3.5 shrink-0" />
                  综合热度主榜
                </span>
                <span className="text-[var(--text-muted)] tabular-nums">
                  数据快照：{payload?.snapshotDate ?? '2026-12-06'}
                </span>
              </div>
              <p className="text-sm sm:text-[15px] leading-relaxed text-[var(--text-secondary)] break-words">
                {payload?.site.description ??
                  '收录 EVE 吧与 EVE 欧服吧知名故事帖，先看剧情梗概再一键直达贴吧原帖。'}
              </p>
            </div>

            {/* Compact KPI Grid */}
            {payload && (
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2 shrink-0 lg:w-64">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2">
                  <div className="text-[11px] text-[var(--text-muted)]">收录故事</div>
                  <div className="tabular-nums text-base sm:text-lg font-extrabold text-[var(--text-primary)]">
                    {payload.stats.totalStories}
                    <span className="ml-1 text-xs font-normal text-[var(--text-muted)]">篇</span>
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2">
                  <div className="text-[11px] text-[var(--text-muted)]">贴吧覆盖</div>
                  <div className="tabular-nums text-sm sm:text-base font-bold text-[var(--text-primary)] pt-0.5">
                    {payload.stats.eveCount} / {payload.stats.serenityCount}
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2">
                  <div className="text-[11px] text-[var(--text-muted)]">累计讨论</div>
                  <div className="tabular-nums text-sm sm:text-base font-bold text-[var(--text-primary)] pt-0.5">
                    {formatCompactNumber(payload.stats.totalReplies)} 回复
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2">
                  <div className="text-[11px] text-[var(--text-muted)]">已读进度</div>
                  <div className="tabular-nums text-sm sm:text-base font-bold text-[var(--accent-secondary)] pt-0.5">
                    {readTids.length} / {payload.stats.totalStories}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Device Smart-Jump Bar & Formula Info */}
          <div className="mt-4 flex flex-col gap-2.5 border-t border-[var(--border-subtle)] pt-3.5 sm:flex-row sm:items-center sm:justify-between text-xs">
            <div className="flex flex-wrap items-center gap-2 text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-secondary-soft)] px-2.5 py-1 font-medium text-[var(--accent-secondary)]">
                {deviceEnv.isMobile ? (
                  <Smartphone className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <Monitor className="h-3.5 w-3.5 shrink-0" />
                )}
                <span>{deviceEnv.label}</span>
              </span>

              <div className="inline-flex items-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-0.5">
                <button
                  type="button"
                  onClick={() => setOpenMode('auto')}
                  className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                    openMode === 'auto'
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xs'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  自动适配
                </button>
                <button
                  type="button"
                  onClick={() => setOpenMode('web')}
                  className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                    openMode === 'web'
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xs'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  始终网页
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowFormula((v) => !v)}
              className="inline-flex items-center gap-1 text-left text-[var(--text-muted)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
            >
              <Info className="h-3.5 w-3.5 shrink-0" />
              <span>{showFormula ? '收起综合热度公式' : '查看综合热度计算规则'}</span>
            </button>
          </div>

          {showFormula && (
            <div className="mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-quote)] p-3 text-xs leading-relaxed text-[var(--text-secondary)] space-y-1">
              <div className="font-semibold text-[var(--text-primary)]">
                {payload?.formulaText ??
                  '综合热度 = 回复 × 12 + 点赞 × 5 + 收藏 × 18 + 浏览 × 0.08'}
              </div>
              <p>
                针对纯文字贴吧故事的特点，公式提高<strong>收藏数（×18）</strong>与
                <strong>回复数（×12）</strong>权重，让长篇连载与“值得留档回看”的经典好帖自然靠前，同时兼顾点赞（×5）与浏览（×0.08）反映的出圈传播力；多帖合辑会合并去重后的关联帖数据。点击任意卡片上的热度数字即可查看该帖的四项得分构成。
              </p>
              <p className="text-[var(--text-muted)]">
                双端跳转规则：桌面端新标签页打开百度贴吧网页版；手机浏览器在“自动适配”下优先尝试唤起手机百度贴吧 App（`com.baidu.tieba://`），若未安装或被拦截将在约 1.35 秒后自动回退到贴吧移动网页版；微信/QQ 等内置浏览器自动直达移动网页版避免白屏。
              </p>
            </div>
          )}
        </section>

        {/* Filter, Category & Search Bar */}
        <section ref={filterRef} className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 sm:p-4">
          {/* Row 1: Forum tabs + Search */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { key: 'all', label: `全部贴吧 (${payload?.stats.totalStories ?? 0})` },
                  { key: 'eve', label: `EVE 吧 (${payload?.stats.eveCount ?? 0})` },
                  { key: 'eve欧服', label: `EVE 欧服吧 (${payload?.stats.serenityCount ?? 0})` },
                ] as const
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setForumFilter(item.key)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    forumFilter === item.key
                      ? 'bg-[var(--text-primary)] text-[var(--bg-surface)]'
                      : 'bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Search Box */}
            <div className="relative w-full sm:w-64 md:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜故事、势力、楼主、标签…（/）"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] py-1.5 pl-8 pr-8 text-xs sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:bg-[var(--bg-surface)] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  aria-label="清空搜索"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Row 2: Categories + Unread Toggle */}
          <div className="flex flex-col gap-2.5 border-t border-[var(--border-subtle)] pt-3 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  categoryFilter === 'all'
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                全部题材 ({categoryCounts.all ?? 0})
              </button>
              {(Object.keys(CATEGORY_META) as StoryCategory[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    categoryFilter === cat
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {CATEGORY_META[cat].label} ({categoryCounts[cat] ?? 0})
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <label className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={onlyUnread}
                  onChange={(e) => setOnlyUnread(e.target.checked)}
                  className="accent-[var(--accent-primary)] rounded cursor-pointer"
                />
                <span>只看未读</span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-3">
            <div
              role="group"
              aria-label="排序与画面布局"
              className={`flex flex-wrap items-center gap-1.5 ${dockedLayoutTop !== null ? 'invisible' : ''}`}
            >
              {rankingControls}
            </div>
          </div>
        </section>

        {dockedLayoutTop !== null && (
          <div
            role="group"
            aria-label="悬浮排序与画面布局"
            style={{ top: dockedLayoutTop }}
            className="fixed right-3 z-20 flex max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 shadow-lg"
          >
            {rankingControls}
          </div>
        )}

        {/* Result Status Line */}
        {payload && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[var(--text-muted)]">
            <span className="tabular-nums">
              当前展示 <strong className="text-[var(--text-primary)]">{filteredStories.length}</strong>{' '}
              篇故事（按{SORT_OPTIONS.find((o) => o.key === sortBy)?.label}排列）
            </span>
            {(forumFilter !== 'all' || categoryFilter !== 'all' || onlyUnread || query) && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-[var(--accent-primary)] hover:underline cursor-pointer"
              >
                重置筛选条件
              </button>
            )}
          </div>
        )}

        {/* Loading / Error / List */}
        {error && (
          <div className="rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-300">
            {error}
          </div>
        )}

        {!payload && !error && (
          <div
            className={`grid grid-cols-1 gap-4 ${columnMode === 'double' ? 'md:grid-cols-2' : ''}`}
          >
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-48 animate-pulse rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
              />
            ))}
          </div>
        )}

        {payload && filteredStories.length === 0 && (
          <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-10 text-center space-y-2.5">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              没有找到符合当前条件的贴吧故事
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              可以清空关键词、切换贴吧或取消“只看未读”再试试。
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

        {payload && filteredStories.length > 0 && viewMode === 'card' && (
          <section
            className={`grid grid-cols-1 gap-4 ${columnMode === 'double' ? 'md:grid-cols-2' : ''}`}
            aria-label={columnMode === 'double' ? '双排故事精读卡片列表' : '单排故事精读卡片列表'}
          >
            {filteredStories.map((story, idx) => (
              <StoryCard
                key={story.id}
                story={story}
                displayRank={idx + 1}
                isRead={readSet.has(story.tid)}
                isDoubleColumn={columnMode === 'double'}
                deviceEnv={deviceEnv}
                openMode={openMode}
                onOpenTieba={handleOpenTieba}
                onCopyUrl={handleCopyUrl}
                onToggleRead={handleToggleRead}
                onSelectTag={handleSelectTag}
              />
            ))}
          </section>
        )}

        {payload && filteredStories.length > 0 && viewMode === 'compact' && (
          <section
            className={`grid grid-cols-1 gap-2.5 items-start ${
              columnMode === 'double' ? 'md:grid-cols-2' : ''
            }`}
            aria-label={columnMode === 'double' ? '双排紧凑故事排行榜' : '单排紧凑故事排行榜'}
          >
            {filteredStories.map((story, idx) => (
              <CompactRow
                key={story.id}
                story={story}
                displayRank={idx + 1}
                isRead={readSet.has(story.tid)}
                isDoubleColumn={columnMode === 'double'}
                deviceEnv={deviceEnv}
                openMode={openMode}
                onOpenTieba={handleOpenTieba}
                onCopyUrl={handleCopyUrl}
                onToggleRead={handleToggleRead}
              />
            ))}
          </section>
        )}
      </main>

      {/* Footer */}
      <SiteFooter
        site={payload?.site}
        onShowFormula={() => {
          setShowFormula(true)
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }}
      />

      {/* Random Story Modal */}
      <RandomModal
        story={randomStory}
        deviceEnv={deviceEnv}
        openMode={openMode}
        onClose={() => setRandomStory(null)}
        onNext={pickRandomStory}
        onOpenTieba={handleOpenTieba}
        onCopyUrl={handleCopyUrl}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 max-w-[92vw] rounded-xl bg-[var(--text-primary)] px-4 py-2.5 text-xs sm:text-sm font-medium text-[var(--bg-surface)] shadow-xl text-center break-words">
          {toast}
        </div>
      )}
    </div>
  )
}
