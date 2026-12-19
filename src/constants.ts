import type { StoryCategory, StoryFormat, StoryStatus } from './types'

export interface CategoryTheme {
  label: string
  shortLabel: string
  badgeClass: string
  darkBadgeClass: string
  dotClass: string
  spineClass: string
  bookSpineClass: string
  coverClass: string
  foilTextClass: string
  titleTextClass: string
  subTextClass: string
  ruleClass: string
  frameClass: string
}

export const CATEGORY_META: Record<StoryCategory, CategoryTheme> = {
  history: {
    label: '编年史',
    shortLabel: '编年史',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    darkBadgeClass: 'dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
    dotClass: 'bg-amber-700 dark:bg-amber-400',
    spineClass: 'bg-amber-700 dark:bg-amber-500',
    bookSpineClass: 'bg-[#331e0d]',
    coverClass:
      'bg-gradient-to-br from-[#5d3a1c] via-[#4a2d14] to-[#341f0d] border-[#2f1b0a] dark:border-[#784d27]/55',
    foilTextClass: 'text-[#ebd09a]',
    titleTextClass: 'text-[#fdf7ea]',
    subTextClass: 'text-[#e6d5b8]',
    ruleClass: 'bg-[#e8c682]/65',
    frameClass: 'border-[#ebd09a]/18',
  },
  memoir: {
    label: '回忆录',
    shortLabel: '回忆录',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    darkBadgeClass: 'dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30',
    dotClass: 'bg-sky-700 dark:bg-sky-400',
    spineClass: 'bg-sky-700 dark:bg-sky-500',
    bookSpineClass: 'bg-[#102033]',
    coverClass:
      'bg-gradient-to-br from-[#234364] via-[#1a3450] to-[#112438] border-[#0f1f30] dark:border-[#3e6b99]/50',
    foilTextClass: 'text-[#a8d1f0]',
    titleTextClass: 'text-[#f3f8fc]',
    subTextClass: 'text-[#c7dbed]',
    ruleClass: 'bg-[#9bc8ea]/65',
    frameClass: 'border-[#a8d1f0]/18',
  },
  warfare: {
    label: '战报',
    shortLabel: '战报',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
    darkBadgeClass: 'dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
    dotClass: 'bg-rose-700 dark:bg-rose-400',
    spineClass: 'bg-rose-700 dark:bg-rose-500',
    bookSpineClass: 'bg-[#3a1019]',
    coverClass:
      'bg-gradient-to-br from-[#6e2434] via-[#591b28] to-[#3f121b] border-[#370f17] dark:border-[#9e3f52]/50',
    foilTextClass: 'text-[#f2c0c4]',
    titleTextClass: 'text-[#fef4f5]',
    subTextClass: 'text-[#ead0d3]',
    ruleClass: 'bg-[#efb7bc]/65',
    frameClass: 'border-[#f2c0c4]/18',
  },
  drama: {
    label: '吃瓜',
    shortLabel: '吃瓜',
    badgeClass: 'bg-purple-50 text-purple-800 border-purple-200',
    darkBadgeClass: 'dark:bg-purple-500/15 dark:text-purple-300 dark:border-purple-500/30',
    dotClass: 'bg-purple-700 dark:bg-purple-400',
    spineClass: 'bg-purple-700 dark:bg-purple-500',
    bookSpineClass: 'bg-[#241333]',
    coverClass:
      'bg-gradient-to-br from-[#4d2f68] via-[#3c2352] to-[#29173a] border-[#231232] dark:border-[#79519e]/50',
    foilTextClass: 'text-[#dabff4]',
    titleTextClass: 'text-[#f9f5fd]',
    subTextClass: 'text-[#ddd0ea]',
    ruleClass: 'bg-[#d5b7f0]/65',
    frameClass: 'border-[#dabff4]/18',
  },
  culture: {
    label: '人物/吧史',
    shortLabel: '人物/吧史',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    darkBadgeClass: 'dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
    dotClass: 'bg-emerald-700 dark:bg-emerald-400',
    spineClass: 'bg-emerald-700 dark:bg-emerald-500',
    bookSpineClass: 'bg-[#0f251e]',
    coverClass:
      'bg-gradient-to-br from-[#225042] via-[#193e33] to-[#112b23] border-[#0e231c] dark:border-[#3c7f69]/50',
    foilTextClass: 'text-[#a4dac4]',
    titleTextClass: 'text-[#f2faf6]',
    subTextClass: 'text-[#c5e2d6]',
    ruleClass: 'bg-[#9cd4be]/65',
    frameClass: 'border-[#a4dac4]/18',
  },
}

export const FORMAT_LABEL: Record<StoryFormat, string> = {
  'long-text': '纯文长篇',
  'image-story': '长图/图文',
  series: '多帖合辑',
  interview: '访谈纪实',
}

export const STATUS_LABEL: Record<StoryStatus, string> = {
  ongoing: '持续连载',
  classic: '经典口碑',
  archived: '历史档案',
}

export type SortKey = 'heat' | 'reply' | 'agree' | 'collect' | 'newest' | 'oldest'

export const SORT_OPTIONS: Array<{ key: SortKey; label: string }> = [
  { key: 'heat', label: '原帖综合热度' },
  { key: 'reply', label: '原帖回复最多' },
  { key: 'agree', label: '原帖点赞最高' },
  { key: 'collect', label: '原帖收藏最多' },
  { key: 'newest', label: '原帖最新发布' },
  { key: 'oldest', label: '原帖最早发布' },
]

export function formatCompactNumber(num: number): string {
  if (num >= 10000) {
    const val = num / 10000
    return `${val >= 10 ? val.toFixed(1) : val.toFixed(2)}万`
  }
  return num.toLocaleString('zh-CN')
}

export function splitBookTitle(story: {
  displayTitle: string
  highlights?: string[]
}): { main: string; sub: string } {
  const raw = story.displayTitle.trim()
  const fallbackSub = story.highlights?.[0]?.trim() || ''

  const colonIdx = raw.indexOf('：')
  if (colonIdx >= 4 && colonIdx <= raw.length - 3) {
    const left = raw.slice(0, colonIdx).trim()
    const right = raw.slice(colonIdx + 1).trim()
    if (/^《[^》]+》$/.test(right) && left.length <= 10) {
      return { main: right, sub: left }
    }
    return { main: left, sub: right }
  }

  const dashIdx = raw.indexOf('——')
  if (dashIdx >= 4 && dashIdx <= raw.length - 3) {
    return { main: raw.slice(0, dashIdx).trim(), sub: raw.slice(dashIdx + 2).trim() }
  }

  const qIdx = raw.indexOf('？')
  if (qIdx >= 5 && qIdx <= raw.length - 4) {
    return { main: raw.slice(0, qIdx + 1).trim(), sub: raw.slice(qIdx + 1).trim() }
  }

  const parenMatch = raw.match(/^(.{4,}?)（([^（）]{3,})）$/)
  if (parenMatch) {
    const inner = parenMatch[2].trim()
    const isSeriesTagOnly = /^[二两三四五六七八九十\d]+帖(合辑|串联)$/.test(inner)
    return {
      main: parenMatch[1].trim(),
      sub: isSeriesTagOnly ? fallbackSub || inner : inner,
    }
  }

  return { main: raw, sub: fallbackSub }
}
